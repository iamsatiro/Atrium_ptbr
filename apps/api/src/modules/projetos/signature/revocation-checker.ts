import { createVerify, X509Certificate as NodeX509Certificate } from "crypto";
import { lookup } from "dns/promises";
import { isIPv4, isIPv6 } from "net";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import type { RevocationStatus } from "@atrium/shared";
import { pemToDer, toArrayBuffer } from "./trust-store";

export type DnsLookupFn = (
  hostname: string,
  options: { all: true },
) => Promise<{ address: string; family: number }[]>;

export type FetchFn = (
  input: string | URL,
  init?: RequestInit,
) => Promise<Response>;

export interface RevocationCheckResult {
  status: RevocationStatus;
  method: "OCSP" | "CRL" | null;
  checkedAt: string;
  details: string;
}

const DEFAULT_OCSP_TIMEOUT_MS = 5_000;
const DEFAULT_CRL_TIMEOUT_MS = 15_000;
const MAX_OCSP_BYTES = 1 * 1024 * 1024; // 1 MB
const MAX_CRL_BYTES = 10 * 1024 * 1024; // 10 MB
const CRL_CACHE_CAP = 50;
const MIN_CRL_TTL_MS = 5 * 60 * 1000; // 5 min
const MAX_CRL_TTL_MS = 6 * 60 * 60 * 1000; // 6 h
const MAX_REDIRECTS = 2;

const OID_AIA = "1.3.6.1.5.5.7.1.1";
const OID_AD_OCSP = "1.3.6.1.5.5.7.48.1";
const OID_CRLDP = "2.5.29.31";

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a >= 224) return true; // Multicast / reservado
  return false;
}

function isBlockedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // fc00::/7
  if (normalized.startsWith("fe8") || normalized.startsWith("fe9") || normalized.startsWith("fea") || normalized.startsWith("feb")) {
    return true; // fe80::/10
  }
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice("::ffff:".length);
    if (isIPv4(mapped)) return isBlockedIpv4(mapped);
  }
  return false;
}

export function isBlockedIp(address: string): boolean {
  if (isIPv4(address)) return isBlockedIpv4(address);
  if (isIPv6(address)) return isBlockedIpv6(address);
  return true;
}

export async function assertSafePublicUrl(
  rawUrl: string,
  dnsLookupFn: DnsLookupFn = (hostname, opts) => lookup(hostname, opts),
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`URL inválida para consulta de revogação: ${rawUrl}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Esquema não permitido para consulta de revogação: ${parsed.protocol}`);
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "");
  if (!hostname) {
    throw new Error("Hostname vazio na URL de revogação");
  }

  if (isIPv4(hostname) || isIPv6(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new Error(`Endereço IP bloqueado (SSRF): ${hostname}`);
    }
    return parsed;
  }

  const records = await dnsLookupFn(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`Não foi possível resolver DNS para ${hostname}`);
  }

  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error(`Hostname ${hostname} resolve para IP interno bloqueado (SSRF): ${rec.address}`);
    }
  }

  return parsed;
}

async function readResponseWithLimit(response: Response, maxBytes: number): Promise<Buffer> {
  const contentLength = Number(response.headers.get("content-length") ?? "0");
  if (contentLength > maxBytes) {
    throw new Error(`Resposta excede o limite de ${maxBytes} bytes`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    const arr = Buffer.from(await response.arrayBuffer());
    if (arr.length > maxBytes) {
      throw new Error(`Resposta excede o limite de ${maxBytes} bytes`);
    }
    return arr;
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new Error(`Resposta excede o limite de ${maxBytes} bytes`);
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

export interface SafeFetchOptions {
  timeoutMs: number;
  maxBytes: number;
  dnsLookupFn: DnsLookupFn;
  fetchFn: FetchFn;
}

export async function safeFetchBytes(
  rawUrl: string,
  init: RequestInit,
  opts: SafeFetchOptions,
): Promise<Buffer> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const safeUrl = await assertSafePublicUrl(currentUrl, opts.dnsLookupFn);
    const signal = AbortSignal.timeout(Math.max(100, opts.timeoutMs));
    const response = await opts.fetchFn(safeUrl.toString(), {
      ...init,
      redirect: "manual",
      signal,
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || hop === MAX_REDIRECTS) {
        throw new Error(`Redirect inválido ou excedido (${response.status})`);
      }
      currentUrl = new URL(location, safeUrl).toString();
      continue;
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ao consultar ${safeUrl.hostname}`);
    }

    return readResponseWithLimit(response, opts.maxBytes);
  }
  throw new Error("Limite de redirects excedido");
}

export function extractOcspUrls(cert: pkijs.Certificate): string[] {
  const ext = cert.extensions?.find((e) => e.extnID === OID_AIA);
  if (!ext?.parsedValue) return [];
  const aia = ext.parsedValue as pkijs.InfoAccess;
  const urls: string[] = [];
  for (const desc of aia.accessDescriptions ?? []) {
    if (desc.accessMethod === OID_AD_OCSP && desc.accessLocation?.type === 6) {
      const value = desc.accessLocation.value;
      if (typeof value === "string" && /^https?:\/\//i.test(value)) {
        urls.push(value);
      }
    }
  }
  return urls;
}

export function extractCrlUrls(cert: pkijs.Certificate): string[] {
  const ext = cert.extensions?.find((e) => e.extnID === OID_CRLDP);
  if (!ext?.parsedValue) return [];
  const crldp = ext.parsedValue as pkijs.CRLDistributionPoints;
  const urls: string[] = [];
  for (const dp of crldp.distributionPoints ?? []) {
    const names = dp.distributionPoint;
    if (Array.isArray(names)) {
      for (const name of names) {
        if (name?.type === 6 && typeof name.value === "string" && /^https?:\/\//i.test(name.value)) {
          urls.push(name.value);
        }
      }
    }
  }
  return urls;
}

function normalizeSerialHex(serial: asn1js.Integer): string {
  return Buffer.from(serial.valueBlock.valueHexView).toString("hex").toLowerCase().replace(/^0+/, "") || "0";
}

function normalizeSerialBuffer(buf: Uint8Array): string {
  return Buffer.from(buf).toString("hex").toLowerCase().replace(/^0+/, "") || "0";
}

interface DerElement {
  tag: number;
  start: number;
  valueStart: number;
  end: number;
}

function readDerElement(buf: Buffer, offset: number): DerElement {
  if (offset + 2 > buf.length) {
    throw new Error("Arquivo CRL ASN.1 truncado");
  }
  const tag = buf[offset];
  let lenByte = buf[offset + 1];
  let headerLen = 2;
  let length = 0;

  if (lenByte < 0x80) {
    length = lenByte;
  } else {
    const numOctets = lenByte & 0x7f;
    if (numOctets === 0 || numOctets > 4 || offset + 2 + numOctets > buf.length) {
      throw new Error("Comprimento DER inválido na CRL");
    }
    headerLen += numOctets;
    for (let i = 0; i < numOctets; i += 1) {
      length = (length << 8) | buf[offset + 2 + i];
    }
  }

  const valueStart = offset + headerLen;
  const end = valueStart + length;
  if (end > buf.length) {
    throw new Error("Arquivo CRL ASN.1 inválido (limite ultrapassado)");
  }
  return { tag, start: offset, valueStart, end };
}

function crlSigOidToNodeAlgo(oid: string): string | null {
  switch (oid) {
    case "1.2.840.113549.1.1.5":
      return "RSA-SHA1";
    case "1.2.840.113549.1.1.11":
      return "RSA-SHA256";
    case "1.2.840.113549.1.1.12":
      return "RSA-SHA384";
    case "1.2.840.113549.1.1.13":
      return "RSA-SHA512";
    case "1.2.840.10045.4.3.2":
      return "SHA256";
    case "1.2.840.10045.4.3.3":
      return "SHA384";
    case "1.2.840.10045.4.3.4":
      return "SHA512";
    default:
      return null;
  }
}

function parseTinyAsn1Time(slice: Buffer): Date | null {
  const asn1 = asn1js.fromBER(toArrayBuffer(slice));
  if (asn1.offset === -1) return null;
  if (asn1.result instanceof asn1js.UTCTime || asn1.result instanceof asn1js.GeneralizedTime) {
    return asn1.result.toDate();
  }
  return null;
}

export function parseAndVerifyCrlDer(
  der: Buffer,
  issuerCert: pkijs.Certificate,
): { revokedSerials: Set<string>; nextUpdate: Date | null } {
  const root = readDerElement(der, 0);
  if (root.tag !== 0x30) {
    throw new Error("Arquivo CRL ASN.1 inválido (raiz não é SEQUENCE)");
  }

  // CertificateList ::= SEQUENCE { tbsCertList, signatureAlgorithm, signatureValue }
  const tbs = readDerElement(der, root.valueStart);
  if (tbs.tag !== 0x30) {
    throw new Error("Arquivo CRL ASN.1 inválido (tbsCertList ausente)");
  }
  const tbsBytes = der.subarray(tbs.start, tbs.end);

  const sigAlgoEl = readDerElement(der, tbs.end);
  if (sigAlgoEl.tag !== 0x30) {
    throw new Error("Arquivo CRL ASN.1 inválido (signatureAlgorithm ausente)");
  }
  const sigAlgoAsn1 = asn1js.fromBER(toArrayBuffer(der.subarray(sigAlgoEl.start, sigAlgoEl.end)));
  if (sigAlgoAsn1.offset === -1) {
    throw new Error("Arquivo CRL ASN.1 inválido (signatureAlgorithm ilegível)");
  }
  const sigAlgo = new pkijs.AlgorithmIdentifier({ schema: sigAlgoAsn1.result });
  const nodeAlgo = crlSigOidToNodeAlgo(sigAlgo.algorithmId);
  if (!nodeAlgo) {
    throw new Error(`Algoritmo de assinatura da CRL não suportado: ${sigAlgo.algorithmId}`);
  }

  const sigValEl = readDerElement(der, sigAlgoEl.end);
  if (sigValEl.tag !== 0x03 || sigValEl.valueStart >= sigValEl.end) {
    throw new Error("Arquivo CRL ASN.1 inválido (signatureValue ausente)");
  }
  const unusedBits = der[sigValEl.valueStart];
  if (unusedBits !== 0) {
    throw new Error("Arquivo CRL ASN.1 inválido (signatureValue com padding inesperado)");
  }
  const sigBytes = der.subarray(sigValEl.valueStart + 1, sigValEl.end);

  const issuerDer = Buffer.from(issuerCert.toSchema().toBER(false));
  const issuerX509 = new NodeX509Certificate(issuerDer);
  const verifier = createVerify(nodeAlgo);
  verifier.update(tbsBytes);
  verifier.end();
  if (!verifier.verify(issuerX509.publicKey, sigBytes)) {
    throw new Error("Assinatura da CRL não pôde ser verificada com o emissor");
  }

  // Caminha os campos de TBSCertList em streaming sem construir árvore ASN.1 completa
  let cursor = tbs.valueStart;
  const tbsEnd = tbs.end;

  // version INTEGER OPTIONAL
  if (cursor < tbsEnd) {
    const el = readDerElement(der, cursor);
    if (el.tag === 0x02) cursor = el.end;
  }
  // signature AlgorithmIdentifier
  if (cursor < tbsEnd) {
    const el = readDerElement(der, cursor);
    if (el.tag === 0x30) cursor = el.end;
  }
  // issuer Name
  if (cursor < tbsEnd) {
    const el = readDerElement(der, cursor);
    if (el.tag === 0x30) cursor = el.end;
  }
  // thisUpdate Time
  if (cursor < tbsEnd) {
    const el = readDerElement(der, cursor);
    if (el.tag === 0x17 || el.tag === 0x18) cursor = el.end;
  }
  // nextUpdate Time OPTIONAL
  let nextUpdate: Date | null = null;
  if (cursor < tbsEnd) {
    const el = readDerElement(der, cursor);
    if (el.tag === 0x17 || el.tag === 0x18) {
      nextUpdate = parseTinyAsn1Time(der.subarray(el.start, el.end));
      cursor = el.end;
    }
  }
  // revokedCertificates SEQUENCE OF SEQUENCE { userCertificate INTEGER, ... } OPTIONAL
  const revokedSerials = new Set<string>();
  if (cursor < tbsEnd) {
    const el = readDerElement(der, cursor);
    if (el.tag === 0x30) {
      let itemCursor = el.valueStart;
      while (itemCursor < el.end) {
        const entry = readDerElement(der, itemCursor);
        if (entry.tag !== 0x30) break;
        const serialEl = readDerElement(der, entry.valueStart);
        if (serialEl.tag === 0x02) {
          revokedSerials.add(normalizeSerialBuffer(der.subarray(serialEl.valueStart, serialEl.end)));
        }
        itemCursor = entry.end;
      }
    }
  }

  return { revokedSerials, nextUpdate };
}

interface CachedCrl {
  revokedSerials: Set<string>;
  expiresAt: number;
}

export class RevocationChecker {
  private readonly crlCache = new Map<string, CachedCrl>();
  private readonly fetchFn: FetchFn;
  private readonly dnsLookupFn: DnsLookupFn;
  private readonly ocspTimeoutMs: number;
  private readonly crlTimeoutMs: number;

  constructor(options?: {
    fetchFn?: FetchFn;
    dnsLookupFn?: DnsLookupFn;
    perRequestTimeoutMs?: number;
  }) {
    this.fetchFn = options?.fetchFn ?? ((input, init) => fetch(input, init));
    this.dnsLookupFn =
      options?.dnsLookupFn ?? ((hostname, opts) => lookup(hostname, opts));
    this.ocspTimeoutMs = options?.perRequestTimeoutMs ?? DEFAULT_OCSP_TIMEOUT_MS;
    this.crlTimeoutMs = options?.perRequestTimeoutMs ?? DEFAULT_CRL_TIMEOUT_MS;
  }

  private getCachedCrl(url: string): Set<string> | undefined {
    const entry = this.crlCache.get(url);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.crlCache.delete(url);
      return undefined;
    }
    return entry.revokedSerials;
  }

  private setCachedCrl(url: string, revokedSerials: Set<string>, nextUpdate: Date | null): void {
    let ttlMs = MIN_CRL_TTL_MS;
    if (nextUpdate instanceof Date) {
      const diff = nextUpdate.getTime() - Date.now();
      ttlMs = Math.min(MAX_CRL_TTL_MS, Math.max(MIN_CRL_TTL_MS, diff));
    }
    if (this.crlCache.size >= CRL_CACHE_CAP) {
      const firstKey = this.crlCache.keys().next().value;
      if (firstKey) this.crlCache.delete(firstKey);
    }
    this.crlCache.set(url, { revokedSerials, expiresAt: Date.now() + ttlMs });
  }

  async check(
    cert: pkijs.Certificate,
    issuerCert: pkijs.Certificate | null,
    remainingBudgetMs = 20_000,
  ): Promise<RevocationCheckResult> {
    const checkedAt = new Date().toISOString();
    const ocspTimeoutMs = Math.min(this.ocspTimeoutMs, remainingBudgetMs);
    const crlTimeoutMs = Math.min(this.crlTimeoutMs, remainingBudgetMs);
    if (remainingBudgetMs <= 0) {
      return {
        status: "UNAVAILABLE",
        method: null,
        checkedAt,
        details: "Orçamento de tempo esgotado antes da consulta de revogação.",
      };
    }

    if (!issuerCert) {
      return {
        status: "UNAVAILABLE",
        method: null,
        checkedAt,
        details: "Certificado emissor ausente para validar OCSP/CRL.",
      };
    }

    const ocspUrls = extractOcspUrls(cert);
    const crlUrls = extractCrlUrls(cert);

    // 1. OCSP prioritário
    for (const url of ocspUrls) {
      try {
        const res = await this.checkOcsp(url, cert, issuerCert, ocspTimeoutMs);
        if (res.status === "GOOD" || res.status === "REVOKED") {
          return { ...res, checkedAt };
        }
      } catch {
        // Fallback para próximo endpoint ou CRL
      }
    }

    // 2. CRL fallback
    let lastCrlError = "Nenhum endpoint OCSP/CRL disponível no certificado.";
    for (const url of crlUrls) {
      try {
        const res = await this.checkCrl(url, cert, issuerCert, crlTimeoutMs);
        if (res.status === "GOOD" || res.status === "REVOKED") {
          return { ...res, checkedAt };
        }
      } catch (err) {
        lastCrlError = err instanceof Error ? err.message : String(err);
      }
    }

    return {
      status: "UNAVAILABLE",
      method: null,
      checkedAt,
      details: lastCrlError,
    };
  }

  private async checkOcsp(
    url: string,
    cert: pkijs.Certificate,
    issuerCert: pkijs.Certificate,
    timeoutMs: number,
  ): Promise<Omit<RevocationCheckResult, "checkedAt">> {
    const ocspReq = new pkijs.OCSPRequest();
    await ocspReq.createForCertificate(cert, {
      hashAlgorithm: "SHA-1",
      issuerCertificate: issuerCert,
    });
    const reqDer = Buffer.from(ocspReq.toSchema(true).toBER(false));

    const respBytes = await safeFetchBytes(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/ocsp-request",
          Accept: "application/ocsp-response",
        },
        body: reqDer,
      },
      {
        timeoutMs,
        maxBytes: MAX_OCSP_BYTES,
        dnsLookupFn: this.dnsLookupFn,
        fetchFn: this.fetchFn,
      },
    );

    const asn1 = asn1js.fromBER(toArrayBuffer(respBytes));
    if (asn1.offset === -1) {
      throw new Error("Resposta OCSP ASN.1 inválida");
    }
    const ocspResp = new pkijs.OCSPResponse({ schema: asn1.result });
    if (ocspResp.responseStatus.valueBlock.valueDec !== 0 || !ocspResp.responseBytes) {
      throw new Error("Resposta OCSP não bem-sucedida");
    }

    const basicAsn1 = asn1js.fromBER(
      toArrayBuffer(ocspResp.responseBytes.response.valueBlock.valueHexView),
    );
    if (basicAsn1.offset === -1) {
      throw new Error("BasicOCSPResponse inválido");
    }
    const basicResp = new pkijs.BasicOCSPResponse({ schema: basicAsn1.result });

    const targetSerial = normalizeSerialHex(cert.serialNumber);
    const single = basicResp.tbsResponseData.responses.find(
      (r) => normalizeSerialHex(r.certID.serialNumber) === targetSerial,
    );
    if (!single) {
      throw new Error("Resposta OCSP não contém o número de série consultado");
    }

    // certStatus: tag 0 = good, tag 1 = revoked, tag 2 = unknown
    const statusTag = single.certStatus?.idBlock?.tagNumber;
    if (statusTag === 0) {
      return {
        status: "GOOD",
        method: "OCSP",
        details: "Certificado ativo conforme resposta OCSP.",
      };
    }
    if (statusTag === 1) {
      return {
        status: "REVOKED",
        method: "OCSP",
        details: "Certificado revogado conforme resposta OCSP.",
      };
    }

    throw new Error("Status OCSP desconhecido");
  }

  private async checkCrl(
    url: string,
    cert: pkijs.Certificate,
    issuerCert: pkijs.Certificate,
    timeoutMs: number,
  ): Promise<Omit<RevocationCheckResult, "checkedAt">> {
    let revokedSerials = this.getCachedCrl(url);
    if (!revokedSerials) {
      const raw = await safeFetchBytes(
        url,
        { method: "GET" },
        {
          timeoutMs,
          maxBytes: MAX_CRL_BYTES,
          dnsLookupFn: this.dnsLookupFn,
          fetchFn: this.fetchFn,
        },
      );
      const maybeText = raw.subarray(0, 64).toString("latin1");
      const der = maybeText.includes("BEGIN X509 CRL")
        ? pemToDer(raw.toString("latin1"))
        : raw;

      const parsed = parseAndVerifyCrlDer(der, issuerCert);
      revokedSerials = parsed.revokedSerials;
      this.setCachedCrl(url, revokedSerials, parsed.nextUpdate);
    }

    const targetSerial = normalizeSerialHex(cert.serialNumber);
    if (revokedSerials.has(targetSerial)) {
      return {
        status: "REVOKED",
        method: "CRL",
        details: "Certificado encontrado na Lista de Certificados Revogados (CRL).",
      };
    }

    return {
      status: "GOOD",
      method: "CRL",
      details: "Certificado ativo conforme CRL verificada.",
    };
  }
}
