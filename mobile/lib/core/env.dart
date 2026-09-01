/// Configuración de entorno de la app.
///
/// Por defecto apunta al backend de producción en Railway. Para desarrollo
/// local se sobrescribe al compilar (el emulador de Android alcanza el
/// `localhost` del host como `10.0.2.2`):
///
/// ```
/// flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000
/// ```
abstract final class Env {
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://codesparkbackend-production.up.railway.app',
  );
}
