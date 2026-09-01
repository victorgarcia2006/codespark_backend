import 'package:flutter/material.dart';
import 'package:material_symbols_icons/symbols.dart';

import '../theme/app_colors.dart';

/// Fila de corazones (vidas). Sin UI de ligas — fuera del MVP.
class LivesIndicator extends StatelessWidget {
  const LivesIndicator({
    super.key,
    required this.lives,
    required this.max,
    this.onDark = true,
    this.size = 20,
  });

  final int lives;
  final int max;
  final bool onDark;
  final double size;

  @override
  Widget build(BuildContext context) {
    final full = onDark ? Colors.white : AppColors.guinda;
    final empty = onDark ? Colors.white24 : AppColors.rosaSuave;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var i = 0; i < max; i++)
          Padding(
            padding: const EdgeInsets.only(right: 2),
            child: Icon(
              i < lives ? Symbols.favorite : Symbols.favorite,
              fill: i < lives ? 1 : 0,
              color: i < lives ? full : empty,
              size: size,
            ),
          ),
      ],
    );
  }
}

/// Chip de racha (🔥 N días) — Material Symbols, sin emoji.
class StreakChip extends StatelessWidget {
  const StreakChip({super.key, required this.streak, this.onDark = true});

  final int streak;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    final fg = onDark ? Colors.white : AppColors.guinda;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: onDark ? Colors.white24 : AppColors.superficieSuave,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Symbols.local_fire_department,
              fill: 1, size: 16, color: AppColors.oro),
          const SizedBox(width: 4),
          Text(
            '$streak ${streak == 1 ? "día" : "días"}',
            style: TextStyle(color: fg, fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}

/// Píldora de XP con el gradiente dorado.
class XpPill extends StatelessWidget {
  const XpPill({super.key, required this.xp, this.label = 'XP'});
  final int xp;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
      decoration: BoxDecoration(
        gradient: AppColors.oroGradient,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        '$xp $label',
        style: const TextStyle(
          color: AppColors.guinda,
          fontWeight: FontWeight.w700,
          fontSize: 13,
        ),
      ),
    );
  }
}
