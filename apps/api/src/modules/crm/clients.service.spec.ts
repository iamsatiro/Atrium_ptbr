import { describe, expect, it, mock } from "bun:test";
import { ConflictException, NotFoundException } from "@nestjs/common";
import ExcelJS from "exceljs";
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

  it("creates a client with responsavel fields and additional contacts scoped to organizationId", async () => {
    const prisma = createMockPrisma();
    const service = new ClientsService(prisma as unknown as PrismaService);

    await service.create("org_1", {
      nome: "Condomínio Atlântico",
      responsavelNome: "Maria Silva",
      responsavelEmail: "maria@atlantico.com",
      responsavelTelefone: "(79) 99999-0000",
      responsavelCargo: "Síndica",
      contacts: [
        { role: "SUPERVISOR", name: "João Souza", email: "joao@atlantico.com" },
        { role: "ENCARREGADO", name: "Pedro Lima", phone: "(79) 98888-1111" },
      ],
    });

    const createCall = prisma.client.create.mock.calls[0]?.[0];
    expect(createCall?.data.responsavelNome).toBe("Maria Silva");
    expect(createCall?.data.responsavelCargo).toBe("Síndica");
    expect(createCall?.data.contacts).toEqual({
      create: [
        {
          organizationId: "org_1",
          role: "SUPERVISOR",
          name: "João Souza",
          email: "joao@atlantico.com",
          phone: null,
        },
        {
          organizationId: "org_1",
          role: "ENCARREGADO",
          name: "Pedro Lima",
          email: null,
          phone: "(79) 98888-1111",
        },
      ],
    });
  });

  it("updates a client replacing contacts scoped to organizationId", async () => {
    const prisma = createMockPrisma();
    prisma.client.findFirst.mockResolvedValue({
      id: "cli_1",
      organizationId: "org_1",
      _count: { projects: 0, contracts: 0 },
    });
    const service = new ClientsService(prisma as unknown as PrismaService);

    await service.update("org_1", "cli_1", {
      responsavelCargo: "Síndico",
      contacts: [{ role: "PROCURADOR", name: "Ana Paula" }],
    });

    const updateCall = prisma.client.update.mock.calls[0]?.[0];
    expect(updateCall?.data.responsavelCargo).toBe("Síndico");
    expect(updateCall?.data.contacts).toEqual({
      deleteMany: { organizationId: "org_1" },
      create: [
        {
          organizationId: "org_1",
          role: "PROCURADOR",
          name: "Ana Paula",
          email: null,
          phone: null,
        },
      ],
    });
  });

  it("generates a valid .xlsx import template with headers and example row", async () => {
    const prisma = createMockPrisma();
    const service = new ClientsService(prisma as unknown as PrismaService);

    const buffer = await service.generateImportTemplate();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as Parameters<typeof wb.xlsx.load>[0]);
    const sheet = wb.worksheets[0];

    expect(sheet).toBeDefined();
    expect(sheet?.rowCount).toBe(2);
    expect(sheet?.getRow(1).getCell(1).value).toBe("tipo");
    expect(sheet?.getRow(1).getCell(2).value).toBe("nome");
    expect(sheet?.getRow(2).getCell(1).value).toBe("PJ");
  });

  it("imports valid rows, skips duplicates, and reports row errors", async () => {
    const prisma = createMockPrisma();
    prisma.client.findMany.mockResolvedValue([
      { nome: "Cliente Existente", cnpj: "11.111.111/0001-11" } as unknown as MockClientRow,
    ]);
    const service = new ClientsService(prisma as unknown as PrismaService);

    const wb = new ExcelJS.Workbook();
    const sheet = wb.addWorksheet("Clientes");
    sheet.addRow(["tipo", "nome", "cnpj", "responsavelNome", "responsavelEmail"]);
    sheet.addRow(["PJ", "Cliente Novo", "22.222.222/0001-22", "Carlos", "carlos@novo.com"]);
    sheet.addRow(["PJ", "Cliente Existente", "11.111.111/0001-11", "", ""]);
    sheet.addRow(["PJ", "", "33.333.333/0001-33", "", ""]);
    sheet.addRow(["INVALIDO", "Outro", "", "", ""]);
    const buffer = Buffer.from(await wb.xlsx.writeBuffer());

    const result = await service.importFromXlsx("org_1", buffer);

    expect(result.created).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]?.row).toBe(4);
    expect(result.errors[1]?.row).toBe(5);
    expect(prisma.client.create).toHaveBeenCalledTimes(1);
  });
});
