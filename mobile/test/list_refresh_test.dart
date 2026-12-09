import 'package:coworking/app_scope.dart';
import 'package:coworking/screens/favorites_screen.dart';
import 'package:coworking/screens/home_screen.dart';
import 'package:coworking/services/api_client.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Session extends AuthService {
  @override
  bool get isLoggedIn => true;
}

class _ListApi extends ApiClient {
  _ListApi(this.path) : super(tokenGetter: () => 'session');

  final String path;
  int requests = 0;
  bool fail = false;
  bool hasResult = false;

  @override
  Future<Map<String, dynamic>> send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? query,
    bool auth = true,
  }) async {
    expect(path, this.path);
    requests++;
    if (fail) throw const ApiException('Sem conexão com o servidor.');
    return {
      'data': [
        if (hasResult) {'id': 1, 'name': 'Sala Paulista', 'is_favorite': true},
      ],
      'meta': {'total': hasResult ? 1 : 0},
    };
  }
}

Future<void> _show(
  WidgetTester tester,
  AuthService auth,
  _ListApi api,
  Widget home,
) async {
  addTearDown(auth.dispose);
  await tester.pumpWidget(
    AppScope(
      auth: auth,
      spaces: SpacesService(api),
      child: MaterialApp(home: home),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('refreshes an empty catalog by pull or button', (tester) async {
    final api = _ListApi('/spaces');
    final auth = AuthService();
    await _show(tester, auth, api, HomeScreen(auth: auth));
    expect(find.text('Ainda não há locais disponíveis'), findsOneWidget);

    await tester.drag(
      find.descendant(
        of: find.byType(RefreshIndicator),
        matching: find.byType(ListView),
      ),
      const Offset(0, 240),
    );
    await tester.pumpAndSettle();
    expect(api.requests, 2);

    api.hasResult = true;
    await tester.tap(find.text('Atualizar vitrine'));
    await tester.pumpAndSettle();
    expect(find.text('Sala Paulista'), findsOneWidget);
  });

  testWidgets('retries a failed favorites load and refreshes an empty list', (
    tester,
  ) async {
    final api = _ListApi('/favorites')..fail = true;
    await _show(tester, _Session(), api, const FavoritesScreen());
    expect(find.text('Sem conexão com o servidor.'), findsOneWidget);

    api.fail = false;
    await tester.tap(find.text('Tentar de novo'));
    await tester.pumpAndSettle();
    expect(find.text('Você ainda não salvou nenhum local'), findsOneWidget);

    api.hasResult = true;
    await tester.drag(find.byType(ListView), const Offset(0, 240));
    await tester.pumpAndSettle();
    expect(find.text('Sala Paulista'), findsOneWidget);
    expect(api.requests, 3);
  });
}
