import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { createHash } from "crypto";
import type { Request } from "express";
import { PrismaService } from "../../core";

export const PORTAL_SESSION_COOKIE = "satyr_portal_session";

export interface PortalSessionContext {
  sessionId: string;
  organizationId: string;
  clientId: string;
  userId: string;
  user: { id: string; name: string; email: string };
  client: { id: string; nome: string };
  organization: { id: string; name: string };
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

@Injectable()
export class PortalAuthGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { portalSession?: PortalSessionContext }>();
    const rawToken = req.cookies?.[PORTAL_SESSION_COOKIE];
    if (!rawToken || typeof rawToken !== "string") {
      throw new UnauthorizedException("Sessão do portal expirada ou inválida.");
    }

    const tokenHash = hashToken(rawToken);
    const session = await this.prisma.clientPortalSession.findUnique({
      where: { tokenHash },
      include: {
        user: { select: { id: true, name: true, email: true } },
        client: { select: { id: true, nome: true } },
        organization: { select: { id: true, name: true } },
      },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw new UnauthorizedException("Sessão do portal expirada ou inválida.");
    }

    const account = await this.prisma.clientPortalAccount.findFirst({
      where: {
        organizationId: session.organizationId,
        clientId: session.clientId,
        userId: session.userId,
        active: true,
      },
      select: { id: true },
    });

    if (!account) {
      throw new UnauthorizedException("Acesso do cliente revogado.");
    }

    req.portalSession = {
      sessionId: session.id,
      organizationId: session.organizationId,
      clientId: session.clientId,
      userId: session.userId,
      user: session.user,
      client: session.client,
      organization: session.organization,
    };

    return true;
  }
}
