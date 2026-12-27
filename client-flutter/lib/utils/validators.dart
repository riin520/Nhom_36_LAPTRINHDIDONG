/// Kiem tra du lieu form o phia app. Server van la noi kiem tra lai (AGENTS.md muc 3.1),
/// day chi de bao loi dung o va chan nut gui khi du lieu chua hop le.
library;

final RegExp _sdtRe = RegExp(r'^0[0-9]{9,10}$');
final RegExp _emailRe = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

String? kiemTraHoTen(String? giaTri) {
  final v = giaTri?.trim() ?? '';
  if (v.isEmpty) return 'Vui lòng nhập họ tên';
  if (v.length < 2) return 'Họ tên quá ngắn';
  return null;
}

String? kiemTraSdt(String? giaTri) {
  final v = giaTri?.trim() ?? '';
  if (v.isEmpty) return 'Vui lòng nhập số điện thoại';
  if (!_sdtRe.hasMatch(v))
    return 'Số điện thoại phải bắt đầu bằng 0 và gồm 10-11 số';
  return null;
}

String? kiemTraMatKhau(String? giaTri) {
  final v = giaTri ?? '';
  if (v.isEmpty) return 'Vui lòng nhập mật khẩu';
  if (v.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự';
  return null;
}

/// Email la tuy chon: bo trong van hop le.
String? kiemTraEmail(String? giaTri) {
  final v = giaTri?.trim() ?? '';
  if (v.isEmpty) return null;
  if (!_emailRe.hasMatch(v)) return 'Email không hợp lệ';
  return null;
}
