# C4 — Diagrama de Containers (Nível 2)

> Gerado pelo **Reversa Architect** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO.

```mermaid
flowchart TD
    USER["Navegador do Usuário\n(Desktop / Mobile)"]

    subgraph HOST["Container Unificado Satyr (docker/unified.Dockerfile)"]
        CADDY["Caddy Reverse Proxy (:8080)\nSame-origin + security headers"]
        WEB["Web App — Next.js 15 / React 19 (:3000)\nApp Router SSR + CSR"]
        API["API — NestJS 11 / Express (:3001)\nREST /api/* + Better Auth"]
        CACHE["SessionCache\n(Map em memória, TTL 30s, cap 1000)"]
    end

    PG["PostgreSQL 16 (:5432)\nContainer dedicado (postgres:16-alpine)\n13 tabelas + RLS"]
    VOL["Volume Local (/app/uploads)\nou Bucket S3/MinIO/R2"]

    USER -->|"HTTP(S) :8080 (porta 8085 no Umbrel)"| CADDY
    CADDY -->|"/ (páginas e assets)"| WEB
    CADDY -->|"/api/* (Cache-Control: no-store)"| API
    WEB -->|"SSR serverFetch via INTERNAL_API_URL"| API
    API -->|"Prisma ORM (DATABASE_URL / DIRECT_URL)"| PG
    API -->|"Leitura / escrita atômica"| VOL
    API <-->|"Consulta/invalida sessão"| CACHE
```
