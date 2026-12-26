FROM node:24.22.1-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.6.0 --activate
WORKDIR /app

FROM base AS manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY apps/api/package.json apps/api/
COPY apps/landing/package.json apps/landing/
COPY apps/web/package.json apps/web/
COPY packages ./packages

FROM manifests AS deps
RUN pnpm install --frozen-lockfile

FROM deps AS build
ARG LANDING_SITE_URL
COPY . .
RUN pnpm --filter @app/web build && pnpm --filter @app/landing build

FROM node:24.22.1-slim AS production-deps
ENV PNPM_HOME=/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@11.6.0 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY apps/api/package.json apps/api/
COPY apps/landing/package.json apps/landing/
COPY apps/web/package.json apps/web/
COPY packages ./packages
RUN pnpm install --frozen-lockfile --prod --filter-prod "@app/api..."

FROM node:24.22.1-slim AS api
ENV NODE_ENV=production
ENV WEB_DIST_PATH=/app/apps/web/dist
ENV LANDING_DIST_PATH=/app/apps/landing/dist
WORKDIR /app
COPY --chown=node:node package.json ./
COPY --chown=node:node apps/api ./apps/api
COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=production-deps --chown=node:node /app/packages ./packages
COPY --from=production-deps --chown=node:node /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build --chown=node:node /app/apps/web/dist ./apps/web/dist
COPY --from=build --chown=node:node /app/apps/landing/dist ./apps/landing/dist
WORKDIR /app/apps/api
EXPOSE 3001
USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT ?? 3001) + '/healthz').then((response) => process.exit(response.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "src/main.ts"]

FROM node:24.22.1-slim AS worker
ENV NODE_ENV=production
ENV SCRAPER_BROWSER_PATH=/opt/camoufox/camoufox
RUN apt-get update && apt-get install -y --no-install-recommends \
  ca-certificates \
  curl \
  fonts-liberation \
  libasound2 \
  libcairo2 \
  libdbus-glib-1-2 \
  libfontconfig1 \
  libgbm1 \
  libgtk-3-0 \
  libnspr4 \
  libnss3 \
  libpango-1.0-0 \
  libx11-xcb1 \
  libxcomposite1 \
  libxdamage1 \
  libxfixes3 \
  libxrandr2 \
  libxtst6 \
  && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%400.15.0/tectonic-0.15.0-x86_64-unknown-linux-gnu.tar.gz \
  | tar -xz -C /usr/local/bin tectonic \
  && chmod +x /usr/local/bin/tectonic
WORKDIR /app
COPY --chown=node:node package.json ./
COPY --chown=node:node apps/api ./apps/api
COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=production-deps --chown=node:node /app/packages ./packages
COPY --from=production-deps --chown=node:node /app/apps/api/node_modules ./apps/api/node_modules
WORKDIR /app/apps/api
USER node
CMD ["node", "src/worker/run.ts"]
