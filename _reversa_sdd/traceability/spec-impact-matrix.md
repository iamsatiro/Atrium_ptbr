# Spec Impact Matrix — Satyr

> Gerado pelo **Reversa Architect** em 2026-12-20 (`doc_level: completo`).
> Indica quais componentes impactam diretamente outros quando alterados.

| Componente alterado ↓ / Impactado → | `core` | `projetos` | `crm` | `financeiro` | `database` | `shared` | `docker/umbrel` | `ci/cd` | Testes associados |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|---|
| **`shared`** | Alto | Alto | Alto | Alto | Baixo | — | Médio | Médio | `typecheck`, `build`, todos os testes |
| **`database`** | Alto | Alto | Alto | Alto | — | — | Alto | Alto | `enable-rls.spec.ts` (29), `api`, `e2e` |
| **`core` (Auth/CSRF/Storage)** | — | Alto | Alto | Alto | Médio | — | Alto | Médio | `auth.e2e.ts`, `docker-smoke.e2e.ts`, `format.test.ts` |
| **`crm`** | — | Alto (FK `clientId` + modal projeto) | — | Alto (FK `clientId` Cascade + modal contrato) | Baixo | — | — | — | `clients.service.spec.ts` (5), `crm.e2e.ts` |
| **`financeiro`** | — | Médio (FK `contractId` SetNull + modal projeto) | Baixo | — | Baixo | — | — | — | `projetos.e2e.ts` |
| **`projetos`** | — | — | — | — | Baixo | Médio | Médio (uploads/RAM) | — | `projects.service.spec.ts` (5), `projetos.e2e.ts` |
| **`docker/umbrel`** | Alto (`TRUSTED_ORIGINS`, `INTERNAL_API_URL`) | Médio (volume uploads, RAM) | — | — | Alto (Postgres externo) | — | — | Alto (`publish-satyr.yml`) | `docker-smoke.e2e.ts` |

## Regras de Propagação Críticas

1. **Nova tabela em `database` (`schema.prisma`):** obriga atualizar `packages/database/rls/enable-rls.sql`, senão `enable-rls.spec.ts` falha imediatamente (🟢 CONFIRMADO).
2. **Mudança em `packages/shared`:** exige rebuild antes de `api` e `web` (`dependsOn: ["^build"]` em `turbo.json`) (🟢 CONFIRMADO).
3. **Mudança em `core/storage` ou `core/guards`:** afeta diretamente upload/download/exclusão em `projetos` e todas as mutações autenticadas de `crm` e `financeiro` (🟢 CONFIRMADO).
4. **Mudança em `docker/unified.Dockerfile` ou `Caddyfile`:** afeta `publish-satyr.yml`, `satyr-store-satyr/docker-compose.yml` e o job `docker-smoke` em `test.yml` (🟢 CONFIRMADO).
