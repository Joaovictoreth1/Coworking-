import 'dart:async';
import 'dart:io';

import 'package:coworking/app_scope.dart';
import 'package:coworking/screens/space_detail_screen.dart';
import 'package:coworking/services/api_client.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter/painting.dart' show debugNetworkImageHttpClientProvider;
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _ImageClient extends Fake implements HttpClient {
  final requests = <String>[];
  final pending = Completer<HttpClientRequest>();

  @override
  Future<HttpClientRequest> getUrl(Uri url) {
    requests.add(url.path);
    return pending.future;
  }
}

class _Api extends ApiClient {
  _Api() : super(tokenGetter: () => null);

  @override
  Future<Map<String, dynamic>> send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? query,
    bool auth = true,
  }) async {
    if (path != '/spaces/1') return {'data': []};
    return {
      'data': {
        'id': 1,
        'name': 'Auditório Centro',
        'photos': [
          {'id': 1, 'url': 'https://example.test/first.webp'},
          {'id': 2, 'url': 'https://example.test/second.webp'},
        ],
      },
    };
  }
}

void main() {
  testWidgets('gallery updates its count when a thumbnail is selected', (
    tester,
  ) async {
    final auth = AuthService();
    addTearDown(auth.dispose);
    final images = _ImageClient();
    debugNetworkImageHttpClientProvider = () => images;
    try {
      await tester.pumpWidget(
        AppScope(
          auth: auth,
          spaces: SpacesService(_Api()),
          child: const MaterialApp(home: SpaceDetailScreen(id: 1)),
        ),
      );
      await tester.pumpAndSettle();
      expect(images.requests, unorderedEquals(['/first.webp', '/second.webp']));
      images.pending.completeError(const HttpException('offline'));
      await tester.pumpAndSettle();

      expect(find.bySemanticsLabel('Foto 1 de 2'), findsOneWidget);
      expect(find.text('Imagem ilustrativa'), findsOneWidget);
      await tester.tap(find.bySemanticsLabel('Ver foto 2'));
      await tester.pumpAndSettle();
      expect(find.bySemanticsLabel('Foto 2 de 2'), findsOneWidget);
      expect(find.text('Imagem ilustrativa'), findsOneWidget);
      expect(tester.takeException(), isNull);
    } finally {
      debugNetworkImageHttpClientProvider = null;
    }
  });
}
