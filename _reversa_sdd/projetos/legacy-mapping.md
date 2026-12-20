# Mapeamento Legado — Módulo `projetos`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`granularity: module`).

## Backend (`apps/api/src/modules/projetos/`)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/api/src/modules/projetos/projetos.module.ts` | 1–18 | Registra controllers e services do módulo `projetos` | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/projects.controller.ts` | 1–72 | Endpoints CRUD `/api/projetos` (`GET`, `GET :id`, `POST`, `PATCH :id`, `DELETE :id`) protegidos por `AuthGuard` | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/projects.service.ts` | 1–261 | Listagem com progresso do checklist, criação transacional com template, validação de FK por organização, exclusão best-effort no storage | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/projects.service.spec.ts` | 1–139 | 5 testes unitários cobrindo seed de checklist, progresso, validação multi-tenant e 404 | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/checklists.controller.ts` | 1–90 | Rotas `/api/projetos/:projectId/checklists` (CRUD de grupos e itens) | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/checklists.service.ts` | 1–155 | Operações em `ChecklistGroup`/`ChecklistItem` com checagem `assertProjectInOrg` e auto-ordenação por `count` | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/project-files.controller.ts` | 1–91 | Rotas `/api/projetos/:projectId/files` (listagem, upload 50MB, download, validação, exclusão) | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/project-files.service.ts` | 1–170 | Bloqueio de extensões perigosas, upload para storage com chave UUID, download streaming, validação manual e delete best-effort | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/templates/default-checklists.ts` | 1–126 | Templates estáticos PSCIP/CBMSE: `COMPLETO` (4g/19i), `SIMPLIFICADO` (3g/9i), `COMPLEMENTAR` (3g/8i) | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/dto/create-project.dto.ts` | 1–91 | DTO de criação com validações numéricas (`@Min(0)`, `@IsInt`) e JSON (`servicosSelecionados`, `datasCBMSE`) | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/dto/update-project.dto.ts` | 1–90 | DTO parcial de atualização de projeto | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/dto/checklist.dto.ts` | 1–62 | DTOs para criar/atualizar grupos e itens de checklist | 🟢 CONFIRMADO |
| `apps/api/src/modules/projetos/dto/project-file.dto.ts` | 1–40 | `UploadProjectFileDto` (com transform booleano de `FormData`) e `UpdateFileValidationDto` | 🟢 CONFIRMADO |

## Frontend (`apps/web/src/modules/projetos/` + rotas)

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `apps/web/src/app/(dashboard)/dashboard/projetos/page.tsx` | 1–5 | Rota fina montando `ProjectsListView` | 🟢 CONFIRMADO |
| `apps/web/src/app/(dashboard)/dashboard/projetos/[id]/page.tsx` | 1–10 | Rota dinâmica montando `ProjectDetailView` | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/types.ts` | 1–109 | Interfaces TS (`Project`, `ProjectSummary`, `ChecklistGroup`, `ChecklistItem`, `ProjectFile`, inputs) | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/api.ts` | 1–170 | Clientes REST para projetos, checklists e arquivos (incluindo `projectFileDownloadUrl`) | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/components/projects-list-view.tsx` | 1–258 | Listagem com KPIs, filtros debounced (200ms), cards com progresso do checklist | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/components/project-form-modal.tsx` | 1–430 | Modal de criação integrando CRM (`listClients`) e Financeiro (`listContracts`) | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/components/project-detail-view.tsx` | 1–208 | Cabeçalho, badges de status/template, exclusão e 3 abas (`tecnico`, `checklist`, `arquivos`) | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/components/project-technical-tab.tsx` | 1–305 | Edição de identificação, parâmetros técnicos, serviços selecionados e 8 datas CBMSE | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/components/project-checklist-tab.tsx` | 1–278 | Barra de progresso, toggle otimista com rollback, CRUD de grupos e itens | 🟢 CONFIRMADO |
| `apps/web/src/modules/projetos/components/project-files-tab.tsx` | 1–387 | Upload multipart, filtro por categoria, download, exclusão e modal manual de validação de assinatura/JSON | 🟢 CONFIRMADO |
