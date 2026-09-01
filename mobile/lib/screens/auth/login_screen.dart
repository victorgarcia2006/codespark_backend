import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../state/auth_model.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';
import '../../widgets/content_widgets.dart';
import 'auth_scaffold.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _busy = true);
    final auth = context.read<AuthModel>();
    await auth.login(_email.text.trim(), _password.text);
    if (mounted) setState(() => _busy = false);
    // En éxito, el redirect de go_router lleva a /home.
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthModel>();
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
              autofillHints: const [AutofillHints.password],
              enabled: !_busy,
              onFieldSubmitted: (_) => _submit(),
              decoration: const InputDecoration(
                labelText: 'Contraseña',
                prefixIcon: Icon(Symbols.lock),
              ),
              validator: (v) =>
                  (v == null || v.length < 8) ? 'Mínimo 8 caracteres' : null,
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
                  : const Text('ENTRAR'),
            ),
            const SizedBox(height: AppSpacing.sm),
            TextButton(
              onPressed: _busy ? null : () => context.go('/register'),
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
