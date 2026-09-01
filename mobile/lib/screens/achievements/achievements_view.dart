import 'package:flutter/material.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../state/profile_model.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';

/// Insignias desbloqueadas. Sin liga / ranking — fuera del MVP (ver CLAUDE.md).
class AchievementsView extends StatefulWidget {
  const AchievementsView({super.key});

  @override
  State<AchievementsView> createState() => _AchievementsViewState();
}

class _AchievementsViewState extends State<AchievementsView> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (context.read<ProfileModel>().stats == null) {
        context.read<ProfileModel>().load();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final stats = context.watch<ProfileModel>().stats;
    final badges = stats?.badges ?? const [];

    return Scaffold(
      backgroundColor: AppColors.fondo,
      appBar: AppBar(title: const Text('Logros')),
      body: badges.isEmpty
          ? const _EmptyState()
          : GridView.count(
              padding: const EdgeInsets.all(AppSpacing.screenPadding),
              crossAxisCount: 3,
              mainAxisSpacing: AppSpacing.md,
              crossAxisSpacing: AppSpacing.md,
              children: [
                for (final b in badges)
                  Container(
                    padding: const EdgeInsets.all(AppSpacing.md),
                    decoration: BoxDecoration(
                      color: AppColors.superficie,
                      borderRadius: BorderRadius.circular(AppRadius.button),
                      border: Border.all(color: AppColors.rosaSuave),
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Symbols.workspace_premium,
                            fill: 1, size: 32, color: AppColors.oroProfundo),
                        const SizedBox(height: AppSpacing.xs),
                        Text(
                          b.name,
                          textAlign: TextAlign.center,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: AppColors.guinda),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xxxl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Symbols.trophy, size: 56, color: AppColors.rosa),
            const SizedBox(height: AppSpacing.md),
            Text('Aún no tienes insignias',
                style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: AppSpacing.xs),
            const Text('Completa módulos y niveles para desbloquearlas.',
                textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }
}
