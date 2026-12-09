import 'package:coworking/models/space.dart';
import 'package:coworking/widgets/space_cover_image.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

Space _space({
  int id = 2,
  String name = 'Coworking Centro',
  List<String> amenities = const [],
  List<Map<String, dynamic>> photos = const [],
}) => Space.fromJson({
  'id': id,
  'name': name,
  'amenities': amenities,
  'photos': photos,
});

Future<void> _show(WidgetTester tester, Space space) async {
  await tester.pumpWidget(
    MaterialApp(
      home: Center(
        child: SizedBox(width: 320, height: 240, child: SpaceCoverImage(space)),
      ),
    ),
  );
}

Finder _asset(String file) => find.byWidgetPredicate(
  (widget) =>
      widget is Image &&
      widget.image is AssetImage &&
      (widget.image as AssetImage).assetName == 'assets/workspaces/$file.webp',
);

void main() {
  testWidgets('varies bundled coworking covers by space', (tester) async {
    await _show(tester, _space(id: 4));
    await tester.pumpAndSettle();
    expect(_asset('studio-desks'), findsOneWidget);

    await _show(tester, _space(id: 7));
    await tester.pumpAndSettle();
    expect(_asset('glass-office'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('uses a labeled, bundled cover for a library without photos', (
    tester,
  ) async {
    await _show(tester, _space(name: 'Biblioteca Municipal'));
    await tester.pumpAndSettle();

    expect(_asset('reading-room'), findsOneWidget);
    expect(find.text('Imagem ilustrativa'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'tries the first real photo before showing the illustration on failure',
    (tester) async {
      const url = 'https://example.test/photo.webp';
      await _show(
        tester,
        _space(
          amenities: ['meeting_rooms'],
          photos: [
            {'id': 1, 'url': url},
          ],
        ),
      );
      expect(
        find.byWidgetPredicate(
          (widget) =>
              widget is Image && widget.image == const NetworkImage(url),
        ),
        findsOneWidget,
      );
      expect(find.text('Imagem ilustrativa'), findsNothing);

      await tester.pumpAndSettle();

      expect(_asset('meeting-room'), findsOneWidget);
      expect(find.text('Imagem ilustrativa'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
}
