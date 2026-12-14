# INT4211 – Nhóm 36

## Đề tài 1: Hệ thống quản lý chuỗi quán cà phê – trà sữa

Đồ án cuối kỳ môn Lập trình trên các thiết bị di động – HK261.

Hệ thống phục vụ chuỗi quán cà phê – trà sữa từ 3–10 chi nhánh, gồm ứng dụng quản trị Android và ứng dụng gọi món Flutter, sử dụng chung Backend REST API và cơ sở dữ liệu PostgreSQL.

## 1. Thành viên và phân công

| Mã  | Họ tên              | MSSV       | Vai trò chính                           |
| --- | ------------------- | ---------- | --------------------------------------- |
| P1  | Huỳnh Anh Tuấn      | 231A290052 | Backend core + CSDL                     |
| P2  | Huỳnh Dương Gia Huy | 231A010310 | App Admin Android                       |
| P3  | Phạm Quang Huy      | 231A290095 | App Client Flutter                      |
| P4  | Nguyễn Tuấn Thành   | 211A290018 | Backend nghiệp vụ + báo cáo + QA/Deploy |

Chi tiết: [Bảng phân công nhóm](phan-cong.md).

## 2. Công nghệ sử dụng

- Backend: Node.js, Express, JWT, bcrypt, PostgreSQL.
- Database: Supabase.
- Deploy Backend: Render.
- App Admin: Android Java/XML, Retrofit.
- App Client: Flutter/Dart.
- Quản lý mã nguồn: Git và GitHub.
- Kiểm thử API: Postman và backend tests.

## 3. Cấu trúc repository

- `backend/`: REST API, schema, seed và backend tests.
- `admin-android/`: Ứng dụng quản trị.
- `client-flutter/`: Ứng dụng khách hàng.
- `docs/`: Tài liệu phân tích, thiết kế và triển khai.
- `docs/week9/`: Hồ sơ checkpoint tuần 9.
- `postman_collection.json`: Postman collection.
- `PLAN.md`: Kế hoạch triển khai.
- `phan-cong.md`: Phân công thành viên.

## 4. Backend triển khai trực tuyến

Base URL:

https://nhom-36-laptrinhdidong-backend-api.onrender.com

Health check:

https://nhom-36-laptrinhdidong-backend-api.onrender.com/health

Backend sử dụng cơ sở dữ liệu Supabase.

Lưu ý: Render Free có thể cần thời gian khởi động lại sau khi không hoạt động.

## 5. Hướng dẫn chạy dự án

### 5.1. Backend local

Yêu cầu Node.js 20 và kết nối Supabase hợp lệ.

```cmd
cd backend
npm ci
copy .env.example .env
```

Cấu hình DATABASE_URL và JWT_SECRET trong file `.env`.

```cmd
npm start
```

Kiểm thử backend:

```cmd
npm test
```

Không commit file `.env` hoặc thông tin xác thực thật.

### 5.2. App Admin Android

Yêu cầu:

- JDK 17.
- Android SDK API 35.
- Android Studio hoặc Gradle Wrapper.
- Máy ảo Android hoặc thiết bị Android.

Cấu hình Android SDK trong `admin-android/local.properties`.

Bổ sung dòng sau để bản Debug kết nối Render:

```properties
debug.baseUrl=https://nhom-36-laptrinhdidong-backend-api.onrender.com/
```

Build APK trên Windows:

```cmd
cd admin-android
gradlew.bat assembleDebug
```

APK đầu ra:

`app/build/outputs/apk/debug/app-debug.apk`

### 5.3. App Client Flutter

Yêu cầu Flutter SDK và Android SDK.

```cmd
cd client-flutter
flutter pub get
flutter build apk --debug --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com
```

APK đầu ra:

`build/app/outputs/flutter-apk/app-debug.apk`

## 6. Tiến độ checkpoint

### Tuần 9 – Chốt phân tích

- Phân tích yêu cầu và phạm vi hệ thống.
- Thiết kế Use Case.
- Thiết kế CSDL và ERD.
- Lập kế hoạch và phân công dự kiến.

[Hồ sơ checkpoint tuần 9](docs/week9/final.pdf)

### Tuần 11 – Bổ sung và triển khai giữa kỳ

Kết quả kiểm thử ngày 29/11/2026:

| Hạng mục                   | Kết quả                                      |
| -------------------------- | -------------------------------------------- |
| CSDL                       | 19 bảng, 30 khai báo khóa ngoại trong schema |
| Dữ liệu demo               | 3 chi nhánh, 32 món, 30 bàn, 66 đơn hàng     |
| Backend tests              | 70/70 PASS                                   |
| Backend Render             | Đã triển khai                                |
| Health API                 | PASS                                         |
| Login API                  | PASS                                         |
| Menu API                   | PASS                                         |
| QR bàn API                 | PASS                                         |
| Admin Android              | Build và cài đặt thành công                  |
| Admin – Đăng nhập          | PASS                                         |
| Admin – Hiển thị thực đơn  | PASS                                         |
| Client Flutter             | Build và cài đặt thành công                  |
| Client – Hiển thị thực đơn | PASS                                         |
| Client – Nhập mã QR bàn    | PASS                                         |

Hai ứng dụng đã được kiểm thử trên máy ảo Android,
kết nối Backend Render và dữ liệu Supabase.

Kết quả trên chỉ xác nhận phạm vi checkpoint tuần 11,
không phải nghiệm thu toàn bộ hệ thống.

Bản tích hợp được xây dựng dựa trên source code từ PR #7
của P1, sau đó được P4 tích hợp, triển khai và kiểm thử.

### Tuần 13 – Bản chạy được

Tiếp tục hoàn thiện nghiệp vụ và kiểm thử liên thông:

- Quản lý thực đơn, đơn hàng, bàn và ca làm.
- Tuỳ chọn món, giỏ hàng và đặt đơn.
- Báo cáo, khuyến mãi và nhân viên.
- Theo dõi đơn hàng, đánh giá và tích điểm.
- Kiểm tra tính tiền phía server và phân quyền.

### Tuần 15 – Bảo vệ đồ án

Hoàn thiện sản phẩm, kiểm thử, báo cáo, video demo và slide.

## 7. Tài liệu kỹ thuật

- [Kế hoạch triển khai](PLAN.md)
- [Phân công thành viên](phan-cong.md)
- [Hợp đồng API](docs/api-contract.md)
- [Thiết kế CSDL](docs/database.md)
- [Phân tích Use Case](docs/use-case.md)
- [Hướng dẫn triển khai](docs/DEPLOY.md)

## 8. Quy ước làm việc

- Mỗi thành viên sử dụng tài khoản GitHub riêng.
- Tích hợp mã nguồn vào main thông qua Pull Request.
- Không commit mật khẩu, secret hoặc file cấu hình cá nhân.
- Không commit APK và thư mục build.
- Giá trị đơn hàng phải do backend tính toán.
- Cập nhật tài liệu khi thay đổi hợp đồng API.

## 9. Ứng viên Backend tuần 13 · QA local

Ứng viên Round 1 giai đoạn 07 có **59 API đang mount**. Hồi quy trên Node.js 20.20.2 và 24.11.1 đều đạt **920 PASS, 0 FAIL, 200 SKIP**. Newman chạy 18 request chỉ đọc nghiệp vụ trên PostgreSQL QA cô lập. Host công bố và hướng dẫn deploy ở trên thuộc checkpoint lịch sử. Trạng thái ứng viên hiện tại và cửa sổ phát hành do PM quản lý. [Inventory](docs/week13/BACKEND-API-INVENTORY.md) · [Evidence](docs/week13/evidence/W13-FINAL-07-backend-qa.md)
