FROM node:22-alpine AS development

WORKDIR /usr/src/app

RUN corepack enable pnpm

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/contracts/package.json ./packages/contracts/
COPY api/package.json ./api/

RUN pnpm install --filter api --frozen-lockfile

COPY api ./api
COPY packages/contracts ./packages/contracts

WORKDIR /usr/src/app/api

RUN pnpm exec tsc -p ../packages/contracts/tsconfig.json
RUN pnpm exec nest build notifications

FROM node:22-alpine AS production

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /usr/src/app

RUN corepack enable pnpm

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/contracts/package.json ./packages/contracts/
COPY api/package.json ./api/

RUN pnpm install --filter api --frozen-lockfile --prod

COPY --from=development /usr/src/app/api/dist ./api/dist
COPY --from=development /usr/src/app/packages/contracts/dist ./packages/contracts/dist

WORKDIR /usr/src/app/api

CMD ["node", "dist/apps/notifications/main"]
