/// Configuración de entorno de la app.
///
/// El backend NestJS corre por defecto en el puerto 3000. Desde el emulador de
/// Android, `localhost` del host se alcanza como `10.0.2.2`. Se puede
/// sobrescribir al compilar:
///
/// ```
/// flutter run --dart-define=API_BASE_URL=https://api.codespark.example
/// ```
abstract final class Env {
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:3000',
  );
}
