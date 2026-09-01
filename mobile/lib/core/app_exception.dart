/// Error con un mensaje ya apto para mostrar al usuario.
///
/// Lo implementa `ApiException` (capa de red). [BaseNotifier.run] reconoce este
/// tipo para poblar `errorMessage` sin filtrar detalles técnicos.
abstract class AppException implements Exception {
  String get message;
}
