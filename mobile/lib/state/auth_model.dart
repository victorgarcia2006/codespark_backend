import '../core/base_notifier.dart';
import '../models/user_profile.dart';
import '../services/api/auth_api.dart';
import '../services/api/token_storage.dart';
import '../services/api/users_api.dart';

/// Estado de sesión. Fuente de verdad para el `redirect` de go_router.
///
/// - `isReady` false → mostrar splash (aún resolviendo si hay sesión).
/// - `isAuthenticated` → hay token válido y perfil cargado.
class AuthModel extends BaseNotifier {
  AuthModel({
    required AuthApi authApi,
    required UsersApi usersApi,
    required TokenStorage tokens,
  })  : _authApi = authApi,
        _usersApi = usersApi,
        _tokens = tokens;

  final AuthApi _authApi;
  final UsersApi _usersApi;
  final TokenStorage _tokens;

  UserProfile? _user;
  bool _ready = false;
  bool _sessionExpired = false;

  UserProfile? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get isReady => _ready;
  bool get sessionExpired => _sessionExpired;

  /// Al arrancar la app: si hay token guardado, intenta cargar el perfil.
  Future<void> bootstrap() async {
    final token = await _tokens.read();
    if (token != null && token.isNotEmpty) {
      try {
        _user = await _usersApi.getMe();
      } catch (_) {
        await _tokens.clear();
        _user = null;
      }
    }
    _ready = true;
    notifyListeners();
  }

  Future<bool> login(String email, String password) async {
    _sessionExpired = false;
    final ok = await run(() async {
      final result = await _authApi.login(email: email, password: password);
      await _tokens.write(result.token);
      _user = await _usersApi.getMe();
      return true;
    });
    if (ok == true) notifyListeners();
    return ok ?? false;
  }

  Future<bool> register({
    required String name,
    required String email,
    required String password,
    required String profession,
  }) async {
    _sessionExpired = false;
    final ok = await run(() async {
      final result = await _authApi.register(
        name: name,
        email: email,
        password: password,
        profession: profession,
      );
      await _tokens.write(result.token);
      _user = await _usersApi.getMe();
      return true;
    });
    if (ok == true) notifyListeners();
    return ok ?? false;
  }

  Future<void> logout() async {
    await _tokens.clear();
    _user = null;
    _sessionExpired = false;
    setIdle();
    notifyListeners();
  }

  /// Llamado por el interceptor cuando el backend responde 401.
  void forceLogout() {
    if (_user == null) return;
    _user = null;
    _sessionExpired = true;
    _tokens.clear();
    notifyListeners();
  }

  /// Refresca el perfil desde `/users/me` (tras editar el perfil, etc.).
  Future<void> refreshUser() async {
    if (_user == null) return;
    try {
      _user = await _usersApi.getMe();
      notifyListeners();
    } catch (_) {
      // silencioso: si falla, se conserva el perfil actual.
    }
  }
}
