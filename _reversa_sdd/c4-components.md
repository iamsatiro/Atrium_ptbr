# C4 — Diagrama de Componentes (Nível 3)

> Gerado pelo **Reversa Architect** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO.

```mermaid
flowchart TD
    subgraph WEB["apps/web (Next.js 15)"]
        MW["middleware.ts\n(x-pathname)"]
        LAYOUT["DashboardLayout (SSR)\n+ SessionProvider + AppShell"]
        W_PROJ["modules/projetos\n(List, Modal, Detail 3 abas)"]
        W_CRM["modules/crm\n(ClientsView, ClientFormModal)"]
        W_FIN["modules/financeiro\n(FinanceiroView)"]
        W_API["core/utils/api.ts\n(apiFetch, CSRF retry)"]
        MW --> LAYOUT
        LAYOUT --> W_PROJ
        LAYOUT --> W_CRM
        LAYOUT --> W_FIN
        W_PROJ --> W_API
        W_CRM --> W_API
        W_FIN --> W_API
    end

    subgraph API["apps/api (NestJS 11)"]
        SM["SessionMiddleware\n+ SessionCache"]
        GUARDS["ThrottlerGuard + CsrfGuard\n+ AuthGuard + AllExceptionsFilter"]
        AUTH["CoreModule / AuthModule\n(Auth, Onboarding, Org, Health)"]
        STORE["CoreModule / StorageModule\n(LocalStorage / S3Storage / TempFile)"]
        PRISMA["CoreModule / PrismaModule\n(PrismaService)"]
        M_PROJ["ProjetosModule\n(Projects, Checklists, Files, Templates)"]
        M_CRM["CrmModule\n(ClientsController/Service)"]
        M_FIN["FinanceiroModule\n(ContractsController/Service)"]

        SM --> GUARDS
        GUARDS --> AUTH
        GUARDS --> M_PROJ
        GUARDS --> M_CRM
        GUARDS --> M_FIN
        M_PROJ --> PRISMA
        M_PROJ --> STORE
        M_CRM --> PRISMA
        M_FIN --> PRISMA
        AUTH --> PRISMA
    end

    SHARED["packages/shared\n(constantes, enums, DatasCBMSE)"]
    DB["packages/database\n(PrismaClient + RLS)"]

    W_API -->|"REST /api/* + cookies + x-csrf-token"| SM
    W_PROJ --> SHARED
    W_CRM --> SHARED
    W_FIN --> SHARED
    M_PROJ --> SHARED
    M_CRM --> SHARED
    M_FIN --> SHARED
    PRISMA --> DB
```
