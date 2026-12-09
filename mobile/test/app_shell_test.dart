import 'package:coworking/main.dart';
import 'package:coworking/screens/my_bookings_screen.dart';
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

class _BookingAuth extends _Auth {
  _BookingAuth(this._api);

  final _Api _api;

  @override
  ApiClient get api => _api;

  @override
  String? get token => isLoggedIn ? 'booking-token' : null;

  @override
  Future<void> login(String email, String password) async => signIn();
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
    'reservations prompts guests and loads bookings on the same tab after login',
    (tester) async {
      final api = _Api();
      final auth = _BookingAuth(api);
      addTearDown(auth.dispose);
      await tester.pumpWidget(MyApp(auth: auth, spaces: SpacesService(api)));
      await tester.pumpAndSettle();

      await tester.tap(find.text('Reservas'));
      await tester.pumpAndSettle();
      expect(find.text('Acompanhe suas reservas'), findsOneWidget);
      expect(find.byType(MyBookingsScreen), findsNothing);
      expect(api.paths, isNot(contains('/bookings')));

      await tester.tap(find.widgetWithText(FilledButton, 'Entrar'));
      await tester.pumpAndSettle();
      await tester.enterText(
        find.widgetWithText(TextFormField, 'E-mail'),
        'ana@example.test',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Senha'),
        'senha123',
      );
      await tester.tap(find.widgetWithText(FilledButton, 'Entrar'));
      await tester.pumpAndSettle();

      expect(find.byType(MyBookingsScreen), findsOneWidget);
      expect(find.text('Você ainda não tem reservas.'), findsOneWidget);
      expect(api.paths.where((path) => path == '/bookings'), hasLength(1));
      expect(
        tester.widget<NavigationBar>(find.byType(NavigationBar)).selectedIndex,
        2,
      );

      await auth.logout();
      await tester.pumpAndSettle();
      expect(find.byType(MyBookingsScreen), findsNothing);
      expect(find.text('Acompanhe suas reservas'), findsOneWidget);
    },
  );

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
