import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import 'core/router.dart';
import 'services/api/ai_api.dart';
import 'services/api/api_client.dart';
import 'services/api/auth_api.dart';
import 'services/api/courses_api.dart';
import 'services/api/progress_api.dart';
import 'services/api/token_storage.dart';
import 'services/api/users_api.dart';
import 'state/auth_model.dart';
import 'state/course_model.dart';
import 'state/profile_model.dart';
import 'state/progress_model.dart';
import 'theme/app_theme.dart';

/// Raíz de la app: cablea servicios (token, cliente HTTP, APIs) y modelos de
/// feature (todos extienden `BaseNotifier`) en el árbol de Provider, y monta el
/// router con `redirect` reactivo a la sesión.
class CodeSparkApp extends StatefulWidget {
  const CodeSparkApp({super.key});

  @override
  State<CodeSparkApp> createState() => _CodeSparkAppState();
}

class _CodeSparkAppState extends State<CodeSparkApp> {
  final _tokens = TokenStorage();
  late final ApiClient _api = ApiClient(tokens: _tokens);

  late final AuthApi _authApi = AuthApi(_api);
  late final UsersApi _usersApi = UsersApi(_api);
  late final CoursesApi _coursesApi = CoursesApi(_api);
  late final ProgressApi _progressApi = ProgressApi(_api);
  late final AiApi _aiApi = AiApi(_api);

  late final AuthModel _auth = AuthModel(
    authApi: _authApi,
    usersApi: _usersApi,
    tokens: _tokens,
  );
  late final GoRouter _router = buildRouter(_auth);

  @override
  void initState() {
    super.initState();
    // El 401 en peticiones autenticadas fuerza logout (y el redirect navega).
    _api.onUnauthorized = _auth.forceLogout;
    _auth.bootstrap();
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<TokenStorage>.value(value: _tokens),
        Provider<ApiClient>.value(value: _api),
        Provider<AiApi>.value(value: _aiApi),
        ChangeNotifierProvider<AuthModel>.value(value: _auth),
        ChangeNotifierProvider<ProgressModel>(
          create: (_) => ProgressModel(_progressApi),
        ),
        ChangeNotifierProvider<CourseModel>(
          create: (_) => CourseModel(_coursesApi),
        ),
        ChangeNotifierProvider<ProfileModel>(
          create: (_) => ProfileModel(
            usersApi: _usersApi,
            progressApi: _progressApi,
            auth: _auth,
          ),
        ),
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
