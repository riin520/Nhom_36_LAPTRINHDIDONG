import '../utils/dinh_dang.dart';

/// Thông tin tóm tắt và chi tiết của một đơn hàng.
class DonHangTomTat {
  const DonHangTomTat({
    required this.id,
    required this.maDon,
    required this.trangThai,
    required this.thanhTien,
    this.taoLuc,
    this.tongTienHang = 0,
    this.tienGiam = 0,
    this.tenBan,
    this.chiNhanhTen,
    this.lyDoHuy,
    this.chiTiet = const [],
  });

  factory DonHangTomTat.tuJson(Map<String, dynamic> json) {
    return DonHangTomTat(
      id: docSoNguyen(json['id']),
      maDon: (json['ma_don'] as String?) ?? '',
      trangThai: (json['trang_thai'] as String?) ?? 'CHO_PHA',
      thanhTien: docSoNguyen(json['thanh_tien']),
      taoLuc: docThoiGian(json['tao_luc']),
      tongTienHang: docSoNguyen(json['tong_tien_hang']),
      tienGiam: docSoNguyen(json['tien_giam']),
      tenBan: json['ten_ban'] as String?,
      chiNhanhTen: json['chi_nhanh_ten'] as String?,
      lyDoHuy: json['ly_do_huy'] as String?,
      chiTiet: _docDanhSach(json['chi_tiet'])
          .map(ChiTietDonHang.tuJson)
          .toList(growable: false),
    );
  }

  /// Đọc `{ "don_hang": [...] }` hoặc mảng trực tiếp.
  static List<DonHangTomTat> tuDanhSach(dynamic body) {
    final dynamic raw = body is Map<String, dynamic> ? body['don_hang'] : body;

    if (raw is! List) return const [];

    return raw
        .whereType<Map<String, dynamic>>()
        .map(DonHangTomTat.tuJson)
        .toList(growable: false);
  }

  final int id;
  final String maDon;
  final String trangThai;
  final int thanhTien;
  final DateTime? taoLuc;

  final int tongTienHang;
  final int tienGiam;
  final String? tenBan;
  final String? chiNhanhTen;
  final String? lyDoHuy;
  final List<ChiTietDonHang> chiTiet;
}

/// Một món trong chi tiết đơn hàng.
class ChiTietDonHang {
  const ChiTietDonHang({
    required this.id,
    this.monId,
    required this.tenMon,
    required this.donGia,
    required this.phuThu,
    required this.soLuong,
    required this.thanhTien,
    this.ghiChu,
    this.tuyChon = const [],
    this.topping = const [],
  });

  factory ChiTietDonHang.tuJson(Map<String, dynamic> json) {
    return ChiTietDonHang(
      id: docSoNguyen(json['id']),
      monId: json['mon_id'] == null ? null : docSoNguyen(json['mon_id']),
      tenMon: (json['ten_mon'] as String?) ?? '',
      donGia: docSoNguyen(json['don_gia']),
      phuThu: docSoNguyen(json['phu_thu']),
      soLuong: docSoNguyen(json['so_luong']),
      thanhTien: docSoNguyen(json['thanh_tien']),
      ghiChu: json['ghi_chu'] as String?,
      tuyChon: _docDanhSach(json['tuy_chon'])
          .map(TuyChonDonHang.tuJson)
          .toList(growable: false),
      topping: _docDanhSach(json['topping'])
          .map(ToppingDonHang.tuJson)
          .toList(growable: false),
    );
  }

  final int id;
  final int? monId;

  /// ID món ăn trong bảng mon, khác với ID dòng chi tiết đơn hàng.
  final String tenMon;
  final int donGia;
  final int phuThu;
  final int soLuong;
  final int thanhTien;
  final String? ghiChu;
  final List<TuyChonDonHang> tuyChon;
  final List<ToppingDonHang> topping;
}

/// Tùy chọn của món.
class TuyChonDonHang {
  const TuyChonDonHang({
    required this.id,
    required this.ten,
    required this.phuThu,
  });

  factory TuyChonDonHang.tuJson(Map<String, dynamic> json) {
    return TuyChonDonHang(
      id: docSoNguyen(json['id']),
      ten: (json['ten'] as String?) ?? '',
      phuThu: docSoNguyen(json['phu_thu']),
    );
  }

  final int id;
  final String ten;
  final int phuThu;
}

/// Topping của món.
class ToppingDonHang {
  const ToppingDonHang({
    required this.id,
    required this.ten,
    required this.gia,
    this.soLuong = 1,
  });

  factory ToppingDonHang.tuJson(Map<String, dynamic> json) {
    return ToppingDonHang(
      id: docSoNguyen(json['id']),
      ten: (json['ten'] as String?) ?? '',
      gia: docSoNguyen(json['gia']),
      soLuong: json['so_luong'] == null ? 1 : docSoNguyen(json['so_luong']),
    );
  }

  final int id;
  final String ten;
  final int gia;
  final int soLuong;
}

/// Chuyển dữ liệu JSON dạng danh sách thành danh sách Map an toàn.
List<Map<String, dynamic>> _docDanhSach(dynamic raw) {
  if (raw is! List) return const [];

  return raw
      .whereType<Map>()
      .map((item) => Map<String, dynamic>.from(item))
      .toList(growable: false);
}
