import { describe, expect, it, mock } from "bun:test";
import { ForbiddenException, NotFoundException } from "@nestjs/common";
import type { PrismaService } from "../../core";
import { ProjectCommentsService } from "./project-comments.service";

function createMockPrisma() {
  return {
    project: {
      findFirst: mock((): Promise<{ id: string } | null> => Promise.resolve({ id: "proj_1" })),
    },
    member: {
      findMany: mock(() => Promise.resolve([{ userId: "usr_2" }])),
    },
    projectComment: {
      findMany: mock(() => Promise.resolve([])),
      findFirst: mock((): Promise<{ id: string; authorId: string } | null> =>
        Promise.resolve({ id: "cmt_1", authorId: "usr_1" }),
      ),
      create: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "cmt_1", ...args.data }),
      ),
      update: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "cmt_1", ...args.data }),
      ),
      delete: mock(() => Promise.resolve({ id: "cmt_1" })),
    },
  };
}

describe("ProjectCommentsService (Feature 007)", () => {
  it("creates comment scoped to organizationId with validated mentions", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectCommentsService(prisma as unknown as PrismaService);

    const created = await service.create("org_1", "proj_1", "usr_1", {
      content: "Favor revisar @usr_2",
      mentionedUserIds: ["usr_2", "usr_outside"],
    });

    expect(created.organizationId).toBe("org_1");
    expect(created.mentionedUserIds).toEqual(["usr_2"]);
  });

  it("allows PATCH only for author", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectCommentsService(prisma as unknown as PrismaService);

    await expect(
      service.update("org_1", "proj_1", "cmt_1", "usr_other", { content: "edit" }),
    ).rejects.toThrow(ForbiddenException);

    const updated = await service.update("org_1", "proj_1", "cmt_1", "usr_1", {
      content: "Editado",
    });
    expect(updated.content).toBe("Editado");
  });

  it("allows DELETE for author, owner, or admin, and blocks other members", async () => {
    const prisma = createMockPrisma();
    const service = new ProjectCommentsService(prisma as unknown as PrismaService);

    await expect(
      service.remove("org_1", "proj_1", "cmt_1", "usr_other", "member"),
    ).rejects.toThrow(ForbiddenException);

    const byAdmin = await service.remove("org_1", "proj_1", "cmt_1", "usr_other", "admin");
    expect(byAdmin.deleted).toBe(true);

    prisma.projectComment.findFirst.mockResolvedValue(null);
    await expect(
      service.remove("org_1", "proj_1", "missing", "usr_1", "owner"),
    ).rejects.toThrow(NotFoundException);
  });
});
