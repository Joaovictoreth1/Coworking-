import 'package:timezone/data/latest.dart' as tzdata;
import 'package:timezone/timezone.dart' as tz;

final _bookingLocations = _loadBookingLocations();

Map<String, tz.Location> _loadBookingLocations() {
  tzdata.initializeTimeZones();
  return tz.timeZoneDatabase.locations;
}

tz.TZDateTime inBookingTimezone(DateTime date, String timezone) =>
    tz.TZDateTime.from(date, _bookingLocations[timezone] ?? tz.UTC);

String _two(int value) => value.toString().padLeft(2, '0');

String bookingDate(DateTime date) =>
    '${_two(date.day)}/${_two(date.month)}/${date.year}';

String bookingTime(DateTime date) => '${_two(date.hour)}:${_two(date.minute)}';

String _wallTime(DateTime date) =>
    '${date.year}-${_two(date.month)}-${_two(date.day)}T${bookingTime(date)}:00';

class BookingPeriod {
  const BookingPeriod(this.start, this.end);

  final DateTime start;
  final DateTime end;

  Map<String, String> toJson() => {
    'start_time': _wallTime(start),
    'end_time': _wallTime(end),
  };
}

class BookingQuote {
  const BookingQuote({
    required this.available,
    required this.total,
    required this.message,
  });

  final bool available;
  final double total;
  final String message;

  factory BookingQuote.fromJson(Map<String, dynamic> json) => BookingQuote(
    available: json['available'] == true,
    total: (json['total_price'] as num).toDouble(),
    message: json['message'] as String,
  );
}

class Booking {
  const Booking({
    required this.id,
    required this.spaceName,
    required this.period,
    required this.total,
    required this.status,
    required this.canCancel,
    this.city,
    this.voucherCode,
  });

  final int id;
  final String spaceName;
  final BookingPeriod period;
  final double total;
  final String status;
  final bool canCancel;
  final String? city;
  final String? voucherCode;

  factory Booking.fromJson(Map<String, dynamic> json) {
    final timezone = (json['timezone'] as String?) ?? 'America/Sao_Paulo';
    DateTime parse(String key) =>
        inBookingTimezone(DateTime.parse(json[key] as String), timezone);
    return Booking(
      id: (json['id'] as num).toInt(),
      spaceName: (json['space_name'] as String?) ?? 'Espaço',
      period: BookingPeriod(parse('start_time'), parse('end_time')),
      total: (json['total_price'] as num).toDouble(),
      status: json['status'] as String,
      canCancel: json['can_cancel'] == true,
      city: (json['space'] as Map<String, dynamic>?)?['city'] as String?,
      voucherCode: json['voucher_code'] as String?,
    );
  }

  static const statusLabels = {
    'pending': 'Pendente',
    'confirmed': 'Confirmada',
    'cancelled': 'Cancelada',
    'completed': 'Concluída',
  };

  String get statusLabel => statusLabels[status] ?? status;
}
