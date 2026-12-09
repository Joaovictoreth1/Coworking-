import 'dart:async';

import 'package:coworking/app_scope.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/admin/space_form_screen.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:coworking/widgets/photo_manager.dart';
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

class _SpacesWithPhotos extends _Spaces {
  _SpacesWithPhotos(super.auth);

  final upload = Completer<Space>();
  final reorderCalls = <List<int>>[];
  List<int> photoIds = [1, 2];
  bool uploadStarted = false;

  Space get current => Space.fromJson({
        'id': 42,
        'name': 'Local',
        'street': 'Av. Paulista',
        'city': 'São Paulo',
        'state': 'SP',
        'hourly_price': 20,
        'booking_enabled': true,
        'photos': [for (final id in photoIds) {'id': id, 'url': ''}],
      });

  @override
  Future<Space> getAdmin(int id) async => current;

  @override
  Future<Space> update(int id, Map<String, dynamic> payload) async => current;

  @override
  Future<Space> uploadPhotos(int id, List<String> filePaths) {
    uploadStarted = true;
    return upload.future;
  }

  @override
  Future<Space> reorderPhotos(int spaceId, List<int> ids) async {
    reorderCalls.add(ids);
    photoIds = ids;
    return current;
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

  testWidgets('a background upload preserves the cover saved from a reopened form', (tester) async {
    final auth = AuthService();
    addTearDown(auth.dispose);
    final spaces = _SpacesWithPhotos(auth);
    final navigator = GlobalKey<NavigatorState>();
    await tester.pumpWidget(AppScope(
      auth: auth,
      spaces: spaces,
      child: MaterialApp(navigatorKey: navigator, home: const Scaffold()),
    ));

    Future<PhotoManager> openPhotos() async {
      navigator.currentState!.push(
        MaterialPageRoute<void>(builder: (_) => const SpaceFormScreen(id: 42)),
      );
      await tester.pumpAndSettle();
      final photos = find.byType(PhotoManager);
      await tester.scrollUntilVisible(photos, 350, scrollable: find.byType(Scrollable).first);
      return tester.widget<PhotoManager>(photos);
    }

    final oldForm = await openPhotos();
    oldForm.onChange([
      ...oldForm.photos,
      const PhotoItem(
        key: 'new-photo',
        path: 'ios/Runner/Assets.xcassets/AppIcon.appiconset/Icon-App-29x29@1x.png',
      ),
    ]);
    await tester.pump();
    await tester.tap(find.text('Salvar alterações'));
    await tester.pump();
    expect(spaces.uploadStarted, isTrue);

    navigator.currentState!.pop();
    await tester.pumpAndSettle();
    expect(find.byType(SpaceFormScreen), findsNothing);

    final reopenedForm = await openPhotos();
    reopenedForm.onChange(reopenedForm.photos.reversed.toList());
    await tester.pump();
    await tester.tap(find.text('Salvar alterações'));
    await tester.pumpAndSettle();
    expect(spaces.reorderCalls, [[2, 1]]);

    spaces.photoIds = [...spaces.photoIds, 3];
    spaces.upload.complete(spaces.current);
    await tester.pumpAndSettle();
    expect(spaces.reorderCalls, [[2, 1]]);
    expect(spaces.photoIds, [2, 1, 3]);
  });
}
