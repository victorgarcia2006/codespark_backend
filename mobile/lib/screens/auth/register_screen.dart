import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';

import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import 'auth_scaffold.dart';

/// Registro. La profesión es texto libre (la usa la personalización por IA).
/// El envío se conectará con AuthModel en la siguiente fase.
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

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    _profession.dispose();
    super.dispose();
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    // TODO(fase siguiente): AuthModel.register(...).
    context.go('/home');
  }

  @override
  Widget build(BuildContext context) {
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
              decoration: const InputDecoration(
                labelText: 'Nombre completo',
                prefixIcon: Icon(Symbols.person),
              ),
              validator: (v) =>
                  (v == null || v.trim().length < 2) ? 'Escribe tu nombre' : null,
            ),
            const SizedBox(height: AppSpacing.lg),
            TextFormField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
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
              decoration: const InputDecoration(
                labelText: 'Tu profesión u ocupación',
                prefixIcon: Icon(Symbols.work),
                helperText: 'Ej. Enfermería, Contabilidad, Diseño…',
              ),
              validator: (v) => (v == null || v.trim().length < 2)
                  ? 'Cuéntanos a qué te dedicas'
                  : null,
            ),
            const SizedBox(height: AppSpacing.xl),
            ElevatedButton(
              onPressed: _submit,
              child: const Text('EMPEZAR'),
            ),
            const SizedBox(height: AppSpacing.sm),
            TextButton(
              onPressed: () => context.go('/login'),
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
