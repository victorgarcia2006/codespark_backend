/// Usuario tal como lo devuelve `/auth/*` del backend (subconjunto público).
class AuthUser {
  const AuthUser({
    required this.id,
    required this.name,
    required this.email,
    required this.profession,
  });

  final String id;
  final String name;
  final String email;
  final String profession;

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      name: (json['name'] ?? '') as String,
      email: (json['email'] ?? '') as String,
      profession: (json['profession'] ?? '') as String,
    );
  }
}
