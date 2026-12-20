# Mapeamento Legado — Módulo `core`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`granularity: module`).

## Backend (`apps/api/src/core/` + bootstrap)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/api/src/main.ts` | 1–129 | Carregamento `.env`, validação de envs (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `WEB_URL`), Helmet/CSP, CORS (`TRUSTED_ORIGINS`), `ValidationPipe` global, prefixo `/api` | 🟢 CONFIRMADO |
| `apps/api/src/app.module.ts` | 1–72 | Registra `ConfigModule`, `LoggerModule` (pino), `ThrottlerModule`, `CoreModule`, `CrmModule`, `FinanceiroModule`, `ProjetosModule`, guards/filtros globais e `SessionMiddleware` | 🟢 CONFIRMADO |
| `apps/api/src/core/core.module.ts` | 1–12 | Agrega e exporta `PrismaModule`, `StorageModule`, `AuthModule` e registra `HealthController` | 🟢 CONFIRMADO |
| `apps/api/src/core/health.controller.ts` | 1–44 | `GET /api/health` (`SELECT 1`, 503 se degradado) e `GET /api/health/config` (`signupEnabled`) | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/auth.module.ts` | 1–15 | Módulo `@Global()` com controllers e providers de autenticação | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/auth.service.ts` | 1–99 | Configura Better Auth (adapter Prisma PostgreSQL, plugin `organization`, hook de `activeOrganizationId`, sessão 30d) | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/auth.controller.ts` | 1–88 | Proxy `/api/auth/*path` de Express para Web Standard `Request`/`Response` do Better Auth | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/onboarding.controller.ts` | 1–132 | `POST /api/onboarding/signup`: cria usuário, gera slug, cria organização e define organização ativa | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/onboarding.dto.ts` | 1–21 | DTO `SignupDto` (`name`, `email`, `password` 8–128, `orgName`) | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/organization.controller.ts` | 1–23 | `GET /api/organization/current` protegido por `AuthGuard` | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/session-cache.ts` | 1–53 | Cache em memória `Map` (TTL 30s, `SOFT_CAP = 1000`, evicção por expiração) | 🟢 CONFIRMADO |
| `apps/api/src/core/auth/session.middleware.ts` | 1–148 | Resolve sessão Better Auth, organização ativa (com fallback para 1ª org) e hidrata `req` | 🟢 CONFIRMADO |
| `apps/api/src/core/prisma/prisma.service.ts` | 1–17 | Subclasse de `PrismaClient` com hooks `onModuleInit`/`onModuleDestroy` | 🟢 CONFIRMADO |
| `apps/api/src/core/storage/storage.interface.ts` | 1–10 | Contrato `StorageProvider` e token DI `STORAGE_PROVIDER` | 🟢 CONFIRMADO |
| `apps/api/src/core/storage/storage.module.ts` | 1–24 | Módulo `@Global()` que instancia `LocalStorage` ou `S3Storage` conforme `STORAGE_PROVIDER` | 🟢 CONFIRMADO |
| `apps/api/src/core/storage/local.storage.ts` | 1–65 | Armazenamento local com proteção contra path traversal e escrita atômica (`.part` + `rename`) | 🟢 CONFIRMADO |
| `apps/api/src/core/storage/s3.storage.ts` | 1–68 | Armazenamento compatível com S3/MinIO/R2 via AWS SDK v3 | 🟢 CONFIRMADO |
| `apps/api/src/core/storage/temp-file.interceptor.ts` | 1–84 | Interceptor Multer com gravação em disco temporário (`0o600`) e limpeza via RxJS `finalize` | 🟢 CONFIRMADO |
| `apps/api/src/core/guards/auth.guard.ts` | 1–29 | Exige `request.user` e `request.organization` (exceto `@Public()`) | 🟢 CONFIRMADO |
| `apps/api/src/core/guards/csrf.guard.ts` | 1–83 | Proteção Double-Submit Cookie (`csrf-token` / `x-csrf-token`) em mutações autenticadas | 🟢 CONFIRMADO |
| `apps/api/src/core/guards/roles.guard.ts` | 1–33 | Checa `@Roles(...)` contra `request.member.role` | 🟢 CONFIRMADO |
| `apps/api/src/core/filters/http-exception.filter.ts` | 1–67 | Filtro global padronizando `{ statusCode, code?, message, error }` | 🟢 CONFIRMADO |
| `apps/api/src/core/decorators/*.ts` | — | `@Public`, `@Roles`, `@CurrentUser`, `@CurrentOrg`, `@CurrentMember` | 🟢 CONFIRMADO |
| `apps/api/src/core/types/authenticated-request.ts` | — | Tipos de sessão, usuário, organização e membro injetados em `Request` | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/blocked-extensions.ts` | 1–5 | `Set` com 21 extensões executáveis/HTML/SVG bloqueadas | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/paginate.ts` | 1–20 | Helpers `paginationArgs` e `paginatedResponse` | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/pagination.dto.ts` | 1–17 | `PaginationQueryDto` (`page >= 1`, `limit 1..100`, padrão 20) | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/prisma-errors.ts` | 1–3 | `isPrismaUniqueViolation` (`code === "P2002"`) | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/public-api-url.ts` | 1–7 | Resolve `API_URL` → `BETTER_AUTH_URL` → `http://localhost:3001` | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/public-url.ts` | 1–22 | Valida esquema `http://` ou `https://` em `WEB_URL`, `API_URL`, `BETTER_AUTH_URL` | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/sanitize.ts` | 1–16 | `sanitizeFilename` e `contentDisposition` (RFC 5987) | 🟢 CONFIRMADO |
| `apps/api/src/core/utils/secure-cookies.ts` | 1–23 | Resolve flag `Secure` dos cookies e aviso de HTTP puro em produção | 🟢 CONFIRMADO |

## Frontend (`apps/web/src/core/` + rotas base)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/web/src/middleware.ts` | 1–11 | Injeta header `x-pathname` nas requisições | 🟢 CONFIRMADO |
| `apps/web/src/app/(dashboard)/layout.tsx` | 1–32 | Guarda SSR do dashboard (`redirect('/login')`) e monta `SessionProvider` + `AppShell` | 🟢 CONFIRMADO |
| `apps/web/src/core/auth/auth-fetch.ts` | 1–41 | Cliente HTTP `postAuth` para `/api/auth/*` | 🟢 CONFIRMADO |
| `apps/web/src/core/auth/server-auth.ts` | 1–54 | `getServerSession` e `getServerActiveOrg` (`server-only`) | 🟢 CONFIRMADO |
| `apps/web/src/core/auth/session-context.tsx` | 1–47 | Contexto React `SessionProvider` / `useSession` | 🟢 CONFIRMADO |
| `apps/web/src/core/layout/app-shell.tsx` | 1–110 | Shell responsivo com sidebar desktop, drawer mobile, header e tema | 🟢 CONFIRMADO |
| `apps/web/src/core/layout/sidebar.tsx` | 1–80 | Navegação lateral (`Visão Geral`, `Projetos [Ativo]`, `Clientes (CRM)`, `Financeiro [Base]`) | 🟢 CONFIRMADO |
| `apps/web/src/core/layout/providers.tsx` | 1–15 | Encadeia `ThemeProvider`, `ConfirmProvider` e `ToastProvider` | 🟢 CONFIRMADO |
| `apps/web/src/core/utils/api.ts` | 1–120 | `apiFetch`, `apiUpload`, retry CSRF automático em 403 e `setActiveOrgAndRedirect` | 🟢 CONFIRMADO |
| `apps/web/src/core/utils/internal-api-url.ts` | 1–18 | `resolveInternalApiUrl` (obrigatório em produção) e `forwardHeaders` | 🟢 CONFIRMADO |
| `apps/web/src/core/utils/server-api.ts` | 1–15 | `serverFetch` (`cache: "no-store"`) encaminhando cookies e `x-forwarded-for` | 🟢 CONFIRMADO |
| `apps/web/src/core/utils/format.ts` | 1–49 | Formatadores `pt-BR`: data, moeda BRL, número, CNPJ/CPF e CEP | 🟢 CONFIRMADO |
