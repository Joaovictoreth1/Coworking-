import 'package:material_ui/material_ui.dart';

import '../app_scope.dart';
import '../services/auth_service.dart';
import '../widgets/common.dart';
import 'admin/spaces_list_screen.dart';
import 'favorites_screen.dart';
import 'home_screen.dart';
import 'login_screen.dart';
import 'my_bookings_screen.dart';

enum _Tab {
  catalog('Vitrine', Icons.storefront_outlined, Icons.storefront),
  favorites('Favoritos', Icons.favorite_border, Icons.favorite),
  bookings('Reservas', Icons.event_note_outlined, Icons.event_note),
  profile('Perfil', Icons.person_outline, Icons.person);

  const _Tab(this.label, this.icon, this.selectedIcon);

  final String label;
  final IconData icon;
  final IconData selectedIcon;
}

class AppShell extends StatefulWidget {
  const AppShell({super.key});

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  _Tab _tab = _Tab.catalog;

  void _select(_Tab tab) {
    if (tab == _tab) return;
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() => _tab = tab);
  }

  void _signIn(AuthService auth) {
    Navigator.of(context)
        .push(MaterialPageRoute<void>(builder: (_) => LoginScreen(auth: auth)));
  }

  Widget _destination(AuthService auth) => switch (_tab) {
    _Tab.catalog => const SizedBox.shrink(),
    _Tab.favorites =>
      auth.isLoggedIn
          ? FavoritesScreen(
              key: ValueKey(auth.user?.id),
              onExplore: () => _select(_Tab.catalog),
            )
          : Scaffold(
              appBar: AppBar(title: const Text('Meus favoritos')),
              body: ListView(
                children: [
                  EmptyState(
                    title: 'Seus espaços favoritos',
                    message: 'Entre na sua conta para acessar os espaços que você salvou.',
                    action: FilledButton(
                      onPressed: () => _signIn(auth),
                      child: const Text('Entrar'),
                    ),
                  ),
                ],
              ),
            ),
    _Tab.bookings =>
      auth.isLoggedIn
          ? MyBookingsScreen(key: ValueKey(auth.token))
          : Scaffold(
              appBar: AppBar(title: const Text('Minhas reservas')),
              body: ListView(
                children: [
                  EmptyState(
                    title: 'Acompanhe suas reservas',
                    message: 'Entre na sua conta para ver suas reservas.',
                    action: FilledButton(
                      onPressed: () => _signIn(auth),
                      child: const Text('Entrar'),
                    ),
                  ),
                ],
              ),
            ),
    _Tab.profile => _Profile(auth: auth, onSignIn: () => _signIn(auth)),
  };

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context).auth;
    final catalogActive = _tab == _Tab.catalog;
    return PopScope(
      canPop: catalogActive,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !catalogActive) _select(_Tab.catalog);
      },
      child: Scaffold(
        body: Stack(
          fit: StackFit.expand,
          children: [
            Offstage(
              offstage: !catalogActive,
              child: TickerMode(
                enabled: catalogActive,
                child: HomeScreen(auth: auth, active: catalogActive),
              ),
            ),
            if (!catalogActive)
              ListenableBuilder(
                listenable: auth,
                builder: (context, _) => _destination(auth),
              ),
          ],
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: _tab.index,
          onDestinationSelected: (index) => _select(_Tab.values[index]),
          destinations: [
            for (final tab in _Tab.values)
              NavigationDestination(
                icon: Icon(tab.icon),
                selectedIcon: Icon(tab.selectedIcon),
                label: tab.label,
              ),
          ],
        ),
      ),
    );
  }
}

class _Profile extends StatelessWidget {
  const _Profile({required this.auth, required this.onSignIn});

  final AuthService auth;
  final VoidCallback onSignIn;

  @override
  Widget build(BuildContext context) {
    final user = auth.user;
    return Scaffold(
      appBar: AppBar(title: const Text('Meu perfil')),
      body: ListView(
        children: user == null
            ? [
                EmptyState(
                  title: 'Acesse sua conta',
                  message: 'Entre ou cadastre-se para gerenciar seus espaços e favoritos.',
                  action: FilledButton(
                    onPressed: onSignIn,
                    child: const Text('Entrar'),
                  ),
                ),
              ]
            : [
                ListTile(
                  leading: const Icon(Icons.account_circle_outlined),
                  title: Text(user.name),
                  subtitle: Text(user.email),
                ),
                const Divider(),
                ListTile(
                  leading: const Icon(Icons.business_outlined),
                  title: Text(
                    user.isAdmin ? 'Gerenciar locais' : 'Meus locais',
                  ),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const SpacesListScreen(),
                    ),
                  ),
                ),
                ListTile(
                  leading: const Icon(Icons.logout),
                  title: const Text('Sair'),
                  onTap: auth.logout,
                ),
              ],
      ),
    );
  }
}
