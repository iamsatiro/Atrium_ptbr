import { describe, expect, it, mock } from "bun:test";
import { ForbiddenException } from "@nestjs/common";
import { resolveContractBillingAccess } from "@atrium/shared";
import type { PrismaService, StorageProvider } from "../../core";
import { ProjectContractBillingService } from "./project-contract-billing.service";

function createMockStorage(): StorageProvider {
  return {
    upload: mock(() => Promise.resolve()),
    download: mock(() => Promise.reject(new Error("unused"))),
    getSignedUrl: mock(() => Promise.resolve("")),
    delete: mock(() => Promise.resolve()),
  };
}

describe("ProjectContractBillingService RBAC", () => {
  it("blocks users from Projetos group/profile with 403 Forbidden", async () => {
    const prisma = {
      memberAccessProfile: {
        findFirst: mock(() =>
          Promise.resolve({
            accessMode: "GROUP",
            group: {
              name: "Projetos",
              permissions: { projetos: "EDIT", financeiro: "NONE" },
            },
            customPermissions: null,
          }),
        ),
      },
    };
    const service = new ProjectContractBillingService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await expect(
      service.assertAccess("org_1", { id: "mem_1", role: "member" }, false),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertAccess("org_1", { id: "mem_1", role: "member" }, true),
    ).rejects.toThrow(ForbiddenException);
  });

  it("allows ADM_FINANCEIRO group to view and edit", async () => {
    const prisma = {
      memberAccessProfile: {
        findFirst: mock(() =>
          Promise.resolve({
            accessMode: "GROUP",
            group: {
              name: "ADM_FINANCEIRO",
              permissions: { financeiro: "EDIT" },
            },
            customPermissions: null,
          }),
        ),
      },
    };
    const service = new ProjectContractBillingService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await expect(
      service.assertAccess("org_1", { id: "mem_2", role: "member" }, true),
    ).resolves.toBeUndefined();
  });

  it("grants read-only access to CLIENTE owner via resolveContractBillingAccess", () => {
    const access = resolveContractBillingAccess({
      role: "CLIENTE",
      isPortalClientOwner: true,
    });
    expect(access).toEqual({ canView: true, canEdit: false });
  });

  it("blocks CLIENTE without portal ownership and allows owner/admin", async () => {
    expect(
      resolveContractBillingAccess({
        role: "CLIENTE",
        isPortalClientOwner: false,
      }),
    ).toEqual({ canView: false, canEdit: false });

    const prisma = {
      memberAccessProfile: {
        findFirst: mock(() => Promise.resolve(null)),
      },
    };
    const service = new ProjectContractBillingService(
      prisma as unknown as PrismaService,
      createMockStorage(),
    );

    await expect(
      service.assertAccess("org_1", { id: "mem_cli", role: "CLIENTE" }, false),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.assertAccess("org_1", { id: "mem_own", role: "owner" }, true),
    ).resolves.toBeUndefined();
  });
});
