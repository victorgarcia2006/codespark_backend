import 'package:flutter/material.dart';

import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/codespark_mark.dart';

/// Se muestra mientras `AuthModel.bootstrap()` resuelve si hay sesión. La
/// navegación la decide el `redirect` de go_router (router.dart), no esta
/// pantalla.
class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Scaffold(
      body: DecoratedBox(
        decoration: const BoxDecoration(gradient: AppColors.guindaGradient),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CodeSparkMark(size: 112),
              const SizedBox(height: AppSpacing.xl),
              Text('CodeSpark',
                  style: t.headlineMedium?.copyWith(color: Colors.white)),
              const SizedBox(height: AppSpacing.xs),
              Text('Tu camino a programar',
                  style: t.bodyMedium?.copyWith(color: Colors.white70)),
              const SizedBox(height: AppSpacing.xxxl),
              const SizedBox(
                width: 26,
                height: 26,
                child: CircularProgressIndicator(
                  strokeWidth: 2.5,
                  valueColor: AlwaysStoppedAnimation(Colors.white),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
