import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../state/auth_model.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/content_widgets.dart';
import 'auth_scaffold.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _profession = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    _profession.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _busy = true);
    await context.read<AuthModel>().register(
          name: _name.text.trim(),
          email: _email.text.trim(),
          password: _password.text,
          profession: _profession.text.trim(),
        );
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthModel>();
    return AuthScaffold(
      title: 'Crea tu cuenta',
      subtitle: 'Aprende Python con ejemplos de tu profesión',
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextFormField(
              controller: _name,
              textCapitalization: TextCapitalization.words,
              enabled: !_busy,
              decoration: const InputDecoration(
                labelText: 'Nombre completo',
                prefixIcon: Icon(Symbols.person),
              ),
              validator: (v) => (v == null || v.trim().length < 2)
                  ? 'Escribe tu nombre'
                  : null,
            ),
            const SizedBox(height: AppSpacing.lg),
            TextFormField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              enabled: !_busy,
              decoration: const InputDecoration(
                labelText: 'Correo',
                prefixIcon: Icon(Symbols.mail),
              ),
              validator: (v) =>
                  (v == null || !v.contains('@')) ? 'Correo inválido' : null,
            ),
            const SizedBox(height: AppSpacing.lg),
            TextFormField(
              controller: _password,
              obscureText: true,
              enabled: !_busy,
              decoration: const InputDecoration(
                labelText: 'Contraseña',
                prefixIcon: Icon(Symbols.lock),
                helperText: 'Mínimo 8 caracteres',
              ),
              validator: (v) =>
                  (v == null || v.length < 8) ? 'Mínimo 8 caracteres' : null,
            ),
            const SizedBox(height: AppSpacing.lg),
            TextFormField(
              controller: _profession,
              textCapitalization: TextCapitalization.sentences,
              enabled: !_busy,
              decoration: const InputDecoration(
                labelText: 'Tu profesión u ocupación',
                prefixIcon: Icon(Symbols.work),
                helperText: 'Ej. Enfermería, Contabilidad, Diseño…',
              ),
              validator: (v) => (v == null || v.trim().length < 2)
                  ? 'Cuéntanos a qué te dedicas'
                  : null,
            ),
            if (auth.hasError) ...[
              const SizedBox(height: AppSpacing.md),
              FeedbackBox(
                kind: FeedbackKind.error,
                message: auth.errorMessage!,
              ),
            ],
            const SizedBox(height: AppSpacing.xl),
            ElevatedButton(
              onPressed: _busy ? null : _submit,
              child: _busy
                  ? const SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        valueColor: AlwaysStoppedAnimation(Colors.white),
                      ),
                    )
                  : const Text('EMPEZAR'),
            ),
            const SizedBox(height: AppSpacing.sm),
            TextButton(
              onPressed: _busy ? null : () => context.go('/login'),
              child: const Text.rich(
                TextSpan(
                  text: '¿Ya tienes cuenta? ',
                  children: [
                    TextSpan(
                      text: 'Inicia sesión',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        color: AppColors.guinda,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
