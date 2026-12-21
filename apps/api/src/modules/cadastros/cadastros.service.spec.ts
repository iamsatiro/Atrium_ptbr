import { describe, expect, it, mock } from "bun:test";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { CadastrosService } from "./cadastros.service";

function makeFakePrisma() {
  return {
    projectTag: {
      findMany: mock(async () => []),
      findFirst: mock(async () => null),
      create: mock(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "tag_1",
        ...data,
        _count: { projects: 0 },
      })),
      update: mock(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => ({
        id: where.id,
        ...data,
        _count: { projects: 0 },
      })),
      delete: mock(async () => ({ id: "tag_1" })),
    },
    projectType: {
      findMany: mock(async () => []),
      findFirst: mock(async () => null),
      create: mock(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "type_1",
        ...data,
        _count: { projects: 0 },
      })),
      update: mock(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => ({
        id: where.id,
        ...data,
        _count: { projects: 0 },
      })),
      delete: mock(async () => ({ id: "type_1" })),
    },
    projectService: {
      count: mock(async () => 0),
      createMany: mock(async () => ({ count: 12 })),
      findMany: mock(async () => []),
      findFirst: mock(async () => null),
      create: mock(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "svc_1",
        ...data,
        _count: { projects: 0 },
      })),
      update: mock(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => ({
        id: where.id,
        ...data,
        _count: { projects: 0 },
      })),
      delete: mock(async () => ({ id: "svc_1" })),
    },
  };
}

describe("CadastrosService", () => {
  it("filtra TAGs por organizationId e ?active=true", async () => {
    const prisma = makeFakePrisma();
    const service = new CadastrosService(prisma as never);

    await service.findAllTags("org_1", true);
    expect(prisma.projectTag.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: "org_1", active: true },
      }),
    );
  });

  it("popula os 12 serviços padrão de forma idempotente ao listar serviços", async () => {
    const prisma = makeFakePrisma();
    const service = new CadastrosService(prisma as never);

    await service.findAllProjectServices("org_1");
    expect(prisma.projectService.count).toHaveBeenCalledWith({
      where: { organizationId: "org_1" },
    });
    expect(prisma.projectService.createMany).toHaveBeenCalledTimes(1);
    const args = (prisma.projectService.createMany.mock.calls[0] as unknown[])[0] as {
      data: { name: string; sortOrder: number }[];
    };
    expect(args.data).toHaveLength(12);
    expect(args.data[0].name).toBe("PSCIP");
    expect(args.data[11].name).toBe("Pressurização de Escada");
  });

  it("lança 404 ao atualizar registro de outra organização", async () => {
    const prisma = makeFakePrisma();
    const service = new CadastrosService(prisma as never);

    await expect(
      service.updateProjectType("org_2", "type_1", { name: "Novo" }),
    ).rejects.toThrow(NotFoundException);
  });

  it("lança 409 ao tentar criar TAG duplicada na mesma organização", async () => {
    const prisma = makeFakePrisma();
    prisma.projectTag.create = mock(async () => {
      throw { code: "P2002" };
    });
    const service = new CadastrosService(prisma as never);

    await expect(
      service.createTag("org_1", { name: "Urgente", color: "#ef4444" }),
    ).rejects.toThrow(ConflictException);
  });

  it("inativa em vez de excluir quando o item já está vinculado a projetos", async () => {
    const prisma = makeFakePrisma();
    prisma.projectService.findFirst = mock(async () => ({
      id: "svc_1",
      organizationId: "org_1",
      _count: { projects: 3 },
    })) as never;
    const service = new CadastrosService(prisma as never);

    const res = await service.removeProjectService("org_1", "svc_1");
    expect(res).toEqual({ id: "svc_1", active: false, action: "deactivated" });
    expect(prisma.projectService.update).toHaveBeenCalledWith({
      where: { id: "svc_1" },
      data: { active: false },
    });
    expect(prisma.projectService.delete).not.toHaveBeenCalled();
  });
});
