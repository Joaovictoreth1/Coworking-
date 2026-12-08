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

  final space = Space.fromJson({
    'id': 42,
    'name': 'Local',
    'street': 'Av. Paulista',
    'city': 'São Paulo',
    'state': 'SP',
    'hourly_price': 20,
  });
  final pending = Completer<Space>();
  bool updating = false;

  @override
  Future<Space> getAdmin(int id) async => space;

  @override
  Future<Space> update(int id, Map<String, dynamic> payload) {
    updating = true;
    return pending.future;
  }
}

void main() {
  testWidgets('finishes a save after leaving the space form', (tester) async {
    final auth = AuthService();
    addTearDown(auth.dispose);
    final spaces = _Spaces(auth);
    final navigator = GlobalKey<NavigatorState>();
    await tester.pumpWidget(AppScope(
      auth: auth,
      spaces: spaces,
      child: MaterialApp(navigatorKey: navigator, home: const Scaffold()),
    ));
    navigator.currentState!.push(
      MaterialPageRoute<void>(builder: (_) => const SpaceFormScreen(id: 42)),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Salvar alterações'));
    await tester.pump();
    expect(spaces.updating, isTrue);

    navigator.currentState!.pop();
    await tester.pumpAndSettle();
    expect(find.byType(SpaceFormScreen), findsNothing);

    spaces.pending.complete(spaces.space);
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  });
}
