import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/cart_item.dart';
import '../models/mon_model.dart';

/// Manager trạng thái giỏ hàng thông qua ChangeNotifier.
/// - Lưu trữ danh sách CartItem
/// - Tính tổng tiền (tổng, giảm, thanh toán)
/// - Xử lý thêm/xoá món, thay đổi số lượng
class CartModel extends ChangeNotifier {
  // Danh sách items trong giỏ
  final List<CartItem> _danhSach = [];

  // Ma client duy nhất cho giỏ hiện tại
  String? _maClient;

  // Thông tin giảm giá đang áp dụng
  int _tongTienHang = 0;
  int _tienGiam = 0;
  int _thanhToan = 0;

  // Phuong thuc thanh toan hien tai
  String _phuongThucThanhToan = 'TIEN_MAT';

  // Flag dang dat don
  bool _dangDatDon = false;

  /// Khoi tao CartModel - gan ma client dau tien
  CartModel() {
    _maClient = _sinhMaClient();
  }

  /// Sinh ma client uuid mot lan
  String _sinhMaClient() {
    final now = DateTime.now();
    final random = now.millisecond % 1000;
    return '${now.year}${now.month}${now.day}${now.hour}${now.minute}${now.second}$random';
  }

  /// Lay ma client hien tai
  String? get maClient => _maClient;

  /// Lay danh sach items
  List<CartItem> get danhSach => List.unmodifiable(_danhSach);

  /// Lay tong tien hang (tong tat ca don_gia * so_luong)
  int get tongTienHang => _tongTienHang;

  /// Lay tien da giam
  int get tienGiam => _tienGiam;

  /// Lay tong thanh toan
  int get thanhToan => _thanhToan;

  /// Lay phuong thuc thanh toan hien tai
  String get phuongThucThanhToan => _phuongThucThanhToan;

  /// Kiem tra xem co dang dat don khong
  bool get dangDatDon => _dangDatDon;

  /// Them mon vao gio
  void themMonVaoGio(Mon mon, int soLuong) {
    // Kiem tra mon da het hang chua
    if (mon.hetHang) {
      return;
    }

    // Kiem tra xem mon da ton tai trong gio chua
    final tonTai = _danhSach.indexWhere((item) => item.mon_id == mon.id);
    if (tonTai >= 0) {
      // Da ton tai - tang so luong
      final itemCu = _danhSach[tonTai];
      final itemMoi = itemCu.copyWith(so_luong: itemCu.so_luong + soLuong);
      _danhSach[tonTai] = itemMoi;
    } else {
      // Chua co them moi
      final itemMoi = CartItem(
        mon_id: mon.id,
        ten: mon.ten,
        mon_chi_nhanh_id: null,
        tuy_chon_id: [],
        topping_id: [],
        so_luong: soLuong,
        ghi_chu: '',
        gia: mon.gia,
        thanh_tien: mon.gia * soLuong,
      );
      _danhSach.add(itemMoi);
    }

    // Cap nhap tong tien
    _capNhatTongTien();
    notifyListeners();
  }

  /// Cap nhap tong tien hang
  void _capNhatTongTien() {
    int tong = 0;
    for (final item in _danhSach) {
      tong += item.thanh_tien;
    }
    _tongTienHang = tong;
    _capNhatThanhToan();
    notifyListeners();
  }

  /// Cap nhat thong tin thanh toan (sau khi ap ma)
  void _capNhatThanhToan() {
    _tienGiam = 0;
    _thanhToan = _tongTienHang;
    notifyListeners();
  }

  /// Xoa mon khoi gio bang vi tri
  void xoaMonKhoiGio(int viTri) {
    if (viTri >= 0 && viTri < _danhSach.length) {
      _danhSach.removeAt(viTri);
      _capNhatTongTien();
      notifyListeners();
    }
  }

  /// Xoa toan bo gio
  void xoaGio() {
    _danhSach.clear();
    _maClient = _sinhMaClient();
    _tongTienHang = 0;
    _tienGiam = 0;
    _thanhToan = 0;
    notifyListeners();
  }

  /// Dat don (transaction)
  Future<void> datDon({
    required String banId,
    required String phuongThucThanhToan,
    required BuildContext context,
  }) async {
    // Kiem tra da dat don chua
    if (_dangDatDon) return;

    _dangDatDon = true;
    notifyListeners();

    try {
      // Dong goi tin hieu bat dau
      // Goi API dat don
      // Dong gi assumption: server se tra ve ma_don, trang_thai, tong_tien_hang...

      // Reset gio hang
      xoaGio();

      // Chuyen ve man theo doi don
      // WidgetsBinding.instance.addPostFrameCallback((_) {
      //   // Navigator.pushNamed(context, '/theo-doi-don');
      // });

      // Hien thi thong bao thanh cong
      // WidgetsBinding.instance.addPostFrameCallback((_) {
      //   ScaffoldMessenger.of(context).showSnackBar(
      //     const SnackBar(content: Text('Đặt đơn thành công')),
      //   );
      // });
    } catch (e) {
      // Xu ly loi - se hien thi o CartScreen
    } finally {
      _dangDatDon = false;
      notifyListeners();
    }
  }
}