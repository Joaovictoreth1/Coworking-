import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../app_scope.dart';
import '../models/booking.dart';
import '../models/space.dart';
import '../services/auth_service.dart';
import '../widgets/common.dart';

class MyBookingsScreen extends StatefulWidget {
  const MyBookingsScreen({super.key});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> {
  final _searchController = TextEditingController();
  List<Booking> _items = [];
  PageMeta? _meta;
  String? _loadedFor;
  String? _error;
  String? _status;
  String _search = '';
  int _revision = 0;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _load();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _load({int page = 1, bool afterCancellation = false}) async {
    if (_busy && !afterCancellation) return;
    final scope = AppScope.of(context);
    final token = scope.auth.token;
    if (token == null) return;
    setState(() {
      _busy = true;
      if (token != _loadedFor) {
        _items = [];
        _meta = null;
        _status = null;
        _searchController.clear();
        _search = '';
        _revision++;
      }
      _loadedFor = token;
      _error = null;
    });
    try {
      final result = await scope.bookings.list(page: page, status: _status);
      if (!mounted || scope.auth.token != token) return;
      setState(() {
        _items = [...(page == 1 ? const <Booking>[] : _items), ...result.data];
        _meta = result.meta;
      });
    } on ApiException catch (error) {
      if (mounted && scope.auth.token == token) {
        setState(() => _error = error.message);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _cancel(Booking booking) async {
    final scope = AppScope.of(context);
    final token = scope.auth.token;
    if (_busy || token == null || token != _loadedFor) return;
    var reason = '';
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Cancelar esta reserva?'),
        content: TextField(
          decoration: const InputDecoration(labelText: 'Motivo (opcional)'),
          maxLength: 500,
          onChanged: (value) => reason = value,
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Voltar'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Confirmar cancelamento'),
          ),
        ],
      ),
    );
    if (!mounted || confirmed != true || scope.auth.token != token || _busy) {
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final updated = await scope.bookings.cancel(
        booking.id,
        reason: reason.trim(),
      );
      if (mounted && scope.auth.token == token) {
        setState(() {
          _items = [
            for (final item in _items)
              if (item.id != updated.id)
                item
              else if (_status == null || updated.status == _status)
                updated,
          ];
        });
        if (_status != null && updated.status != _status) {
          _meta = null;
          await _load(afterCancellation: true);
        }
      }
    } on ApiException catch (error) {
      if (mounted && scope.auth.token == token) {
        setState(
          () => _error = error.fieldErrors.values.firstOrNull ?? error.message,
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context).auth;
    return Scaffold(
      appBar: AppBar(title: const Text('Minhas reservas')),
      body: ListenableBuilder(
        listenable: auth,
        builder: (context, _) {
          if (!auth.isLoggedIn) {
            return const Center(
              child: Text('Entre na sua conta para ver as reservas.'),
            );
          }
          if (_loadedFor != auth.token && _loadedFor != null) {
            return Center(
              child: OutlinedButton(
                onPressed: _busy ? null : _load,
                child: const Text('Carregar reservas'),
              ),
            );
          }
          final matches = _items
              .where(
                (booking) =>
                    [booking.spaceName, booking.city, booking.voucherCode].any(
                      (value) =>
                          value?.toLowerCase().contains(_search) ?? false,
                    ),
              )
              .toList();
          return RefreshIndicator(
            onRefresh: _load,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(16),
              children: [
                TextField(
                  controller: _searchController,
                  decoration: const InputDecoration(
                    labelText: 'Buscar reservas carregadas',
                    hintText: 'Espaço, cidade ou voucher',
                    prefixIcon: Icon(Icons.search),
                  ),
                  onChanged: (value) =>
                      setState(() => _search = value.trim().toLowerCase()),
                ),
                DropdownButtonFormField<String>(
                  key: ValueKey('status-$_revision'),
                  initialValue: _status ?? '',
                  decoration: const InputDecoration(labelText: 'Status'),
                  onChanged: _busy
                      ? null
                      : (value) {
                          if ((value ?? '') == (_status ?? '')) return;
                          setState(() {
                            _status = value == '' ? null : value;
                            _items = [];
                            _meta = null;
                          });
                          _load();
                        },
                  items: [
                    const DropdownMenuItem(value: '', child: Text('Todas')),
                    for (final entry in Booking.statusLabels.entries)
                      DropdownMenuItem(
                        value: entry.key,
                        child: Text(entry.value),
                      ),
                  ],
                ),
                if (_busy) const LinearProgressIndicator(),
                if (_error case final error?) InfoBanner(error),
                if (!_busy && _error != null)
                  OutlinedButton(
                    onPressed: _load,
                    child: const Text('Atualizar reservas'),
                  ),
                if (!_busy &&
                    _error == null &&
                    _meta != null &&
                    matches.isEmpty)
                  Text(
                    _status == null && _search.isEmpty
                        ? 'Você ainda não tem reservas.'
                        : 'Nenhuma reserva encontrada.',
                  ),
                for (final booking in matches) _card(booking),
                if (_meta case final meta? when meta.hasMore)
                  OutlinedButton(
                    onPressed: _busy
                        ? null
                        : () => _load(page: meta.currentPage + 1),
                    child: const Text('Carregar mais'),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _card(Booking booking) {
    final period = booking.period;
    final startDate = bookingDate(period.start);
    final endDate = bookingDate(period.end);
    final endLabel = startDate == endDate
        ? bookingTime(period.end)
        : '$endDate ${bookingTime(period.end)}';
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              booking.spaceName,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            Text(booking.statusLabel),
            Text('$startDate · ${bookingTime(period.start)} – $endLabel'),
            Text(formatBRL(booking.total)),
            if (booking.voucherCode case final code?)
              TextButton.icon(
                onPressed: () async {
                  await Clipboard.setData(ClipboardData(text: code));
                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Voucher copiado.')),
                  );
                },
                icon: const Icon(Icons.copy),
                label: Text('Voucher: $code'),
              ),
            if (booking.canCancel)
              TextButton(
                onPressed: _busy ? null : () => _cancel(booking),
                child: const Text('Cancelar reserva'),
              ),
          ],
        ),
      ),
    );
  }
}
