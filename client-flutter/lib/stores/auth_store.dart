import 'package:shared_preferences/shared_preferences.dart';

/// Luu phien dang nhap bang `shared_preferences` (AGENTS.md - App Client muc (1)).
///
/// Khong luu mat khau. Chi luu token + thong tin hien thi de mo lai app van biet
/// nguoi dung la ai truoc khi goi `GET /api/auth/toi`.
class AuthStore {
  AuthStore._(this._prefs);

  static const String _kToken = 'n36_token';
  static const String _kVaiTro = 'n36_vai_tro';
  static const String _kHoTen = 'n36_ho_ten';
  static const String _kSdt = 'n36_sdt';
  static const String _kChiNhanhId = 'n36_chi_nhanh_id';
  static const String _kMaClient = 'n36_ma_client';
  final SharedPreferences _prefs;

  /// Phai `await` truoc khi dung: SharedPreferences chi doc duoc bat dong bo.
  static Future<AuthStore> tao() async =>
      AuthStore._(await SharedPreferences.getInstance());

  String? get token => _prefs.getString(_kToken);
  String? get vaiTro => _prefs.getString(_kVaiTro);
  String? get hoTen => _prefs.getString(_kHoTen);
  String? get sdt => _prefs.getString(_kSdt);
  int? get chiNhanhId => _prefs.getInt(_kChiNhanhId);
  String? get maClient => _prefs.getString(_kMaClient);
  bool get daDangNhap => (token ?? '').isNotEmpty;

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
    await _prefs.setString(_kMaClient, maClient);
  }

  Future<void> xoaPhien() async {
    await _prefs.remove(_kToken);
    await _prefs.remove(_kVaiTro);
    await _prefs.remove(_kHoTen);
    await _prefs.remove(_kSdt);
    await _prefs.remove(_kChiNhanhId);
  }
}
