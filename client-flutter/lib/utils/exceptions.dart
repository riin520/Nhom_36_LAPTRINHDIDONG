/// Cac loai loi cua app client. Nhan `message` de hien thi truc tiep cho nguoi dung.
sealed class AppException implements Exception {
  const AppException(this.message);

  final String message;

  @override
  String toString() => '$runtimeType: $message';
}

/// Phien dang nhap het han (server tra 401 cho request co token).
class PhienHetHanException extends AppException {
  const PhienHetHanException([super.message = 'Phiên đăng nhập đã hết hạn']);
}

/// Khong ket noi duoc may chu: timeout, mat mang, DNS...
class MangLoiException extends AppException {
  const MangLoiException(super.message);
}

/// Loi nghiep vu do server tra ve theo dung dinh dang `{ "error": { code, message } }`.
class ApiLoiException extends AppException {
  const ApiLoiException({
    required this.code,
    required String message,
    this.statusCode = 0,
  }) : super(message);

  final String? code;
  final int statusCode;
}

const Map<String, String> _thongDiepTheoMa = {
  'SAI_THONG_TIN': 'Số điện thoại hoặc mật khẩu không đúng.',
  'TAI_KHOAN_BI_KHOA': 'Tài khoản đã bị khoá. Vui lòng liên hệ quản lý.',
  'SDT_DA_TON_TAI': 'Số điện thoại này đã được đăng ký.',
  'VALIDATION': 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại.',
  'BAN_KHONG_HOP_LE': 'Mã QR của bàn không hợp lệ.',
  'CHUA_MO_CA': 'Chi nhánh chưa mở ca nên chưa nhận đơn.',
  'CHI_NHANH_TAM_NGHI': 'Chi nhánh đang tạm nghỉ.',
  'MON_HET_HANG': 'Món đã hết hàng.',
  'MON_KHONG_BAN_TAI_CN': 'Chi nhánh này không bán món đã chọn.',
  'CON_DON_CHUA_KET_THUC': 'Vẫn còn đơn chưa kết thúc.',
};

/// Doi moi loi thanh cau tieng Viet de hien thi cho nguoi dung.
String thongDiepLoi(Object loi) {
  if (loi is ApiLoiException) {
    return _thongDiepTheoMa[loi.code] ?? loi.message;
  }
  if (loi is AppException) return loi.message;
  return 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.';
}
