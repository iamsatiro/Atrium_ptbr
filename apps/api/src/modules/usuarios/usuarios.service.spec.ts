import { describe, expect, it, mock } from "bun:test";
import { BadRequestException } from "@nestjs/common";
import { resolveEffectivePermissions } from "@atrium/shared";
import type { AuthService, PrismaService } from "../../core";
import { UsuariosService } from "./usuarios.service";

function createMockPrisma() {
  return {
    memberAccessProfile: {
      findFirst: mock((): Promise<unknown> => Promise.resolve(null)),
      upsert: mock((args: { create: Record<string, unknown> }) =>
        Promise.resolve({ id: "prof_1", ...args.create }),
      ),
    },
    accessGroup: {
      findFirst: mock((): Promise<{ id: string } | null> => Promise.resolve({ id: "grp_1" })),
      create: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "grp_1", ...args.data }),
      ),
    },
    member: {
      findFirst: mock((): Promise<{ id: string; role: string; userId: string } | null> =>
        Promise.resolve({ id: "mem_1", role: "owner", userId: "usr_1" }),
      ),
      findMany: mock(() => Promise.resolve([])),
      count: mock(() => Promise.resolve(1)),
      update: mock(() => Promise.resolve({ id: "mem_1" })),
    },
  };
}

describe("UsuariosService", () => {
  it("resolves group and individual permissions properly", () => {
    const groupPerms = resolveEffectivePermissions(
      "member",
      { financeiro: "VIEW", cadastros: "EDIT" },
      null,
      "GROUP",
    );
    expect(groupPerms.financeiro).toBe("VIEW");
    expect(groupPerms.cadastros).toBe("EDIT");
    expect(groupPerms.usuarios).toBe("NONE");

    const indivPerms = resolveEffectivePermissions(
      "member",
      { financeiro: "VIEW" },
      { financeiro: "NONE", projetos: "ADMIN" },
      "INDIVIDUAL",
    );
    expect(indivPerms.financeiro).toBe("NONE");
    expect(indivPerms.projetos).toBe("ADMIN");
  });

  it("prevents demoting the last owner of an organization", async () => {
    const prisma = createMockPrisma();
    const service = new UsuariosService(
      prisma as unknown as PrismaService,
      {} as AuthService,
    );

    await expect(
      service.updateMemberAccess("org_1", "mem_1", { role: "member" }),
    ).rejects.toThrow(BadRequestException);
  });

  it("creates an access group scoped to organizationId", async () => {
    const prisma = createMockPrisma();
    const service = new UsuariosService(
      prisma as unknown as PrismaService,
      {} as AuthService,
    );

    const group = await service.createGroup("org_1", {
      name: "Engenharia",
      permissions: { projetos: "EDIT", crm: "VIEW" },
    });

    expect(group.organizationId).toBe("org_1");
    expect(group.name).toBe("Engenharia");
  });
});
