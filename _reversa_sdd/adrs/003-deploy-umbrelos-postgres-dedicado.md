# ADR-003: Empacotamento Self-Hosted Multi-Arch para umbrelOS com PostgreSQL 16 Dedicado

- **Status:** Aceito (retroativo)
- **Data aproximada:** 2026-12-20
- **Confiança:** 🟢 CONFIRMADO

## Contexto

O Atrium original oferecia uma imagem Docker unificada com opção de PostgreSQL embutido. Para rodar o Satyr no **umbrelOS** (hardware compacto, sem necessidade de compilar Next.js/NestJS no servidor doméstico), era necessário pré-compilar imagens multi-arquitetura e isolar o ciclo de vida do banco de dados.

## Decisão

Remover o PostgreSQL embutido de `docker/unified.Dockerfile`, manter **Caddy + API NestJS (:3001) + Web Next.js (:3000)** em uma única origem HTTP (`:8080`), publicar imagens `linux/amd64` e `linux/arm64` no **GHCR** (`ghcr.io/iamsatiro/satyr:latest`) via GitHub Actions e estruturar o repositório como **Community App Store** do umbrelOS com container **`postgres:16-alpine`** dedicado.

## Evidências

- `docker/unified.Dockerfile` (comentário: `PostgreSQL 16 runs in a dedicated container`).
- `docker/Caddyfile` (escuta apenas `:8080`, proxy `/api/*` → `127.0.0.1:3001`, demais → `127.0.0.1:3000`).
- `.github/workflows/publish-satyr.yml` (QEMU + Buildx multi-arch para GHCR).
- `umbrel-app-store.yml`, `satyr-store-satyr/umbrel-app.yml`, `satyr-store-satyr/docker-compose.yml` e `docs/umbrel-satyr.md`.
- `TRUSTED_ORIGINS` adicionado em `apps/api/src/main.ts` e `apps/api/src/core/auth/auth.service.ts` para acesso por hostname/IP local/Tailscale.

## Impacto

- Separa persistência de dados (`data/postgres`) e uploads (`data/uploads`) em volumes independentes.
- Exige manter a imagem GHCR pública e atualizar `.github/workflows/test.yml` (job `docker-smoke` ainda tenta subir a imagem sem banco PostgreSQL externo).
