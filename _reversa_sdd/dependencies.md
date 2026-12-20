# Dependências e Ferramental — Satyr

> Gerado pelo **Reversa Scout** em 2026-12-20.
> Fonte primária: `package.json`, `apps/api/package.json`, `apps/web/package.json`, `packages/database/package.json`, `packages/shared/package.json`, `packages/email/package.json` (🟢 CONFIRMADO).

## 1. Gerenciador de Pacotes e Ferramental Core

| Ferramenta | Versão declarada | Origem |
|---|---|---|
| Bun (`packageManager`) | `bun@1.3.9` | `package.json` |
| Turborepo (`turbo`) | `^2.11.10` | `package.json` |
| TypeScript (`typescript`) | `^5.9.3` | `package.json`, `apps/*/package.json` |
| ESLint (`eslint`) | `10.15.0` | `package.json` |
| Playwright (`@playwright/test`) | `^1.65.0` | `package.json` |
| Prisma (`prisma` / `@prisma/client`) | `^6.19.3` | `packages/database/package.json`, `package.json` |

---

## 2. Raiz (`atrium`)

### `dependencies`
| Pacote | Versão | Observação |
|---|---|---|
| `@sentry/nestjs` | `^10.78.0` | Herdado do Atrium (🟡 INFERIDO) |
| `@sentry/nextjs` | `^10.78.0` | Herdado do Atrium (🟡 INFERIDO) |

### `devDependencies`
| Pacote | Versão |
|---|---|
| `@atrium/database` | `workspace:*` |
| `@next/eslint-plugin-next` | `15.5.29` |
| `@playwright/test` | `^1.65.0` |
| `@prisma/client` | `^6.19.3` |
| `@types/node` | `^22.20.5` |
| `bun-types` | `^1.4.4` |
| `eslint` | `10.15.0` |
| `eslint-plugin-react-hooks` | `7.1.1` |
| `otplib` | `^13.4.0` |
| `turbo` | `^2.11.10` |
| `typescript` | `^5.9.3` |
| `typescript-eslint` | `8.74.0` |

> **Overrides de segurança/resolução (`package.json`):** `minimatch`, `serialize-javascript`, `kysely`, `fast-xml-parser`, `brace-expansion`, `defu`, `hono`, `fast-copy`, `nanoid`, `postcss`, `fast-uri`, `path-to-regexp`, `lodash`, `qs`, `proxy-addr`, `body-parser`, `source-map-js`, `baseline-browser-mapping`, `browserslist`, `postcss-selector-parser`, `multer`, `sharp`, `glob`, `deepmerge-ts`, `js-yaml`, `yaml`, `zod`, `@babel/core`, `@hono/node-server`.

---

## 3. Backend (`@atrium/api` — `apps/api/package.json`)

Versão do pacote: `1.3.0`.

### `dependencies`
| Pacote | Versão | Categoria / Status |
|---|---|---|
| `@atrium/database` | `workspace:*` | Workspace interno |
| `@atrium/email` | `workspace:*` | Workspace interno (herdado) |
| `@atrium/shared` | `workspace:*` | Workspace interno |
| `@nestjs/common` | `^11.2.7` | Framework HTTP / DI |
| `@nestjs/config` | `^4.0.4` | Configuração |
| `@nestjs/core` | `^11.2.7` | Framework HTTP / DI |
| `@nestjs/platform-express` | `^11.2.7` | Adapter HTTP Express |
| `@nestjs/schedule` | `^6.1.3` | Agendamento (herdado/verificar uso) |
| `@nestjs/throttler` | `^6.7.1` | Rate limiting (ativo em `AppModule`) |
| `better-auth` | `~1.7.18` | Autenticação & sessões (`core/auth`) |
| `class-transformer` | `^0.5.1` | Serialização / DTOs |
| `class-validator` | `^0.14.4` | Validação de DTOs |
| `zod` | `^4.6.7` | Validação de schema |
| `helmet` | `^8.3.0` | Headers de segurança |
| `compression` | `^1.8.2` | Compressão HTTP |
| `cookie-parser` | `^1.4.7` | Parse de cookies |
| `nestjs-pino` / `pino` / `pino-http` | `^4.6.1` / `^10.4.0` / `^11.0.0` | Logs estruturados (ativo em `AppModule`) |
| `reflect-metadata` / `rxjs` | `^0.2.2` / `^7.8.2` | Runtime NestJS |
| `sanitize-html` | `^2.18.1` | Sanitização HTML |
| `@aws-sdk/client-s3` | `^3.1156.0` | Storage S3 (`core/storage/s3.storage.ts`) |
| `@aws-sdk/lib-storage` | `^3.1156.0` | Upload multipart S3 |
| `@aws-sdk/s3-request-presigner` | `^3.1156.0` | URLs pré-assinadas S3 |
| `pdf-lib` | `^1.17.1` | Manipulação de PDF (**relevante para `projetos`**) |
| `pdfkit` | `^0.17.2` | Geração de PDF (herdado) |
| `react` / `@react-email/render` | `^19.3.1` / `^2.1.1` | Renderização de templates de e-mail (herdado) |
| `resend` | `^4.8.0` | Provedor de e-mail (herdado) |
| `nodemailer` | `^10.2.1` | SMTP (herdado) |
| `stripe` | `^20.4.1` | Pagamentos (herdado — sem módulo ativo) |
| `web-push` | `^3.6.7` | Notificações push (herdado — sem módulo ativo) |
| `@better-auth/mcp` | `1.7.18` | MCP Auth (herdado) |
| `@better-auth/oauth-provider` | `1.7.18` | OAuth Provider (herdado) |
| `@better-auth/passkey` | `1.7.18` | Passkeys/WebAuthn (herdado) |
| `@modelcontextprotocol/node` | `2.1.2` | MCP Server (herdado — sem módulo ativo) |
| `@modelcontextprotocol/server` | `2.4.0` | MCP Server (herdado — sem módulo ativo) |
| `@types/compression` | `^1.8.1` | Tipos (listado em `dependencies`) |

### `devDependencies`
`@modelcontextprotocol/client` (`2.4.0`), `@nestjs/cli` (`^11.0.24`), `@nestjs/schematics` (`^11.1.0`), `@nestjs/testing` (`^11.2.7`), `@types/cookie-parser` (`^1.4.10`), `@types/express` (`^5.0.6`), `@types/multer` (`^2.3.0`), `@types/nodemailer` (`^8.0.2`), `@types/pdfkit` (`^0.17.7`), `@types/sanitize-html` (`^2.16.2`), `@types/web-push` (`^3.6.4`), `bun-types` (`^1.4.4`), `express` (`^5.3.0`), `pino-pretty` (`^13.2.0`), `typescript` (`^5.9.3`).

---

## 4. Frontend (`@atrium/web` — `apps/web/package.json`)

Versão do pacote: `1.3.2`.

### `dependencies`
| Pacote | Versão | Categoria / Status |
|---|---|---|
| `@atrium/shared` | `workspace:*` | Workspace interno |
| `next` | `^15.5.28` | Framework React App Router |
| `react` / `react-dom` | `^19.3.1` / `^19.3.1` | Biblioteca de UI |
| `tailwindcss` | `^3.4.19` | Estilização utilitária |
| `postcss` / `autoprefixer` | `^8.5.31` / `^10.6.1` | Pipeline CSS |
| `class-variance-authority` | `^0.7.1` | Variantes de componentes |
| `clsx` / `tailwind-merge` | `^2.1.1` / `^3.7.0` | Composição de classes CSS |
| `lucide-react` | `^0.474.0` | Ícones |
| `next-themes` | `^0.4.6` | Alternância de tema claro/escuro |
| `server-only` | `^0.0.1` | Garantia de código server-side |
| `pdfjs-dist` | `4.8.69` | Leitura/renderização de PDF (**relevante para `projetos`**) |
| `react-pdf` | `^9.2.1` | Visualização de PDF (**relevante para `projetos`**) |
| `@simplewebauthn/browser` | `^13.3.0` | Passkeys (herdado) |
| `qrcode` | `^1.5.4` | QR Code / 2FA (herdado) |

### `devDependencies`
`@types/node` (`^22.20.5`), `@types/qrcode` (`^1.5.6`), `@types/react` (`^19.3.0`), `@types/react-dom` (`^19.3.0`), `bun-types` (`^1.4.4`), `typescript` (`^5.9.3`).

---

## 5. Pacotes Internos (`packages/*`)

### `@atrium/database` (`packages/database/package.json` — `0.1.0`)
- **`dependencies`:** `@prisma/client` (`^6.19.3`), `@atrium/shared` (`workspace:*`)
- **`devDependencies`:** `prisma` (`^6.19.3`)

### `@atrium/shared` (`packages/shared/package.json` — `0.1.0`)
- Sem dependências externas (apenas TypeScript compilado).

### `@atrium/email` (`packages/email/package.json` — `0.1.0`, herdado)
- **`dependencies`:** `@react-email/components` (`^1.0.8`), `react` (`^19.0.0`)
- **`devDependencies`:** `@types/react` (`^19.2.14`)

---

## 6. Análise de Dependências Herdadas vs. Evolução PSCIP/CBMSE

- **Potencial de limpeza (🟡 INFERIDO):** `stripe`, `@modelcontextprotocol/*`, `resend`, `nodemailer`, `web-push`, `@better-auth/mcp`, `@better-auth/oauth-provider`, `@better-auth/passkey`, `@simplewebauthn/browser`, `qrcode`, `otplib`, `@sentry/*`, `pdfkit` e `@atrium/email` permanecem nos `package.json`, embora os módulos legados correspondentes tenham sido removidos na adaptação para o Satyr. A confirmação de imports ativos será feita pelo **Arqueólogo** na Fase 2.
- **Reaproveitamento estratégico para `projetos` (🟢 CONFIRMADO):** `pdf-lib` (`@atrium/api`), `pdfjs-dist` e `react-pdf` (`@atrium/web`) já estão instalados no monorepo e são relevantes para a evolução planejada de validação/visualização de assinaturas digitais em PDF (ex.: ICP-Brasil / gov.br) nos arquivos de projeto (`ProjectFile`).
