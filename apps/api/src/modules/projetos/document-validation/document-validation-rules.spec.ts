import { describe, expect, it } from "bun:test";
import PDFDocument from "pdfkit";
import {
  evaluateDocumentReviewRules,
  extractDaeValueFromText,
  extractTextFromPdfBuffer,
} from "./document-validation-rules";

async function buildPdfBuffer(lines: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ compress: true });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    for (const line of lines) {
      doc.text(line);
    }
    doc.end();
  });
}

describe("document-validation-rules (Feature 006)", () => {
  it("flags FILE_OVER_5MB and NON_PDF_FILE", () => {
    const res = evaluateDocumentReviewRules({
      fileName: "planta.dwg",
      mimetype: "application/acad",
      sizeBytes: 6 * 1024 * 1024,
      buffer: Buffer.from("dwg"),
    });

    const codes = res.reviewFlags.map((f) => f.code);
    expect(codes).toContain("FILE_OVER_5MB");
    expect(codes).toContain("NON_PDF_FILE");
  });

  it("extracts text from compressed pdfkit PDF and passes when CNPJ, CEP, and address match", async () => {
    const pdf = await buildPdfBuffer([
      "Memorial Descritivo de Seguranca Contra Incendio",
      "Cliente: Condominio Sol LTDA - CNPJ: 12.345.678/0001-90",
      "Endereco: Avenida Beira Mar, 1000 - CEP 49035-000 - Aracaju/SE",
    ]);

    const extracted = extractTextFromPdfBuffer(pdf);
    expect(extracted).toContain("12.345.678/0001-90");

    const res = evaluateDocumentReviewRules({
      fileName: "memorial.pdf",
      mimetype: "application/pdf",
      sizeBytes: pdf.length,
      buffer: pdf,
      projectContext: {
        sameAddressAsClient: true,
        client: {
          cnpj: "12.345.678/0001-90",
          cep: "49035-000",
          logradouro: "Avenida Beira Mar",
        },
      },
    });

    expect(res.reviewFlags).toHaveLength(0);
  });

  it("flags CNPJ_MISMATCH, CEP_MISMATCH, and ADDRESS_MISMATCH when PDF diverges", async () => {
    const pdf = await buildPdfBuffer([
      "Projeto Tecnico - CNPJ 99.999.999/0001-99",
      "Localizacao: Rua Desconhecida, 50 - CEP 49000-111",
    ]);

    const res = evaluateDocumentReviewRules({
      fileName: "memorial.pdf",
      mimetype: "application/pdf",
      sizeBytes: pdf.length,
      buffer: pdf,
      projectContext: {
        sameAddressAsClient: false,
        edificacaoCep: "49035-000",
        edificacaoLogradouro: "Avenida Beira Mar",
        client: {
          cnpj: "12.345.678/0001-90",
        },
      },
    });

    const codes = res.reviewFlags.map((f) => f.code);
    expect(codes).toContain("CNPJ_MISMATCH");
    expect(codes).toContain("CEP_MISMATCH");
    expect(codes).toContain("ADDRESS_MISMATCH");
  });

  it("flags PROJECT_DATA_MISSING when project/client has no CNPJ, CEP, or address", async () => {
    const pdf = await buildPdfBuffer(["Documento qualquer"]);
    const res = evaluateDocumentReviewRules({
      fileName: "doc.pdf",
      mimetype: "application/pdf",
      sizeBytes: pdf.length,
      buffer: pdf,
      projectContext: {
        sameAddressAsClient: true,
        client: {},
      },
    });

    expect(res.reviewFlags.map((f) => f.code)).toEqual(["PROJECT_DATA_MISSING"]);
  });

  it("extracts DAE monetary value when tipoDocumento is DAE", async () => {
    const pdf = await buildPdfBuffer([
      "DAE - Documento de Arrecadacao Estadual",
      "Valor Total a Pagar: R$ 1.245,80",
    ]);

    const res = evaluateDocumentReviewRules({
      fileName: "dae.pdf",
      mimetype: "application/pdf",
      sizeBytes: pdf.length,
      buffer: pdf,
      tipoDocumento: "DAE",
    });

    expect(res.extractedValorDae).toBe(1245.8);
    expect(extractDaeValueFromText("Valor: R$ 350,00")).toBe(350);
  });
});
