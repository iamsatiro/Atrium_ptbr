import { existsSync, readdirSync, readFileSync } from "fs";
import { extname, join } from "path";
import { X509Certificate as NodeX509Certificate } from "crypto";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import type { CertificateOrigin } from "@atrium/shared";
import { EMBEDDED_TRUST_STORE } from "./trust-store-bundle";

export interface TrustedCertificateEntry {
  origin: CertificateOrigin;
  label: string;
  certificate: pkijs.Certificate;
  der: Buffer;
}

let cryptoEngineInitialized = false;

export function ensurePkiCryptoEngine(): void {
  if (cryptoEngineInitialized) return;
  const webCrypto = globalThis.crypto;
  if (!webCrypto?.subtle) {
    throw new Error("WebCrypto API indisponível neste runtime.");
  }
  pkijs.setEngine(
    "satyr-node-webcrypto",
    new pkijs.CryptoEngine({
      name: "satyr-node-webcrypto",
      crypto: webCrypto as Crypto,
      subtle: webCrypto.subtle as SubtleCrypto,
    }),
  );
  cryptoEngineInitialized = true;
}

export function pemToDer(pem: string): Buffer {
  const cleaned = pem
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  return Buffer.from(cleaned, "base64");
}

export function toArrayBuffer(buffer: Buffer | Uint8Array): ArrayBuffer {
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
}

export function parsePkijsCertificate(der: Buffer | Uint8Array): pkijs.Certificate {
  const asn1 = asn1js.fromBER(toArrayBuffer(der));
  if (asn1.offset === -1) {
    throw new Error("Certificado X.509 inválido (falha ASN.1 BER/DER)");
  }
  return new pkijs.Certificate({ schema: asn1.result });
}

export function readDnAttribute(dn: pkijs.RelativeDistinguishedNames, oid: string): string {
  const attr = dn.typesAndValues.find((tv) => tv.type === oid);
  if (!attr) return "";
  const val = attr.value?.valueBlock?.value;
  return typeof val === "string" ? val : String(val ?? "");
}

export function classifyCertificateOrigin(
  chainText: string,
  hint?: CertificateOrigin,
): CertificateOrigin {
  const normalized = chainText.toLowerCase();
  if (
    normalized.includes("governo federal") ||
    normalized.includes("gov.br") ||
    normalized.includes("assinatura avançada") ||
    normalized.includes("assinatura avancada")
  ) {
    return "GOV_BR";
  }
  if (normalized.includes("icp-brasil") || normalized.includes("ac raiz brasileira")) {
    return "ICP-BRASIL";
  }
  return hint ?? "DESCONHECIDA";
}

function loadCertFromFile(filePath: string): TrustedCertificateEntry | null {
  const ext = extname(filePath).toLowerCase();
  if (![".pem", ".crt", ".cer", ".der"].includes(ext)) return null;
  try {
    const raw = readFileSync(filePath);
    const x = new NodeX509Certificate(raw);
    const der = Buffer.from(x.raw);
    const certificate = parsePkijsCertificate(der);
    const cn = readDnAttribute(certificate.subject, "2.5.4.3");
    const org = readDnAttribute(certificate.subject, "2.5.4.10");
    return {
      origin: classifyCertificateOrigin(`${cn} ${org}`),
      label: cn || filePath,
      certificate,
      der,
    };
  } catch {
    return null;
  }
}

let cachedDefaultStore: TrustedCertificateEntry[] | null = null;
let cachedDir: string | undefined;

export function loadTrustedCertificates(
  extraDir: string | undefined = process.env.PKI_TRUST_STORE_DIR,
): TrustedCertificateEntry[] {
  ensurePkiCryptoEngine();

  if (cachedDefaultStore && cachedDir === extraDir) {
    return cachedDefaultStore;
  }

  const entries: TrustedCertificateEntry[] = [];

  for (const item of EMBEDDED_TRUST_STORE) {
    try {
      const der = pemToDer(item.pem);
      const certificate = parsePkijsCertificate(der);
      entries.push({
        origin: item.origin,
        label: item.label,
        certificate,
        der,
      });
    } catch {
      // Ignora entrada corrompida sem derrubar o carregamento
    }
  }

  if (extraDir && existsSync(extraDir)) {
    for (const file of readdirSync(extraDir)) {
      const entry = loadCertFromFile(join(extraDir, file));
      if (entry) entries.push(entry);
    }
  }

  cachedDefaultStore = entries;
  cachedDir = extraDir;
  return entries;
}
