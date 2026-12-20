import { describe, expect, it, mock } from "bun:test";
import { NotFoundException } from "@nestjs/common";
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
    project: {
      findMany: mock(() =>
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

  it("throws NotFoundException when contract does not belong to organization", async () => {
    const prisma = createMockPrisma();
    prisma.contract.findFirst.mockResolvedValue(null);
    const service = new ProjectsService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await expect(
      service.create("org_1", {
        titulo: "Teste",
        clientId: "cli_1",
        contractId: "invalid",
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
});
