# Fluxogramas — Módulo `crm`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO.

## 1. CRUD de Clientes e Regras de Integridade

```mermaid
flowchart TD
    A["/dashboard/crm (ClientsView)"] --> B["Busca debounced 200ms -> GET /api/crm/clients?search=..."]
    B --> C["ClientsService.findAll(org.id, search)"]
    C --> D["Filtra por organizationId + nome/cnpj insensitive"]
    A --> E["ClientFormModal (novo ou editar)"]
    E --> F{"Modo edição?"}
    F -- Não --> G["POST /api/crm/clients (tipo padrão PJ, trim nos campos)"]
    F -- Sim --> H["PATCH /api/crm/clients/:id (valida posse por org.id)"]
    A --> I["Excluir -> ConfirmModal -> DELETE /api/crm/clients/:id"]
    I --> J["ClientsService.findOne(org.id, id)"]
    J -- "Não encontrado" --> K["404 NotFoundException"]
    J -- OK --> L{"_count.projects > 0?"}
    L -- Sim --> M["409 ConflictException (projetos vinculados)"]
    L -- Não --> N["prisma.client.delete (FK Contract usa Cascade)"]
```
