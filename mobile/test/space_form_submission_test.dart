import 'dart:async';

import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/admin/space_form_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Spaces extends SpacesService {
  _Spaces(AuthService auth) : super(auth.api);

  final pending = Completer<Space>();
  int updates = 0;

  @override
  Future<Space> getAdmin(int id) async => Space.fromJson({
        'id': id,
        'name': 'Local',
        'street': 'Av. Paulista',
        'city': 'São Paulo',
        'state': 'SP',
        'hourly_price': 20,
        'booking_enabled': true,
      });

  @override
  Future<Space> update(int id, Map<String, dynamic> payload) {
    updates++;
    return pending.future;
  }
}

void main() {
  testWidgets('ignores a second tap before the save button rebuilds', (tester) async {
    final auth = AuthService();
    addTearDown(auth.dispose);
    final spaces = _Spaces(auth);
    await tester.pumpWidget(AppScope(
      auth: auth,
      spaces: spaces,
      child: const MaterialApp(home: SpaceFormScreen(id: 42)),
    ));
    await tester.pumpAndSettle();

    final submit = find.widgetWithText(FilledButton, 'Salvar alterações');
    await tester.tap(submit);
    await tester.tap(submit);
    await tester.pump();
    expect(spaces.updates, 1);

    spaces.pending.completeError(const ApiException('Tente novamente.'));
    await tester.pumpAndSettle();
    expect(find.text('Tente novamente.'), findsOneWidget);
  });
}
