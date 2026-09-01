import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../models/ai_content.dart';
import '../../models/attempt_result.dart';
import '../../models/exercise.dart';
import '../../services/api/ai_api.dart';
import '../../services/api/api_exception.dart';
import '../../state/course_model.dart';
import '../../state/progress_model.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/ai_panel.dart';
import '../../widgets/content_widgets.dart';
import '../../widgets/gamification.dart';
import 'module_screen.dart';

const _maxHintLevel = 3;

class ExerciseScreen extends StatefulWidget {
  const ExerciseScreen({super.key, required this.exerciseId, this.nav});

  final String exerciseId;
  final ExerciseNav? nav;

  @override
  State<ExerciseScreen> createState() => _ExerciseScreenState();
}

class _ExerciseScreenState extends State<ExerciseScreen> {
  final _codeCtrl = TextEditingController();

  Exercise? _exercise;
  bool _loading = true;
  String? _loadError;

  int? _selectedChoice;
  bool _verifying = false;

  // Enunciado personalizado por IA (si el backend lo entrega).
  String? _personalizedPrompt;

  // Pistas progresivas acumuladas (nivel 1..3).
  final List<Hint> _hints = [];
  bool _loadingHint = false;
  bool _hintFailed = false;

  // Resultado del intento evaluado.
  bool? _correct;
  String? _feedback;
  String? _evalSource; // 'ai' | 'fallback' (solo guided_code)
  AttemptResult? _attempt;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _codeCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _loadError = null;
    });
    final course = context.read<CourseModel>();
    final ex = await course.loadExercise(widget.exerciseId);
    if (!mounted) return;
    setState(() {
      _exercise = ex;
      _loadError = ex == null ? course.errorMessage : null;
      _loading = false;
      if (ex != null && ex.type == ExerciseType.guidedCode) {
        _codeCtrl.text = ex.starterCode ?? ex.solutionCode ?? '';
      }
    });
    if (ex != null) _fetchPersonalized(ex.id);
  }

  /// Pide el enunciado adaptado a la profesión. Nunca bloquea la UI: el
  /// genérico ya se ve; si llega uno personalizado, se sustituye. Si falla o
  /// el backend degrada, no pasa nada visible.
  Future<void> _fetchPersonalized(String exerciseId) async {
    try {
      final result =
          await context.read<AiApi>().personalizedStatement(exerciseId);
      if (!mounted) return;
      if (result.personalized && result.prompt.trim().isNotEmpty) {
        setState(() => _personalizedPrompt = result.prompt.trim());
      }
    } on ApiException {
      // Silencioso: se conserva el enunciado genérico.
    }
  }

  Future<void> _askHint() async {
    if (_loadingHint || _hints.length >= _maxHintLevel) return;
    final ex = _exercise!;
    final level = _hints.length + 1;
    setState(() {
      _loadingHint = true;
      _hintFailed = false;
    });
    try {
      final hint =
          await context.read<AiApi>().hint(exerciseId: ex.id, level: level);
      if (!mounted) return;
      setState(() {
        _hints.add(hint);
        _loadingHint = false;
      });
    } on ApiException {
      if (!mounted) return;
      setState(() {
        _loadingHint = false;
        _hintFailed = true;
      });
    }
  }

  bool get _canVerify {
    final ex = _exercise;
    if (ex == null || _verifying) return false;
    switch (ex.type) {
      case ExerciseType.guidedCode:
        return _codeCtrl.text.trim().isNotEmpty;
      case ExerciseType.multipleChoice:
        return _selectedChoice != null;
      default:
        return false;
    }
  }

  Future<void> _verify() async {
    final ex = _exercise!;
    final aiApi = context.read<AiApi>();
    final progress = context.read<ProgressModel>();
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _verifying = true);

    bool correct;
    String feedback;
    String? source;

    try {
      if (ex.type == ExerciseType.guidedCode) {
        // 1) Gemini juzga el código (independiente de /progress/attempts).
        final ev = await aiApi.evaluate(exerciseId: ex.id, code: _codeCtrl.text);
        correct = ev.correct;
        feedback = ev.feedback;
        source = ev.source;
      } else {
        // multiple_choice: comparación local contra la opción correcta.
        correct = ex.choices[_selectedChoice!].correct;
        feedback = correct
            ? (ex.feedback ?? '¡Correcto! Bien razonado.')
            : 'Esa no es la opción correcta. Revisa el código con calma y vuelve a intentarlo.';
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _verifying = false);
      messenger.showSnackBar(SnackBar(content: Text(e.message)));
      return;
    }

    // 2) Registrar el intento -> dispara XP / vidas / racha / insignias.
    final attempt = await progress.submitAttempt(
      exerciseId: ex.id,
      correct: correct,
    );

    if (!mounted) return;
    if (attempt == null) {
      setState(() => _verifying = false);
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            progress.errorMessage ?? 'No se pudo registrar el intento.',
          ),
        ),
      );
      return;
    }

    setState(() {
      _verifying = false;
      _correct = correct;
      _feedback = feedback;
      _evalSource = source;
      _attempt = attempt;
    });
  }

  void _retry() {
    setState(() {
      _correct = null;
      _feedback = null;
      _evalSource = null;
      _attempt = null;
    });
  }

  void _next() {
    final nav = widget.nav;
    if (nav != null && nav.hasNext) {
      context.pushReplacement('/exercise/${nav.nextId}', extra: nav.next);
    } else {
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final ex = _exercise;
    final nav = widget.nav;
    final title = nav != null
        ? '${nav.moduleName} · ${nav.index + 1}/${nav.ids.length}'
        : 'Ejercicio';

    return Scaffold(
      appBar: AppBar(
        title: Text(title, style: const TextStyle(fontSize: 15)),
        actions: [
          Consumer<ProgressModel>(
            builder: (_, p, __) => Padding(
              padding: const EdgeInsets.only(right: AppSpacing.lg),
              child: Center(
                child: LivesIndicator(lives: p.lives, max: p.livesMax, size: 18),
              ),
            ),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _loadError != null
              ? ErrorRetry(message: _loadError!, onRetry: _load)
              : _ExerciseBody(
                  exercise: ex!,
                  statement: _personalizedPrompt ?? ex.prompt,
                  isPersonalized: _personalizedPrompt != null,
                  codeCtrl: _codeCtrl,
                  selectedChoice: _selectedChoice,
                  onChoice: (i) => setState(() => _selectedChoice = i),
                  onCodeChanged: () => setState(() {}),
                  hints: _hints,
                  loadingHint: _loadingHint,
                  hintFailed: _hintFailed,
                  canAskHint: _supportsVerify(ex) &&
                      _hints.length < _maxHintLevel &&
                      _correct == null,
                  onAskHint: _askHint,
                  correct: _correct,
                  feedback: _feedback,
                  evalSource: _evalSource,
                  attempt: _attempt,
                ),
      bottomNavigationBar: _bottomBar(ex),
    );
  }

  Widget? _bottomBar(Exercise? ex) {
    if (_loading || _loadError != null || ex == null) return null;
    if (_resultShown) return _resultBar();
    if (!_supportsVerify(ex)) return null;
    return SafeArea(
      minimum: const EdgeInsets.all(AppSpacing.screenPadding),
      child: ElevatedButton(
        onPressed: _canVerify ? _verify : null,
        child: _verifying
            ? const SizedBox(
                height: 22,
                width: 22,
                child: CircularProgressIndicator(
                  strokeWidth: 2.5,
                  valueColor: AlwaysStoppedAnimation(Colors.white),
                ),
              )
            : const Text('VERIFICAR RESPUESTA'),
      ),
    );
  }

  bool get _resultShown => _correct != null;

  bool _supportsVerify(Exercise ex) =>
      ex.type == ExerciseType.guidedCode ||
      ex.type == ExerciseType.multipleChoice;

  Widget _resultBar() {
    final ok = _correct == true;
    return SafeArea(
      minimum: const EdgeInsets.all(AppSpacing.screenPadding),
      child: Row(
        children: [
          if (!ok)
            Expanded(
              child: OutlinedButton(
                onPressed: _retry,
                child: const Text('REINTENTAR'),
              ),
            ),
          if (!ok) const SizedBox(width: AppSpacing.md),
          Expanded(
            child: ElevatedButton(
              onPressed: _next,
              child: Text(
                widget.nav?.hasNext == true ? 'SIGUIENTE' : 'TERMINAR',
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ExerciseBody extends StatelessWidget {
  const _ExerciseBody({
    required this.exercise,
    required this.statement,
    required this.isPersonalized,
    required this.codeCtrl,
    required this.selectedChoice,
    required this.onChoice,
    required this.onCodeChanged,
    required this.hints,
    required this.loadingHint,
    required this.hintFailed,
    required this.canAskHint,
    required this.onAskHint,
    required this.correct,
    required this.feedback,
    required this.evalSource,
    required this.attempt,
  });

  final Exercise exercise;
  final String statement;
  final bool isPersonalized;
  final TextEditingController codeCtrl;
  final int? selectedChoice;
  final ValueChanged<int> onChoice;
  final VoidCallback onCodeChanged;
  final List<Hint> hints;
  final bool loadingHint;
  final bool hintFailed;
  final bool canAskHint;
  final VoidCallback onAskHint;
  final bool? correct;
  final String? feedback;
  final String? evalSource;
  final AttemptResult? attempt;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return ListView(
      padding: const EdgeInsets.all(AppSpacing.screenPadding),
      children: [
        if (isPersonalized) ...[
          AiPanel(
            title: 'Adaptado a tu profesión',
            child: const Text(
              'Cambiamos el ejemplo por uno de tu área para que se te haga familiar.',
            ),
          ),
          const SizedBox(height: AppSpacing.md),
        ],

        Text(exercise.title, style: t.titleLarge),
        const SizedBox(height: AppSpacing.sm),
        Text(statement, style: t.bodyLarge),
        const SizedBox(height: AppSpacing.lg),

        if (exercise.displayCode != null && exercise.displayCode!.isNotEmpty) ...[
          Text('Observa este código:', style: t.bodyMedium),
          const SizedBox(height: AppSpacing.sm),
          CodeBlock(exercise.displayCode!),
          const SizedBox(height: AppSpacing.lg),
        ],

        if (exercise.type == ExerciseType.guidedCode) ...[
          Text('Tu código', style: t.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          _CodeEditor(controller: codeCtrl, onChanged: onCodeChanged),
          if (exercise.expectedOutput != null) ...[
            const SizedBox(height: AppSpacing.sm),
            Text('Salida esperada: ${exercise.expectedOutput}',
                style: t.bodySmall),
          ],
        ] else if (exercise.type == ExerciseType.multipleChoice) ...[
          Text('¿Qué respondes?', style: t.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          for (var i = 0; i < exercise.choices.length; i++)
            _ChoiceTile(
              letter: String.fromCharCode(65 + i),
              text: exercise.choices[i].text,
              selected: selectedChoice == i,
              onTap: correct == null ? () => onChoice(i) : null,
            ),
        ] else ...[
          _ProjectNote(exercise: exercise),
        ],

        // --- Pistas progresivas ---
        if (exercise.type != ExerciseType.levelProject && correct == null) ...[
          const SizedBox(height: AppSpacing.lg),
          _HintSection(
            hints: hints,
            loading: loadingHint,
            failed: hintFailed,
            canAsk: canAskHint,
            onAsk: onAskHint,
          ),
        ],

        if (correct != null) ...[
          const SizedBox(height: AppSpacing.lg),
          FeedbackBox(
            kind: correct! ? FeedbackKind.success : FeedbackKind.error,
            message: feedback ?? '',
          ),
          if (attempt != null) ...[
            const SizedBox(height: AppSpacing.md),
            _RewardRow(attempt: attempt!, evalSource: evalSource),
          ],
        ],
        const SizedBox(height: AppSpacing.xxxl),
      ],
    );
  }
}

class _HintSection extends StatelessWidget {
  const _HintSection({
    required this.hints,
    required this.loading,
    required this.failed,
    required this.canAsk,
    required this.onAsk,
  });

  final List<Hint> hints;
  final bool loading;
  final bool failed;
  final bool canAsk;
  final VoidCallback onAsk;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final h in hints) ...[
          AiPanel(
            title: 'Pista ${h.level} de $_maxHintLevel',
            icon: Symbols.lightbulb,
            fromFallback: h.usedFallback,
            child: Text(h.hint),
          ),
          const SizedBox(height: AppSpacing.sm),
        ],
        if (failed && hints.isEmpty)
          Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.sm),
            child: Text(
              'No pudimos traer la pista ahora. Inténtalo de nuevo.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        if (canAsk)
          OutlinedButton.icon(
            onPressed: loading ? null : onAsk,
            icon: loading
                ? const SizedBox(
                    width: 16,
                    height: 16,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Symbols.lightbulb),
            label: Text(
              hints.isEmpty
                  ? '¿Atorado? Pedir una pista'
                  : 'Pedir una pista más directa',
            ),
          )
        else if (hints.length >= _maxHintLevel)
          Text(
            'Ya viste las 3 pistas. ¡Tú puedes!',
            style: Theme.of(context).textTheme.bodySmall,
          ),
      ],
    );
  }
}

class _CodeEditor extends StatelessWidget {
  const _CodeEditor({required this.controller, required this.onChanged});
  final TextEditingController controller;
  final VoidCallback onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.codeBg,
        borderRadius: BorderRadius.circular(AppRadius.chip),
      ),
      padding: const EdgeInsets.all(AppSpacing.md),
      child: TextField(
        controller: controller,
        onChanged: (_) => onChanged(),
        maxLines: null,
        minLines: 4,
        keyboardType: TextInputType.multiline,
        textInputAction: TextInputAction.newline,
        inputFormatters: [FilteringTextInputFormatter.deny(RegExp('\t'))],
        style: const TextStyle(
          fontFamily: 'monospace',
          fontFamilyFallback: ['Courier New', 'monospace'],
          color: AppColors.codeText,
          fontSize: 13.5,
          height: 1.5,
        ),
        cursorColor: AppColors.oro,
        decoration: const InputDecoration(
          isDense: true,
          border: InputBorder.none,
          hintText: 'Escribe tu código Python aquí…',
          hintStyle: TextStyle(color: Colors.white38),
        ),
      ),
    );
  }
}

class _ChoiceTile extends StatelessWidget {
  const _ChoiceTile({
    required this.letter,
    required this.text,
    required this.selected,
    required this.onTap,
  });

  final String letter;
  final String text;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.sm),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.button),
        child: Container(
          padding: const EdgeInsets.all(AppSpacing.md),
          decoration: BoxDecoration(
            color: selected ? AppColors.superficie : AppColors.superficieSuave,
            borderRadius: BorderRadius.circular(AppRadius.button),
            border: Border.all(
              color: selected ? AppColors.rosa : AppColors.rosaSuave,
              width: selected ? 2 : 1,
            ),
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 16,
                backgroundColor: AppColors.guinda,
                child: Text(letter,
                    style: const TextStyle(
                        color: Colors.white, fontWeight: FontWeight.w700)),
              ),
              const SizedBox(width: AppSpacing.md),
              Expanded(child: Text(text)),
            ],
          ),
        ),
      ),
    );
  }
}

class _ProjectNote extends StatelessWidget {
  const _ProjectNote({required this.exercise});
  final Exercise exercise;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (exercise.requirements.isNotEmpty) ...[
          Text('Requisitos', style: t.titleMedium),
          const SizedBox(height: AppSpacing.xs),
          for (final r in exercise.requirements)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Symbols.chevron_right,
                      size: 18, color: AppColors.rosa),
                  Expanded(child: Text(r)),
                ],
              ),
            ),
          const SizedBox(height: AppSpacing.md),
        ],
        FeedbackBox(
          kind: FeedbackKind.info,
          message:
              'Proyecto de nivel: se evalúa por criterios con tu instructor, no automáticamente.',
        ),
      ],
    );
  }
}

class _RewardRow extends StatelessWidget {
  const _RewardRow({required this.attempt, required this.evalSource});
  final AttemptResult attempt;
  final String? evalSource;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: AppSpacing.sm,
      runSpacing: AppSpacing.sm,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (attempt.xpEarned > 0) XpPill(xp: attempt.xpEarned, label: 'XP'),
        if (attempt.streakBonusXp > 0)
          Chip(
            avatar: const Icon(Icons.local_fire_department,
                color: AppColors.oro, size: 18),
            label: Text('Bono racha +${attempt.streakBonusXp}'),
          ),
        for (final b in attempt.newBadges)
          Chip(
            avatar: const Icon(Icons.workspace_premium, size: 18),
            label: Text('Insignia: ${b.name}'),
          ),
        if (attempt.alreadyCompleted)
          const Chip(label: Text('Ya lo habías completado')),
        if (evalSource == 'fallback')
          const Chip(
            avatar: Icon(Symbols.offline_bolt, size: 18),
            label: Text('Evaluación sin IA'),
          ),
      ],
    );
  }
}
