import 'package:coworking/screens/register_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Auth extends AuthService {
  String? submittedPassword;

  @override
  Future<void> register({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
  }) async {
    submittedPassword = password;
    throw const ApiException('Cadastro indisponível.');
  }
}

void main() {
  testWidgets('registration counts Unicode code points in passwords', (tester) async {
    final auth = _Auth();
    addTearDown(auth.dispose);
    await tester.pumpWidget(MaterialApp(home: RegisterScreen(auth: auth)));
    Finder field(String label) => find.widgetWithText(TextFormField, label);
    await tester.enterText(field('Nome'), 'Ana');
    await tester.enterText(field('E-mail'), 'ana@example.com');

    Future<void> submitPassword(String password) async {
      await tester.enterText(field('Senha'), password);
      await tester.enterText(field('Confirmar senha'), password);
      final submit = find.widgetWithText(FilledButton, 'Cadastrar');
      await tester.ensureVisible(submit);
      await tester.tap(submit);
      await tester.pumpAndSettle();
    }

    await submitPassword('🔒🔒🔒🔒');
    expect(auth.submittedPassword, isNull);
    expect(find.text('A senha deve ter no mínimo 8 caracteres.'), findsOneWidget);

    const validPassword = '🔒🔒🔒🔒abcd';
    await submitPassword(validPassword);
    expect(auth.submittedPassword, validPassword);
  });
}
