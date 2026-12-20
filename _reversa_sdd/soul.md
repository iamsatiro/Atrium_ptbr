# Alma do Sistema — Satyr

> Síntese executiva do projeto, gerada por `reversa-extract-soul` em 2026-12-20 (`doc_level: completo`).
> Base: `.reversa/context/surface.json` + amostragem leve de domínio (`README.md`, `apps/api/src/main.ts`, `packages/shared/src/index.ts`, `packages/database/prisma/schema.prisma`, `packages/database/rls/enable-rls.sql`, `docker/Caddyfile`, `docker/unified.Dockerfile`, `docs/umbrel-satyr.md`, `satyr-store-satyr/umbrel-app.yml`) + reflog Git (`8c37016`).
> Escala de confiança: 🟢 CONFIRMADO | 🟡 INFERIDO | 🔴 LACUNA.

## 1. Propósito

O Satyr gerencia projetos técnicos de prevenção e combate a incêndio (**PSCIP / CBMSE**), cadastro de clientes (**CRM**) e contratos (**Financeiro**) em uma aplicação web auto-hospedada (🟢 CONFIRMADO via `satyr-store-satyr/umbrel-app.yml`, `packages/database/prisma/schema.prisma` e `packages/shared/src/index.ts`). Destina-se a profissionais ou escritórios de engenharia e consultoria de segurança contra incêndio que atuam em Sergipe (CBMSE) e preferem manter controle local dos próprios dados, inclusive via **umbrelOS** (🟡 INFERIDO pelos termos `PSCIP`, `CBMSE`, `AVCB`, `CLCB` e pelo pacote `satyr-store-satyr/`). O sistema centraliza parâmetros técnicos da edificação, checklists padronizados por template (`COMPLETO`, `SIMPLIFICADO`, `COMPLEMENTAR`), marcos de tramitação no CBMSE e arquivos categorizados com controle de assinatura em um único workspace multi-organização (🟢 CONFIRMADO no schema e `packages/shared/src/index.ts`), substituindo planilhas, e-mails e pastas dispersas (🟡 INFERIDO quanto à substituição de ferramentas anteriores).

## 2. Entidades centrais

1. **`Organization`** — Workspace/tenant que isola todos os dados e usuários do sistema. Relacionamentos: `1:N` `Member`, `1:N` `Client`, `1:N` `Contract`, `1:N` `Project` (além de `Invitation`). — 🟢 CONFIRMADO
2. **`User`** — Identidade autenticada via Better Auth que acessa uma ou mais organizações. Relacionamentos: `1:N` `Member` (além de `Session` e `Account`). — 🟢 CONFIRMADO
3. **`Member`** — Vínculo de associação e papel (`owner`, `admin`, `member`) entre `User` e `Organization`. Relacionamentos: `N:1` `Organization`, `N:1` `User`. — 🟢 CONFIRMADO
4. **`Client`** — Cliente PF/PJ cadastrado no módulo CRM com CNPJ e endereço completo. Relacionamentos: `N:1` `Organization`, `1:N` `Contract`, `1:N` `Project`. — 🟢 CONFIRMADO
5. **`Contract`** — Contrato comercial no módulo Financeiro com valor, data e status (`RASCUNHO`, `ATIVO`, `CONCLUIDO`, `CANCELADO`). Relacionamentos: `N:1` `Organization`, `N:1` `Client`, `1:N` opcional `Project`. — 🟢 CONFIRMADO
6. **`Project`** — Entidade núcleo do módulo PSCIP/CBMSE contendo template (`COMPLETO`, `SIMPLIFICADO`, `COMPLEMENTAR`), status interno/cliente, parâmetros técnicos da edificação, `servicosSelecionados` e `datasCBMSE`. Relacionamentos: `N:1` `Organization`, `N:1` `Client`, `N:1` opcional `Contract`, `1:N` `ChecklistGroup`, `1:N` `ProjectFile`. — 🟢 CONFIRMADO
7. **`ChecklistGroup`** — Etapa/bloco ordenado do checklist técnico pertencente a um projeto. Relacionamentos: `N:1` `Project` (além de `1:N` `ChecklistItem`). — 🟢 CONFIRMADO
8. **`ProjectFile`** — Arquivo categorizado (`DOCUMENTOS`, `PRANCHAS`, `OFICIOS`, `PROJETO_ANTERIOR`) com origem (`INTERNO`/`CLIENTE`) e metadados de validação de assinatura. Relacionamentos: `N:1` `Project`. — 🟢 CONFIRMADO

```mermaid
erDiagram
    Organization ||--o{ Member : "possui"
    User ||--o{ Member : "participa"
    Organization ||--o{ Client : "isola"
    Organization ||--o{ Contract : "isola"
    Organization ||--o{ Project : "isola"
    Client ||--o{ Contract : "firma"
    Client ||--o{ Project : "solicita"
    Contract |o--o{ Project : "vincula"
    Project ||--o{ ChecklistGroup : "organiza"
    Project ||--o{ ProjectFile : "armazena"
```

## 3. Decisões fundadoras

### D1. Adotar monorepo modular (`core/` + `modules/`) com Turborepo e Bun sobre base adaptada do Atrium
- **Evidência:** `package.json`, `turbo.json`, `apps/api/src/app.module.ts`, commit `8c37016` (reflog `.git/logs/HEAD`).
- **Implicação:** Obriga que todo domínio novo siga o recorte simétrico `core/` + `modules/<dominio>` em API e Web, preservando o escopo interno `@atrium/*` para não quebrar o `bun.lock`. Também exige manter `packages/shared` como ponto único de enums/labels compartilhados entre backend, frontend e banco.
- **Confiança:** 🟢 CONFIRMADO

### D2. Servir API REST NestJS 11 e Frontend Next.js 15 / React 19 atrás de proxy reverso Caddy same-origin
- **Evidência:** `apps/api/src/main.ts`, `docker/Caddyfile`, `docker/unified.Dockerfile`.
- **Implicação:** Em produção, todas as chamadas `/api/*` e páginas SSR/client compartilham a mesma origem HTTP (`:8080`), simplificando cookies de sessão, CORS e configuração de `TRUSTED_ORIGINS`. Qualquer mudança no prefixo global `api` ou nas portas internas (`3000`/`3001`) exige atualização conjunta do `Caddyfile` e dos entrypoints Docker.
- **Confiança:** 🟢 CONFIRMADO

### D3. Persistir em PostgreSQL 16 via Prisma ORM com isolamento multi-organização (`organizationId`) e RLS em todas as tabelas
- **Evidência:** `packages/database/prisma/schema.prisma`, `packages/database/rls/enable-rls.sql`, `packages/database/rls/enable-rls.spec.ts`.
- **Implicação:** Cada modelo de negócio (`Client`, `Contract`, `Project`) precisa carregar `organizationId`, e toda nova tabela adicionada ao `schema.prisma` deve ser incluída de forma idempotente em `enable-rls.sql` (verificado por `enable-rls.spec.ts`). Além disso, a evolução de schema hoje depende de `prisma db push`, sem pasta de migrations versionadas.
- **Confiança:** 🟢 CONFIRMADO

### D4. Manter autenticação enxuta baseada em Better Auth com sessões por cookie e papéis por organização
- **Evidência:** `apps/api/src/core/auth/`, `packages/database/prisma/schema.prisma`, `packages/shared/src/index.ts`, `apps/api/src/main.ts`.
- **Implicação:** A autorização gira em torno de sessão validada por `SessionMiddleware`, proteção CSRF (`CsrfGuard`) e papéis `owner`/`admin`/`member` no vínculo `Member`, sem módulos legados de 2FA, passkeys ou OAuth/MCP ativos. O ambiente de produção depende obrigatoriamente de `DATABASE_URL` e de uma configuração válida de autenticação e origens confiáveis para inicializar a API.
- **Confiança:** 🟢 CONFIRMADO

### D5. Empacotar como aplicação self-hosted multi-arch (GHCR) com PostgreSQL 16 externo e Community App Store do umbrelOS
- **Evidência:** `docker/unified.Dockerfile`, `satyr-store-satyr/umbrel-app.yml`, `satyr-store-satyr/docker-compose.yml`, `.github/workflows/publish-satyr.yml`, `docs/umbrel-satyr.md`.
- **Implicação:** O container da aplicação não embute banco de dados; ele sobe esperando um PostgreSQL 16 dedicado e monta volumes persistentes separados para dados e uploads. Cada alteração em `main` dispara build multi-arquitetura (`linux/amd64`, `linux/arm64`) para GHCR, exigindo compatibilidade da imagem com ambos os alvos e respeito ao manifesto da loja no umbrelOS.
- **Confiança:** 🟢 CONFIRMADO

## 4. Lacunas

1. **🔴 LACUNA — Acesso externo do cliente (portal vs. operação interna):** `Project.clientStatus` e `ProjectFile.enviadoPor` (`INTERNO`/`CLIENTE`) existem no schema, mas as rotas `(portal)` do Atrium foram removidas no commit `8c37016`.
   - *Pergunta sugerida:* O cliente voltará a ter um portal autenticado próprio no futuro ou o registro de status/upload ficará restrito à equipe interna?
2. **🔴 LACUNA — Padrão normativo de validação de assinatura digital em PDF:** `ProjectFile` já armazena `exigeAssinatura`, `assinaturaValida` e `relatorioValidacao` (e `pdf-lib`/`pdfjs-dist`/`react-pdf` estão instalados), porém os critérios técnicos (ICP-Brasil, gov.br, múltiplos signatários, cadeia de certificados, LTA/timestamp) não estão definidos no código.
   - *Pergunta sugerida:* Quais tipos de assinatura e regras de aprovação o CBMSE exige para marcar um arquivo como válido?
3. **🔴 LACUNA — Artefatos e dependências herdados do Atrium:** `README.md`, guias antigos em `docs/`, `packages/email/`, `.github/workflows/test.yml` e dependências como `stripe`, `@modelcontextprotocol/*` e `resend` permanecem no repositório sem módulos ativos correspondentes.
   - *Pergunta sugerida:* Você pretende removê-los em uma limpeza futura ou reaproveitar parte deles (por exemplo, envio de e-mail para notificações de projetos)?

## 5. Como ler esse documento

Esse `soul.md` é uma síntese, não substitui:
- `inventory.md` (Scout) para mapeamento de superfície
- `code-analysis.md` (Archaeologist) para detalhes módulo a módulo
- `domain.md` (Detective) para regras de negócio implícitas
- `architecture.md` (Architect) para diagramas C4 e ERD completo
