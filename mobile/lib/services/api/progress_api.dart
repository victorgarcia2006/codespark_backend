import '../../models/attempt_result.dart';
import '../../models/progress_stats.dart';
import 'api_client.dart';

class ProgressApi {
  ProgressApi(this._client);
  final ApiClient _client;

  /// POST /progress/attempts — contrato intacto: { exerciseId, correct }.
  Future<AttemptResult> recordAttempt({
    required String exerciseId,
    required bool correct,
  }) async {
    final json = await _client.post('/progress/attempts', body: {
      'exerciseId': exerciseId,
      'correct': correct,
    });
    return AttemptResult.fromJson(json);
  }

  Future<ProgressStats> getStats() async {
    final json = await _client.get('/progress/me');
    return ProgressStats.fromJson(json);
  }
}
