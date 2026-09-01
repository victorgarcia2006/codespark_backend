import '../../models/ai_content.dart';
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

  /// GET /ai/exercises/:id/personalized-statement — enunciado adaptado a la
  /// profesión declarada del usuario (el backend degrada al genérico).
  Future<PersonalizedStatement> personalizedStatement(String exerciseId) async {
    final json =
        await _client.get('/ai/exercises/$exerciseId/personalized-statement');
    return PersonalizedStatement.fromJson(json);
  }

  /// GET /ai/exercises/:id/hint?level=1..3 — pista progresiva.
  Future<Hint> hint({required String exerciseId, required int level}) async {
    final json = await _client.get(
      '/ai/exercises/$exerciseId/hint',
      query: {'level': level},
    );
    return Hint.fromJson(json);
  }
}
