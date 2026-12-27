import 'package:intl/intl.dart';

/// Tien la so nguyen dong (AGENTS.md muc 3.2). Khong dung double o bat ky lop nao.
String dinhDangTien(int soTien) {
  final dinhDang = NumberFormat.decimalPattern('vi');
  return '${dinhDang.format(soTien)}\u0111';
}

String dinhDangThoiGian(DateTime? thoiGian, {bool kemGio = true}) {
  if (thoiGian == null) return '';
  final local = thoiGian.toLocal();
  return DateFormat(kemGio ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy').format(local);
}

/// `pg` tra BIGINT dang chuoi, JSON co the tra String hoac num -> luon ep ve int.
int docSoNguyen(dynamic giaTri) {
  if (giaTri is int) return giaTri;
  if (giaTri is num) return giaTri.toInt();
  if (giaTri is String) return int.tryParse(giaTri) ?? 0;
  return 0;
}

DateTime? docThoiGian(dynamic giaTri) {
  if (giaTri is String && giaTri.isNotEmpty) return DateTime.tryParse(giaTri);
  return null;
}

String nhanTrangThaiDon(String trangThai) => switch (trangThai) {
  'CHO_PHA' => 'Chờ pha',
  'DANG_PHA' => 'Đang pha',
  'HOAN_TAT' => 'Hoàn tất',
  'HUY' => 'Đã huỷ',
  _ => trangThai,
};

String nhanVaiTro(String? vaiTro) => switch (vaiTro) {
  'CHU_CHUOI' => 'Chủ chuỗi',
  'QUAN_LY' => 'Quản lý chi nhánh',
  'KHACH' => 'Khách hàng',
  _ => 'Khách',
};
