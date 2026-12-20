# Mapeamento Legado — Módulo `crm`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`granularity: module`).

## Backend (`apps/api/src/modules/crm/`)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/api/src/modules/crm/crm.module.ts` | 1–10 | Registra `ClientsController` e exporta `ClientsService` | 🟢 CONFIRMADO |
| `apps/api/src/modules/crm/clients.controller.ts` | 1–63 | Rotas `/api/crm/clients` (`GET`, `GET :id`, `POST`, `PATCH :id`, `DELETE :id`) protegidas por `AuthGuard` | 🟢 CONFIRMADO |
| `apps/api/src/modules/crm/clients.service.ts` | 1–93 | CRUD multi-tenant com busca por nome/CNPJ, contagem de projetos/contratos e bloqueio de exclusão (`409`) se houver projetos | 🟢 CONFIRMADO |
| `apps/api/src/modules/crm/clients.service.spec.ts` | 1–94 | 5 testes unitários cobrindo escopo `organizationId`, busca, default `PJ`, `404` e `409` na exclusão | 🟢 CONFIRMADO |
| `apps/api/src/modules/crm/dto/create-client.dto.ts` | 1–44 | Validação de criação (`tipo` em `CLIENT_TYPES`, `nome` obrigatório, limites de tamanho) | 🟢 CONFIRMADO |
| `apps/api/src/modules/crm/dto/update-client.dto.ts` | 1–44 | Validação parcial de atualização permitindo `null` nos campos opcionais | 🟢 CONFIRMADO |

## Frontend (`apps/web/src/modules/crm/` + rota)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/web/src/app/(dashboard)/dashboard/crm/page.tsx` | 1–5 | Rota fina montando `ClientsView` | 🟢 CONFIRMADO |
| `apps/web/src/modules/crm/types.ts` | 1–30 | Interfaces `Client`, `CreateClientInput`, `UpdateClientInput` | 🟢 CONFIRMADO |
| `apps/web/src/modules/crm/api.ts` | 1–31 | Funções REST `listClients`, `getClient`, `createClient`, `updateClient`, `deleteClient` | 🟢 CONFIRMADO |
| `apps/web/src/modules/crm/components/clients-view.tsx` | 1–212 | Tabela com busca debounced (200ms), formatação CNPJ/CPF e ações editar/excluir | 🟢 CONFIRMADO |
| `apps/web/src/modules/crm/components/client-form-modal.tsx` | 1–243 | Modal de criação/edição de cliente (PF/PJ, CNPJ/CPF e endereço) | 🟢 CONFIRMADO |
