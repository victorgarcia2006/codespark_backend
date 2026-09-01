/// Estadísticas agregadas (`GET /progress/me`).
class ProgressStats {
  const ProgressStats({
    required this.xp,
    required this.lives,
    required this.livesMax,
    required this.streak,
    required this.attemptsTotal,
    required this.attemptsCorrect,
    required this.exercisesCompleted,
    required this.exercisesTotal,
    required this.completionPercent,
    required this.badges,
    this.nextLifeAt,
    this.lastActivityDate,
  });

  final int xp;
  final int lives;
  final int livesMax;
  final int streak;
  final int attemptsTotal;
  final int attemptsCorrect;
  final int exercisesCompleted;
  final int exercisesTotal;
  final int completionPercent;
  final List<EarnedBadge> badges;
  final DateTime? nextLifeAt;
  final DateTime? lastActivityDate;

  /// % de aciertos sobre intentos (para la tarjeta de "Precisión").
  int get accuracyPercent =>
      attemptsTotal == 0 ? 0 : ((attemptsCorrect / attemptsTotal) * 100).round();

  factory ProgressStats.fromJson(Map<String, dynamic> json) {
    final attempts = (json['attempts'] as Map?)?.cast<String, dynamic>() ?? {};
    final completion =
        (json['completion'] as Map?)?.cast<String, dynamic>() ?? {};
    final badges = (json['badges'] as List? ?? [])
        .map((b) => EarnedBadge.fromJson((b as Map).cast<String, dynamic>()))
        .toList();
    return ProgressStats(
      xp: (json['xp'] ?? 0) as int,
      lives: (json['lives'] ?? 0) as int,
      livesMax: (json['livesMax'] ?? 5) as int,
      streak: (json['streak'] ?? 0) as int,
      attemptsTotal: (attempts['total'] ?? 0) as int,
      attemptsCorrect: (attempts['correct'] ?? 0) as int,
      exercisesCompleted: (completion['exercisesCompleted'] ?? 0) as int,
      exercisesTotal: (completion['exercisesTotal'] ?? 0) as int,
      completionPercent: (completion['percent'] ?? 0) as int,
      badges: badges,
      nextLifeAt: json['nextLifeAt'] != null
          ? DateTime.tryParse(json['nextLifeAt'].toString())
          : null,
      lastActivityDate: json['lastActivityDate'] != null
          ? DateTime.tryParse(json['lastActivityDate'].toString())
          : null,
    );
  }
}

class EarnedBadge {
  const EarnedBadge({
    required this.code,
    required this.name,
    required this.category,
    required this.rewardXp,
  });

  final String code;
  final String name;
  final String category;
  final int rewardXp;

  factory EarnedBadge.fromJson(Map<String, dynamic> json) => EarnedBadge(
        code: (json['code'] ?? '') as String,
        name: (json['name'] ?? '') as String,
        category: (json['category'] ?? '') as String,
        rewardXp: (json['rewardXp'] ?? 0) as int,
      );
}
