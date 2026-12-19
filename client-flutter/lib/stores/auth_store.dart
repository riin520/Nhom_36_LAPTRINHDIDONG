import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Luu phien dang nhap va yeu cau dat don dang cho.
class AuthStore {
  AuthStore._(this._prefs);

  static const String _kToken = 'n36_token';
  static const String _kVaiTro = 'n36_vai_tro';
  static const String _kHoTen = 'n36_ho_ten';
  static const String _kSdt = 'n36_sdt';
  static const String _kChiNhanhId = 'n36_chi_nhanh_id';

  // UUID theo doi chi danh cho guest.
  static const String _kMaClientGuest = 'n36_ma_client_guest';

  // Khoa cu, chi dung de chuyen du lieu sang khoa guest.
  static const String _kMaClientCu = 'n36_ma_client';

  static const String _kPendingOrderPrefix = 'n36_pending_order_';

  final SharedPreferences _prefs;

  static Future<AuthStore> tao() async {
    final store = AuthStore._(await SharedPreferences.getInstance());
    await store._chuyenMaClientCu();
    return store;
  }

  String? get token => _prefs.getString(_kToken);
  String? get vaiTro => _prefs.getString(_kVaiTro);
  String? get hoTen => _prefs.getString(_kHoTen);
  String? get sdt => _prefs.getString(_kSdt);
  int? get chiNhanhId => _prefs.getInt(_kChiNhanhId);

  /// UUID cua guest, khong phai UUID cua tai khoan thanh vien.
  String? get maClientGuest => _prefs.getString(_kMaClientGuest);

  /// Tuong thich voi AuthState hien tai trong luc chuyen doi.
  String? get maClient => maClientGuest;

  bool get daDangNhap => (token ?? '').isNotEmpty;

  /// Chuyen UUID tu khoa cu sang khoa guest, khong gan cho member.
  Future<void> _chuyenMaClientCu() async {
    final maClientCu = _prefs.getString(_kMaClientCu);
    final maClientGuest = _prefs.getString(_kMaClientGuest);

    if ((maClientGuest == null || maClientGuest.isEmpty) &&
        maClientCu != null &&
        maClientCu.isNotEmpty) {
      await _prefs.setString(_kMaClientGuest, maClientCu);
    }

    await _prefs.remove(_kMaClientCu);
  }

  Future<void> luuPhien({
    required String token,
    required String vaiTro,
    required String hoTen,
    required String sdt,
    int? chiNhanhId,
  }) async {
    await _prefs.setString(_kToken, token);
    await _prefs.setString(_kVaiTro, vaiTro);
    await _prefs.setString(_kHoTen, hoTen);
    await _prefs.setString(_kSdt, sdt);

    if (chiNhanhId == null) {
      await _prefs.remove(_kChiNhanhId);
    } else {
      await _prefs.setInt(_kChiNhanhId, chiNhanhId);
    }
  }

  Future<void> luuMaClient(String maClient) async {
    final maClientSach = maClient.trim();

    if (maClientSach.isEmpty) {
      throw ArgumentError('Mã theo dõi đơn hàng không hợp lệ.');
    }

    await _prefs.setString(_kMaClientGuest, maClientSach);
  }

  String _khoaYeuCauDon(String chuTheKey) {
    final khoa = chuTheKey.trim();

    if (khoa.isEmpty) {
      throw ArgumentError('Chủ thể đặt đơn không hợp lệ.');
    }

    return '$_kPendingOrderPrefix$khoa';
  }

  /// Luu UUID, payload va thong tin chu the truoc khi gui POST.
  Future<void> luuYeuCauDonCho({
    required String chuTheKey,
    required Map<String, dynamic> duLieu,
  }) async {
    await _prefs.setString(_khoaYeuCauDon(chuTheKey), jsonEncode(duLieu));
  }

  Future<Map<String, dynamic>?> docYeuCauDonCho({
    required String chuTheKey,
  }) async {
    final khoa = _khoaYeuCauDon(chuTheKey);
    final json = _prefs.getString(khoa);

    if (json == null || json.isEmpty) return null;

    try {
      final decoded = jsonDecode(json);

      if (decoded is Map<String, dynamic>) {
        return Map<String, dynamic>.from(decoded);
      }

      await _prefs.remove(khoa);
      return null;
    } on FormatException {
      await _prefs.remove(khoa);
      return null;
    }
  }

  Future<void> xoaYeuCauDonCho({required String chuTheKey}) async {
    await _prefs.remove(_khoaYeuCauDon(chuTheKey));
  }

  Future<void> xoaPhien() async {
    await _prefs.remove(_kToken);
    await _prefs.remove(_kVaiTro);
    await _prefs.remove(_kHoTen);
    await _prefs.remove(_kSdt);
    await _prefs.remove(_kChiNhanhId);

    // Khong xoa UUID guest va cac yeu cau dang cho.
  }
}
