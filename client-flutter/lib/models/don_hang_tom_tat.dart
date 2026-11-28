import '../utils/dinh_dang.dart';

/// Mot dong trong `GET /api/khach/toi/lich-su-don`.
class DonHangTomTat {
  const DonHangTomTat({
    required this.id,
    required this.maDon,
    required this.trangThai,
    required this.thanhTien,
    this.taoLuc,
  });

  factory DonHangTomTat.tuJson(Map<String, dynamic> json) {
    return DonHangTomTat(
      id: docSoNguyen(json['id']),
      maDon: (json['ma_don'] as String?) ?? '',
      trangThai: (json['trang_thai'] as String?) ?? 'CHO_PHA',
      thanhTien: docSoNguyen(json['thanh_tien']),
      taoLuc: docThoiGian(json['tao_luc']),
    );
  }

  /// Doc `{ "don_hang": [...] }` hoac mang tran.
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
}
