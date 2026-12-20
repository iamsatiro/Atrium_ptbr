# Matriz de Permissões e Papéis (RBAC / ACL) — Satyr

> Gerado pelo **Reversa Detective** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO | 🟡 INFERIDO | 🔴 LACUNA.

---

## 1. Papéis Definidos

| Papel | Origem | Descrição |
|---|---|---|
| `Anônimo` | Sem sessão válida | Acessa apenas rotas marcadas com `@Public()` (`/api/health*`, `/api/auth/*`, `/api/onboarding/signup`) e páginas `/login`, `/signup`. |
| `owner` (Proprietário) | `ROLES.OWNER` (`packages/shared/src/index.ts`), `app-shell.tsx` | Papel atribuído ao criador da organização via Better Auth. Priorizado na seleção de organização ativa. |
| `admin` (Administrador) | `ROLES.ADMIN` | Segundo nível de prioridade na seleção de organização ativa. |
| `member` (Membro) | `ROLES.MEMBER` | Membro vinculado à organização. |
| `anon` / `authenticated` (PostgreSQL) | `enable-rls.sql` | Roles de banco com **acesso totalmente revogado** (`REVOKE ALL`) em todas as 13 tabelas. |

---

## 2. Achado Crítico de RBAC

> 🟢 **CONFIRMADO:** `RolesGuard` (`apps/api/src/core/guards/roles.guard.ts`) e o decorator `@Roles(...)` existem em `core/`, mas **não são aplicados em nenhum controller** do projeto.
> Todos os 6 controllers protegidos (`OrganizationController`, `ClientsController`, `ContractsController`, `ProjectsController`, `ChecklistsController`, `ProjectFilesController`) utilizam exclusivamente `@UseGuards(AuthGuard)`.
> **Consequência prática:** qualquer usuário autenticado com vínculo à organização (`owner`, `admin` ou `member`) possui exatamente as mesmas permissões efetivas de leitura, criação, edição e exclusão na API. A fronteira de segurança real hoje é o **isolamento multi-tenant por `organizationId`**, não o papel do membro.

---

## 3. Matriz de Permissões Efetiva (Estado Atual)

Legenda: ✅ Permitido | 🔒 Permitido somente dentro da própria `organizationId` | ❌ Bloqueado (`401`/`403`)

| Recurso / Operação | Rota / Página | Anônimo | `member` | `admin` | `owner` | Confiança |
|---|---|:---:|:---:|:---:|:---:|---|
| Health check e config | `GET /api/health`, `/health/config` | ✅ | ✅ | ✅ | ✅ | 🟢 CONFIRMADO |
| Auth (login/logout/sessão/org) | `ALL /api/auth/*` | ✅ | ✅ | ✅ | ✅ | 🟢 CONFIRMADO |
| Cadastro inicial + org | `POST /api/onboarding/signup` | ✅* | ✅* | ✅* | ✅* | 🟢 CONFIRMADO (`*` bloqueado se `ALLOW_SIGNUPS=false`) |
| Organização atual | `GET /api/organization/current` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Listar / ver projetos | `GET /api/projetos`, `GET :id` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Criar / editar projeto | `POST`, `PATCH /api/projetos` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Excluir projeto | `DELETE /api/projetos/:id` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Gerenciar checklists (CRUD) | `/api/projetos/:projectId/checklists/*` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Listar / enviar / baixar arquivos | `GET`, `POST`, `GET download` em `.../files` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Validar assinatura manualmente | `PATCH .../files/:fileId` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Excluir arquivo | `DELETE .../files/:fileId` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| CRM — CRUD de clientes | `/api/crm/clients/*` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Financeiro — listar/criar contratos | `GET`, `POST /api/financeiro/contracts` | ❌ | 🔒 | 🔒 | 🔒 | 🟢 CONFIRMADO |
| Dashboard Web (`/dashboard/*`) | App Router (`DashboardLayout`) | ❌ (`/login`) | ✅ | ✅ | ✅ | 🟢 CONFIRMADO |

---

## 4. Lacunas de Permissão e Segurança (🔴)

1. **🔴 `member` pode executar ações destrutivas e financeiras:** Sem `@Roles("owner", "admin")` + `RolesGuard`, qualquer membro comum pode excluir projetos, clientes e arquivos, criar contratos e marcar assinaturas como válidas.
2. **🔴 Fallback visual `role: "owner"` no SSR (`apps/web/src/app/(dashboard)/layout.tsx:25`):** Se `getServerActiveOrg()` retornar `null` mas houver sessão, o `SessionProvider` exibe o usuário como `owner` até uma chamada protegida falhar com `401`.
3. **🔴 Gestão de membros e convites incompleta:** A tabela `Invitation` existe no schema (`schema.prisma:113-128`), mas não há rotas dedicadas de convite/gestão de equipe nem telas no dashboard (apenas o plugin `organization()` exposto via proxy Better Auth).
4. **🔴 Proteção CSRF desabilitada apenas quando não há sessão ou em `@Public()`:** Correto para login/signup, porém `api/auth/*` confia integralmente na checagem de origem (`TRUSTED_ORIGINS`) do Better Auth — em implantações HTTP/LAN, a lista `TRUSTED_ORIGINS` precisa refletir exatamente os IPs/hostnames usados (🟡 INFERIDO).
