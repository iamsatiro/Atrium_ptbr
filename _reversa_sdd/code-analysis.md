# Análise Técnica de Código — Satyr

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`, `granularity: module`).
> Escala de confiança: 🟢 CONFIRMADO | 🟡 INFERIDO | 🔴 LACUNA.

## Status de Cobertura

| Lote | Módulos | Status |
|---|---|---|
| Lote 1 | `core`, `projetos`, `crm` | ✅ Concluído |
| Lote 2 | `financeiro`, `database`, `shared` | ✅ Concluído |

---

## 1. Módulo `core`

- **Propósito:** Infraestrutura transversal de autenticação (Better Auth), multi-organização, acesso ao PostgreSQL (Prisma), storage de arquivos (local/S3), segurança (CSRF, Helmet, CORS, Throttler), tratamento de erros e shell/layout do frontend (🟢 CONFIRMADO).
- **Fluxogramas:** [`_reversa_sdd/flowcharts/core.md`](flowcharts/core.md)
- **Mapeamento:** [`_reversa_sdd/core/legacy-mapping.md`](core/legacy-mapping.md)

### Endpoints Principais
| Método / Rota | Auth / Guard | Função | Confiança |
|---|---|---|---|
| `GET /api/health` | `@Public`, `@SkipThrottle` | Verifica conexão via `SELECT 1` (`200 ok` ou `503 degraded`) | 🟢 CONFIRMADO |
| `GET /api/health/config` | `@Public`, `@SkipThrottle` | Retorna `{ signupEnabled }` conforme `ALLOW_SIGNUPS !== "false"` | 🟢 CONFIRMADO |
| `ALL /api/auth/*path` | `@Public` (CSRF delegado ao Better Auth) | Proxy Express ↔ Web Standard `Request`/`Response` para `AuthService.handleRequest` | 🟢 CONFIRMADO |
| `POST /api/onboarding/signup` | `@Public`, `@Throttle` (`SIGNUP_THROTTLE_LIMIT`, padrão 10/min) | Cria usuário, organização com slug único e define organização ativa | 🟢 CONFIRMADO |
| `GET /api/organization/current` | `AuthGuard` | Retorna dados da organização ativa e `role` do membro atual | 🟢 CONFIRMADO |

### Funções, Algoritmos e Regras Notáveis
- **Bootstrap (`apps/api/src/main.ts`):** Carrega `.env`, exige `DATABASE_URL` e `BETTER_AUTH_SECRET` (mín. 32 chars e diferente de `"change-me-in-production"` em produção), valida URLs (`publicUrlError`), habilita `trust proxy`, Helmet/CSP, CORS com `WEB_URL` + `TRUSTED_ORIGINS`, `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) e prefixo global `/api` (🟢 CONFIRMADO).
- **Resolução de sessão com cache (`SessionMiddleware` + `SessionCache`):** Lê cookies `better-auth.session_token`, `__Secure-better-auth.session_token` ou `__session`. Usa `Map` em memória com TTL **30s** e `SOFT_CAP = 1000` (evicção apenas de expirados ao ultrapassar o cap). Se `activeOrganizationId` não estiver na sessão, faz fallback para o primeiro `Member` por `createdAt asc`. Em rotas `/api/auth/*`, invalida o cache do token (🟢 CONFIRMADO).
- **Seleção de organização preferencial (`AuthService.getPreferredActiveOrgForUserId`):** Ao criar sessão (hook `databaseHooks.session.create.before`), prioriza vínculo `owner` → `admin` → primeiro membro por `createdAt asc` (🟢 CONFIRMADO).
- **Proteção CSRF Double-Submit (`CsrfGuard`):** Em requisições sem cookie `csrf-token`, emite cookie não-HttpOnly (`sameSite: "lax"`, `secure: secureCookies()`). Ignora `GET`/`HEAD`/`OPTIONS`, rotas `/api/auth/*`, `@Public()` e chamadas sem cookie de sessão. Em mutações autenticadas, exige igualdade estrita entre cookie `csrf-token` e header `x-csrf-token` (lança `403`). No cliente (`apps/web/src/core/utils/api.ts:59-67`), um `403` contendo `"csrf"` dispara **1 retry automático** aproveitando o cookie recém-emitido (🟢 CONFIRMADO).
- **Slug de organização (`OnboardingController.signup`):** Normaliza NFD removendo diacríticos, sanitiza para `[a-z0-9-]`, faz fallback para `"org"` e concatena sufixo aleatório de 6 caracteres base36 (🟢 CONFIRMADO). Em falha parcial na criação da org, retorna `207 Multi-Status` preservando os cookies da conta criada.
- **Armazenamento seguro (`LocalStorage` / `S3Storage` / `TempFileInterceptor`):**
  - `TempFileInterceptor`: grava upload em disco temporário (`mode: 0o600`, limite `50MB`) e remove o arquivo no `finalize()` do RxJS (🟢 CONFIRMADO).
  - `LocalStorage.upload`: bloqueia path traversal (`filePath.startsWith(resolve(uploadDir))`), grava em `.part` com UUID, valida `written === size` e executa `rename` atômico (🟢 CONFIRMADO).
  - `BLOCKED_EXTENSIONS`: bloqueia 21 extensões perigosas (`.exe`, `.sh`, `.bat`, `.cmd`, `.com`, `.msi`, `.ps1`, `.scr`, `.pif`, `.vbs`, `.vbe`, `.js`, `.jse`, `.wsf`, `.wsh`, `.html`, `.htm`, `.svg`, `.hta`, `.mht`, `.mhtml`) (🟢 CONFIRMADO).
  - `contentDisposition`: gera header RFC 5987 compatível com ASCII e UTF-8 (`filename*`) (🟢 CONFIRMADO).
- **Tratamento global de erros (`AllExceptionsFilter`):** Padroniza `{ statusCode, code?, message, error }`, tratando `HttpException` e erros HTTP 4xx com `expose === true` (🟢 CONFIRMADO).
- **Fallback de papel no SSR (`apps/web/src/app/(dashboard)/layout.tsx:25`):** Se `getServerActiveOrg()` retornar `null` mas houver sessão, `SessionProvider` recebe `role: "owner"` como fallback visual (🟡 INFERIDO: pode ocultar ausência de organização até a próxima chamada protegida por `AuthGuard`).

### Variáveis de Ambiente Lidas em `core`
`DATABASE_URL`, `BETTER_AUTH_SECRET`, `WEB_URL`, `API_URL`, `BETTER_AUTH_URL`, `INTERNAL_API_URL`, `NEXT_PUBLIC_API_URL`, `TRUSTED_ORIGINS`, `SECURE_COOKIES`, `ALLOW_SIGNUPS`, `THROTTLE_LIMIT`, `SIGNUP_THROTTLE_LIMIT`, `LOG_LEVEL`, `PORT`, `NODE_ENV`, `STORAGE_PROVIDER`, `UPLOAD_DIR`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` (🟢 CONFIRMADO).

---

## 2. Módulo `projetos` (Módulo 1 ativo — PSCIP / CBMSE)

- **Propósito:** Gestão técnica de projetos PSCIP/CBMSE com parâmetros da edificação, tramitação (`datasCBMSE`), checklists automáticos por template e gestão de arquivos categorizados com controle de assinatura (🟢 CONFIRMADO).
- **Fluxogramas:** [`_reversa_sdd/flowcharts/projetos.md`](flowcharts/projetos.md)
- **Mapeamento:** [`_reversa_sdd/projetos/legacy-mapping.md`](projetos/legacy-mapping.md)

### Endpoints REST (`AuthGuard` em todos os controllers)
| Controller / Rota | Métodos | Responsabilidade |
|---|---|---|
| `/api/projetos` | `GET`, `GET :id`, `POST`, `PATCH :id`, `DELETE :id` | CRUD de projetos, filtros (`search`, `templateType`, `internalStatus`, `clientId`), progresso do checklist |
| `/api/projetos/:projectId/checklists` | `GET`, `POST groups`, `PATCH groups/:groupId`, `DELETE groups/:groupId`, `POST groups/:groupId/items`, `PATCH items/:itemId`, `DELETE items/:itemId` | Gestão completa de grupos e itens de checklist |
| `/api/projetos/:projectId/files` | `GET`, `POST`, `GET :fileId/download`, `PATCH :fileId`, `DELETE :fileId` | Upload (50MB), listagem por categoria, download attachment, atualização de validação e exclusão |

### Algoritmos, Transformações e Regras de Negócio
- **Cálculo de progresso (`ProjectsService.findAll`):** Agrega `checklistTotal` e `checklistDone` em memória percorrendo `checklistGroups[].items[]` retornados na consulta (🟢 CONFIRMADO).
- **Geração transacional de checklist por template (`ProjectsService.create` + `getDefaultChecklistGroups`):** Em `prisma.$transaction`, cria `Project` e popula grupos/itens com `concluido: false`:
  - `COMPLETO`: **4 grupos / 19 itens** (Documentação Inicial, Levantamento Técnico, Elaboração de Pranchas e Memoriais, Protocolo e Acompanhamento CBMSE).
  - `SIMPLIFICADO`: **3 grupos / 9 itens** (Documentação Básica, Verificação de Medidas Básicas, Protocolo Simplificado CBMSE).
  - `COMPLEMENTAR`: **3 grupos / 8 itens** (Referência do Processo Anterior, Adequação e Revisão, Protocolo Complementar CBMSE).
  - `templateType` padrão: `COMPLETO`. Atualizar `templateType` via `PATCH` **não** regenera os grupos existentes (🟢 CONFIRMADO).
- **Isolamento multi-tenant:** Toda operação valida `organizationId` diretamente ou via `assertClientInOrg`, `assertContractInOrg` e `assertProjectInOrg` (lançam `404 NotFoundException`). Itens/grupos/arquivos são sempre consultados com escopo do `projectId` já validado (🟢 CONFIRMADO).
- **Upload e chave de storage (`ProjectFilesService.upload`):** Rejeita extensões em `BLOCKED_EXTENSIONS` (`400`), sanitiza nome (`sanitizeFilename`) e monta chave `projetos/<organizationId>/<projectId>/<uuid>-<safeName>`. Usa `createReadStream(file.path)` quando vindo do `TempFileInterceptor` (com fallback morto para `Readable.from(file.buffer)`) (🟢 CONFIRMADO).
- **Transformação booleana em `FormData` (`toOptionalBoolean` em `project-file.dto.ts`):** Converte `"true"`/`"1"` → `true`, `"false"`/`"0"` → `false`, vazio → `undefined` (🟢 CONFIRMADO).
- **Exclusão best-effort no storage:** Tanto `ProjectsService.remove` quanto `ProjectFilesService.remove` tentam `storage.delete(...)` dentro de `try/catch` (apenas logando warning em falha) antes de remover do banco (🟢 CONFIRMADO).
- **UI de Checklist (`ProjectChecklistTab`):** Atualização otimista no toggle de `concluido` com rollback automático ao estado anterior em caso de erro da API (🟢 CONFIRMADO).
- **UI de Validação de Assinatura (`ProjectFilesTab`):** Validação hoje é **manual** — usuário abre modal, seleciona `pendente`/`valida`/`invalida` e edita JSON livre em textarea (`PATCH /api/projetos/:projectId/files/:fileId`). Não há validação criptográfica automática de PDF no backend nem pré-visualização com `react-pdf`/`pdfjs-dist` (🟢 CONFIRMADO).

### Lacunas / Dívidas Observadas em `projetos`
1. 🔴 **LACUNA — Validação automática de assinatura digital em PDF ausente:** Campos e endpoint existem, e `pdf-lib`/`pdfjs-dist` estão instalados, mas o processo ainda é manual.
2. 🟡 **INFERIDO — Inconsistência numérica no frontend (`project-technical-tab.tsx:96-100`):** `lotacao` e `pavimentos` passam por `toOptionalNumber` (aceita float), mas o backend exige `@IsInt()`.
3. 🟡 **INFERIDO — Reordenação não exposta na UI:** `PATCH` de grupos e itens já aceita `ordem`, mas a interface ainda não oferece drag-and-drop ou botões de ordenação.
4. 🟡 **INFERIDO — `UpdateProjectDto` não valida esquema interno de `datasCBMSE` nem itens de `servicosSelecionados`** além de `@IsObject()` e `@IsArray()`.
5. 🟡 **INFERIDO — `ProjectFilesService.download` sempre responde `Content-Type: application/octet-stream`** com `Content-Disposition: attachment` (sem suporte atual a preview `inline`).

---

## 3. Módulo `crm`

- **Propósito:** Cadastro e CRUD mínimo de clientes PF/PJ por organização, fornecendo vínculo para projetos e contratos (🟢 CONFIRMADO).
- **Fluxograma:** [`_reversa_sdd/flowcharts/crm.md`](flowcharts/crm.md)
- **Mapeamento:** [`_reversa_sdd/crm/legacy-mapping.md`](crm/legacy-mapping.md)

### Endpoints REST (`AuthGuard`)
`GET /api/crm/clients?search=...`, `GET /api/crm/clients/:id`, `POST /api/crm/clients`, `PATCH /api/crm/clients/:id`, `DELETE /api/crm/clients/:id`.

### Regras e Observações
- **Escopo e busca:** Sempre filtrado por `organizationId`; `search` aplica `contains` `insensitive` em `nome` OU `cnpj`. Ordenação fixa por `createdAt desc`, incluindo `_count: { projects, contracts }` (🟢 CONFIRMADO).
- **Normalização na escrita:** Aplica `.trim()` em todos os campos textuais e converte strings vazias em `null` nos opcionais; `tipo` tem padrão `"PJ"` e é validado contra `CLIENT_TYPES` (`PJ`, `PF`) (🟢 CONFIRMADO).
- **Proteção na exclusão:** `ClientsService.remove` lança `409 ConflictException` quando `_count.projects > 0`. Se houver apenas contratos (0 projetos), `prisma.client.delete` é executado e a FK `onDelete: Cascade` do modelo `Contract` remove os contratos vinculados (🟢 CONFIRMADO).
- 🟡 **INFERIDO — Bug sutil ao limpar campos opcionais na edição (`client-form-modal.tsx:61-66`):** `cnpj: cnpj.trim() || undefined` omite a chave no JSON em vez de enviar `null`, impedindo apagar um valor já salvo via formulário.
- 🟡 **INFERIDO — Sem validação de dígito verificador de CPF/CNPJ nem consulta automática de CEP** (apenas formatação visual no frontend via `formatCNPJ`/`formatCEP`).

---

## 4. Módulo `financeiro` (Schema Base)

- **Propósito:** Schema e CRUD mínimo de contratos comerciais vinculados a clientes (`Client`), servindo de base opcional para `Project.contractId` (🟢 CONFIRMADO).
- **Fluxograma:** [`_reversa_sdd/flowcharts/financeiro.md`](flowcharts/financeiro.md)
- **Mapeamento:** [`_reversa_sdd/financeiro/legacy-mapping.md`](financeiro/legacy-mapping.md)

### Endpoints REST (`AuthGuard`)
- `GET /api/financeiro/contracts?clientId=...` — lista contratos da organização (filtro opcional por cliente), retornando `client: { id, nome }` e `_count.projects`, ordenados por `createdAt desc`.
- `POST /api/financeiro/contracts` — valida posse do `clientId` na organização (`404` se inexistente), converte `dataContrato` em `Date`, define `status` padrão `"ATIVO"` e cria o contrato.

### Observações e Lacunas
- 🟢 **CONFIRMADO:** Não existem endpoints `GET :id`, `PATCH :id` ou `DELETE :id` no backend; a tela `FinanceiroView` exibe o badge `Schema Base` e permite apenas listar e criar contratos.
- 🟢 **CONFIRMADO:** `Contract.clientId` usa `onDelete: Cascade` (excluir cliente sem projetos remove contratos em cascata), enquanto `Project.contractId` usa `onDelete: SetNull`.
- 🟡 **INFERIDO:** `valor` é armazenado como `Float` no PostgreSQL (padrão suficiente para schema base, mas sujeito a imprecisão decimal em evoluções financeiras — considerar `Decimal` quando o módulo financeiro evoluir).

---

## 5. Módulo `database`

- **Propósito:** Camada de persistência PostgreSQL 16 via Prisma ORM 6.19.3, políticas de Row Level Security (RLS), scripts de inicialização e seed (🟢 CONFIRMADO).
- **Fluxograma:** [`_reversa_sdd/flowcharts/database.md`](flowcharts/database.md)
- **Mapeamento:** [`_reversa_sdd/database/legacy-mapping.md`](database/legacy-mapping.md)

### Regras, Scripts e Garantias
- **Paridade de RLS (`enable-rls.sql` + `enable-rls.spec.ts`):** Os 29 testes Bun leem `schema.prisma` dinamicamente via regex (`@@map`), garantem que todas as **13 tabelas** possuem `ENABLE ROW LEVEL SECURITY` e `REVOKE ALL ... FROM anon, authenticated`, e verificam que `rlsStatements(sql)` retorna exatamente `tables.length * 2` (**26**) statements individuais sem comentários nem `BEGIN`/`COMMIT` (compatível com PgBouncer/pooled connections) (🟢 CONFIRMADO).
- **Aplicação transacional (`scripts/apply-rls.ts`):** Executa os 26 statements dentro de `prisma.$transaction` (🟢 CONFIRMADO).
- **Seed (`src/seed.ts`):** Atualmente é um no-op de conectividade (`prisma.$connect()` + log orientando criar a primeira conta em `/signup`). Conflita com comentários legados de `.github/workflows/test.yml` sobre planos `free/pro/lifetime` (🟢 CONFIRMADO).
- **Extensão `pg_trgm` (`scripts/ensure-extensions.ts`):** Executa `CREATE EXTENSION IF NOT EXISTS pg_trgm` de forma idempotente antes de `prisma db push`. 🟡 **INFERIDO (herança):** o comentário do script ainda cita índices `gin_trgm_ops` do Atrium original, mas o `schema.prisma` atual não declara nenhum índice `gin_trgm_ops`.
- **Evolução de schema:** Não há pasta `prisma/migrations/`; o projeto usa `prisma db push` em desenvolvimento e nos entrypoints Docker (🟢 CONFIRMADO).

---

## 6. Módulo `shared`

- **Propósito:** Pacote `@atrium/shared` (`packages/shared/src/index.ts`, 151 linhas) sem dependências externas, atuando como fonte única de constantes, enums de validação, labels em `pt-BR` e tipos compartilhados entre API, Web e Database (🟢 CONFIRMADO).
- **Fluxograma:** [`_reversa_sdd/flowcharts/shared.md`](flowcharts/shared.md)
- **Mapeamento:** [`_reversa_sdd/shared/legacy-mapping.md`](shared/legacy-mapping.md)

### Observações
- Centraliza `MAX_FILE_SIZE_BYTES` (50 MB), `ROLES`, `DEFAULT_BRANDING`, `CLIENT_TYPES`, `CONTRACT_STATUSES`, `TEMPLATE_TYPES`, `FILE_CATEGORIES`, `FILE_UPLOADERS`, `PROJECT_INTERNAL_STATUSES`, `PROJECT_CLIENT_STATUSES`, `SERVICOS_DISPONIVEIS` (12 itens) e a interface `DatasCBMSE` (8 chaves de data) (🟢 CONFIRMADO).
- 🟡 **INFERIDO:** `packages/database/package.json` declara dependência `@atrium/shared`, embora `packages/database/src/index.ts` e `seed.ts` não importem símbolos de `@atrium/shared` diretamente.

---

## 7. Nota Transversal (Consolidada — 6/6 Módulos)

- **Testes unitários/RLS cobertos:** `clients.service.spec.ts` (5), `projects.service.spec.ts` (5), `format.test.ts` (4), `enable-rls.spec.ts` (29) — **43 testes** (🟢 CONFIRMADO).
- **Pacote legado `packages/email`:** Confirmado por varredura em `apps/` que **zero arquivos** importam `@atrium/email` (`email refs: []`) (🟢 CONFIRMADO).
