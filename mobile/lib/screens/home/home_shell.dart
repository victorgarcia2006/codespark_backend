import 'package:flutter/material.dart';
import 'package:material_symbols_icons/symbols.dart';

import '../achievements/achievements_view.dart';
import '../learn/levels_view.dart';
import '../profile/profile_view.dart';

/// Shell principal con la navegación inferior de los mockups
/// (Aprender / Logros / Perfil).
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;

  static const _pages = [LevelsView(), AchievementsView(), ProfileView()];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _tab, children: _pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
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
