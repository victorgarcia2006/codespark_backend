/// `GET /ai/exercises/:id/personalized-statement`.
class PersonalizedStatement {
  const PersonalizedStatement({
    required this.prompt,
    required this.personalized,
    required this.source,
  });

  final String prompt;

  /// true si el enunciado fue reescrito por la IA para la profesión del usuario.
  final bool personalized;

  /// 'ai' | 'fallback'.
  final String source;

  factory PersonalizedStatement.fromJson(Map<String, dynamic> json) =>
      PersonalizedStatement(
        prompt: (json['prompt'] ?? '') as String,
        personalized: (json['personalized'] ?? false) as bool,
        source: (json['source'] ?? 'fallback') as String,
      );
}

/// `GET /ai/exercises/:id/hint?level=1..3`.
class Hint {
  const Hint({
    required this.hint,
    required this.level,
    required this.source,
  });

  final String hint;
  final int level;
  final String source;

  bool get usedFallback => source == 'fallback';

  factory Hint.fromJson(Map<String, dynamic> json) => Hint(
        hint: (json['hint'] ?? '') as String,
        level: (json['level'] ?? 1) as int,
        source: (json['source'] ?? 'fallback') as String,
      );
}
