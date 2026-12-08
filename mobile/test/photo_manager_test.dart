import 'dart:typed_data';

import 'package:coworking/widgets/photo_manager.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

class _Picker extends ImagePicker {
  @override
  Future<List<XFile>> pickMultiImage({
    double? maxWidth,
    double? maxHeight,
    int? imageQuality,
    int? limit,
    bool requestFullMetadata = true,
  }) async => [
    XFile.fromData(
      Uint8List(0),
      path: 'grande.png',
      length: 5 * 1024 * 1024 + 1,
    ),
    XFile.fromData(Uint8List(0), path: 'valida.png', length: 5 * 1024 * 1024),
  ];
}

void main() {
  testWidgets('accepts only processed photos within the API size limit', (
    tester,
  ) async {
    List<PhotoItem>? selected;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: PhotoManager(
            photos: const [],
            onChange: (photos) => selected = photos,
            onRemove: (_) {},
            imagePicker: _Picker(),
          ),
        ),
      ),
    );

    await tester.tap(find.textContaining('Adicionar fotos'));
    await tester.pumpAndSettle();

    expect(selected?.map((photo) => photo.path), ['valida.png']);
    expect(
      find.text('"grande.png" é grande demais (máx. 5 MB).'),
      findsOneWidget,
    );
  });
}
