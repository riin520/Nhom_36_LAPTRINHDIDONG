# App khách – Cafe N36 (client-flutter)

App Flutter cho khách hàng của chuỗi quán cà phê – trà sữa (INT4211, nhóm 36).

## Chạy app

Backend mặc định được gọi ở `http://10.0.2.2:3000` (địa chỉ máy host nhìn từ
Android emulator). Có thể đổi khi chạy:

```bash
flutter run --dart-define=API_BASE=http://192.168.1.10:3000
```

Máy thật dùng IP LAN của máy chạy backend; bản release phải dùng HTTPS.

## Chức năng hiện có

- Đăng nhập / đăng ký bằng form + validator, nút gửi chỉ bật khi dữ liệu hợp lệ.
- Lưu token bằng `shared_preferences`; mở lại app vẫn giữ phiên.
- Tab Tài khoản: họ tên, điểm tích luỹ, lịch sử đơn, đăng xuất (có xác nhận).
- Mọi API trả 401 khi đã có token → xoá phiên, báo "Phiên hết hạn", về trạng
  thái chưa đăng nhập.

## Kiểm thử

```bash
flutter analyze
flutter test
```

Tài khoản mẫu: khách `0900000101` / `123456`.
