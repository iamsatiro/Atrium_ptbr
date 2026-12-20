import "reflect-metadata";
import { describe, expect, it } from "bun:test";
import { createHash } from "crypto";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import { RevocationChecker } from "./revocation-checker";
import { SignatureValidatorService } from "./signature-validator.service";
import { ensurePkiCryptoEngine, type TrustedCertificateEntry } from "./trust-store";

async function generateKeyPair() {
  ensurePkiCryptoEngine();
  return globalThis.crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
}

async function issueCert(opts: {
  cn: string;
  serial: number;
  issuerCert?: pkijs.Certificate;
  issuerKey?: CryptoKey;
  isCa?: boolean;
}) {
  const keys = await generateKeyPair();
  const cert = new pkijs.Certificate();
  cert.version = 2;
  cert.serialNumber = new asn1js.Integer({ value: opts.serial });
  cert.subject.typesAndValues.push(
    new pkijs.AttributeTypeAndValue({
      type: "2.5.4.3",
      value: new asn1js.PrintableString({ value: opts.cn }),
    }),
  );
  cert.issuer.typesAndValues = opts.issuerCert
    ? opts.issuerCert.subject.typesAndValues
    : cert.subject.typesAndValues;
  cert.notBefore.value = new Date(Date.now() - 3_600_000);
  cert.notAfter.value = new Date(Date.now() + 86_400_000 * 30);
  cert.extensions = [];

  if (opts.isCa) {
    const bc = new pkijs.BasicConstraints({ cA: true });
    cert.extensions.push(
      new pkijs.Extension({
        extnID: "2.5.29.19",
        critical: true,
        extnValue: bc.toSchema().toBER(false),
        parsedValue: bc,
      }),
    );
  }

  await cert.subjectPublicKeyInfo.importKey(keys.publicKey);
  await cert.sign(opts.issuerKey ?? keys.privateKey, "SHA-256");
  return { cert, keys };
}

async function buildTimestampToken(
  targetSignatureBytes: Buffer,
  tsaCert: pkijs.Certificate,
  tsaPrivateKey: CryptoKey,
  caCert: pkijs.Certificate,
): Promise<Buffer> {
  const digest = createHash("sha256").update(targetSignatureBytes).digest();
  const tstInfo = new pkijs.TSTInfo({
    version: 1,
    policy: "1.2.3.4",
    messageImprint: new pkijs.MessageImprint({
      hashAlgorithm: new pkijs.AlgorithmIdentifier({ algorithmId: "2.16.840.1.101.3.4.2.1" }),
      hashedMessage: new asn1js.OctetString({ valueHex: digest }),
    }),
    serialNumber: new asn1js.Integer({ value: 999 }),
    genTime: new Date(),
  });
  const tstDer = tstInfo.toSchema().toBER(false);

  const signedData = new pkijs.SignedData({
    version: 3,
    encapContentInfo: new pkijs.EncapsulatedContentInfo({
      eContentType: "1.2.840.113549.1.9.16.1.4",
      eContent: new asn1js.OctetString({ valueHex: tstDer }),
    }),
    certificates: [tsaCert, caCert],
    signerInfos: [
      new pkijs.SignerInfo({
        version: 1,
        sid: new pkijs.IssuerAndSerialNumber({
          issuer: tsaCert.issuer,
          serialNumber: tsaCert.serialNumber,
        }),
      }),
    ],
  });
  await signedData.sign(tsaPrivateKey, 0, "SHA-256");
  const ci = new pkijs.ContentInfo({
    contentType: "1.2.840.113549.1.7.2",
    content: signedData.toSchema(true),
  });
  return Buffer.from(ci.toSchema().toBER(false));
}

async function buildSignedPdf(opts: {
  signers: {
    cert: pkijs.Certificate;
    privateKey: CryptoKey;
    caCert: pkijs.Certificate;
    withTsa?: boolean;
    tsaCert?: pkijs.Certificate;
    tsaKey?: CryptoKey;
  }[];
}): Promise<Buffer> {
  // Constrói PDF incremental simples com 1 ou mais blocos /ByteRange + /Contents
  const placeholderLen = 12_000; // chars hex
  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n", "latin1")];
  let current = Buffer.concat(parts);

  for (let i = 0; i < opts.signers.length; i += 1) {
    const s = opts.signers[i];
    const brPlaceholder = `/ByteRange [0000000000 0000000000 0000000000 0000000000]`;
    const prefix = Buffer.from(
      `${i + 2} 0 obj << /Type /Sig /SubFilter /ETSI.CAdES.detached ${brPlaceholder} /Contents <`,
      "latin1",
    );
    const hexPlaceholder = Buffer.alloc(placeholderLen, 0x30); // '0'
    const suffix = Buffer.from(`> >> endobj\n%%EOF\n`, "latin1");

    const draft = Buffer.concat([current, prefix, hexPlaceholder, suffix]);
    const contentsMarker = Buffer.from("/Contents <", "latin1");
    const contentsOpenIdx =
      draft.indexOf(contentsMarker, current.length) + contentsMarker.length - 1;
    const contentsCloseIdx = contentsOpenIdx + 1 + placeholderLen;

    const br: [number, number, number, number] = [
      0,
      contentsOpenIdx,
      contentsCloseIdx + 1,
      draft.length - (contentsCloseIdx + 1),
    ];

    const brReal = `/ByteRange [${String(br[0]).padStart(10, "0")} ${String(br[1]).padStart(10, "0")} ${String(br[2]).padStart(10, "0")} ${String(br[3]).padStart(10, "0")}]`;
    const brIdx = draft.indexOf(Buffer.from(brPlaceholder, "latin1"), current.length);
    Buffer.from(brReal, "latin1").copy(draft, brIdx);

    const dataToSign = Buffer.concat([
      draft.subarray(br[0], br[0] + br[1]),
      draft.subarray(br[2], br[2] + br[3]),
    ]);

    const cms = new pkijs.SignedData({
      version: 1,
      encapContentInfo: new pkijs.EncapsulatedContentInfo({
        eContentType: "1.2.840.113549.1.7.1",
      }),
      certificates: [s.cert, s.caCert],
      signerInfos: [
        new pkijs.SignerInfo({
          version: 1,
          sid: new pkijs.IssuerAndSerialNumber({
            issuer: s.cert.issuer,
            serialNumber: s.cert.serialNumber,
          }),
        }),
      ],
    });
    await cms.sign(s.privateKey, 0, "SHA-256", dataToSign);

    if (s.withTsa && s.tsaCert && s.tsaKey) {
      const sigBytes = Buffer.from(cms.signerInfos[0].signature.valueBlock.valueHexView);
      const tstDer = await buildTimestampToken(sigBytes, s.tsaCert, s.tsaKey, s.caCert);
      const tstAsn1 = asn1js.fromBER(tstDer.buffer.slice(tstDer.byteOffset, tstDer.byteOffset + tstDer.byteLength));
      cms.signerInfos[0].unsignedAttrs = new pkijs.SignedAndUnsignedAttributes({
        type: 1,
        attributes: [
          new pkijs.Attribute({
            type: "1.2.840.113549.1.9.16.2.14",
            values: [tstAsn1.result],
          }),
        ],
      });
    }

    const ci = new pkijs.ContentInfo({
      contentType: "1.2.840.113549.1.7.2",
      content: cms.toSchema(true),
    });
    const hex = Buffer.from(ci.toSchema().toBER(false)).toString("hex");
    if (hex.length > placeholderLen) {
      throw new Error(`CMS hex excede placeholder (${hex.length} > ${placeholderLen})`);
    }
    Buffer.from(hex, "latin1").copy(draft, contentsOpenIdx + 1);
    current = draft;
  }

  return current;
}

function makeFakeRevocationChecker(statusBySerial: Record<string, "GOOD" | "REVOKED" | "UNAVAILABLE">) {
  const checker = new RevocationChecker();
  checker.check = async (cert) => {
    const serial = Buffer.from(cert.serialNumber.valueBlock.valueHexView).toString("hex").replace(/^0+/, "");
    const status = statusBySerial[serial] ?? "GOOD";
    return {
      status,
      method: status === "UNAVAILABLE" ? null : "OCSP",
      checkedAt: new Date().toISOString(),
      details: `Mock ${status}`,
    };
  };
  return checker;
}

describe("SignatureValidatorService", () => {
  const service = new SignatureValidatorService();

  it("reprova formato não-PDF com UNSUPPORTED_FORMAT", async () => {
    const res = await service.validateBuffer(Buffer.from("png"), "planta.png");
    expect(res.assinaturaValida).toBe(false);
    expect(res.relatorioValidacao.errorCode).toBe("UNSUPPORTED_FORMAT");
  });

  it("reprova PDF corrompido com CORRUPTED_PDF", async () => {
    const res = await service.validateBuffer(Buffer.from("lixo qualquer"), "quebrado.pdf");
    expect(res.assinaturaValida).toBe(false);
    expect(res.relatorioValidacao.errorCode).toBe("CORRUPTED_PDF");
  });

  it("reprova PDF criptografado com ENCRYPTED_PDF", async () => {
    const res = await service.validateBuffer(
      Buffer.from("%PDF-1.7\n1 0 obj << /Encrypt 5 0 R >> endobj\n%%EOF"),
      "protegido.pdf",
    );
    expect(res.assinaturaValida).toBe(false);
    expect(res.relatorioValidacao.errorCode).toBe("ENCRYPTED_PDF");
  });

  it("reprova PDF sem assinatura com NO_SIGNATURES", async () => {
    const res = await service.validateBuffer(
      Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF"),
      "sem-sig.pdf",
    );
    expect(res.assinaturaValida).toBe(false);
    expect(res.relatorioValidacao.errorCode).toBe("NO_SIGNATURES");
  });

  it("aprova PDF válido com cadeia confiável, OCSP good e carimbo de tempo TSA", async () => {
    const ca = await issueCert({ cn: "AC Raiz ICP-Brasil Teste", serial: 1, isCa: true });
    const signer = await issueCert({ cn: "Eng. Teste", serial: 2, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const tsa = await issueCert({ cn: "TSA Teste", serial: 3, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const trustedRoots: TrustedCertificateEntry[] = [
      { origin: "ICP-BRASIL", label: "AC Raiz ICP-Brasil Teste", certificate: ca.cert, der: Buffer.from(ca.cert.toSchema().toBER(false)) },
    ];

    const pdf = await buildSignedPdf({
      signers: [
        { cert: signer.cert, privateKey: signer.keys.privateKey, caCert: ca.cert, withTsa: true, tsaCert: tsa.cert, tsaKey: tsa.keys.privateKey },
      ],
    });

    const res = await service.validateBuffer(pdf, "ok.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "2": "GOOD", "3": "GOOD" }),
    });
    expect(res.assinaturaValida).toBe(true);
    expect(res.relatorioValidacao.overallStatus).toBe("VALID");
    expect(res.relatorioValidacao.validSignatures).toBe(1);
    expect(res.relatorioValidacao.signers[0].origin).toBe("ICP-BRASIL");
    expect(res.relatorioValidacao.signers[0].timestampStatus).toBe("VALID");
  });

  it("aprova PDF ICP-Brasil vigente sem carimbo de tempo TSA (TSA opcional/informativo)", async () => {
    const ca = await issueCert({ cn: "AC Raiz ICP-Brasil Teste", serial: 1, isCa: true });
    const signer = await issueCert({ cn: "Eng. Sem TSA", serial: 2, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const trustedRoots: TrustedCertificateEntry[] = [
      { origin: "ICP-BRASIL", label: "AC Raiz ICP-Brasil Teste", certificate: ca.cert, der: Buffer.from(ca.cert.toSchema().toBER(false)) },
    ];

    const pdf = await buildSignedPdf({
      signers: [{ cert: signer.cert, privateKey: signer.keys.privateKey, caCert: ca.cert, withTsa: false }],
    });

    const res = await service.validateBuffer(pdf, "sem-tsa.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "2": "GOOD" }),
    });

    expect(res.assinaturaValida).toBe(true);
    expect(res.relatorioValidacao.overallStatus).toBe("VALID");
    expect(res.relatorioValidacao.signers[0].timestampStatus).toBe("MISSING");
    expect(res.relatorioValidacao.signers[0].errors).toEqual([]);
  });

  it("reprova PDF quando carimbo de tempo TSA está presente mas não confiável", async () => {
    const ca = await issueCert({ cn: "AC Raiz ICP-Brasil Teste", serial: 1, isCa: true });
    const rogueCa = await issueCert({ cn: "AC Não Confiável", serial: 99, isCa: true });
    const signer = await issueCert({ cn: "Eng. TSA Invalida", serial: 2, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const rogueTsa = await issueCert({ cn: "TSA Falsa", serial: 3, issuerCert: rogueCa.cert, issuerKey: rogueCa.keys.privateKey });
    const trustedRoots: TrustedCertificateEntry[] = [
      { origin: "ICP-BRASIL", label: "AC Raiz ICP-Brasil Teste", certificate: ca.cert, der: Buffer.from(ca.cert.toSchema().toBER(false)) },
    ];

    const pdf = await buildSignedPdf({
      signers: [
        { cert: signer.cert, privateKey: signer.keys.privateKey, caCert: ca.cert, withTsa: true, tsaCert: rogueTsa.cert, tsaKey: rogueTsa.keys.privateKey },
      ],
    });

    const res = await service.validateBuffer(pdf, "tsa-invalida.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "2": "GOOD", "3": "GOOD" }),
    });

    expect(res.assinaturaValida).toBe(false);
    expect(res.relatorioValidacao.errorCode).toBe("TIMESTAMP_INVALID");
  });

  it("fecha cadeia ICP-Brasil buscando AC intermediária via extensão AIA caIssuers", async () => {
    const root = await issueCert({ cn: "AC Raiz ICP-Brasil AIA Teste", serial: 1, isCa: true });
    const intermediate = await issueCert({
      cn: "AC Intermediaria RFB Teste",
      serial: 10,
      isCa: true,
      issuerCert: root.cert,
      issuerKey: root.keys.privateKey,
    });
    const signer = await issueCert({
      cn: "Eng. Sem Intermediaria Embutida",
      serial: 20,
      issuerCert: intermediate.cert,
      issuerKey: intermediate.keys.privateKey,
    });

    // Anexa extensão AIA caIssuers apontando para o certificado da AC intermediária
    const aia = new pkijs.InfoAccess({
      accessDescriptions: [
        new pkijs.AccessDescription({
          accessMethod: "1.3.6.1.5.5.7.48.2",
          accessLocation: new pkijs.GeneralName({
            type: 6,
            value: "http://ac.icp.example/intermediaria-rfb.crt",
          }),
        }),
      ],
    });
    signer.cert.extensions = signer.cert.extensions ?? [];
    signer.cert.extensions.push(
      new pkijs.Extension({
        extnID: "1.3.6.1.5.5.7.1.1",
        critical: false,
        extnValue: aia.toSchema().toBER(false),
        parsedValue: aia,
      }),
    );
    await signer.cert.sign(intermediate.keys.privateKey, "SHA-256");

    const intermediateDer = Buffer.from(intermediate.cert.toSchema().toBER(false));
    const trustedRoots: TrustedCertificateEntry[] = [
      {
        origin: "ICP-BRASIL",
        label: "AC Raiz ICP-Brasil AIA Teste",
        certificate: root.cert,
        der: Buffer.from(root.cert.toSchema().toBER(false)),
      },
    ];

    // PDF embute apenas o certificado do signatário (passa signer.cert como segundo cert dummy para simular ausência da intermediária)
    const pdf = await buildSignedPdf({
      signers: [{ cert: signer.cert, privateKey: signer.keys.privateKey, caCert: signer.cert, withTsa: false }],
    });

    const res = await service.validateBuffer(pdf, "aia-chain.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "14": "GOOD", "20": "GOOD" }),
      aiaDnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      aiaFetchFn: async () => new Response(new Uint8Array(intermediateDer), { status: 200 }),
    });

    expect(res.assinaturaValida).toBe(true);
    expect(res.relatorioValidacao.overallStatus).toBe("VALID");
    expect(res.relatorioValidacao.signers[0].chainValid).toBe(true);
    expect(res.relatorioValidacao.signers[0].origin).toBe("ICP-BRASIL");
  });

  it("reprova PDF quando certificado está revogado", async () => {
    const ca = await issueCert({ cn: "AC Raiz ICP-Brasil Teste", serial: 1, isCa: true });
    const signer = await issueCert({ cn: "Eng. Revogado", serial: 2, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const tsa = await issueCert({ cn: "TSA Teste", serial: 3, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const trustedRoots: TrustedCertificateEntry[] = [
      { origin: "ICP-BRASIL", label: "AC Raiz ICP-Brasil Teste", certificate: ca.cert, der: Buffer.from(ca.cert.toSchema().toBER(false)) },
    ];

    const pdf = await buildSignedPdf({
      signers: [
        { cert: signer.cert, privateKey: signer.keys.privateKey, caCert: ca.cert, withTsa: true, tsaCert: tsa.cert, tsaKey: tsa.keys.privateKey },
      ],
    });

    const res = await service.validateBuffer(pdf, "rev.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "2": "REVOKED", "3": "GOOD" }),
    });

    expect(res.assinaturaValida).toBe(false);
    expect(res.relatorioValidacao.errorCode).toBe("CERTIFICATE_REVOKED");
  });

  it("reprova múltiplos signatários quando 1 está revogado (MULTIPLE_SIGNERS_FAILED)", async () => {
    const ca = await issueCert({ cn: "AC Raiz ICP-Brasil Teste", serial: 1, isCa: true });
    const s1 = await issueCert({ cn: "Eng. Um", serial: 2, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const s2 = await issueCert({ cn: "Eng. Dois", serial: 4, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const tsa = await issueCert({ cn: "TSA Teste", serial: 3, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const trustedRoots: TrustedCertificateEntry[] = [
      { origin: "ICP-BRASIL", label: "AC Raiz ICP-Brasil Teste", certificate: ca.cert, der: Buffer.from(ca.cert.toSchema().toBER(false)) },
    ];

    const pdf = await buildSignedPdf({
      signers: [
        { cert: s1.cert, privateKey: s1.keys.privateKey, caCert: ca.cert, withTsa: true, tsaCert: tsa.cert, tsaKey: tsa.keys.privateKey },
        { cert: s2.cert, privateKey: s2.keys.privateKey, caCert: ca.cert, withTsa: true, tsaCert: tsa.cert, tsaKey: tsa.keys.privateKey },
      ],
    });

    const res = await service.validateBuffer(pdf, "multi.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "2": "GOOD", "3": "GOOD", "4": "REVOKED" }),
    });

    expect(res.assinaturaValida).toBe(false);
    expect(res.relatorioValidacao.totalSignatures).toBe(2);
    expect(res.relatorioValidacao.validSignatures).toBe(1);
    expect(res.relatorioValidacao.errorCode).toBe("MULTIPLE_SIGNERS_FAILED");
  });

  it("mantém PENDING (null) quando consulta de revogação está indisponível", async () => {
    const ca = await issueCert({ cn: "AC Raiz ICP-Brasil Teste", serial: 1, isCa: true });
    const signer = await issueCert({ cn: "Eng. Offline", serial: 2, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const tsa = await issueCert({ cn: "TSA Teste", serial: 3, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const trustedRoots: TrustedCertificateEntry[] = [
      { origin: "ICP-BRASIL", label: "AC Raiz ICP-Brasil Teste", certificate: ca.cert, der: Buffer.from(ca.cert.toSchema().toBER(false)) },
    ];

    const pdf = await buildSignedPdf({
      signers: [
        { cert: signer.cert, privateKey: signer.keys.privateKey, caCert: ca.cert, withTsa: true, tsaCert: tsa.cert, tsaKey: tsa.keys.privateKey },
      ],
    });

    const res = await service.validateBuffer(pdf, "offline.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "2": "UNAVAILABLE", "3": "GOOD" }),
    });

    expect(res.assinaturaValida).toBeNull();
    expect(res.relatorioValidacao.overallStatus).toBe("PENDING");
    expect(res.relatorioValidacao.errorCode).toBe("REVOCATION_UNAVAILABLE");
  });

  it("retorna VALIDATION_TIMEOUT quando orçamento global já expirou", async () => {
    const ca = await issueCert({ cn: "AC Raiz ICP-Brasil Teste", serial: 1, isCa: true });
    const signer = await issueCert({ cn: "Eng. Slow", serial: 2, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });
    const pdf = await buildSignedPdf({
      signers: [{ cert: signer.cert, privateKey: signer.keys.privateKey, caCert: ca.cert }],
    });

    const res = await service.validateBuffer(pdf, "slow.pdf", {
      trustedRoots: [],
      deadlineMs: -1,
    });

    expect(res.assinaturaValida).toBeNull();
    expect(res.relatorioValidacao.errorCode).toBe("VALIDATION_TIMEOUT");
  });

  it("aprova PDF gov.br sem TSA quando cadeia e revogação são válidas e extrai CPF do SAN (OctetString)", async () => {
    const ca = await issueCert({ cn: "AC Final do Governo Federal do Brasil v1", serial: 1, isCa: true });
    const signer = await issueCert({ cn: "Cidadao GovBr", serial: 7, issuerCert: ca.cert, issuerKey: ca.keys.privateKey });

    // Anexa SAN otherName OID 2.16.76.1.3.1 (DDMMAAAA + CPF em OctetString, RFC 5280 [0] IMPLICIT)
    const sanDer = new asn1js.Sequence({
      value: [
        new asn1js.Constructed({
          idBlock: { tagClass: 3, tagNumber: 0 },
          value: [
            new asn1js.ObjectIdentifier({ value: "2.16.76.1.3.1" }),
            new asn1js.Constructed({
              idBlock: { tagClass: 3, tagNumber: 0 },
              value: [
                new asn1js.OctetString({
                  valueHex: Buffer.from("010119901234567890100000000000000000000000000", "utf8"),
                }),
              ],
            }),
          ],
        }),
      ],
    }).toBER(false);
    signer.cert.extensions = signer.cert.extensions ?? [];
    signer.cert.extensions.push(
      new pkijs.Extension({
        extnID: "2.5.29.17",
        critical: false,
        extnValue: sanDer,
      }),
    );
    await signer.cert.sign(ca.keys.privateKey, "SHA-256");

    const trustedRoots: TrustedCertificateEntry[] = [
      {
        origin: "GOV_BR",
        label: "AC Final do Governo Federal do Brasil v1",
        certificate: ca.cert,
        der: Buffer.from(ca.cert.toSchema().toBER(false)),
      },
    ];
    const pdf = await buildSignedPdf({
      signers: [{ cert: signer.cert, privateKey: signer.keys.privateKey, caCert: ca.cert, withTsa: false }],
    });

    const res = await service.validateBuffer(pdf, "govbr.pdf", {
      trustedRoots,
      revocationChecker: makeFakeRevocationChecker({ "7": "GOOD" }),
    });

    expect(res.assinaturaValida).toBe(true);
    expect(res.relatorioValidacao.overallStatus).toBe("VALID");
    expect(res.relatorioValidacao.signers[0].origin).toBe("GOV_BR");
    expect(res.relatorioValidacao.signers[0].timestampStatus).toBe("MISSING");
    expect(res.relatorioValidacao.signers[0].document).toBe("123.456.789-01");
    expect(res.relatorioValidacao.signers[0].errors).toEqual([]);
  });

  it("valida cadeia de 3 níveis via AIA caIssuers (folha única no PDF) e verifica CRL real com o emissor direto correto", async () => {
    const root = await issueCert({ cn: "AC Raiz ICP-Brasil v5 3Lvl", serial: 1, isCa: true });
    const rfb = await issueCert({
      cn: "AC RFB v4 3Lvl",
      serial: 2,
      isCa: true,
      issuerCert: root.cert,
      issuerKey: root.keys.privateKey,
    });
    const safeweb = await issueCert({
      cn: "AC SAFEWEB RFB v5 3Lvl",
      serial: 3,
      isCa: true,
      issuerCert: rfb.cert,
      issuerKey: rfb.keys.privateKey,
    });
    const signer = await issueCert({
      cn: "Signatario 3Lvl",
      serial: 44,
      issuerCert: safeweb.cert,
      issuerKey: safeweb.keys.privateKey,
    });

    // AIA caIssuers -> [safeweb, rfb] (PDF embute APENAS signer!)
    const aia = new pkijs.InfoAccess({
      accessDescriptions: [
        new pkijs.AccessDescription({
          accessMethod: "1.3.6.1.5.5.7.48.2",
          accessLocation: new pkijs.GeneralName({
            type: 6,
            value: "http://ac.safeweb.example/chain-3lvl.p7b",
          }),
        }),
      ],
    });
    const crldp = new pkijs.CRLDistributionPoints({
      distributionPoints: [
        new pkijs.DistributionPoint({
          distributionPoint: [
            new pkijs.GeneralName({ type: 6, value: "http://crl.safeweb.example/rfb-v5.crl" }),
          ],
        }),
      ],
    });
    signer.cert.extensions = signer.cert.extensions ?? [];
    signer.cert.extensions.push(
      new pkijs.Extension({
        extnID: "1.3.6.1.5.5.7.1.1",
        critical: false,
        extnValue: aia.toSchema().toBER(false),
        parsedValue: aia,
      }),
      new pkijs.Extension({
        extnID: "2.5.29.31",
        critical: false,
        extnValue: crldp.toSchema().toBER(false),
        parsedValue: crldp,
      }),
    );
    await signer.cert.sign(safeweb.keys.privateKey, "SHA-256");

    // PKCS#7 (.p7b) contendo as 2 intermediárias
    const p7bSd = new pkijs.SignedData({
      version: 1,
      encapContentInfo: new pkijs.EncapsulatedContentInfo({ eContentType: "1.2.840.113549.1.7.1" }),
      certificates: [safeweb.cert, rfb.cert],
    });
    const p7bCi = new pkijs.ContentInfo({
      contentType: "1.2.840.113549.1.7.2",
      content: p7bSd.toSchema(true),
    });
    const p7bDer = Buffer.from(p7bCi.toSchema().toBER(false));

    // CRL real assinada por safeweb.keys.privateKey (emissor direto!)
    const crl = new pkijs.CertificateRevocationList();
    crl.version = 1;
    crl.issuer = safeweb.cert.subject;
    crl.thisUpdate = new pkijs.Time({ type: 0, value: new Date(Date.now() - 60_000) });
    crl.nextUpdate = new pkijs.Time({ type: 0, value: new Date(Date.now() + 3_600_000) });
    await crl.sign(safeweb.keys.privateKey, "SHA-256");
    const crlDer = Buffer.from(crl.toSchema(true).toBER(false));

    // PDF com signer.cert como único certificado embutido (caCert: signer.cert simula duplicata no CMS)
    const pdf = await buildSignedPdf({
      signers: [{ cert: signer.cert, privateKey: signer.keys.privateKey, caCert: signer.cert, withTsa: false }],
    });

    const realRevChecker = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: async () => new Response(new Uint8Array(crlDer), { status: 200 }),
    });

    const res = await service.validateBuffer(pdf, "josefran-3lvl.pdf", {
      trustedRoots: [
        {
          origin: "ICP-BRASIL",
          label: "AC Raiz ICP-Brasil v5 3Lvl",
          certificate: root.cert,
          der: Buffer.from(root.cert.toSchema().toBER(false)),
        },
      ],
      revocationChecker: realRevChecker,
      aiaDnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      aiaFetchFn: async () => new Response(new Uint8Array(p7bDer), { status: 200 }),
    });

    expect(res.assinaturaValida).toBe(true);
    expect(res.relatorioValidacao.overallStatus).toBe("VALID");
    expect(res.relatorioValidacao.signers[0].chainValid).toBe(true);
    expect(res.relatorioValidacao.signers[0].issuer).toBe("AC SAFEWEB RFB v5 3Lvl");
    expect(res.relatorioValidacao.signers[0].revocationStatus).toBe("GOOD");
    expect(res.relatorioValidacao.signers[0].revocationMethod).toBe("CRL");
  });
});
