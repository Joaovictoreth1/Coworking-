import 'dart:async';
import 'dart:convert';

import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  for (final status in [200, 401]) {
    test('restores the cached profile without waiting for /auth/me ($status)', () async {
      final cached = {'id': 1, 'name': 'Ana', 'email': 'ana@example.com'};
      final current = {'id': 2, 'name': 'Bia', 'email': 'bia@example.com'};
      SharedPreferences.setMockInitialValues({
        'auth_token': 'cached-token',
        'auth_user': jsonEncode(cached),
      });
      final auth = AuthService();
      addTearDown(auth.dispose);
      final refreshStarted = Completer<void>();
      final refreshResponse = Completer<http.Response>();
      final client = MockClient((request) async {
        if (request.url.path.endsWith('/auth/me')) {
          expect(request.headers['authorization'], 'Bearer cached-token');
          refreshStarted.complete();
          return refreshResponse.future;
        }
        expect(request.url.path, endsWith('/auth/login'));
        return http.Response(jsonEncode({'token': 'current-token', 'user': current}), 200);
      });

      await http.runWithClient(() async {
        var initialized = false;
        final startup = auth.init().then((_) => initialized = true);
        await refreshStarted.future;
        await Future<void>.delayed(Duration.zero);
        final initializedBeforeRefresh = initialized && auth.user?.id == 1;

        await auth.login('bia@example.com', 'fixture');
        refreshResponse.complete(http.Response(jsonEncode({'user': cached}), status));
        await startup;
        await Future<void>.delayed(Duration.zero);

        expect(initializedBeforeRefresh, isTrue);
        expect(auth.user?.id, 2);
        expect(auth.token, 'current-token');
      }, () => client);
    });
  }

  test('a late favorites 401 for the cached token does not clear a new login', () async {
    final cached = {'id': 1, 'name': 'Ana', 'email': 'ana@example.com'};
    final current = {'id': 2, 'name': 'Bia', 'email': 'bia@example.com'};
    SharedPreferences.setMockInitialValues({
      'auth_token': 'cached-token',
      'auth_user': jsonEncode(cached),
    });
    final auth = AuthService();
    addTearDown(auth.dispose);
    final spaces = SpacesService(auth.api);
    final refreshResponse = Completer<http.Response>();
    final favoritesResponse = Completer<http.Response>();
    final favoritesStarted = Completer<void>();
    final expired = Completer<void>();
    auth.addListener(() {
      if (!auth.isLoggedIn && !expired.isCompleted) expired.complete();
    });

    final client = MockClient((request) async {
      if (request.url.path.endsWith('/auth/login')) {
        return http.Response(jsonEncode({'token': 'current-token', 'user': current}), 200);
      }
      expect(request.headers['authorization'], 'Bearer cached-token');
      if (request.url.path.endsWith('/auth/me')) return refreshResponse.future;
      expect(request.url.path, endsWith('/favorites'));
      favoritesStarted.complete();
      return favoritesResponse.future;
    });

    await http.runWithClient(() async {
      await auth.init();
      expect(auth.token, 'cached-token');
      final favoritesRejected = expectLater(
        spaces.listFavorites(),
        throwsA(isA<ApiException>().having((e) => e.status, 'status', 401)),
      );
      await favoritesStarted.future;

      refreshResponse.complete(http.Response('{}', 401));
      await expired.future;
      await auth.login('bia@example.com', 'fixture');
      expect(auth.token, 'current-token');

      favoritesResponse.complete(http.Response('{}', 401));
      await favoritesRejected;
      expect(auth.token, 'current-token');
      expect(auth.user?.id, 2);
      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getString('auth_token'), 'current-token');
    }, () => client);
  });
}
