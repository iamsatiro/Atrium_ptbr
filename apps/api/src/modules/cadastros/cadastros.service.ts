import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ensureDefaultProjectServices } from "@atrium/database";
import { PrismaService } from "../../core";

function isPrismaUniqueError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: string }).code === "P2002"
  );
}
import type {
  CreateProjectServiceDto,
  CreateProjectTagDto,
  CreateProjectTypeDto,
  UpdateProjectServiceDto,
  UpdateProjectTagDto,
  UpdateProjectTypeDto,
} from "./dto/cadastros.dto";

@Injectable()
export class CadastrosService {
  constructor(private prisma: PrismaService) {}

  // ─── TAGs ───────────────────────────────────────────────────────────────────

  async findAllTags(organizationId: string, active?: boolean) {
    return this.prisma.projectTag.findMany({
      where: {
        organizationId,
        ...(active !== undefined ? { active } : {}),
      },
      orderBy: [{ active: "desc" }, { name: "asc" }],
      include: { _count: { select: { projects: true } } },
    });
  }

  async createTag(organizationId: string, dto: CreateProjectTagDto) {
    try {
      return await this.prisma.projectTag.create({
        data: {
          organizationId,
          name: dto.name.trim(),
          color: dto.color ?? "#0f766e",
          active: dto.active ?? true,
        },
        include: { _count: { select: { projects: true } } },
      });
    } catch (err) {
      if (isPrismaUniqueError(err)) {
        throw new ConflictException("Já existe uma TAG com este nome");
      }
      throw err;
    }
  }

  async updateTag(organizationId: string, id: string, dto: UpdateProjectTagDto) {
    const existing = await this.prisma.projectTag.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      throw new NotFoundException("TAG não encontrada");
    }

    try {
      return await this.prisma.projectTag.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.color !== undefined ? { color: dto.color } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
        },
        include: { _count: { select: { projects: true } } },
      });
    } catch (err) {
      if (isPrismaUniqueError(err)) {
        throw new ConflictException("Já existe uma TAG com este nome");
      }
      throw err;
    }
  }

  async removeTag(organizationId: string, id: string) {
    const existing = await this.prisma.projectTag.findFirst({
      where: { id, organizationId },
      include: { _count: { select: { projects: true } } },
    });
    if (!existing) {
      throw new NotFoundException("TAG não encontrada");
    }

    if (existing._count.projects > 0) {
      await this.prisma.projectTag.update({
        where: { id },
        data: { active: false },
      });
      return { id, active: false, action: "deactivated" as const };
    }

    await this.prisma.projectTag.delete({ where: { id } });
    return { id, deleted: true, action: "deleted" as const };
  }

  // ─── Tipos de Projeto ───────────────────────────────────────────────────────

  async findAllProjectTypes(organizationId: string, active?: boolean) {
    return this.prisma.projectType.findMany({
      where: {
        organizationId,
        ...(active !== undefined ? { active } : {}),
      },
      orderBy: [{ active: "desc" }, { name: "asc" }],
      include: { _count: { select: { projects: true } } },
    });
  }

  async createProjectType(organizationId: string, dto: CreateProjectTypeDto) {
    try {
      return await this.prisma.projectType.create({
        data: {
          organizationId,
          name: dto.name.trim(),
          active: dto.active ?? true,
        },
        include: { _count: { select: { projects: true } } },
      });
    } catch (err) {
      if (isPrismaUniqueError(err)) {
        throw new ConflictException("Já existe um tipo de projeto com este nome");
      }
      throw err;
    }
  }

  async updateProjectType(
    organizationId: string,
    id: string,
    dto: UpdateProjectTypeDto,
  ) {
    const existing = await this.prisma.projectType.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      throw new NotFoundException("Tipo de projeto não encontrado");
    }

    try {
      return await this.prisma.projectType.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
        },
        include: { _count: { select: { projects: true } } },
      });
    } catch (err) {
      if (isPrismaUniqueError(err)) {
        throw new ConflictException("Já existe um tipo de projeto com este nome");
      }
      throw err;
    }
  }

  async removeProjectType(organizationId: string, id: string) {
    const existing = await this.prisma.projectType.findFirst({
      where: { id, organizationId },
      include: { _count: { select: { projects: true } } },
    });
    if (!existing) {
      throw new NotFoundException("Tipo de projeto não encontrado");
    }

    if (existing._count.projects > 0) {
      await this.prisma.projectType.update({
        where: { id },
        data: { active: false },
      });
      return { id, active: false, action: "deactivated" as const };
    }

    await this.prisma.projectType.delete({ where: { id } });
    return { id, deleted: true, action: "deleted" as const };
  }

  // ─── Serviços de Projeto ────────────────────────────────────────────────────

  async findAllProjectServices(organizationId: string, active?: boolean) {
    await ensureDefaultProjectServices(this.prisma, organizationId);
    return this.prisma.projectService.findMany({
      where: {
        organizationId,
        ...(active !== undefined ? { active } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { projects: true } } },
    });
  }

  async createProjectService(
    organizationId: string,
    dto: CreateProjectServiceDto,
  ) {
    await ensureDefaultProjectServices(this.prisma, organizationId);
    try {
      return await this.prisma.projectService.create({
        data: {
          organizationId,
          name: dto.name.trim(),
          active: dto.active ?? true,
          sortOrder: dto.sortOrder ?? 100,
        },
        include: { _count: { select: { projects: true } } },
      });
    } catch (err) {
      if (isPrismaUniqueError(err)) {
        throw new ConflictException("Já existe um serviço de projeto com este nome");
      }
      throw err;
    }
  }

  async updateProjectService(
    organizationId: string,
    id: string,
    dto: UpdateProjectServiceDto,
  ) {
    const existing = await this.prisma.projectService.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      throw new NotFoundException("Serviço de projeto não encontrado");
    }

    try {
      return await this.prisma.projectService.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
        include: { _count: { select: { projects: true } } },
      });
    } catch (err) {
      if (isPrismaUniqueError(err)) {
        throw new ConflictException("Já existe um serviço de projeto com este nome");
      }
      throw err;
    }
  }

  async removeProjectService(organizationId: string, id: string) {
    const existing = await this.prisma.projectService.findFirst({
      where: { id, organizationId },
      include: { _count: { select: { projects: true } } },
    });
    if (!existing) {
      throw new NotFoundException("Serviço de projeto não encontrado");
    }

    if (existing._count.projects > 0) {
      await this.prisma.projectService.update({
        where: { id },
        data: { active: false },
      });
      return { id, active: false, action: "deactivated" as const };
    }

    await this.prisma.projectService.delete({ where: { id } });
    return { id, deleted: true, action: "deleted" as const };
  }
}
