import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../core";
import type {
  CreateProjectCommentDto,
  UpdateProjectCommentDto,
} from "./dto/project-comment.dto";

@Injectable()
export class ProjectCommentsService {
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

  private async filterValidMentions(
    organizationId: string,
    userIds?: string[],
  ): Promise<string[]> {
    const unique = [...new Set((userIds ?? []).filter(Boolean))];
    if (unique.length === 0) return [];
    const members = await this.prisma.member.findMany({
      where: { organizationId, userId: { in: unique } },
      select: { userId: true },
    });
    return members.map((m) => m.userId);
  }

  async findAll(organizationId: string, projectId: string) {
    await this.assertProjectInOrg(organizationId, projectId);
    return this.prisma.projectComment.findMany({
      where: { organizationId, projectId },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  async create(
    organizationId: string,
    projectId: string,
    authorId: string,
    dto: CreateProjectCommentDto,
  ) {
    await this.assertProjectInOrg(organizationId, projectId);
    const mentionedUserIds = await this.filterValidMentions(
      organizationId,
      dto.mentionedUserIds,
    );

    return this.prisma.projectComment.create({
      data: {
        organizationId,
        projectId,
        authorId,
        content: dto.content.trim(),
        mentionedUserIds,
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async update(
    organizationId: string,
    projectId: string,
    commentId: string,
    actorUserId: string,
    dto: UpdateProjectCommentDto,
  ) {
    const comment = await this.prisma.projectComment.findFirst({
      where: { id: commentId, projectId, organizationId },
    });
    if (!comment) {
      throw new NotFoundException("Comentário não encontrado");
    }
    if (comment.authorId !== actorUserId) {
      throw new ForbiddenException("Apenas o autor pode editar este comentário.");
    }

    const mentionedUserIds =
      dto.mentionedUserIds !== undefined
        ? await this.filterValidMentions(organizationId, dto.mentionedUserIds)
        : undefined;

    return this.prisma.projectComment.update({
      where: { id: commentId },
      data: {
        content: dto.content.trim(),
        ...(mentionedUserIds !== undefined ? { mentionedUserIds } : {}),
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async remove(
    organizationId: string,
    projectId: string,
    commentId: string,
    actorUserId: string,
    actorRole: string,
  ) {
    const comment = await this.prisma.projectComment.findFirst({
      where: { id: commentId, projectId, organizationId },
    });
    if (!comment) {
      throw new NotFoundException("Comentário não encontrado");
    }

    const isPrivileged = actorRole === "owner" || actorRole === "admin";
    if (comment.authorId !== actorUserId && !isPrivileged) {
      throw new ForbiddenException("Sem permissão para excluir este comentário.");
    }

    await this.prisma.projectComment.delete({ where: { id: commentId } });
    return { deleted: true, id: commentId };
  }
}
