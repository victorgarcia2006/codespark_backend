import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'core/router.dart';
import 'services/api/api_client.dart';
import 'services/api/auth_api.dart';
import 'services/api/token_storage.dart';
import 'theme/app_theme.dart';

/// Raíz de la app: inyecta los servicios compartidos (almacenamiento del token,
/// cliente HTTP, APIs) y monta el router con el tema central.
///
/// Los modelos de feature (AuthModel, CourseModel, ProgressModel, ProfileModel)
/// se añadirán a este árbol de Provider en las siguientes fases; todos
/// extenderán `BaseNotifier`.
class CodeSparkApp extends StatefulWidget {
  const CodeSparkApp({super.key});

  @override
  State<CodeSparkApp> createState() => _CodeSparkAppState();
}

class _CodeSparkAppState extends State<CodeSparkApp> {
  final _router = buildRouter();
  late final TokenStorage _tokens = TokenStorage();
  late final ApiClient _apiClient = ApiClient(
    tokens: _tokens,
    onUnauthorized: () => _router.go('/login'),
  );

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<TokenStorage>.value(value: _tokens),
        Provider<ApiClient>.value(value: _apiClient),
        Provider<AuthApi>(create: (_) => AuthApi(_apiClient)),
      ],
      child: MaterialApp.router(
        title: 'CodeSpark',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        routerConfig: _router,
      ),
    );
  }
}
