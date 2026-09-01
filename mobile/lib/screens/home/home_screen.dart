import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:material_symbols_icons/symbols.dart';
import 'package:provider/provider.dart';

import '../../services/api/token_storage.dart';
import '../../theme/app_colors.dart';
import '../../theme/app_spacing.dart';

/// Shell principal con la navegación inferior de los mockups
/// (Aprender / Logros / Perfil). Cada pestaña es un placeholder hasta que
/// lleguen CourseModel, ProgressModel y ProfileModel.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tab = 0;

  static const _tabs = [
    _TabDef('Aprender', Symbols.target),
    _TabDef('Logros', Symbols.trophy),
    _TabDef('Perfil', Symbols.person),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_tabs[_tab].label),
        actions: [
          IconButton(
            icon: const Icon(Symbols.logout),
            tooltip: 'Cerrar sesión',
            onPressed: () async {
              await context.read<TokenStorage>().clear();
              if (context.mounted) context.go('/login');
            },
          ),
        ],
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.xxl),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(_tabs[_tab].icon, size: 56, color: AppColors.rosa),
              const SizedBox(height: AppSpacing.md),
              Text(
                '${_tabs[_tab].label} — en construcción',
                style: Theme.of(context).textTheme.titleMedium,
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: [
          for (final t in _tabs)
            NavigationDestination(icon: Icon(t.icon), label: t.label),
        ],
      ),
    );
  }
}

class _TabDef {
  const _TabDef(this.label, this.icon);
  final String label;
  final IconData icon;
}
