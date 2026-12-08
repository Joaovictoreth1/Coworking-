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

void main() {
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
