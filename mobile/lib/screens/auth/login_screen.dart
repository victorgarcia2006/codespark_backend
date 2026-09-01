import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';

import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import 'auth_scaffold.dart';

/// Inicio de sesión. UI base con el sistema de diseño de CLAUDE.md (los mockups
/// no cubren esta pantalla). El envío se conectará con AuthModel en la
/// siguiente fase.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    // TODO(fase siguiente): AuthModel.login(email, password).
    context.go('/home');
  }

  @override
  Widget build(BuildContext context) {
    return AuthScaffold(
      title: 'Hola de nuevo',
      subtitle: 'Continúa tu camino a programar',
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextFormField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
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
              autofillHints: const [AutofillHints.password],
              decoration: const InputDecoration(
                labelText: 'Contraseña',
                prefixIcon: Icon(Symbols.lock),
              ),
              validator: (v) =>
                  (v == null || v.length < 8) ? 'Mínimo 8 caracteres' : null,
            ),
            const SizedBox(height: AppSpacing.xl),
            ElevatedButton(onPressed: _submit, child: const Text('ENTRAR')),
            const SizedBox(height: AppSpacing.sm),
            TextButton(
              onPressed: () => context.go('/register'),
              child: const Text.rich(
                TextSpan(
                  text: '¿Nuevo aquí? ',
                  children: [
                    TextSpan(
                      text: 'Crea tu cuenta',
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
