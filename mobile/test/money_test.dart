import 'package:coworking/models/space.dart';
import 'package:coworking/screens/admin/space_form_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  test('accepts Brazilian currency and plain decimal notation', () {
    expect(parseMoney(r'R$ 1.234,50'), 1234.5);
    expect(parseMoney('35,5'), 35.5);
    expect(parseMoney('35.5'), 35.5);
    expect(parseMoney(' 42 '), 42);
  });

  test('rejects malformed and non-finite amounts', () {
    for (final value in ['-35,50', '35 reais', '2e3', '1.2.34,50', '', '35,', '9' * 310]) {
      expect(parseMoney(value), isNull, reason: value);
    }
  });

  testWidgets('preserves the sign of a pasted admin price for validation', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: SpaceFormScreen()));
    final price = find.widgetWithText(TextField, 'Preço');
    await tester.scrollUntilVisible(price, 200, scrollable: find.byType(Scrollable).first);
    await tester.enterText(price, '-35,50');
    expect(tester.widget<TextField>(price).controller!.text, '-35,50');
  });
}
