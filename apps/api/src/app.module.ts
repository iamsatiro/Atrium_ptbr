import { Module } from "@nestjs/common";
import type { MiddlewareConsumer, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { LoggerModule } from "nestjs-pino";
import type { IncomingMessage, ServerResponse } from "http";
import {
  AllExceptionsFilter,
  CoreModule,
  CsrfGuard,
  SessionMiddleware,
} from "./core";
import { CadastrosModule } from "./modules/cadastros";
import { CrmModule } from "./modules/crm";
import { FinanceiroModule } from "./modules/financeiro";
import { PortalModule } from "./modules/portal";
import { ProjetosModule } from "./modules/projetos";
import { UsuariosModule } from "./modules/usuarios";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== "production"
            ? { target: "pino-pretty", options: { colorize: true } }
            : undefined,
        level: process.env.LOG_LEVEL || "info",
        autoLogging: {
          ignore: (req: IncomingMessage) => req.url === "/api/health",
        },
        serializers: {
          req: (req: IncomingMessage) => ({
            method: req.method,
            url: req.url,
          }),
          res: (res: ServerResponse) => ({
            statusCode: res.statusCode,
          }),
        },
      },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: parseInt(process.env.THROTTLE_LIMIT || "100", 10),
      },
    ]),
    CoreModule,
    CadastrosModule,
    CrmModule,
    FinanceiroModule,
    ProjetosModule,
    UsuariosModule,
    PortalModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SessionMiddleware).forRoutes("*");
  }
}
