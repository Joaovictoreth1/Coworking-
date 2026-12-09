import 'package:coworking/app_scope.dart';
import 'package:coworking/models/booking.dart';
import 'package:coworking/models/space.dart';
import 'package:coworking/screens/book_space_screen.dart';
import 'package:coworking/services/api_client.dart';
import 'package:coworking/services/auth_service.dart';
import 'package:coworking/services/spaces_service.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const _response = {
  'id': 2,
  'space_name': 'Sala Paulista',
  'start_time': '2027-01-06T00:00:00+00:00',
  'end_time': '2027-01-06T01:00:00+00:00',
  'timezone': 'America/Sao_Paulo',
  'total_price': 35.5,
  'status': 'confirmed',
  'can_cancel': true,
  'voucher_code': 'CWK-000002',
};

class _BookingApi extends ApiClient {
  _BookingApi() : super(tokenGetter: () => 'session');

  bool available = false;
  final calls = <String>[];
  Map<String, dynamic>? previewBody;

  @override
  Future<Map<String, dynamic>> send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? query,
    bool auth = true,
  }) async {
    calls.add('$method $path');
    switch (path) {
      case '/spaces/1/bookings/preview':
        expect(auth, isFalse);
        expect(body!['start_time'], matches(r'^\d{4}-\d\d-\d\dT09:00:00$'));
        previewBody = body;
        return {
          'available': available,
          'total_price': 35.5,
          'message': available ? 'Disponível' : 'Ocupado',
        };
      case '/spaces/1/bookings':
        expect(auth, isTrue);
        expect(body, {...previewBody!, 'notes': 'Projetor'});
        return {'data': _response};
      case '/bookings':
        expect(query, {'page': '1'});
        return {
          'data': [_response],
          'meta': {'total': 1, 'last_page': 1, 'current_page': 1},
        };
      case '/bookings/2/cancel':
        expect(body, {'reason': 'Mudança de planos'});
        return {
          'booking': {
            ..._response,
            'status': 'cancelled',
            'can_cancel': false,
            'voucher_code': null,
          },
        };
      default:
        throw StateError('Unexpected request: $method $path');
    }
  }
}

class _Auth extends AuthService {
  _Auth(this._api);

  final ApiClient _api;

  @override
  ApiClient get api => _api;

  @override
  String get token => 'session';

  @override
  bool get isLoggedIn => true;
}

void main() {
  test(
    'booking detail uses the coworking timezone instead of the device timezone',
    () {
      final booking = Booking.fromJson(_response);
      expect(bookingDate(booking.period.start), '05/01/2027');
      expect(bookingTime(booking.period.start), '21:00');
      expect(bookingTime(booking.period.end), '22:00');
    },
  );

  test(
    'booking action excludes catalog-only, inactive and monthly-only spaces',
    () {
      const fields = {'id': 1, 'name': 'Sala', 'booking_enabled': true};
      expect(
        Space.fromJson({...fields, 'hourly_price': 25}).supportsBooking,
        isTrue,
      );
      expect(
        Space.fromJson({...fields, 'is_free': true}).supportsBooking,
        isTrue,
      );
      expect(
        Space.fromJson({...fields, 'monthly_price': 25}).supportsBooking,
        isFalse,
      );
      expect(
        Space.fromJson({
          ...fields,
          'hourly_price': 25,
          'booking_enabled': false,
        }).supportsBooking,
        isFalse,
      );
      expect(
        Space.fromJson({...fields, 'hourly_price': 25, 'is_active': false})
            .supportsBooking,
        isFalse,
      );
    },
  );

  testWidgets('previews, creates, copies the voucher and cancels a booking', (
    tester,
  ) async {
    final api = _BookingApi();
    final auth = _Auth(api);
    addTearDown(auth.dispose);
    final clipboard = <String>[];
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'Clipboard.setData') {
          clipboard.add((call.arguments as Map)['text'] as String);
        }
        return null;
      },
    );
    addTearDown(
      () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        null,
      ),
    );
    await tester.pumpWidget(
      AppScope(
        auth: auth,
        spaces: SpacesService(api),
        child: MaterialApp(
          home: BookSpaceScreen(
            space: Space.fromJson({'id': 1, 'name': 'Sala Paulista'}),
          ),
        ),
      ),
    );

    final verify = find.text('Verificar disponibilidade e preço');
    final confirm = find.widgetWithText(FilledButton, 'Confirmar reserva');
    expect(tester.widget<FilledButton>(confirm).onPressed, isNull);
    await tester.tap(verify);
    await tester.pumpAndSettle();
    expect(find.text('Ocupado'), findsOneWidget);
    expect(tester.widget<FilledButton>(confirm).onPressed, isNull);

    api.available = true;
    await tester.enterText(find.byType(TextField), 'Projetor');
    await tester.tap(verify);
    await tester.pumpAndSettle();
    expect(find.text('Total estimado: R\$ 35,50'), findsOneWidget);
    await tester.tap(confirm);
    await tester.pumpAndSettle();
    expect(find.text('Minhas reservas'), findsOneWidget);
    expect(find.text('05/01/2027 · 21:00 – 22:00'), findsOneWidget);

    await tester.tap(find.text('Voucher: CWK-000002'));
    await tester.pumpAndSettle();
    expect(clipboard, ['CWK-000002']);
    await tester.tap(find.text('Cancelar reserva'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextField, 'Motivo (opcional)'),
      'Mudança de planos',
    );
    await tester.tap(find.text('Confirmar cancelamento'));
    await tester.pumpAndSettle();
    expect(find.text('Cancelada'), findsOneWidget);
    expect(find.text('Cancelar reserva'), findsNothing);
    expect(api.calls, [
      'POST /spaces/1/bookings/preview',
      'POST /spaces/1/bookings/preview',
      'POST /spaces/1/bookings',
      'GET /bookings',
      'POST /bookings/2/cancel',
    ]);
  });
}
