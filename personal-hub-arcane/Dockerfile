# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# 1. Frontend: React + TypeScript + Vite -> /web/dist
# ---------------------------------------------------------------------------
FROM node:22-alpine AS web-build
WORKDIR /web
COPY web/package.json ./
RUN npm install --no-audit --no-fund
COPY web/ ./
RUN npm run build

# ---------------------------------------------------------------------------
# 2. Backend: TypeScript compile + Prisma Client generation -> /app/dist
# ---------------------------------------------------------------------------
FROM node:22-alpine AS server-build
WORKDIR /app
# Prisma needs OpenSSL on Alpine.
RUN apk add --no-cache openssl
COPY server/package.json ./
RUN npm install --no-audit --no-fund
COPY server/ ./
RUN ./node_modules/.bin/prisma generate && npm run build

# ---------------------------------------------------------------------------
# 3. Production dependencies only (no TypeScript, no test tooling)
#    `prisma` is a runtime dependency here because the container applies
#    migrations on boot with `prisma migrate deploy`.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS prod-deps
WORKDIR /app
RUN apk add --no-cache openssl
# The schema is present before installing so @prisma/client's postinstall can
# generate against it instead of warning about a missing schema.
COPY server/package.json ./
COPY server/prisma ./prisma
RUN npm install --omit=dev --no-audit --no-fund

# ---------------------------------------------------------------------------
# 4. Runtime image
# ---------------------------------------------------------------------------
FROM node:22-alpine AS runtime
WORKDIR /app

RUN apk add --no-cache openssl su-exec

ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data

# Production node_modules, compiled server, schema and migrations.
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=server-build /app/dist ./dist
COPY server/prisma ./prisma
COPY server/package.json ./package.json

# Built frontend, served by Express from ./public (see src/index.ts).
COPY --from=web-build /web/dist ./public

COPY entrypoint.sh ./entrypoint.sh

# Generate the client against this image's platform (linux-musl), create the
# storage directories and hand ownership to the unprivileged `node` user.
RUN ./node_modules/.bin/prisma generate \
 && chmod +x ./entrypoint.sh \
 && mkdir -p /data/public /data/private \
 && chown -R node:node /app /data

# The entrypoint starts as root only to repair ownership of a mounted volume,
# then drops privileges: the Node process always runs as `node` (uid 1000).
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["./entrypoint.sh"]