import 'package:flutter/material.dart';

import 'app_colors.dart';
import 'app_spacing.dart';

/// ThemeData central de CodeSpark. Todo el color y la tipografía salen de aquí;
/// los widgets no deben hardcodear colores (usar `Theme.of(context)` o los
/// tokens de [AppColors] para lo que el ThemeData no cubre, p. ej. gradientes).
abstract final class AppTheme {
  static ThemeData get light {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: AppColors.guinda,
      primary: AppColors.guinda,
      onPrimary: AppColors.textoSobreGuinda,
      secondary: AppColors.oroProfundo,
      onSecondary: AppColors.guinda,
      surface: AppColors.superficie,
      onSurface: AppColors.textoFuerte,
      error: AppColors.error,
      brightness: Brightness.light,
    );

    final base = ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: AppColors.fondo,
      fontFamily: null, // fuente del sistema (Roboto en Android)
    );

    return base.copyWith(
      textTheme: _textTheme(base.textTheme),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.guinda,
        foregroundColor: AppColors.textoSobreGuinda,
        elevation: 0,
        centerTitle: false,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.guinda,
          foregroundColor: AppColors.textoSobreGuinda,
          disabledBackgroundColor: AppColors.rosaSuave,
          minimumSize: const Size.fromHeight(52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.button),
          ),
          textStyle: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(foregroundColor: AppColors.guindaMedio),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.superficieSuave,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.lg,
          vertical: AppSpacing.lg,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: const BorderSide(color: AppColors.rosaSuave),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: const BorderSide(color: AppColors.rosaSuave),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: const BorderSide(color: AppColors.rosa, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadius.button),
          borderSide: const BorderSide(color: AppColors.error),
        ),
      ),
      cardTheme: CardThemeData(
        color: AppColors.superficie,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
      ),
      chipTheme: const ChipThemeData(
        backgroundColor: AppColors.superficieSuave,
        labelStyle: TextStyle(color: AppColors.textoFuerte),
      ),
      dividerTheme: const DividerThemeData(
        color: Color(0x1A682138), // guinda al 10%
        thickness: 1,
      ),
      snackBarTheme: const SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppColors.guinda,
        contentTextStyle: TextStyle(color: AppColors.textoSobreGuinda),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: AppColors.guinda,
        linearTrackColor: AppColors.rosaSuave,
      ),
    );
  }

  static TextTheme _textTheme(TextTheme base) {
    return base
        .copyWith(
          displaySmall: base.displaySmall?.copyWith(
            fontWeight: FontWeight.w700,
            color: AppColors.textoFuerte,
          ),
          headlineMedium: base.headlineMedium?.copyWith(
            fontSize: 28,
            fontWeight: FontWeight.w700,
            color: AppColors.textoFuerte,
          ),
          headlineSmall: base.headlineSmall?.copyWith(
            fontSize: 24,
            fontWeight: FontWeight.w700,
            color: AppColors.textoFuerte,
          ),
          titleLarge: base.titleLarge?.copyWith(
            fontSize: 18,
            fontWeight: FontWeight.w600,
            color: AppColors.textoFuerte,
          ),
          titleMedium: base.titleMedium?.copyWith(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: AppColors.textoFuerte,
          ),
          bodyLarge: base.bodyLarge?.copyWith(
            fontSize: 15,
            color: AppColors.textoFuerte,
          ),
          bodyMedium: base.bodyMedium?.copyWith(
            fontSize: 14,
            color: AppColors.textoMedio,
          ),
          bodySmall: base.bodySmall?.copyWith(
            fontSize: 12,
            color: AppColors.textoTenue,
          ),
          labelLarge: base.labelLarge?.copyWith(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        )
        .apply(
          bodyColor: AppColors.textoFuerte,
          displayColor: AppColors.textoFuerte,
        );
  }
}
