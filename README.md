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

Se definen **en el shell**, no en un archivo `.env`.
[`.env.example`](.env.example) solo documenta los nombres esperados.

| Variable | Requerida | Default | Descripción |
|---|---|---|---|
| `MONGO_URL` | ✅ | — | URI estándar de MongoDB Atlas (`mongodb+srv://...` o `mongodb://...`), tal cual, sin opciones extra. |
| `JWT_SECRET` | ✅ | — | Secreto para firmar los JWT (mínimo 16 caracteres). Generar con `openssl rand -base64 32`. |
| `PORT` | ❌ | `3000` | Puerto HTTP del servidor. |
| `NODE_ENV` | ❌ | `development` | `development` \| `production` \| `test`. |
| `JWT_EXPIRES_IN` | ❌ | `7d` | Vigencia de los tokens (formato de la librería `ms`). |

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

Por defecto queda en `http://localhost:3000`.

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
