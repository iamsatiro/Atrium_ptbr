import { existsSync, readFileSync } from "fs";
import { resolve } from "path";
import { publicUrlError } from "./core/utils/public-url";

function loadEnv(filePath: string) {
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq);
    if (process.env[key] !== undefined) continue;
    let val = trimmed.slice(eq + 1);
    const quote = val[0];
    if (quote === '"' || quote === "'") {
      const endIdx = val.indexOf(quote, 1);
      if (endIdx !== -1) val = val.slice(1, endIdx);
      else val = val.slice(1);
    } else {
      const hashIdx = val.indexOf(" #");
      if (hashIdx !== -1) val = val.slice(0, hashIdx).trim();
    }
    process.env[key] = val;
  }
}

loadEnv(resolve(process.cwd(), "../../.env"));
loadEnv(resolve(process.cwd(), ".env"));

const required = ["DATABASE_URL", "BETTER_AUTH_SECRET"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const urlError = publicUrlError();
if (urlError) {
  console.error(`FATAL: ${urlError}`);
  process.exit(1);
}

const DEFAULT_SECRET = "change-me-in-production";
const authSecret = process.env.BETTER_AUTH_SECRET!;
const isProduction = process.env.NODE_ENV === "production";

if (isProduction) {
  if (authSecret === DEFAULT_SECRET) {
    console.error("FATAL: BETTER_AUTH_SECRET is set to the default value.");
    process.exit(1);
  }
  if (authSecret.length < 32) {
    console.error("FATAL: BETTER_AUTH_SECRET must be at least 32 characters in production.");
    process.exit(1);
  }
} else if (authSecret === DEFAULT_SECRET) {
  console.warn("WARNING: BETTER_AUTH_SECRET is set to the default value.");
}

import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { Logger } from "nestjs-pino";
import cookieParser from "cookie-parser";
import compression from "compression";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    rawBody: true,
  });
  app.useLogger(app.get(Logger));

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set("trust proxy", true);

  app.use(cookieParser());
  app.use(compression());

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "blob:"],
          connectSrc: ["'self'", process.env.WEB_URL || "http://localhost:3000"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  const webOrigin = (process.env.WEB_URL || "http://localhost:3000").replace(/\/+$/, "");
  const extraOrigins = (process.env.TRUSTED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  const allowedOrigins = Array.from(new Set([webOrigin, ...extraOrigins]));

  app.enableCors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix("api");

  const port = process.env.PORT || 3001;
  await app.listen(port);
  app.get(Logger).log(`Satyr API running on http://localhost:${port}`);
}

bootstrap();
