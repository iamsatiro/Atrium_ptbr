import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import type { CertificateOrigin } from "@atrium/shared";
import {
  classifyCertificateOrigin,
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
const OID_ICP_PF = "2.16.76.1.3.1";
const OID_ICP_PJ = "2.16.76.1.3.3";
const OID_ICP_RESP_PJ = "2.16.76.1.3.4";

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

export async function validateCertificateChain(
  signerCert: pkijs.Certificate,
  embeddedCerts: pkijs.Certificate[],
  trustedRoots: TrustedCertificateEntry[],
  verificationDate: Date = new Date(),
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

  const trustedCerts = trustedRoots.map((t) => t.certificate);
  let chainValid = false;
  let chainCerts: pkijs.Certificate[] = [signerCert];
  let matchedOriginHint: CertificateOrigin | undefined;

  if (trustedCerts.length > 0) {
    try {
      const engine = new pkijs.CertificateChainValidationEngine({
        trustedCerts,
        certs: [...embeddedCerts, signerCert],
        checkDate: verificationDate,
      });
      const result = await engine.verify();
      chainValid = result.result === true;
      if (result.certificatePath && result.certificatePath.length > 0) {
        chainCerts = result.certificatePath;
        const rootCert = chainCerts[chainCerts.length - 1];
        const rootSerial = extractSerial(rootCert);
        const found = trustedRoots.find(
          (t) => extractSerial(t.certificate) === rootSerial,
        );
        matchedOriginHint = found?.origin;
      }
    } catch {
      chainValid = false;
    }
  }

  const issuerCert = chainCerts.length > 1 ? chainCerts[1] : null;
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
