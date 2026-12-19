import '../models/booking.dart';
import '../models/space.dart';
import 'api_client.dart';

class BookingsService {
  const BookingsService(this._api);

  final ApiClient _api;

  Future<BookingQuote> preview(int spaceId, BookingPeriod period) async =>
      BookingQuote.fromJson(
        await _api.send(
          'POST',
          '/spaces/$spaceId/bookings/preview',
          auth: false,
          body: period.toJson(),
        ),
      );

  Future<Booking> create(
    int spaceId,
    BookingPeriod period, {
    String? notes,
  }) async {
    final response = await _api.send(
      'POST',
      '/spaces/$spaceId/bookings',
      body: {
        ...period.toJson(),
        if (notes != null && notes.isNotEmpty) 'notes': notes,
      },
    );
    return Booking.fromJson(response['data'] as Map<String, dynamic>);
  }

  Future<Paginated<Booking>> list({int page = 1, String? status}) async {
    final response = await _api.send(
      'GET',
      '/bookings',
      query: {'page': '$page', 'status': ?status},
    );
    return Paginated(
      (response['data'] as List)
          .map((e) => Booking.fromJson(e as Map<String, dynamic>))
          .toList(),
      PageMeta.fromJson(response['meta'] as Map<String, dynamic>?),
    );
  }

  Future<Booking> cancel(int id, {String? reason}) async {
    final response = await _api.send(
      'POST',
      '/bookings/$id/cancel',
      body: {if (reason != null && reason.isNotEmpty) 'reason': reason},
    );
    return Booking.fromJson(response['booking'] as Map<String, dynamic>);
  }
}
