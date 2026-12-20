# Dicionário de Dados — Satyr

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO | 🟡 INFERIDO | 🔴 LACUNA.
> **Cobertura completa (6/6 módulos):** `core`, `projetos`, `crm`, `financeiro`, `database` e `shared`.

---

## 1. Enums de Domínio (`projetos` — `schema.prisma`)

| Enum | Tabela/Tipo SQL | Valores | Confiança |
|---|---|---|---|
| `TemplateType` | `template_type` | `COMPLETO`, `SIMPLIFICADO`, `COMPLEMENTAR` | 🟢 CONFIRMADO |
| `FileCategory` | `file_category` | `DOCUMENTOS`, `PRANCHAS`, `OFICIOS`, `PROJETO_ANTERIOR` | 🟢 CONFIRMADO |
| `FileUploader` | `file_uploader` | `INTERNO`, `CLIENTE` | 🟢 CONFIRMADO |

---

## 2. Módulo `core` (Better Auth & Sessão)

### `User` (`user`)
| Campo | Tipo | Obrigatório | Padrão / Restrição |
|---|---|---|---|
| `id` | `String` | Sim | `@id` |
| `name` | `String` | Sim | — |
| `email` | `String` | Sim | `@unique` |
| `emailVerified` | `Boolean` | Sim | `false` |
| `image` | `String?` | Não | `null` |
| `createdAt` | `DateTime` | Sim | `now()` |
| `updatedAt` | `DateTime` | Sim | `@updatedAt` |

### `Session` (`session`)
| Campo | Tipo | Obrigatório | Padrão / Restrição |
|---|---|---|---|
| `id` | `String` | Sim | `@id` |
| `expiresAt` | `DateTime` | Sim | 30 dias (config Better Auth) |
| `token` | `String` | Sim | `@unique` |
| `ipAddress` | `String?` | Não | — |
| `userAgent` | `String?` | Não | — |
| `userId` | `String` | Sim | FK → `User.id` (`Cascade`), indexado |
| `activeOrganizationId` | `String?` | Não | Preenchido via hook `before` |
| `createdAt` / `updatedAt` | `DateTime` | Sim | `now()` / `@updatedAt` |

### `Account` (`account`)
| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| `id`, `accountId`, `providerId`, `userId` | `String` | Sim | FK `userId` → `User.id` (`Cascade`) |
| `accessToken`, `refreshToken`, `idToken`, `scope`, `password` | `String?` | Não | Credenciais/tokens Better Auth |
| `accessTokenExpiresAt`, `refreshTokenExpiresAt` | `DateTime?` | Não | Expiração de tokens |
| `createdAt` / `updatedAt` | `DateTime` | Sim | `now()` / `@updatedAt` |

### `Verification` (`verification`)
| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| `id`, `identifier`, `value` | `String` | Sim | `identifier` indexado |
| `expiresAt` | `DateTime` | Sim | — |
| `createdAt` / `updatedAt` | `DateTime?` | Não | `now()` / `@updatedAt` |

### `Organization` (`organization`)
| Campo | Tipo | Obrigatório | Padrão / Restrição |
|---|---|---|---|
| `id` | `String` | Sim | `@id` |
| `name` | `String` | Sim | — |
| `slug` | `String?` | Não | `@unique` |
| `logo`, `metadata` | `String?` | Não | — |
| `createdAt` / `updatedAt` | `DateTime` | Sim | `now()` / `@updatedAt` |

### `Member` (`member`)
| Campo | Tipo | Obrigatório | Restrição |
|---|---|---|---|
| `id`, `organizationId`, `userId`, `role` | `String` | Sim | FKs `Cascade` para `Organization` e `User`; `role`: `owner`/`admin`/`member` |
| `createdAt` | `DateTime` | Sim | `now()` |

### `Invitation` (`invitation`)
| Campo | Tipo | Obrigatório | Restrição |
|---|---|---|---|
| `id`, `organizationId`, `email`, `status`, `inviterId` | `String` | Sim | FK `organizationId` (`Cascade`), índices `[organizationId, status]` e `[email]` |
| `role` | `String?` | Não | — |
| `expiresAt` | `DateTime` | Sim | — |
| `createdAt` | `DateTime` | Sim | `now()` |

### DTO `SignupDto` (`apps/api/src/core/auth/onboarding.dto.ts`)
| Campo | Tipo | Validação |
|---|---|---|
| `name` | `string` | `@IsString`, `@IsNotEmpty`, `@MaxLength(120)` |
| `email` | `string` | `@IsEmail` |
| `password` | `string` | `@IsString`, `@MinLength(8)`, `@MaxLength(128)` |
| `orgName` | `string` | `@IsString`, `@IsNotEmpty`, `@MaxLength(120)` |

---

## 3. Módulo `crm`

### Entidade `Client` (`client`)
| Campo | Tipo | Obrigatório | Padrão / Restrição |
|---|---|---|---|
| `id` | `String` | Sim | `@id @default(cuid())` |
| `organizationId` | `String` | Sim | FK → `Organization.id` (`Cascade`), indexado |
| `tipo` | `String` | Sim | `"PJ"` (DTO valida `CLIENT_TYPES`: `"PJ"` \| `"PF"`) |
| `nome` | `String` | Sim | DTO: `@MaxLength(200)` |
| `cnpj` | `String?` | Não | Indexado; DTO: `@MaxLength(32)` (armazena CPF ou CNPJ) |
| `cep` | `String?` | Não | DTO: `@MaxLength(16)` |
| `logradouro` | `String?` | Não | DTO: `@MaxLength(200)` |
| `numero` | `String?` | Não | DTO: `@MaxLength(40)` |
| `complemento` | `String?` | Não | DTO: `@MaxLength(120)` |
| `bairro` | `String?` | Não | DTO: `@MaxLength(120)` |
| `createdAt` | `DateTime` | Sim | `now()` |

> **DTOs:** `CreateClientDto` (`nome` obrigatório) e `UpdateClientDto` (todos opcionais; aceita `null` nos campos de texto exceto `tipo`/`nome`).

---

## 4. Módulo `projetos`

### Entidade `Project` (`project`)
| Campo | Tipo | Obrigatório | Padrão / Validação DTO |
|---|---|---|---|
| `id` | `String` | Sim | `@id @default(cuid())` |
| `organizationId` | `String` | Sim | FK → `Organization.id` (`Cascade`), indexado |
| `titulo` | `String` | Sim | DTO: `@IsNotEmpty`, `@MaxLength(200)` |
| `clientId` | `String` | Sim | FK → `Client.id` (`Restrict`), indexado |
| `contractId` | `String?` | Não | FK → `Contract.id` (`SetNull`), indexado |
| `templateType` | `TemplateType` | Sim | `COMPLETO` |
| `internalStatus` | `String` | Sim | `"EM_ELABORACAO"`; DTO: `@MaxLength(60)` |
| `clientStatus` | `String` | Sim | `"EM_ANDAMENTO"`; DTO: `@MaxLength(60)` |
| `processoAnterior` | `String?` | Não | DTO: `@MaxLength(120)` |
| `classificacao` | `String?` | Não | DTO: `@MaxLength(120)` (ex.: `C-2`) |
| `lotacao` | `Int?` | Não | DTO: `@IsInt`, `@Min(0)` |
| `pavimentos` | `Int?` | Não | DTO: `@IsInt`, `@Min(0)` |
| `altura` | `Float?` | Não | DTO: `@IsNumber`, `@Min(0)` (metros) |
| `area` | `Float?` | Não | DTO: `@IsNumber`, `@Min(0)` (m²) |
| `cargaIncendio` | `Float?` | Não | DTO: `@IsNumber`, `@Min(0)` (MJ/m²) |
| `servicosSelecionados` | `Json` | Sim | `"[]"` — array de strings (`SERVICOS_DISPONIVEIS`) |
| `datasCBMSE` | `Json` | Sim | `"{}"` — objeto `DatasCBMSE` (8 chaves de data ISO) |
| `createdAt` / `updatedAt` | `DateTime` | Sim | `now()` / `@updatedAt` |

#### Payload JSON `DatasCBMSE` (`packages/shared/src/index.ts:142-151`)
Chaves opcionais (`string | null`): `dataProtocolo`, `dataAnalise`, `dataExigencia`, `dataReanalise`, `dataAprovacao`, `dataVistoria`, `dataEmissaoAVCB`, `validadeAVCB`.

### Entidade `ChecklistGroup` (`checklist_group`)
| Campo | Tipo | Obrigatório | Padrão / Validação DTO |
|---|---|---|---|
| `id` | `String` | Sim | `@id @default(cuid())` |
| `projectId` | `String` | Sim | FK → `Project.id` (`Cascade`), índice `[projectId, ordem]` |
| `titulo` | `String` | Sim | DTO: `@IsNotEmpty`, `@MaxLength(200)` |
| `ordem` | `Int` | Sim | `0` (auto-incrementado via `count` se omitido) |

### Entidade `ChecklistItem` (`checklist_item`)
| Campo | Tipo | Obrigatório | Padrão / Validação DTO |
|---|---|---|---|
| `id` | `String` | Sim | `@id @default(cuid())` |
| `groupId` | `String` | Sim | FK → `ChecklistGroup.id` (`Cascade`), índice `[groupId, ordem]` |
| `titulo` | `String` | Sim | DTO: `@IsNotEmpty`, `@MaxLength(300)` |
| `concluido` | `Boolean` | Sim | `false` |
| `ordem` | `Int` | Sim | `0` (auto-incrementado via `count` se omitido) |

### Entidade `ProjectFile` (`project_file`)
| Campo | Tipo | Obrigatório | Padrão / Validação DTO |
|---|---|---|---|
| `id` | `String` | Sim | `@id @default(cuid())` |
| `projectId` | `String` | Sim | FK → `Project.id` (`Cascade`), índice `[projectId, categoria]` |
| `categoria` | `FileCategory` | Sim | `DOCUMENTOS` |
| `nomeOriginal` | `String` | Sim | Nome original do upload (`file.originalname`) |
| `caminhoArquivo` | `String` | Sim | Chave UUID no storage (`projetos/<org>/<proj>/<uuid>-<safeName>`) |
| `enviadoPor` | `FileUploader` | Sim | `INTERNO` |
| `exigeAssinatura` | `Boolean` | Sim | `false` |
| `assinaturaValida` | `Boolean?` | Não | `null` (pendente) / `true` (válida) / `false` (inválida) |
| `relatorioValidacao` | `Json?` | Não | 🔴 **LACUNA:** objeto JSON livre sem schema padronizado (ex.: signatário, validade) |
| `createdAt` | `DateTime` | Sim | `now()` |

### DTOs de Arquivo (`project-file.dto.ts`)
- **`UploadProjectFileDto`:** `categoria?: FileCategory`, `enviadoPor?: FileUploader`, `exigeAssinatura?: boolean` (com `@Transform(toOptionalBoolean)` para `FormData`).
- **`UpdateFileValidationDto`:** `exigeAssinatura?: boolean`, `assinaturaValida?: boolean | null`, `relatorioValidacao?: Record<string, unknown> | null`.

---

## 5. Módulo `financeiro`

### Entidade `Contract` (`contract`)
| Campo | Tipo | Obrigatório | Padrão / Restrição |
|---|---|---|---|
| `id` | `String` | Sim | `@id @default(cuid())` |
| `organizationId` | `String` | Sim | FK → `Organization.id` (`Cascade`), indexado |
| `clientId` | `String` | Sim | FK → `Client.id` (`Cascade`), indexado |
| `valor` | `Float` | Sim | DTO: `@IsNumber`, `@Min(0)` |
| `dataContrato` | `DateTime` | Sim | DTO: `@IsDateString` (convertido via `new Date(...)`) |
| `status` | `String` | Sim | `"ATIVO"`; DTO: `@IsIn(CONTRACT_STATUSES)` |
| `createdAt` | `DateTime` | Sim | `now()` |

### DTO `CreateContractDto` (`apps/api/src/modules/financeiro/dto/create-contract.dto.ts`)
- `clientId`: `string` (`@IsString`, `@IsNotEmpty`)
- `valor`: `number` (`@Type(() => Number)`, `@IsNumber`, `@Min(0)`)
- `dataContrato`: `string` (`@IsDateString`)
- `status?`: `string` (`@IsIn(["RASCUNHO", "ATIVO", "CONCLUIDO", "CANCELADO"])`)

### Interfaces Frontend (`apps/web/src/modules/financeiro/types.ts`)
- `Contract` (inclui `client?: { id, nome }` e `_count?: { projects }`)
- `CreateContractInput` (`clientId`, `valor`, `dataContrato`, `status?`)

---

## 6. Módulo `database` (RLS, Índices e Scripts)

### Tabelas com RLS Obrigatório (`enable-rls.sql` — 13 tabelas / 26 statements)
Todas recebem `ENABLE ROW LEVEL SECURITY` e `REVOKE ALL ... FROM anon, authenticated`:

| # | Tabela SQL | Modelo Prisma | Módulo |
|---:|---|---|---|
| 1 | `user` | `User` | `core` |
| 2 | `session` | `Session` | `core` |
| 3 | `account` | `Account` | `core` |
| 4 | `verification` | `Verification` | `core` |
| 5 | `organization` | `Organization` | `core` |
| 6 | `member` | `Member` | `core` |
| 7 | `invitation` | `Invitation` | `core` |
| 8 | `client` | `Client` | `crm` |
| 9 | `contract` | `Contract` | `financeiro` |
| 10 | `project` | `Project` | `projetos` |
| 11 | `checklist_group` | `ChecklistGroup` | `projetos` |
| 12 | `checklist_item` | `ChecklistItem` | `projetos` |
| 13 | `project_file` | `ProjectFile` | `projetos` |

### Scripts de Banco
| Script | Função | Observação |
|---|---|---|
| `packages/database/scripts/ensure-extensions.ts` | `CREATE EXTENSION IF NOT EXISTS pg_trgm` | Idempotente; comentário legado cita `gin_trgm_ops` (não presente no schema atual) |
| `packages/database/scripts/apply-rls.ts` | Aplica `rlsStatements(enable-rls.sql)` em `$transaction` | Compatível com PgBouncer |
| `packages/database/src/seed.ts` | Conecta, loga aviso para `/signup` e desconecta | Sem seed automático de dados demo |

---

## 7. Módulo `shared` (Catálogo Completo — `packages/shared/src/index.ts`)

| Constante / Tipo | Valores / Definição | Uso Principal |
|---|---|---|
| `ROLES` / `Role` | `owner`, `admin`, `member` | Papéis de `Member` |
| `DEFAULT_BRANDING` | `{ primaryColor: "#006b68" }` | Cor primária padrão |
| `MAX_FILE_SIZE_BYTES` | `52428800` (50 MB) | Limite de upload em `ProjectFilesController` |
| `CLIENT_TYPES` / `CLIENT_TYPE_LABELS` | `PJ` ("Pessoa Jurídica"), `PF` ("Pessoa Física") | Validação e UI de `crm` |
| `CONTRACT_STATUSES` / `CONTRACT_STATUS_LABELS` | `RASCUNHO`, `ATIVO`, `CONCLUIDO`, `CANCELADO` | Validação e UI de `financeiro` |
| `TEMPLATE_TYPES` / `TEMPLATE_TYPE_LABELS` | `COMPLETO`, `SIMPLIFICADO`, `COMPLEMENTAR` | Templates de `projetos` |
| `FILE_CATEGORIES` / `FILE_CATEGORY_LABELS` | `DOCUMENTOS`, `PRANCHAS`, `OFICIOS`, `PROJETO_ANTERIOR` | Categorias de `ProjectFile` |
| `FILE_UPLOADERS` / `FILE_UPLOADER_LABELS` | `INTERNO`, `CLIENTE` | Origem de upload |
| `PROJECT_INTERNAL_STATUSES` / labels | `EM_ELABORACAO`, `REVISAO_INTERNA`, `PROTOCOLADO_CBMSE`, `EM_EXIGENCIA`, `APROVADO`, `ARQUIVADO` | Status interno do projeto |
| `PROJECT_CLIENT_STATUSES` / labels | `AGUARDANDO_DOCUMENTOS`, `EM_ANDAMENTO`, `EM_ANALISE_CBMSE`, `PENDENTE_CLIENTE`, `APROVADO`, `CONCLUIDO` | Status visível para cliente |
| `SERVICOS_DISPONIVEIS` | 12 serviços: `PSCIP`, `CLCB`, `AVCB`, `Laudo Técnico`, `ART / RRT`, `Brigada de Incêndio`, `Sinalização e Iluminação`, `Hidrantes`, `Alarme e Detecção`, `SPDA`, `CMAR`, `Pressurização de Escada` | Checkboxes em `projetos` |
| `DatasCBMSE` | Interface com 8 datas opcionais (`dataProtocolo`, `dataAnalise`, `dataExigencia`, `dataReanalise`, `dataAprovacao`, `dataVistoria`, `dataEmissaoAVCB`, `validadeAVCB`) | JSON `Project.datasCBMSE` |
