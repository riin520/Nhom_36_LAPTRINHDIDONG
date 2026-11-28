import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../utils/exceptions.dart';

/// State bàn hiện tại được chia sẻ toàn app thông qua Provider.
/// Gồm: mã bàn, tên bàn, mã chi nhánh, tên chi nhánh, danh sách món trong menu,
/// và trạng thái ca (mở/đóng) của chi nhánh.
class TableProvider extends ChangeNotifier {
  // Current table info
  String? _maQr;          // Mã QR quét (mã bàn)
  String? _tenBan;       // Tên bàn snapshot
  String? _chiNhanhId;   // ID chi nhánh
  String? _tenChiNhanh;  // Tên chi nhánh snapshot
  bool _caDangMo = false;// Ca làm đang mở tại chi nhánh này
  Map<String, dynamic> _menu = {}; // Menu hiện tại (nhóm món → món)

  // Getters
  String? get maQr => _maQr;
  String? get tenBan => _tenBan;
  String? get chiNhanhId => _chiNhanhId;
  String? get tenChiNhanh => _tenChiNhanh;
  bool get caDangMo => _caDangMo;
  Map<String, dynamic> get menu => _menu;

  /// Đặt bàn mới (khi quét QR thành công)
  void datBan(String maQr, String tenBan, String chiNhanhId, String tenChiNhanh, Map<String, dynamic> menu, bool caDangMo) {
    _maQr = maQr;
    _tenBan = tenBan;
    _chiNhanhId = chiNhanhId;
    _tenChiNhanh = tenChiNhanh;
    _menu = menu;
    _caDangMo = caDangMo;
    notifyListeners();
  }

  /// Xóa bàn (đăng xuất/quét QR mới)
  void xoaBan() {
    _maQr = null;
    _tenBan = null;
    _chiNhanhId = null;
    _tenChiNhanh = null;
    _menu = {};
    _caDangMo = false;
    notifyListeners();
  }

  /// Cập nhật trạng thái ca
  void capNhatCa(bool dangMo) {
    _caDangMo = dangMo;
    notifyListeners();
  }

  /// Cập nhật menu
  void capNhatMenu(Map<String, dynamic> menu) {
    _menu = menu;
    notifyListeners();
  }

  /// Kiểm tra xem bàn có hợp lệ cho đặt đơn không
  bool get daDatBan => _maQr != null && _chiNhanhId != null && _caDangMo;
  bool get khongCoBan => _maQr == null;
  bool get khongMoCa => _chiNhanhId != null && !_caDangMo;

  /// Phương tiện: lấy TableProvider từ context dùng Provider.of<T>(context).
  /// Sử dụng: Provider.of<TableProvider>(context, listen: false)
  // Không định nghĩa static method 'of' để tránh lỗi modifier, dùng provider package trực tiếp.
}