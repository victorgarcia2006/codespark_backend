# CodeSpark — Backend

API del proyecto **CodeSpark**: una app móvil educativa estilo Duolingo para
enseñar Python a profesionales y estudiantes de áreas **no** técnicas.
Currículum de 4 niveles, 100% práctico, gamificado (XP, badges, rachas, vidas)
y con personalización por IA según la profesión declarada del usuario.

- **Framework:** NestJS 10
- **Base de datos:** MongoDB Atlas vía Mongoose
- **Auth:** JWT (Passport)
- **IA adaptativa (Fase 4):** Gemini Flash — `@google/genai`

Ver [`CLAUDE.md`](CLAUDE.md) para el contexto completo del producto y
[`STATUS.md`](STATUS.md) para el estado de la auditoría y el plan de fases.

## Requisitos

- **Node.js 20.x** (probado con 20.19)
- npm 10+
- Una cadena de conexión a MongoDB Atlas

## Instalación

```bash
npm ci
```

## Variables de entorno

La app carga las variables del **shell** y de un archivo **`.env`** (git-ignored)
en la raíz. [`.env.example`](.env.example) documenta los nombres esperados.
Copia `.env.example` a `.env` para desarrollo local; en producción se
configuran en el panel de Railway (ver más abajo).

| Variable | Requerida | Default | Descripción |
|---|---|---|---|
| `MONGO_URL` | ✅ | — | URI estándar de MongoDB Atlas (`mongodb+srv://...` o `mongodb://...`), tal cual, sin opciones extra. |
| `JWT_SECRET` | ✅ | — | Secreto para firmar los JWT (mínimo 16 caracteres). Generar con `openssl rand -base64 32`. |
| `PORT` | ❌ | `3000` | Puerto HTTP. Railway inyecta el suyo en runtime; no se hardcodea. |
| `NODE_ENV` | ❌ | `development` | `development` \| `production` \| `test`. |
| `JWT_EXPIRES_IN` | ❌ | `7d` | Vigencia de los tokens (formato de la librería `ms`). |
| `GEMINI_API_KEY` | ❌ | — | Habilita el motor adaptativo (AiModule). Sin ella, degrada en silencio. Obtener en [aistudio.google.com](https://aistudio.google.com/). |
| `GEMINI_MODEL` | ❌ | `gemini-3.6-flash` | Modelo de Gemini. `gemini-2.5-flash` / `gemini-2.0-flash` devuelven 404 para API keys nuevas. |

Si `MONGO_URL` o `JWT_SECRET` faltan, la app **no arranca** y lo dice
explícitamente (validación con Joi en [`src/config/env.validation.ts`](src/config/env.validation.ts)).

Ejemplo (bash / zsh):

```bash
export MONGO_URL="mongodb+srv://usuario:password@cluster.mongodb.net/codespark"
export JWT_SECRET="$(openssl rand -base64 32)"
```

Ejemplo (PowerShell):

```powershell
$env:MONGO_URL = "mongodb+srv://usuario:password@cluster.mongodb.net/codespark"
$env:JWT_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))
```

## Correr la app

```bash
npm run start:dev     # watch mode
npm run start          # una vez
npm run start:prod     # desde dist/ (requiere npm run build antes)
```

Por defecto queda en `http://localhost:3000`. La app escucha en `0.0.0.0`
(no solo `localhost`) para ser alcanzable desde un contenedor.

## Deploy a producción (Railway + Docker)

El repo trae un [`Dockerfile`](Dockerfile) multi-stage (build con `npm ci` +
`nest build`; imagen final `node:20-slim` con solo `dist/` y las dependencias
de producción) y un [`.dockerignore`](.dockerignore) que deja fuera `mobile/`,
`node_modules`, `dist`, `.git`, `.env`, `coverage`, `test/`, `*.md`, etc.

Railway detecta el `Dockerfile` automáticamente y lo usa para construir.

### Pasos

1. **Conectar el repo.** En [railway.app](https://railway.app): _New Project →
   Deploy from GitHub repo_ → elige este repositorio. Railway crea un servicio
   y hace el primer build con el `Dockerfile` de la raíz.
   - Si el repo fuera un monorepo con el backend en un subdirectorio habría
     que fijar el _Root Directory_; aquí el backend **está en la raíz**, así
     que se deja por defecto.

2. **Configurar las variables de entorno** en el servicio → pestaña
   _Variables_. **Nunca** van en el `Dockerfile` ni se commitean:

   | Variable | Valor |
   |---|---|
   | `MONGO_URL` | URI de MongoDB Atlas de producción (`mongodb+srv://...`). Añade la IP saliente de Railway a la allowlist de Atlas, o permite `0.0.0.0/0` si el cluster es solo del piloto. |
   | `JWT_SECRET` | Un secreto nuevo y distinto al de desarrollo. Generar con `openssl rand -base64 32`. |
   | `JWT_EXPIRES_IN` | p. ej. `7d` (opcional; ese es el default). |
   | `GEMINI_API_KEY` | La API key de Google AI Studio (opcional; sin ella el AiModule degrada). |
   | `GEMINI_MODEL` | `gemini-3.6-flash` (opcional; ya es el default). |

   **No** hay que configurar `PORT`: Railway inyecta el suyo en runtime y la
   app lo lee de `process.env.PORT`. `NODE_ENV=production` ya lo fija el
   `Dockerfile`.

3. **Generar el dominio público.** No es automático. En el servicio →
   _Settings → Networking → Public Networking → Generate Domain_. Railway crea
   una URL `https://<algo>.up.railway.app`. (Para un dominio propio: _Custom
   Domain_ en la misma sección.)

4. **Verificar.** Con la URL que dé Railway:

   ```bash
   curl https://<tu-servicio>.up.railway.app/
   # -> "Hola desde la api de Codespark"
   ```

   Y en la app móvil, compilar apuntando a esa URL:

   ```bash
   flutter run --dart-define=API_BASE_URL=https://<tu-servicio>.up.railway.app
   ```

### Probar la imagen en local (opcional)

```bash
docker build -t codespark-backend .
docker run --rm -p 3000:3000 \
  -e MONGO_URL="..." -e JWT_SECRET="..." -e PORT=3000 \
  codespark-backend
```

## Tests

```bash
npm test               # unitarios (*.spec.ts) — aún no hay
npm run test:e2e       # end to end (test/*.e2e-spec.ts)
npm run test:cov       # cobertura
```

El e2e actual solo cubre el endpoint raíz y no necesita base de datos. Los
tests de `auth` / `users` llegarán con un Mongo de pruebas al desarrollar
esos módulos.

## Lint y formato

```bash
npm run lint           # eslint --fix
npm run format         # prettier --write
```

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `GET` | `/` | pública | Health check (string). |
| `POST` | `/auth/register` | pública | Registro. Devuelve `access_token` + `user`. |
| `POST` | `/auth/login` | pública | Login. Devuelve `access_token` + `user`. |
| `GET` | `/users/me` | JWT | Perfil del usuario autenticado. |

Todas las rutas exigen `Authorization: Bearer <token>` salvo las marcadas
como públicas (`@Public()`).

## Estructura

```
src/
  auth/        # registro, login, estrategia y guard JWT
  common/      # decorators (@Public, @CurrentUser) y guards compartidos
  config/      # validación de variables de entorno
  users/       # esquema y servicio de usuarios
  app.module.ts
  main.ts
```
