# Fluxogramas — Módulo `database`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO.

## 1. Provisionamento e Inicialização do PostgreSQL 16

```mermaid
flowchart TD
    A["Script db:push ou entrypoint Docker"] --> B["scripts/ensure-extensions.ts"]
    B --> C["CREATE EXTENSION IF NOT EXISTS pg_trgm (idempotente)"]
    C --> D["prisma db push (schema.prisma — 13 modelos, 3 enums)"]
    D --> E{"Execução de RLS (db:rls)?"}
    E -- Sim --> F["scripts/apply-rls.ts"]
    F --> G["rlsStatements(enable-rls.sql): remove comentários, BEGIN/COMMIT"]
    G --> H["prisma.$transaction executa 26 statements (13 ENABLE RLS + 13 REVOKE)"]
    E -- Não --> I{"Execução de seed (db:seed)?"}
    H --> I
    I -- Sim --> J["src/seed.ts: apenas $connect e log (sem dados demo)"]
```

## 2. Verificação Automatizada de RLS (`enable-rls.spec.ts`)

```mermaid
flowchart LR
    A["schema.prisma"] --> B["Extrai @@map dos 13 models"]
    C["rls/enable-rls.sql"] --> D["rlsStatements(sql)"]
    B --> E["Valida ENABLE ROW LEVEL SECURITY em cada tabela"]
    B --> F["Valida REVOKE ALL FROM anon, authenticated em cada tabela"]
    D --> G["Valida total === tables.length * 2 (26 statements sem comentários/BEGIN/COMMIT)"]
```
