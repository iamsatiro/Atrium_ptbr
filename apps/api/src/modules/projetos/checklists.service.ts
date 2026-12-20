import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../core";
import type {
  CreateChecklistGroupDto,
  CreateChecklistItemDto,
  UpdateChecklistGroupDto,
  UpdateChecklistItemDto,
} from "./dto/checklist.dto";

@Injectable()
export class ChecklistsService {
  constructor(private prisma: PrismaService) {}

  private async assertProjectInOrg(organizationId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { id: true },
    });
    if (!project) {
      throw new NotFoundException("Projeto não encontrado");
    }
  }

  async findAll(organizationId: string, projectId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    return this.prisma.checklistGroup.findMany({
      where: { projectId },
      orderBy: { ordem: "asc" },
      include: { items: { orderBy: { ordem: "asc" } } },
    });
  }

  async createGroup(
    organizationId: string,
    projectId: string,
    dto: CreateChecklistGroupDto,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);
    let ordem = dto.ordem;
    if (ordem === undefined) {
      const count = await this.prisma.checklistGroup.count({ where: { projectId } });
      ordem = count;
    }
    return this.prisma.checklistGroup.create({
      data: {
        projectId,
        titulo: dto.titulo.trim(),
        ordem,
      },
      include: { items: { orderBy: { ordem: "asc" } } },
    });
  }

  async updateGroup(
    organizationId: string,
    projectId: string,
    groupId: string,
    dto: UpdateChecklistGroupDto,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);
    const group = await this.prisma.checklistGroup.findFirst({
      where: { id: groupId, projectId },
      select: { id: true },
    });
    if (!group) {
      throw new NotFoundException("Grupo de checklist não encontrado");
    }
    return this.prisma.checklistGroup.update({
      where: { id: groupId },
      data: {
        ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.ordem !== undefined ? { ordem: dto.ordem } : {}),
      },
      include: { items: { orderBy: { ordem: "asc" } } },
    });
  }

  async deleteGroup(organizationId: string, projectId: string, groupId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    const group = await this.prisma.checklistGroup.findFirst({
      where: { id: groupId, projectId },
      select: { id: true },
    });
    if (!group) {
      throw new NotFoundException("Grupo de checklist não encontrado");
    }
    await this.prisma.checklistGroup.delete({ where: { id: groupId } });
    return { deleted: true, id: groupId };
  }

  async createItem(
    organizationId: string,
    projectId: string,
    groupId: string,
    dto: CreateChecklistItemDto,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);
    const group = await this.prisma.checklistGroup.findFirst({
      where: { id: groupId, projectId },
      select: { id: true },
    });
    if (!group) {
      throw new NotFoundException("Grupo de checklist não encontrado");
    }
    let ordem = dto.ordem;
    if (ordem === undefined) {
      ordem = await this.prisma.checklistItem.count({ where: { groupId } });
    }
    return this.prisma.checklistItem.create({
      data: {
        groupId,
        titulo: dto.titulo.trim(),
        concluido: dto.concluido ?? false,
        ordem,
      },
    });
  }

  async updateItem(
    organizationId: string,
    projectId: string,
    itemId: string,
    dto: UpdateChecklistItemDto,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);
    const item = await this.prisma.checklistItem.findFirst({
      where: { id: itemId, group: { projectId } },
      select: { id: true },
    });
    if (!item) {
      throw new NotFoundException("Item de checklist não encontrado");
    }
    return this.prisma.checklistItem.update({
      where: { id: itemId },
      data: {
        ...(dto.titulo !== undefined ? { titulo: dto.titulo.trim() } : {}),
        ...(dto.concluido !== undefined ? { concluido: dto.concluido } : {}),
        ...(dto.ordem !== undefined ? { ordem: dto.ordem } : {}),
      },
    });
  }

  async deleteItem(organizationId: string, projectId: string, itemId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    const item = await this.prisma.checklistItem.findFirst({
      where: { id: itemId, group: { projectId } },
      select: { id: true },
    });
    if (!item) {
      throw new NotFoundException("Item de checklist não encontrado");
    }
    await this.prisma.checklistItem.delete({ where: { id: itemId } });
    return { deleted: true, id: itemId };
  }
}
