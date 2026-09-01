import 'package:flutter/material.dart';
import 'package:material_symbols_icons/symbols.dart';

import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';

/// Bloque de código estilo editor (fondo `#2D1B23`), monoespaciado.
class CodeBlock extends StatelessWidget {
  const CodeBlock(this.code, {super.key});
  final String code;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.codeBg,
        borderRadius: BorderRadius.circular(AppRadius.chip),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: SelectableText(
          code,
          style: const TextStyle(
            fontFamily: 'monospace',
            fontFamilyFallback: ['Courier New', 'monospace'],
            color: AppColors.codeText,
            fontSize: 13.5,
            height: 1.5,
          ),
        ),
      ),
    );
  }
}

enum FeedbackKind { success, error, info }

/// Caja de retroalimentación (verde / rojo / azul) con borde lateral.
class FeedbackBox extends StatelessWidget {
  const FeedbackBox({
    super.key,
    required this.kind,
    required this.message,
    this.trailing,
  });

  final FeedbackKind kind;
  final String message;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    late final Color bg, border, fg;
    late final IconData icon;
    switch (kind) {
      case FeedbackKind.success:
        bg = AppColors.exitoBg;
        border = AppColors.exito;
        fg = AppColors.exitoText;
        icon = Symbols.check_circle;
        break;
      case FeedbackKind.error:
        bg = const Color(0xFFFDECEA);
        border = AppColors.error;
        fg = const Color(0xFFB71C1C);
        icon = Symbols.cancel;
        break;
      case FeedbackKind.info:
        bg = AppColors.infoBg;
        border = AppColors.info;
        fg = AppColors.infoText;
        icon = Symbols.info;
        break;
    }
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.chip),
        border: Border(left: BorderSide(color: border, width: 4)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, fill: 1, color: border, size: 20),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Text(message, style: TextStyle(color: fg, fontSize: 14)),
          ),
          if (trailing != null) ...[
            const SizedBox(width: AppSpacing.sm),
            trailing!,
          ],
        ],
      ),
    );
  }
}

/// Vista de error con reintento, para consumir `BaseNotifier.hasError`.
class ErrorRetry extends StatelessWidget {
  const ErrorRetry({super.key, required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xxl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Symbols.cloud_off, size: 48, color: AppColors.rosa),
            const SizedBox(height: AppSpacing.md),
            Text(message, textAlign: TextAlign.center),
            const SizedBox(height: AppSpacing.lg),
            FilledButton.tonal(
              onPressed: onRetry,
              child: const Text('Reintentar'),
            ),
          ],
        ),
      ),
    );
  }
}
