# syntax=docker/dockerfile:1
# Public site + dashboard, built once and served by nginx (which also proxies /api to the API container).
#   docker build -f docker/web.Dockerfile -t portfolio-web .
# Content source at build time (see scripts/build-content.ts):
#   default: this repository's portfolio.json
#   --build-arg PORTFOLIO_SOURCE=api --build-arg PORTFOLIO_API_URL=https://… --secret id=portfolio_build_token,env=PORTFOLIO_BUILD_TOKEN

FROM node:22-bookworm-slim AS build
RUN npm install -g pnpm@10.34.3 && npm cache clean --force
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter figma-make-app
COPY . .
ARG PORTFOLIO_SOURCE=repository
ARG PORTFOLIO_API_URL=
ARG SITE_URL=
RUN --mount=type=secret,id=portfolio_build_token,required=false \
    PORTFOLIO_BUILD_TOKEN="$(cat /run/secrets/portfolio_build_token 2>/dev/null || true)" \
    PORTFOLIO_SOURCE="$PORTFOLIO_SOURCE" PORTFOLIO_API_URL="$PORTFOLIO_API_URL" SITE_URL="$SITE_URL" \
    pnpm build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
# API_UPSTREAM: where /api is proxied; RESOLVER: DNS for it (Docker's embedded DNS by default).
ENV API_UPSTREAM=http://api:3000 RESOLVER=127.0.0.11
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1
