# Mapeamento Legado — Módulo `database`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`granularity: module`).

## Pacote `packages/database/`

| Arquivo | Linhas | Responsabilidade | Confiança |
|---|---:|---|---|
| `packages/database/prisma/schema.prisma` | 1–277 | Schema PostgreSQL com 13 modelos (7 Better Auth, `Client`, `Contract`, `Project`, `ChecklistGroup`, `ChecklistItem`, `ProjectFile`) e 3 enums | 🟢 CONFIRMADO |
| `packages/database/src/index.ts` | 1–2 | Reexporta `PrismaClient`, `Prisma`, enums e tipos de `@prisma/client` | 🟢 CONFIRMADO |
| `packages/database/src/seed.ts` | 1–17 | No-op de conectividade: conecta, loga instrução para `/signup` e desconecta | 🟢 CONFIRMADO |
| `packages/database/rls/enable-rls.sql` | 1–42 | Habilita RLS e revoga `anon`/`authenticated` nas 13 tabelas do schema | 🟢 CONFIRMADO |
| `packages/database/rls/rls-statements.ts` | 1–14 | Quebra `enable-rls.sql` em statements individuais sem comentários nem `BEGIN`/`COMMIT` (compatível com PgBouncer) | 🟢 CONFIRMADO |
| `packages/database/rls/enable-rls.spec.ts` | 1–43 | 29 testes Bun garantindo paridade 1:1 entre `schema.prisma`, `enable-rls.sql` e `rlsStatements` | 🟢 CONFIRMADO |
| `packages/database/scripts/apply-rls.ts` | 1–24 | Executa os statements de RLS dentro de `prisma.$transaction` | 🟢 CONFIRMADO |
| `packages/database/scripts/ensure-extensions.ts` | 1–31 | Cria extensão PostgreSQL `pg_trgm` de forma idempotente antes de `prisma db push` | 🟢 CONFIRMADO |
