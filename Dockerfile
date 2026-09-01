# syntax=docker/dockerfile:1
#
# Imagen de producción del backend de CodeSpark (NestJS).
# El backend vive en la raíz del repo; `mobile/` no forma parte de esta imagen
# (ver .dockerignore).
#
# Las variables de entorno (MONGO_URL, JWT_SECRET, GEMINI_API_KEY, ...) NO se
# ponen aquí: se configuran en Railway y se inyectan en runtime.

# ---------- Stage 1: build ----------
FROM node:20-slim AS build
WORKDIR /app

# Toolchain para compilar dependencias nativas (p. ej. bcrypt) si no hay
# binario prebuilt para la plataforma. Solo vive en este stage.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

# Dependencias completas (incluye dev) — necesarias para compilar con Nest CLI.
COPY package.json package-lock.json ./
RUN npm ci

# Código fuente y config del compilador -> compilar a dist/
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# Dejar node_modules solo con dependencias de producción (conserva los binarios
# nativos ya compilados).
RUN npm prune --omit=dev

# ---------- Stage 2: producción ----------
FROM node:20-slim AS production
WORKDIR /app
ENV NODE_ENV=production

# Solo lo que necesita el runtime: dependencias de producción + compilado.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json

# Ejecutar como usuario sin privilegios (viene en la imagen base).
USER node

# Solo documentación: Railway asigna e inyecta su propio PORT en runtime.
EXPOSE 3000

CMD ["node", "dist/main.js"]
