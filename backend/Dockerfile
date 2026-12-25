# Image de production, utilisée par deploy/docker-compose.yml
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/build ./
RUN npm ci --omit=dev
USER node
EXPOSE 3333
# Les migrations en attente sont appliquées avant chaque démarrage
CMD ["sh", "-c", "node ace migration:run --force --no-schema-generate && exec node bin/server.js"]
