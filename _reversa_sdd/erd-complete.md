# ERD Completo — Satyr (13 Entidades, 3 Enums)

> Gerado pelo **Reversa Architect** em 2026-12-20 (`doc_level: completo`).
> Fonte: `packages/database/prisma/schema.prisma` (🟢 CONFIRMADO).

```mermaid
erDiagram
    User {
        string id PK
        string name
        string email UK
        boolean emailVerified
        string image
        datetime createdAt
        datetime updatedAt
    }
    Session {
        string id PK
        datetime expiresAt
        string token UK
        string ipAddress
        string userAgent
        string userId FK
        string activeOrganizationId
    }
    Account {
        string id PK
        string accountId
        string providerId
        string userId FK
        string password
        string scope
    }
    Verification {
        string id PK
        string identifier
        string value
        datetime expiresAt
    }
    Organization {
        string id PK
        string name
        string slug UK
        string logo
        string metadata
        datetime createdAt
        datetime updatedAt
    }
    Member {
        string id PK
        string organizationId FK
        string userId FK
        string role
        datetime createdAt
    }
    Invitation {
        string id PK
        string organizationId FK
        string email
        string role
        string status
        datetime expiresAt
        string inviterId
    }
    Client {
        string id PK
        string organizationId FK
        string tipo
        string nome
        string cnpj
        string cep
        string logradouro
        string numero
        string complemento
        string bairro
        datetime createdAt
    }
    Contract {
        string id PK
        string organizationId FK
        string clientId FK
        float valor
        datetime dataContrato
        string status
        datetime createdAt
    }
    Project {
        string id PK
        string organizationId FK
        string titulo
        string clientId FK
        string contractId FK
        TemplateType templateType
        string internalStatus
        string clientStatus
        string processoAnterior
        string classificacao
        int lotacao
        int pavimentos
        float altura
        float area
        float cargaIncendio
        json servicosSelecionados
        json datasCBMSE
        datetime createdAt
        datetime updatedAt
    }
    ChecklistGroup {
        string id PK
        string projectId FK
        string titulo
        int ordem
    }
    ChecklistItem {
        string id PK
        string groupId FK
        string titulo
        boolean concluido
        int ordem
    }
    ProjectFile {
        string id PK
        string projectId FK
        FileCategory categoria
        string nomeOriginal
        string caminhoArquivo
        FileUploader enviadoPor
        boolean exigeAssinatura
        boolean assinaturaValida
        json relatorioValidacao
        datetime createdAt
    }

    User ||--o{ Session : "sessions (Cascade)"
    User ||--o{ Account : "accounts (Cascade)"
    User ||--o{ Member : "members (Cascade)"
    Organization ||--o{ Member : "members (Cascade)"
    Organization ||--o{ Invitation : "invitations (Cascade)"
    Organization ||--o{ Client : "clients (Cascade)"
    Organization ||--o{ Contract : "contracts (Cascade)"
    Organization ||--o{ Project : "projects (Cascade)"
    Client ||--o{ Contract : "contracts (Cascade)"
    Client ||--o{ Project : "projects (Restrict)"
    Contract |o--o{ Project : "projects (SetNull)"
    Project ||--o{ ChecklistGroup : "checklistGroups (Cascade)"
    ChecklistGroup ||--o{ ChecklistItem : "items (Cascade)"
    Project ||--o{ ProjectFile : "files (Cascade)"
```

## Enums PostgreSQL

| Enum Prisma | Tipo SQL | Valores |
|---|---|---|
| `TemplateType` | `template_type` | `COMPLETO`, `SIMPLIFICADO`, `COMPLEMENTAR` |
| `FileCategory` | `file_category` | `DOCUMENTOS`, `PRANCHAS`, `OFICIOS`, `PROJETO_ANTERIOR` |
| `FileUploader` | `file_uploader` | `INTERNO`, `CLIENTE` |

## Resumo de Integridade Referencial

- **`Cascade`:** `Session`, `Account`, `Member`, `Invitation`, `Client` (desde `Organization`), `Contract` (desde `Organization` e `Client`), `Project` (desde `Organization`), `ChecklistGroup`, `ChecklistItem`, `ProjectFile`.
- **`Restrict`:** `Project.clientId` → `Client.id` (reforçado com `409 Conflict` em `ClientsService.remove`).
- **`SetNull`:** `Project.contractId` → `Contract.id`.
- **RLS:** todas as **13 tabelas** possuem `ENABLE ROW LEVEL SECURITY` + `REVOKE ALL FROM anon, authenticated` (`packages/database/rls/enable-rls.sql`).
