# C4 — Diagrama de Contexto (Nível 1)

> Gerado pelo **Reversa Architect** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO | 🟡 INFERIDO.

```mermaid
flowchart TD
    ENG["Responsável Técnico / Engenheiro"]
    AUX["Auxiliar Técnico / Operador"]
    GES["Gestor / Proprietário do Escritório"]

    SATYR["Satyr (Sistema)\nGestão modular de projetos PSCIP/CBMSE,\nclientes (CRM) e contratos (Financeiro)"]

    S3["Storage S3 / MinIO / R2\n(Opcional — STORAGE_PROVIDER=s3)"]
    GHCR["GitHub Actions + GHCR\n(Build multi-arch amd64/arm64)"]
    UMBREL["umbrelOS Community App Store\n(Host self-hosted Docker Compose)"]
    CBMSE["CBMSE\n(Referência de tramitação manual — sem integração API)"]

    ENG -->|"Gerencia parâmetros técnicos,\nchecklists e arquivos (HTTPS/HTTP)"| SATYR
    AUX -->|"Cadastra clientes, organiza\ndocumentos e acompanha checklists"| SATYR
    GES -->|"Supervisiona projetos e contratos"| SATYR

    SATYR -->|"Armazena/baixa anexos (opcional)"| S3
    GHCR -->|"Publica imagem satyr:latest"| UMBREL
    UMBREL -->|"Executa stack Satyr + PostgreSQL 16"| SATYR
    ENG -.->|"Protocola documentos e acompanha\nprazos manualmente (🟡)"| CBMSE
```
