import { describe, expect, it, mock } from "bun:test";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { ClientsService } from "./clients.service";
import type { PrismaService } from "../../core";

interface MockClientRow {
  id: string;
  organizationId: string;
  _count: { projects: number; contracts: number };
}

function createMockPrisma() {
  return {
    client: {
      findMany: mock((_args?: Record<string, unknown>) => Promise.resolve([] as MockClientRow[])),
      findFirst: mock((): Promise<MockClientRow | null> => Promise.resolve(null)),
      create: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "cli_1", ...args.data, _count: { projects: 0, contracts: 0 } }),
      ),
      update: mock((args: { where: { id: string }; data: Record<string, unknown> }) =>
        Promise.resolve({ id: args.where.id, ...args.data, _count: { projects: 0, contracts: 0 } }),
      ),
      delete: mock(() => Promise.resolve({ id: "cli_1" })),
    },
  };
}

describe("ClientsService", () => {
  it("lists clients scoped by organizationId with search filter", async () => {
    const prisma = createMockPrisma();
    const service = new ClientsService(prisma as unknown as PrismaService);

    await service.findAll("org_1", "Acme");

    expect(prisma.client.findMany).toHaveBeenCalledTimes(1);
    const call = prisma.client.findMany.mock.calls[0]?.[0];
    expect(call?.where).toEqual({
      organizationId: "org_1",
      OR: [
        { nome: { contains: "Acme", mode: "insensitive" } },
        { cnpj: { contains: "Acme", mode: "insensitive" } },
      ],
    });
  });

  it("creates a client with trimmed fields and default tipo PJ", async () => {
    const prisma = createMockPrisma();
    const service = new ClientsService(prisma as unknown as PrismaService);

    const created = await service.create("org_1", {
      nome: "  Condomínio Sol  ",
      cnpj: "12.345.678/0001-90",
      cep: "49000-000",
    });

    expect(created.tipo).toBe("PJ");
    expect(created.nome).toBe("Condomínio Sol");
    expect(created.organizationId).toBe("org_1");
  });

  it("throws NotFoundException when client does not exist", async () => {
    const prisma = createMockPrisma();
    const service = new ClientsService(prisma as unknown as PrismaService);

    await expect(service.findOne("org_1", "missing")).rejects.toThrow(NotFoundException);
  });

  it("blocks deletion with ConflictException when client has linked projects", async () => {
    const prisma = createMockPrisma();
    prisma.client.findFirst.mockResolvedValue({
      id: "cli_1",
      organizationId: "org_1",
      _count: { projects: 2, contracts: 0 },
    });
    const service = new ClientsService(prisma as unknown as PrismaService);

    await expect(service.remove("org_1", "cli_1")).rejects.toThrow(ConflictException);
    expect(prisma.client.delete).not.toHaveBeenCalled();
  });

  it("deletes a client with no linked projects", async () => {
    const prisma = createMockPrisma();
    prisma.client.findFirst.mockResolvedValue({
      id: "cli_1",
      organizationId: "org_1",
      _count: { projects: 0, contracts: 0 },
    });
    const service = new ClientsService(prisma as unknown as PrismaService);

    const result = await service.remove("org_1", "cli_1");
    expect(result).toEqual({ deleted: true, id: "cli_1" });
    expect(prisma.client.delete).toHaveBeenCalledWith({ where: { id: "cli_1" } });
  });
});
