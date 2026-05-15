FROM oven/bun:1.1.34-alpine

WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/types/package.json packages/types/package.json

RUN bun install

COPY apps/api apps/api
COPY packages packages

WORKDIR /app/apps/api

EXPOSE 4000

CMD ["bun", "run", "start"]

