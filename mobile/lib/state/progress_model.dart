import '../core/base_notifier.dart';
import '../models/attempt_result.dart';
import '../models/progress_stats.dart';
import '../services/api/progress_api.dart';

/// Estado de gamificación en vivo (vidas, racha, XP) compartido por la barra
/// superior de las pantallas de aprendizaje. Se hidrata de `/progress/me` y se
/// actualiza con cada `AttemptResult`.
class ProgressModel extends BaseNotifier {
  ProgressModel(this._api);
  final ProgressApi _api;

  int _lives = 5;
  int _livesMax = 5;
  int _streak = 0;
  int _xp = 0;
  DateTime? _nextLifeAt;
  bool _hydrated = false;

  int get lives => _lives;
  int get livesMax => _livesMax;
  int get streak => _streak;
  int get xp => _xp;
  DateTime? get nextLifeAt => _nextLifeAt;
  bool get hydrated => _hydrated;

  Future<void> refresh() async {
    final stats = await run(() => _api.getStats());
    if (stats != null) _applyStats(stats);
  }

  void _applyStats(ProgressStats s) {
    _lives = s.lives;
    _livesMax = s.livesMax;
    _streak = s.streak;
    _xp = s.xp;
    _nextLifeAt = s.nextLifeAt;
    _hydrated = true;
    notifyListeners();
  }

  /// Registra un intento (`POST /progress/attempts`), actualiza el estado
  /// compartido y devuelve el resultado completo para la retroalimentación.
  Future<AttemptResult?> submitAttempt({
    required String exerciseId,
    required bool correct,
  }) async {
    return run(() async {
      final result = await _api.recordAttempt(
        exerciseId: exerciseId,
        correct: correct,
      );
      _lives = result.lives;
      _livesMax = result.livesMax;
      _streak = result.streak;
      _xp = result.xpTotal;
      _nextLifeAt = result.nextLifeAt;
      _hydrated = true;
      notifyListeners();
      return result;
    });
  }
}
