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

## Estado actual (Fase inicial)

Hecho: scaffold, tema, `BaseNotifier`, capa de red (dio + JWT + secure
storage), splash, `go_router` (splash → login/registro → home), pantallas de
auth (UI, sin conectar) y shell de `home` con bottom nav.

Siguiente: AuthModel (conectar login/registro real), luego CourseModel /
ProgressModel / ProfileModel y sus pantallas (niveles, ejercicio, perfil)
según los mockups.
