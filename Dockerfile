FROM node:26.13.1-bookworm-slim AS build
WORKDIR /app

ENV HUSKY=0
RUN npm install --global pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
ARG GENERATE_SITEMAP=
RUN CI="$GENERATE_SITEMAP" NITRO_PRESET=node-server pnpm build

FROM node:26.13.1-bookworm-slim
WORKDIR /app

ENV NODE_ENV=production \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000

COPY --from=build /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
