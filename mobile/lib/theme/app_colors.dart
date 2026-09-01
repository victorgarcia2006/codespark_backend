import 'package:flutter/material.dart';

/// Design tokens de CodeSpark.
///
/// Fuente: mockups en `design/reference/` (codespark_icono.html,
/// codespark_interfaz.html) — bloque "Paleta de Colores IPN". No hardcodear
/// estos valores en widgets: consumir siempre desde aquí o desde el
/// [ThemeData] de `app_theme.dart`.
abstract final class AppColors {
  // --- Guinda IPN (marca) ---
  static const guinda = Color(0xFF682138);
  static const guindaMedio = Color(0xFF8B2E4D);
  static const rosa = Color(0xFFB85C7A);
  static const rosaSuave = Color(0xFFE5D5DB);

  /// Gradiente institucional (headers, botón primario, tarjeta de perfil).
  static const guindaGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [guinda, guindaMedio],
  );

  // --- Dorado de gamificación (XP, chispa, logros) ---
  static const oro = Color(0xFFFFD700);
  static const oroProfundo = Color(0xFFFFA500);
  static const naranjaAcento = Color(0xFFFF6B35);

  static const oroGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [oro, oroProfundo],
  );

  // --- Neutros / superficies ---
  static const fondo = Color(0xFFF8F4F6);
  static const fondoAlt = Color(0xFFEDE7EA);
  static const superficie = Color(0xFFFFFFFF);
  static const superficieSuave = Color(0xFFF9F6F7);

  // --- Texto ---
  static const textoFuerte = guinda;
  static const textoMedio = guindaMedio;
  static const textoTenue = Color(0xFF6B5B62);
  static const textoSobreGuinda = Color(0xFFFFFFFF);

  // --- Editor de código ---
  static const codeBg = Color(0xFF2D1B23);
  static const codeText = Color(0xFFF8F4F6);
  static const codeKeyword = Color(0xFFE78FB3);
  static const codeString = Color(0xFFFFD700);
  static const codeComment = Color(0xFFB85C7A);

  // --- Feedback ---
  static const exito = Color(0xFF4CAF50);
  static const exitoBg = Color(0xFFE8F5E9);
  static const exitoText = Color(0xFF2E7D32);
  static const info = Color(0xFF2196F3);
  static const infoBg = Color(0xFFE1F5FE);
  static const infoText = Color(0xFF01579B);
  static const error = Color(0xFFD32F2F);

  /// Panel de IA adaptativa (ámbar).
  static const iaBorde = Color(0xFFFF9800);
  static const iaBg = Color(0xFFFFF3E0);
  static const iaText = Color(0xFFE65100);

  // --- Acentos por nivel del currículum ---
  static const nivel1 = Color(0xFF4CAF50); // De Cero a Código
  static const nivel2 = Color(0xFF2196F3); // Tomando Decisiones
  static const nivel3 = Color(0xFFFF9800); // Automatizando Tareas
  static const nivel4 = Color(0xFF9C27B0); // Programador Profesional
}
