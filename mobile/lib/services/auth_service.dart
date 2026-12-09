import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api_client.dart';

export 'api_client.dart' show ApiException;

class AuthUser {
  final int id;
  final String name;
  final String email;
  final bool isAdmin;

  const AuthUser({
    required this.id,
    required this.name,
    required this.email,
    this.isAdmin = false,
  });

  factory AuthUser.fromJson(Map<String, dynamic> json) => AuthUser(
        id: json['id'] as int,
        name: json['name'] as String,
        email: json['email'] as String,
        isAdmin: json['is_admin'] == true || json['role'] == 'admin',
      );

  Map<String, dynamic> toJson() =>
      {'id': id, 'name': name, 'email': email, 'is_admin': isAdmin};
}

class AuthService extends ChangeNotifier {
  AuthService() {
    api = ApiClient(tokenGetter: () => _token, onUnauthorized: _handleUnauthorized);
  }

  /// Cliente HTTP compartilhado com os demais serviços (já envia o token).
  late final ApiClient api;

  static const _tokenKey = 'auth_token';
  static const _userKey = 'auth_user';

  SharedPreferences? _prefs;
  String? _token;
  AuthUser? _user;

  String? get token => _token;
  AuthUser? get user => _user;
  bool get isLoggedIn => _token != null && _user != null;

  /// Restaura a sessão salva no aparelho. Funciona offline: se não der para
  /// falar com o servidor, mantém o usuário local; só desloga se o servidor
  /// disser que o token é inválido (401).
  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
    final token = _prefs!.getString(_tokenKey);
    _token = token;

    final savedUser = _prefs!.getString(_userKey);
    if (token != null && savedUser != null) {
      _user = AuthUser.fromJson(jsonDecode(savedUser) as Map<String, dynamic>);
      notifyListeners();
      unawaited(_refreshUser(token));
    } else {
      await _clearLocal();
    }
  }

  Future<void> _refreshUser(String token) async {
    try {
      final data = await ApiClient(tokenGetter: () => token).send('GET', '/auth/me');
      if (_token != token) return;
      final user = data['user'];
      if (user is! Map<String, dynamic> ||
          user['id'] is! int || user['name'] is! String || user['email'] is! String) {
        return;
      }
      final refreshed = AuthUser.fromJson(user);
      _user = refreshed;
      await _prefs!.setString(_userKey, jsonEncode(refreshed.toJson()));
      if (_token == token) notifyListeners();
    } on ApiException catch (e) {
      if (e.status == 401 && _token == token) _handleUnauthorized();
      // Qualquer outro erro (sem internet, servidor fora): mantém a sessão local.
    }
  }

  Future<void> login(String email, String password) async {
    final data = await api.send('POST', '/auth/login', auth: false, body: {
      'email': email,
      'password': password,
      'device_name': 'mobile',
    });
    await _saveSession(data);
  }

  Future<void> register({
    required String name,
    required String email,
    required String password,
    required String passwordConfirmation,
  }) async {
    final data = await api.send('POST', '/auth/register', auth: false, body: {
      'name': name,
      'email': email,
      'password': password,
      'password_confirmation': passwordConfirmation,
      'device_name': 'mobile',
    });
    await _saveSession(data);
  }

  Future<void> logout() async {
    final revocation = _token == null ? null : _revokeToken();
    final clearing = _clearLocal();
    notifyListeners();
    await clearing;
    if (revocation != null) await revocation;
  }

  Future<void> _revokeToken() async {
    try {
      await api.send('POST', '/auth/logout');
    } on ApiException {
      // Sem internet ou token já inválido: encerra localmente do mesmo jeito.
    }
  }

  Future<void> _saveSession(Map<String, dynamic> data) async {
    _token = data['token'] as String;
    _user = AuthUser.fromJson(data['user'] as Map<String, dynamic>);
    await _prefs!.setString(_tokenKey, _token!);
    await _prefs!.setString(_userKey, jsonEncode(_user!.toJson()));
    notifyListeners();
  }

  /// Token recusado pelo servidor em qualquer tela: encerra a sessão local.
  void _handleUnauthorized() {
    if (_token == null) return;
    _token = null;
    _user = null;
    _prefs?.remove(_tokenKey);
    _prefs?.remove(_userKey);
    notifyListeners();
  }

  Future<void> _clearLocal() async {
    _token = null;
    _user = null;
    final prefs = _prefs;
    if (prefs != null) {
      await Future.wait([prefs.remove(_tokenKey), prefs.remove(_userKey)]);
    }
  }
}
