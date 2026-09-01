import '../../models/exercise.dart';
import '../../models/level.dart';
import 'api_client.dart';

class CoursesApi {
  CoursesApi(this._client);
  final ApiClient _client;

  Future<List<Level>> getLevels() async {
    final list = await _client.getList('/courses/levels');
    return list
        .map((e) => Level.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<ModuleDetail> getModule(String id) async {
    final json = await _client.get('/courses/modules/$id');
    return ModuleDetail.fromJson(json);
  }

  Future<Exercise> getExercise(String id) async {
    final json = await _client.get('/courses/exercises/$id');
    return Exercise.fromJson(json);
  }
}
