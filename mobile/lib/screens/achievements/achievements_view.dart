import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../models/progress_stats.dart';
import '../../state/profile_model.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/content_widgets.dart';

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

  static const _categoryLabel = {
    'general': 'General',
    'female_inclusion': 'Mujeres en STEM',
    'streak': 'Constancia',
  };

  @override
  Widget build(BuildContext context) {
    final model = context.watch<ProfileModel>();
    final stats = model.stats;
    final badges = stats?.badges ?? const <EarnedBadge>[];

    return Scaffold(
      backgroundColor: AppColors.fondo,
      body: RefreshIndicator(
        onRefresh: () => context.read<ProfileModel>().load(),
        child: CustomScrollView(
          slivers: [
            SliverToBoxAdapter(child: _Header(count: badges.length)),
            if (model.isLoading && stats == null)
              const SliverFillRemaining(
                hasScrollBody: false,
                child: Center(child: CircularProgressIndicator()),
              )
            else if (model.hasError && stats == null)
              SliverFillRemaining(
                hasScrollBody: false,
                child: ErrorRetry(
                  message: model.errorMessage!,
                  onRetry: () => context.read<ProfileModel>().load(),
                ),
              )
            else if (badges.isEmpty)
              const SliverFillRemaining(
                hasScrollBody: false,
                child: _EmptyState(),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.all(AppSpacing.screenPadding),
                sliver: SliverList.separated(
                  itemCount: badges.length,
                  separatorBuilder: (_, __) =>
                      const SizedBox(height: AppSpacing.sm),
                  itemBuilder: (_, i) {
                    final b = badges[i];
                    return Container(
                      padding: const EdgeInsets.all(AppSpacing.lg),
                      decoration: BoxDecoration(
                        color: AppColors.superficie,
                        borderRadius: BorderRadius.circular(AppRadius.card),
                        border: Border.all(color: AppColors.rosaSuave),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.workspace_premium,
                              size: 34, color: AppColors.oroProfundo),
                          const SizedBox(width: AppSpacing.md),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(b.name,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleMedium),
                                Text(
                                  _categoryLabel[b.category] ?? b.category,
                                  style:
                                      Theme.of(context).textTheme.bodySmall,
                                ),
                              ],
                            ),
                          ),
                          if (b.rewardXp > 0)
                            Text('+${b.rewardXp} XP',
                                style: const TextStyle(
                                  color: AppColors.oroProfundo,
                                  fontWeight: FontWeight.w700,
                                )),
                        ],
                      ),
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.count});
  final int count;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(gradient: AppColors.guindaGradient),
      padding: EdgeInsets.fromLTRB(
        AppSpacing.screenPadding,
        MediaQuery.of(context).padding.top + AppSpacing.xl,
        AppSpacing.screenPadding,
        AppSpacing.xl,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Logros',
              style: Theme.of(context)
                  .textTheme
                  .headlineSmall
                  ?.copyWith(color: Colors.white)),
          Text(
            count == 0
                ? 'Aún sin insignias'
                : '$count ${count == 1 ? "insignia" : "insignias"} desbloqueada${count == 1 ? "" : "s"}',
            style: const TextStyle(color: Colors.white70),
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
            const Icon(Icons.emoji_events, size: 56, color: AppColors.rosa),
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
