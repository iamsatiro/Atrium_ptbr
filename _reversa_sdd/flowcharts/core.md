# Fluxogramas — Módulo `core`

> Gerado pelo **Reversa Archaeologist** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO.

## 1. Pipeline de Requisição, Sessão, CSRF e Guards (API NestJS)

```mermaid
flowchart TD
    A["Requisição HTTP (/api/*)"] --> B["SessionMiddleware"]
    B --> C{"Rota /api/auth/*?"}
    C -- Sim --> D["Invalidar cache do token (se existir) e seguir"]
    D --> E["AuthController -> Better Auth handler"]
    C -- Não --> F{"Possui cookie de sessão?"}
    F -- Não --> G["Segue sem req.user / req.organization"]
    F -- Sim --> H{"Token em SessionCache (TTL 30s)?"}
    H -- Sim --> I["Hidrata req.user, session, organization, member"]
    H -- Não --> J["auth.api.getSession(headers)"]
    J --> K{"Sessão válida?"}
    K -- Não --> G
    K -- Sim --> L{"activeOrganizationId definido?"}
    L -- Sim --> M["Busca organization + member em paralelo"]
    L -- Não --> N["Fallback: primeiro member por createdAt asc"]
    M --> O["Salva em SessionCache (cap 1000)"]
    N --> O
    O --> I
    I --> P["ThrottlerGuard (100 req/min padrão)"]
    G --> P
    P --> Q["CsrfGuard (global)"]
    Q --> R{"Método seguro (GET/HEAD/OPTIONS) ou @Public ou sem sessão?"}
    R -- Sim --> S["AuthGuard (quando aplicado no controller)"]
    R -- Não --> T{"cookie csrf-token == header x-csrf-token?"}
    T -- Não --> U["403 Forbidden (cookie csrf-token gerado se ausente)"]
    T -- Sim --> S
    S --> V{"@Public ou req.user + req.organization?"}
    V -- Não --> W["401 Unauthorized"]
    V -- Sim --> X["RolesGuard (quando aplicado) -> Controller"]
```

## 2. Onboarding (Signup + Criação de Organização)

```mermaid
flowchart TD
    A["POST /api/onboarding/signup"] --> B{"ALLOW_SIGNUPS === 'false'?"}
    B -- Sim --> C["403 Forbidden"]
    B -- Não --> D["ValidationPipe (SignupDto)"]
    D --> E["Better Auth /api/auth/sign-up/email"]
    E --> F{"Signup ok?"}
    F -- Não --> G["400 Bad Request"]
    F -- Sim --> H["Gera slug normalizado + sufixo aleatório (6 chars)"]
    H --> I["Better Auth /api/auth/organization/create"]
    I --> J{"Org criada?"}
    J -- Não --> K["207 Multi-Status (conta criada sem org)"]
    J -- Sim --> L["Better Auth /api/auth/organization/set-active"]
    L --> M["Repassa todos os Set-Cookie -> { success: true }"]
```

## 3. Proteção de Rotas e Chamadas SSR / Client (Web Next.js)

```mermaid
flowchart TD
    A["Navegação para /dashboard/*"] --> B["middleware.ts (injeta x-pathname)"]
    B --> C["DashboardLayout (Server Component)"]
    C --> D["Promise.all(getServerSession, getServerActiveOrg)"]
    D --> E["serverFetch -> INTERNAL_API_URL (localhost:3001 em dev)"]
    E --> F{"session.user presente?"}
    F -- Não --> G["redirect('/login')"]
    F -- Sim --> H["SessionProvider + AppShell + SidebarNav"]
    H --> I["Chamadas client via apiFetch/apiUpload"]
    I --> J{"Método mutante (POST/PUT/PATCH/DELETE)?"}
    J -- Sim --> K["Envia cookie + header x-csrf-token"]
    J -- Não --> L["Envia credentials: include"]
    K --> M{"Resposta 403 contendo 'csrf'?"}
    M -- Sim --> N["1 retry automático com novo cookie csrf-token"]
    M -- Não --> O["Retorna JSON ou lança ApiError"]
```

## 4. Pipeline de Armazenamento de Arquivos (`TempFileInterceptor` + `StorageModule`)

```mermaid
flowchart TD
    A["Upload multipart/form-data"] --> B["TempFileInterceptor (multer disk temp)"]
    B --> C["Grava arquivo temp (mode 0o600, max 50MB)"]
    C --> D["Controller / Service valida extensão e tamanho"]
    D --> E{"STORAGE_PROVIDER"}
    E -- local --> F["LocalStorage.upload: grava .part -> checa bytes -> rename atômico"]
    E -- s3 --> G["S3Storage.upload: multipart @aws-sdk/lib-storage"]
    F --> H["RxJS finalize(): remove arquivo temporário"]
    G --> H
```
