# ADR-001: Adaptação do Atrium para Arquitetura Modular (Satyr)

- **Status:** Aceito (retroativo)
- **Data aproximada:** 2026-12-20
- **Confiança:** 🟢 CONFIRMADO

## Contexto

O repositório partiu de um fork do **Atrium** (v1.16.0 conforme `CHANGELOG.md`), originalmente estruturado como portal genérico para agências e freelancers. O objetivo passou a ser gerenciar projetos técnicos de segurança contra incêndio (**PSCIP / CBMSE**) com separação clara entre núcleo transversal e módulos de negócio (`projetos`, `crm`, `financeiro`).

## Decisão

Reestruturar tanto `apps/api/src/` quanto `apps/web/src/` em **`core/`** e **`modules/{projetos,crm,financeiro}/`**, mantendo o monorepo **Turborepo + Bun** e preservando o escopo interno de workspace **`@atrium/*`** para não invalidar `bun.lock` nem os scripts do monorepo.

## Evidências

- Reflog `.git/logs/HEAD`: commit `bb7d1a3` (clone base) → commit `8c37016` (`"feat: adaptar arquitetura modular Satyr (PSCIP/CBMSE) e pacote umbrelOS"`). *(Nota: `git.exe` retorna erro `0xC0E90002` no shell do agente; histórico consultado via `.git/logs/HEAD` e `CHANGELOG.md`.)*
- `apps/api/src/app.module.ts` importa `CoreModule`, `CrmModule`, `FinanceiroModule` e `ProjetosModule`.
- `package.json`, `apps/*/package.json` e `packages/*/package.json` mantêm `@atrium/*`.
- `apps/web/src/core/layout/sidebar.tsx` reflete o status dos módulos (`Projetos [Ativo]`, `Clientes (CRM)`, `Financeiro [Base]`).

## Impacto

- Facilita evoluir `projetos` independentemente de `crm` e `financeiro`.
- Exige atenção à consistência entre `core/`, `modules/` e `@atrium/shared`, e convive temporariamente com o identificador interno `@atrium/*` (enquanto a marca visível é **Satyr**).
