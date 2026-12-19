import 'dart:async';

import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/home_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Spaces extends SpacesService {
  _Spaces(AuthService auth) : super(auth.api);

  final oldPage = Completer<Paginated<Space>>();
  final requests = <(String, int)>[];

  @override
  Future<Paginated<Space>> listPublic(
    SpaceFilters filters, {
    int page = 1,
  }) async {
    requests.add((filters.q, page));
    if (page == 2) return oldPage.future;
    if (filters.q.isNotEmpty) {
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
  testWidgets('ignores a failed page request from before a new public search', (
    tester,
  ) async {
    final auth = AuthService();
    final spaces = _Spaces(auth);
    addTearDown(auth.dispose);
    await tester.pumpWidget(
      AppScope(
        auth: auth,
        spaces: spaces,
        child: MaterialApp(home: HomeScreen(auth: auth)),
      ),
    );
    await tester.pumpAndSettle();

    final list = tester.widget<ListView>(
      find.byWidgetPredicate(
        (widget) => widget is ListView && widget.controller != null,
      ),
    );
    list.controller!.jumpTo(list.controller!.position.maxScrollExtent);
    await tester.pump();
    expect(spaces.requests, contains(('', 2)));

    await tester.enterText(find.byType(TextField), 'Sem resultado');
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();
    expect(spaces.requests, contains(('Sem resultado', 1)));
    expect(find.text('Nenhum local encontrado'), findsOneWidget);

    spaces.oldPage.completeError(
      const ApiException('Erro da pesquisa anterior'),
    );
    await tester.pumpAndSettle();
    expect(find.text('Nenhum local encontrado'), findsOneWidget);
    expect(find.text('Erro da pesquisa anterior'), findsNothing);
  });
}
