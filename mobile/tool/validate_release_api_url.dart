import 'dart:io';

import 'package:coworking/config.dart';

void main() {
  final url = Platform.environment['API_URL'];
  if (url != null && isAllowedReleaseApiUrl(Uri.tryParse(url))) return;
  stderr.writeln(
    'MOBILE_API_URL must use HTTPS or http://10.0.2.2 for the emulator.',
  );
  exitCode = 1;
}
