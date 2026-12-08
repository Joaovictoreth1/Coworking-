import 'dart:async';
import 'dart:convert';

import 'package:coworking/services/auth_service.dart';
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
}
