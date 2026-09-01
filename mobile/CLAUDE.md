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

## Motor adaptativo en la pantalla de ejercicio (Fase 7)

- **Enunciado personalizado**: al cargar el ejercicio se pide
  `GET /ai/exercises/:id/personalized-statement` en segundo plano. El genérico
  se ve de inmediato; si llega `personalized: true` se sustituye y aparece el
  panel ámbar "Adaptado a tu profesión" (`AiPanel`). Si falla o degrada, no
  pasa nada visible.
- **Pistas progresivas**: botón "¿Atorado? Pedir una pista" →
  `GET /ai/exercises/:id/hint?level=1..3`. Cada pista se acumula en un
  `AiPanel` ("Pista N de 3"); spinner solo en el botón, nunca a pantalla
  completa. Si el backend devolvió el fallback, el panel muestra la nota
  discreta "Contenido de apoyo (IA no disponible ahora)" — sin error crudo.
- **Logros**: pestaña "Logros" (`AchievementsView`) lista las insignias de
  `/progress/me` con categoría y XP; estado vacío cuando no hay ninguna.

## Iconografía y tree-shaking

`material_symbols_icons` + `--tree-shake-icons` (release) deja fuera algunos
glifos de forma no determinista (`favorite`, a veces `local_fire_department`).
Los iconos **críticos de gamificación** (corazones, racha, insignias) usan
`Icons.*` (Material Icons, siempre en el bundle). El resto sigue con
`Symbols.*`. Alternativa global: `flutter build ... --no-tree-shake-icons`.

### Icono de launcher (Android)

Generado con `flutter_launcher_icons` (dev dep) desde `flutter_launcher_icons.yaml`:
- Fuentes: `../design/icon/icon_legacy.png` (cuadrado a sangre) y
  `../design/icon/icon_foreground.png` (transparente, ya centrado en la zona
  segura — **no reescalar**).
- Adaptativo: fondo `#682138` (guinda IPN) + esa marca.
- Se editó `mipmap-anydpi-v26/ic_launcher.xml` para quitar el `inset` del 16%
  que mete la herramienta por defecto (la imagen ya viene lista).
- Regenerar: `cd mobile && dart run flutter_launcher_icons`.
- `android:label="CodeSpark"` en el manifest (nombre bajo el icono).

## Estado actual (Fase 7)

Hecho: todo lo anterior + enunciado personalizado por IA, pistas progresivas
1/2/3 con manejo explícito del fallback, pantalla de logros, y refresco de
datos al cambiar de pestaña / volver de un ejercicio.

Notas:
- El seed (Fase 2) no tiene ejercicios `multiple_choice` (26, todos
  `guided_code`/`level_project`); la ruta MC está implementada y con tests.
- El default de `GEMINI_MODEL` en el backend ya es `gemini-3.6-flash`
  (2.5-flash y 2.0-flash devuelven 404 para API keys nuevas).
