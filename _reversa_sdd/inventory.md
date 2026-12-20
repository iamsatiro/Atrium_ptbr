# Inventário do Projeto — Satyr

> Gerado pelo **Reversa Scout** em 2026-12-20 (`doc_level: completo`, granularidade: `module`).
> Escala de confiança: 🟢 CONFIRMADO (lido diretamente no código/manifesto) | 🟡 INFERIDO (deduzido por estrutura/padrão) | 🔴 LACUNA (pendente de validação ou herança inconsistente).

## 1. Visão Geral

- **Nome do produto:** Satyr (adaptado do monorepo base Atrium) — 🟢 CONFIRMADO (`satyr-store-satyr/umbrel-app.yml`, `apps/api/src/main.ts`, `apps/web/src/app/layout.tsx`)
- **Escopo de workspace interno:** `@atrium/*` (mantido para preservar compatibilidade com `bun.lock`) — 🟢 CONFIRMADO (`package.json`, `apps/*/package.json`, `packages/*/package.json`)
- **Arquitetura:** Monorepo **Turborepo + Bun (`bun@1.3.9`)** com separação modular `core/` e `modules/` tanto no backend (`apps/api`) quanto no frontend (`apps/web`) — 🟢 CONFIRMADO
- **Domínio:** Gestão técnica de projetos de prevenção e combate a incêndio (**PSCIP / CBMSE**), cadastro de clientes (**CRM**) e contratos (**Financeiro**) — 🟢 CONFIRMADO (`packages/database/prisma/schema.prisma`, `satyr-store-satyr/umbrel-app.yml`)
- **Total de arquivos analisados:** **238** (excluindo `node_modules`, `.git`, `.reversa`, `_reversa_sdd`, `_reversa_forward`, `.agents`, `.next`, `dist`, `build`, `coverage`, `__pycache__`, `.cache`, `.turbo`) — 🟢 CONFIRMADO
- **Alvo de implantação:** Self-hosted via Docker unificado (Caddy + API NestJS + Web Next.js) e pacote **umbrelOS Community App Store** com PostgreSQL 16 dedicado — 🟢 CONFIRMADO (`satyr-store-satyr/`, `docker/unified.Dockerfile`, `.github/workflows/publish-satyr.yml`)

## 2. Estrutura de Diretórios

| Diretório | Papel no projeto | Confiança |
|---|---|---|
| `apps/api/src/core/` | Infraestrutura NestJS transversal: `auth/`, `prisma/`, `storage/`, `guards/`, `decorators/`, `filters/`, `types/`, `utils/`, `health.controller.ts` | 🟢 CONFIRMADO |
| `apps/api/src/modules/crm/` | Módulo CRM (CRUD mínimo de clientes, DTOs e teste unitário) | 🟢 CONFIRMADO |
| `apps/api/src/modules/financeiro/` | Módulo Financeiro (schema e CRUD básico de contratos) | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/` | Módulo 1 ativo (PSCIP/CBMSE): projetos, checklists por template, arquivos categorizados, DTOs e teste unitário | 🟢 CONFIRMADO |
| `apps/api/test/integration/` | Infraestrutura de testes de integração (`guard.ts`; specs legados foram removidos) | 🟢 CONFIRMADO |
| `apps/web/src/app/` | Rotas finas App Router Next.js 15: `(auth)/{login,signup}` e `(dashboard)/dashboard/{,crm,financeiro,projetos,projetos/[id]}` | 🟢 CONFIRMADO |
| `apps/web/src/core/` | Layout (`app-shell`, `sidebar`, `providers`, `theme-toggle`), auth (`auth-fetch`, `server-auth`, `session-context`), UI base e utilitários | 🟢 CONFIRMADO |
| `apps/web/src/modules/crm/` | API client, tipos e componentes React do módulo CRM | 🟢 CONFIRMADO |
| `apps/web/src/modules/financeiro/` | API client, tipos e componentes React do módulo Financeiro | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/` | API client, tipos e componentes React do módulo Projetos (listagem, modal, abas técnicas/checklist/arquivos) | 🟢 CONFIRMADO |
| `packages/database/` | Schema Prisma (`schema.prisma`), RLS (`rls/`), scripts (`ensure-extensions.ts`, `apply-rls.ts`), client export e seed | 🟢 CONFIRMADO |
| `packages/shared/` | Tipos e constantes compartilhadas entre API, Web e Database | 🟢 CONFIRMADO |
| `packages/email/` | Pacote herdado do Atrium (`@react-email/components` e 20 templates `.tsx`) — aparentemente não importado pelos módulos ativos | 🟡 INFERIDO |
| `docker/` | Dockerfiles (`unified`, `api`, `web`), entrypoints shell, `Caddyfile` e `DOCKERHUB.md` | 🟢 CONFIRMADO |
| `satyr-store-satyr/` | Manifesto do app umbrelOS (`umbrel-app.yml`, `docker-compose.yml`, `icon.svg`) | 🟢 CONFIRMADO |
| `e2e/` | Suíte Playwright (`auth`, `crm`, `projetos`, `docker-smoke`) | 🟢 CONFIRMADO |
| `scripts/` | Utilitários de dev, setup, integração e verificação (`dev.ts`, `setup.ts`, `test-integration.ts`, `.sh`) | 🟢 CONFIRMADO |
| `docs/` | Documentação operacional (`umbrel-satyr.md` + guias herdados do Atrium como `stripe.md`, `mcp.md`, `demo.md`, `runbooks/2fa-lockout.md`) | 🟢 CONFIRMADO |
| `public/` | Assets estáticos legados do repositório (`dashboard.png`, `icon.png`, `landing.png`) | 🟢 CONFIRMADO |
| `templates/portainer/` | Template JSON herdado para Portainer | 🟢 CONFIRMADO |
| `unraid/` | Pasta vazia ou sem arquivos visíveis na varredura | 🟡 INFERIDO |
| `.github/workflows/` | Pipelines CI/CD (`publish-satyr.yml`, `test.yml`) | 🟢 CONFIRMADO |

## 3. Contagem de Arquivos por Linguagem / Extensão

| Linguagem / Tipo | Extensões | Quantidade |
|---|---|---:|
| TypeScript | `.ts` (109), `.tsx` (50) | 159 |
| Markdown | `.md` | 21 |
| JSON | `.json` | 17 |
| YAML | `.yml` | 9 |
| Sem extensão (`.gitignore`, `.dockerignore`, `.env`, `.gitmodules`, `LICENSE`, `Caddyfile`) | `(no-ext)` | 6 |
| Shell Script | `.sh` | 5 |
| Imagens PNG | `.png` | 5 |
| Dockerfile | `.Dockerfile` | 3 |
| JavaScript | `.mjs` (2), `.js` (1) | 3 |
| Imagens SVG | `.svg` | 2 |
| TypeScript Build Info | `.tsbuildinfo` | 2 |
| Prisma Schema | `.prisma` | 1 |
| SQL | `.sql` | 1 |
| CSS | `.css` | 1 |
| Lockfile (`bun.lock`) | `.lock` | 1 |
| TOML (`bunfig.toml`) | `.toml` | 1 |
| Example (`.env.example`) | `.example` | 1 |
| **Total** | | **238** |

> Todos os números acima: 🟢 CONFIRMADO por varredura direta do workspace.

## 4. Entry Points Identificados

| Caminho | Tipo | Descrição | Confiança |
|---|---|---|---|
| `apps/api/src/main.ts` | `server_entry` | Bootstrap da API NestJS | 🟢 CONFIRMADO |
| `apps/api/src/app.module.ts` | `app_module` | Módulo raiz NestJS registrando `CoreModule`, `CrmModule`, `FinanceiroModule`, `ProjetosModule`, `ThrottlerGuard`, `CsrfGuard`, `AllExceptionsFilter` e `SessionMiddleware` | 🟢 CONFIRMADO |
| `apps/web/src/app/layout.tsx` | `app_entry` | Layout raiz do Next.js 15 App Router | 🟢 CONFIRMADO |
| `apps/web/src/app/page.tsx` | `route_entry` | Página inicial / redirecionamento do frontend | 🟢 CONFIRMADO |
| `apps/web/src/middleware.ts` | `middleware_entry` | Middleware de borda do Next.js | 🟢 CONFIRMADO |
| `apps/web/src/instrumentation.ts` | `instrumentation_entry` | Hook de instrumentação do Next.js | 🟢 CONFIRMADO |
| `packages/database/src/index.ts` | `package_entry` | Exportação do Prisma Client e helpers de banco | 🟢 CONFIRMADO |
| `packages/shared/src/index.ts` | `package_entry` | Exportação de tipos e constantes compartilhadas | 🟢 CONFIRMADO |

## 5. Arquivos de Configuração Principais

- **Raiz:** `package.json`, `turbo.json`, `tsconfig.json`, `tsconfig.typecheck.json`, `eslint.config.mjs`, `bunfig.toml`, `bun.lock`, `.env.example`, `.env` (ignorado no Git), `.dockerignore`, `.gitignore`, `.gitmodules`, `umbrel-app-store.yml` — 🟢 CONFIRMADO
- **API:** `apps/api/package.json`, `apps/api/nest-cli.json` (`sourceRoot: "src"`), `apps/api/tsconfig.json`, `apps/api/tsconfig.typecheck.json` — 🟢 CONFIRMADO
- **Web:** `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/tailwind.config.ts`, `apps/web/postcss.config.mjs`, `apps/web/tsconfig.json`, `apps/web/bun-test-env.d.ts` — 🟢 CONFIRMADO
- **Packages:** `packages/database/{package.json,tsconfig.json}`, `packages/shared/{package.json,tsconfig.json}`, `packages/email/{package.json,tsconfig.json}` — 🟢 CONFIRMADO
- **UmbrelOS:** `satyr-store-satyr/umbrel-app.yml`, `satyr-store-satyr/docker-compose.yml`, `satyr-store-satyr/icon.svg` — 🟢 CONFIRMADO
- **E2E:** `e2e/playwright.config.ts`, `e2e/docker-smoke.config.ts`, `e2e/global-setup.ts` — 🟢 CONFIRMADO

## 6. Docker e CI/CD

### Docker
- `docker/unified.Dockerfile` — Imagem unificada (Caddy + API + Web; sem PostgreSQL embutido) — 🟢 CONFIRMADO
- `docker/unified-entrypoint.sh` — Entrypoint da imagem unificada — 🟢 CONFIRMADO
- `docker/api.Dockerfile` / `docker/api-entrypoint.sh` — Container isolado da API — 🟢 CONFIRMADO
- `docker/web.Dockerfile` — Container isolado do frontend Web — 🟢 CONFIRMADO
- `docker/Caddyfile` — Proxy reverso HTTP — 🟢 CONFIRMADO
- `docker-compose.yml`, `docker-compose.dev.yml`, `docker-compose.test.yml` — Orquestrações para produção, dev e testes — 🟢 CONFIRMADO
- `satyr-store-satyr/docker-compose.yml` — Stack umbrelOS (imagem `ghcr.io/iamsatiro/satyr:latest` + PostgreSQL 16) — 🟢 CONFIRMADO

### CI/CD (`.github/workflows/`)
- `.github/workflows/publish-satyr.yml` — Build multi-arch (`linux/amd64`, `linux/arm64`) e push para `ghcr.io/<owner>/satyr:{latest,<sha>}` no push em `main` ou `workflow_dispatch` — 🟢 CONFIRMADO
- `.github/workflows/test.yml` — Pipeline de PR (`main`, `dev`) com serviço `postgres:16-alpine`, `bun run build/typecheck/lint/test`, integração, `db:seed`, Playwright e `docker-smoke` — 🟢 CONFIRMADO
- 🔴 **LACUNA / Drift herdado em `test.yml`:** o workflow ainda referencia `ATRIUM_TRACKERS`, comentários sobre planos `free/pro/lifetime` no `db:seed`, `bun run test:integration:ci` (sem specs em `apps/api/test/integration/` além de `guard.ts`) e `docker run` no job `docker-smoke` sem banco PostgreSQL externo acoplado. Será detalhado na fase do Arqueólogo / Detetive.

## 7. Banco de Dados (Listagem Superficial)

- **Schema Prisma:** `packages/database/prisma/schema.prisma` (provider `postgresql`, `url = DATABASE_URL`, `directUrl = DIRECT_URL`) — 🟢 CONFIRMADO
- **Modelos (13):**
  - **Better Auth (`core`):** `User` (`user`), `Session` (`session`), `Account` (`account`), `Verification` (`verification`), `Organization` (`organization`), `Member` (`member`), `Invitation` (`invitation`) — 7 modelos
  - **CRM (`crm`):** `Client` (`client`) — 1 modelo
  - **Financeiro (`financeiro`):** `Contract` (`contract`) — 1 modelo
  - **Projetos (`projetos`):** `Project` (`project`), `ChecklistGroup` (`checklist_group`), `ChecklistItem` (`checklist_item`), `ProjectFile` (`project_file`) — 4 modelos
- **Enums (3):** `TemplateType` (`COMPLETO`, `SIMPLIFICADO`, `COMPLEMENTAR`), `FileCategory` (`DOCUMENTOS`, `PRANCHAS`, `OFICIOS`, `PROJETO_ANTERIOR`), `FileUploader` (`INTERNO`, `CLIENTE`) — 🟢 CONFIRMADO
- **Scripts e RLS:** `packages/database/rls/enable-rls.sql`, `packages/database/rls/rls-statements.ts`, `packages/database/scripts/ensure-extensions.ts`, `packages/database/scripts/apply-rls.ts`, `packages/database/src/seed.ts` — 🟢 CONFIRMADO
- **Diretório de migrations Prisma:** Não encontrado (`prisma db push` é utilizado nos scripts/entrypoints) — 🟢 CONFIRMADO

## 8. Testes Identificados

- **Frameworks:** **Bun Test** (unitários/RLS) e **Playwright** (E2E) — 🟢 CONFIRMADO (`package.json`, `apps/*/package.json`, `e2e/playwright.config.ts`)
- **Total de arquivos de teste:** **8** — 🟢 CONFIRMADO
  - `apps/api/src/modules/crm/clients.service.spec.ts`
  - `apps/api/src/modules/projetos/projects.service.spec.ts`
  - `apps/web/src/core/utils/format.test.ts`
  - `packages/database/rls/enable-rls.spec.ts`
  - `e2e/tests/auth.e2e.ts`
  - `e2e/tests/crm.e2e.ts`
  - `e2e/tests/projetos.e2e.ts`
  - `e2e/docker/docker-smoke.e2e.ts`
- **Auxiliares de teste:** `apps/api/test/integration/guard.ts`, `e2e/tests/helpers.ts`, `e2e/global-setup.ts` — 🟢 CONFIRMADO

## 9. Módulos Identificados

| Módulo | Camadas presentes | Papel resumido | Confiança |
|---|---|---|---|
| `core` | `apps/api/src/core/`, `apps/web/src/core/` | Autenticação Better Auth, multi-organização, Prisma, storage local/S3, layout/sidebar, UI base e utilitários | 🟢 CONFIRMADO |
| `projetos` | `apps/api/src/modules/projetos/`, `apps/web/src/modules/projetos/`, `apps/web/src/app/(dashboard)/dashboard/projetos/` | Módulo principal (PSCIP/CBMSE): projetos, parâmetros técnicos, checklists por template, tramitação e arquivos com controle de assinatura | 🟢 CONFIRMADO |
| `crm` | `apps/api/src/modules/crm/`, `apps/web/src/modules/crm/`, `apps/web/src/app/(dashboard)/dashboard/crm/` | Cadastro e CRUD mínimo de clientes (PF/PJ, CNPJ, endereço) | 🟢 CONFIRMADO |
| `financeiro` | `apps/api/src/modules/financeiro/`, `apps/web/src/modules/financeiro/`, `apps/web/src/app/(dashboard)/dashboard/financeiro/` | Schema e CRUD básico de contratos vinculados a clientes | 🟢 CONFIRMADO |
| `database` | `packages/database/` | Schema Prisma PostgreSQL, RLS, seed e scripts de banco | 🟢 CONFIRMADO |
| `shared` | `packages/shared/` | Constantes e tipos compartilhados (ex.: PSCIP/CBMSE) | 🟢 CONFIRMADO |

> **Nota sobre pacote legado:** `packages/email/` (`@atrium/email`) permanece no monorepo como herança do Atrium (20 templates de e-mail), sem indicação de uso pelos módulos ativos — 🟡 INFERIDO. Confirmar uso na etapa do Arqueólogo.

## 10. Pontos de Atenção para Próximas Fases

1. **Dependências e scripts herdados do Atrium:** `apps/api/package.json` lista `script:disable-2fa` e pacotes de billing/MCP/e-mail/push não ligados em `app.module.ts`; `docs/` ainda contém guias do Atrium original (`stripe.md`, `mcp.md`, `demo.md`, `runbooks/2fa-lockout.md`) — 🔴 LACUNA de documentação/limpeza.
2. **Validação de assinatura digital em PDF (`projetos`):** `ProjectFile` já possui campos `exigeAssinatura`, `assinaturaValida` e `relatorioValidacao`, e o workspace já inclui `pdf-lib`, `pdfjs-dist` e `react-pdf` — 🟢 CONFIRMADO (pronto para aprofundamento na escavação e evolução via `/reversa-forward`).
3. **Alinhamento de CI/CD:** `.github/workflows/test.yml` precisa ser revisado em relação à nova arquitetura modular e à remoção do Postgres embutido — 🟢 CONFIRMADO.
