import 'dart:async';

import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/admin/spaces_list_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _OwnerAuth extends AuthService {
  @override
  bool get isLoggedIn => true;

  @override
  AuthUser get user =>
      const AuthUser(id: 1, name: 'Responsável', email: 'owner@example.com');
}

class _Spaces extends SpacesService {
  _Spaces(AuthService auth) : super(auth.api);

  final oldPage = Completer<Paginated<Space>>();
  final requests = <(String, int)>[];

  @override
  Future<Paginated<Space>> listAdmin({
    int page = 1,
    String q = '',
    String status = '',
  }) async {
    requests.add((q, page));
    if (page == 2) return oldPage.future;
    if (q.isNotEmpty) {
      return const Paginated(
        [],
        PageMeta(currentPage: 1, lastPage: 1, total: 0),
      );
    }
    return Paginated(
      List.generate(
        15,
        (i) => Space.fromJson({'id': i + 1, 'name': 'Local ${i + 1}'}),
      ),
      const PageMeta(currentPage: 1, lastPage: 2, total: 16),
    );
  }
}

void main() {
  testWidgets('an obsolete page error does not replace the new empty search', (
    tester,
  ) async {
    final auth = _OwnerAuth();
    final spaces = _Spaces(auth);
    addTearDown(auth.dispose);
    await tester.pumpWidget(
      AppScope(
        auth: auth,
        spaces: spaces,
        child: const MaterialApp(home: SpacesListScreen()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Meus locais'), findsOneWidget);

    final list = tester.widget<ListView>(find.byType(ListView));
    list.controller!.jumpTo(list.controller!.position.maxScrollExtent);
    await tester.pump();
    expect(spaces.requests, contains(('', 2)));

    await tester.enterText(find.byType(TextField), 'Sem resultado');
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();
    expect(find.text('Nenhum local encontrado'), findsOneWidget);

    spaces.oldPage.completeError(
      const ApiException('Erro da pesquisa anterior'),
    );
    await tester.pumpAndSettle();
    expect(find.text('Nenhum local encontrado'), findsOneWidget);
    expect(find.text('Erro da pesquisa anterior'), findsNothing);
  });
}
