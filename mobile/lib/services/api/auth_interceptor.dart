import 'package:dio/dio.dart';

import 'token_storage.dart';

/// Adjunta el `Authorization: Bearer <jwt>` a las peticiones autenticadas y
/// reacciona a un 401 limpiando el token y avisando a la app (para redirigir a
/// login).
class AuthInterceptor extends Interceptor {
  AuthInterceptor(this._tokens, {this.onUnauthorized});

  final TokenStorage _tokens;

  /// Se llama una vez cuando el backend responde 401 en una petición
  /// autenticada. La capa de sesión lo usa para cerrar sesión y navegar.
  final void Function()? onUnauthorized;

  /// Rutas del backend que NO llevan token.
  static const _publicPaths = {'/auth/login', '/auth/register'};

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final isPublic = _publicPaths.any((p) => options.path.startsWith(p));
    if (!isPublic) {
      final token = await _tokens.read();
      if (token != null && token.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $token';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final isPublic =
        _publicPaths.any((p) => err.requestOptions.path.startsWith(p));
    if (err.response?.statusCode == 401 && !isPublic) {
      await _tokens.clear();
      onUnauthorized?.call();
    }
    handler.next(err);
  }
}
