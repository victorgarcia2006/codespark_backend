import '../../models/attempt_result.dart';
import 'api_client.dart';

class AiApi {
  AiApi(this._client);
  final ApiClient _client;

  /// POST /ai/exercises/:id/evaluate — juez de código guided_code.
  /// Independiente de /progress/attempts: primero se llama aquí y con el
  /// `correct` resultante se registra el intento.
  Future<CodeEvaluation> evaluate({
    required String exerciseId,
    required String code,
  }) async {
    final json = await _client.post(
      '/ai/exercises/$exerciseId/evaluate',
      body: {'code': code},
    );
    return CodeEvaluation.fromJson(json);
  }
}
