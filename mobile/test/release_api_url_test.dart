import 'package:coworking/config.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'release accepts HTTPS and only the exact Android emulator HTTP host',
    () {
      for (final url in [
        'https://coworking.example/api',
        'http://10.0.2.2:8000/api',
      ]) {
        expect(isAllowedReleaseApiUrl(Uri.tryParse(url)), isTrue, reason: url);
      }
      for (final url in [
        'http://coworking.example/api',
        'http://10.0.2.2.example/api',
        'http://10.0.2.2@coworking.example/api',
        'https:///api',
        '//10.0.2.2/api',
        'ftp://10.0.2.2/api',
      ]) {
        expect(isAllowedReleaseApiUrl(Uri.tryParse(url)), isFalse, reason: url);
      }
    },
  );
}
