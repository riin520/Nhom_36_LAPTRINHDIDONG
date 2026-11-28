import 'package:flutter/foundation.dart';

import '../api/api_service.dart';
import '../models/don_hang_tom_tat.dart';
import '../models/nguoi_dung.dart';
import '../stores/auth_store.dart';

/// Trang thai dang nhap toan app. Moi man hinh chi doc tu day, khong tu goi
/// `shared_preferences` va khong tu xu ly 401.
class AuthState extends ChangeNotifier {
  AuthState._(this._store, this._api);

  /// Goi mot lan trong `main()` truoc `runApp`.
  static Future<AuthState> khoiTao({ApiService? api, AuthStore? store}) async {
    final authStore = store ?? await AuthStore.tao();
    final apiService = api ?? ApiService();
    apiService.datToken(authStore.token);

    final state = AuthState._(authStore, apiService);
    state._hoTen = authStore.hoTen;
    state._vaiTro = authStore.vaiTro;
    state._sdt = authStore.sdt;
    state._chiNhanhId = authStore.chiNhanhId;

    // 401 o bat ky API nao -> xoa token, ve trang thai chua dang nhap.
    apiService.khiHetPhien = state._xuLyHetPhien;
    return state;
  }

  final AuthStore _store;
  final ApiService _api;

  String? _hoTen;
  String? _vaiTro;
  String? _sdt;
  int? _chiNhanhId;
  int _diemTichLuy = 0;
  NguoiDung? _nguoiDung;

  /// Man hinh chinh gan callback nay de hien SnackBar "Phien het han".
  VoidCallback? khiPhienHetHan;

  ApiService get api => _api;
  String? get hoTen => _hoTen;
  String? get vaiTro => _vaiTro;
  String? get sdt => _sdt;
  int? get chiNhanhId => _chiNhanhId;
  int get diemTichLuy => _diemTichLuy;
  NguoiDung? get nguoiDung => _nguoiDung;

  bool get daDangNhap => _api.daCoToken;
  bool get laKhach => _vaiTro == 'KHACH';

  Future<void> dangNhap(String sdt, String matKhau) async {
    final body = await _api.post(
      '/api/auth/dang-nhap',
      duLieu: {'sdt': sdt.trim(), 'mat_khau': matKhau},
      guiKemToken: false,
    );
    if (body is! Map<String, dynamic>) {
      throw const FormatException('Phan hoi dang nhap khong hop le');
    }

    final token = body['token'];
    if (token is! String || token.isEmpty) {
      throw const FormatException('Phan hoi dang nhap thieu token');
    }

    final vaiTro = (body['vai_tro'] as String?) ?? 'KHACH';
    final hoTen = (body['ho_ten'] as String?) ?? '';
    final chiNhanhId = body['chi_nhanh_id'] == null
        ? null
        : int.tryParse('${body['chi_nhanh_id']}');

    _api.datToken(token);
    _hoTen = hoTen;
    _vaiTro = vaiTro;
    _sdt = sdt.trim();
    _chiNhanhId = chiNhanhId;
    _diemTichLuy = 0;
    _nguoiDung = null;

    await _store.luuPhien(
      token: token,
      vaiTro: vaiTro,
      hoTen: hoTen,
      sdt: sdt.trim(),
      chiNhanhId: chiNhanhId,
    );
    notifyListeners();

    // Khong bat buoc thanh cong: dang nhap van hop le du mang yeu luc nay.
    await capNhatThongTin(baoLoi: false);
  }

  /// Dang ky tai khoan KHACH roi dang nhap luon de tra ve `true` cho man goi.
  Future<void> dangKy({
    required String hoTen,
    required String sdt,
    required String matKhau,
    String? email,
  }) async {
    final duLieu = <String, dynamic>{
      'ho_ten': hoTen.trim(),
      'sdt': sdt.trim(),
      'mat_khau': matKhau,
    };
    final emailSach = email?.trim();
    if (emailSach != null && emailSach.isNotEmpty) duLieu['email'] = emailSach;

    await _api.post('/api/auth/dang-ky', duLieu: duLieu, guiKemToken: false);
    await dangNhap(sdt, matKhau);
  }

  Future<void> dangXuat() async {
    _api.datToken(null);
    await _store.xoaPhien();
    _xoaTrangThai();
    notifyListeners();
  }

  /// Lay lai thong tin moi nhat + diem tich luy. Loi mang thi giu du lieu cu.
  Future<void> capNhatThongTin({bool baoLoi = true}) async {
    if (!daDangNhap) return;
    try {
      final body = await _api.get('/api/auth/toi');
      if (body is Map<String, dynamic>) {
        final nguoiDung = NguoiDung.tuJson(body);
        _nguoiDung = nguoiDung;
        _hoTen = nguoiDung.hoTen;
        _sdt = nguoiDung.sdt;
        _vaiTro = nguoiDung.vaiTro;
        _chiNhanhId = nguoiDung.chiNhanhId;
        _diemTichLuy = nguoiDung.diemTichLuy;
        if (laKhach) await _taiDiem();
        notifyListeners();
      }
    } catch (loi) {
      if (baoLoi) rethrow;
    }
  }

  Future<void> _taiDiem() async {
    try {
      final body = await _api.get('/api/khach/toi/diem');
      if (body is Map<String, dynamic>) {
        _diemTichLuy = int.tryParse('${body['diem_tich_luy']}') ?? _diemTichLuy;
      }
    } catch (_) {
      // Diem chi de hien thi, khong lam hong man hinh.
    }
  }

  /// Lich su don cua khach dang dang nhap.
  Future<List<DonHangTomTat>> taiLichSuDon() async {
    final body = await _api.get('/api/khach/toi/lich-su-don');
    return DonHangTomTat.tuDanhSach(body);
  }

  Future<void> _xuLyHetPhien() async {
    await _store.xoaPhien();
    _xoaTrangThai();
    notifyListeners();
    khiPhienHetHan?.call();
  }

  void _xoaTrangThai() {
    _hoTen = null;
    _vaiTro = null;
    _sdt = null;
    _chiNhanhId = null;
    _diemTichLuy = 0;
    _nguoiDung = null;
  }
}
