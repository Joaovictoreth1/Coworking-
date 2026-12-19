import 'package:coworking/main.dart';
import 'package:coworking/services/api_client.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _CatalogApi extends ApiClient {
  _CatalogApi() : super(tokenGetter: () => null);

  @override
  Future<Map<String, dynamic>> send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? query,
    bool auth = true,
  }) async => {
    'data': [
      {'id': 1, 'name': 'Biblioteca', 'is_free': true},
    ],
    'meta': {'total': 1},
  };
}

void main() {
  testWidgets('updates the catalog theme when system brightness changes', (
    tester,
  ) async {
    final auth = AuthService();
    addTearDown(auth.dispose);
    final platform = tester.binding.platformDispatcher;
    addTearDown(platform.clearPlatformBrightnessTestValue);
    platform.platformBrightnessTestValue = Brightness.light;
    await tester.pumpWidget(
      MyApp(auth: auth, spaces: SpacesService(_CatalogApi())),
    );
    await tester.pumpAndSettle();

    final price = find.text('Entrada gratuita');
    ColorScheme scheme() => Theme.of(tester.element(price)).colorScheme;

    expect(scheme().brightness, Brightness.light);
    final lightSurface = scheme().surface;
    platform.platformBrightnessTestValue = Brightness.dark;
    await tester.pumpAndSettle();
    expect(scheme().brightness, Brightness.dark);
    expect(scheme().surface, isNot(lightSurface));
    expect(tester.widget<Text>(price).style?.color, scheme().tertiary);
  });
}
