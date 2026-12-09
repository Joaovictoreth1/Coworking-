import 'package:coworking/main.dart';
import 'package:coworking/services/api_client.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Auth extends AuthService {
  AuthUser? _signedIn;

  @override
  AuthUser? get user => _signedIn;

  @override
  bool get isLoggedIn => _signedIn != null;

  void signIn() {
    _signedIn = const AuthUser(
      id: 9,
      name: 'Ana Souza',
      email: 'ana@example.test',
    );
    notifyListeners();
  }

  @override
  Future<void> logout() async {
    _signedIn = null;
    notifyListeners();
  }
}

class _Api extends ApiClient {
  _Api() : super(tokenGetter: () => null);

  final paths = <String>[];

  @override
  Future<Map<String, dynamic>> send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? query,
    bool auth = true,
  }) async {
    paths.add(path);
    return {
      'data': [],
      'meta': {'total': 0},
    };
  }
}

void main() {
  testWidgets('tabs preserve catalog search and gate favorites on sign-in', (
    tester,
  ) async {
    final auth = _Auth();
    addTearDown(auth.dispose);
    final api = _Api();
    await tester.pumpWidget(MyApp(auth: auth, spaces: SpacesService(api)));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), 'Paulista');
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Favoritos'));
    await tester.pumpAndSettle();
    expect(find.text('Seus espaços favoritos'), findsOneWidget);
    expect(api.paths, isNot(contains('/favorites')));

    await tester.tap(find.text('Entrar'));
    await tester.pumpAndSettle();
    expect(find.text('Não tem conta? Cadastre-se'), findsOneWidget);
    auth.signIn();
    await tester.binding.handlePopRoute();
    await tester.pumpAndSettle();
    expect(find.text('Meus favoritos'), findsOneWidget);
    expect(api.paths, contains('/favorites'));

    await tester.tap(find.text('Explorar locais'));
    await tester.pumpAndSettle();
    expect(find.text('Paulista'), findsOneWidget);
    expect(
      tester.widget<NavigationBar>(find.byType(NavigationBar)).selectedIndex,
      0,
    );
  });

  testWidgets(
    'profile shows signed-in account and returns to guest after logout',
    (tester) async {
      final auth = _Auth()..signIn();
      addTearDown(auth.dispose);
      await tester.pumpWidget(MyApp(auth: auth, spaces: SpacesService(_Api())));
      await tester.pumpAndSettle();

      await tester.tap(find.text('Perfil'));
      await tester.pumpAndSettle();
      expect(find.text('Ana Souza'), findsOneWidget);
      expect(find.text('Meus locais'), findsOneWidget);
      await tester.tap(find.text('Sair'));
      await tester.pumpAndSettle();
      expect(find.text('Acesse sua conta'), findsOneWidget);
      expect(find.text('Ana Souza'), findsNothing);

      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(find.text('Encontre o espaço ideal'), findsOneWidget);
    },
  );
}
