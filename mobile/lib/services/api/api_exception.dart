import 'package:dio/dio.dart';

import '../../core/app_exception.dart';

/// Error de red o de backend ya traducido a un mensaje en español apto para UI.
class ApiException implements AppException {
  ApiException(this.message, {this.statusCode, this.isNetworkError = false});

  @override
  final String message;
  final int? statusCode;
  final bool isNetworkError;

  bool get isUnauthorized => statusCode == 401;

  /// Construye una [ApiException] a partir de un [DioException], extrayendo el
  /// `message` que devuelve el backend NestJS cuando existe.
  factory ApiException.fromDio(DioException error) {
    switch (error.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.transformTimeout:
        return ApiException(
          'La conexión tardó demasiado. Inténtalo de nuevo.',
          isNetworkError: true,
        );
      case DioExceptionType.connectionError:
        return ApiException(
          'No pudimos conectar con el servidor. Revisa tu conexión.',
          isNetworkError: true,
        );
      case DioExceptionType.badCertificate:
        return ApiException('Error de certificado del servidor.');
      case DioExceptionType.cancel:
        return ApiException('Solicitud cancelada.');
      case DioExceptionType.badResponse:
      case DioExceptionType.unknown:
        final status = error.response?.statusCode;
        return ApiException(
          _extractMessage(error.response?.data) ?? _defaultForStatus(status),
          statusCode: status,
        );
    }
  }

  static String? _extractMessage(dynamic data) {
    if (data is Map) {
      final msg = data['message'];
      if (msg is String && msg.isNotEmpty) return msg;
      // class-validator devuelve message como lista de strings.
      if (msg is List && msg.isNotEmpty) return msg.first.toString();
    }
    return null;
  }

  static String _defaultForStatus(int? status) {
    switch (status) {
      case 400:
        return 'Datos inválidos.';
      case 401:
        return 'Tu sesión expiró. Inicia sesión de nuevo.';
      case 403:
        return 'No tienes permiso para esta acción.';
      case 404:
        return 'No encontramos lo que buscabas.';
      case 409:
        return 'Ese registro ya existe.';
      case 429:
        return 'Demasiadas solicitudes. Espera un momento.';
      default:
        if (status != null && status >= 500) {
          return 'El servidor tuvo un problema. Inténtalo más tarde.';
        }
        return 'Algo salió mal. Inténtalo de nuevo.';
    }
  }

  @override
  String toString() => 'ApiException($statusCode): $message';
}
