import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../models/progress_stats.dart';
import '../../models/user_profile.dart';
import '../../state/auth_model.dart';
import '../../state/profile_model.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/content_widgets.dart';
import '../../widgets/gamification.dart';

class ProfileView extends StatefulWidget {
  const ProfileView({super.key});

  @override
  State<ProfileView> createState() => _ProfileViewState();
}

class _ProfileViewState extends State<ProfileView> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance
        .addPostFrameCallback((_) => context.read<ProfileModel>().load());
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthModel>().user;
    final model = context.watch<ProfileModel>();
    final stats = model.stats;

    return Scaffold(
      backgroundColor: AppColors.fondo,
      body: RefreshIndicator(
        onRefresh: () => context.read<ProfileModel>().load(),
        child: user == null
            ? const SizedBox.shrink()
            : ListView(
                padding: EdgeInsets.zero,
                children: [
                  _ProfileCard(user: user, stats: stats),
                  if (model.isLoading && stats == null)
                    const Padding(
                      padding: EdgeInsets.all(AppSpacing.xxxl),
                      child: Center(child: CircularProgressIndicator()),
                    )
                  else if (model.hasError && stats == null)
                    ErrorRetry(
                      message: model.errorMessage!,
                      onRetry: () => context.read<ProfileModel>().load(),
                    )
                  else
                    Padding(
                      padding: const EdgeInsets.all(AppSpacing.screenPadding),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          _StatsGrid(user: user, stats: stats),
                          const SizedBox(height: AppSpacing.lg),
                          if (stats != null && stats.badges.isNotEmpty) ...[
                            Text('Logros',
                                style: Theme.of(context).textTheme.titleMedium),
                            const SizedBox(height: AppSpacing.sm),
                            _BadgeStrip(badges: stats.badges),
                            const SizedBox(height: AppSpacing.lg),
                          ],
                          OutlinedButton.icon(
                            onPressed: () => context.push('/edit-profile'),
                            icon: const Icon(Symbols.edit),
                            label: const Text('Editar perfil'),
                          ),
                          const SizedBox(height: AppSpacing.sm),
                          TextButton.icon(
                            onPressed: () =>
                                context.read<AuthModel>().logout(),
                            icon: const Icon(Symbols.logout),
                            label: const Text('Cerrar sesión'),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
      ),
    );
  }
}

class _ProfileCard extends StatelessWidget {
  const _ProfileCard({required this.user, required this.stats});
  final UserProfile user;
  final ProgressStats? stats;

  @override
  Widget build(BuildContext context) {
    final lives = stats?.lives ?? user.lives;
    final livesMax = stats?.livesMax ?? 5;
    final streak = stats?.streak ?? user.streak;
    return Container(
      decoration: const BoxDecoration(gradient: AppColors.guindaGradient),
      padding: EdgeInsets.fromLTRB(
        AppSpacing.screenPadding,
        MediaQuery.of(context).padding.top + AppSpacing.xl,
        AppSpacing.screenPadding,
        AppSpacing.xl,
      ),
      child: Column(
        children: [
          CircleAvatar(
            radius: 40,
            backgroundColor: Colors.white24,
            child: Text(user.avatar, style: const TextStyle(fontSize: 34)),
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(user.name,
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(color: Colors.white)),
          Text(user.profession,
              style: const TextStyle(color: Colors.white70)),
          const SizedBox(height: AppSpacing.md),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              LivesIndicator(lives: lives, max: livesMax, size: 18),
              const SizedBox(width: AppSpacing.md),
              StreakChip(streak: streak),
            ],
          ),
        ],
      ),
    );
  }
}

class _StatsGrid extends StatelessWidget {
  const _StatsGrid({required this.user, required this.stats});
  final UserProfile user;
  final ProgressStats? stats;

  @override
  Widget build(BuildContext context) {
    final tiles = <(String, String)>[
      ('${stats?.xp ?? user.xp}', 'XP Total'),
      ('${stats?.streak ?? user.streak}', 'Racha actual'),
      ('${stats?.exercisesCompleted ?? 0}', 'Lecciones'),
      ('${stats?.accuracyPercent ?? 0}%', 'Precisión'),
    ];
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: AppSpacing.md,
      crossAxisSpacing: AppSpacing.md,
      childAspectRatio: 2.4,
      children: [
        for (final (value, label) in tiles)
          Container(
            padding: const EdgeInsets.all(AppSpacing.lg),
            decoration: BoxDecoration(
              color: AppColors.superficie,
              borderRadius: BorderRadius.circular(AppRadius.button),
              border: Border.all(color: AppColors.rosaSuave),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(value,
                    style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                        color: AppColors.guinda)),
                Text(label, style: Theme.of(context).textTheme.bodySmall),
              ],
            ),
          ),
      ],
    );
  }
}

class _BadgeStrip extends StatelessWidget {
  const _BadgeStrip({required this.badges});
  final List<EarnedBadge> badges;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: AppSpacing.sm,
      runSpacing: AppSpacing.sm,
      children: [
        for (final b in badges)
          Chip(
            avatar: const Icon(Symbols.workspace_premium,
                size: 18, color: AppColors.oroProfundo),
            label: Text(b.name),
          ),
      ],
    );
  }
}
