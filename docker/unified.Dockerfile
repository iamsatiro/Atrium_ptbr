# Grab Caddy binary from official image
FROM caddy:2-alpine AS caddy

# Base image
FROM oven/bun:1 AS base
WORKDIR /app

# Install all workspace dependencies
FROM base AS deps
COPY package.json bun.lock* ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/database/package.json ./packages/database/
COPY packages/shared/package.json ./packages/shared/
COPY packages/email/package.json ./packages/email/
RUN bun install --frozen-lockfile

# Build everything in one stage
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Restore workspace node_modules
COPY --from=deps /app/packages/database/node_modules ./packages/database/node_modules
COPY --from=deps /app/packages/email/node_modules ./packages/email/node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
RUN DATABASE_URL="postgresql://satyr:satyr@localhost:5432/satyr" \
    DIRECT_URL="postgresql://satyr:satyr@localhost:5432/satyr" \
    packages/database/node_modules/.bin/prisma generate --schema=packages/database/prisma/schema.prisma
RUN bun run --filter @atrium/shared build
RUN bun run --filter @atrium/database build
RUN bun run --filter @atrium/email build
RUN bun run --filter @atrium/api build
ARG NEXT_PUBLIC_API_URL=
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN bun run --filter @atrium/web build

# Production runner (PostgreSQL 16 runs in a dedicated container)
FROM oven/bun:1 AS runner
WORKDIR /app
ENV NODE_ENV=production

# Install Caddy
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy

# Copy API build artifacts
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/packages/database ./packages/database
COPY --from=build /app/packages/shared ./packages/shared
COPY --from=build /app/packages/email ./packages/email

# Copy Web standalone output
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public

# Copy Caddy config and entrypoint
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY docker/unified-entrypoint.sh /app/unified-entrypoint.sh
RUN chmod +x /app/unified-entrypoint.sh

RUN mkdir -p /app/uploads && chown -R bun:bun /app

USER bun
EXPOSE 8080
ENTRYPOINT ["/app/unified-entrypoint.sh"]
