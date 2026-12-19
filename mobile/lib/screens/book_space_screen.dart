import 'package:material_ui/material_ui.dart';

import '../app_scope.dart';
import '../models/booking.dart';
import '../models/space.dart';
import '../services/auth_service.dart';
import '../widgets/common.dart';
import 'login_screen.dart';
import 'my_bookings_screen.dart';

class BookSpaceScreen extends StatefulWidget {
  const BookSpaceScreen({super.key, required this.space});

  final Space space;

  @override
  State<BookSpaceScreen> createState() => _BookSpaceScreenState();
}

class _BookSpaceScreenState extends State<BookSpaceScreen> {
  final _notes = TextEditingController();
  late DateTime _date;
  TimeOfDay _start = const TimeOfDay(hour: 9, minute: 0);
  TimeOfDay _end = const TimeOfDay(hour: 10, minute: 0);
  BookingQuote? _quote;
  String? _error;
  bool _busy = false;

  DateTime get _now => inBookingTimezone(DateTime.now(), widget.space.timezone);

  @override
  void initState() {
    super.initState();
    final now = _now;
    for (var offset = 1; offset <= 7; offset++) {
      _date = DateTime.utc(now.year, now.month, now.day + offset);
      final days = widget.space.openingHours.where(
        (day) => day.day == _date.weekday % 7,
      );
      if (days.isEmpty) break;
      final day = days.first;
      final from = _minutes(day.from);
      final to = _minutes(day.to);
      if (day.enabled && from != null && to != null && to > from) {
        _start = TimeOfDay(hour: from ~/ 60, minute: from % 60);
        final end = from + 60 < to ? from + 60 : to;
        _end = TimeOfDay(hour: end ~/ 60, minute: end % 60);
        break;
      }
    }
  }

  int? _minutes(String text) {
    final clock = RegExp(r'^([01]\d|2[0-3]):([0-5]\d)$').firstMatch(text);
    return clock == null
        ? null
        : int.parse(clock[1]!) * 60 + int.parse(clock[2]!);
  }

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  DateTime _at(TimeOfDay time) =>
      DateTime.utc(_date.year, _date.month, _date.day, time.hour, time.minute);

  BookingPeriod get _period => BookingPeriod(_at(_start), _at(_end));

  void _change(VoidCallback update) {
    setState(() {
      update();
      _quote = null;
      _error = null;
    });
  }

  Future<void> _chooseDate() async {
    final now = _now;
    final today = DateTime(now.year, now.month, now.day);
    final date = await showDatePicker(
      context: context,
      initialDate: _date.isBefore(today) ? today : _date,
      firstDate: today,
      lastDate: DateTime(today.year + 1, today.month, today.day),
    );
    if (mounted && date != null) _change(() => _date = date);
  }

  Future<void> _chooseTime(bool start) async {
    final time = await showTimePicker(
      context: context,
      initialTime: start ? _start : _end,
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(alwaysUse24HourFormat: true),
        child: child!,
      ),
    );
    if (!mounted || time == null) return;
    _change(() {
      if (start) {
        _start = time;
      } else {
        _end = time;
      }
    });
  }

  Future<void> _preview() async {
    if (_busy) return;
    final period = _period;
    final now = _now;
    final wallNow = DateTime.utc(
      now.year,
      now.month,
      now.day,
      now.hour,
      now.minute,
      now.second,
    );
    if (!period.end.isAfter(period.start) || period.start.isBefore(wallNow)) {
      setState(() {
        _quote = null;
        _error = !period.end.isAfter(period.start)
            ? 'O horário de saída deve ser posterior ao horário de entrada.'
            : 'O horário de início não pode ser no passado.';
      });
      return;
    }

    final bookings = AppScope.of(context).bookings;
    setState(() {
      _busy = true;
      _error = null;
      _quote = null;
    });
    try {
      final quote = await bookings.preview(widget.space.id, period);
      if (mounted) setState(() => _quote = quote);
    } on ApiException catch (error) {
      if (mounted) {
        setState(
          () => _error = error.fieldErrors.values.firstOrNull ?? error.message,
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _book() async {
    if (_busy || _quote?.available != true) return;
    final scope = AppScope.of(context);
    final token = scope.auth.token;
    if (token == null) {
      await Navigator.of(context).push(
        MaterialPageRoute<void>(builder: (_) => LoginScreen(auth: scope.auth)),
      );
      return;
    }

    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await scope.bookings.create(
        widget.space.id,
        _period,
        notes: _notes.text.trim(),
      );
      if (!mounted || scope.auth.token != token) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Reserva criada.')));
      Navigator.of(context).pushReplacement(
        MaterialPageRoute<void>(builder: (_) => const MyBookingsScreen()),
      );
    } on ApiException catch (error) {
      if (mounted) {
        setState(() {
          _quote = null;
          _error = error.fieldErrors.values.firstOrNull ?? error.message;
        });
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context).auth;
    return Scaffold(
      appBar: AppBar(title: const Text('Reservar espaço')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            widget.space.name,
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          Text('Horários no fuso ${widget.space.timezone}'),
          const SizedBox(height: 16),
          OutlinedButton(
            onPressed: _busy ? null : _chooseDate,
            child: Text('Data: ${bookingDate(_date)}'),
          ),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _busy ? null : () => _chooseTime(true),
                  child: Text('Entrada: ${bookingTime(_at(_start))}'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(
                  onPressed: _busy ? null : () => _chooseTime(false),
                  child: Text('Saída: ${bookingTime(_at(_end))}'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _notes,
            enabled: !_busy,
            maxLength: 1000,
            maxLines: 2,
            decoration: const InputDecoration(
              labelText: 'Observações (opcional)',
              border: OutlineInputBorder(),
            ),
          ),
          if (_error case final error?) InfoBanner(error),
          if (_quote case final quote?) ...[
            Text(quote.message),
            if (quote.available)
              Text('Total estimado: ${formatBRL(quote.total)}'),
          ],
          const SizedBox(height: 8),
          if (_busy) const LinearProgressIndicator(),
          OutlinedButton(
            onPressed: _busy ? null : _preview,
            child: const Text('Verificar disponibilidade e preço'),
          ),
          ListenableBuilder(
            listenable: auth,
            builder: (context, _) => FilledButton(
              onPressed: _busy || _quote?.available != true ? null : _book,
              child: Text(
                auth.isLoggedIn ? 'Confirmar reserva' : 'Entrar para reservar',
              ),
            ),
          ),
        ],
      ),
    );
  }
}
