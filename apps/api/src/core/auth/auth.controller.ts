import { All, Controller, Logger, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { Public } from "../decorators/public.decorator";
import { publicApiUrl } from "../utils/public-api-url";

const SKIPPED_REQUEST_HEADERS = new Set(["content-length", "transfer-encoding"]);

function encodeForm(body: Record<string, unknown> | undefined): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(body ?? {})) {
    if (typeof value === "string") {
      params.append(key, value);
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === "string") params.append(key, item);
      }
    }
  }
  return params.toString();
}

@Controller("auth")
@Public()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  private readonly publicOrigin: string;

  constructor(
    private authService: AuthService,
    private config: ConfigService,
  ) {
    this.publicOrigin = publicApiUrl(this.config);
  }

  @All("*path")
  async handleAuth(@Req() req: Request, @Res() res: Response) {
    const url = `${this.publicOrigin}${req.originalUrl}`;

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (SKIPPED_REQUEST_HEADERS.has(key.toLowerCase())) continue;
      if (value) headers.set(key, Array.isArray(value) ? value[0] : value);
    }

    this.logger.debug(`${req.method} ${req.originalUrl}`);

    let requestBody: string | undefined;
    if (req.method !== "GET" && req.method !== "HEAD") {
      const contentType = String(req.headers["content-type"] || "");
      requestBody = contentType.includes("application/x-www-form-urlencoded")
        ? encodeForm(req.body as Record<string, unknown>)
        : JSON.stringify(req.body ?? {});
    }

    const webRequest = new globalThis.Request(url, {
      method: req.method,
      headers,
      body: requestBody,
    });

    const response = await this.authService.handleRequest(webRequest);

    res.status(response.status);

    const setCookies =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader("set-cookie", setCookies);
    }

    response.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === "set-cookie" || lower.startsWith("access-control-")) return;
      res.setHeader(key, value);
    });

    const body = await response.text();
    if (body) {
      res.send(body);
    } else {
      res.end();
    }
  }
}
