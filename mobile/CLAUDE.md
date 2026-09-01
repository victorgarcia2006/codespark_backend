# CodeSpark móvil — Contexto para Claude Code

App Flutter en `mobile/` del monorepo. El backend NestJS (contrato de API) está
en la raíz; ver `../CLAUDE.md`.

## Stack y decisiones

- Flutter 3.29 / Dart 3.7. Application ID `com.codespark.app` (el namespace
  Kotlin quedó como `com.codespark.codespark`, solo interno).
- **Estado: `provider` + `ChangeNotifier`**, un modelo por feature (AuthModel,
  CourseModel, ProgressModel, ProfileModel). Se eligió sobre Riverpod/BLoC por
  curva de aprendizaje baja para un equipo mixto.
- Navegación: `go_router`. HTTP: `dio`. Token: `flutter_secure_storage`.
- Iconografía: **Material Symbols** (`material_symbols_icons`, clase `Symbols`).
  Nunca emojis en la UI. El logo (`</>` + chispa) es un `CustomPainter`
  (`widgets/codespark_mark.dart`), no un icono.

## Reglas

- **Todo `ChangeNotifier` de feature extiende `BaseNotifier`** (`core/base_notifier.dart`)
  y envuelve su trabajo asíncrono en `run(() async { ... })`. Las pantallas
  leen `isLoading` / `hasError` / `errorMessage`, no reinventan banderas.
- **Colores y tipografía salen del tema** (`theme/`). Prohibido `Color(0x...)`
  suelto en widgets; si el tema no lo cubre (gradientes), usar los tokens de
  `AppColors`.
- Los errores mostrables implementan `AppException` (`core/`); `ApiException`
  ya lo hace y traduce `DioException` a español.
- Rutas públicas del backend (sin token): `/auth/login`, `/auth/register`.
  El `AuthInterceptor` adjunta el JWT al resto y, ante un 401, borra el token
  y dispara `onUnauthorized` (la app navega a `/login`).

## Design tokens (fuente: `../design/reference/*.html`, bloque "Paleta IPN")

| Token | Hex | Uso |
|---|---|---|
| `guinda` | `#682138` | color primario, marca |
| `guindaMedio` | `#8B2E4D` | fin del gradiente institucional |
| `rosa` | `#B85C7A` | acentos, bordes activos |
| `rosaSuave` | `#E5D5DB` | bordes de input, divisores |
| `oro` → `oroProfundo` | `#FFD700` → `#FFA500` | XP, chispa, gamificación |
| `naranjaAcento` | `#FF6B35` | destellos de la chispa |
| `fondo` / `superficieSuave` | `#F8F4F6` / `#F9F6F7` | fondos |
| `codeBg` | `#2D1B23` | editor de código |
| nivel 1..4 | `#4CAF50` `#2196F3` `#FF9800` `#9C27B0` | acento por nivel del currículum |

Radios: card 20, botón 15, chip 12, sheet 30. Padding de pantalla 20.
Gradiente `guindaGradient` (135°) para headers, botón primario y tarjeta de
perfil; `oroGradient` para XP/chispa.

Los mockups **no** cubren login/registro ni la UI de pistas: para esas
pantallas se usa este mismo sistema de diseño.

## Arquitectura

- `lib/models/` — DTOs inmutables con `fromJson` (UserProfile, ProgressStats,
  Level, Exercise/ModuleDetail, AttemptResult, CodeEvaluation).
- `lib/services/api/` — un cliente por dominio sobre `ApiClient` (dio):
  `AuthApi`, `UsersApi`, `CoursesApi`, `ProgressApi`, `AiApi`. `ApiClient`
  normaliza errores a `ApiException` y expone `onUnauthorized` (lo asigna
  `AuthModel` para forzar logout en 401).
- `lib/state/` — un `ChangeNotifier` por feature, todos `extends BaseNotifier`:
  - `AuthModel` — sesión: `bootstrap()`, `login/register/logout`,
    `forceLogout` (401), `isReady`/`isAuthenticated`. Es el
    `refreshListenable` del router.
  - `ProfileModel` — `/progress/me` + edición de perfil (`PATCH /users/me`).
  - `CourseModel` — niveles y carga de módulo/ejercicio.
  - `ProgressModel` — vidas/racha/XP en vivo; `submitAttempt()` hace
    `POST /progress/attempts` y refresca el estado compartido.
- `lib/core/router.dart` — `redirect` reactivo: sin sesión → `/login`;
  con sesión → fuera de splash/login/register. El splash solo se ve mientras
  `AuthModel.bootstrap()` resuelve.

## Flujo de un intento (pantalla de ejercicio)

1. `guided_code`: el código va a `POST /ai/exercises/:id/evaluate`
   (`AiApi.evaluate`) → `{correct, feedback, source}`. `multiple_choice`:
   comparación local contra `choices[i].correct` (el backend incluye el flag).
2. Con ese `correct`, `ProgressModel.submitAttempt` llama
   `POST /progress/attempts` (contrato intacto) → `AttemptResult`.
3. Se muestra la retroalimentación + XP ganado + insignias nuevas y se
   actualizan corazones/racha en la barra superior.

Sin UI de ligas (fuera del MVP).

## Estado actual (Fase 6)

Hecho: todo lo anterior + login/registro/logout reales, redirect por sesión,
pantalla de perfil (datos, XP, racha, vidas, edición), niveles con
bloqueo/avance, y flujo de ejercicio guided_code / multiple_choice de punta a
punta contra el backend.

Nota: el seed del currículum (Fase 2) no tiene ejercicios `multiple_choice`
(26 ejercicios, todos `guided_code`/`level_project`). La ruta MC está
implementada y con tests unitarios; falta contenido MC en el seed para
probarla en dispositivo.

Siguiente: personalización de enunciado por IA
(`GET /ai/exercises/:id/personalized-statement`), pistas progresivas
(`/hint`), y pulido visual contra los mockups.
