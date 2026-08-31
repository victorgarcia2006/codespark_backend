# CodeSpark — Reporte de auditoría del proyecto

**Fecha:** 2026-08-31
**Alcance:** auditoría de solo lectura. No se modificó código de producción.
**Acción con efectos colaterales realizada:** `npm ci` (765 paquetes) — `node_modules`
no estaba instalado y era necesario para compilar, lintar y correr tests. También
se generó `dist/` por el build. Ambos están en `.gitignore`.

---

## Resumen ejecutivo

- El repo es **exclusivamente backend NestJS**. No hay nada de mobile / Flutter / FlutterFlow.
- `AuthModule` está implementado a nivel de código y **compila**, pero **nunca se ha
  ejecutado en runtime**: no hay `MONGO_URL` ni `JWT_SECRET` disponibles y el
  `build` fallaba de origen por `node_modules` ausente.
- `UsersModule` es un **stub mínimo** (un solo endpoint), muy por debajo de lo que
  pide la Fase 1.
- `CoursesModule`, `ProgressModule`, `AiModule`: **no existen**.
- **La configuración de MongoDB documentada en `CLAUDE.md` NO está implementada en
  el código** (ver §1.3).
- Hay **3 bloqueadores** y varios arreglos baratos de alto impacto que conviene
  hacer en una "Fase 0" antes de la Fase 1 (ver §5).
- `npm run lint` está **completamente roto**; hay **0 tests unitarios**; el único
  test e2e **falla**. No hay CI.

---

## 1. Backend (NestJS)

### 1.1 Módulos reales en `src/` vs `CLAUDE.md`

| Módulo (CLAUDE.md) | Estado real | Notas |
|---|---|---|
| `AuthModule` | ✅ Implementado, compila | `register`, `login`, `JwtStrategy`, `JwtAuthGuard` global vía `APP_GUARD`, `@Public()`, `@CurrentUser()`. Nunca probado en runtime. |
| `UsersModule` | ⚠️ Stub | Solo `GET /users/me`. Schema incompleto. Sin DTOs. Sin `PATCH`/`GET :id`. |
| `CoursesModule` | ❌ No existe | — |
| `ProgressModule` | ❌ No existe | — |
| `AiModule` | ❌ No existe | `@google/genai` tampoco está en `package.json`. |
| `AppModule` / `AppController` | ✅ | `GET /` devuelve `"Hola desde la api de Codespark"`. **No** está marcado `@Public()` → con el guard global responde **401**. |

**Historia de git relevante:** el primer commit traía un módulo `src/usuarios/`
(en español). El commit de auth (`23121d6`) lo **eliminó por completo** y creó
`src/users/` + `src/auth/` + `src/common/`. No quedan restos de `src/usuarios/`.
Sí quedan comentarios y nombres en español mezclados con inglés (aceptable, pero
conviene fijar una convención).

### 1.2 Endpoints existentes

| Endpoint | Método | Auth | ¿Compila? | ¿Funciona en runtime? | Test |
|---|---|---|---|---|---|
| `/` | GET | Requiere JWT (falta `@Public()`) | Sí | Devolvería 401 | e2e existe pero **FALLA** (ver §1.6) |
| `/auth/register` | POST | `@Public()` | Sí | No verificable (sin DB) | Ninguno |
| `/auth/login` | POST | `@Public()` | Sí | No verificable (sin DB) | Ninguno |
| `/users/me` | GET | JWT | Sí | No verificable (sin DB) | Ninguno |

Notas de calidad por endpoint:

- **`/auth/register`, `/auth/login`:** lógica correcta (bcrypt 10 rondas, JWT 7d,
  mensaje genérico de credenciales inválidas ✅). **Pero** la validación de DTO
  **no está activa** (ver §1.5 punto 1): hoy aceptan cualquier payload.
- **`/users/me`:** devuelve el documento Mongoose **completo**, incluido el hash
  de `password`. No hay `select: false` ni transform `toJSON`. **Debe arreglarse
  antes de conectar el mobile.**

### 1.3 Configuración de MongoDB Atlas — documentado vs real

**`CLAUDE.md` afirma:**
- URI directa de replica set (NO `mongodb+srv://`).
- Opción `family: 4` dentro de las opciones de `MongooseModule.forRoot()`.
- Nombre de la DB parseado de `appName` con fallback al subdominio del host.

**Realidad — [`src/app.module.ts:15`](src/app.module.ts:15):**
```ts
MongooseModule.forRoot(process.env.MONGO_URL)
```
- **Sin objeto de opciones.** No hay `family: 4`, ni `retryAttempts`/`retryDelay`
  personalizados, ni parseo de nombre de DB, ni manejo de `appName`.
- `family: 4` **no puede** ir en el query string de la URI para el driver de Node,
  así que si la config vive solo en `MONGO_URL` (shell), esa parte simplemente
  **no existe hoy**.

**Conclusión:** nada de la lógica de conexión documentada está en el código
versionado. O se planeó y no se commiteó, o vive parcialmente en el string
`MONGO_URL` del shell. **No se pudo verificar conexión real** porque no hay
`MONGO_URL` en este entorno.

**Acción requerida:** decidir si `family: 4` + opciones se necesitan de verdad
(problema de resolución SRV en ciertas redes). Si sí → implementarlas en `forRoot`.
Si no → corregir `CLAUDE.md`. En cualquier caso, compartir el string de conexión
(o acceso a Atlas) para poder validar end-to-end.

### 1.4 Variables de entorno — esperadas por el código vs documentadas

| Variable | Usada en | Documentada | Estado / riesgo |
|---|---|---|---|
| `MONGO_URL` | [`app.module.ts:15`](src/app.module.ts:15) | Sí (CLAUDE.md) | **Requerida. Ausente en este entorno.** Sin ella el arranque entra en reintentos infinitos de conexión. |
| `JWT_SECRET` | [`auth.module.ts:17`](src/auth/auth.module.ts:17), [`jwt.strategy.ts:16`](src/auth/strategies/jwt.strategy.ts:16) | **No** (no aparece en CLAUDE.md) | **Requerida.** Si falta, los tokens se firman/verifican con `undefined`: inseguro y frágil. Debería fallar ruidosamente al arranque. |
| `JWT_EXPIRES_IN` | — (hardcodeado `'7d'`) | No | Oportunidad de parametrizar. |
| `PORT` | — (hardcodeado `3000` en [`main.ts:6`](src/main.ts:6)) | No | Parametrizar antes de desplegar. |
| `GEMINI_API_KEY` | — (Fase 4, aún no) | Sí (checklist §3 del doc) | — |

- **No hay `.env.example`** ni documentación de qué exportar. Recomendado crear uno
  como contrato, aunque la política sea "solo variables de shell".
- **Contradicción:** `CLAUDE.md` dice "variables en el shell, no `.env`", pero
  `dotenv` es dependencia de **producción** y `dotenv.config()` se llama **3 veces**
  ([`app.module.ts:11`](src/app.module.ts:11), [`auth.module.ts:10`](src/auth/auth.module.ts:10),
  [`jwt.strategy.ts:8`](src/auth/strategies/jwt.strategy.ts:8)). Definir la política real
  y aplicarla (sugerencia: `@nestjs/config` con validación de esquema al arranque).

### 1.5 Bugs / deuda técnica / código muerto

1. **Sin `ValidationPipe` global.** [`main.ts`](src/main.ts) no registra
   `app.useGlobalPipes(new ValidationPipe(...))` y no hay `APP_PIPE`. → **Los
   decoradores `class-validator` de todos los DTOs no se aplican.** `register` y
   `login` aceptan cualquier cuerpo. Falta también `whitelist` / `forbidNonWhitelisted`.
   *Arreglo barato, impacto alto.*
2. **`GET /users/me` filtra el hash de `password`** (y a futuro campos sensibles).
   Sin `toJSON` transform en el schema ni `select: false` ni serialización.
3. **`main.ts` mínimo:** sin `ValidationPipe`, sin CORS, sin prefijo global
   (`/api`), sin `enableShutdownHooks`, puerto hardcodeado.
4. **`JwtAuthGuard.handleError()` es código muerto** ([`jwt-auth.guard.ts:24`](src/common/guards/jwt-auth.guard.ts:24)).
   El hook correcto de `AuthGuard` (`@nestjs/passport`) es
   `handleRequest(err, user, info)`, no `handleError()`. El mensaje
   "Token inválido o expirado" **nunca se emite**; se usa el `UnauthorizedException`
   por defecto.
5. **`dotenv.config()` llamado 3 veces** (ver §1.4).
6. **Test e2e roto** por 3 razones acumuladas (ver §1.6).
7. **`npm run lint` completamente roto.** [`.eslintrc.js`](.eslintrc.js) tiene
   `"prettier/prettier": [...]` como **propiedad top-level** de `module.exports`
   en vez de dentro de `rules`. ESLint 8.57 aborta:
   `Unexpected top-level property "prettier/prettier"`. **Nadie ha podido lintar
   el proyecto.**
8. **`jwt.strategy.validate()` consulta a Mongo en cada request autenticado**
   (busca el usuario por email). Aceptable en piloto; es un costo por petición.
   `@CurrentUser()` solo expone `{ userId, email }`, no el documento.
9. **Schema `User` ([`user.schema.ts`](src/users/schemas/user.schema.ts)):**
   - Define `enum Profession` pero el campo se declara `profession: string` y el
     enum **no se usa ni se valida** en ningún lado.
   - `lives` no tiene `min: 0` / `max: 5` a nivel schema.
   - Faltan campos que pide la Fase 1: `avatar`/emoji, `lastActivityDate`,
     `gender` (opcional / sensible).
10. **Versiones de dependencias desalineadas** (ver §1.7). Funciona hoy, cuidar en upgrades.
11. **README es el boilerplate de NestJS** — cero información del proyecto real.
12. **`app.service.getHello()` devuelve `"Hola desde la api de Codespark"`** pero
    el test e2e espera `"Hello World!"` (ver §1.6).

Búsqueda de `TODO`/`FIXME`/`HACK`/`console.log` en `src/`: **ninguno** (solo un
comentario informativo en `app.module.ts`).

### 1.6 Estado de tests y cobertura

| Suite | Archivos | Resultado |
|---|---|---|
| Unit (`*.spec.ts`) | **0** | `npm test` → "No tests found" |
| E2E (`*.e2e-spec.ts`) | 1 (`test/app.e2e-spec.ts`) | **FALLA** |
| Cobertura | — | **0%** |
| CI | — | **No hay** (`.github/` no existe) |

El e2e (`GET /` → 200 `"Hello World!"`) falla por **tres** motivos acumulados:
1. El guard global JWT responde **401** (falta `@Public()` en `AppController`).
2. `AppModule` intenta conectar a Mongo al arrancar y no hay `MONGO_URL` →
   reintentos / timeout (`MongooseError: uri ... got "undefined"`).
3. Aun pasando lo anterior, el string esperado (`"Hello World!"`) ya no coincide
   con lo que devuelve el servicio.

### 1.7 Dependencias y versiones

- **Node** `v20.19.0` · **npm** `10.8.2` (npm sugiere 12.x; no urgente).
- **NestJS core / common / platform-express:** `10.4.22`.
- **`@nestjs/jwt` `11.0.2`, `@nestjs/mongoose` `11.0.4`, `@nestjs/passport` `11.0.5`**
  → majors **por delante** del core 10. Combinación no estándar; funciona pero
  vigilar en upgrades.
- **Mongoose** `9.5.0` · **TypeScript** `5.9.3` (vía CLI) / `^5.1.3` en `package.json`.
- **`tsconfig.json`:** `strict` **desactivado** (`strictNullChecks: false`,
  `noImplicitAny: false`, etc.). Más permisivo para juniors, pero deja pasar bugs
  de null/any. Decisión consciente a tomar.
- **`npm audit`:** **32 vulnerabilidades (4 low, 13 moderate, 15 high)**. Todas en
  cadenas de **tooling de desarrollo** (`@nestjs/cli` → `webpack`;
  `inquirer` → `external-editor` → `tmp`; `eslint` 8.57 EOL). **Ninguna en el
  runtime de producción.** `npm audit fix` (sin `--force`) las resuelve.

---

## 2. Mobile

- **No existe ningún artefacto de FlutterFlow ni Flutter en el repo.** Búsqueda de
  `*.dart`, `pubspec.yaml`, `*.fdb`, `flutterflow*`, y de carpetas
  `mobile/` / `flutter/` / `app/`: **0 resultados**.
- No hay export que sirva ni siquiera de **referencia visual**. El diseño vive
  solo en FlutterFlow y en los PDFs (fuera del repo).
- **Confirmado: el proyecto Flutter nativo se inicia desde cero.** No hay base de
  código previa que migrar ni pantallas exportadas. Esto implica que el trabajo de
  UI que antes se asumía "resuelto por FlutterFlow" ahora es parte del alcance.

---

## 3. General

### 3.1 Estructura de carpetas

Hoy: **repo plano de backend en la raíz** (`src/`, `test/`, configs de Nest). No es
monorepo. No hay convención para el mobile.

**Propuesta (2 opciones):**

**Opción A — Dos repos separados (recomendada).**
`codespark_backend` (este) + `codespark_mobile` nuevo.
- *Pros:* cada uno con su toolchain (npm vs pub), CI independiente, sin tooling de
  monorepo, menos ruido para un equipo mixto.
- *Contras:* coordinar el contrato de API entre repos a mano. Mitigación: versionar
  un `openapi.json` o un `API.md` en el backend.

**Opción B — Monorepo con `/backend` y `/mobile` en la raíz.**
- *Pros:* PRs atómicos front+back, un solo lugar.
- *Contras:* hay que mover el backend actual a `/backend` (ajustar rutas y CI); los
  workspaces de JS no ayudan a Dart, así que el beneficio real es solo "una
  carpeta". Dos toolchains + dos README en un repo puede confundir a los juniors.

**Recomendación:** Opción A. Migrar a monorepo después es barato si hiciera falta.

### 3.2 README, scripts, `.gitignore`

- **README:** boilerplate de NestJS, sin valor. Reemplazar por: qué es el proyecto,
  requisitos (Node 20), instalación (`npm ci`), variables a exportar, cómo correr
  (`npm run start:dev`), cómo probar.
- **Scripts (`package.json`):** los estándar de Nest (`start`, `start:dev`,
  `build`, `test`, `test:e2e`, `lint`, `format`). **`lint` está roto** (§1.5 p.7).
  **No hay script `seed`** (lo necesitará la Fase 2).
- **`.gitignore`:** correcto y completo (`dist`, `node_modules`, `.env*`,
  `coverage`, IDE). Bien.

### 3.3 Riesgos y bloqueadores para llegar a un MVP funcional

| # | Sev. | Riesgo | Acción |
|---|---|---|---|
| 1 | 🔴 BLOQUEADOR | Sin `MONGO_URL` accesible ni credenciales de Atlas documentadas → no se puede levantar el backend ni correr e2e con DB; nadie valida nada end-to-end. | Compartir el string de conexión / acceso a Atlas y aclarar la historia de `family:4`. |
| 2 | 🔴 ALTO | `JWT_SECRET` sin definir ni documentar → si falta, la auth "funciona" firmando con `undefined`. | Documentar + validar al arranque (fallo ruidoso). |
| 3 | 🔴 ALTO | Sin `ValidationPipe` → toda la API acepta payloads arbitrarios. | Registrar `ValidationPipe` global con `whitelist`. Barato. |
| 4 | 🔴 ALTO | `GET /users/me` expone el hash de `password`. | `toJSON` transform / `select: false` antes de conectar el mobile. |
| 5 | 🟠 MEDIO | `lint` roto + 0 tests + sin CI → equipo junior sin red de seguridad, regresiones silenciosas. | Arreglar `.eslintrc.js`, añadir tests mínimos, CI básico. |
| 6 | 🟠 MEDIO | Contradicción `dotenv` vs "solo shell". | Fijar política; sugerido `@nestjs/config` con validación de env. |
| 7 | 🟠 MEDIO | e2e roto se ignora → falsa señal. | Arreglar o `skip` con TODO explícito. |
| 8 | 🟡 BAJO | Versiones desalineadas + 32 vulnerabilidades (solo dev). | `npm audit fix` y pasada de alineación cuando haya margen. |
| 9 | 🟡 PROCESO | FlutterFlow no es versionable; al ir a Flutter nativo desde cero, el trabajo de UI entra al alcance. | Planificar tiempo de UI en las fases mobile. |

---

## 4. Recomendación de arquitectura para Flutter (2 opciones, sin decidir)

Contexto: equipo mixto (tú el más senior, resto junior / estudiantes). Prioridad
declarada: **simplicidad y curva de aprendizaje baja > "lo más moderno"**.

Elementos comunes a ambas opciones:
- **HTTP:** `dio` + un interceptor que inyecta el `Bearer` token.
- **Token:** `flutter_secure_storage`.
- **Navegación:** `go_router` (rutas declarativas, deep links) en ambos casos.
- **Modelos:** `freezed` + `json_serializable`, o mapeo a mano con `dart:convert`
  si `freezed` se siente pesado para el equipo (micro-decisión aparte).
- **Estructura de carpetas por *features*** (igual en ambas opciones):
  ```
  lib/
    core/        # theme, constantes, cliente http, router
    features/
      auth/      # data/ + ui/  (o data/ domain/ presentation/ si se quiere más capa)
      courses/
      progress/
      profile/
    shared/      # widgets reutilizables: XpBar, LivesIndicator, StreakBadge...
  ```

### Opción 1 — Riverpod + `go_router`

- **Estado:** `flutter_riverpod`. Providers para sesión, progreso, curso actual.
  `AsyncValue` maneja `loading` / `error` / `data` sin banderas manuales.
- **Pros:** estándar de facto actual, muchísima documentación y ejemplos;
  `AsyncValue` elimina el manejo repetitivo de estados de carga; testeable;
  escala bien a las 4 fases; seguro en tiempo de compilación.
- **Contras:** el modelo `provider` / `ref` / `watch` tiene curva (un junior
  necesita ~1 semana para soltarse); hay varias formas de hacer lo mismo
  (`StateProvider`, `NotifierProvider`, ...) → hay que **imponer una convención
  por escrito**.

### Opción 2 — `provider` + `ChangeNotifier` + `go_router`

- **Estado:** paquete `provider` con clases `ChangeNotifier` (`AuthModel`,
  `ProgressModel`, `CourseModel`) y `notifyListeners()` manual.
- **Pros:** modelo mental mínimo — "una clase con campos, llamas
  `notifyListeners()`, la UI se reconstruye". Es lo que enseña el tutorial oficial
  de state management de Flutter; un estudiante lo entiende en una tarde. Menos magia.
- **Contras:** el manejo de `loading` / `error` es manual (banderas en cada modelo)
  → más código repetitivo y más fácil olvidar un estado; menos cubierto por
  tutoriales nuevos; escala peor si el estado se vuelve muy interdependiente (para
  4 features aisladas, aguanta bien).

### Descartado para este equipo/piloto

**BLoC:** el más estructurado y testeable, pero la curva (events, states, streams,
boilerplate) es la más alta y no se compensa en un MVP.

### Lectura

- Si vas a hacer code review de todo y puedes sostener 1–2 h enseñando Riverpod →
  **Opción 1** deja mejor base a mediano plazo.
- Si el equipo va a trabajar bastante autónomo desde el día 1 → **Opción 2**
  minimiza el riesgo de que se traben.

Decisión pendiente tuya.

---

## 5. Orden de trabajo propuesto (revisado)

El documento propone **Users → Courses → Progress → AI**. Con lo encontrado,
sugiero **insertar una Fase 0** y mantener el resto del orden (las dependencias de
datos lo justifican: Progress necesita Courses; AI necesita la profesión del User y
el % de acierto de Progress).

### Fase 0 — Estabilización (nueva; ~½ día; previa a todo)

- Arreglar [`.eslintrc.js`](.eslintrc.js) (mover `prettier/prettier` dentro de
  `rules`) → `npm run lint` vuelve a correr.
- `ValidationPipe` global (`whitelist`) + `PORT` desde env + CORS en
  [`main.ts`](src/main.ts).
- Ocultar `password` y campos sensibles en las respuestas (`toJSON` transform en el
  schema o serialización con `class-transformer`).
- Política de env: `@nestjs/config` con validación de esquema al arranque; fallo
  ruidoso si falta `MONGO_URL` o `JWT_SECRET`. Crear `.env.example`.
- Arreglar o marcar `skip` el e2e roto; `@Public()` en `GET /` (o eliminarlo).
- Documentar la verdad sobre la conexión a Mongo: implementar `family: 4` +
  opciones en `forRoot` si de verdad se necesita, o corregir `CLAUDE.md`.
- Reescribir `README.md`.
- (Opcional) `npm audit fix`.

*Sin esto, cada fase siguiente construye sobre arena y el equipo junior trabaja sin
lint ni tests.*

### Fase 1 — `UsersModule` (según el documento)

Completar el schema (`avatar`, `lastActivityDate`, `gender` opcional/sensible,
`min/max` en `lives`), DTOs con `class-validator`, `PATCH /users/me`,
`GET /users/:id` con proyección pública (sin campos sensibles). Reutiliza el
`toJSON` de la Fase 0.

### Fase 2 — `CoursesModule` (según el documento)

Schemas `Level` / `Module` / `Exercise`, endpoints con estado de bloqueo según el
progreso del usuario, y **seed script** (`npm run seed`). Requiere el contenido del
PDF de diseño de niveles.

### Fase 3 — `ProgressModule` (según el documento)

XP, rachas diarias (bonos día 1/7/30), vidas (−1 por fallo, +1 cada 4 h, tope 5),
badges. **Decidir contigo si "ligas" entran al piloto** (recomendación: **no** para
el MVP). Endpoint de intento de ejercicio + endpoint de estadísticas agregadas.

### Fase 4 — `AiModule` (según el documento)

`@google/genai`, `gemini-2.5-flash`, 3 funciones (personalización de enunciado,
pistas progresivas, sugerencia de dificultad), system prompts como constantes
versionadas en archivo aparte, fallback silencioso al contenido genérico,
rate-limit / cache por usuario-sesión. Requiere `GEMINI_API_KEY` en el shell
(checklist §3 del documento).

### En paralelo a las Fases 2–4

Arranque del repo `codespark_mobile` (Flutter) con la arquitectura elegida y la
pantalla de autenticación contra los endpoints ya existentes.

---

**Cambio de prioridad principal vs. el documento:** insertar la **Fase 0**. El
orden Users → Courses → Progress → AI se mantiene.

**Espero tu confirmación antes de empezar la Fase 1** (o la Fase 0, si la apruebas).
