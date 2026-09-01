import '../core/base_notifier.dart';
import '../models/progress_stats.dart';
import '../services/api/progress_api.dart';
import '../services/api/users_api.dart';
import 'auth_model.dart';

/// Pantalla de perfil: combina el usuario (vía [AuthModel]) con sus
/// estadísticas agregadas (`/progress/me`) y edita el perfil (`PATCH /users/me`).
class ProfileModel extends BaseNotifier {
  ProfileModel({
    required UsersApi usersApi,
    required ProgressApi progressApi,
    required AuthModel auth,
  })  : _usersApi = usersApi,
        _progressApi = progressApi,
        _auth = auth;

  final UsersApi _usersApi;
  final ProgressApi _progressApi;
  final AuthModel _auth;

  ProgressStats? _stats;
  ProgressStats? get stats => _stats;

  Future<void> load() async {
    final result = await run(() async {
      await _auth.refreshUser();
      return _progressApi.getStats();
    });
    if (result != null) {
      _stats = result;
      notifyListeners();
    }
  }

  Future<bool> save({
    String? name,
    String? profession,
    String? avatar,
    String? gender,
  }) async {
    final ok = await run(() async {
      await _usersApi.updateProfile(
        name: name,
        profession: profession,
        avatar: avatar,
        gender: gender,
      );
      await _auth.refreshUser();
      return true;
    });
    return ok ?? false;
  }
}
