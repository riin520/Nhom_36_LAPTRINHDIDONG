
import 'package:flutter/material.dart';

/// Quản lý thông tin bàn hiện tại được chia sẻ trong toàn ứng dụng.
///
/// Lưu thông tin bàn, chi nhánh, trạng thái hoạt động,
/// trạng thái ca và menu tương ứng.
class TableProvider extends ChangeNotifier {
  // Thông tin bàn
  int? _banId;
  String? _maQr;
  String? _tenBan;

  // Thông tin chi nhánh
  String? _chiNhanhId;
  String? _tenChiNhanh;

  // Trạng thái nghiệp vụ
  bool _banDangDung = false;
  bool _chiNhanhDangHoatDong = false;
  bool _caDangMo = false;

  // Menu của chi nhánh hiện tại
  Map<String, dynamic> _menu = {};

  // Getters thông tin bàn
  int? get banId => _banId;
  String? get maQr => _maQr;
  String? get tenBan => _tenBan;

  // Getters thông tin chi nhánh
  String? get chiNhanhId => _chiNhanhId;
  String? get tenChiNhanh => _tenChiNhanh;

  // Getters trạng thái
  bool get banDangDung => _banDangDung;
  bool get chiNhanhDangHoatDong => _chiNhanhDangHoatDong;
  bool get caDangMo => _caDangMo;

  // Getter menu
  Map<String, dynamic> get menu => _menu;

  /// Kiểm tra bàn có đủ điều kiện để đặt đơn hay không.
  bool get daDatBan =>
      _banId != null &&
      _maQr != null &&
      _chiNhanhId != null &&
      _banDangDung &&
      _chiNhanhDangHoatDong &&
      _caDangMo;

  /// Kiểm tra chưa có thông tin bàn.
  bool get khongCoBan => _banId == null || _maQr == null;

  /// Kiểm tra chi nhánh chưa mở ca.
  bool get khongMoCa =>
      _chiNhanhId != null && !_caDangMo;

  /// Đặt bàn mới sau khi xác thực QR thành công.
  ///
  /// Giữ các tham số vị trí cũ để hạn chế ảnh hưởng
  /// đến những nơi đang sử dụng datBan().
  void datBan(
    String maQr,
    String tenBan,
    String chiNhanhId,
    String tenChiNhanh,
    Map<String, dynamic> menu,
    bool caDangMo, {
    int? banId,
    bool banDangDung = false,
    bool chiNhanhDangHoatDong = false,
  }) {
    _banId = banId;
    _maQr = maQr;
    _tenBan = tenBan;
    _chiNhanhId = chiNhanhId;
    _tenChiNhanh = tenChiNhanh;

    _banDangDung = banDangDung;
    _chiNhanhDangHoatDong = chiNhanhDangHoatDong;
    _caDangMo = caDangMo;

    _menu = menu;

    notifyListeners();
  }

  /// Xóa toàn bộ thông tin bàn và chi nhánh hiện tại.
  void xoaBan() {
    _banId = null;
    _maQr = null;
    _tenBan = null;

    _chiNhanhId = null;
    _tenChiNhanh = null;

    _banDangDung = false;
    _chiNhanhDangHoatDong = false;
    _caDangMo = false;

    _menu = {};

    notifyListeners();
  }

  /// Cập nhật trạng thái ca làm.
  void capNhatCa(bool dangMo) {
    _caDangMo = dangMo;
    notifyListeners();
  }

  /// Cập nhật trạng thái hoạt động của bàn.
  void capNhatTrangThaiBan(bool dangDung) {
    _banDangDung = dangDung;
    notifyListeners();
  }

  /// Cập nhật trạng thái hoạt động của chi nhánh.
  void capNhatTrangThaiChiNhanh(bool dangHoatDong) {
    _chiNhanhDangHoatDong = dangHoatDong;
    notifyListeners();
  }

  /// Cập nhật menu của chi nhánh hiện tại.
  void capNhatMenu(Map<String, dynamic> menu) {
    _menu = menu;
    notifyListeners();
  }
}
