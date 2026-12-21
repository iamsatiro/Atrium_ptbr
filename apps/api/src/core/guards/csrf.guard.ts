import { ForbiddenException, Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { randomBytes } from "crypto";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { secureCookies } from "../utils/secure-cookies";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const CSRF_COOKIE = "csrf-token";
const CSRF_HEADER = "x-csrf-token";
const TOKEN_LENGTH = 32;

const SESSION_COOKIE_NAMES = [
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
  "satyr_portal_session",
];

interface CsrfRequest {
  method: string;
  url?: string;
  originalUrl?: string;
  cookies?: Record<string, string>;
  headers?: Record<string, string | string[] | undefined>;
}

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request: CsrfRequest = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    const url: string = request.originalUrl || request.url || "";
    const queryStart = url.indexOf("?");
    const path = queryStart === -1 ? url : url.slice(0, queryStart);

    // Better Auth manages its own origin/CSRF protections on /api/auth/*
    if (path.startsWith("/api/auth/")) {
      return true;
    }

    if (!request.cookies?.[CSRF_COOKIE]) {
      const token = randomBytes(TOKEN_LENGTH).toString("hex");
      response.cookie(CSRF_COOKIE, token, {
        httpOnly: false,
        sameSite: "lax",
        secure: secureCookies(),
        path: "/",
      });
      if (!request.cookies) request.cookies = {};
      request.cookies[CSRF_COOKIE] = token;
    }

    if (SAFE_METHODS.has(request.method)) {
      return true;
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const hasSession = SESSION_COOKIE_NAMES.some(
      (name) => !!request.cookies?.[name],
    );
    if (!hasSession) {
      return true;
    }

    const cookieToken = request.cookies?.[CSRF_COOKIE];
    const headerToken = request.headers?.[CSRF_HEADER];

    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      throw new ForbiddenException("Invalid or missing CSRF token");
    }

    return true;
  }
}
