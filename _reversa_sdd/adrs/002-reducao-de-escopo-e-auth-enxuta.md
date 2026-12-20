# ADR-002: Redução de Escopo e Autenticação Enxuta (Better Auth)

- **Status:** Aceito (retroativo)
- **Data aproximada:** 2026-12-20
- **Confiança:** 🟢 CONFIRMADO

## Contexto

O Atrium original acumulava dezenas de subsistemas SaaS de agência (faturamento Stripe, 2FA/TOTP, passkeys/WebAuthn, servidor MCP/OAuth, portal externo do cliente, modo demo público, notificações push, envio de e-mail, tarefas, controle de horas e contratos com assinatura eletrônica), elevando a complexidade para o objetivo inicial do Satyr.

## Decisão

Remover os módulos legados de `apps/api/src/`, `apps/web/src/` e `packages/database/prisma/schema.prisma`, mantendo apenas o núcleo enxuto do **Better Auth** (e-mail/senha + plugin `organization`) com sessões por cookie (30 dias), `SessionCache` em memória (30s) e proteção CSRF double-submit.

## Evidências

- Reflog `.git/logs/HEAD`: commit `8c37016`.
- `CHANGELOG.md` (v1.15.0 e v1.16.0) documenta recursos removidos (2FA, passkeys, demo mode).
- `apps/api/src/core/auth/auth.service.ts` registra apenas `emailAndPassword` e `plugins: [organization()]`.
- `packages/database/prisma/schema.prisma` mantém apenas os 7 modelos base do Better Auth (`User`, `Session`, `Account`, `Verification`, `Organization`, `Member`, `Invitation`).
- Varredura confirma zero imports de `@atrium/email` em `apps/`.

## Impacto

- Reduz drasticamente a superfície de código e manutenção dos módulos ativos.
- Deixa resíduos a limpar posteriormente (`packages/email/`, dependências como `stripe`, `@modelcontextprotocol/*`, `resend`, `script:disable-2fa` em `apps/api/package.json` e guias antigos em `docs/`).
