# syntax=docker/dockerfile:1
FROM node:24-slim AS base
# Scripts must not reinstall what the previous stage installed.
ENV NEXT_TELEMETRY_DISABLED=1 CI=1 pnpm_config_verify_deps_before_run=false
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# The lockfile pins every package by its hash. Checking the age of each one again
# would download the full registry history of 891 packages in every build.
RUN --mount=type=cache,id=leafy-pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store \
    --config.minimum-release-age=0 --config.fetch-retries=8 \
    --config.fetch-timeout=600000 --network-concurrency=12

# Also used by the test and dev profiles.
FROM deps AS source
COPY . .

FROM source AS build
RUN pnpm build && pnpm bundle:db

FROM node:24-slim AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3400 HOSTNAME=0.0.0.0
# The runtime needs Node.js only.
RUN rm -rf /usr/local/lib/node_modules /opt/yarn* /usr/local/bin/npm /usr/local/bin/npx \
    /usr/local/bin/yarn /usr/local/bin/yarnpkg /usr/local/bin/corepack
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/content ./content
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/dist/db.mjs ./db.mjs
# The numeric id of the "node" user, so that a cluster can check that it is not root.
USER 1000
EXPOSE 3400
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3400/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
