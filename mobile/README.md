# CodeSpark — App móvil (Flutter)

App móvil del proyecto CodeSpark. Vive en `mobile/` dentro del monorepo; el
backend NestJS está en la raíz del repo.

## Requisitos

- Flutter 3.29.x (Dart 3.7.x)
- Android SDK + un emulador/dispositivo (o Xcode para iOS)
- El backend corriendo (`npm run start:dev` en la raíz) para las pantallas
  autenticadas

## Correr

```bash
cd mobile
flutter pub get
flutter run
```

Base URL del backend: por defecto el de producción en Railway
(`https://codesparkbackend-production.up.railway.app`). Para desarrollo local
contra un backend en el puerto 3000 (el emulador de Android alcanza el
`localhost` del host como `10.0.2.2`):

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

## Estructura

```
lib/
  main.dart              # entrypoint
  app.dart               # CodeSparkApp: MultiProvider + MaterialApp.router
  core/
    base_notifier.dart   # base de todos los ChangeNotifier (loading/error)
    app_exception.dart   # contrato de error mostrable
    router.dart          # go_router
    env.dart             # API_BASE_URL
  theme/
    app_colors.dart      # design tokens (paleta IPN, dorado, etc.)
    app_spacing.dart     # escala de espaciado y radios
    app_theme.dart       # ThemeData central
  services/api/
    api_client.dart      # Dio configurado
    auth_interceptor.dart# adjunta el JWT, maneja 401
    token_storage.dart   # JWT en flutter_secure_storage
    api_exception.dart   # DioException -> mensaje en español
    auth_api.dart        # /auth/register, /auth/login
  models/                # AuthUser, AuthResult, ...
  screens/               # splash, auth (login/register), home
  widgets/               # CodeSparkMark (logo)
```

## Gestión de estado

`provider` + `ChangeNotifier`, un modelo por feature (AuthModel, CourseModel,
ProgressModel, ProfileModel). Todos extienden `BaseNotifier` (`core/`), que
expone `isLoading` / `hasError` / `errorMessage` y un helper `run()` para
envolver operaciones asíncronas. Ver `CLAUDE.md` de esta carpeta.

## Tests

```bash
flutter test
flutter analyze
```
