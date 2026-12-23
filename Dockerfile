# Build the frontend with development dependencies, then install only API runtime dependencies.
FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --fetch-retries=5 --fetch-timeout=300000

COPY apps/web/ apps/web/
COPY shared/ shared/
RUN npm run build -w apps/web

FROM build AS production-dependencies
ENV NODE_ENV=production
RUN npm prune --omit=dev --workspace=apps/api --include-workspace-root=false

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    SQLITE_FALLBACK_PATH=data/content-fallback.sqlite

COPY --from=production-dependencies --chown=node:node /app/package.json /app/package-lock.json ./
COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=production-dependencies --chown=node:node /app/apps/api/package.json ./apps/api/package.json
COPY --chown=node:node apps/api/src ./apps/api/src
COPY --chown=node:node shared ./shared
COPY --chown=node:node data/content-fallback.sqlite ./data/content-fallback.sqlite
COPY --from=build --chown=node:node /app/apps/web/dist ./apps/web/dist

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health', {signal: AbortSignal.timeout(4000)}).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["npm", "start", "-w", "apps/api"]
