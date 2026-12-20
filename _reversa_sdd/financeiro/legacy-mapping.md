# Mapeamento Legado — Módulo `financeiro`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`granularity: module`).

## Backend (`apps/api/src/modules/financeiro/`)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/api/src/modules/financeiro/financeiro.module.ts` | 1–10 | Registra `ContractsController` e exporta `ContractsService` | 🟢 CONFIRMADO |
| `apps/api/src/modules/financeiro/contracts.controller.ts` | 1–27 | Rotas `GET` e `POST /api/financeiro/contracts` protegidas por `AuthGuard` | 🟢 CONFIRMADO |
| `apps/api/src/modules/financeiro/contracts.service.ts` | 1–46 | Listagem filtrável por `clientId` e criação validando posse do cliente na organização | 🟢 CONFIRMADO |
| `apps/api/src/modules/financeiro/dto/create-contract.dto.ts` | 1–22 | Validação de `clientId`, `valor >= 0`, `dataContrato` (ISO date) e `status` em `CONTRACT_STATUSES` | 🟢 CONFIRMADO |

## Frontend (`apps/web/src/modules/financeiro/` + rota)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/web/src/app/(dashboard)/dashboard/financeiro/page.tsx` | 1–5 | Rota fina montando `FinanceiroView` | 🟢 CONFIRMADO |
| `apps/web/src/modules/financeiro/types.ts` | 1–23 | Interfaces `Contract` e `CreateContractInput` | 🟢 CONFIRMADO |
| `apps/web/src/modules/financeiro/api.ts` | 1–14 | Funções `listContracts` e `createContract` | 🟢 CONFIRMADO |
| `apps/web/src/modules/financeiro/components/financeiro-view.tsx` | 1–276 | Tabela de contratos (badge `Schema Base`) e modal de criação integrado ao CRM | 🟢 CONFIRMADO |
