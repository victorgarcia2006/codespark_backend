import '../../models/user_profile.dart';
import 'api_client.dart';

class UsersApi {
  UsersApi(this._client);
  final ApiClient _client;

  Future<UserProfile> getMe() async {
    final json = await _client.get('/users/me');
    return UserProfile.fromJson(json);
  }

  /// PATCH /users/me. Solo campos no nulos se envían.
  Future<UserProfile> updateProfile({
    String? name,
    String? profession,
    String? avatar,
    String? gender,
  }) async {
    final body = <String, dynamic>{
      if (name != null) 'name': name,
      if (profession != null) 'profession': profession,
      if (avatar != null) 'avatar': avatar,
      if (gender != null) 'gender': gender,
    };
    final json = await _client.patch('/users/me', body: body);
    return UserProfile.fromJson(json);
  }
}
