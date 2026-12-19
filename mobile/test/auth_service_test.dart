import 'dart:async';
import 'dart:convert';

import 'package:coworking/services/auth_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'logout clears locally and an old 401 cannot erase a later login',
    () async {
      SharedPreferences.setMockInitialValues({});
      final auth = AuthService();
      addTearDown(auth.dispose);
      final logoutResponse = Completer<http.Response>();

      final client = MockClient((request) async {
        if (request.url.path.endsWith('/auth/login')) {
          final email =
              (jsonDecode(request.body) as Map<String, dynamic>)['email']
                  as String;
          final first = email == 'ana@example.com';
          return http.Response(
            jsonEncode({
              'token': first ? 'old-token' : 'new-token',
              'user': {
                'id': first ? 1 : 2,
                'name': first ? 'Ana' : 'Bia',
                'email': email,
              },
            }),
            200,
          );
        }
        if (request.url.path.endsWith('/auth/logout')) {
          expect(request.headers['authorization'], 'Bearer old-token');
          return logoutResponse.future;
        }
        return http.Response('{}', 401);
      });

      await http.runWithClient(() async {
        await auth.init();
        await auth.login('ana@example.com', 'fixture');
        expect(auth.user?.id, 1);

        final logout = auth.logout();
        expect(auth.isLoggedIn, isFalse);
        expect(auth.token, isNull);

        await auth.login('bia@example.com', 'fixture');
        logoutResponse.complete(http.Response('{}', 401));
        await logout;

        expect(auth.user?.id, 2);
        expect(auth.token, 'new-token');
        final prefs = await SharedPreferences.getInstance();
        expect(prefs.getString('auth_token'), 'new-token');

        await expectLater(
          auth.api.send('GET', '/auth/me'),
          throwsA(isA<ApiException>()),
        );
        expect(auth.isLoggedIn, isFalse);
      }, () => client);
    },
  );
}
