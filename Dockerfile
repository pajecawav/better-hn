FROM node:26.15.0-bookworm-slim AS base
WORKDIR /app

FROM base AS build
ENV HUSKY=0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install --global "$(node -p "require('./package.json').packageManager")"
RUN pnpm install --frozen-lockfile

COPY . .
ARG GENERATE_SITEMAP=
RUN CI="$GENERATE_SITEMAP" NITRO_PRESET=node-server pnpm build

FROM base

ENV NODE_ENV=production \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000

COPY --from=build /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
