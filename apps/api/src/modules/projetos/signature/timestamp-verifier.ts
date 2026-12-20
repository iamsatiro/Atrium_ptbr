import { createHash } from "crypto";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import type { TimestampStatus, ValidationErrorCode } from "@atrium/shared";
import { validateCertificateChain } from "./certificate-chain";
import type { ExtractedPdfSignature } from "./pdf-byte-range";
import type { RevocationChecker } from "./revocation-checker";
import { toArrayBuffer, type TrustedCertificateEntry } from "./trust-store";

export interface TimestampVerificationResult {
  status: TimestampStatus;
  timestampTime: string | null;
  timestampAuthority: string | null;
  errors: { code: ValidationErrorCode; message: string }[];
}

const OID_TIMESTAMP_TOKEN = "1.2.840.113549.1.9.16.2.14";

function hashOidToNodeAlgo(oid: string): string | null {
  switch (oid) {
    case "1.3.14.3.2.26":
      return "sha1";
    case "2.16.840.1.101.3.4.2.1":
      return "sha256";
    case "2.16.840.1.101.3.4.2.2":
      return "sha384";
    case "2.16.840.1.101.3.4.2.3":
      return "sha512";
    default:
      return null;
  }
}

function findSignerFromCms(cmsSigned: pkijs.SignedData): pkijs.Certificate | null {
  const signer = cmsSigned.signerInfos?.[0];
  if (!signer || !cmsSigned.certificates?.length) return null;
  const certs = cmsSigned.certificates.filter(
    (c): c is pkijs.Certificate => c instanceof pkijs.Certificate,
  );
  const sid = signer.sid as pkijs.IssuerAndSerialNumber | undefined;
  if (sid?.serialNumber) {
    const targetHex = Buffer.from(sid.serialNumber.valueBlock.valueHexView).toString("hex");
    const matched = certs.find(
      (c) =>
        Buffer.from(c.serialNumber.valueBlock.valueHexView).toString("hex") === targetHex,
    );
    if (matched) return matched;
  }
  return certs[0] ?? null;
}

async function verifyTstCms(
  cmsDer: Buffer,
  expectedTargetBytes: Buffer,
  trustedRoots: TrustedCertificateEntry[],
  revocationChecker: RevocationChecker,
  remainingBudgetMs: number,
): Promise<TimestampVerificationResult> {
  const errors: { code: ValidationErrorCode; message: string }[] = [];

  try {
    const ciAsn1 = asn1js.fromBER(toArrayBuffer(cmsDer));
    if (ciAsn1.offset === -1) {
      return {
        status: "INVALID",
        timestampTime: null,
        timestampAuthority: null,
        errors: [{ code: "TIMESTAMP_INVALID", message: "Token RFC 3161 corrompido (ASN.1 inválido)." }],
      };
    }

    const contentInfo = new pkijs.ContentInfo({ schema: ciAsn1.result });
    const signedData = new pkijs.SignedData({ schema: contentInfo.content });

    const eContent = signedData.encapContentInfo.eContent;
    if (!eContent) {
      return {
        status: "INVALID",
        timestampTime: null,
        timestampAuthority: null,
        errors: [{ code: "TIMESTAMP_INVALID", message: "TSTInfo ausente no carimbo de tempo." }],
      };
    }

    // eContent em CMS pode ser OCTET STRING direto ou Constructed contendo OCTET STRING
    let tstBytes = Buffer.from(
      new Uint8Array(
        typeof eContent.getValue === "function"
          ? eContent.getValue()
          : eContent.valueBlock.valueHexView,
      ),
    );
    let tstAsn1 = asn1js.fromBER(toArrayBuffer(tstBytes));
    if (tstAsn1.result instanceof asn1js.OctetString) {
      tstBytes = Buffer.from(new Uint8Array(tstAsn1.result.getValue()));
      tstAsn1 = asn1js.fromBER(toArrayBuffer(tstBytes));
    }
    if (tstAsn1.offset === -1) {
      return {
        status: "INVALID",
        timestampTime: null,
        timestampAuthority: null,
        errors: [{ code: "TIMESTAMP_INVALID", message: "TSTInfo inválido (ASN.1)." }],
      };
    }

    const tstInfo = new pkijs.TSTInfo({ schema: tstAsn1.result });
    const genTime = tstInfo.genTime;
    const timestampTime = genTime instanceof Date ? genTime.toISOString() : null;

    // 1. Confere messageImprint
    const digestAlgo = hashOidToNodeAlgo(tstInfo.messageImprint.hashAlgorithm.algorithmId);
    if (!digestAlgo) {
      return {
        status: "INVALID",
        timestampTime,
        timestampAuthority: null,
        errors: [{ code: "TIMESTAMP_INVALID", message: "Algoritmo de hash do carimbo de tempo não suportado." }],
      };
    }
    const computedHash = createHash(digestAlgo).update(expectedTargetBytes).digest();
    const imprintHash = Buffer.from(tstInfo.messageImprint.hashedMessage.valueBlock.valueHexView);
    if (!computedHash.equals(imprintHash)) {
      return {
        status: "INVALID",
        timestampTime,
        timestampAuthority: null,
        errors: [{ code: "TIMESTAMP_INVALID", message: "Hash do carimbo de tempo (messageImprint) não corresponde à assinatura." }],
      };
    }

    // 2. Verifica assinatura criptográfica do token TSA sobre TSTInfo
    // pkijs usa `data` em `tstInfo.verify({ data })` (messageImprint) e lê `eContent` automaticamente
    const cryptoValid = await signedData.verify({
      signer: 0,
      data: toArrayBuffer(expectedTargetBytes),
      checkChain: false,
    });
    if (!cryptoValid) {
      return {
        status: "INVALID",
        timestampTime,
        timestampAuthority: null,
        errors: [{ code: "TIMESTAMP_INVALID", message: "Assinatura criptográfica do carimbo de tempo inválida." }],
      };
    }

    // 3. Valida cadeia da TSA
    const tsaCert = findSignerFromCms(signedData);
    if (!tsaCert) {
      return {
        status: "INVALID",
        timestampTime,
        timestampAuthority: null,
        errors: [{ code: "TIMESTAMP_INVALID", message: "Certificado da TSA ausente no carimbo de tempo." }],
      };
    }

    const embeddedCerts = (signedData.certificates ?? []).filter(
      (c): c is pkijs.Certificate => c instanceof pkijs.Certificate,
    );
    const chainResult = await validateCertificateChain(
      tsaCert,
      embeddedCerts,
      trustedRoots,
      genTime instanceof Date ? genTime : new Date(),
    );

    if (!chainResult.chainValid) {
      errors.push({
        code: "TIMESTAMP_INVALID",
        message: "Cadeia de certificados da Autoridade de Carimbo de Tempo (TSA) não confiável.",
      });
      return {
        status: "INVALID",
        timestampTime,
        timestampAuthority: chainResult.commonName,
        errors,
      };
    }

    if (!chainResult.withinValidityWindow) {
      errors.push({
        code: "TIMESTAMP_INVALID",
        message: "Certificado da TSA fora da janela de validade na emissão do carimbo de tempo.",
      });
      return {
        status: "INVALID",
        timestampTime,
        timestampAuthority: chainResult.commonName,
        errors,
      };
    }

    // 4. Revogação online da TSA (modo estrito)
    const revocation = await revocationChecker.check(
      tsaCert,
      chainResult.issuerCert,
      remainingBudgetMs,
    );

    if (revocation.status === "REVOKED") {
      errors.push({
        code: "TIMESTAMP_INVALID",
        message: "Certificado da Autoridade de Carimbo de Tempo (TSA) está revogado.",
      });
      return {
        status: "INVALID",
        timestampTime,
        timestampAuthority: chainResult.commonName,
        errors,
      };
    }

    if (revocation.status !== "GOOD") {
      errors.push({
        code: "REVOCATION_UNAVAILABLE",
        message: `Não foi possível verificar revogação da TSA: ${revocation.details}`,
      });
      return {
        status: "UNAVAILABLE",
        timestampTime,
        timestampAuthority: chainResult.commonName,
        errors,
      };
    }

    return {
      status: "VALID",
      timestampTime,
      timestampAuthority: chainResult.commonName,
      errors: [],
    };
  } catch (err) {
    return {
      status: "INVALID",
      timestampTime: null,
      timestampAuthority: null,
      errors: [
        {
          code: "TIMESTAMP_INVALID",
          message: `Falha ao validar carimbo de tempo RFC 3161: ${err instanceof Error ? err.message : String(err)}`,
        },
      ],
    };
  }
}

export async function verifySignatureTimestamp(
  signerInfo: pkijs.SignerInfo,
  docTimeStamps: ExtractedPdfSignature[],
  trustedRoots: TrustedCertificateEntry[],
  revocationChecker: RevocationChecker,
  remainingBudgetMs: number,
): Promise<TimestampVerificationResult> {
  // 1. Procura atributo não-assinado id-aa-signatureTimeStampToken
  const tsAttr = signerInfo.unsignedAttrs?.attributes?.find(
    (attr) => attr.type === OID_TIMESTAMP_TOKEN,
  );
  if (tsAttr?.values?.[0]) {
    const tokenDer = Buffer.from(tsAttr.values[0].toBER(false));
    const sigBytes = Buffer.from(signerInfo.signature.valueBlock.valueHexView);
    return verifyTstCms(tokenDer, sigBytes, trustedRoots, revocationChecker, remainingBudgetMs);
  }

  // 2. Fallback: procura um /DocTimeStamp (ETSI.RFC3161) no documento
  if (docTimeStamps.length > 0) {
    const lastDts = docTimeStamps[docTimeStamps.length - 1];
    return verifyTstCms(
      lastDts.cmsDer,
      lastDts.signedData,
      trustedRoots,
      revocationChecker,
      remainingBudgetMs,
    );
  }

  return {
    status: "MISSING",
    timestampTime: null,
    timestampAuthority: null,
    errors: [
      {
        code: "TIMESTAMP_MISSING",
        message: "Carimbo de tempo RFC 3161 (TSA) ausente na assinatura.",
      },
    ],
  };
}
