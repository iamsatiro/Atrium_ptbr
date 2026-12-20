# Fluxogramas — Módulo `shared`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO.

## 1. Consumo de Contratos e Constantes Compartilhadas (`@atrium/shared`)

```mermaid
flowchart LR
    S["packages/shared/src/index.ts"] --> A["apps/api (@atrium/api)"]
    S --> W["apps/web (@atrium/web)"]
    S --> D["packages/database (@atrium/database)"]
    A --> A1["MAX_FILE_SIZE_BYTES (50MB) em ProjectFilesController"]
    A --> A2["CLIENT_TYPES em Create/UpdateClientDto"]
    A --> A3["CONTRACT_STATUSES em CreateContractDto"]
    W --> W1["Labels pt-BR (status, templates, categorias, origens)"]
    W --> W2["SERVICOS_DISPONIVEIS e DatasCBMSE em projetos"]
    D --> D1["Dependência de workspace declarada em package.json"]
```
