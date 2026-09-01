import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../state/auth_model.dart';
import '../../state/profile_model.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/content_widgets.dart';

/// Géneros aceptados por el backend (opcional, sensible: solo para insignias
/// de inclusión femenina; nunca se muestra en perfiles públicos de terceros).
const _genderOptions = <String, String>{
  'female': 'Mujer',
  'male': 'Hombre',
  'other': 'Otro',
  'prefer_not_to_say': 'Prefiero no decir',
};

class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _profession;
  late final TextEditingController _avatar;
  String? _gender;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    final u = context.read<AuthModel>().user;
    _name = TextEditingController(text: u?.name ?? '');
    _profession = TextEditingController(text: u?.profession ?? '');
    _avatar = TextEditingController(text: u?.avatar ?? '');
    _gender = u?.gender;
  }

  @override
  void dispose() {
    _name.dispose();
    _profession.dispose();
    _avatar.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _busy = true);
    final ok = await context.read<ProfileModel>().save(
          name: _name.text.trim(),
          profession: _profession.text.trim(),
          avatar: _avatar.text.trim().isEmpty ? null : _avatar.text.trim(),
          gender: _gender,
        );
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) {
      context.pop();
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Perfil actualizado')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final model = context.watch<ProfileModel>();
    return Scaffold(
      appBar: AppBar(title: const Text('Editar perfil')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(AppSpacing.screenPadding),
          children: [
            TextFormField(
              controller: _name,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(
                labelText: 'Nombre completo',
                prefixIcon: Icon(Symbols.person),
              ),
              validator: (v) =>
                  (v == null || v.trim().length < 2) ? 'Escribe tu nombre' : null,
            ),
            const SizedBox(height: AppSpacing.lg),
            TextFormField(
              controller: _profession,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                labelText: 'Profesión u ocupación',
                prefixIcon: Icon(Symbols.work),
                helperText: 'La usa la personalización por IA',
              ),
              validator: (v) => (v == null || v.trim().length < 2)
                  ? 'Cuéntanos a qué te dedicas'
                  : null,
            ),
            const SizedBox(height: AppSpacing.lg),
            TextFormField(
              controller: _avatar,
              decoration: const InputDecoration(
                labelText: 'Avatar (emoji)',
                prefixIcon: Icon(Symbols.mood),
                helperText: 'Un emoji corto, p. ej. 🐍',
              ),
              maxLength: 8,
            ),
            const SizedBox(height: AppSpacing.sm),
            DropdownButtonFormField<String>(
              value: _gender,
              decoration: const InputDecoration(
                labelText: 'Género (opcional)',
                prefixIcon: Icon(Symbols.diversity_3),
              ),
              items: [
                const DropdownMenuItem(value: null, child: Text('Sin especificar')),
                for (final e in _genderOptions.entries)
                  DropdownMenuItem(value: e.key, child: Text(e.value)),
              ],
              onChanged: (v) => setState(() => _gender = v),
            ),
            if (model.hasError) ...[
              const SizedBox(height: AppSpacing.md),
              FeedbackBox(
                kind: FeedbackKind.error,
                message: model.errorMessage!,
              ),
            ],
            const SizedBox(height: AppSpacing.xl),
            ElevatedButton(
              onPressed: _busy ? null : _save,
              child: _busy
                  ? const SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        valueColor: AlwaysStoppedAnimation(Colors.white),
                      ),
                    )
                  : const Text('GUARDAR'),
            ),
          ],
        ),
      ),
    );
  }
}
