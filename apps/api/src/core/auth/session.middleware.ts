import { Injectable, Logger } from "@nestjs/common";
import type { NestMiddleware } from "@nestjs/common";
import type { Request, Response, NextFunction } from "express";
import { PrismaService } from "../prisma/prisma.service";
import type {
  AuthSession,
  AuthUser,
  AuthenticatedRequest,
} from "../types/authenticated-request";
import { AuthService } from "./auth.service";
import { SessionCache } from "./session-cache";

const SESSION_CACHE_TTL = 30_000;

const ORGANIZATION_FIELDS = {
  id: true,
  name: true,
  slug: true,
  logo: true,
  createdAt: true,
  updatedAt: true,
  metadata: true,
} as const;

const ORG_MEMBER_FIELDS = {
  id: true,
  organizationId: true,
  userId: true,
  role: true,
  createdAt: true,
} as const;

type AuthReq = Partial<
  Pick<AuthenticatedRequest, "user" | "session" | "organization" | "member">
> &
  Request;

@Injectable()
export class SessionMiddleware implements NestMiddleware {
  private readonly logger = new Logger(SessionMiddleware.name);

  constructor(
    private authService: AuthService,
    private prisma: PrismaService,
    private cache: SessionCache,
  ) {}

  private extractSessionToken(req: Request): string | undefined {
    const cookies = req.cookies || {};
    return (
      cookies["better-auth.session_token"] ||
      cookies["__Secure-better-auth.session_token"] ||
      cookies["__session"]
    );
  }

  async use(req: Request, _res: Response, next: NextFunction) {
    const authReq = req as AuthReq;
    const token = this.extractSessionToken(req);
    const isAuthRoute = req.originalUrl.startsWith("/api/auth/");

    try {
      if (isAuthRoute) {
        if (token) this.cache.delete(token);
        return next();
      }

      if (!token) {
        return next();
      }

      const cached = this.cache.get(token);
      if (cached) {
        authReq.user = cached.user;
        authReq.session = cached.session;
        if (cached.organization) authReq.organization = cached.organization;
        if (cached.member) authReq.member = cached.member;
        return next();
      }

      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (value) headers.set(key, Array.isArray(value) ? value[0] : value);
      }

      const session = await this.authService.auth.api.getSession({ headers });
      if (!session) {
        return next();
      }

      authReq.user = session.user as AuthUser;
      authReq.session = session.session as AuthSession;

      const activeOrgId = (
        session.session as { activeOrganizationId?: string | null } | undefined
      )?.activeOrganizationId;

      if (activeOrgId) {
        const [organization, member] = await Promise.all([
          this.prisma.organization.findUnique({
            where: { id: activeOrgId },
            select: ORGANIZATION_FIELDS,
          }),
          this.prisma.member.findFirst({
            where: { organizationId: activeOrgId, userId: session.user.id },
            select: ORG_MEMBER_FIELDS,
          }),
        ]);

        if (organization && member) {
          authReq.organization = organization;
          authReq.member = member;
        }
      } else {
        // Fallback: pega a primeira organização vinculada ao usuário
        const member = await this.prisma.member.findFirst({
          where: { userId: session.user.id },
          select: ORG_MEMBER_FIELDS,
          orderBy: { createdAt: "asc" },
        });
        if (member) {
          const organization = await this.prisma.organization.findUnique({
            where: { id: member.organizationId },
            select: ORGANIZATION_FIELDS,
          });
          if (organization) {
            authReq.organization = organization;
            authReq.member = member;
          }
        }
      }

      this.cache.set(token, {
        user: authReq.user,
        session: authReq.session,
        organization: authReq.organization,
        member: authReq.member,
        expiresAt: Date.now() + SESSION_CACHE_TTL,
      });
    } catch (err) {
      this.logger.warn(
        `Session resolution failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    next();
  }
}
