# Domínio e Regras de Negócio — Satyr

> Gerado pelo **Reversa Detective** em 2026-12-20 (`doc_level: completo`).
> Base: análise de código (`code-analysis.md`, `data-dictionary.md`), varredura de RBAC/guards/logs, `CHANGELOG.md` e reflog `.git/logs/HEAD`.
> Escala de confiança: 🟢 CONFIRMADO | 🟡 INFERIDO | 🔴 LACUNA.

---

## 1. Glossário de Domínio (PSCIP / CBMSE & Satyr)

| Termo | Definição | Confiança |
|---|---|---|
| **PSCIP** | Processo/Projeto de Segurança Contra Incêndio e Pânico — objeto principal do módulo `projetos`. | 🟢 CONFIRMADO (`packages/shared/src/index.ts`, `default-checklists.ts`) / 🟡 INFERIDO (definição normativa) |
| **CBMSE** | Corpo de Bombeiros Militar de Sergipe — órgão analisador/aprovador dos projetos e vistorias. | 🟢 CONFIRMADO (referências `CBMSE` em status, datas e templates) / 🟡 INFERIDO (sigla estadual SE) |
| **AVCB / CLCB** | Auto de Vistoria / Certificado de Licença do Corpo de Bombeiros — documentos finais emitidos após aprovação/vistoria (`dataEmissaoAVCB`, `validadeAVCB`). | 🟢 CONFIRMADO (`DatasCBMSE`, `SERVICOS_DISPONIVEIS`) / 🟡 INFERIDO (significado normativo) |
| **ART / RRT** | Anotação / Registro de Responsabilidade Técnica emitida pelo responsável técnico do projeto. | 🟢 CONFIRMADO (`SERVICOS_DISPONIVEIS`, `default-checklists.ts`) / 🟡 INFERIDO |
| **CMAR / SPDA** | Controle de Materiais de Acabamento e Revestimento / Sistema de Proteção contra Descargas Atmosféricas (itens selecionáveis em `servicosSelecionados`). | 🟢 CONFIRMADO (`packages/shared/src/index.ts:135-136`) / 🟡 INFERIDO |
| **Carga de Incêndio** | Valor numérico em MJ/m² armazenado em `Project.cargaIncendio` (`Float?`). | 🟢 CONFIRMADO (`project-technical-tab.tsx:238`, `schema.prisma`) |
| **Lotação / Pavimentos / Altura / Área** | Parâmetros dimensionais da edificação (`lotacao`/`pavimentos` `Int?`, `altura`/`area` `Float?`, todos `>= 0`). | 🟢 CONFIRMADO (`schema.prisma`, DTOs) |
| **Classificação (Grupo/Divisão)** | Código de ocupação/risco da edificação (ex.: `"C-2"` / Comercial) em `Project.classificacao`. | 🟢 CONFIRMADO (`project-form-modal.tsx:305`) |
| **Processo Anterior** | Identificador textual de processo prévio no CBMSE (`Project.processoAnterior`, ex.: `"2024/00123-CBMSE"`). | 🟢 CONFIRMADO (`project-form-modal.tsx:292`) |
| **`TemplateType`** | Modalidade do projeto que define o checklist inicial: `COMPLETO`, `SIMPLIFICADO` ou `COMPLEMENTAR`. | 🟢 CONFIRMADO (`schema.prisma:132-138`) |
| **`ChecklistGroup` / `ChecklistItem`** | Agrupamentos e itens ordenados de verificação técnica vinculados a um projeto. | 🟢 CONFIRMADO (`schema.prisma:235-259`) |
| **`ProjectFile`** | Documento anexado ao projeto nas categorias `DOCUMENTOS`, `PRANCHAS`, `OFICIOS` ou `PROJETO_ANTERIOR`, com origem (`INTERNO`/`CLIENTE`) e controle de assinatura. | 🟢 CONFIRMADO (`schema.prisma:140-154,261-277`) |
| **`Organization` (Workspace)** | Tenant que isola usuários, clientes, contratos e projetos. | 🟢 CONFIRMADO (`schema.prisma:79-95`) |
| **`Client`** | Cliente `PJ` (Pessoa Jurídica) ou `PF` (Pessoa Física) do módulo CRM. | 🟢 CONFIRMADO (`schema.prisma:158-178`, `shared/index.ts:19-25`) |
| **`Contract`** | Contrato comercial do módulo Financeiro (valor, data, status) com vínculo opcional em projetos. | 🟢 CONFIRMADO (`schema.prisma:182-198`) |

---

## 2. Catálogo de Regras de Negócio Implícitas

| ID | Domínio | Regra | Localização | Confiança |
|---|---|---|---|---|
| **RN-01** | Segurança / Tenant | Todo acesso a dados de negócio é estritamente isolado por `organizationId` (extraído da sessão ativa); FKs inter-módulo (`clientId`, `contractId`, `projectId`) são validadas dentro da mesma organização antes da escrita (`404` se divergente). | `projects.service.ts:110-134`, `checklists.service.ts:14-22`, `project-files.service.ts:34-42`, `clients.service.ts:32`, `contracts.service.ts:24-30` | 🟢 CONFIRMADO |
| **RN-02** | `projetos` | Criar projeto gera automaticamente os grupos e itens de checklist padrão em transação atômica (`$transaction`) conforme `templateType`: `COMPLETO` (4g/19i), `SIMPLIFICADO` (3g/9i), `COMPLEMENTAR` (3g/8i). O padrão é `COMPLETO`. | `projects.service.ts:136-176`, `templates/default-checklists.ts:9-126` | 🟢 CONFIRMADO |
| **RN-03** | `projetos` | Alterar `templateType` em projeto existente (`PATCH /api/projetos/:id`) **não** apaga nem regenera os grupos de checklist existentes (protege progresso manual já marcado). | `projects.service.ts:203-229` | 🟢 CONFIRMADO |
| **RN-04** | `projetos` | `internalStatus` e `clientStatus` evoluem de forma independente (sem sincronização automática) e **não** sofrem validação `@IsIn` no backend — apenas `@IsString()` + `@MaxLength(60)`. | `create-project.dto.ts:34-42`, `update-project.dto.ts:33-41` | 🟢 CONFIRMADO |
| **RN-05** | `projetos` | A validação de assinatura digital em `ProjectFile` é manual: `assinaturaValida` inicia `null` (pendente quando `exigeAssinatura = true`) e é atualizada junto com `relatorioValidacao` JSON livre via `PATCH /api/projetos/:projectId/files/:fileId`. | `project-files.service.ts:85-94,112-146`, `project-files-tab.tsx:80-119` | 🟢 CONFIRMADO |
| **RN-06** | `projetos` / `core` | Uploads são limitados a **50 MB** (`MAX_FILE_SIZE_BYTES`), gravados em arquivo temporário `0o600` e recusados (`400`) se a extensão estiver na lista de **21 extensões bloqueadas** (executáveis, scripts, HTML, SVG). | `shared/index.ts:15`, `blocked-extensions.ts:1-5`, `project-files.service.ts:71-74` | 🟢 CONFIRMADO |
| **RN-07** | `projetos` | Excluir projeto ou arquivo executa `storage.delete(...)` em modo **best-effort** (logando warning em caso de erro) antes de apagar o registro no PostgreSQL, evitando registros órfãos travados por falhas no storage. | `projects.service.ts:245-259`, `project-files.service.ts:157-168` | 🟢 CONFIRMADO |
| **RN-08** | `crm` / `financeiro` | Excluir cliente com projetos vinculados é bloqueado com `409 ConflictException` (espelhando `onDelete: Restrict` no Prisma). Porém, se o cliente tiver **apenas contratos** (0 projetos), a exclusão prossegue e **remove os contratos em cascata** (`onDelete: Cascade`). | `clients.service.ts:83-92`, `schema.prisma:192,224` | 🟢 CONFIRMADO |
| **RN-09** | `financeiro` / `projetos` | `Project.contractId` é opcional e usa `onDelete: SetNull`: remover um contrato diretamente no banco não exclui o projeto, apenas desfaz o vínculo. | `schema.prisma:207,225` | 🟢 CONFIRMADO |
| **RN-10** | `financeiro` | Contratos nascem com `status = "ATIVO"` por padrão (`@IsIn(CONTRACT_STATUSES)`). Não existe endpoint de atualização de status nem de exclusão — contratos são imutáveis via API após criação. | `contracts.service.ts:38`, `contracts.controller.ts:12-26` | 🟢 CONFIRMADO |
| **RN-11** | `core` / Auth | `ALLOW_SIGNUPS=false` bloqueia `POST /api/onboarding/signup` (`403 Forbidden`). Em falha parcial na criação da organização após criar usuário, a API responde `207 Multi-Status` preservando cookies de sessão. | `onboarding.controller.ts:39-41,94-103` | 🟢 CONFIRMADO |
| **RN-12** | `core` / Auth | Ao criar sessão, o hook `before` escolhe `activeOrganizationId` priorizando papel `owner` → `admin` → primeiro vínculo por `createdAt asc`. No middleware, se ausente, faz fallback para o primeiro vínculo por `createdAt asc`. | `auth.service.ts:55-94`, `session.middleware.ts:114-131` | 🟢 CONFIRMADO |
| **RN-13** | `core` / Segurança | Mutações autenticadas fora de `/api/auth/*` exigem igualdade entre cookie `csrf-token` e header `x-csrf-token` (`403`). O cliente web faz 1 retry automático em `403` contendo `"csrf"`. | `csrf.guard.ts:38-80`, `apps/web/src/core/utils/api.ts:59-67` | 🟢 CONFIRMADO |
| **RN-14** | `database` | Toda nova tabela com `@@map` em `schema.prisma` precisa constar em `enable-rls.sql` com `ENABLE ROW LEVEL SECURITY` e `REVOKE ALL ... FROM anon, authenticated`, validado por `enable-rls.spec.ts`. | `packages/database/rls/enable-rls.spec.ts:10-29` | 🟢 CONFIRMADO |
| **RN-15** | Qualidade / Código | Varredura estática em `apps/` e `packages/` encontrou **zero** marcadores `TODO`/`FIXME`/`HACK`/`XXX` e **zero** imports de `@atrium/email`. | Varredura direta (2026-12-20) | 🟢 CONFIRMADO |

---

## 3. Análise de Logs e Observabilidade de Negócio

Todos os 13 pontos de logging identificados em `apps/` usam `pino` / NestJS `Logger` e são **exclusivamente técnicos/operacionais** (🟢 CONFIRMADO):

| Área | Eventos Logados | Nível |
|---|---|---|
| Auth & Onboarding | Debug de método/URL em `/api/auth/*`, aviso de cookie inseguro em HTTP puro, falha no Better Auth signup, falha ao criar org, falha ao resolver sessão | `debug`, `warn`, `error` |
| Exceções | Exceções não tratadas ou desconhecidas em `AllExceptionsFilter` | `error` |
| Storage | Falha de upload (`LocalStorage`, `S3Storage`) e erro ao remover/callback de arquivo temporário (`TempFileInterceptor`) | `warn`, `error` |
| Projetos / Arquivos | Falha best-effort ao excluir arquivo no storage (`ProjectFilesService.remove`, `ProjectsService.remove`) | `warn` |

> 🔴 **LACUNA — Ausência de trilha de auditoria de negócio (`AuditLog`):** O sistema não registra quem alterou `internalStatus`/`clientStatus`, datas CBMSE, itens de checklist, validações de assinatura digital nem quem excluiu projetos/clientes/arquivos.

---

## 4. Lacunas de Domínio para Validação Humana (🔴)

1. **Validação normativa de assinatura digital em PDF:** Quais certificados e regras o CBMSE exige (ICP-Brasil, gov.br, múltiplos signatários, integridade/LTV) para substituir a validação manual atual?
2. **Sincronização entre `internalStatus` e `clientStatus`:** Um status interno deve atualizar automaticamente o status do cliente ou ambos continuam independentes?
3. **Validação estrita de status e transições:** O backend deve passar a validar `@IsIn(PROJECT_INTERNAL_STATUSES)`/`@IsIn(PROJECT_CLIENT_STATUSES)` e restringir transições inválidas (ex.: de `ARQUIVADO` para `APROVADO`)?
4. **Exclusão em cascata de contratos:** Ao excluir um cliente sem projetos, mas com contratos ativos, a exclusão deveria continuar em cascata ou ser bloqueada (`409`)?
5. **Portal do cliente:** Os campos `clientStatus` e `enviadoPor = CLIENTE` indicam necessidade futura de um portal externo autenticado para o cliente ou permanecerão apenas para controle interno?
6. **Auditoria de negócio:** É desejável persistir log de auditoria para mudanças de status, datas CBMSE e validações de assinatura?
