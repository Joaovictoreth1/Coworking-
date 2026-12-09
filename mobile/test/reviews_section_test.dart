import 'dart:async';

import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:coworking/widgets/reviews_section.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _Auth extends AuthService {
  int userId = 1;

  @override
  AuthUser get user =>
      AuthUser(id: userId, name: 'Cliente $userId', email: 'user@example.com');

  void switchAccount() {
    userId = 2;
    notifyListeners();
  }
}

class _Spaces extends SpacesService {
  _Spaces(this.auth) : super(auth.api);

  final _Auth auth;
  final previous = Completer<ReviewsPage>();
  final requestedUsers = <int>[];
  int? savedRating;

  @override
  Future<ReviewsPage> listReviews(int spaceId, {int page = 1}) async {
    requestedUsers.add(auth.userId);
    if (auth.userId == 1) return previous.future;
    return const ReviewsPage(
      [],
      PageMeta(currentPage: 1, lastPage: 1, total: 0),
      ReviewSummary(count: 0, distribution: {}),
      null,
    );
  }

  @override
  Future<void> saveReview(
    int spaceId, {
    required int rating,
    String? comment,
  }) async {
    savedRating = rating;
  }
}

void main() {
  testWidgets(
    'a delayed review response cannot populate the next account form',
    (tester) async {
      final auth = _Auth();
      final spaces = _Spaces(auth);
      addTearDown(auth.dispose);
      await tester.pumpWidget(
        AppScope(
          auth: auth,
          spaces: spaces,
          child: const MaterialApp(
            home: Scaffold(
              body: SingleChildScrollView(
                child: ReviewsSection(spaceId: 5, ownerId: 9),
              ),
            ),
          ),
        ),
      );
      expect(spaces.requestedUsers, [1]);

      auth.switchAccount();
      await tester.pumpAndSettle();
      expect(spaces.requestedUsers, [1, 2]);
      expect(find.text('Publicar avaliação'), findsOneWidget);

      spaces.previous.complete(
        ReviewsPage(
          [],
          const PageMeta(currentPage: 1, lastPage: 1, total: 0),
          const ReviewSummary(count: 1, distribution: {5: 1}, average: 5),
          Review(
            id: 7,
            rating: 5,
            author: 'Cliente 1',
            isMine: true,
            updatedAt: DateTime(2025),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Publicar avaliação'), findsOneWidget);
      expect(find.text('Excluir minha avaliação'), findsNothing);

      await tester.tap(find.byTooltip('4 estrelas'));
      final publish = find.text('Publicar avaliação');
      await tester.ensureVisible(publish);
      await tester.tap(publish);
      await tester.pumpAndSettle();
      expect(spaces.savedRating, 4);
      expect(find.text('Avaliação salva. Obrigado!'), findsOneWidget);
    },
  );
}
