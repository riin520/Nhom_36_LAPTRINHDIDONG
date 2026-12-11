import 'package:uuid/uuid.dart';
import 'package:flutter/material.dart';

import '../api/api_service.dart';
import '../models/cart_item.dart';
import '../models/mon_model.dart';
import '../models/nhom_tuy_chon_model.dart';
import '../models/topping_model.dart';

/// Quản lý giỏ hàng dùng chung trong ứng dụng.
class CartModel extends ChangeNotifier {
  final List<CartItem> _danhSach = [];

  String? _maClient;

  int _tongTienHang = 0;
  int _tienGiam = 0;
  int _thanhToan = 0;
  String? _maGiamGia;
  bool _dangTaiBaoGia = false;
  bool _baoGiaHopLe = false;
  int? _banIdBaoGia;
  int _phienBanGio = 0;
  String _phuongThucThanhToan = 'TIEN_MAT';
  bool _dangDatDon = false;

  CartModel() {
    _maClient = _sinhMaClient();
  }

  String _sinhMaClient() {
    return const Uuid().v4();
  }

  String? get maClient => _maClient;

  List<CartItem> get danhSach => List.unmodifiable(_danhSach);

  int get tongTienHang => _tongTienHang;

  int get tienGiam => _tienGiam;

  int get thanhToan => _thanhToan;

  String get phuongThucThanhToan => _phuongThucThanhToan;

  bool get dangDatDon => _dangDatDon;

  String? get maGiamGia => _maGiamGia;

  bool get dangTaiBaoGia => _dangTaiBaoGia;

  bool get baoGiaHopLe => _baoGiaHopLe;

  int? get banIdBaoGia => _banIdBaoGia;

  int get phienBanGio => _phienBanGio;

  /// Chuyển danh sách món thành dữ liệu gửi cho backend.
  /// Không gửi giá vì backend tự xác định giá chính thức.
  List<Map<String, dynamic>> _taoDuLieuMon() {
    return _danhSach.map((item) {
      return {
        'mon_id': item.mon_id,
        'so_luong': item.so_luong,
        'tuy_chon_id': item.tuy_chon_id,
        'topping_id': item.topping_id,
        'ghi_chu': item.ghi_chu,
      };
    }).toList();
  }

  int _docSo(dynamic value) {
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }

  /// Yêu cầu backend tính lại giá chính thức cho giỏ hàng.
  Future<String?> taiBaoGia({
    required ApiService api,
    required int banId,
  }) async {
    if (_danhSach.isEmpty) {
      return 'Giỏ hàng đang trống.';
    }

    if (_dangTaiBaoGia) {
      return 'Đang cập nhật báo giá, vui lòng chờ.';
    }

    final phienBan = _phienBanGio;
    final duLieuMon = _taoDuLieuMon();

    _dangTaiBaoGia = true;
    notifyListeners();

    try {
      final duLieu = <String, dynamic>{'ban_id': banId, 'mon': duLieuMon};

      if (_maGiamGia != null) {
        duLieu['ma_giam_gia'] = _maGiamGia;
      }

      final response = await api.post('/api/don-hang/tam-tinh', duLieu: duLieu);

      if (response is! Map) {
        throw const FormatException('Phản hồi báo giá không hợp lệ.');
      }

      // Giỏ hàng đã thay đổi trong lúc chờ API.
      if (phienBan != _phienBanGio) {
        return 'Giỏ hàng đã thay đổi. Vui lòng cập nhật báo giá lại.';
      }

      final tongTienHang = _docSo(response['tong_tien_hang']);
      final tienGiam = _docSo(response['tien_giam']);
      final thanhToan = _docSo(response['thanh_tien']);

      if (tongTienHang < 0 ||
          tienGiam < 0 ||
          thanhToan < 0 ||
          thanhToan != tongTienHang - tienGiam) {
        throw const FormatException('Dữ liệu báo giá từ máy chủ không hợp lệ.');
      }

      _tongTienHang = tongTienHang;
      _tienGiam = tienGiam;
      _thanhToan = thanhToan;
      _baoGiaHopLe = true;
      _banIdBaoGia = banId;

      return null;
    } finally {
      _dangTaiBaoGia = false;
      notifyListeners();
    }
  }

  /// Kiểm tra và áp dụng mã giảm giá từ backend.
  /// Trả về null nếu hợp lệ, hoặc thông báo nếu mã không hợp lệ.

  Future<String?> apDungMaGiamGia({
    required ApiService api,
    required int banId,
    required String ma,
  }) async {
    if (_danhSach.isEmpty) {
      return 'Giỏ hàng đang trống.';
    }

    if (_dangTaiBaoGia) {
      return 'Đang cập nhật báo giá, vui lòng chờ.';
    }

    final maNhap = ma.trim().toUpperCase();

    if (maNhap.isEmpty) {
      return 'Vui lòng nhập mã giảm giá.';
    }

    // Lưu phiên bản và dữ liệu giỏ hàng tại thời điểm gửi yêu cầu.
    final phienBan = _phienBanGio;
    final duLieuMon = _taoDuLieuMon();

    _dangTaiBaoGia = true;
    notifyListeners();

    try {
      final response = await api.post(
        '/api/ma-giam-gia/kiem-tra',
        duLieu: {'ma': maNhap, 'ban_id': banId, 'mon': duLieuMon},
      );

      if (phienBan != _phienBanGio) {
        return 'Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại mã giảm giá.';
      }

      if (response is! Map) {
        throw const FormatException('Phản hồi kiểm tra mã không hợp lệ.');
      }

      if (response['hop_le'] != true) {
        final loi = response['loi'];

        if (loi is Map && loi['message'] is String) {
          return loi['message'] as String;
        }

        return 'Mã giảm giá không hợp lệ.';
      }

      final tienGiam = _docSo(response['so_tien_giam']);
      final thanhToan = _docSo(response['thanh_tien']);

      if (tienGiam < 0 || thanhToan < 0) {
        throw const FormatException(
          'Dữ liệu giảm giá từ máy chủ không hợp lệ.',
        );
      }

      _maGiamGia = maNhap;
      _tienGiam = tienGiam;
      _thanhToan = thanhToan;
      _tongTienHang = thanhToan + tienGiam;
      _baoGiaHopLe = true;
      _banIdBaoGia = banId;

      return null;
    } finally {
      _dangTaiBaoGia = false;
      notifyListeners();
    }
  }

  /// Cập nhật phương thức thanh toán.
  void capNhatPhuongThucThanhToan(String value) {
    if (value != 'TIEN_MAT' && value != 'CHUYEN_KHOAN') {
      return;
    }

    if (_phuongThucThanhToan == value) return;

    _phuongThucThanhToan = value;
    notifyListeners();
  }

  /// Thêm món cơ bản vào giỏ.
  /// Giữ lại để tương thích với code hiện tại.
  void themMonVaoGio(Mon mon, int soLuong) {
    themMonTuyChinhVaoGio(
      mon: mon,
      tuyChon: const [],
      topping: const [],
      soLuong: soLuong,
      ghiChu: '',
    );
  }

  /// Thêm món đã chọn tùy chọn và topping vào giỏ.
  void themMonTuyChinhVaoGio({
    required Mon mon,
    required List<TuyChon> tuyChon,
    required List<Topping> topping,
    required int soLuong,
    required String ghiChu,
  }) {
    if (mon.hetHang || soLuong <= 0) return;

    final soLuongThem = soLuong.clamp(1, 99).toInt();

    final tuyChonIds = tuyChon.map((item) => item.id).toList();
    final toppingIds = topping.map((item) => item.id).toList();

    final tuyChonTen = tuyChon.map((item) => item.ten).toList();
    final toppingTen = topping.map((item) => item.ten).toList();

    final phuThuTuyChon = tuyChon.fold<int>(
      0,
      (tong, item) => tong + item.phuThu,
    );

    final phuThuTopping = topping.fold<int>(0, (tong, item) => tong + item.gia);

    final phuThu = phuThuTuyChon + phuThuTopping;

    final donGia = mon.gia + phuThu;
    final thanhTien = donGia * soLuongThem;

    // Tìm món có cùng cấu hình và ghi chú.
    final viTri = _danhSach.indexWhere(
      (item) => _cungCauHinh(item, mon.id, tuyChonIds, toppingIds, ghiChu),
    );

    if (viTri >= 0) {
      final itemCu = _danhSach[viTri];

      final soLuongMoi = (itemCu.so_luong + soLuongThem).clamp(1, 99).toInt();

      _danhSach[viTri] = itemCu.copyWith(
        so_luong: soLuongMoi,
        thanh_tien: itemCu.donGia * soLuongMoi,
      );
    } else {
      _danhSach.add(
        CartItem(
          mon_id: mon.id,
          ten: mon.ten,
          mon_chi_nhanh_id: null,
          tuy_chon_id: tuyChonIds,
          topping_id: toppingIds,
          tuy_chon_ten: tuyChonTen,
          topping_ten: toppingTen,
          so_luong: soLuongThem,
          ghi_chu: ghiChu.trim(),
          gia: mon.gia,
          phu_thu: phuThu,
          thanh_tien: thanhTien,
        ),
      );
    }

    _capNhatTongTien();
  }

  /// Kiểm tra hai món có cùng cấu hình hay không.
  bool _cungCauHinh(
    CartItem item,
    int monId,
    List<int> tuyChonIds,
    List<int> toppingIds,
    String ghiChu,
  ) {
    if (item.mon_id != monId) return false;
    if (item.ghi_chu != ghiChu.trim()) return false;

    return _cungDanhSachId(item.tuy_chon_id, tuyChonIds) &&
        _cungDanhSachId(item.topping_id, toppingIds);
  }

  bool _cungDanhSachId(List<int> a, List<int> b) {
    if (a.length != b.length) return false;

    final danhSachA = [...a]..sort();
    final danhSachB = [...b]..sort();

    for (var i = 0; i < danhSachA.length; i++) {
      if (danhSachA[i] != danhSachB[i]) return false;
    }

    return true;
  }

  void _capNhatTongTien() {
    _phienBanGio++;
    _baoGiaHopLe = false;
    _banIdBaoGia = null;
    // Giỏ hàng thay đổi thì mã giảm giá cũ không còn được đảm bảo hợp lệ.
    _maGiamGia = null;
    _tienGiam = 0;

    _tongTienHang = _danhSach.fold<int>(
      0,
      (tong, item) => tong + item.thanh_tien,
    );

    _capNhatThanhToan();
    notifyListeners();
  }

  /// Cập nhật số tiền sau giảm giá.
  void _capNhatThanhToan() {
    _thanhToan = (_tongTienHang - _tienGiam).clamp(0, _tongTienHang);
  }

  /// Xóa món khỏi giỏ theo vị trí.
  void xoaMonKhoiGio(int viTri) {
    if (viTri < 0 || viTri >= _danhSach.length) return;

    _danhSach.removeAt(viTri);
    _capNhatTongTien();
  }

  /// Xóa toàn bộ giỏ hàng.
  void xoaGio() {
    _danhSach.clear();
    _phienBanGio++;
    _baoGiaHopLe = false;
    _maClient = _sinhMaClient();
    _maGiamGia = null;
    _tongTienHang = 0;
    _tienGiam = 0;
    _thanhToan = 0;
    _banIdBaoGia = null;
    notifyListeners();
  }

  /// Đặt đơn - sẽ tích hợp API ở P3-03.

  /// Gửi yêu cầu tạo đơn đến backend.
  /// Chỉ xóa giỏ hàng khi backend xác nhận tạo đơn thành công.
  Future<Map<String, dynamic>> datDon({
    required ApiService api,
    required int banId,
    required String phuongThucThanhToan,
  }) async {
    if (_dangDatDon) {
      throw StateError('Đang xử lý đặt đơn, vui lòng chờ.');
    }

    if (_danhSach.isEmpty) {
      throw StateError('Giỏ hàng đang trống.');
    }

    if (!_baoGiaHopLe || _banIdBaoGia != banId) {
      throw StateError(
        'Báo giá không hợp lệ với bàn hiện tại. Vui lòng cập nhật lại.',
      );
    }

    if (!_baoGiaHopLe) {
      throw StateError('Báo giá chưa hợp lệ. Vui lòng cập nhật lại.');
    }

    if (banId <= 0) {
      throw ArgumentError('Mã bàn không hợp lệ.');
    }

    if (phuongThucThanhToan != 'TIEN_MAT' &&
        phuongThucThanhToan != 'CHUYEN_KHOAN') {
      throw ArgumentError('Phương thức thanh toán không hợp lệ.');
    }

    final maClientDon = _maClient;
    if (maClientDon == null || maClientDon.isEmpty) {
      throw StateError('Không tìm thấy mã định danh đơn hàng.');
    }

    final duLieu = <String, dynamic>{
      'ban_id': banId,
      'mon': _taoDuLieuMon(),
      'ma_client': maClientDon,
      'phuong_thuc_tt': phuongThucThanhToan,
    };

    if (_maGiamGia != null) {
      duLieu['ma_giam_gia'] = _maGiamGia;
    }

    _dangDatDon = true;
    notifyListeners();

    try {
      final response = await api.post('/api/don-hang', duLieu: duLieu);

      if (response is! Map) {
        throw const FormatException(
          'Phản hồi tạo đơn từ máy chủ không hợp lệ.',
        );
      }

      final ketQua = Map<String, dynamic>.from(response);

      // Lưu UUID của đơn vừa tạo trước khi xóa giỏ.
      ketQua['ma_client'] = maClientDon;

      // Chỉ xóa giỏ sau khi nhận được phản hồi thành công.
      xoaGio();

      return ketQua;
    } finally {
      _dangDatDon = false;
      notifyListeners();
    }
  }

  void voHieuHoaBaoGia() {
    _baoGiaHopLe = false;
    _banIdBaoGia = null;
    notifyListeners();
  }
}
