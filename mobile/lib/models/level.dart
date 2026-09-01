/// Nivel del currículum con estado del usuario (`GET /courses/levels`).
class Level {
  const Level({
    required this.id,
    required this.code,
    required this.order,
    required this.name,
    required this.focus,
    required this.totalXp,
    required this.badge,
    required this.isUnlocked,
    required this.isCompleted,
    required this.completed,
    required this.total,
    required this.modules,
    this.intro,
  });

  final String id;
  final String code;
  final int order;
  final String name;
  final String focus;
  final int totalXp;
  final String badge;
  final bool isUnlocked;
  final bool isCompleted;
  final int completed;
  final int total;
  final List<ModuleSummary> modules;
  final String? intro;

  double get progressFraction => total == 0 ? 0 : completed / total;

  factory Level.fromJson(Map<String, dynamic> json) {
    final progress = (json['progress'] as Map?)?.cast<String, dynamic>() ?? {};
    return Level(
      id: (json['id'] ?? '').toString(),
      code: (json['code'] ?? '').toString(),
      order: (json['order'] ?? 0) as int,
      name: (json['name'] ?? '') as String,
      focus: (json['focus'] ?? '') as String,
      totalXp: (json['totalXp'] ?? 0) as int,
      badge: (json['badge'] ?? '') as String,
      isUnlocked: (json['isUnlocked'] ?? false) as bool,
      isCompleted: (json['isCompleted'] ?? false) as bool,
      completed: (progress['completed'] ?? 0) as int,
      total: (progress['total'] ?? 0) as int,
      intro: json['intro'] as String?,
      modules: (json['modules'] as List? ?? [])
          .map((m) => ModuleSummary.fromJson((m as Map).cast<String, dynamic>()))
          .toList(),
    );
  }
}

class ModuleSummary {
  const ModuleSummary({
    required this.id,
    required this.code,
    required this.order,
    required this.name,
    required this.exerciseCount,
    this.keyConcept,
  });

  final String id;
  final String code;
  final int order;
  final String name;
  final int exerciseCount;
  final String? keyConcept;

  factory ModuleSummary.fromJson(Map<String, dynamic> json) => ModuleSummary(
        id: (json['id'] ?? '').toString(),
        code: (json['code'] ?? '').toString(),
        order: (json['order'] ?? 0) as int,
        name: (json['name'] ?? '') as String,
        exerciseCount: (json['exerciseCount'] ?? 0) as int,
        keyConcept: json['keyConcept'] as String?,
      );
}
