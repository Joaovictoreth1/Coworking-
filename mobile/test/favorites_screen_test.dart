import 'dart:async';

import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/favorites_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _SignedInAuth extends AuthService {
  @override
  bool get isLoggedIn => true;
}

class _Spaces extends SpacesService {
  _Spaces(AuthService auth) : super(auth.api);

  final removal = Completer<void>();
  int? removedId;

  @override
  Future<Paginated<Space>> listFavorites({int page = 1}) async => Paginated([
    Space.fromJson({'id': 1, 'name': 'Local', 'is_favorite': true}),
  ], const PageMeta(currentPage: 1, lastPage: 1, total: 1));

  @override
  Future<void> removeFavorite(int spaceId) {
    removedId = spaceId;
    return removal.future;
  }
}

class _PagedSpaces extends SpacesService {
  _PagedSpaces(AuthService auth) : super(auth.api);

  final oldPage = Completer<Paginated<Space>>();
  final requests = <int>[];

  static Paginated<Space> result(int page, int id, String name) => Paginated([
    Space.fromJson({'id': id, 'name': name, 'is_favorite': true}),
  ], PageMeta(currentPage: page, lastPage: 2, total: 2));

  @override
  Future<Paginated<Space>> listFavorites({int page = 1}) async {
    requests.add(page);
    return switch (requests.length) {
      1 => result(1, 1, 'Favorito antigo'),
      2 => oldPage.future,
      3 => result(1, 2, 'Favorito atualizado'),
      _ => result(2, 3, 'Segunda página atualizada'),
    };
  }
}

void main() {
  for (final oldRequestFails in [false, true]) {
    testWidgets(
      'refresh ignores stale favorite pagination (error: $oldRequestFails)',
      (tester) async {
        final auth = _SignedInAuth();
        final spaces = _PagedSpaces(auth);
        addTearDown(auth.dispose);
        await tester.pumpWidget(
          AppScope(
            auth: auth,
            spaces: spaces,
            child: const MaterialApp(home: FavoritesScreen()),
          ),
        );
        await tester.pumpAndSettle();
        final list = find.byType(ListView);
        final controller = tester.widget<ListView>(list).controller!;
        controller.jumpTo(1);
        await tester.pump();
        expect(spaces.requests, [1, 2]);

        await tester
            .widget<RefreshIndicator>(find.byType(RefreshIndicator))
            .onRefresh();
        await tester.pumpAndSettle();
        expect(find.text('Favorito atualizado'), findsOneWidget);

        if (oldRequestFails) {
          spaces.oldPage.completeError(const ApiException('Resposta antiga'));
        } else {
          spaces.oldPage.complete(_PagedSpaces.result(2, 4, 'Resposta antiga'));
        }
        await tester.pumpAndSettle();
        expect(find.text('Resposta antiga'), findsNothing);

        controller.jumpTo(2);
        await tester.pumpAndSettle();
        expect(spaces.requests, [1, 2, 1, 2]);
      },
    );
  }

  testWidgets(
    'does not roll back a failed favorite removal on a closed screen',
    (tester) async {
      final auth = _SignedInAuth();
      final spaces = _Spaces(auth);
      addTearDown(auth.dispose);
      await tester.pumpWidget(
        AppScope(
          auth: auth,
          spaces: spaces,
          child: const MaterialApp(home: FavoritesScreen()),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byTooltip('Remover dos favoritos'));
      await tester.pumpAndSettle();
      expect(spaces.removedId, 1);
      expect(find.text('Você ainda não salvou nenhum local'), findsOneWidget);

      await tester.pumpWidget(const SizedBox.shrink());
      spaces.removal.completeError(const ApiException('Favorito indisponível'));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    },
  );
}
