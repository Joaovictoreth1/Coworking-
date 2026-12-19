import 'package:coworking/widgets/photo_manager.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

class _FailingPicker extends ImagePicker {
  @override
  Future<List<XFile>> pickMultiImage({
    double? maxWidth,
    double? maxHeight,
    int? imageQuality,
    int? limit,
    bool requestFullMetadata = true,
  }) async => throw PlatformException(code: 'already_active');
}

void main() {
  testWidgets('explains a gallery access failure without replacing photos', (tester) async {
    var changed = false;
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(
        body: PhotoManager(
          photos: const [],
          onChange: (_) => changed = true,
          onRemove: (_) {},
          imagePicker: _FailingPicker(),
        ),
      ),
    ));

    await tester.tap(find.textContaining('Adicionar fotos'));
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(find.text('Não foi possível selecionar fotos na galeria. Tente novamente.'), findsOneWidget);
    expect(changed, isFalse);
  });
}
