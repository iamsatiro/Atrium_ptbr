import { describe, expect, it, mock } from "bun:test";
import { ForbiddenException, NotFoundException, UnauthorizedException } from "@nestjs/common";
import type { PrismaService, StorageProvider } from "../../core";
import type { SignatureValidatorService } from "../projetos/signature/signature-validator.service";
import type { PortalAccessService } from "./portal-access.service";
import { PortalService } from "./portal.service";

function createMockStorage(): StorageProvider {
  return {
    upload: mock(() => Promise.resolve()),
    download: mock(() => Promise.reject(new Error("unused"))),
    getSignedUrl: mock(() => Promise.resolve("")),
    delete: mock(() => Promise.resolve()),
  };
}

describe("PortalService", () => {
  it("rejects expired or revoked magic links", async () => {
    const prisma = {
      clientMagicLink: {
        findUnique: mock(() =>
          Promise.resolve({
            id: "ml_1",
            revokedAt: new Date(),
            expiresAt: new Date(Date.now() + 10_000),
          }),
        ),
      },
    };
    const service = new PortalService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      {} as SignatureValidatorService,
      {} as PortalAccessService,
    );

    await expect(service.verifyMagicLink("raw-token")).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("blocks client from deleting or replacing VALIDADO or PROTOCOLADO files (403)", async () => {
    const prisma = {
      clientPortalAccount: {
        findMany: mock(() => Promise.resolve([{ clientId: "cli_1" }])),
      },
      project: {
        findFirst: mock(() =>
          Promise.resolve({
            id: "proj_1",
            clientId: "cli_1",
            client: { id: "cli_1", nome: "Cliente" },
            requiredDocuments: [],
            files: [],
          }),
        ),
      },
      projectFile: {
        findFirst: mock(() =>
          Promise.resolve({
            id: "file_1",
            projectId: "proj_1",
            enviadoPor: "CLIENTE",
            statusDocumento: "VALIDADO",
            caminhoArquivo: "k",
          }),
        ),
      },
    };
    const service = new PortalService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      {} as SignatureValidatorService,
      {} as PortalAccessService,
    );

    await expect(
      service.deleteClientFile("org_1", "usr_1", "proj_1", "file_1"),
    ).rejects.toThrow(ForbiddenException);

    (prisma.projectFile.findFirst as ReturnType<typeof mock>).mockResolvedValue({
      id: "file_2",
      projectId: "proj_1",
      enviadoPor: "CLIENTE",
      statusDocumento: "PROTOCOLADO",
      caminhoArquivo: "k",
    });

    await expect(
      service.replaceClientFile(
        "org_1",
        "usr_1",
        "proj_1",
        "file_2",
        { originalname: "doc.pdf", buffer: Buffer.from("pdf"), size: 3 } as Express.Multer.File,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it("prevents client from accessing projects of another client", async () => {
    const prisma = {
      clientPortalAccount: {
        findMany: mock(() => Promise.resolve([{ clientId: "cli_1" }])),
      },
      project: {
        findFirst: mock(() => Promise.resolve(null)),
      },
    };
    const service = new PortalService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      {} as SignatureValidatorService,
      {} as PortalAccessService,
    );

    await expect(
      service.getClientProject("org_1", "usr_1", "proj_other"),
    ).rejects.toThrow(NotFoundException);
  });

  it("returns aligned PortalProjectDetail shape without checklistGroups", async () => {
    const prisma = {
      clientPortalAccount: {
        findMany: mock(() => Promise.resolve([{ clientId: "cli_1" }])),
      },
      project: {
        findFirst: mock(() =>
          Promise.resolve({
            id: "proj_1",
            titulo: "Edifício Alfa",
            clientId: "cli_1",
            clientStatus: "EM_ANDAMENTO",
            numeroProcessoAtual: "2026-001",
            processoAnterior: null,
            templateType: "COMPLETO",
            projectType: { id: "pt_1", name: "Comercial" },
            responsibleUser: { id: "usr_eng", name: "Eng. João" },
            classificacao: "C-2",
            subclassificacao: "C-2.1",
            lotacao: 120,
            pavimentos: 3,
            altura: 9.5,
            area: 800,
            areaConstruida: 750,
            areaAnalise: 800,
            cargaIncendio: 400,
            valorDae: 1250.5,
            daeVencimento: new Date("2026-12-30"),
            daeStatus: "PENDENTE",
            sameAddressAsClient: true,
            client: {
              id: "cli_1",
              nome: "Alfa Ltda",
              cep: "49000-000",
              logradouro: "Rua A",
              numero: "10",
              complemento: null,
              bairro: "Centro",
            },
            requiredDocuments: [
              {
                id: "req_1",
                titulo: "Procuração",
                tipoDocumento: "Outro",
                obrigatorio: true,
                ordem: 0,
              },
            ],
            files: [
              {
                id: "f_dae",
                projectId: "proj_1",
                categoria: "DOCUMENTOS",
                nomeOriginal: "boleto-dae.pdf",
                enviadoPor: "INTERNO",
                exigeAssinatura: false,
                assinaturaValida: null,
                revisao: null,
                tipoDocumento: "DAE",
                statusDocumento: null,
                requiredDocumentId: null,
                parentFileId: null,
                createdAt: new Date(),
              },
              {
                id: "f_sig",
                projectId: "proj_1",
                categoria: "DOCUMENTOS",
                nomeOriginal: "memorial.pdf",
                enviadoPor: "INTERNO",
                exigeAssinatura: true,
                assinaturaValida: null,
                revisao: "R00",
                tipoDocumento: "Memorial Descritivo",
                statusDocumento: "PENDENTE_ASSINATURA",
                requiredDocumentId: null,
                parentFileId: null,
                createdAt: new Date(),
              },
              {
                id: "f_cli",
                projectId: "proj_1",
                categoria: "DOCUMENTOS",
                nomeOriginal: "memorial-assinado.pdf",
                enviadoPor: "CLIENTE",
                exigeAssinatura: true,
                assinaturaValida: true,
                revisao: null,
                tipoDocumento: "Memorial Descritivo",
                statusDocumento: "VALIDADO",
                requiredDocumentId: null,
                parentFileId: "f_sig",
                createdAt: new Date(),
              },
            ],
          }),
        ),
      },
    };
    const service = new PortalService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      {} as SignatureValidatorService,
      {} as PortalAccessService,
    );

    const detail = (await service.getClientProject("org_1", "usr_1", "proj_1")) as {
      progress: number;
      valorDae: number;
      daeFileId: string;
      address: { cep: string | null };
      requiredDocuments: Array<{ uploadedFile: unknown }>;
      signatureDocuments: Array<{ signedFile?: { id: string } | null }>;
      docSummary: { total: number; completed: number; pending: number };
      checklistGroups?: unknown;
    };
    expect(detail.progress).toBe(50);
    expect(detail.valorDae).toBe(1250.5);
    expect(detail.daeFileId).toBe("f_dae");
    expect(detail.address.cep).toBe("49000-000");
    expect(detail.requiredDocuments[0].uploadedFile).toBeNull();
    expect(detail.signatureDocuments[0].signedFile?.id).toBe("f_cli");
    expect(detail.docSummary).toEqual({ total: 2, completed: 1, pending: 1 });
    expect(detail.checklistGroups).toBeUndefined();
  });

  it("blocks download of non-eligible internal files in portal", async () => {
    const prisma = {
      clientPortalAccount: {
        findMany: mock(() => Promise.resolve([{ clientId: "cli_1" }])),
      },
      project: {
        findFirst: mock(() =>
          Promise.resolve({
            id: "proj_1",
            clientId: "cli_1",
            client: { id: "cli_1", nome: "Cliente" },
            requiredDocuments: [],
            files: [],
          }),
        ),
      },
      projectFile: {
        findFirst: mock(() =>
          Promise.resolve({
            id: "f_int",
            projectId: "proj_1",
            enviadoPor: "INTERNO",
            exigeAssinatura: false,
            statusDocumento: null,
            tipoDocumento: "Outro",
            caminhoArquivo: "k",
            nomeOriginal: "interno.pdf",
          }),
        ),
      },
    };
    const service = new PortalService(
      prisma as unknown as PrismaService,
      createMockStorage(),
      {} as SignatureValidatorService,
      {} as PortalAccessService,
    );

    await expect(
      service.downloadClientFile("org_1", "usr_1", "proj_1", "f_int"),
    ).rejects.toThrow(ForbiddenException);
  });
});
