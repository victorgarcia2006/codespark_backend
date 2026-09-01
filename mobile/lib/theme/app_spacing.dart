/// Escala de espaciado y radios. Derivada de los mockups (`design/reference/`):
/// padding de pantalla 20, tarjetas radio 20, botones radio 15, chips 12.
abstract final class AppSpacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 20.0;
  static const xxl = 28.0;
  static const xxxl = 40.0;

  /// Padding horizontal estándar de las pantallas.
  static const screenPadding = 20.0;
}

abstract final class AppRadius {
  static const chip = 12.0;
  static const button = 15.0;
  static const card = 20.0;
  static const sheet = 30.0;
  static const pill = 999.0;
}
