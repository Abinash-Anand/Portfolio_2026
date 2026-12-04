# syntax=docker/dockerfile:1
# Portfolio API image. Build from the repository root (the API compiles the site's shared contracts):
#   docker build -f apps/api/Dockerfile -t portfolio-api .

FROM node:22-bookworm-slim AS build
RUN npm install -g pnpm@10.34.3 && npm cache clean --force
WORKDIR /repo
# Dependency layer first, so source edits do not reinstall packages.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @portfolio/api
COPY apps/api apps/api
COPY src/app src/app
COPY src/schema src/schema
COPY src/registry/componentTypes.ts src/registry/componentTypes.ts
COPY config config
COPY scripts/build-content.ts scripts/
RUN pnpm --filter @portfolio/api build \
 && pnpm --filter @portfolio/api deploy --prod --legacy /out

# Runtime: the API's dependencies are pure JavaScript, so the small Alpine image suffices.
FROM node:22-alpine AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /out/package.json ./
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /repo/apps/api/dist ./dist
COPY --from=build --chown=node:node /repo/config ./config
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health/ready').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Migrations run on start (advisory-locked); SIGTERM closes the server and the pool.
CMD ["node", "--enable-source-maps", "dist/apps/api/src/main.js"]
