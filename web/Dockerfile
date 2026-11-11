# Caddy with the React UI baked in (used by deploy/docker-compose.aws.yml).
#
# Stage 1 builds the UI into static files; stage 2 is the stock Caddy image
# with those files copied to /srv/web. The Caddyfile is mounted at runtime.

FROM node:24-slim AS build
WORKDIR /web

# Install dependencies first so this layer is cached between UI changes
# npm install (not npm ci): the lockfile is written on Windows and misses
# a few Linux-only optional packages, which npm ci refuses to add.
COPY package.json package-lock.json ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build


FROM caddy:2
COPY --from=build /web/dist /srv/web
