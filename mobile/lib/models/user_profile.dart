/// Perfil completo del usuario autenticado (`GET /users/me`).
class UserProfile {
  const UserProfile({
    required this.id,
    required this.name,
    required this.email,
    required this.profession,
    required this.avatar,
    required this.xp,
    required this.streak,
    required this.lives,
    this.gender,
    this.lastActivityDate,
  });

  final String id;
  final String name;
  final String email;
  final String profession;
  final String avatar;
  final int xp;
  final int streak;
  final int lives;
  final String? gender;
  final DateTime? lastActivityDate;

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      id: (json['id'] ?? json['_id'] ?? '').toString(),
      name: (json['name'] ?? '') as String,
      email: (json['email'] ?? '') as String,
      profession: (json['profession'] ?? '') as String,
      avatar: (json['avatar'] ?? '🐍') as String,
      xp: (json['xp'] ?? 0) as int,
      streak: (json['streak'] ?? 0) as int,
      lives: (json['lives'] ?? 0) as int,
      gender: json['gender'] as String?,
      lastActivityDate: json['lastActivityDate'] != null
          ? DateTime.tryParse(json['lastActivityDate'].toString())
          : null,
    );
  }
}
