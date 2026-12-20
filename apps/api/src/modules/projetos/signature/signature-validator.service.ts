import { Injectable, Logger } from "@nestjs/common";
import { extname } from "path";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import type {
  PdfSignerReport,
  PdfValidationReport,
  RevocationStatus,
  ValidationErrorCode,
} from "@atrium/shared";
import { validateCertificateChain } from "./certificate-chain";
import { extractPdfSignatures } from "./pdf-byte-range";
import { RevocationChecker, type DnsLookupFn, type FetchFn } from "./revocation-checker";
import { verifySignatureTimestamp } from "./timestamp-verifier";
import {
  ensurePkiCryptoEngine,
  loadTrustedCertificates,
  toArrayBuffer,
  type TrustedCertificateEntry,
} from "./trust-store";

export interface ValidatePdfOptions {
  trustedRoots?: TrustedCertificateEntry[];
  deadlineMs?: number;
  fileId?: string;
  revocationChecker?: RevocationChecker;
  aiaFetchFn?: FetchFn;
  aiaDnsLookupFn?: DnsLookupFn;
}

export interface ValidatePdfOutput {
  assinaturaValida: boolean | null;
  relatorioValidacao: PdfValidationReport;
}

const DEFAULT_GLOBAL_TIMEOUT_MS = 20_000;
const OID_SIGNING_TIME = "1.2.840.113549.1.9.5";

function extractSigningTime(signerInfo: pkijs.SignerInfo): string | null {
  const attr = signerInfo.signedAttrs?.attributes?.find(
    (a) => a.type === OID_SIGNING_TIME,
  );
  const val = attr?.values?.[0] as { toDate?: () => Date } | undefined;
  if (val && typeof val.toDate === "function") {
    try {
      return val.toDate().toISOString();
    } catch {
      return null;
    }
  }
  return null;
}

function findSignerCert(
  signedData: pkijs.SignedData,
  signerInfo: pkijs.SignerInfo,
): { signerCert: pkijs.Certificate | null; embeddedCerts: pkijs.Certificate[] } {
  const embeddedCerts = (signedData.certificates ?? []).filter(
    (c): c is pkijs.Certificate => c instanceof pkijs.Certificate,
  );
  if (embeddedCerts.length === 0) {
    return { signerCert: null, embeddedCerts };
  }
  const sid = signerInfo.sid as pkijs.IssuerAndSerialNumber | undefined;
  if (sid?.serialNumber) {
    const target = Buffer.from(sid.serialNumber.valueBlock.valueHexView).toString("hex");
    const matched = embeddedCerts.find(
      (c) => Buffer.from(c.serialNumber.valueBlock.valueHexView).toString("hex") === target,
    );
    if (matched) return { signerCert: matched, embeddedCerts };
  }
  return { signerCert: embeddedCerts[0], embeddedCerts };
}

@Injectable()
export class SignatureValidatorService {
  private readonly logger = new Logger(SignatureValidatorService.name);
  private readonly defaultRevocationChecker = new RevocationChecker();

  async validateBuffer(
    buffer: Buffer,
    filename: string,
    opts?: ValidatePdfOptions,
  ): Promise<ValidatePdfOutput> {
    const startedAt = Date.now();
    const globalTimeoutMs = opts?.deadlineMs ?? DEFAULT_GLOBAL_TIMEOUT_MS;
    const deadline = startedAt + globalTimeoutMs;
    const checkedAt = new Date(startedAt).toISOString();

    const finish = (
      assinaturaValida: boolean | null,
      report: Omit<PdfValidationReport, "schemaVersion" | "mode" | "checkedAt" | "durationMs">,
    ): ValidatePdfOutput => {
      const durationMs = Date.now() - startedAt;
      const fullReport: PdfValidationReport = {
        schemaVersion: 1,
        mode: "STRICT_ONLINE",
        checkedAt,
        durationMs,
        ...report,
      };
      this.logger.log(
        JSON.stringify({
          event: "pdf_signature_validated",
          fileId: opts?.fileId ?? null,
          durationMs,
          overallStatus: fullReport.overallStatus,
          errorCode: fullReport.errorCode ?? null,
          totalSignatures: fullReport.totalSignatures,
          validSignatures: fullReport.validSignatures,
        }),
      );
      return { assinaturaValida, relatorioValidacao: fullReport };
    };

    // 1. Apenas PDF suportado
    const ext = extname(filename || "").toLowerCase();
    if (ext !== ".pdf") {
      return finish(false, {
        overallStatus: "INVALID",
        totalSignatures: 0,
        validSignatures: 0,
        errorCode: "UNSUPPORTED_FORMAT",
        summary: `Formato "${ext || "desconhecido"}" não suporta validação automática de assinatura digital.`,
        signers: [],
      });
    }

    ensurePkiCryptoEngine();
    const trustedRoots = opts?.trustedRoots ?? loadTrustedCertificates();
    const revocationChecker = opts?.revocationChecker ?? this.defaultRevocationChecker;

    // 2. Extrai todos os blocos /ByteRange + /Contents
    const extracted = extractPdfSignatures(buffer);
    if (!extracted.ok) {
      return finish(false, {
        overallStatus: "INVALID",
        totalSignatures: 0,
        validSignatures: 0,
        errorCode: extracted.errorCode,
        summary: extracted.message,
        signers: [],
      });
    }

    const signers: PdfSignerReport[] = [];

    // 3. Avalia cada assinatura encontrada (regra RN-08: todas devem ser válidas)
    for (const sig of extracted.signatures) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        return finish(null, {
          overallStatus: "PENDING",
          totalSignatures: extracted.signatures.length,
          validSignatures: signers.filter((s) => s.signatureValid).length,
          errorCode: "VALIDATION_TIMEOUT",
          summary: "Tempo limite global de 15s excedido durante a validação das assinaturas.",
          signers,
        });
      }

      const errors: { code: ValidationErrorCode; message: string }[] = [];
      let cryptoValid = false;
      let chainValid = false;
      let withinValidityWindow = false;
      let revocationStatus: RevocationStatus = "NOT_CHECKED";
      let revocationMethod: "OCSP" | "CRL" | null = null;
      let revocationCheckedAt: string | null = null;
      let revocationDetails: string | null = null;
      let timestampStatus: PdfSignerReport["timestampStatus"] = "MISSING";
      let timestampTime: string | null = null;
      let timestampAuthority: string | null = null;
      let commonName = "Desconhecido";
      let document: string | null = null;
      let issuer = "Desconhecido";
      let serialNumber = "—";
      let origin: PdfSignerReport["origin"] = "DESCONHECIDA";
      let signedAt: string | null = null;
      let validFrom = checkedAt;
      let validTo = checkedAt;

      if (!sig.byteRangeIntact) {
        errors.push({
          code: "BYTE_RANGE_MISMATCH",
          message: "O documento sofreu alterações fora da faixa de bytes assinada (/ByteRange).",
        });
      }

      try {
        const ciAsn1 = asn1js.fromBER(toArrayBuffer(sig.cmsDer));
        if (ciAsn1.offset === -1) {
          throw new Error("Container CMS/PKCS#7 inválido (ASN.1).");
        }
        const contentInfo = new pkijs.ContentInfo({ schema: ciAsn1.result });
        const signedData = new pkijs.SignedData({ schema: contentInfo.content });
        const signerInfo = signedData.signerInfos?.[0];
        if (!signerInfo) {
          throw new Error("SignerInfo ausente no container CMS/PKCS#7.");
        }

        signedAt = extractSigningTime(signerInfo);

        // Verifica assinatura criptográfica sobre os bytes de /ByteRange
        if (sig.byteRangeIntact) {
          cryptoValid = await signedData.verify({
            signer: 0,
            data: toArrayBuffer(sig.signedData),
            checkChain: false,
          });
          if (!cryptoValid) {
            errors.push({
              code: "INVALID_CRYPTO_SIGNATURE",
              message: "Assinatura criptográfica inválida para o conteúdo do PDF.",
            });
          }
        }

        const { signerCert, embeddedCerts } = findSignerCert(signedData, signerInfo);
        if (!signerCert) {
          errors.push({
            code: "UNTRUSTED_CHAIN",
            message: "Certificado do signatário ausente no container CMS.",
          });
        } else {
          // Primeiro verifica TSA para obter data de referência confiável (quando presente)
          const tsaResult = await verifySignatureTimestamp(
            signerInfo,
            extracted.docTimeStamps,
            trustedRoots,
            revocationChecker,
            Math.max(100, deadline - Date.now()),
          );
          timestampStatus = tsaResult.status;
          timestampTime = tsaResult.timestampTime;
          timestampAuthority = tsaResult.timestampAuthority;

          const verificationDate = tsaResult.timestampTime
            ? new Date(tsaResult.timestampTime)
            : new Date(startedAt);

          const chain = await validateCertificateChain(
            signerCert,
            embeddedCerts,
            trustedRoots,
            verificationDate,
            {
              remainingBudgetMs: Math.max(100, deadline - Date.now()),
              fetchFn: opts?.aiaFetchFn,
              dnsLookupFn: opts?.aiaDnsLookupFn,
            },
          );
          commonName = chain.commonName;
          document = chain.document;
          issuer = chain.issuer;
          serialNumber = chain.serialNumber;
          origin = chain.origin;
          validFrom = chain.validFrom;
          validTo = chain.validTo;
          withinValidityWindow = chain.withinValidityWindow;
          chainValid = chain.chainValid;

          // TSA é opcional/informativo quando ausente e o certificado está vigente
          // (compatível com Assinador Serpro, validar.iti.gov.br e gov.br).
          // Se o TSA estiver presente mas inválido/indisponível, mantém o erro.
          if (tsaResult.status !== "MISSING") {
            errors.push(...tsaResult.errors);
          }

          if (!chain.withinValidityWindow) {
            errors.push({
              code: "CERTIFICATE_EXPIRED",
              message: "Certificado fora da janela de validade na data da verificação.",
            });
          }

          if (!chain.chainValid) {
            errors.push({
              code: "UNTRUSTED_CHAIN",
              message: "Cadeia de certificação não ancorada em raiz confiável (ICP-Brasil / gov.br).",
            });
          } else {
            // Regra anti-SSRF: consulta LCR/OCSP apenas para certificados de cadeia validada
            const rev = await revocationChecker.check(
              signerCert,
              chain.issuerCert,
              deadline - Date.now(),
            );
            revocationStatus = rev.status;
            revocationMethod = rev.method;
            revocationCheckedAt = rev.checkedAt;
            revocationDetails = rev.details;

            if (rev.status === "REVOKED") {
              errors.push({
                code: "CERTIFICATE_REVOKED",
                message: rev.details,
              });
            } else if (rev.status === "UNAVAILABLE") {
              errors.push({
                code: "REVOCATION_UNAVAILABLE",
                message: `Consulta online de revogação (OCSP/CRL) indisponível: ${rev.details}`,
              });
            }
          }
        }
      } catch (err) {
        errors.push({
          code: "INVALID_CRYPTO_SIGNATURE",
          message: `Erro ao inspecionar assinatura CMS: ${err instanceof Error ? err.message : String(err)}`,
        });
      }

      const timestampOk =
        timestampStatus === "VALID" || timestampStatus === "MISSING";
      const signatureValid =
        sig.byteRangeIntact &&
        cryptoValid &&
        chainValid &&
        withinValidityWindow &&
        revocationStatus === "GOOD" &&
        timestampOk;

      signers.push({
        index: sig.index,
        commonName,
        document,
        issuer,
        serialNumber,
        origin,
        signedAt,
        validFrom,
        validTo,
        byteRangeIntact: sig.byteRangeIntact,
        cryptoValid,
        chainValid,
        withinValidityWindow,
        revocationStatus,
        revocationMethod,
        revocationCheckedAt,
        revocationDetails,
        timestampStatus,
        timestampTime,
        timestampAuthority,
        signatureValid,
        errors,
      });
    }

    const totalSignatures = signers.length;
    const validSignatures = signers.filter((s) => s.signatureValid).length;

    const hasHardFailure = signers.some((s) =>
      s.errors.some(
        (e) =>
          e.code !== "REVOCATION_UNAVAILABLE" &&
          e.code !== "VALIDATION_TIMEOUT",
      ),
    );
    const hasPendingNetwork = signers.some(
      (s) =>
        s.revocationStatus === "UNAVAILABLE" ||
        s.timestampStatus === "UNAVAILABLE" ||
        s.errors.some((e) => e.code === "REVOCATION_UNAVAILABLE" || e.code === "VALIDATION_TIMEOUT"),
    );

    if (validSignatures === totalSignatures) {
      const allHaveTsa = signers.every((s) => s.timestampStatus === "VALID");
      return finish(true, {
        overallStatus: "VALID",
        totalSignatures,
        validSignatures,
        errorCode: null,
        summary: allHaveTsa
          ? `Todas as ${totalSignatures} assinatura(s) validadas online (cadeia confiável, revogação e carimbo de tempo).`
          : `Todas as ${totalSignatures} assinatura(s) validadas online (cadeia confiável e revogação verificadas).`,
        signers,
      });
    }

    if (hasHardFailure) {
      const errorCode: ValidationErrorCode =
        totalSignatures > 1 && validSignatures > 0
          ? "MULTIPLE_SIGNERS_FAILED"
          : signers.find((s) => s.errors.length > 0)?.errors[0]?.code ?? "INVALID_CRYPTO_SIGNATURE";
      return finish(false, {
        overallStatus: "INVALID",
        totalSignatures,
        validSignatures,
        errorCode,
        summary:
          totalSignatures > 1
            ? `${validSignatures} de ${totalSignatures} assinaturas válidas. Todas as assinaturas precisam ser válidas para aprovação.`
            : signers[0]?.errors[0]?.message ?? "Assinatura digital inválida.",
        signers,
      });
    }

    if (hasPendingNetwork) {
      return finish(null, {
        overallStatus: "PENDING",
        totalSignatures,
        validSignatures,
        errorCode: "REVOCATION_UNAVAILABLE",
        summary: "Não foi possível concluir a consulta online de revogação (OCSP/CRL). Tente revalidar novamente.",
        signers,
      });
    }

    return finish(false, {
      overallStatus: "INVALID",
      totalSignatures,
      validSignatures,
      errorCode: "INVALID_CRYPTO_SIGNATURE",
      summary: "Uma ou mais assinaturas não atenderam aos critérios de validação.",
      signers,
    });
  }
}
