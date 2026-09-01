import 'package:flutter/foundation.dart';

import 'app_exception.dart';

/// Estado de una operación asíncrona de un feature.
enum ViewStatus { idle, loading, success, error }

/// Base de todos los `ChangeNotifier` de features (AuthModel, CourseModel,
/// ProgressModel, ProfileModel...). Centraliza el manejo de loading/error para
/// que las pantallas lo consuman siempre igual:
///
/// ```dart
/// if (model.isLoading) return const CircularProgressIndicator();
/// if (model.hasError) return ErrorView(model.errorMessage!, onRetry: ...);
/// ```
///
/// Los métodos del modelo envuelven su trabajo en [run]:
///
/// ```dart
/// Future<void> load() => run(() async {
///   _levels = await _api.fetchLevels();
/// });
/// ```
abstract class BaseNotifier extends ChangeNotifier {
  ViewStatus _status = ViewStatus.idle;
  String? _errorMessage;
  bool _disposed = false;

  ViewStatus get status => _status;
  bool get isLoading => _status == ViewStatus.loading;
  bool get hasError => _status == ViewStatus.error;
  bool get isIdle => _status == ViewStatus.idle;
  String? get errorMessage => _errorMessage;

  /// Mensaje genérico cuando el error no trae uno propio. Se puede sobrescribir
  /// por feature.
  @protected
  String get genericErrorMessage =>
      'Algo salió mal. Revisa tu conexión e inténtalo de nuevo.';

  /// Ejecuta [action] gestionando el ciclo loading → success | error.
  ///
  /// Devuelve el resultado de [action], o `null` si lanzó. Si [silent] es true
  /// no marca `loading` (útil para refrescos en segundo plano).
  @protected
  Future<T?> run<T>(
    Future<T> Function() action, {
    bool silent = false,
  }) async {
    _errorMessage = null;
    if (!silent) {
      _status = ViewStatus.loading;
      _safeNotify();
    }
    try {
      final result = await action();
      _status = ViewStatus.success;
      _safeNotify();
      return result;
    } catch (error, stackTrace) {
      _errorMessage =
          error is AppException ? error.message : genericErrorMessage;
      _status = ViewStatus.error;
      if (kDebugMode) {
        debugPrint('$runtimeType error: $error\n$stackTrace');
      }
      _safeNotify();
      return null;
    }
  }

  /// Limpia el error y vuelve a `idle` (p. ej. al reintentar o cerrar un banner).
  void clearError() {
    if (_status != ViewStatus.error) return;
    _status = ViewStatus.idle;
    _errorMessage = null;
    _safeNotify();
  }

  @protected
  void setIdle() {
    _status = ViewStatus.idle;
    _errorMessage = null;
    _safeNotify();
  }

  void _safeNotify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
