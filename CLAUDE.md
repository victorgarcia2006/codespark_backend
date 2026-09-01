# CodeSpark — Contexto del Proyecto

## Qué es
App móvil educativa estilo Duolingo para enseñar Python a profesionales y
estudiantes de áreas NO técnicas (IPN). Currículum de 4 niveles, 100% práctico,
gamificado (XP, badges, rachas, vidas), con personalización por IA según la
profesión declarada del usuario.

## Stack
- Backend: NestJS + MongoDB Atlas vía Mongoose
- Frontend: FlutterFlow (fuera del alcance de Claude Code salvo que el proyecto
  esté exportado como código Flutter nativo dentro de este repo — confirmar)
- IA adaptativa: Gemini Flash (Google AI Studio), paquete `@google/genai`
- Versionado: Conventional Commits (feat:, fix:, docs:, refactor:, chore:, test:)
- Gestión de tareas: ClickUp, con documentación inline por tarea

## Ya implementado — no reescribir sin revisar primero
- `AuthModule`: registro, login, `JwtAuthGuard` global vía `APP_GUARD`,
  decorador `@Public()` para marcar rutas abiertas, decorador `@CurrentUser()`
  para inyectar el usuario autenticado en el request.
- Mensajes de error genéricos en login (previene enumeración de usuarios).
- Estabilización (Fase 0.5): `ValidationPipe` global (`whitelist` +
  `forbidNonWhitelisted`), CORS abierto, `@nestjs/config` con validación Joi
  del entorno al arrancar, y `toJSON` transform en el schema `User` que
  elimina `password` / `_id` de toda respuesta serializada.
- Conexión a MongoDB Atlas: `MongooseModule.forRootAsync` con la URI estándar
  de `MONGO_URL` tal cual (`mongodb+srv://...` o `mongodb://...`), sin opciones
  adicionales. El workaround de `family: 4` / URI directa de replica set quedó
  **descartado** — no reintroducirlo.
- `CoursesModule` (Fase 2): schemas `Level` / `CourseModule` / `Exercise`
  unidos por `code`; endpoints `GET /courses/levels|modules/:id|exercises/:id`;
  seed idempotente del currículum vía `npm run seed`.
- `ProgressModule` (Fase 3): `POST /progress/attempts`, `GET /progress/me`;
  vidas (regen 1/4h, tope 5), rachas (bonos día 1/7/30), insignias auto.
  Ligas **fuera del MVP**. No cambiar el contrato de `/progress/attempts`.
- `AiModule` (Fase 4): motor adaptativo con Gemini. Degrada en silencio si no
  hay `GEMINI_API_KEY`. Endpoint de evaluación `POST /ai/exercises/:id/evaluate`
  independiente de `/progress/attempts` (Flutter llama a AI y luego a Progress).
  Reintenta con backoff SOLO errores transitorios (503/UNAVAILABLE, timeouts;
  nunca 4xx) antes de caer al fallback, acotado a 14s totales. Si el usuario
  vio un enunciado personalizado (caché de `personalizeStatement`),
  `evaluateGuidedCode` juzga contra ESA versión, no contra la genérica.
  `gemini-3.6-flash` tiene "thinking" siempre activo que consume del mismo
  presupuesto que la salida → `maxOutputTokens` amplio (2048 en textos cortos)
  y salvaguarda: `finishReason != STOP` (truncado/bloqueado) se trata como
  fallo → fallback, nunca se muestra texto cortado.

## Variables de entorno (la app carga el shell y `.env` git-ignored; ver `.env.example`)
- `MONGO_URL` (**requerida**): URI de conexión a MongoDB Atlas.
- `JWT_SECRET` (**requerida**): secreto para firmar/verificar los JWT, mínimo
  16 caracteres. Generar con `openssl rand -base64 32` (o equivalente). Nunca
  hardcodear ni commitear el valor.
- El arranque **falla de forma explícita** si `MONGO_URL` o `JWT_SECRET` no
  están presentes (validación en `src/config/env.validation.ts`).
- `GEMINI_API_KEY` (opcional): habilita el `AiModule`; si falta, degrada en
  silencio. `GEMINI_MODEL` (default `gemini-3.6-flash`; 2.5-flash y 2.0-flash
  devuelven 404 para API keys nuevas).
- Otros opcionales: `PORT` (default `3000`), `NODE_ENV` (default
  `development`), `JWT_EXPIRES_IN` (default `7d`).

## Reglas de trabajo
- Antes de escribir código nuevo, explora `src/` y replica los patrones ya
  usados en `AuthModule` (estructura de carpetas, guards, decorators, DTOs).
- Prioriza snippets y pasos concretos sobre reescribir archivos completos
  cuando el cambio es acotado.
- Variables de entorno: la app carga `.env` (git-ignored) y el shell;
  `.env.example` documenta los nombres. Nunca commitear `.env` ni valores.
- Cada tarea de más de 30 minutos se documenta con la plantilla de ClickUp
  (campos obligatorios primero, opcionales después — mínima fricción).
- Un commit por unidad lógica de cambio, formato Conventional Commits.

## Currículum (resumen — detalle completo de ejercicios en el PDF de diseño de niveles)
| Nivel | Nombre | Enfoque | XP total | Badge |
|---|---|---|---|---|
| 1 | De Cero a Código | Input/Output + Variables | 500 | Primera Línea |
| 2 | Tomando Decisiones | if/elif/else | 800 | Pensador Lógico |
| 3 | Automatizando Tareas | Ciclos for + Listas | 1200 | Automatizador |
| 4 | Programador Profesional | Proyectos completos | 2000 | Programador Profesional |

Cada nivel tiene 3-4 módulos; cada módulo tiene 2-3 ejercicios con: enunciado,
código de demostración, ejercicio interactivo, retroalimentación, XP otorgado.