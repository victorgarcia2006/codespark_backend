import 'package:flutter/material.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../state/course_model.dart';
import '../../state/profile_model.dart';
import '../../state/progress_model.dart';
import '../achievements/achievements_view.dart';
import '../learn/levels_view.dart';
import '../profile/profile_view.dart';

/// Shell principal con la navegación inferior de los mockups
/// (Aprender / Logros / Perfil). Como es un IndexedStack, cada tab conserva su
/// estado; al volver a una pestaña se refrescan sus datos.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;

  static const _pages = [LevelsView(), AchievementsView(), ProfileView()];

  void _select(int i) {
    setState(() => _tab = i);
    // Refresca los datos de la pestaña a la que se entra (sus initState solo
    // corren una vez porque el IndexedStack las mantiene vivas).
    switch (i) {
      case 0:
        context.read<CourseModel>().loadLevels();
        context.read<ProgressModel>().refresh();
        break;
      case 1:
      case 2:
        context.read<ProfileModel>().load();
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _tab, children: _pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: _select,
        destinations: const [
          NavigationDestination(
            icon: Icon(Symbols.target),
            selectedIcon: Icon(Symbols.target, fill: 1),
            label: 'Aprender',
          ),
          NavigationDestination(
            icon: Icon(Symbols.trophy),
            selectedIcon: Icon(Symbols.trophy, fill: 1),
            label: 'Logros',
          ),
          NavigationDestination(
            icon: Icon(Symbols.person),
            selectedIcon: Icon(Symbols.person, fill: 1),
            label: 'Perfil',
          ),
        ],
      ),
    );
  }
}
