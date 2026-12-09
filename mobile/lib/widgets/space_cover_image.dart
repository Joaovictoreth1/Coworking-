import 'package:material_ui/material_ui.dart';

import '../models/space.dart';
import 'common.dart';

class SpaceCoverImage extends StatelessWidget {
  const SpaceCoverImage(this.space, {super.key, this.photoUrl});

  final Space space;
  final String? photoUrl;

  String get _illustration {
    if (RegExp(
      r'biblioteca|sala de (leitura|estudos)',
      caseSensitive: false,
    ).hasMatch(space.name)) {
      return 'reading-room';
    }
    if (space.amenities.contains('meeting_rooms')) return 'meeting-room';
    return space.id.isEven ? 'shared-desks' : 'open-office';
  }

  @override
  Widget build(BuildContext context) {
    final coverUrl = space.coverUrl?.trim();
    final url =
        photoUrl?.trim() ??
        (coverUrl != null && coverUrl.isNotEmpty
            ? coverUrl
            : space.photos.firstOrNull?.url.trim());
    return NetImage(
      url,
      fallback: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/workspaces/$_illustration.webp',
            fit: BoxFit.cover,
            excludeFromSemantics: true,
          ),
          const PositionedDirectional(
            end: 8,
            bottom: 8,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: Color(0xD9141828),
                borderRadius: BorderRadius.all(Radius.circular(4)),
              ),
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                child: Text(
                  'Imagem ilustrativa',
                  style: TextStyle(color: Colors.white, fontSize: 11),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
