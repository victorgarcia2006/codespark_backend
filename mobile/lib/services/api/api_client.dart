import 'package:dio/dio.dart';

import '../../core/env.dart';
import 'api_exception.dart';
import 'auth_interceptor.dart';
import 'token_storage.dart';

/// Punto único de acceso HTTP al backend NestJS. Envuelve un [Dio] configurado
/// con baseUrl, timeouts, el [AuthInterceptor] y normalización de errores a
/// [ApiException].
class ApiClient {
  ApiClient({required TokenStorage tokens, Dio? dio}) : _dio = dio ?? Dio() {
    _dio.options
      ..baseUrl = Env.apiBaseUrl
      ..connectTimeout = const Duration(seconds: 10)
      ..receiveTimeout = const Duration(seconds: 15)
      ..contentType = Headers.jsonContentType
      ..validateStatus = (status) => status != null && status < 400;

    _dio.interceptors.add(
      AuthInterceptor(tokens, onUnauthorized: () => onUnauthorized?.call()),
    );
  }

  final Dio _dio;

  /// Se invoca cuando el backend responde 401 en una petición autenticada.
  /// Se asigna después de construir el cliente (lo pone AuthModel para forzar
  /// logout), evitando la dependencia circular cliente ⇄ modelo de sesión.
  void Function()? onUnauthorized;

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, dynamic>? query,
  }) async {
    return _unwrap(() => _dio.get(path, queryParameters: query));
  }

  /// GET que devuelve un arreglo JSON (p. ej. `/courses/levels`).
  Future<List<dynamic>> getList(
    String path, {
    Map<String, dynamic>? query,
  }) async {
    try {
      final res = await _dio.get(path, queryParameters: query);
      final data = res.data;
      if (data is List) return data;
      if (data is Map && data['data'] is List) return data['data'] as List;
      return const [];
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }

  Future<Map<String, dynamic>> post(String path, {Object? body}) async {
    return _unwrap(() => _dio.post(path, data: body));
  }

  Future<Map<String, dynamic>> patch(String path, {Object? body}) async {
    return _unwrap(() => _dio.patch(path, data: body));
  }

  Future<Map<String, dynamic>> _unwrap(
    Future<Response<dynamic>> Function() request,
  ) async {
    try {
      final res = await request();
      final data = res.data;
      if (data is Map<String, dynamic>) return data;
      if (data == null || data == '') return const {};
      return {'data': data};
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }
}
