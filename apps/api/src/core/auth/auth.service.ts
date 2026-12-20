import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { organization } from "better-auth/plugins";
import { PrismaService } from "../prisma/prisma.service";
import { publicApiUrl } from "../utils/public-api-url";
import { cookieUrlWarning, secureCookies } from "../utils/secure-cookies";

@Injectable()
export class AuthService {
  public auth: ReturnType<typeof betterAuth>;
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {
    const webUrl = this.config.get("WEB_URL", "http://localhost:3000");
    const apiUrl = publicApiUrl(this.config);
    const betterAuthSecret = this.config.getOrThrow("BETTER_AUTH_SECRET");
    const useSecure = secureCookies();
    const cookieWarning = cookieUrlWarning();
    if (cookieWarning) this.logger.warn(cookieWarning);

    const extraOrigins = (this.config.get<string>("TRUSTED_ORIGINS") ?? "")
      .split(",")
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean);

    const trustedOrigins = Array.from(
      new Set(
        [
          webUrl,
          apiUrl,
          ...extraOrigins,
          "http://localhost:3000",
          "http://localhost:3001",
        ]
          .map((origin) => origin.trim().replace(/\/+$/, ""))
          .filter(Boolean),
      ),
    );

    this.auth = betterAuth({
      database: prismaAdapter(this.prisma, { provider: "postgresql" }),
      secret: betterAuthSecret,
      baseURL: apiUrl,
      basePath: "/api/auth",
      trustedOrigins,
      session: {
        expiresIn: 60 * 60 * 24 * 30, // 30 days
        updateAge: 60 * 60 * 24, // 1 day
      },
      databaseHooks: {
        session: {
          create: {
            before: async (session) => {
              const activeOrganizationId = await this.getPreferredActiveOrgForUserId(
                session.userId,
              );
              return {
                data: {
                  ...session,
                  ...(activeOrganizationId ? { activeOrganizationId } : {}),
                },
              };
            },
          },
        },
      },
      advanced: {
        useSecureCookies: useSecure,
      },
      emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
      },
      plugins: [organization()],
    }) as unknown as ReturnType<typeof betterAuth>;
  }

  async getPreferredActiveOrgForUserId(userId: string): Promise<string | null> {
    const members = await this.prisma.member.findMany({
      where: { userId },
      select: { organizationId: true, role: true },
      orderBy: { createdAt: "asc" },
    });
    if (members.length === 0) return null;
    const owner = members.find((m) => m.role === "owner");
    const admin = members.find((m) => m.role === "admin");
    return (owner ?? admin ?? members[0]).organizationId;
  }

  async handleRequest(request: Request): Promise<Response> {
    return this.auth.handler(request);
  }
}
