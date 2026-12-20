# ADR-004: Checklists por Template e Colunas JSON para Dados Técnicos / Assinatura

- **Status:** Aceito (retroativo)
- **Data aproximada:** 2026-12-20
- **Confiança:** 🟢 CONFIRMADO

## Contexto

Projetos PSCIP/CBMSE variam em escopo (`COMPLETO`, `SIMPLIFICADO`, `COMPLEMENTAR`), abrangem um conjunto dinâmico de serviços técnicos e acumulam datas de tramitação e relatórios de validação de assinatura em PDF cuja estrutura ainda está em evolução.

## Decisão

1. Modelar checklists como tabelas relacionais (`ChecklistGroup` e `ChecklistItem`) e **popular os itens iniciais em transação** na criação do projeto usando templates estáticos em código (`default-checklists.ts`), sem regenerá-los em edições posteriores.
2. Armazenar `servicosSelecionados` (array), `datasCBMSE` (objeto com 8 datas) e `relatorioValidacao` (objeto livre) em colunas **`Json`** do PostgreSQL, permitindo evoluir o formato sem migrações destrutivas imediatas.

## Evidências

- `packages/database/prisma/schema.prisma:218-219,235-277`.
- `apps/api/src/modules/projetos/templates/default-checklists.ts` (`COMPLETO`: 4g/19i; `SIMPLIFICADO`: 3g/9i; `COMPLEMENTAR`: 3g/8i).
- `apps/api/src/modules/projetos/projects.service.ts:136-176` (`$transaction`).
- `packages/shared/src/index.ts:125-151` (`SERVICOS_DISPONIVEIS`, `DatasCBMSE`).
- `apps/web/src/modules/projetos/components/project-files-tab.tsx:80-119` (modal editando `relatorioValidacao` como JSON livre).

## Impacto

- Acelera a entrega inicial e preserva checklists já trabalhados mesmo se `templateType` mudar.
- Como trade-off, `datasCBMSE`, `servicosSelecionados` e `relatorioValidacao` não possuem validação estrita de schema no backend nem índices relacionais individuais (ponto importante para a evolução de validação automática de assinatura digital via `/reversa-forward`).
