import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/admin/space_form_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Spaces extends SpacesService {
  _Spaces(AuthService auth, this.space) : super(auth.api);

  final Space space;
  Map<String, dynamic>? saved;

  @override
  Future<Space> getAdmin(int id) async => space;

  @override
  Future<Space> update(int id, Map<String, dynamic> payload) async {
    saved = payload;
    return space;
  }
}

Future<_Spaces> _openAndSubmit(
  WidgetTester tester,
  Map<String, dynamic> fields,
) async {
  final auth = AuthService();
  addTearDown(auth.dispose);
  final spaces = _Spaces(
    auth,
    Space.fromJson({
      'id': 42,
      'name': 'Local',
      'city': 'São Paulo',
      'state': 'SP',
      ...fields,
    }),
  );
  await tester.pumpWidget(
    AppScope(
      auth: auth,
      spaces: spaces,
      child: const MaterialApp(home: SpaceFormScreen(id: 42)),
    ),
  );
  await tester.pumpAndSettle();
  await tester.tap(find.text('Salvar alterações'));
  await tester.pumpAndSettle();
  return spaces;
}

void main() {
  testWidgets(
    'updates a catalog-only space without inventing address or schedules',
    (tester) async {
      final spaces = await _openAndSubmit(tester, {'booking_enabled': false});

      expect(spaces.space.copyWith(isFavorite: true).bookingEnabled, isFalse);
      expect(spaces.saved, containsPair('street', null));
      expect(spaces.saved, containsPair('opening_hours', null));
      expect(spaces.saved, isNot(contains('availability')));
      expect(spaces.saved, isNot(contains('booking_enabled')));
    },
  );

  testWidgets(
    'validates a monthly-only rate before updating a bookable space',
    (tester) async {
      final spaces = await _openAndSubmit(tester, {
        'booking_enabled': true,
        'street': 'Av. Paulista',
        'monthly_price': 200,
      });

      expect(spaces.saved, isNull);
      expect(find.text('Confira os campos destacados.'), findsOneWidget);
    },
  );
}
