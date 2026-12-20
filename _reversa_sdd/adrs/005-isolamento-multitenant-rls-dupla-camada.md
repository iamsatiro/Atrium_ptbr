# ADR-005: Isolamento Multi-Tenant por `organizationId` com RLS Obrigatório no Banco

- **Status:** Aceito (retroativo)
- **Data aproximada:** 2026-12-20
- **Confiança:** 🟢 CONFIRMADO

## Contexto

Mesmo sendo focado em implantação self-hosted (muitas vezes com uma única equipe), o Satyr herda suporte multi-organização do Better Auth e pode hospedar múltiplas empresas/escritórios ou rodar sobre PostgreSQL gerenciado (ex.: Supabase).

## Decisão

Adotar dupla camada de isolamento:
1. **Camada de aplicação:** `Client`, `Contract` e `Project` carregam `organizationId` obrigatório; todo serviço valida o `organizationId` da sessão e verifica pertencimento de FKs inter-módulo antes de ler/gravar.
2. **Camada de banco (RLS):** Habilitar `ROW LEVEL SECURITY` e revogar acesso de `anon` e `authenticated` em **todas** as 13 tabelas em `packages/database/rls/enable-rls.sql`, garantindo paridade automática via `enable-rls.spec.ts` (29 testes).

## Evidências

- `packages/database/prisma/schema.prisma` (`organizationId` em `Client`, `Contract`, `Project`).
- `packages/database/rls/enable-rls.sql` (26 statements para 13 tabelas).
- `packages/database/rls/rls-statements.ts` (split seguro para PgBouncer).
- `packages/database/rls/enable-rls.spec.ts` (comentário: *"A table left out is readable and writable through Supabase's Data API with the anon key"*).
- Helpers `assertClientInOrg`, `assertContractInOrg`, `assertProjectInOrg` em `projetos` e checagens equivalentes em `crm` e `financeiro`.

## Impacto

- Previne vazamento de dados entre organizações mesmo em caso de ID adivinhado.
- Obriga que qualquer nova tabela criada em `schema.prisma` seja adicionada em `enable-rls.sql`, caso contrário o teste `enable-rls.spec.ts` falha.
