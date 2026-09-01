import 'package:dio/dio.dart';

import '../../core/env.dart';
import 'api_exception.dart';
import 'auth_interceptor.dart';
import 'token_storage.dart';

/// Punto único de acceso HTTP al backend NestJS. Envuelve un [Dio] configurado
/// con baseUrl, timeouts, el [AuthInterceptor] y normalización de errores a
/// [ApiException].
class ApiClient {
  ApiClient({
    required TokenStorage tokens,
    void Function()? onUnauthorized,
    Dio? dio,
  }) : _dio = dio ?? Dio() {
    _dio.options
      ..baseUrl = Env.apiBaseUrl
      ..connectTimeout = const Duration(seconds: 10)
      ..receiveTimeout = const Duration(seconds: 15)
      ..contentType = Headers.jsonContentType
      ..validateStatus = (status) => status != null && status < 400;

    _dio.interceptors.add(
      AuthInterceptor(tokens, onUnauthorized: onUnauthorized),
    );
  }

  final Dio _dio;

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, dynamic>? query,
  }) async {
    return _unwrap(() => _dio.get(path, queryParameters: query));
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
