# App Client Flutter – Nhóm 36

Ứng dụng khách hàng thuộc hệ thống quản lý
chuỗi quán cà phê – trà sữa.

## 1. Công nghệ

- Flutter / Dart.
- REST API.
- Backend Node.js / Express.
- PostgreSQL trên Supabase.

## 2. Yêu cầu môi trường

- Flutter SDK.
- Android SDK.
- Android Emulator hoặc thiết bị Android.

Kiểm tra môi trường:

```cmd
flutter doctor
```

## 3. Cài đặt dependencies

Thực hiện trong thư mục client-flutter:

```cmd
flutter pub get
```

## 4. Cấu hình Backend

Ứng dụng sử dụng biến API_BASE thông qua dart-define.

### Backend local trên Android Emulator

http://10.0.2.2:3000

### Backend trực tuyến trên Render

https://nhom-36-laptrinhdidong-backend-api.onrender.com

Không thêm dấu gạch chéo vào cuối Base URL.

## 5. Chạy ứng dụng

```cmd
flutter run --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com
```

## 6. Build APK Debug

```cmd
flutter build apk --debug --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com
```

APK đầu ra:

`build/app/outputs/flutter-apk/app-debug.apk`

Cài đặt APK:

```cmd
adb install -r build/app/outputs/flutter-apk/app-debug.apk
```

## 7. Kết quả kiểm thử tuần 11

Ngày kiểm thử: 29/11/2026.

| Hạng mục                      | Kết quả |
| ----------------------------- | ------- |
| Cài đặt dependencies          | PASS    |
| Build APK Debug               | PASS    |
| Cài đặt trên Android Emulator | PASS    |
| Kết nối Backend Render        | PASS    |
| Hiển thị thực đơn             | PASS    |
| Hiển thị giá và hình ảnh      | PASS    |
| Nhập mã QR bàn thủ công       | PASS    |
| Xác thực Bàn 01               | PASS    |

## 8. Phạm vi cần tiếp tục nghiệm thu

- Quét QR bằng camera.
- Tuỳ chọn món và topping.
- Giỏ hàng và mã giảm giá.
- Đặt đơn qua API thật.
- Theo dõi trạng thái đơn.
- Đăng ký và đăng nhập khách hàng.
- Lịch sử đơn hàng.
- Đánh giá và tích điểm.

Kết quả tuần 11 chưa phải nghiệm thu toàn bộ ứng dụng.

## 9. Tài liệu liên quan

- [README dự án](../README.md)
- [Hợp đồng API](../docs/api-contract.md)
- [Hướng dẫn triển khai](../docs/DEPLOY.md)
- [Phân công thành viên](../phan-cong.md)
