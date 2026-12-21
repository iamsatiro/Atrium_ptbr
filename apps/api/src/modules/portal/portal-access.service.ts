import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomBytes, randomUUID } from "crypto";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import { ROLES } from "@atrium/shared";
import { PrismaService } from "../../core";
import type { SendPortalAccessDto } from "./dto/portal.dto";
import { hashToken } from "./portal.guard";

@Injectable()
export class PortalAccessService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async listLinks(organizationId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { clientId: true },
    });
    if (!project) throw new NotFoundException("Projeto não encontrado");

    return this.prisma.clientMagicLink.findMany({
      where: { organizationId, clientId: project.clientId },
      select: {
        id: true,
        email: true,
        expiresAt: true,
        revokedAt: true,
        lastUsedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    });
  }

  async sendPortalAccess(
    organizationId: string,
    projectId: string,
    actorUserId: string,
    dto: SendPortalAccessDto,
  ) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: {
        id: true,
        titulo: true,
        clientId: true,
        client: {
          select: {
            id: true,
            nome: true,
            responsavelNome: true,
            responsavelEmail: true,
            responsavelTelefone: true,
          },
        },
      },
    });
    if (!project) throw new NotFoundException("Projeto não encontrado");

    const email = (dto.email?.trim() || project.client.responsavelEmail?.trim() || "").toLowerCase();
    if (!email) {
      throw new BadRequestException(
        "Informe um e-mail para o cliente ou cadastre o e-mail do responsável no CRM.",
      );
    }

    const displayName =
      project.client.responsavelNome?.trim() || project.client.nome;

    let user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          id: randomUUID(),
          name: displayName,
          email,
          emailVerified: true,
        },
        select: { id: true, name: true, email: true },
      });
    }

    const existingMember = await this.prisma.member.findFirst({
      where: { organizationId, userId: user.id },
      select: { id: true },
    });
    if (!existingMember) {
      await this.prisma.member.create({
        data: {
          id: randomUUID(),
          organizationId,
          userId: user.id,
          role: ROLES.CLIENTE,
        },
      });
    }

    await this.prisma.clientPortalAccount.upsert({
      where: {
        organizationId_clientId_userId: {
          organizationId,
          clientId: project.clientId,
          userId: user.id,
        },
      },
      create: {
        organizationId,
        clientId: project.clientId,
        userId: user.id,
        active: true,
      },
      update: { active: true },
    });

    if (dto.channel === "EMAIL" && !process.env.SMTP_HOST && !process.env.RESEND_API_KEY) {
      throw new BadRequestException(
        "Envio de e-mail não configurado no servidor (SMTP_HOST ou RESEND_API_KEY).",
      );
    }

    const days = dto.expiresInDays ?? 7;
    const expiresAt = new Date(Date.now() + days * 86_400_000);
    const rawToken = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(rawToken);

    const link = await this.prisma.clientMagicLink.create({
      data: {
        organizationId,
        clientId: project.clientId,
        projectId: project.id,
        userId: user.id,
        email,
        tokenHash,
        expiresAt,
        createdByUserId: actorUserId,
      },
    });

    const webUrl = this.config.get<string>("WEB_URL", "http://localhost:3000").replace(/\/+$/, "");
    const magicLinkUrl = `${webUrl}/portal/acesso?token=${encodeURIComponent(rawToken)}`;

    let emailSent = false;
    if (dto.channel === "EMAIL") {
      const subject = `Acesso ao Portal do Cliente — ${project.titulo}`;
      const text = `Olá ${displayName},\n\nAcesse o Portal do Cliente da DGP para acompanhar o projeto "${project.titulo}", baixar o DAE e enviar documentos:\n\n${magicLinkUrl}\n\nEste link é válido por ${days} dia(s) e mantém sua sessão conectada por 30 dias.\n\nAtenciosamente,\nEquipe DGP / Satyr`;

      if (process.env.SMTP_HOST) {
        const port = Number(process.env.SMTP_PORT || 587);
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port,
          secure: process.env.SMTP_SECURE === "true" || port === 465,
          auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined,
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@satyr.local",
          to: email,
          subject,
          text,
        });
        emailSent = true;
      } else if (process.env.RESEND_API_KEY) {
        const resend = new Resend(process.env.RESEND_API_KEY);
        await resend.emails.send({
          from:
            process.env.EMAIL_FROM ||
            process.env.SMTP_FROM ||
            "onboarding@resend.dev",
          to: email,
          subject,
          text,
        });
        emailSent = true;
      } else {
        throw new BadRequestException(
          "Envio de e-mail não configurado no servidor (SMTP_HOST ou RESEND_API_KEY).",
        );
      }
    }

    const rawPhone = (dto.phone || project.client.responsavelTelefone || "").replace(/\D/g, "");
    const normalizedPhone = rawPhone
      ? rawPhone.startsWith("55")
        ? rawPhone
        : `55${rawPhone}`
      : "";
    const whatsappMessage = `Olá ${displayName}! Segue o seu link exclusivo de acesso ao Portal do Cliente para acompanhar o projeto "${project.titulo}", baixar o DAE e enviar documentos:\n\n${magicLinkUrl}\n\nO link é válido por ${days} dias.`;
    const whatsappUrl = normalizedPhone
      ? `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(whatsappMessage)}`
      : null;

    return {
      linkId: link.id,
      email,
      expiresAt,
      magicLinkUrl,
      whatsappUrl,
      whatsappMessage,
      emailSent,
    };
  }

  async revokeLink(organizationId: string, projectId: string, linkId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { clientId: true },
    });
    if (!project) throw new NotFoundException("Projeto não encontrado");

    const link = await this.prisma.clientMagicLink.findFirst({
      where: { id: linkId, organizationId, clientId: project.clientId },
    });
    if (!link) throw new NotFoundException("Link de acesso não encontrado");

    const now = new Date();
    await this.prisma.clientMagicLink.update({
      where: { id: linkId },
      data: { revokedAt: now },
    });

    await this.prisma.clientPortalSession.updateMany({
      where: {
        organizationId,
        clientId: project.clientId,
        userId: link.userId,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });

    return { revoked: true, id: linkId };
  }
}
