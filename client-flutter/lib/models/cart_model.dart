import 'package:uuid/uuid.dart';
import 'package:flutter/material.dart';

import '../utils/exceptions.dart';

import 'dart:convert';

import '../api/api_service.dart';
import '../models/cart_item.dart';
import '../models/mon_model.dart';
import '../models/nhom_tuy_chon_model.dart';

/// Quản lý giỏ hàng dùng chung trong ứng dụng.
class CartModel extends ChangeNotifier {
  final List<CartItem> _danhSach = [];

  String? _maClient;

  int _tongTienHang = 0;
  int _tienGiam = 0;
  int _thanhToan = 0;
  String? _maGiamGia;
  bool _maGiamGiaDangApDung = false;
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

  bool get maGiamGiaDangApDung => _maGiamGiaDangApDung;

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
        'topping': item.topping_chon
            .map((topping) => {'id': topping.id, 'so_luong': topping.so_luong})
            .toList(),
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

    // Vô hiệu hóa báo giá cũ trước khi yêu cầu báo giá mới.
    _baoGiaHopLe = false;
    _banIdBaoGia = null;

    _tongTienHang = 0;
    _tienGiam = 0;
    _thanhToan = 0;

    _dangTaiBaoGia = true;
    notifyListeners();
    try {
      final duLieu = <String, dynamic>{'ban_id': banId, 'mon': duLieuMon};

      if (_maGiamGia != null && _maGiamGiaDangApDung) {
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

      // Đồng bộ giá từng món và giá topping theo báo giá mới từ backend.
      final chiTiet = response['chi_tiet'];

      if (chiTiet is! List || chiTiet.length != _danhSach.length) {
        throw const FormatException('Chi tiết báo giá không hợp lệ.');
      }

      final danhSachCapNhat = <CartItem>[];

      for (var i = 0; i < chiTiet.length; i++) {
        final dong = chiTiet[i];
        final itemCu = _danhSach[i];

        if (dong is! Map ||
            _docSo(dong['mon_id']) != itemCu.mon_id ||
            _docSo(dong['so_luong']) != itemCu.so_luong) {
          throw const FormatException('Chi tiết món trong báo giá không khớp.');
        }

        final gia = _docSo(dong['don_gia']);
        final phuThu = _docSo(dong['phu_thu']);
        final thanhTien = _docSo(dong['thanh_tien']);

        if (gia < 0 ||
            phuThu < 0 ||
            thanhTien != (gia + phuThu) * itemCu.so_luong) {
          throw const FormatException('Giá món trong báo giá không hợp lệ.');
        }

        final toppingTuServer = dong['topping'];

        if (toppingTuServer is! List ||
            toppingTuServer.length != itemCu.topping_chon.length) {
          throw const FormatException(
            'Chi tiết topping trong báo giá không hợp lệ.',
          );
        }

        final toppingMoi = <ToppingTrongGio>[];

        for (final tp in toppingTuServer) {
          if (tp is! Map) {
            throw const FormatException('Dữ liệu topping không hợp lệ.');
          }

          final id = _docSo(tp['id']);
          final soLuong = _docSo(tp['so_luong']);
          final toppingCu = itemCu.topping_chon.where((item) => item.id == id);

          if (toppingCu.length != 1 ||
              toppingCu.first.so_luong != soLuong ||
              tp['ten'] is! String) {
            throw const FormatException('Topping trong báo giá không khớp.');
          }

          final giaTopping = _docSo(tp['gia']);

          if (giaTopping < 0) {
            throw const FormatException('Giá topping không hợp lệ.');
          }

          toppingMoi.add(
            toppingCu.first.copyWith(
              ten: tp['ten'] as String,
              gia: giaTopping,
              so_luong: soLuong,
            ),
          );
        }

        danhSachCapNhat.add(
          itemCu.copyWith(
            gia: gia,
            phu_thu: phuThu,
            thanh_tien: thanhTien,
            topping_chon: toppingMoi,
            topping_id: toppingMoi.map((tp) => tp.id).toList(),
            topping_ten: toppingMoi.map((tp) => tp.ten).toList(),
          ),
        );
      }

      _danhSach
        ..clear()
        ..addAll(danhSachCapNhat);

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

    final maNhap = ma.trim();

    if (maNhap.isEmpty) {
      return 'Vui lòng nhập mã giảm giá.';
    }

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
        final thongDiep = loi is Map && loi['message'] is String
            ? loi['message'] as String
            : 'Mã giảm giá không hợp lệ.';

        _maGiamGia = null;
        _maGiamGiaDangApDung = false;
        _baoGiaHopLe = false;
        _banIdBaoGia = null;

        _dangTaiBaoGia = false;
        notifyListeners();

        final loiBaoGia = await taiBaoGia(api: api, banId: banId);
        return loiBaoGia == null ? thongDiep : '$thongDiep $loiBaoGia';
      }

      _maGiamGia = maNhap;
      _maGiamGiaDangApDung = true;
      _baoGiaHopLe = false;
      _banIdBaoGia = null;

      // Kết thúc trạng thái kiểm tra mã trước khi tải báo giá mới.
      _dangTaiBaoGia = false;
      notifyListeners();

      return await taiBaoGia(api: api, banId: banId);
    } on ApiLoiException catch (e) {
      // Lỗi nghiệp vụ xác định: voucher không còn hợp lệ.
      const maVoucherKhongHopLe = {
        'MA_TAT',
        'MA_HET_HAN',
        'MA_HET_LUOT',
        'MA_KHONG_AP_DUNG',
        'CHUA_DU_DIEU_KIEN',
      };

      if (maVoucherKhongHopLe.contains(e.code)) {
        _maGiamGia = null;
        _maGiamGiaDangApDung = false;
        _baoGiaHopLe = false;
        _banIdBaoGia = null;

        try {
          _dangTaiBaoGia = false;
          notifyListeners();

          await taiBaoGia(api: api, banId: banId);
        } catch (_) {
          // Giữ nguyên lỗi voucher ban đầu để thông báo cho người dùng.
        }
      }

      return e.message;
    } finally {
      _dangTaiBaoGia = false;
      notifyListeners();
    }
  }

  /// Bật hoặc tạm ngừng áp dụng mã giảm giá và tải lại báo giá từ backend.
  Future<String?> doiTrangThaiMaGiamGia({
    required ApiService api,
    required int banId,
  }) async {
    if (_maGiamGia == null) {
      return 'Chưa có mã giảm giá để thay đổi.';
    }

    if (_dangTaiBaoGia) {
      return 'Đang cập nhật báo giá, vui lòng chờ.';
    }

    final trangThaiCu = _maGiamGiaDangApDung;
    _maGiamGiaDangApDung = !trangThaiCu;
    _baoGiaHopLe = false;
    _banIdBaoGia = null;

    try {
      return await taiBaoGia(api: api, banId: banId);
    } on AppException catch (e) {
      _maGiamGiaDangApDung = trangThaiCu;
      _baoGiaHopLe = false;
      _banIdBaoGia = null;
      return e.message;
    } catch (_) {
      _maGiamGiaDangApDung = trangThaiCu;
      _baoGiaHopLe = false;
      _banIdBaoGia = null;
      return 'Không thể cập nhật trạng thái mã giảm giá. Vui lòng thử lại.';
    } finally {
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
    required List<ToppingTrongGio> topping,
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

    final phuThuTopping = topping.fold<int>(
      0,
      (tong, item) => tong + item.thanhTien,
    );

    final phuThu = phuThuTuyChon + phuThuTopping;

    final donGia = mon.gia + phuThu;
    final thanhTien = donGia * soLuongThem;

    final viTri = _danhSach.indexWhere(
      (item) => _cungCauHinh(item, mon.id, tuyChonIds, topping, ghiChu),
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
          topping_chon: topping,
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

  /// Cập nhật một dòng món trong giỏ theo ID riêng.
  bool capNhatMonTrongGio({
    required String itemId,
    required Mon mon,
    required List<TuyChon> tuyChon,
    required List<ToppingTrongGio> topping,
    required int soLuong,
    required String ghiChu,
  }) {
    if (mon.hetHang || soLuong <= 0) return false;

    final viTri = _danhSach.indexWhere((item) => item.id == itemId);

    if (viTri < 0) return false;

    final tuyChonIds = tuyChon.map((item) => item.id).toList();
    final toppingIds = topping.map((item) => item.id).toList();

    final tuyChonTen = tuyChon.map((item) => item.ten).toList();
    final toppingTen = topping.map((item) => item.ten).toList();

    final phuThuTuyChon = tuyChon.fold<int>(
      0,
      (tong, item) => tong + item.phuThu,
    );

    final phuThuTopping = topping.fold<int>(
      0,
      (tong, item) => tong + item.thanhTien,
    );

    final phuThu = phuThuTuyChon + phuThuTopping;
    final soLuongMoi = soLuong.clamp(1, 99).toInt();
    final thanhTien = (mon.gia + phuThu) * soLuongMoi;

    _danhSach[viTri] = _danhSach[viTri].copyWith(
      mon_id: mon.id,
      ten: mon.ten,
      tuy_chon_id: tuyChonIds,
      topping_id: toppingIds,
      tuy_chon_ten: tuyChonTen,
      topping_ten: toppingTen,
      topping_chon: topping,
      so_luong: soLuongMoi,
      ghi_chu: ghiChu.trim(),
      gia: mon.gia,
      phu_thu: phuThu,
      thanh_tien: thanhTien,
    );

    _capNhatTongTien();
    return true;
  }

  /// Kiểm tra hai món có cùng cấu hình hay không.
  bool _cungCauHinh(
    CartItem item,
    int monId,
    List<int> tuyChonIds,
    List<ToppingTrongGio> topping,
    String ghiChu,
  ) {
    if (item.mon_id != monId) return false;
    if (item.ghi_chu != ghiChu.trim()) return false;

    if (!_cungDanhSachId(item.tuy_chon_id, tuyChonIds)) {
      return false;
    }

    final toppingCu = item.topping_chon;

    if (toppingCu.length != topping.length) return false;

    for (final toppingMoi in topping) {
      final viTri = toppingCu.indexWhere(
        (itemCu) => itemCu.id == toppingMoi.id,
      );

      if (viTri < 0 || toppingCu[viTri].so_luong != toppingMoi.so_luong) {
        return false;
      }
    }

    return true;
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
    _maGiamGiaDangApDung = false;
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
  CartItem? xoaMonKhoiGio(int viTri) {
    if (viTri < 0 || viTri >= _danhSach.length) return null;

    final itemDaXoa = _danhSach.removeAt(viTri);
    _capNhatTongTien();

    return itemDaXoa;
  }

  /// Khôi phục món đã xóa về vị trí ban đầu.
  void khoiPhucMonVaoGio(CartItem item, int viTri) {
    final viTriChen = viTri.clamp(0, _danhSach.length).toInt();

    _danhSach.insert(viTriChen, item);
    _capNhatTongTien();
  }

  /// Xóa toàn bộ giỏ hàng.
  void xoaGio() {
    _danhSach.clear();
    _phienBanGio++;
    _baoGiaHopLe = false;
    _maClient = _sinhMaClient();
    _maGiamGia = null;
    _maGiamGiaDangApDung = false;
    _tongTienHang = 0;
    _tienGiam = 0;
    _thanhToan = 0;
    _banIdBaoGia = null;
    notifyListeners();
  }

  /// Đặt đơn - sẽ tích hợp API ở P3-03.

  /// Gửi yêu cầu tạo đơn đến backend.
  /// Chỉ xóa giỏ hàng khi backend xác nhận tạo đơn thành công.

  /// Gửi yêu cầu tạo đơn với cơ chế lưu trước và retry an toàn.
  Future<Map<String, dynamic>> datDon({
    required ApiService api,
    required int? banId,
    required String phuongThucThanhToan,
    required String chuTheKey,
    required bool guiKemToken,
    required Future<Map<String, dynamic>?> Function(String chuTheKey)
    docYeuCauDonCho,
    required Future<void> Function(
      String chuTheKey,
      Map<String, dynamic> duLieu,
    )
    luuYeuCauDonCho,
  }) async {
    if (_dangDatDon) {
      throw StateError('Đang xử lý đặt đơn, vui lòng chờ.');
    }

    if (chuTheKey.trim().isEmpty) {
      throw ArgumentError('Không xác định được chủ thể đặt đơn.');
    }

    if (phuongThucThanhToan != 'TIEN_MAT' &&
        phuongThucThanhToan != 'CHUYEN_KHOAN') {
      throw ArgumentError('Phương thức thanh toán không hợp lệ.');
    }

    _dangDatDon = true;
    notifyListeners();

    try {
      // Kiểm tra yêu cầu cũ trước khi tạo yêu cầu mới.
      final yeuCauCu = await docYeuCauDonCho(chuTheKey);

      late final Map<String, dynamic> duLieu;
      var laRetry = false;

      if (yeuCauCu != null) {
        // Không cho phép gửi yêu cầu thuộc chủ thể khác.
        if (yeuCauCu['chu_the_key'] != chuTheKey) {
          throw StateError('Yêu cầu đặt đơn đang chờ thuộc phiên khác.');
        }

        final payloadCu = yeuCauCu['payload'];

        if (payloadCu is! Map) {
          throw const FormatException(
            'Dữ liệu yêu cầu đặt đơn đang chờ không hợp lệ.',
          );
        }

        duLieu = Map<String, dynamic>.from(payloadCu);

        final maClientCu = duLieu['ma_client'];

        if (maClientCu is! String || maClientCu.isEmpty) {
          throw const FormatException('Yêu cầu đặt đơn đang chờ thiếu UUID.');
        }

        // Retry giữ nguyên payload, không lấy lại dữ liệu giỏ hiện tại.
        laRetry = true;
      } else {
        if (banId == null || banId <= 0) {
          throw ArgumentError(
            'Vui lòng quét mã QR bàn hợp lệ trước khi đặt đơn.',
          );
        }
        // Chỉ kiểm tra giỏ và báo giá khi tạo yêu cầu mới.
        if (_danhSach.isEmpty) {
          throw StateError('Giỏ hàng đang trống.');
        }

        if (!_baoGiaHopLe || _banIdBaoGia != banId) {
          throw StateError(
            'Báo giá không hợp lệ với bàn hiện tại. '
            'Vui lòng cập nhật lại.',
          );
        }

        final maClientDon = _maClient;

        if (maClientDon == null || maClientDon.isEmpty) {
          throw StateError('Không tìm thấy mã định danh đơn hàng.');
        }

        duLieu = <String, dynamic>{
          'ban_id': banId,
          'mon': _taoDuLieuMon(),
          'ma_client': maClientDon,
          'phuong_thuc_tt': phuongThucThanhToan,
          'bao_gia_du_kien': {
            'tong_tien_hang': _tongTienHang,
            'tien_giam': _tienGiam,
            'thanh_tien': _thanhToan,
          },
        };

        if (_maGiamGia != null && _maGiamGiaDangApDung) {
          duLieu['ma_giam_gia'] = _maGiamGia;
        }

        // Phải lưu thành công trước khi gửi POST.
        await luuYeuCauDonCho(chuTheKey, {
          'chu_the_key': chuTheKey,
          'payload': duLieu,
          'tao_luc': DateTime.now().toIso8601String(),
        });
      }

      final response = await api.post(
        '/api/don-hang',
        duLieu: duLieu,
        guiKemToken: guiKemToken,
      );

      if (response is! Map) {
        throw const FormatException(
          'Phản hồi tạo đơn từ máy chủ không hợp lệ.',
        );
      }

      final ketQua = Map<String, dynamic>.from(response);
      ketQua['ma_client'] = duLieu['ma_client'];

      if (!laRetry) {
        xoaGio();
      } else {
        // Chỉ xóa giỏ nếu toàn bộ dữ liệu hiện tại khớp yêu cầu retry.
        final monCu = duLieu['mon'];
        final banCu = duLieu['ban_id'];
        final phuongThucCu = duLieu['phuong_thuc_tt'];
        final maGiamGiaCu = duLieu['ma_giam_gia'];

        final gioKhop =
            monCu is List &&
            _danhSach.isNotEmpty &&
            _baoGiaHopLe &&
            banCu == _banIdBaoGia &&
            phuongThucCu == _phuongThucThanhToan &&
            maGiamGiaCu == _maGiamGia &&
            jsonEncode(_taoDuLieuMon()) == jsonEncode(monCu);

        if (gioKhop) {
          xoaGio();
        }
      }

      return ketQua;
    } finally {
      _dangDatDon = false;
      notifyListeners();
    }
  }

  void voHieuHoaBaoGia() {
    // Tăng phiên bản để vô hiệu hóa mọi phản hồi báo giá đang chạy.
    _phienBanGio++;

    _baoGiaHopLe = false;
    _banIdBaoGia = null;

    notifyListeners();
  }
}
