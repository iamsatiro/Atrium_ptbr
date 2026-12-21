import { describe, expect, it, mock } from "bun:test";
import { NotFoundException } from "@nestjs/common";
import ExcelJS from "exceljs";
import { ProjectsService } from "./projects.service";
import type { PrismaService, StorageProvider } from "../../core";

function createMockStorage(): StorageProvider {
  return {
    upload: mock(() => Promise.resolve()),
    download: mock(() => Promise.reject(new Error("unused"))),
    getSignedUrl: mock(() => Promise.resolve("")),
    delete: mock(() => Promise.resolve()),
  };
}

function createMockPrisma() {
  const createdGroups: Record<string, unknown>[] = [];
  const tx = {
    project: {
      create: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "proj_1", ...args.data }),
      ),
      findFirst: mock(() =>
        Promise.resolve({
          id: "proj_1",
          titulo: "Galpão Industrial",
          templateType: "SIMPLIFICADO",
          checklistGroups: createdGroups,
          files: [],
        }),
      ),
    },
    checklistGroup: {
      create: mock((args: { data: Record<string, unknown> }) => {
        createdGroups.push(args.data);
        return Promise.resolve({ id: `grp_${createdGroups.length}`, ...args.data });
      }),
    },
  };

  return {
    createdGroups,
    client: {
      findFirst: mock((): Promise<{ id: string } | null> => Promise.resolve({ id: "cli_1" })),
    },
    contract: {
      findFirst: mock((): Promise<{ id: string } | null> => Promise.resolve({ id: "ctr_1" })),
    },
    projectType: {
      findFirst: mock((): Promise<{ id: string } | null> => Promise.resolve({ id: "pt_1" })),
      findMany: mock(() => Promise.resolve([{ id: "pt_1", name: "Comercial" }])),
    },
    member: {
      findFirst: mock((): Promise<{ id: string } | null> => Promise.resolve({ id: "mem_1" })),
      findMany: mock(() =>
        Promise.resolve([{ user: { id: "usr_1", email: "eng@satyr.com", name: "Eng" }, role: "owner" }]),
      ),
    },
    projectTag: {
      findMany: mock(() => Promise.resolve([{ id: "tag_1", name: "Urgente" }])),
    },
    projectService: {
      findMany: mock(() => Promise.resolve([{ id: "svc_1", name: "PSCIP", sortOrder: 0 }])),
    },
    project: {
      findMany: mock((_args?: Record<string, unknown>) =>
        Promise.resolve([
          {
            id: "proj_1",
            titulo: "Shopping Center",
            checklistGroups: [
              { items: [{ concluido: true }, { concluido: false }] },
              { items: [{ concluido: true }] },
            ],
            _count: { files: 4, checklistGroups: 2 },
          },
        ]),
      ),
      findFirst: mock(() => Promise.resolve(null)),
      delete: mock(() => Promise.resolve({ id: "proj_1" })),
    },
    $transaction: mock((fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
  };
}

describe("ProjectsService", () => {
  it("creates a project and seeds default checklist groups for the template", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    const project = await service.create("org_1", {
      titulo: "Galpão Industrial",
      clientId: "cli_1",
      templateType: "SIMPLIFICADO",
      area: 650,
    });

    expect(project?.id).toBe("proj_1");
    expect(prisma.createdGroups.length).toBe(3);
  });

  it("computes checklist progress in findAll", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    const list = await service.findAll("org_1");
    expect(list[0].checklistTotal).toBe(3);
    expect(list[0].checklistDone).toBe(2);
  });

  it("throws NotFoundException when client does not belong to organization", async () => {
    const prisma = createMockPrisma();
    prisma.client.findFirst.mockResolvedValue(null);
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await expect(
      service.create("org_1", { titulo: "Teste", clientId: "other" }),
    ).rejects.toThrow(NotFoundException);
  });

  it("throws NotFoundException when projectTypeId does not belong to organization", async () => {
    const prisma = createMockPrisma();
    prisma.projectType.findFirst.mockResolvedValue(null);
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await expect(
      service.create("org_1", {
        titulo: "Teste",
        clientId: "cli_1",
        projectTypeId: "invalid",
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it("throws NotFoundException when project is not found", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await expect(service.findOne("org_1", "missing")).rejects.toThrow(NotFoundException);
  });

  it("applies projectTypeId, responsibleUserId, and tagId filters in findAll", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await service.findAll("org_1", {
      projectTypeId: "pt_1",
      responsibleUserId: "usr_1",
      tagId: "tag_1",
    });

    expect(prisma.project.findMany).toHaveBeenCalledTimes(1);
    const args = (prisma.project.findMany.mock.calls as unknown as Array<
      [{ where?: Record<string, unknown> }]
    >)[0]?.[0];
    expect(args?.where).toMatchObject({
      organizationId: "org_1",
      projectTypeId: "pt_1",
      responsibleUserId: "usr_1",
      tagLinks: { some: { tagId: "tag_1" } },
    });
  });

  it("generates a valid .xlsx import template", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    const buffer = await service.generateImportTemplate();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);
    const sheet = wb.worksheets[0];

    expect(sheet).toBeDefined();
    expect(sheet?.rowCount).toBe(2);
    expect(sheet?.getRow(1).getCell(1).value).toBe("titulo");
  });

  it("imports valid projects from .xlsx, skips duplicates, and reports errors", async () => {
    const prisma = createMockPrisma();
    (prisma as unknown as { client: { findMany: ReturnType<typeof mock> } }).client.findMany = mock(
      () => Promise.resolve([{ id: "cli_1", nome: "Cliente Sol", cnpj: "11.111.111/0001-11" }]),
    );
    (prisma as unknown as { project: { findMany: ReturnType<typeof mock> } }).project.findMany = mock(
      () => Promise.resolve([{ clientId: "cli_1", titulo: "Projeto Existente" }]),
    );
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet("Projetos");
    sheet.addRow(["titulo", "clienteNome", "templateType", "valorDae", "servicos"]);
    sheet.addRow(["Projeto Novo", "Cliente Sol", "COMPLETO", "350.50", "PSCIP"]);
    sheet.addRow(["Projeto Existente", "Cliente Sol", "COMPLETO", "", ""]);
    sheet.addRow(["", "Cliente Sol", "COMPLETO", "", ""]);
    const buffer = Buffer.from(await wb.xlsx.writeBuffer());

    const result = await service.importFromXlsx("org_1", buffer);
    expect(result.created).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.row).toBe(4);
  });

  it("computes overview metrics (TMT, TMA, mediaRevisoes) and actionable lists", async () => {
    const prisma = createMockPrisma();
    (prisma as unknown as { project: { findMany: ReturnType<typeof mock> } }).project.findMany = mock(
      () =>
        Promise.resolve([
          {
            id: "p1",
            titulo: "Proj Exigência",
            internalStatus: "EM_EXIGENCIA",
            clientStatus: "EM_ANDAMENTO",
            datasCBMSE: {
              dataProtocolo: "2026-01-01",
              dataExigencia: "2026-01-11",
            },
            updatedAt: new Date("2026-01-11"),
            client: { id: "c1", nome: "Cliente A" },
            responsibleUser: { id: "u1", name: "Ana" },
            files: [{ revisao: "R01" }],
          },
          {
            id: "p2",
            titulo: "Proj Aprovado",
            internalStatus: "APROVADO",
            clientStatus: "PENDENTE_CLIENTE",
            datasCBMSE: {
              dataProtocolo: "2026-01-01",
              dataAprovacao: "2026-01-21",
            },
            updatedAt: new Date("2026-01-21"),
            client: { id: "c2", nome: "Cliente B" },
            responsibleUser: null,
            files: [],
          },
        ]),
    );
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    const overview = await service.getOverview("org_1");
    expect(overview.conversao).toBeNull();
    expect(overview.tmtDias).toBe(15);
    expect(overview.tmaDias).toBe(20);
    expect(overview.mediaRevisoes).toBe(1.5);
    expect(overview.projetosComExigencias).toHaveLength(1);
    expect(overview.projetosTravadosCliente).toHaveLength(1);
  });
});
