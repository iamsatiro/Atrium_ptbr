# Instalar o Satyr no umbrelOS (com PostgreSQL 16 + ícone nativo)

Este repositório já está estruturado como uma **Community App Store** do umbrelOS (`umbrel-app-store.yml` + `satyr-store-satyr/`), evitando compilar Next.js/NestJS diretamente no hardware do Umbrel.

## Passo 1 — Publicar no GitHub e liberar a imagem GHCR

1. Os arquivos já estão configurados para `https://github.com/iamsatiro/Atrium_ptbr` e `ghcr.io/iamsatiro/satyr:latest`:
   - [satyr-store-satyr/umbrel-app.yml](../satyr-store-satyr/umbrel-app.yml)
   - [satyr-store-satyr/docker-compose.yml](../satyr-store-satyr/docker-compose.yml)
2. Envie o código para a branch `main` de `https://github.com/iamsatiro/Atrium_ptbr` (repositório público, para o umbrelOS baixar os manifestos e o ícone sem token).
3. A GitHub Action [publish-satyr.yml](../.github/workflows/publish-satyr.yml) vai compilar e publicar automaticamente a imagem em `ghcr.io/iamsatiro/satyr:latest` (`linux/amd64` e `linux/arm64`).
4. No GitHub, abra **Packages → satyr → Package settings → Change visibility → Public** (necessário para o umbrelOS baixar a imagem sem login no registry).

## Passo 2 — Adicionar a loja no umbrelOS

1. Abra o painel do seu Umbrel (`http://umbrel.local`, `http://10.0.0.80` ou `http://100.98.119.28`).
2. Vá em **App Store → ícone `...` (canto superior direito) → Community App Stores**.
3. Cole a URL do repositório GitHub (`https://github.com/iamsatiro/Atrium_ptbr`) e adicione.

## Passo 3 — Instalar o Satyr

1. Na loja **Satyr Apps**, clique em **Satyr → Install**.
2. O umbrelOS criará automaticamente:
   - Container **PostgreSQL 16** (`satyr-store-satyr_db_1`) com volume persistente em `${APP_DATA_DIR}/data/postgres`.
   - Container **Satyr** (`satyr-store-satyr_web_1`) rodando API (`:3001`), Web (`:3000`) e Caddy (`:8080`) com uploads em `${APP_DATA_DIR}/data/uploads`.
   - **Ícone nativo do Satyr** na tela inicial do umbrelOS, acessível na porta **8085** (`http://umbrel.local:8085`, `http://10.0.0.80:8085` ou `http://100.98.119.28:8085`).
3. Na primeira abertura, acesse `/signup` para criar sua conta e workspace inicial.

> **Notas:**
> - `BETTER_AUTH_SECRET` é preenchido automaticamente com `${APP_SEED}` (segredo estável gerado pelo umbrelOS).
> - A senha do PostgreSQL é preenchida automaticamente com `${APP_PASSWORD}` (gerada pelo umbrelOS).
> - Se usar um domínio customizado ou HTTPS via proxy/Tailscale Funnel, adicione a origem em `TRUSTED_ORIGINS` no `docker-compose.yml`.
