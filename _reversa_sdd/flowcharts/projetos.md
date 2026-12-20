# Fluxogramas — Módulo `projetos` (PSCIP / CBMSE)

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO | 🔴 LACUNA.

## 1. Criação de Projeto com Checklist Automático por Template

```mermaid
flowchart TD
    A["POST /api/projetos (CreateProjectDto)"] --> B["AuthGuard valida sessão e org"]
    B --> C["assertClientInOrg(org.id, clientId)"]
    C -- "Não encontrado" --> D["404 Cliente não encontrado nesta organização"]
    C -- OK --> E{"contractId informado?"}
    E -- Sim --> F["assertContractInOrg(org.id, contractId)"]
    F -- "Não encontrado" --> G["404 Contrato não encontrado nesta organização"]
    F -- OK --> H["Resolve templateType (padrão COMPLETO)"]
    E -- Não --> H
    H --> I["getDefaultChecklistGroups(templateType)"]
    I --> J["Prisma $transaction"]
    J --> K["Cria Project com status e JSONs padrão"]
    K --> L["Loop: cria ChecklistGroup + items (concluido: false)"]
    L --> M["Retorna Project completo com relations"]
```

> Grupos padrão gerados: `COMPLETO` (**4 grupos / 19 itens**), `SIMPLIFICADO` (**3 grupos / 9 itens**), `COMPLEMENTAR` (**3 grupos / 8 itens**). Na edição (`PATCH /api/projetos/:id`), alterar `templateType` **não** recria os grupos de checklist existentes (🟢 CONFIRMADO).

## 2. Ciclo de Vida de Arquivos e Validação de Assinatura (`ProjectFile`)

```mermaid
flowchart TD
    A["POST /api/projetos/:projectId/files (multipart)"] --> B["TempFileInterceptor (max 50MB, mode 0o600)"]
    B --> C["assertProjectInOrg(org.id, projectId)"]
    C --> D{"Arquivo presente e extensão não bloqueada?"}
    D -- Não --> E["400 Bad Request"]
    D -- Sim --> F["sanitizeFilename + gera chave UUID"]
    F --> G["StorageProvider.upload(key, stream, size, mime)"]
    G --> H["Cria ProjectFile (assinaturaValida: null, relatorioValidacao: null)"]
    H --> I{"exigeAssinatura === true?"}
    I -- Não --> J["Exibe: Não exigida"]
    I -- Sim --> K["Exibe: Pendente"]
    K --> L["Modal manual: PATCH /api/projetos/:projectId/files/:fileId"]
    L --> M["Grava assinaturaValida (true/false/null) + relatorioValidacao JSON"]
    H --> N["Download: GET .../download (Content-Disposition attachment)"]
    H --> O["Exclusão: storage.delete (best-effort) + prisma.delete"]
```

> 🔴 **LACUNA:** Não há inspeção criptográfica automática de PDF no upload/validação; o status `assinaturaValida` e o `relatorioValidacao` são preenchidos manualmente via modal e `PATCH`.

## 3. Navegação e Interação das 3 Abas no Frontend (`ProjectDetailView`)

```mermaid
flowchart LR
    A["/dashboard/projetos (ProjectsListView)"] --> B["Filtro debounced 200ms (search, templateType, internalStatus)"]
    A --> C["ProjectFormModal -> POST /api/projetos"]
    C --> D["Redirect /dashboard/projetos/:id"]
    B --> D
    D --> E["ProjectDetailView (GET /api/projetos/:id)"]
    E --> F["Aba 1: Dados Técnicos & CBMSE (PATCH /api/projetos/:id)"]
    E --> G["Aba 2: Checklist (toggle otimista + rollback em erro)"]
    E --> H["Aba 3: Arquivos (upload, filtro por categoria, validação manual, download, delete)"]
```
