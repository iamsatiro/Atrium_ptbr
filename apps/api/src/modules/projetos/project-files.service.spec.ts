import "reflect-metadata";
import { describe, expect, it, mock } from "bun:test";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Readable } from "stream";
import { classifySignatureParties } from "@atrium/shared";
import type { PrismaService, StorageProvider } from "../../core";
import { ProjectFilesService } from "./project-files.service";
import type { SignatureValidatorService } from "./signature/signature-validator.service";

function createMockStorage(content = "%PDF-1.4 test"): StorageProvider {
  return {
    upload: mock(() => Promise.resolve()),
    download: mock(() =>
      Promise.resolve({
        body: Readable.from([Buffer.from(content)]),
        contentType: "application/octet-stream",
      }),
    ),
    getSignedUrl: mock(() => Promise.resolve("")),
    delete: mock(() => Promise.resolve()),
  };
}

function createMockValidator() {
  return {
    validateBuffer: mock(async () => ({
      assinaturaValida: true,
      relatorioValidacao: {
        schemaVersion: 1 as const,
        mode: "STRICT_ONLINE" as const,
        checkedAt: new Date().toISOString(),
        durationMs: 12,
        overallStatus: "VALID" as const,
        totalSignatures: 1,
        validSignatures: 1,
        errorCode: null,
        summary: "OK",
        signers: [],
      },
    })),
  };
}

interface MockFileRow {
  id: string;
  projectId: string;
  nomeOriginal: string;
  caminhoArquivo: string;
  exigeAssinatura: boolean;
  assinaturaValida: boolean | null;
  relatorioValidacao: Record<string, unknown> | null;
}

function createMockPrisma(initialFile: MockFileRow | null = null) {
  return {
    project: {
      findFirst: mock((): Promise<{ id: string } | null> => Promise.resolve({ id: "proj_1" })),
    },
    projectFile: {
      findMany: mock(() => Promise.resolve([])),
      findFirst: mock((): Promise<MockFileRow | null> => Promise.resolve(initialFile)),
      create: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "file_1", ...args.data }),
      ),
      update: mock((args: { where: { id: string }; data: Record<string, unknown> }) =>
        Promise.resolve({ id: args.where.id, ...args.data }),
      ),
      delete: mock(() => Promise.resolve({ id: "file_1" })),
    },
  };
}

describe("ProjectFilesService (Feature 001)", () => {
  it("executa validação automática no upload quando exigeAssinatura = true", async () => {
    const prisma = createMockPrisma();
    const storage = createMockStorage();
    const validator = createMockValidator();
    const service = new ProjectFilesService(
      prisma as unknown as PrismaService,
      storage,
      validator as unknown as SignatureValidatorService,
    );

    const file = {
      originalname: "prancha.pdf",
      mimetype: "application/pdf",
      size: 13,
      buffer: Buffer.from("%PDF-1.4 test"),
    } as Express.Multer.File;

    const created = await service.upload("org_1", "proj_1", file, {
      exigeAssinatura: true,
    });

    expect(validator.validateBuffer).toHaveBeenCalledTimes(1);
    expect(created.assinaturaValida).toBe(true);
    expect((created.relatorioValidacao as { schemaVersion?: number }).schemaVersion).toBe(1);
  });

  it("dispara validação ao alternar exigeAssinatura de false para true", async () => {
    const prisma = createMockPrisma({
      id: "file_1",
      projectId: "proj_1",
      nomeOriginal: "doc.pdf",
      caminhoArquivo: "projetos/org_1/proj_1/doc.pdf",
      exigeAssinatura: false,
      assinaturaValida: null,
      relatorioValidacao: null,
    });
    const validator = createMockValidator();
    const service = new ProjectFilesService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      validator as unknown as SignatureValidatorService,
    );

    const updated = await service.updateValidation("org_1", "proj_1", "file_1", {
      exigeAssinatura: true,
    });

    expect(validator.validateBuffer).toHaveBeenCalledTimes(1);
    expect(updated.assinaturaValida).toBe(true);
  });

  it("recusa revalidate quando arquivo não exige assinatura", async () => {
    const prisma = createMockPrisma({
      id: "file_1",
      projectId: "proj_1",
      nomeOriginal: "doc.pdf",
      caminhoArquivo: "k",
      exigeAssinatura: false,
      assinaturaValida: null,
      relatorioValidacao: null,
    });
    const service = new ProjectFilesService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      createMockValidator() as unknown as SignatureValidatorService,
    );

    await expect(service.revalidate("org_1", "proj_1", "file_1")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("revalida arquivo exigindo assinatura e respeita 404 fora da organização", async () => {
    const prisma = createMockPrisma({
      id: "file_1",
      projectId: "proj_1",
      nomeOriginal: "doc.pdf",
      caminhoArquivo: "k",
      exigeAssinatura: true,
      assinaturaValida: null,
      relatorioValidacao: null,
    });
    const validator = createMockValidator();
    const service = new ProjectFilesService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      validator as unknown as SignatureValidatorService,
    );

    const res = await service.revalidate("org_1", "proj_1", "file_1");
    expect(validator.validateBuffer).toHaveBeenCalledTimes(1);
    expect(res.assinaturaValida).toBe(true);

    prisma.project.findFirst.mockResolvedValue(null);
    await expect(service.revalidate("org_2", "proj_1", "file_1")).rejects.toThrow(
      NotFoundException,
    );
  });

  it("recusa preview inline para não-PDF e libera stream para PDF", async () => {
    const prisma = createMockPrisma({
      id: "file_img",
      projectId: "proj_1",
      nomeOriginal: "foto.png",
      caminhoArquivo: "k",
      exigeAssinatura: false,
      assinaturaValida: null,
      relatorioValidacao: null,
    });
    const service = new ProjectFilesService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      createMockValidator() as unknown as SignatureValidatorService,
    );

    await expect(service.preview("org_1", "proj_1", "file_img")).rejects.toThrow(
      BadRequestException,
    );

    prisma.projectFile.findFirst.mockResolvedValue({
      id: "file_pdf",
      projectId: "proj_1",
      nomeOriginal: "prancha.pdf",
      caminhoArquivo: "k",
      exigeAssinatura: true,
      assinaturaValida: true,
      relatorioValidacao: null,
    });
    const preview = await service.preview("org_1", "proj_1", "file_pdf");
    expect(preview.nomeOriginal).toBe("prancha.pdf");
  });

  it("gera reviewFlags para arquivo > 5 MB e atualiza revisao/tipoDocumento/statusDocumento", async () => {
    const prisma = createMockPrisma({
      id: "file_1",
      projectId: "proj_1",
      nomeOriginal: "planta.dwg",
      caminhoArquivo: "k",
      exigeAssinatura: false,
      assinaturaValida: null,
      relatorioValidacao: null,
    });
    const service = new ProjectFilesService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      createMockValidator() as unknown as SignatureValidatorService,
    );

    const largeNonPdf = {
      originalname: "planta.dwg",
      mimetype: "application/acad",
      size: 6 * 1024 * 1024,
      buffer: Buffer.from("dwg"),
    } as Express.Multer.File;

    const created = await service.upload("org_1", "proj_1", largeNonPdf, {
      revisao: "R00",
      tipoDocumento: "Planta 01",
    });

    const flags = (created.reviewFlags as Array<{ code: string }>) ?? [];
    expect(flags.map((f) => f.code)).toContain("FILE_OVER_5MB");
    expect(flags.map((f) => f.code)).toContain("NON_PDF_FILE");

    const updated = await service.updateValidation("org_1", "proj_1", "file_1", {
      revisao: "R01",
      statusDocumento: "APROVADO_CBMSE",
    });
    expect(updated.revisao).toBe("R01");
    expect(updated.statusDocumento).toBe("APROVADO_CBMSE");
  });

  it("classifica assinaturas DGP (Josefran) vs Cliente e detecta documento não assinado", () => {
    const unsigned = classifySignatureParties({
      exigeAssinatura: true,
      assinaturaValida: false,
      relatorioValidacao: {
        schemaVersion: 1,
        totalSignatures: 0,
        errorCode: "NO_SIGNATURES",
        signers: [],
      },
    });
    expect(unsigned.noSignatures).toBe(true);
    expect(unsigned.dgp).toBe("DOCUMENTO_NAO_ASSINADO");
    expect(unsigned.client).toBe("DOCUMENTO_NAO_ASSINADO");

    const mixed = classifySignatureParties({
      exigeAssinatura: true,
      assinaturaValida: false,
      relatorioValidacao: {
        schemaVersion: 1,
        totalSignatures: 2,
        errorCode: null,
        signers: [
          {
            commonName: "JOSEFRAN DE AMORIM NOGUEIRA:04465190573",
            document: "044.651.905-73",
            signatureValid: true,
            errors: [],
          },
          {
            commonName: "CARLOS ALBERTO",
            document: "118.679.905-63",
            signatureValid: false,
            errors: [{ code: "CERTIFICATE_REVOKED", message: "Revogado" }],
          },
        ],
      },
    });
    expect(mixed.dgp).toBe("VALIDA");
    expect(mixed.client).toBe("INVALIDA");
  });

  it("filtra documentos internos pendentes de assinatura e valida destinatário ao enviar por e-mail", async () => {
    const prisma = createMockPrisma();
    (prisma.project.findFirst as ReturnType<typeof mock>).mockResolvedValue({
      id: "proj_1",
      titulo: "Projeto Teste",
      client: { nome: "Cliente", responsavelNome: "Maria", responsavelEmail: null },
    });
    const service = new ProjectFilesService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      createMockValidator() as unknown as SignatureValidatorService,
    );

    await expect(
      service.sendPendingSignatureEmail("org_1", "proj_1", {}),
    ).rejects.toThrow(BadRequestException);

    (prisma.projectFile.findMany as ReturnType<typeof mock>).mockResolvedValue([]);
    await expect(
      service.sendPendingSignatureEmail("org_1", "proj_1", { to: "maria@cliente.com" }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.projectFile.findMany).toHaveBeenCalledWith({
      where: {
        projectId: "proj_1",
        statusDocumento: "PENDENTE_ASSINATURA",
        enviadoPor: "INTERNO",
      },
      orderBy: { createdAt: "asc" },
    });
  });
});
