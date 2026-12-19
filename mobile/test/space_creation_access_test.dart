import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/admin/spaces_list_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _SignedInAuth extends AuthService {
  _SignedInAuth(bool isAdmin)
    : user = AuthUser(
        id: 1,
        name: 'Responsável',
        email: 'owner@example.com',
        isAdmin: isAdmin,
      );

  @override
  final AuthUser user;

  @override
  bool get isLoggedIn => true;
}

class _EmptySpaces extends SpacesService {
  _EmptySpaces(AuthService auth) : super(auth.api);

  @override
  Future<Paginated<Space>> listAdmin({
    int page = 1,
    String q = '',
    String status = '',
  }) async =>
      const Paginated([], PageMeta(currentPage: 1, lastPage: 1, total: 0));
}

void main() {
  for (final isAdmin in [false, true]) {
    testWidgets('space creation is offered only to admins (admin: $isAdmin)', (
      tester,
    ) async {
      final auth = _SignedInAuth(isAdmin);
      addTearDown(auth.dispose);
      await tester.pumpWidget(
        AppScope(
          auth: auth,
          spaces: _EmptySpaces(auth),
          child: const MaterialApp(home: SpacesListScreen()),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Novo local'), isAdmin ? findsOneWidget : findsNothing);
      expect(
        find.text('Cadastre o primeiro espaço para começar.'),
        isAdmin ? findsOneWidget : findsNothing,
      );
      expect(
        find.text('Sua conta ainda não é responsável por nenhum espaço.'),
        isAdmin ? findsNothing : findsOneWidget,
      );
    });
  }
}
