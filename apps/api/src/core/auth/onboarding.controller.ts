import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Logger,
  Post,
  Res,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ConfigService } from "@nestjs/config";
import type { Response } from "express";
import { Public } from "../decorators/public.decorator";
import { publicApiUrl } from "../utils/public-api-url";
import { AuthService } from "./auth.service";
import { SignupDto } from "./onboarding.dto";

@Controller("onboarding")
@Public()
export class OnboardingController {
  private readonly logger = new Logger(OnboardingController.name);

  constructor(
    private authService: AuthService,
    private config: ConfigService,
  ) {}

  @Post("signup")
  @Throttle({
    default: {
      ttl: 60000,
      limit: parseInt(process.env.SIGNUP_THROTTLE_LIMIT || "10", 10),
    },
  })
  async signup(
    @Body() body: SignupDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (this.config.get("ALLOW_SIGNUPS") === "false") {
      throw new ForbiddenException("Cadastros estão desativados neste ambiente");
    }

    const baseUrl = publicApiUrl(this.config);

    // 1. Criar usuário via Better Auth
    const signupReq = new globalThis.Request(`${baseUrl}/api/auth/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: baseUrl,
      },
      body: JSON.stringify({
        name: body.name,
        email: body.email,
        password: body.password,
      }),
    });

    const signupRes = await this.authService.handleRequest(signupReq);
    if (!signupRes.ok) {
      const err = (await signupRes.json().catch(() => ({}))) as Record<string, unknown>;
      this.logger.error(`Better Auth signup failed (${signupRes.status}): ${String(err.message ?? "")}`);
      throw new BadRequestException((err.message as string) || "Falha ao criar conta");
    }

    const setCookies = signupRes.headers.getSetCookie?.() ?? [];
    const cookieStr = setCookies.map((c) => c.split(";")[0]).join("; ");

    // 2. Criar organização
    const baseSlug = body.orgName
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "org";
    const suffix = Math.random().toString(36).substring(2, 8);
    const slug = `${baseSlug}-${suffix}`;

    const orgReq = new globalThis.Request(`${baseUrl}/api/auth/organization/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: baseUrl,
        Cookie: cookieStr,
      },
      body: JSON.stringify({ name: body.orgName, slug }),
    });

    const orgRes = await this.authService.handleRequest(orgReq);
    const allCookies = [...setCookies, ...(orgRes.headers.getSetCookie?.() ?? [])];

    if (!orgRes.ok) {
      const orgErr = await orgRes.json().catch(() => ({}));
      this.logger.error(`Organization creation failed: ${JSON.stringify(orgErr)}`);
      for (const cookie of allCookies) res.append("Set-Cookie", cookie);
      res.status(207);
      return {
        success: false,
        message: "Conta criada, mas houve falha ao criar a organização. Faça login para continuar.",
      };
    }

    // 3. Definir organização ativa
    const orgData = (await orgRes.json().catch(() => null)) as { id?: string } | null;
    const orgId = orgData?.id;
    const updatedCookieStr = allCookies.map((c) => c.split(";")[0]).join("; ");

    if (orgId) {
      const setActiveReq = new globalThis.Request(`${baseUrl}/api/auth/organization/set-active`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: baseUrl,
          Cookie: updatedCookieStr,
        },
        body: JSON.stringify({ organizationId: orgId }),
      });
      const setActiveRes = await this.authService.handleRequest(setActiveReq);
      for (const cookie of setActiveRes.headers.getSetCookie?.() ?? []) {
        allCookies.push(cookie);
      }
    }

    for (const cookie of allCookies) {
      res.append("Set-Cookie", cookie);
    }

    return { success: true };
  }
}
