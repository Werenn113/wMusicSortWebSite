# Image de production, utilisée par deploy/docker-compose.yml
FROM node:24-alpine AS build
WORKDIR /app
# Valeurs inscrites dans le site au moment du build
ARG BACKEND_URL=http://backend:3333
ARG CONTACT_EMAIL=
ARG HOSTING_PROVIDER=
COPY package.json package-lock.json .npmrc ./
RUN npm ci --ignore-scripts
COPY . .
RUN npx nuxt prepare && npm run build

FROM node:24-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build /app/.output ./
USER node
EXPOSE 3000
CMD ["node", "server/index.mjs"]
