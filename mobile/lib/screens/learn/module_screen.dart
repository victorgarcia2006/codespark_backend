import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../models/exercise.dart';
import '../../state/course_model.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/content_widgets.dart';
import '../../widgets/gamification.dart';

/// Lista de ejercicios de un módulo. Al tocar uno, abre el ejercicio pasando la
/// lista ordenada para poder avanzar al "Siguiente".
class ModuleScreen extends StatefulWidget {
  const ModuleScreen({super.key, required this.moduleId});
  final String moduleId;

  @override
  State<ModuleScreen> createState() => _ModuleScreenState();
}

class _ModuleScreenState extends State<ModuleScreen> {
  ModuleDetail? _module;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    final course = context.read<CourseModel>();
    final module = await course.loadModule(widget.moduleId);
    if (!mounted) return;
    setState(() {
      _module = module;
      _error = module == null ? course.errorMessage : null;
      _loading = false;
    });
  }

  static const _typeIcon = {
    ExerciseType.guidedCode: Symbols.code,
    ExerciseType.multipleChoice: Symbols.quiz,
    ExerciseType.levelProject: Symbols.rocket_launch,
    ExerciseType.unknown: Symbols.help,
  };

  @override
  Widget build(BuildContext context) {
    final module = _module;
    return Scaffold(
      appBar: AppBar(title: Text(module?.name ?? 'Módulo')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? ErrorRetry(message: _error!, onRetry: _load)
              : ListView(
                  padding: const EdgeInsets.all(AppSpacing.screenPadding),
                  children: [
                    if (module!.keyConcept != null) ...[
                      Text(module.keyConcept!,
                          style: Theme.of(context).textTheme.bodyMedium),
                      const SizedBox(height: AppSpacing.lg),
                    ],
                    for (var i = 0; i < module.exercises.length; i++)
                      Card(
                        child: ListTile(
                          leading: Icon(_typeIcon[module.exercises[i].type]),
                          title: Text(module.exercises[i].title),
                          subtitle: Text(
                            'Ejercicio ${i + 1} de ${module.exercises.length}',
                          ),
                          trailing: XpPill(
                            xp: module.exercises[i].xp,
                            label: 'XP',
                          ),
                          onTap: () => context.push(
                            '/exercise/${module.exercises[i].id}',
                            extra: ExerciseNav(
                              ids: module.exercises.map((e) => e.id).toList(),
                              index: i,
                              moduleName: module.name,
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
    );
  }
}

/// Contexto de navegación entre ejercicios de un módulo.
class ExerciseNav {
  const ExerciseNav({
    required this.ids,
    required this.index,
    required this.moduleName,
  });

  final List<String> ids;
  final int index;
  final String moduleName;

  bool get hasNext => index + 1 < ids.length;
  String? get nextId => hasNext ? ids[index + 1] : null;
  ExerciseNav get next =>
      ExerciseNav(ids: ids, index: index + 1, moduleName: moduleName);
}
