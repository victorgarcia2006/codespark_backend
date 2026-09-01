enum ExerciseType { guidedCode, multipleChoice, levelProject, unknown }

ExerciseType _typeFromString(String? s) {
  switch (s) {
    case 'guided_code':
      return ExerciseType.guidedCode;
    case 'multiple_choice':
      return ExerciseType.multipleChoice;
    case 'level_project':
      return ExerciseType.levelProject;
    default:
      return ExerciseType.unknown;
  }
}

/// Detalle completo de un ejercicio (`GET /courses/exercises/:id`).
class Exercise {
  const Exercise({
    required this.id,
    required this.code,
    required this.moduleCode,
    required this.levelCode,
    required this.order,
    required this.title,
    required this.type,
    required this.prompt,
    required this.xp,
    this.demoCode,
    this.starterCode,
    this.solutionCode,
    this.expectedOutput,
    this.feedback,
    this.requirements = const [],
    this.concepts = const [],
    this.choices = const [],
    this.maxXp,
  });

  final String id;
  final String code;
  final String moduleCode;
  final String levelCode;
  final int order;
  final String title;
  final ExerciseType type;
  final String prompt;
  final int xp;
  final String? demoCode;
  final String? starterCode;
  final String? solutionCode;
  final String? expectedOutput;
  final String? feedback;
  final List<String> requirements;
  final List<String> concepts;
  final List<Choice> choices;
  final int? maxXp;

  /// Bloque de código a mostrar (demo o base), si lo hay.
  String? get displayCode => demoCode ?? starterCode ?? solutionCode;

  factory Exercise.fromJson(Map<String, dynamic> json) {
    List<String> strList(dynamic v) =>
        (v as List? ?? []).map((e) => e.toString()).toList();
    return Exercise(
      id: (json['id'] ?? '').toString(),
      code: (json['code'] ?? '').toString(),
      moduleCode: (json['moduleCode'] ?? '').toString(),
      levelCode: (json['levelCode'] ?? '').toString(),
      order: (json['order'] ?? 0) as int,
      title: (json['title'] ?? '') as String,
      type: _typeFromString(json['type'] as String?),
      prompt: (json['prompt'] ?? '') as String,
      xp: (json['xp'] ?? 0) as int,
      demoCode: json['demoCode'] as String?,
      starterCode: json['starterCode'] as String?,
      solutionCode: json['solutionCode'] as String?,
      expectedOutput: json['expectedOutput'] as String?,
      feedback: json['feedback'] as String?,
      requirements: strList(json['requirements']),
      concepts: strList(json['concepts']),
      maxXp: json['maxXp'] as int?,
      choices: (json['choices'] as List? ?? [])
          .map((c) => Choice.fromJson((c as Map).cast<String, dynamic>()))
          .toList(),
    );
  }
}

class Choice {
  const Choice({required this.text, required this.correct});

  final String text;
  final bool correct;

  factory Choice.fromJson(Map<String, dynamic> json) => Choice(
        text: (json['text'] ?? '') as String,
        correct: (json['correct'] ?? false) as bool,
      );
}

/// Detalle de un módulo con sus ejercicios resumidos
/// (`GET /courses/modules/:id`).
class ModuleDetail {
  const ModuleDetail({
    required this.id,
    required this.code,
    required this.name,
    required this.exercises,
    this.keyConcept,
  });

  final String id;
  final String code;
  final String name;
  final String? keyConcept;
  final List<ExerciseSummary> exercises;

  factory ModuleDetail.fromJson(Map<String, dynamic> json) => ModuleDetail(
        id: (json['id'] ?? '').toString(),
        code: (json['code'] ?? '').toString(),
        name: (json['name'] ?? '') as String,
        keyConcept: json['keyConcept'] as String?,
        exercises: (json['exercises'] as List? ?? [])
            .map((e) =>
                ExerciseSummary.fromJson((e as Map).cast<String, dynamic>()))
            .toList(),
      );
}

class ExerciseSummary {
  const ExerciseSummary({
    required this.id,
    required this.code,
    required this.order,
    required this.title,
    required this.type,
    required this.xp,
  });

  final String id;
  final String code;
  final int order;
  final String title;
  final ExerciseType type;
  final int xp;

  factory ExerciseSummary.fromJson(Map<String, dynamic> json) =>
      ExerciseSummary(
        id: (json['id'] ?? '').toString(),
        code: (json['code'] ?? '').toString(),
        order: (json['order'] ?? 0) as int,
        title: (json['title'] ?? '') as String,
        type: _typeFromString(json['type'] as String?),
        xp: (json['xp'] ?? 0) as int,
      );
}
