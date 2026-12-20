import { lookup } from "dns/promises";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import type { CertificateOrigin } from "@atrium/shared";
import {
  safeFetchBytes,
  type DnsLookupFn,
  type FetchFn,
} from "./revocation-checker";
import {
  classifyCertificateOrigin,
  parsePkijsCertificate,
  pemToDer,
  readDnAttribute,
  toArrayBuffer,
  type TrustedCertificateEntry,
} from "./trust-store";

export interface ChainValidationResult {
  commonName: string;
  issuer: string;
  serialNumber: string;
  document: string | null;
  origin: CertificateOrigin;
  validFrom: string;
  validTo: string;
  withinValidityWindow: boolean;
  chainValid: boolean;
  issuerCert: pkijs.Certificate | null;
  chainCerts: pkijs.Certificate[];
}

const OID_SAN = "2.5.29.17";
const OID_AIA = "1.3.6.1.5.5.7.1.1";
const OID_AD_CA_ISSUERS = "1.3.6.1.5.5.7.48.2";
const OID_ICP_PF = "2.16.76.1.3.1";
const OID_ICP_PJ = "2.16.76.1.3.3";
const OID_ICP_RESP_PJ = "2.16.76.1.3.4";

const AIA_MAX_BYTES = 256 * 1024; // 256 KB
const AIA_TIMEOUT_MS = 5_000;
const AIA_MAX_DEPTH = 4;
const AIA_MAX_FETCHES = 6;
const AIA_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 h
const AIA_CACHE_CAP = 100;

interface CachedAiaEntry {
  certs: pkijs.Certificate[];
  expiresAt: number;
}

const aiaCertCache = new Map<string, CachedAiaEntry>();

export interface ValidateChainOptions {
  remainingBudgetMs?: number;
  fetchFn?: FetchFn;
  dnsLookupFn?: DnsLookupFn;
  enableAiaFetch?: boolean;
}

function formatCpf(digits: string): string {
  return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}

function formatCnpj(digits: string): string {
  return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
}

function decodeOtherNameText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const v = value as { valueBlock?: { value?: unknown; valueHexView?: Uint8Array } };
  if (typeof v.valueBlock?.value === "string") return v.valueBlock.value;
  if (v.valueBlock?.valueHexView && v.valueBlock.valueHexView.length > 0) {
    return Buffer.from(v.valueBlock.valueHexView).toString("utf8");
  }
  if (Array.isArray(v.valueBlock?.value)) {
    return v.valueBlock.value.map(decodeOtherNameText).join("");
  }
  return "";
}

function extractOtherNameParts(entryValue: unknown): { oid: string; rawText: string } | null {
  if (!entryValue || typeof entryValue !== "object") return null;

  // Formato pkijs OtherName ({ typeId, value })
  const asOther = entryValue as { typeId?: unknown; value?: unknown };
  if (typeof asOther.typeId === "string" && asOther.value) {
    return { oid: asOther.typeId, rawText: decodeOtherNameText(asOther.value) };
  }

  // Formato asn1js.Sequence ([ObjectIdentifier, Constructed([OctetString|PrintableString|UTF8String])])
  const seq = entryValue as asn1js.Sequence;
  const blocks = seq?.valueBlock?.value;
  if (!Array.isArray(blocks) || blocks.length < 2) return null;
  const oidNode = blocks[0] as asn1js.ObjectIdentifier;
  const oid = oidNode?.valueBlock?.toString?.() ?? "";
  const wrapped = blocks[1] as asn1js.Constructed;
  const inner = wrapped?.valueBlock?.value?.[0] ?? blocks[1];
  return { oid, rawText: decodeOtherNameText(inner) };
}

export function extractIcpBrasilDocument(cert: pkijs.Certificate): string | null {
  const sanExt = cert.extensions?.find((e) => e.extnID === OID_SAN);
  if (!sanExt) return null;

  let altNames = sanExt.parsedValue as pkijs.GeneralNames | undefined;
  if ((!altNames || !altNames.names?.length) && sanExt.extnValue?.valueBlock?.valueHexView) {
    try {
      const sanAsn1 = asn1js.fromBER(toArrayBuffer(sanExt.extnValue.valueBlock.valueHexView));
      if (sanAsn1.offset !== -1) {
        altNames = new pkijs.GeneralNames({ schema: sanAsn1.result });
      }
    } catch {
      altNames = undefined;
    }
  }
  if (!altNames?.names?.length) return null;

  for (const name of altNames.names) {
    if (name.type !== 0 || !name.value) continue; // otherName = [0]
    const parts = extractOtherNameParts(name.value);
    if (!parts) continue;
    const digits = parts.rawText.replace(/\D/g, "");

    if (parts.oid === OID_ICP_PJ && digits.length >= 14) {
      return formatCnpj(digits.slice(0, 14));
    }
    if (parts.oid === OID_ICP_PF || parts.oid === OID_ICP_RESP_PJ) {
      // Padrão ICP-Brasil/gov.br: primeiros 8 dígitos = DDMMAAAA, próximos 11 = CPF
      if (digits.length >= 19) {
        return formatCpf(digits.slice(8, 19));
      }
      if (digits.length === 11) {
        return formatCpf(digits);
      }
    }
  }

  return null;
}

function extractSerial(cert: pkijs.Certificate): string {
  return Buffer.from(cert.serialNumber.valueBlock.valueHexView).toString("hex").toUpperCase();
}

function certIdentityKey(cert: pkijs.Certificate): string {
  return `${extractSerial(cert)}::${readDnAttribute(cert.subject, "2.5.4.3")}`;
}

export function extractCaIssuersUrls(cert: pkijs.Certificate): string[] {
  const ext = cert.extensions?.find((e) => e.extnID === OID_AIA);
  if (!ext) return [];

  let aia = ext.parsedValue as pkijs.InfoAccess | undefined;
  if ((!aia || !aia.accessDescriptions?.length) && ext.extnValue?.valueBlock?.valueHexView) {
    try {
      const asn1 = asn1js.fromBER(toArrayBuffer(ext.extnValue.valueBlock.valueHexView));
      if (asn1.offset !== -1) {
        aia = new pkijs.InfoAccess({ schema: asn1.result });
      }
    } catch {
      aia = undefined;
    }
  }
  if (!aia?.accessDescriptions?.length) return [];

  const urls: string[] = [];
  for (const desc of aia.accessDescriptions) {
    if (desc.accessMethod === OID_AD_CA_ISSUERS && desc.accessLocation?.type === 6) {
      const value = desc.accessLocation.value;
      if (typeof value === "string" && /^https?:\/\//i.test(value)) {
        urls.push(value);
      }
    }
  }
  return urls;
}

export function parseCertificatesFromBytes(raw: Buffer): pkijs.Certificate[] {
  const certs: pkijs.Certificate[] = [];
  const maybeText = raw.subarray(0, 128).toString("latin1");

  // 1. PEM (um ou mais blocos CERTIFICATE)
  if (maybeText.includes("BEGIN CERTIFICATE")) {
    const fullText = raw.toString("latin1");
    const matches = fullText.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) ?? [];
    for (const block of matches) {
      try {
        certs.push(parsePkijsCertificate(pemToDer(block)));
      } catch {
        // Ignora bloco inválido
      }
    }
    if (certs.length > 0) return certs;
  }

  // 2. DER PKCS#7 / .p7b / .p7c (SignedData.certificates)
  try {
    const asn1 = asn1js.fromBER(toArrayBuffer(raw));
    if (asn1.offset !== -1) {
      try {
        const ci = new pkijs.ContentInfo({ schema: asn1.result });
        if (ci.contentType === "1.2.840.113549.1.7.2" && ci.content) {
          const sd = new pkijs.SignedData({ schema: ci.content });
          const embedded = (sd.certificates ?? []).filter(
            (c): c is pkijs.Certificate => c instanceof pkijs.Certificate,
          );
          if (embedded.length > 0) return embedded;
        }
      } catch {
        // Não é PKCS#7 ContentInfo; tenta certificado X.509 direto
      }

      // 3. Certificado X.509 DER simples
      certs.push(new pkijs.Certificate({ schema: asn1.result }));
    }
  } catch {
    // Retorna lista vazia
  }

  return certs;
}

async function fetchAiaIntermediates(
  seedCerts: pkijs.Certificate[],
  opts?: ValidateChainOptions,
): Promise<pkijs.Certificate[]> {
  const fetchFn: FetchFn = opts?.fetchFn ?? ((input, init) => fetch(input, init));
  const dnsLookupFn: DnsLookupFn = opts?.dnsLookupFn ?? ((hostname, o) => lookup(hostname, o));
  const startedAt = Date.now();
  const budgetMs = opts?.remainingBudgetMs ?? 10_000;

  const seenCerts = new Set<string>(seedCerts.map(certIdentityKey));
  const seenUrls = new Set<string>();
  const collected: pkijs.Certificate[] = [];

  let frontier = [...seedCerts];
  let fetchesDone = 0;

  for (let depth = 0; depth < AIA_MAX_DEPTH && frontier.length > 0; depth += 1) {
    const nextFrontier: pkijs.Certificate[] = [];

    for (const cert of frontier) {
      const urls = extractCaIssuersUrls(cert);
      for (const url of urls) {
        if (seenUrls.has(url)) continue;
        seenUrls.add(url);

        const cached = aiaCertCache.get(url);
        let certs: pkijs.Certificate[];
        if (cached && cached.expiresAt > Date.now()) {
          certs = cached.certs;
        } else {
          if (fetchesDone >= AIA_MAX_FETCHES) {
            return collected;
          }
          const remaining = budgetMs - (Date.now() - startedAt);
          if (remaining <= 100) {
            return collected;
          }
          fetchesDone += 1;
          try {
            const raw = await safeFetchBytes(
              url,
              { method: "GET" },
              {
                timeoutMs: Math.min(AIA_TIMEOUT_MS, remaining),
                maxBytes: AIA_MAX_BYTES,
                dnsLookupFn,
                fetchFn,
              },
            );
            certs = parseCertificatesFromBytes(raw);
            if (certs.length > 0) {
              if (aiaCertCache.size >= AIA_CACHE_CAP) {
                const firstKey = aiaCertCache.keys().next().value;
                if (firstKey) aiaCertCache.delete(firstKey);
              }
              aiaCertCache.set(url, { certs, expiresAt: Date.now() + AIA_CACHE_TTL_MS });
            }
          } catch {
            certs = [];
          }
        }

        for (const candidate of certs) {
          const key = certIdentityKey(candidate);
          if (!seenCerts.has(key)) {
            seenCerts.add(key);
            collected.push(candidate);
            nextFrontier.push(candidate);
          }
        }
      }
    }

    frontier = nextFrontier;
  }

  return collected;
}

function certDerEquals(a: pkijs.Certificate, b: pkijs.Certificate): boolean {
  if (a.tbsView?.length && b.tbsView?.length) {
    return Buffer.from(a.tbsView).equals(Buffer.from(b.tbsView));
  }
  return certIdentityKey(a) === certIdentityKey(b);
}

async function runChainValidation(
  signerCert: pkijs.Certificate,
  candidateCerts: pkijs.Certificate[],
  trustedRoots: TrustedCertificateEntry[],
  verificationDate: Date,
): Promise<{
  chainValid: boolean;
  chainCerts: pkijs.Certificate[];
  matchedOriginHint?: CertificateOrigin;
}> {
  const trustedCerts = trustedRoots.map((t) => t.certificate);
  try {
    // pkijs.CertificateChainValidationEngine deduplica localCerts removendo duplicatas
    // posteriores e usa localCerts[last] como folha (leafCert). Removemos signerCert de
    // candidateCerts para garantir que signerCert seja sempre o único último elemento.
    const seen = new Set<string>();
    const nonLeafCerts: pkijs.Certificate[] = [];
    for (const c of candidateCerts) {
      if (certDerEquals(c, signerCert)) continue;
      const key = certIdentityKey(c);
      if (seen.has(key)) continue;
      seen.add(key);
      nonLeafCerts.push(c);
    }

    const engine = new pkijs.CertificateChainValidationEngine({
      trustedCerts,
      certs: [...nonLeafCerts, signerCert],
      checkDate: verificationDate,
    });
    const result = await engine.verify();
    let chainValid = result.result === true;
    let chainCerts: pkijs.Certificate[] = [signerCert];
    let matchedOriginHint: CertificateOrigin | undefined;
    if (result.certificatePath && result.certificatePath.length > 0) {
      chainCerts = result.certificatePath;
      if (!certDerEquals(chainCerts[0], signerCert)) {
        chainValid = false;
      }
      const rootCert = chainCerts[chainCerts.length - 1];
      const rootSerial = extractSerial(rootCert);
      const found = trustedRoots.find(
        (t) => extractSerial(t.certificate) === rootSerial,
      );
      matchedOriginHint = found?.origin;
    }
    return { chainValid, chainCerts, matchedOriginHint };
  } catch {
    return { chainValid: false, chainCerts: [signerCert] };
  }
}

export async function validateCertificateChain(
  signerCert: pkijs.Certificate,
  embeddedCerts: pkijs.Certificate[],
  trustedRoots: TrustedCertificateEntry[],
  verificationDate: Date = new Date(),
  opts?: ValidateChainOptions,
): Promise<ChainValidationResult> {
  const commonName = readDnAttribute(signerCert.subject, "2.5.4.3") || "Desconhecido";
  const issuer = readDnAttribute(signerCert.issuer, "2.5.4.3") || "Desconhecido";
  const serialNumber = extractSerial(signerCert);
  const validFromDate = signerCert.notBefore.value;
  const validToDate = signerCert.notAfter.value;
  const withinValidityWindow =
    verificationDate.getTime() >= validFromDate.getTime() &&
    verificationDate.getTime() <= validToDate.getTime();

  const document = extractIcpBrasilDocument(signerCert);

  let chainValid = false;
  let chainCerts: pkijs.Certificate[] = [signerCert];
  let matchedOriginHint: CertificateOrigin | undefined;

  if (trustedRoots.length > 0) {
    // 1. Caminho rápido: valida apenas com certificados embutidos no PDF
    const initial = await runChainValidation(
      signerCert,
      embeddedCerts,
      trustedRoots,
      verificationDate,
    );
    chainValid = initial.chainValid;
    chainCerts = initial.chainCerts;
    matchedOriginHint = initial.matchedOriginHint;

    // 2. Fallback AIA caIssuers: busca intermediárias ausentes (com anti-SSRF e cache)
    if (!chainValid && opts?.enableAiaFetch !== false) {
      const fetchedIntermediates = await fetchAiaIntermediates(
        [signerCert, ...embeddedCerts],
        opts,
      );
      if (fetchedIntermediates.length > 0) {
        const retried = await runChainValidation(
          signerCert,
          [...embeddedCerts, ...fetchedIntermediates],
          trustedRoots,
          verificationDate,
        );
        chainValid = retried.chainValid;
        chainCerts = retried.chainCerts;
        matchedOriginHint = retried.matchedOriginHint;
      }
    }
  }

  const issuerCert =
    chainCerts
      .slice(1)
      .find((c) => readDnAttribute(c.subject, "2.5.4.3") === issuer) ??
    (chainCerts.length > 1 ? chainCerts[1] : null);
  const chainText = [
    commonName,
    issuer,
    ...chainCerts.map((c) => `${readDnAttribute(c.subject, "2.5.4.3")} ${readDnAttribute(c.subject, "2.5.4.10")}`),
  ].join(" ");
  const origin = chainValid
    ? classifyCertificateOrigin(chainText, matchedOriginHint)
    : classifyCertificateOrigin(chainText);

  return {
    commonName,
    issuer,
    serialNumber,
    document,
    origin,
    validFrom: validFromDate.toISOString(),
    validTo: validToDate.toISOString(),
    withinValidityWindow,
    chainValid,
    issuerCert,
    chainCerts,
  };
}
