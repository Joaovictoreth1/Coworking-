import 'package:material_ui/material_ui.dart';

import '../models/space.dart';

class SpaceCoverImage extends StatelessWidget {
  const SpaceCoverImage(
    this.space, {
    super.key,
    this.photoUrl,
    this.networkCacheWidth,
    this.gradient = false,
    this.showIllustrationLabel = true,
  });

  final Space space;
  final String? photoUrl;
  final int? networkCacheWidth;
  final bool gradient;
  final bool showIllustrationLabel;

  String get _illustration {
    if (RegExp(
      r'biblioteca|sala de (leitura|estudos)',
      caseSensitive: false,
    ).hasMatch(space.name)) {
      return 'reading-room';
    }
    if (RegExp(
      r'audit[oó]rio|eventos',
      caseSensitive: false,
    ).hasMatch(space.name)) {
      return 'auditorium';
    }
    if (RegExp(
      r'podcast|grava[cç][aã]o|[aá]udio',
      caseSensitive: false,
    ).hasMatch(space.name)) {
      return 'recording-studio';
    }
    final List<String> options;
    if (RegExp(
      r'privativ[oa]|private office',
      caseSensitive: false,
    ).hasMatch(space.name)) {
      options = const ['studio-desks', 'glass-office'];
    } else if (RegExp(
      r'hot desk|mesa compartilhada|esta[cç][aã]o de trabalho',
      caseSensitive: false,
    ).hasMatch(space.name)) {
      options = const ['studio-desks', 'shared-desks'];
    } else if (RegExp(
          r'reuni[aã]o|treinamento|workshop',
          caseSensitive: false,
        ).hasMatch(space.name) ||
        space.amenities.contains('meeting_rooms')) {
      options = const ['meeting-room', 'team-table'];
    } else {
      options = const [
        'studio-desks',
        'open-office',
        'shared-desks',
        'glass-office',
      ];
    }
    return options[space.id % options.length];
  }

  Widget _frame(
    BuildContext context,
    Widget image,
    int? frame,
    bool synchronous,
  ) {
    if (synchronous) return image;
    return ColoredBox(
      color: Theme.of(context).colorScheme.surfaceContainerHighest,
      child: AnimatedOpacity(
        opacity: frame == null ? 0 : 1,
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : const Duration(milliseconds: 220),
        child: image,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final coverUrl = space.coverUrl?.trim();
    final url =
        photoUrl?.trim() ??
        (coverUrl != null && coverUrl.isNotEmpty
            ? coverUrl
            : space.photos.firstOrNull?.url.trim());
    return LayoutBuilder(
      builder: (context, constraints) {
        final cacheWidth =
            constraints.hasBoundedWidth && constraints.maxWidth > 0
            ? (constraints.maxWidth * MediaQuery.devicePixelRatioOf(context))
                  .ceil()
                  .clamp(1, 1440)
            : null;
        if (url == null || url.isEmpty) return _fallback(cacheWidth);
        return Image.network(
          key: ValueKey(url),
          url,
          fit: BoxFit.cover,
          width: double.infinity,
          height: double.infinity,
          cacheWidth: networkCacheWidth ?? cacheWidth,
          frameBuilder: (context, image, frame, synchronous) =>
              _withOverlay(_frame(context, image, frame, synchronous)),
          errorBuilder: (_, _, _) => _fallback(cacheWidth),
        );
      },
    );
  }

  Widget _withOverlay(Widget image, {bool illustrative = false}) => Stack(
    fit: StackFit.expand,
    children: [
      image,
      if (gradient)
        const Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: 64,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.bottomCenter,
                  end: Alignment.topCenter,
                  colors: [Color(0x99000000), Colors.transparent],
                ),
              ),
            ),
          ),
        ),
      if (illustrative && showIllustrationLabel)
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
  );

  Widget _fallback(int? cacheWidth) => _withOverlay(
    Image.asset(
      'assets/workspaces/$_illustration.webp',
      key: ValueKey(_illustration),
      fit: BoxFit.cover,
      excludeFromSemantics: true,
      cacheWidth: cacheWidth,
      frameBuilder: _frame,
    ),
    illustrative: true,
  );
}
