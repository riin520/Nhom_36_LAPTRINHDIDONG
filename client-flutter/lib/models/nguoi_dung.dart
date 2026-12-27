import '../utils/dinh_dang.dart';

/// Thong tin nguoi dung tra ve tu `GET /api/auth/toi`.
class NguoiDung {
  const NguoiDung({
    required this.id,
    required this.hoTen,
    required this.sdt,
    required this.vaiTro,
    this.email,
    this.chiNhanhId,
    this.diemTichLuy = 0,
  });

  factory NguoiDung.tuJson(Map<String, dynamic> json) {
    return NguoiDung(
      id: docSoNguyen(json['id']),
      hoTen: (json['ho_ten'] as String?) ?? '',
      sdt: (json['sdt'] as String?) ?? '',
      vaiTro: (json['vai_tro'] as String?) ?? 'KHACH',
      email: json['email'] as String?,
      chiNhanhId: json['chi_nhanh_id'] == null
          ? null
          : docSoNguyen(json['chi_nhanh_id']),
      diemTichLuy: docSoNguyen(json['diem_tich_luy']),
    );
  }

  final int id;
  final String hoTen;
  final String sdt;
  final String vaiTro;
  final String? email;
  final int? chiNhanhId;
  final int diemTichLuy;
}
