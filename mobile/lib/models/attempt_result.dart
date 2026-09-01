import 'progress_stats.dart';

/// Resultado de `POST /progress/attempts`: nuevo estado de gamificación.
class AttemptResult {
  const AttemptResult({
    required this.correct,
    required this.alreadyCompleted,
    required this.exerciseCompleted,
    required this.xpEarned,
    required this.xpTotal,
    required this.lives,
    required this.livesMax,
    required this.streak,
    required this.streakBonusXp,
    required this.newBadges,
    this.nextLifeAt,
  });

  final bool correct;
  final bool alreadyCompleted;
  final bool exerciseCompleted;
  final int xpEarned;
  final int xpTotal;
  final int lives;
  final int livesMax;
  final int streak;
  final int streakBonusXp;
  final List<EarnedBadge> newBadges;
  final DateTime? nextLifeAt;

  factory AttemptResult.fromJson(Map<String, dynamic> json) => AttemptResult(
        correct: (json['correct'] ?? false) as bool,
        alreadyCompleted: (json['alreadyCompleted'] ?? false) as bool,
        exerciseCompleted: (json['exerciseCompleted'] ?? false) as bool,
        xpEarned: (json['xpEarned'] ?? 0) as int,
        xpTotal: (json['xpTotal'] ?? 0) as int,
        lives: (json['lives'] ?? 0) as int,
        livesMax: (json['livesMax'] ?? 5) as int,
        streak: (json['streak'] ?? 0) as int,
        streakBonusXp: (json['streakBonusXp'] ?? 0) as int,
        nextLifeAt: json['nextLifeAt'] != null
            ? DateTime.tryParse(json['nextLifeAt'].toString())
            : null,
        newBadges: (json['newBadges'] as List? ?? [])
            .map((b) => EarnedBadge.fromJson((b as Map).cast<String, dynamic>()))
            .toList(),
      );
}

/// Resultado de `POST /ai/exercises/:id/evaluate`.
class CodeEvaluation {
  const CodeEvaluation({
    required this.correct,
    required this.feedback,
    required this.source,
  });

  final bool correct;
  final String feedback;

  /// 'ai' o 'fallback' — útil para telemetría / mostrar un aviso.
  final String source;

  bool get usedFallback => source == 'fallback';

  factory CodeEvaluation.fromJson(Map<String, dynamic> json) => CodeEvaluation(
        correct: (json['correct'] ?? false) as bool,
        feedback: (json['feedback'] ?? '') as String,
        source: (json['source'] ?? 'fallback') as String,
      );
}
