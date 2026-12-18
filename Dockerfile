# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

FROM dependencies AS lint
RUN npm run lint

FROM dependencies AS build
# Use same-origin /api and /ws, which Apache routes to the matching backend.
ENV VITE_API_URL=""
ARG RELEASE_ID=local
RUN --mount=type=secret,id=frontend_env,target=/app/.env.production.local,required=true \
    test -n "$RELEASE_ID" && npm run build

FROM nginx:1.30.9-alpine AS site
COPY ops/frontend/site.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /site/current/
RUN ln -s current/assets /site/assets
EXPOSE 8080
