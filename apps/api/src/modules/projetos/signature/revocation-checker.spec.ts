import "reflect-metadata";
import { describe, expect, it, mock } from "bun:test";
import * as asn1js from "asn1js";
import * as pkijs from "pkijs";
import {
  assertSafePublicUrl,
  isBlockedIp,
  RevocationChecker,
} from "./revocation-checker";
import { ensurePkiCryptoEngine } from "./trust-store";

async function createSelfSignedCa(commonName: string, crlUrl?: string, ocspUrl?: string) {
  ensurePkiCryptoEngine();
  const keys = await globalThis.crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );

  const cert = new pkijs.Certificate();
  cert.version = 2;
  cert.serialNumber = new asn1js.Integer({ value: 42 });
  cert.issuer.typesAndValues.push(
    new pkijs.AttributeTypeAndValue({
      type: "2.5.4.3",
      value: new asn1js.PrintableString({ value: commonName }),
    }),
  );
  cert.subject.typesAndValues.push(
    new pkijs.AttributeTypeAndValue({
      type: "2.5.4.3",
      value: new asn1js.PrintableString({ value: commonName }),
    }),
  );
  cert.notBefore.value = new Date(Date.now() - 60_000);
  cert.notAfter.value = new Date(Date.now() + 86_400_000);
  cert.extensions = [];

  if (ocspUrl) {
    const aia = new pkijs.InfoAccess({
      accessDescriptions: [
        new pkijs.AccessDescription({
          accessMethod: "1.3.6.1.5.5.7.48.1",
          accessLocation: new pkijs.GeneralName({ type: 6, value: ocspUrl }),
        }),
      ],
    });
    cert.extensions.push(
      new pkijs.Extension({
        extnID: "1.3.6.1.5.5.7.1.1",
        critical: false,
        extnValue: aia.toSchema().toBER(false),
        parsedValue: aia,
      }),
    );
  }

  if (crlUrl) {
    const crldp = new pkijs.CRLDistributionPoints({
      distributionPoints: [
        new pkijs.DistributionPoint({
          distributionPoint: [new pkijs.GeneralName({ type: 6, value: crlUrl })],
        }),
      ],
    });
    cert.extensions.push(
      new pkijs.Extension({
        extnID: "2.5.29.31",
        critical: false,
        extnValue: crldp.toSchema().toBER(false),
        parsedValue: crldp,
      }),
    );
  }

  await cert.subjectPublicKeyInfo.importKey(keys.publicKey);
  await cert.sign(keys.privateKey, "SHA-256");

  return { cert, keys };
}

async function createSignedCrlDer(
  issuerCert: pkijs.Certificate,
  issuerPrivateKey: CryptoKey,
  revokedSerials: number[],
): Promise<Buffer> {
  const crl = new pkijs.CertificateRevocationList();
  crl.version = 1;
  crl.issuer = issuerCert.subject;
  crl.thisUpdate = new pkijs.Time({ type: 0, value: new Date(Date.now() - 60_000) });
  crl.nextUpdate = new pkijs.Time({ type: 0, value: new Date(Date.now() + 3_600_000) });
  if (revokedSerials.length > 0) {
    crl.revokedCertificates = revokedSerials.map(
      (serial) =>
        new pkijs.RevokedCertificate({
          userCertificate: new asn1js.Integer({ value: serial }),
          revocationDate: new pkijs.Time({ type: 0, value: new Date(Date.now() - 30_000) }),
        }),
    );
  }
  await crl.sign(issuerPrivateKey, "SHA-256");
  return Buffer.from(crl.toSchema(true).toBER(false));
}

async function createOcspResponseDer(
  issuerCert: pkijs.Certificate,
  issuerPrivateKey: CryptoKey,
  serial: number,
  revoked: boolean,
): Promise<Buffer> {
  const basic = new pkijs.BasicOCSPResponse();
  basic.tbsResponseData.responderID = issuerCert.subject;
  basic.tbsResponseData.producedAt = new Date();
  basic.tbsResponseData.responses.push(
    new pkijs.SingleResponse({
      certID: new pkijs.CertID({
        hashAlgorithm: new pkijs.AlgorithmIdentifier({ algorithmId: "1.3.14.3.2.26" }),
        issuerNameHash: new asn1js.OctetString({ valueHex: new Uint8Array(20) }),
        issuerKeyHash: new asn1js.OctetString({ valueHex: new Uint8Array(20) }),
        serialNumber: new asn1js.Integer({ value: serial }),
      }),
      certStatus: revoked
        ? new asn1js.Constructed({
            idBlock: { tagClass: 3, tagNumber: 1 },
            value: [new asn1js.GeneralizedTime({ valueDate: new Date() })],
          })
        : new asn1js.Primitive({
            idBlock: { tagClass: 3, tagNumber: 0 },
          }),
      thisUpdate: new Date(Date.now() - 10_000),
      nextUpdate: new Date(Date.now() + 300_000),
    }),
  );
  await basic.sign(issuerPrivateKey, "SHA-256");

  const ocspResp = new pkijs.OCSPResponse({
    responseStatus: new asn1js.Enumerated({ value: 0 }),
    responseBytes: new pkijs.ResponseBytes({
      responseType: "1.3.6.1.5.5.7.48.1.1",
      response: new asn1js.OctetString({ valueHex: basic.toSchema().toBER(false) }),
    }),
  });
  return Buffer.from(ocspResp.toSchema().toBER(false));
}

describe("RevocationChecker e guarda anti-SSRF", () => {
  it("bloqueia IPs privados, loopback, CGNAT, link-local e IPv6 internos", () => {
    expect(isBlockedIp("127.0.0.1")).toBe(true);
    expect(isBlockedIp("10.0.0.1")).toBe(true);
    expect(isBlockedIp("172.16.5.10")).toBe(true);
    expect(isBlockedIp("192.168.1.2")).toBe(true);
    expect(isBlockedIp("100.64.0.1")).toBe(true);
    expect(isBlockedIp("169.254.169.254")).toBe(true);
    expect(isBlockedIp("::1")).toBe(true);
    expect(isBlockedIp("fe80::1")).toBe(true);
    expect(isBlockedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isBlockedIp("200.160.2.3")).toBe(false);
  });

  it("rejeita esquema inválido e DNS apontando para IP interno", async () => {
    await expect(assertSafePublicUrl("file:///etc/passwd")).rejects.toThrow(/Esquema não permitido/);
    await expect(
      assertSafePublicUrl("http://evil.example/crl", async () => [{ address: "127.0.0.1", family: 4 }]),
    ).rejects.toThrow(/SSRF/);
  });

  it("aprova via OCSP quando resposta é good", async () => {
    const { cert, keys } = await createSelfSignedCa("AC Teste", undefined, "http://ocsp.icp.example");
    const ocspDer = await createOcspResponseDer(cert, keys.privateKey, 42, false);
    const checker = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: mock(async (_url: string | URL, _init?: RequestInit) =>
        new Response(new Uint8Array(ocspDer), {
          status: 200,
          headers: { "content-type": "application/ocsp-response" },
        }),
      ),
    });

    const result = await checker.check(cert, cert);
    expect(result.status).toBe("GOOD");
    expect(result.method).toBe("OCSP");
  });

  it("reprova via OCSP quando certificado está revogado", async () => {
    const { cert, keys } = await createSelfSignedCa("AC Teste", undefined, "http://ocsp.icp.example");
    const ocspDer = await createOcspResponseDer(cert, keys.privateKey, 42, true);
    const checker = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: mock(async () =>
        new Response(new Uint8Array(ocspDer), {
          status: 200,
          headers: { "content-type": "application/ocsp-response" },
        }),
      ),
    });

    const result = await checker.check(cert, cert);
    expect(result.status).toBe("REVOKED");
    expect(result.method).toBe("OCSP");
  });

  it("faz fallback de OCSP para CRL e reutiliza cache em memória", async () => {
    const { cert, keys } = await createSelfSignedCa(
      "AC Teste",
      "http://crl.icp.example/lista.crl",
      "http://ocsp.icp.example",
    );
    const crlDer = await createSignedCrlDer(cert, keys.privateKey, []);
    const fetchMock = mock(async (url: string | URL) => {
      if (String(url).includes("ocsp")) {
        return new Response("err", { status: 500 });
      }
      return new Response(new Uint8Array(crlDer), { status: 200 });
    });

    const checker = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: fetchMock,
    });

    const r1 = await checker.check(cert, cert);
    const r2 = await checker.check(cert, cert);
    expect(r1.status).toBe("GOOD");
    expect(r1.method).toBe("CRL");
    expect(r2.status).toBe("GOOD");
    // CRL deve ter sido baixada apenas 1 vez por conta do cache
    const crlCalls = fetchMock.mock.calls.filter((c) => String(c[0]).includes("crl"));
    expect(crlCalls.length).toBe(1);
  });

  it("reprova via CRL quando serial consta na lista de revogados", async () => {
    const { cert, keys } = await createSelfSignedCa("AC Teste", "http://crl.icp.example/rev.crl");
    const crlDer = await createSignedCrlDer(cert, keys.privateKey, [42]);
    const checker = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: mock(async () => new Response(new Uint8Array(crlDer), { status: 200 })),
    });

    const result = await checker.check(cert, cert);
    expect(result.status).toBe("REVOKED");
    expect(result.method).toBe("CRL");
  });

  it("retorna UNAVAILABLE quando rede falha", async () => {
    const { cert } = await createSelfSignedCa("AC Teste", "http://crl.icp.example/off.crl");
    const checker = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: mock(async () => {
        throw new Error("ECONNREFUSED");
      }),
    });

    const result = await checker.check(cert, cert);
    expect(result.status).toBe("UNAVAILABLE");
    expect(result.method).toBeNull();
  });

  it("processa CRL grande (5.000+ entradas) via parser DER streaming sem erro de limite ASN.1", async () => {
    const { cert, keys } = await createSelfSignedCa("AC Gov-Br Teste", "http://crl.gov.example/grande.crl");
    const manySerials = Array.from({ length: 5_200 }, (_, i) => i + 1000);
    const largeCrlDer = await createSignedCrlDer(cert, keys.privateKey, manySerials);

    const checkerGood = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: mock(async () => new Response(new Uint8Array(largeCrlDer), { status: 200 })),
    });
    expect((await checkerGood.check(cert, cert)).status).toBe("GOOD");

    const largeCrlWithTarget = await createSignedCrlDer(cert, keys.privateKey, [...manySerials, 42]);
    const checkerRevoked = new RevocationChecker({
      dnsLookupFn: async () => [{ address: "200.160.2.3", family: 4 }],
      fetchFn: mock(async () => new Response(new Uint8Array(largeCrlWithTarget), { status: 200 })),
    });
    expect((await checkerRevoked.check(cert, cert)).status).toBe("REVOKED");
  });
});
