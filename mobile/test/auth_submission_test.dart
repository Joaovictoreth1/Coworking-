import 'dart:async';

import 'package:coworking/screens/login_screen.dart';
import 'package:coworking/screens/register_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Auth extends AuthService {
  final pending = Completer<void>();
  int calls = 0;

  @override
  Future<void> login(String email, String password) {
    calls++;
    return pending.future;
  }

  @override
  Future<void> register({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
  }) {
    calls++;
    return pending.future;
  }
}

void main() {
  for (final register in [false, true]) {
    final action = register ? 'Cadastrar' : 'Entrar';
    testWidgets('$action ignores keyboard submission while a request is pending', (tester) async {
      final auth = _Auth();
      addTearDown(auth.dispose);
      await tester.pumpWidget(MaterialApp(
        home: register ? RegisterScreen(auth: auth) : LoginScreen(auth: auth),
      ));
      Finder field(String label) => find.widgetWithText(TextFormField, label);
      if (register) await tester.enterText(field('Nome'), 'Ana');
      await tester.enterText(field('E-mail'), 'ana@example.com');
      await tester.enterText(field('Senha'), 'senhaforte');
      final lastField = field(register ? 'Confirmar senha' : 'Senha');
      if (register) await tester.enterText(lastField, 'senhaforte');

      final submit = find.widgetWithText(FilledButton, action);
      await tester.ensureVisible(submit);
      await tester.tap(submit);
      await tester.pump();
      expect(auth.calls, 1);

      await tester.ensureVisible(lastField);
      await tester.tap(lastField);
      await tester.pump();
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pump();
      expect(auth.calls, 1);

      auth.pending.completeError(const ApiException('Tente novamente.'));
      await tester.pumpAndSettle();
      expect(find.text('Tente novamente.'), findsOneWidget);
    });
  }
}
