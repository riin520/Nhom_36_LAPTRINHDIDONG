import 'package:flutter/foundation.dart';

import '../models/lich_su_diem.dart';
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
    state._maClient = state.daDangNhap ? null : authStore.maClient;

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
  List<LichSuDiem> _lichSuDiem = [];
  int _soDonDangXuLy = 0;
  NguoiDung? _nguoiDung;
  String? _maClient;

  /// Man hinh chinh gan callback nay de hien SnackBar "Phien het han".
  VoidCallback? khiPhienHetHan;

  ApiService get api => _api;
  String? get hoTen => _hoTen;
  String? get vaiTro => _vaiTro;
  String? get sdt => _sdt;
  String? get maClient => _maClient;
  int? get chiNhanhId => _chiNhanhId;
  int get diemTichLuy => _diemTichLuy;
  int get soDonDangXuLy => _soDonDangXuLy;
  List<LichSuDiem> get lichSuDiem => List.unmodifiable(_lichSuDiem);
  NguoiDung? get nguoiDung => _nguoiDung;

  bool get daDangNhap => _api.daCoToken;
  bool get laKhach => _vaiTro == 'KHACH';

  /// Khoa dinh danh chu the tao don.
  /// Guest va moi tai khoan thanh vien co khoa rieng.
  Future<String> layChuTheDatDon() async {
    if (!daDangNhap) {
      return 'guest';
    }

    // Dam bao da co ID tai khoan tu GET /api/auth/toi.
    if (_nguoiDung == null) {
      await capNhatThongTin();
    }

    if (!daDangNhap) {
      throw StateError('Phiên đăng nhập đã thay đổi.');
    }

    final nguoiDung = _nguoiDung;

    if (nguoiDung == null || nguoiDung.id <= 0) {
      throw StateError('Không xác định được ID tài khoản.');
    }

    if (nguoiDung.vaiTro != 'KHACH') {
      throw StateError(
        'Tài khoản này không được đặt đơn bằng luồng khách hàng.',
      );
    }

    return 'member:${nguoiDung.id}';
  }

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
    _lichSuDiem = [];
    _nguoiDung = null;
    _maClient = null;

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

  Future<void> luuMaClient(String maClient) async {
    final maClientSach = maClient.trim();

    if (maClientSach.isEmpty) {
      throw ArgumentError('Mã theo dõi đơn hàng không hợp lệ.');
    }

    await _store.luuMaClient(maClientSach);
    _maClient = maClientSach;
    notifyListeners();
  }

  /// Luu yeu cau dat don truoc khi gui len backend.
  Future<void> luuYeuCauDonCho({
    required String chuTheKey,
    required Map<String, dynamic> duLieu,
  }) {
    return _store.luuYeuCauDonCho(chuTheKey: chuTheKey, duLieu: duLieu);
  }

  /// Doc yeu cau dat don dang cho cua chu the hien tai.
  Future<Map<String, dynamic>?> docYeuCauDonCho({required String chuTheKey}) {
    return _store.docYeuCauDonCho(chuTheKey: chuTheKey);
  }

  /// Xoa yeu cau dat don sau khi da xac nhan xu ly thanh cong.
  Future<void> xoaYeuCauDonCho({required String chuTheKey}) {
    return _store.xoaYeuCauDonCho(chuTheKey: chuTheKey);
  }

  Future<void> dangXuat() async {
    _api.datToken(null);
    await _store.xoaPhien();
    _xoaTrangThai();
    notifyListeners();
  }

  /// Lay lai thong tin moi nhat + diem tich luy.
  /// Loi mang thi giu du lieu cu.
  Future<void> capNhatThongTin({bool baoLoi = true}) async {
    if (!daDangNhap) return;

    // Ghi lai phien dang nhap tai thoi diem gui request.
    final phienBanLucGui = _api.phienBanToken;

    try {
      final body = await _api.get('/api/auth/toi');

      // Bo qua ket qua neu nguoi dung da doi phien.
      if (!daDangNhap || _api.phienBanToken != phienBanLucGui) {
        return;
      }

      if (body is Map<String, dynamic>) {
        final nguoiDung = NguoiDung.tuJson(body);

        _nguoiDung = nguoiDung;
        _hoTen = nguoiDung.hoTen;
        _sdt = nguoiDung.sdt;
        _vaiTro = nguoiDung.vaiTro;
        _chiNhanhId = nguoiDung.chiNhanhId;
        _diemTichLuy = nguoiDung.diemTichLuy;

        if (laKhach) {
          await _taiDiem(phienBanLucGui: phienBanLucGui);

          // Tai lich su don de cap nhat huy hieu.
          if (daDangNhap && _api.phienBanToken == phienBanLucGui) {
            try {
              await taiLichSuDon();
            } catch (_) {
              // Loi tai lich su khong lam that bai dang nhap.
            }
          }
        } else {
          _soDonDangXuLy = 0;
        }

        // Kiem tra lai sau khi tai diem.
        if (!daDangNhap || _api.phienBanToken != phienBanLucGui) {
          return;
        }

        notifyListeners();
      }
    } catch (loi) {
      if (baoLoi) rethrow;
    }
  }

  Future<void> _taiDiem({required int phienBanLucGui}) async {
    // Khong tai diem neu phien da thay doi.
    if (!daDangNhap || _api.phienBanToken != phienBanLucGui) {
      return;
    }

    try {
      final body = await _api.get('/api/khach/toi/diem');

      // Khong cho du lieu diem cua phien cu ghi de phien moi.
      if (!daDangNhap || _api.phienBanToken != phienBanLucGui) {
        return;
      }

      if (body is Map<String, dynamic>) {
        _diemTichLuy = int.tryParse('${body['diem_tich_luy']}') ?? _diemTichLuy;

        final lichSu = body['lich_su_diem'];
        if (lichSu is List) {
          _lichSuDiem = LichSuDiem.tuDanhSach(lichSu);
        }
      }
    } catch (_) {
      // Loi tai diem khong lam hong trang thai dang nhap.
      // Du lieu cu duoc giu lai neu API khong truy cap duoc.
    }
  }

  /// Lich su don cua khach dang dang nhap.
  Future<List<DonHangTomTat>> taiLichSuDon() async {
    // Chi tai lich su cho tai khoan khach dang dang nhap.
    if (!daDangNhap || !laKhach) {
      _soDonDangXuLy = 0;
      notifyListeners();
      return [];
    }

    // Ghi lai phien dang nhap luc gui request.
    final phienBanLucGui = _api.phienBanToken;

    final body = await _api.get('/api/khach/toi/lich-su-don');

    // Bo qua ket qua neu nguoi dung da dang xuat hoac doi tai khoan.
    if (!daDangNhap || !laKhach || _api.phienBanToken != phienBanLucGui) {
      return [];
    }

    final danhSach = DonHangTomTat.tuDanhSach(body);

    _soDonDangXuLy = danhSach
        .where(
          (don) => don.trangThai == 'CHO_PHA' || don.trangThai == 'DANG_PHA',
        )
        .length;

    notifyListeners();
    return danhSach;
  }

  /// Lay chi tiet mot don hang cua khach dang dang nhap.
  Future<DonHangTomTat> taiChiTietDon(int donHangId) async {
    if (donHangId <= 0) {
      throw ArgumentError.value(
        donHangId,
        'donHangId',
        'ID don hang khong hop le',
      );
    }

    final body = await _api.get('/api/don-hang/$donHangId');

    if (body is! Map<String, dynamic>) {
      throw const FormatException('Phan hoi chi tiet don hang khong hop le');
    }

    return DonHangTomTat.tuJson(body);
  }

  /// Gui danh gia mon an trong don hang da hoan tat.
  Future<void> guiDanhGia({
    required int donHangId,
    required int monId,
    required int soSao,
    String? nhanXet,
  }) async {
    if (donHangId <= 0 || monId <= 0) {
      throw ArgumentError('ID don hang hoac mon an khong hop le');
    }

    if (soSao < 1 || soSao > 5) {
      throw ArgumentError.value(soSao, 'soSao', 'So sao phai tu 1 den 5');
    }

    final duLieu = <String, dynamic>{
      'don_hang_id': donHangId,
      'mon_id': monId,
      'so_sao': soSao,
    };

    final nhanXetSach = nhanXet?.trim();
    if (nhanXetSach != null && nhanXetSach.isNotEmpty) {
      if (nhanXetSach.length > 500) {
        throw ArgumentError('Nhan xet khong duoc vuot qua 500 ky tu');
      }
      duLieu['nhan_xet'] = nhanXetSach;
    }

    await _api.post('/api/danh-gia', duLieu: duLieu);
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
    _soDonDangXuLy = 0;
    _nguoiDung = null;
    _maClient = _store.maClientGuest;
    _lichSuDiem = [];
  }
}
