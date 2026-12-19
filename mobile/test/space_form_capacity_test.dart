import 'package:coworking/screens/admin/space_form_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('validates the API capacity limit before submitting', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: SpaceFormScreen()));
    final field = find.widgetWithText(TextField, 'Capacidade (pessoas) — opcional');
    final submit = find.text('Cadastrar local');
    const error = 'Informe uma capacidade de até 100.000 pessoas.';

    await tester.enterText(field, '100001');
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(find.text(error), findsOneWidget);

    await tester.enterText(field, '100000');
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(find.text(error), findsNothing);
  });
}
