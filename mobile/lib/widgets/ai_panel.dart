import 'package:flutter/material.dart';
import 'package:material_symbols_icons/symbols.dart';

import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';

/// Panel ámbar de "IA adaptativa" (personalización y pistas). Réplica del
/// bloque `.adaptivity-panel` de los mockups.
class AiPanel extends StatelessWidget {
  const AiPanel({
    super.key,
    required this.title,
    required this.child,
    this.icon = Symbols.smart_toy,
    this.fromFallback = false,
  });

  final String title;
  final Widget child;
  final IconData icon;

  /// Si el contenido vino del fallback del backend (IA no disponible), se
  /// muestra una nota discreta en vez de un error.
  final bool fromFallback;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.iaBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: const Border(
          left: BorderSide(color: AppColors.iaBorde, width: 4),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: AppColors.iaText),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    color: AppColors.iaText,
                    fontWeight: FontWeight.w600,
                    fontSize: 13,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          DefaultTextStyle.merge(
            style: const TextStyle(
              color: Color(0xFFEF6C00),
              fontSize: 13,
              height: 1.45,
            ),
            child: child,
          ),
          if (fromFallback) ...[
            const SizedBox(height: AppSpacing.sm),
            Row(
              children: const [
                Icon(Symbols.offline_bolt, size: 14, color: Color(0xFF8D6E63)),
                SizedBox(width: 4),
                Text(
                  'Contenido de apoyo (IA no disponible ahora)',
                  style: TextStyle(fontSize: 11, color: Color(0xFF8D6E63)),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
