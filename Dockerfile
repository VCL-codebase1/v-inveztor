# syntax=docker/dockerfile:1
FROM node:24.23.0-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS workspace
WORKDIR /workspace
RUN npm install --global pnpm@10.34.9
COPY pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch --store-dir /pnpm/store
COPY . .

FROM workspace AS build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --offline --frozen-lockfile --store-dir /pnpm/store
RUN pnpm build:api

FROM workspace AS production-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store rm -rf node_modules \
  && pnpm --filter @v-inveztor/api install --prod --offline --frozen-lockfile --store-dir /pnpm/store

FROM node:24.23.0-trixie-slim@sha256:83079001d4ca6bf276035aa1c7b819b9542fc87a858a4fdc52ccc014bbf92143 AS runtime
# Runtime entry points call Node directly. Package managers are only needed during builds.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001
COPY --from=production-deps --chown=node:node /workspace/node_modules/ ./node_modules/
COPY --from=production-deps --chown=node:node /workspace/apps/api/node_modules/ ./apps/api/node_modules/
COPY --from=build --chown=node:node /workspace/apps/api/dist/ ./apps/api/dist/
COPY --from=build --chown=node:node /workspace/apps/api/package.json ./apps/api/package.json
WORKDIR /app/apps/api
USER node
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=4s --start-period=15s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/api/v1/health').then(r=>{process.exitCode=r.ok?0:1}).catch(()=>{process.exitCode=1})"]
CMD ["node", "dist/main.js"]
