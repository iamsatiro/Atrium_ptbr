# Fluxogramas — Módulo `financeiro`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO.

## 1. Fluxo de Listagem e Criação de Contratos

```mermaid
flowchart TD
    A["/dashboard/financeiro (FinanceiroView)"] --> B["Promise.all(listContracts, listClients)"]
    B --> C["GET /api/financeiro/contracts?clientId=..."]
    C --> D["ContractsService.findAll(org.id, clientId?)"]
    D --> E["Retorna contratos com client.nome e _count.projects"]
    A --> F["Modal Novo Contrato"]
    F --> G["Valida clientId e valor >= 0 no frontend"]
    G --> H["POST /api/financeiro/contracts (CreateContractDto)"]
    H --> I["AuthGuard valida sessão e org"]
    I --> J["ContractsService.create: busca client por (clientId, org.id)"]
    J -- "Não encontrado" --> K["404 Cliente não encontrado nesta organização"]
    J -- OK --> L["prisma.contract.create (status padrão ATIVO)"]
    L --> M["Recarrega listagem no frontend"]
```

> **Integridade referencial:** `Contract.clientId` usa `onDelete: Cascade` (excluir cliente sem projetos remove contratos). `Project.contractId` usa `onDelete: SetNull` (caso um contrato seja removido no banco, o projeto mantém-se intacto sem vínculo).
