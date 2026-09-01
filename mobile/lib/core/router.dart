import 'package:go_router/go_router.dart';

import '../screens/auth/login_screen.dart';
import '../screens/auth/register_screen.dart';
import '../screens/home/home_shell.dart';
import '../screens/learn/exercise_screen.dart';
import '../screens/learn/module_screen.dart';
import '../screens/profile/edit_profile_screen.dart';
import '../screens/splash/splash_screen.dart';
import '../state/auth_model.dart';

/// Navegación con `redirect` reactivo al estado de sesión de [AuthModel]:
/// - sesión aún sin resolver  → /splash
/// - sin sesión               → /login (o /register)
/// - con sesión               → fuera de splash/login/register
GoRouter buildRouter(AuthModel auth) {
  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: auth,
    redirect: (context, state) {
      final loc = state.matchedLocation;

      if (!auth.isReady) return loc == '/splash' ? null : '/splash';

      final atAuth = loc == '/login' || loc == '/register';
      if (!auth.isAuthenticated) {
        return atAuth ? null : '/login';
      }
      if (loc == '/splash' || atAuth) return '/home';
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const SplashScreen()),
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/register', builder: (_, __) => const RegisterScreen()),
      GoRoute(path: '/home', builder: (_, __) => const HomeShell()),
      GoRoute(
        path: '/edit-profile',
        builder: (_, __) => const EditProfileScreen(),
      ),
      GoRoute(
        path: '/module/:id',
        builder: (_, state) =>
            ModuleScreen(moduleId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/exercise/:id',
        builder: (_, state) => ExerciseScreen(
          exerciseId: state.pathParameters['id']!,
          nav: state.extra is ExerciseNav ? state.extra as ExerciseNav : null,
        ),
      ),
    ],
  );
}
