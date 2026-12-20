# Arquitetura do Sistema — Satyr

> Gerado pelo **Reversa Architect** em 2026-12-20 (`doc_level: completo`).
> Base: `inventory.md`, `dependencies.md`, `soul.md`, `code-analysis.md`, `data-dictionary.md`, `domain.md`, `state-machines.md`, `permissions.md` e ADRs `001`–`005`.
> Escala de confiança: 🟢 CONFIRMADO | 🟡 INFERIDO | 🔴 LACUNA.

---

## 1. Visão Geral e Estilo Arquitetural

O **Satyr** é um **monolito modular full-stack** organizado em monorepo **Turborepo + Bun (`bun@1.3.9`)**, com separação simétrica **`core/` + `modules/{projetos,crm,financeiro}/`** tanto no backend (**NestJS 11**) quanto no frontend (**Next.js 15 / React 19**), compartilhando contratos via **`@atrium/shared`** e persistência PostgreSQL 16 via **`@atrium/database` (Prisma 6.19.3)** (🟢 CONFIRMADO).

Em produção, os dois processos rodam atrás do proxy reverso **Caddy (`:8080`)** em mesma origem HTTP, conectados a um container **PostgreSQL 16 dedicado** (empacotado como Community App Store do **umbrelOS** com imagens multi-arch no GHCR) (🟢 CONFIRMADO).

### Mapa de Documentos Arquiteturais
- **C4 Contexto (Nível 1):** [`c4-context.md`](c4-context.md)
- **C4 Containers (Nível 2):** [`c4-containers.md`](c4-containers.md)
- **C4 Componentes (Nível 3):** [`c4-components.md`](c4-components.md)
- **ERD Completo (13 entidades, 3 enums):** [`erd-complete.md`](erd-complete.md)
- **Spec Impact Matrix:** [`traceability/spec-impact-matrix.md`](traceability/spec-impact-matrix.md)

---

## 2. Módulos e Containers

| Camada / Módulo | Pacote / Caminho | Responsabilidade Principal | Confiança |
|---|---|---|---|
| Proxy Same-Origin | `docker/Caddyfile` (`:8080`) | Roteia `/api/*` → API `:3001` (`no-store`) e demais rotas → Web `:3000` | 🟢 CONFIRMADO |
| Web Frontend | `apps/web` (`:3000`, Next.js 15) | SSR (`DashboardLayout` via `INTERNAL_API_URL`), shell responsivo, módulos React | 🟢 CONFIRMADO |
| API Backend | `apps/api` (`:3001`, NestJS 11) | REST `/api/*`, `SessionMiddleware`, `CsrfGuard`, `ThrottlerGuard`, `AuthGuard` | 🟢 CONFIRMADO |
| `core` | `apps/api/src/core`, `apps/web/src/core` | Better Auth, multi-org, `SessionCache`, Prisma, Storage local/S3, UI base | 🟢 CONFIRMADO |
| `projetos` | `apps/{api,web}/src/modules/projetos` | Módulo 1 ativo: PSCIP/CBMSE, templates de checklist, arquivos e assinatura | 🟢 CONFIRMADO |
| `crm` | `apps/{api,web}/src/modules/crm` | CRUD mínimo de clientes PF/PJ | 🟢 CONFIRMADO |
| `financeiro` | `apps/{api,web}/src/modules/financeiro` | Schema base e criação/listagem de contratos | 🟢 CONFIRMADO |
| `database` | `packages/database` | Schema Prisma (13 modelos), RLS (26 statements), `ensure-extensions.ts`, `seed.ts` | 🟢 CONFIRMADO |
| `shared` | `packages/shared` | Constantes, enums, labels `pt-BR`, `MAX_FILE_SIZE_BYTES`, `DatasCBMSE` | 🟢 CONFIRMADO |

---

## 3. Integrações Externas e APIs

| Tipo | Interface / Destino | Protocolo / Formato | Status Atual | Confiança |
|---|---|---|---|---|
| API produzida | `/api/health*`, `/api/auth/*`, `/api/onboarding/*`, `/api/organization/*`, `/api/projetos*`, `/api/crm/clients*`, `/api/financeiro/contracts*` | HTTP REST / JSON (`multipart/form-data` para uploads) | Ativo | 🟢 CONFIRMADO |
| Storage externo (opcional) | S3 / MinIO / Cloudflare R2 (`S3Storage`) | HTTPS AWS SDK v3 (multipart + signed URL) | Opcional (`STORAGE_PROVIDER=s3`) | 🟢 CONFIRMADO |
| Registry & CI/CD | GHCR (`ghcr.io/iamsatiro/satyr:latest`) + GitHub Actions (`publish-satyr.yml`) | HTTPS / Docker Buildx multi-arch (`amd64`/`arm64`) | Ativo | 🟢 CONFIRMADO |
| Plataforma host | umbrelOS Community App Store (`umbrel-app-store.yml`, `satyr-store-satyr/`) | Docker Compose + manifests YAML | Ativo | 🟢 CONFIRMADO |
| E-mail / Webhooks / Filas / MCP | `packages/email`, `stripe`, `@modelcontextprotocol/*`, `web-push` | — | **Inativos** (heranças não ligadas) | 🟢 CONFIRMADO |

---

## 4. Dívidas Técnicas Catalogadas

| ID | Descrição | Localização | Severidade | Confiança |
|---|---|---|---|---|
| **DT-01** | `RolesGuard` e `@Roles(...)` existem mas não são aplicados em nenhum controller — `member` tem mesmas permissões que `owner` dentro da org | `apps/api/src/core/guards/roles.guard.ts`, controllers dos módulos | Alta | 🟢 CONFIRMADO |
| **DT-02** | Dependências/pacote `packages/email` (0 imports em `apps/`), `stripe`, `@modelcontextprotocol/*`, `resend`, `script:disable-2fa` e guias antigos em `docs/` herdados do Atrium | `package.json`, `apps/api/package.json`, `packages/email/`, `docs/` | Média | 🟢 CONFIRMADO |
| **DT-03** | Drift em `.github/workflows/test.yml` (`ATRIUM_TRACKERS`, comentários de planos no `db:seed`, `docker-smoke` sem PostgreSQL externo, `test:integration:ci` sem specs) | `.github/workflows/test.yml` | Alta | 🟢 CONFIRMADO |
| **DT-04** | `internalStatus` e `clientStatus` não validam `@IsIn(...)` nem transições permitidas no backend; `Contract` não possui `PATCH`/`DELETE` | `apps/api/src/modules/projetos/dto/*`, `apps/api/src/modules/financeiro/` | Média | 🟢 CONFIRMADO |
| **DT-05** | Ausência de trilha de auditoria de negócio (`AuditLog`) para mudanças de status, datas CBMSE, validações de assinatura e exclusões | Cross-cutting | Média | 🟢 CONFIRMADO |
| **DT-06** | `Contract.valor` tipado como `Float` (sujeito a imprecisão decimal em evoluções financeiras) | `packages/database/prisma/schema.prisma:186` | Baixa | 🟢 CONFIRMADO |
| **DT-07** | Bugs pontuais de formulário: `client-form-modal.tsx` envia `undefined` ao limpar opcionais na edição; `project-technical-tab.tsx` usa `toOptionalNumber` (aceita float) para campos `@IsInt()` (`lotacao`/`pavimentos`) | `apps/web/src/modules/crm/components/client-form-modal.tsx:61-66`, `apps/web/src/modules/projetos/components/project-technical-tab.tsx:96-100` | Média | 🟢 CONFIRMADO |
| **DT-08** | `ensure-extensions.ts` ainda cria `pg_trgm` com comentário legado de `gin_trgm_ops` (não declarado no `schema.prisma` atual); ausência de pasta `prisma/migrations/` | `packages/database/scripts/ensure-extensions.ts`, `packages/database/` | Baixa | 🟢 CONFIRMADO |
