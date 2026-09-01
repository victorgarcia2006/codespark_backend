import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../models/level.dart';
import '../../state/course_model.dart';
import '../../state/progress_model.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/content_widgets.dart';
import '../../widgets/gamification.dart';

class LevelsView extends StatefulWidget {
  const LevelsView({super.key});

  @override
  State<LevelsView> createState() => _LevelsViewState();
}

class _LevelsViewState extends State<LevelsView> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load() async {
    await Future.wait([
      context.read<CourseModel>().loadLevels(),
      context.read<ProgressModel>().refresh(),
    ]);
  }

  static const _levelColors = [
    AppColors.nivel1,
    AppColors.nivel2,
    AppColors.nivel3,
    AppColors.nivel4,
  ];

  @override
  Widget build(BuildContext context) {
    final course = context.watch<CourseModel>();
    final progress = context.watch<ProgressModel>();

    return Scaffold(
      backgroundColor: AppColors.fondo,
      body: RefreshIndicator(
        onRefresh: _load,
        child: CustomScrollView(
          slivers: [
            SliverToBoxAdapter(child: _Header(progress: progress, levels: course.levels)),
            if (course.isLoading && course.levels.isEmpty)
              const SliverFillRemaining(
                hasScrollBody: false,
                child: Center(child: CircularProgressIndicator()),
              )
            else if (course.hasError && course.levels.isEmpty)
              SliverFillRemaining(
                hasScrollBody: false,
                child: ErrorRetry(
                  message: course.errorMessage!,
                  onRetry: _load,
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.all(AppSpacing.screenPadding),
                sliver: SliverList.separated(
                  itemCount: course.levels.length,
                  separatorBuilder: (_, __) =>
                      const SizedBox(height: AppSpacing.md),
                  itemBuilder: (_, i) => _LevelCard(
                    level: course.levels[i],
                    color: _levelColors[i % _levelColors.length],
                    onReturn: _load,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.progress, required this.levels});
  final ProgressModel progress;
  final List<Level> levels;

  @override
  Widget build(BuildContext context) {
    final current = levels.where((l) => l.isUnlocked && !l.isCompleted).toList();
    final activeLevel = current.isNotEmpty
        ? current.first
        : (levels.isNotEmpty ? levels.last : null);

    return Container(
      decoration: const BoxDecoration(gradient: AppColors.guindaGradient),
      padding: EdgeInsets.fromLTRB(
        AppSpacing.screenPadding,
        MediaQuery.of(context).padding.top + AppSpacing.lg,
        AppSpacing.screenPadding,
        AppSpacing.xl,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('CodeSpark',
              style: Theme.of(context)
                  .textTheme
                  .headlineSmall
                  ?.copyWith(color: Colors.white)),
          Text('Tu camino a programar',
              style: Theme.of(context)
                  .textTheme
                  .bodyMedium
                  ?.copyWith(color: Colors.white70)),
          const SizedBox(height: AppSpacing.lg),
          Container(
            padding: const EdgeInsets.all(AppSpacing.lg),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(AppRadius.card),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    LivesIndicator(
                      lives: progress.lives,
                      max: progress.livesMax,
                    ),
                    StreakChip(streak: progress.streak),
                  ],
                ),
                if (activeLevel != null) ...[
                  const SizedBox(height: AppSpacing.sm),
                  Text(
                    'Nivel ${activeLevel.order} — ${activeLevel.name}',
                    style: const TextStyle(color: Colors.white, fontSize: 13),
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(999),
                    child: LinearProgressIndicator(
                      value: activeLevel.progressFraction,
                      minHeight: 8,
                      backgroundColor: Colors.white24,
                      valueColor:
                          const AlwaysStoppedAnimation(AppColors.oro),
                    ),
                  ),
                ],
                const SizedBox(height: AppSpacing.md),
                Row(
                  children: [
                    _StatBadge(value: '${progress.xp}', label: 'XP Total'),
                    const SizedBox(width: AppSpacing.sm),
                    _StatBadge(
                      value: activeLevel == null
                          ? '—'
                          : '${activeLevel.completed}/${activeLevel.total}',
                      label: 'Lecciones',
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StatBadge extends StatelessWidget {
  const _StatBadge({required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.2),
          borderRadius: BorderRadius.circular(AppRadius.chip),
        ),
        child: Column(
          children: [
            Text(value,
                style: const TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w700)),
            Text(label,
                style: const TextStyle(color: Colors.white70, fontSize: 12)),
          ],
        ),
      ),
    );
  }
}

class _LevelCard extends StatelessWidget {
  const _LevelCard({
    required this.level,
    required this.color,
    required this.onReturn,
  });
  final Level level;
  final Color color;
  final Future<void> Function() onReturn;

  @override
  Widget build(BuildContext context) {
    final locked = !level.isUnlocked;
    return Opacity(
      opacity: locked ? 0.55 : 1,
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.superficie,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(
            color: level.isCompleted ? AppColors.nivel1 : AppColors.rosaSuave,
          ),
        ),
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: color,
                    borderRadius: BorderRadius.circular(AppRadius.button),
                  ),
                  child: Icon(
                    locked
                        ? Symbols.lock
                        : level.isCompleted
                            ? Symbols.check
                            : Symbols.play_arrow,
                    color: Colors.white,
                    fill: 1,
                  ),
                ),
                const SizedBox(width: AppSpacing.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Nivel ${level.order}: ${level.name}',
                          style: Theme.of(context).textTheme.titleMedium),
                      Text(level.focus,
                          style: Theme.of(context).textTheme.bodySmall),
                    ],
                  ),
                ),
                XpPill(xp: level.totalXp),
              ],
            ),
            if (!locked) ...[
              const SizedBox(height: AppSpacing.md),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(
                  value: level.progressFraction,
                  minHeight: 6,
                  backgroundColor: AppColors.rosaSuave,
                  valueColor: AlwaysStoppedAnimation(color),
                ),
              ),
              const SizedBox(height: AppSpacing.xs),
              Text('${level.completed}/${level.total} ejercicios',
                  style: Theme.of(context).textTheme.bodySmall),
              const Divider(height: AppSpacing.xl),
              for (final m in level.modules)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  dense: true,
                  leading: const Icon(Symbols.chevron_right,
                      color: AppColors.rosa),
                  title: Text(m.name,
                      style: Theme.of(context).textTheme.bodyLarge),
                  subtitle: Text('${m.exerciseCount} ejercicios'),
                  onTap: () async {
                    await context.push('/module/${m.id}');
                    await onReturn();
                  },
                ),
            ],
          ],
        ),
      ),
    );
  }
}
