import '../core/base_notifier.dart';
import '../models/exercise.dart';
import '../models/level.dart';
import '../services/api/courses_api.dart';

/// Currículum: niveles (con bloqueo/avance) y carga puntual de módulos.
class CourseModel extends BaseNotifier {
  CourseModel(this._api);
  final CoursesApi _api;

  List<Level> _levels = const [];
  List<Level> get levels => _levels;

  Future<void> loadLevels() async {
    final data = await run(() => _api.getLevels());
    if (data != null) {
      _levels = data;
      notifyListeners();
    }
  }

  Future<ModuleDetail?> loadModule(String id) => run(() => _api.getModule(id));

  Future<Exercise?> loadExercise(String id) => run(() => _api.getExercise(id));
}
