# The whole site in one image: the API also serves the built pages.
FROM node:22-bookworm-slim AS base
# Prisma's engines need OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY shared/package.json shared/
RUN npm ci
COPY . .
RUN npm run build

FROM base AS packages
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY shared/package.json shared/
RUN npm ci --omit=dev --workspace=@el-masry/backend --workspace=@el-masry/shared
COPY backend/prisma backend/prisma
RUN npm run db:generate --workspace=@el-masry/backend

FROM base
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4000 UPLOAD_DIR=/data/uploads
COPY --from=packages /app ./
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/frontend/dist frontend/dist
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
VOLUME /data/uploads
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# "exec" lets the server receive the stop signal and finish its work.
CMD ["sh", "-c", "node backend/prisma/cli.cjs migrate deploy && exec node backend/dist/server.js"]
