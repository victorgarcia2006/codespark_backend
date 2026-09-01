import 'package:codespark/models/ai_content.dart';
import 'package:codespark/models/attempt_result.dart';
import 'package:codespark/models/exercise.dart';
import 'package:codespark/models/progress_stats.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('Exercise', () {
    test('parsea guided_code con starterCode y salida esperada', () {
      final ex = Exercise.fromJson({
        'id': 'e1',
        'code': '1.1.1',
        'moduleCode': '1.1',
        'levelCode': '1',
        'order': 1,
        'title': 'Tu primera línea',
        'type': 'guided_code',
        'prompt': 'Escribe...',
        'solutionCode': 'print("Hola")',
        'expectedOutput': 'Hola',
        'xp': 10,
      });
      expect(ex.type, ExerciseType.guidedCode);
      expect(ex.displayCode, 'print("Hola")');
      expect(ex.choices, isEmpty);
    });

    test('parsea multiple_choice con la opción correcta marcada', () {
      final ex = Exercise.fromJson({
        'id': 'e2',
        'code': '2.3.9',
        'moduleCode': '2.3',
        'levelCode': '2',
        'order': 9,
        'title': 'Tres categorías',
        'type': 'multiple_choice',
        'prompt': '¿Qué mostrará?',
        'xp': 20,
        'choices': [
          {'text': 'Candidato Excelente', 'correct': false},
          {'text': 'Candidato Aceptable', 'correct': true},
          {'text': 'No calificado', 'correct': false},
        ],
      });
      expect(ex.type, ExerciseType.multipleChoice);
      expect(ex.choices.length, 3);
      // Comparación local que hace ExerciseScreen para multiple_choice:
      final selected = 1;
      expect(ex.choices[selected].correct, isTrue);
      expect(ex.choices[0].correct, isFalse);
    });
  });

  group('ProgressStats', () {
    test('accuracyPercent redondea aciertos/intentos', () {
      final s = ProgressStats.fromJson({
        'xp': 120,
        'lives': 4,
        'livesMax': 5,
        'streak': 3,
        'attempts': {'total': 8, 'correct': 5},
        'completion': {
          'exercisesCompleted': 5,
          'exercisesTotal': 26,
          'percent': 19,
          'levels': [],
        },
        'badges': [],
      });
      expect(s.accuracyPercent, 63); // 5/8 = 62.5 -> 63
      expect(s.completionPercent, 19);
    });

    test('accuracyPercent es 0 sin intentos', () {
      final s = ProgressStats.fromJson({
        'attempts': {'total': 0, 'correct': 0},
        'completion': {'exercisesTotal': 26},
        'badges': [],
      });
      expect(s.accuracyPercent, 0);
    });
  });

  group('AttemptResult', () {
    test('mapea xp, vidas, racha y nuevas insignias', () {
      final r = AttemptResult.fromJson({
        'correct': true,
        'alreadyCompleted': false,
        'exerciseCompleted': true,
        'xpEarned': 15,
        'xpTotal': 135,
        'lives': 5,
        'livesMax': 5,
        'streak': 4,
        'streakBonusXp': 5,
        'newBadges': [
          {
            'code': 'first-line',
            'name': 'Primera Línea',
            'category': 'general',
            'rewardXp': 10,
          }
        ],
      });
      expect(r.xpEarned, 15);
      expect(r.streak, 4);
      expect(r.newBadges.single.name, 'Primera Línea');
    });
  });

  group('CodeEvaluation', () {
    test('usedFallback true cuando source=fallback', () {
      final e = CodeEvaluation.fromJson(
          {'correct': false, 'feedback': 'Casi.', 'source': 'fallback'});
      expect(e.usedFallback, isTrue);
    });
  });

  group('PersonalizedStatement', () {
    test('personalized=true trae el enunciado reescrito', () {
      final p = PersonalizedStatement.fromJson({
        'prompt': 'Calcula el presupuesto de una campaña de enfermería.',
        'personalized': true,
        'source': 'ai',
      });
      expect(p.personalized, isTrue);
      expect(p.prompt, contains('enfermería'));
    });

    test('fallback => personalized=false', () {
      final p = PersonalizedStatement.fromJson({
        'prompt': 'Enunciado genérico',
        'personalized': false,
        'source': 'fallback',
      });
      expect(p.personalized, isFalse);
    });
  });

  group('Hint', () {
    test('mapea nivel y detecta fallback', () {
      final h = Hint.fromJson(
          {'hint': 'Fíjate en print()', 'level': 2, 'source': 'fallback'});
      expect(h.level, 2);
      expect(h.usedFallback, isTrue);
    });
  });
}
