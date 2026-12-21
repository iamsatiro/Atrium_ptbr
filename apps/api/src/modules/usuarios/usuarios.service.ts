import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { Prisma } from "@atrium/database";
import {
  resolveContractBillingAccess,
  resolveEffectivePermissions,
  type AccessLevel,
} from "@atrium/shared";
import { AuthService, PrismaService } from "../../core";
import type {
  CreateAccessGroupDto,
  CreateOrgUserDto,
  UpdateAccessGroupDto,
  UpdateMemberAccessDto,
} from "./dto/usuarios.dto";

function isUniqueError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: string }).code === "P2002"
  );
}

@Injectable()
export class UsuariosService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async getMyPermissions(
    organizationId: string,
    memberId: string,
    role: string,
  ) {
    const profile = await this.prisma.memberAccessProfile.findFirst({
      where: { organizationId, memberId },
      include: { group: { select: { id: true, name: true, permissions: true } } },
    });

    const groupPermissions =
      (profile?.group?.permissions as Partial<Record<string, AccessLevel>> | undefined) ??
      null;
    const customPermissions =
      (profile?.customPermissions as Partial<Record<string, AccessLevel>> | undefined) ??
      null;

    const permissions = resolveEffectivePermissions(
      role,
      groupPermissions,
      customPermissions,
      profile?.accessMode ?? "GROUP",
    );
    const contractBilling = resolveContractBillingAccess({
      role,
      groupName: profile?.group?.name ?? null,
      effectivePermissions: permissions,
    });

    return {
      role,
      accessMode: profile?.accessMode ?? "GROUP",
      groupId: profile?.groupId ?? null,
      groupName: profile?.group?.name ?? null,
      permissions,
      canAccessContractBilling: contractBilling.canView,
      canEditContractBilling: contractBilling.canEdit,
    };
  }

  async listMembers(organizationId: string) {
    const members = await this.prisma.member.findMany({
      where: { organizationId },
      include: {
        user: { select: { id: true, name: true, email: true, createdAt: true } },
        accessProfile: {
          include: {
            group: { select: { id: true, name: true, permissions: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return members.map((m) => {
      const groupPerms =
        (m.accessProfile?.group?.permissions as
          | Partial<Record<string, AccessLevel>>
          | undefined) ?? null;
      const customPerms =
        (m.accessProfile?.customPermissions as
          | Partial<Record<string, AccessLevel>>
          | undefined) ?? null;
      const accessMode = m.accessProfile?.accessMode ?? "GROUP";

      return {
        id: m.id,
        userId: m.userId,
        role: m.role,
        createdAt: m.createdAt,
        user: m.user,
        accessMode,
        groupId: m.accessProfile?.groupId ?? null,
        groupName: m.accessProfile?.group?.name ?? null,
        customPermissions: customPerms,
        effectivePermissions: resolveEffectivePermissions(
          m.role,
          groupPerms,
          customPerms,
          accessMode,
        ),
      };
    });
  }

  private async assertGroupInOrg(organizationId: string, groupId: string) {
    const group = await this.prisma.accessGroup.findFirst({
      where: { id: groupId, organizationId },
      select: { id: true },
    });
    if (!group) {
      throw new NotFoundException("Grupo de acesso não encontrado nesta organização.");
    }
  }

  async createMember(organizationId: string, dto: CreateOrgUserDto) {
    const email = dto.email.trim().toLowerCase();
    let user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      if (!dto.password || dto.password.length < 8) {
        throw new BadRequestException(
          "Informe uma senha com pelo menos 8 caracteres para criar o novo usuário.",
        );
      }
      const signUpRes = await (
        this.authService.auth.api as unknown as {
          signUpEmail: (args: {
            body: { name: string; email: string; password: string };
          }) => Promise<{ user?: { id: string; name: string; email: string } }>;
        }
      ).signUpEmail({
        body: {
          name: dto.name.trim(),
          email,
          password: dto.password,
        },
      });
      if (!signUpRes?.user?.id) {
        throw new BadRequestException("Não foi possível criar o usuário.");
      }
      user = signUpRes.user;
    }

    const existingMember = await this.prisma.member.findFirst({
      where: { organizationId, userId: user.id },
      select: { id: true },
    });
    if (existingMember) {
      throw new ConflictException("Este usuário já faz parte da organização.");
    }

    if (dto.groupId) {
      await this.assertGroupInOrg(organizationId, dto.groupId);
    }

    const member = await this.prisma.member.create({
      data: {
        id: randomUUID(),
        organizationId,
        userId: user.id,
        role: dto.role ?? "member",
      },
    });

    if (dto.accessMode || dto.groupId || dto.customPermissions) {
      await this.prisma.memberAccessProfile.create({
        data: {
          organizationId,
          memberId: member.id,
          accessMode: dto.accessMode ?? "GROUP",
          groupId: dto.groupId || null,
          customPermissions: (dto.customPermissions ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        },
      });
    }

    const list = await this.listMembers(organizationId);
    return list.find((m) => m.id === member.id) ?? member;
  }

  async updateMemberAccess(
    organizationId: string,
    memberId: string,
    dto: UpdateMemberAccessDto,
  ) {
    const member = await this.prisma.member.findFirst({
      where: { id: memberId, organizationId },
    });
    if (!member) {
      throw new NotFoundException("Membro não encontrado nesta organização.");
    }

    if (dto.role && member.role === "owner" && dto.role !== "owner") {
      const ownerCount = await this.prisma.member.count({
        where: { organizationId, role: "owner" },
      });
      if (ownerCount <= 1) {
        throw new BadRequestException(
          "Não é possível rebaixar o único proprietário (owner) da organização.",
        );
      }
    }

    if (dto.groupId) {
      await this.assertGroupInOrg(organizationId, dto.groupId);
    }

    if (dto.role) {
      await this.prisma.member.update({
        where: { id: memberId },
        data: { role: dto.role },
      });
    }

    if (
      dto.accessMode !== undefined ||
      dto.groupId !== undefined ||
      dto.customPermissions !== undefined
    ) {
      await this.prisma.memberAccessProfile.upsert({
        where: { memberId },
        create: {
          organizationId,
          memberId,
          accessMode: dto.accessMode ?? "GROUP",
          groupId: dto.groupId || null,
          customPermissions: (dto.customPermissions ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        },
        update: {
          ...(dto.accessMode !== undefined ? { accessMode: dto.accessMode } : {}),
          ...(dto.groupId !== undefined ? { groupId: dto.groupId || null } : {}),
          ...(dto.customPermissions !== undefined
            ? {
                customPermissions: (dto.customPermissions ??
                  Prisma.JsonNull) as Prisma.InputJsonValue,
              }
            : {}),
        },
      });
    }

    const list = await this.listMembers(organizationId);
    return list.find((m) => m.id === memberId) ?? member;
  }

  async removeMember(
    organizationId: string,
    memberId: string,
    actorUserId: string,
  ) {
    const member = await this.prisma.member.findFirst({
      where: { id: memberId, organizationId },
    });
    if (!member) {
      throw new NotFoundException("Membro não encontrado.");
    }
    if (member.userId === actorUserId) {
      throw new BadRequestException("Você não pode remover a si mesmo.");
    }
    if (member.role === "owner") {
      throw new BadRequestException("Não é possível remover o proprietário (owner).");
    }
    await this.prisma.member.delete({ where: { id: memberId } });
    return { deleted: true, id: memberId };
  }

  async listGroups(organizationId: string) {
    return this.prisma.accessGroup.findMany({
      where: { organizationId },
      include: { _count: { select: { members: true } } },
      orderBy: { name: "asc" },
    });
  }

  async createGroup(organizationId: string, dto: CreateAccessGroupDto) {
    try {
      return await this.prisma.accessGroup.create({
        data: {
          organizationId,
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          permissions: dto.permissions as Prisma.InputJsonValue,
        },
        include: { _count: { select: { members: true } } },
      });
    } catch (err) {
      if (isUniqueError(err)) {
        throw new ConflictException("Já existe um grupo com este nome.");
      }
      throw err;
    }
  }

  async updateGroup(
    organizationId: string,
    groupId: string,
    dto: UpdateAccessGroupDto,
  ) {
    const existing = await this.prisma.accessGroup.findFirst({
      where: { id: groupId, organizationId },
    });
    if (!existing) {
      throw new NotFoundException("Grupo de acesso não encontrado.");
    }
    try {
      return await this.prisma.accessGroup.update({
        where: { id: groupId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description?.trim() || null }
            : {}),
          ...(dto.permissions !== undefined
            ? { permissions: dto.permissions as Prisma.InputJsonValue }
            : {}),
        },
        include: { _count: { select: { members: true } } },
      });
    } catch (err) {
      if (isUniqueError(err)) {
        throw new ConflictException("Já existe um grupo com este nome.");
      }
      throw err;
    }
  }

  async deleteGroup(organizationId: string, groupId: string) {
    const existing = await this.prisma.accessGroup.findFirst({
      where: { id: groupId, organizationId },
    });
    if (!existing) {
      throw new NotFoundException("Grupo de acesso não encontrado.");
    }
    await this.prisma.accessGroup.delete({ where: { id: groupId } });
    return { deleted: true, id: groupId };
  }
}
