# Nhóm 36 · INT4211 — Quản lý chuỗi quán cà phê – trà sữa

Đồ án cuối kỳ môn Lập trình trên các thiết bị di động, HK261. Đề tài 1: quản lý chuỗi 3–10 chi nhánh; khách gọi món tại bàn qua QR, chủ chuỗi và quản lý điều hành trên Android. Hai ứng dụng dùng chung REST API và PostgreSQL.

**Giảng viên:** Lê Ngọc Hiếu.  
**Bản sản phẩm chốt 27/12/2026:** [8d56305 (PR #21)](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/commit/8d5630551577511dba51f5b35744157c036792c4). Tài liệu tổng hợp 28/12/2026.

**Báo cáo đồ án cuối kì Nhóm 36:** [Xem báo cáo PDF](docs/bao-cao/Bao-cao-do-an-cuoi-ki-Nhom-36.pdf).

- [Backend trực tuyến](https://nhom-36-laptrinhdidong-backend-api.onrender.com) · [Health check](https://nhom-36-laptrinhdidong-backend-api.onrender.com/health)
- [Hồ sơ cuối kỳ và tiến trình tuần 8–15](docs/week15/FINAL.md) · [API 64 route](api.md) · [QA và APK release](docs/week15/QA-RELEASE.md)

## 1. Chức năng

| Admin Android | Client Flutter |
| --- | --- |
| Chủ chuỗi/quản lý phân quyền theo chi nhánh; tổng quan, thực đơn, giá theo CN, tùy chọn/topping, hết hàng | QR bàn/chi nhánh; thực đơn, ảnh, tìm món, tùy chọn và số lượng topping |
| Đơn và trạng thái, bàn/QR, mở–chốt ca, báo cáo | Giỏ, voucher, tiền mặt/chuyển khoản, theo dõi/hủy đơn hợp lệ |
| Chủ chuỗi quản trị voucher, nhân viên quản lý, chi nhánh; quản lý chỉ xem voucher đúng phạm vi | Đăng ký/đăng nhập thành viên, lịch sử, điểm và đánh giá |

Điểm nhấn: Backend tính giá thật, bảo vệ báo giá thay đổi và giao dịch tạo đơn; snapshot lưu giá/topping tại thời điểm đặt. Polling kết nối hai app theo luồng đơn. Chuyển khoản ghi nhận thủ công, không tích hợp cổng thanh toán.

## 2. Kiến trúc và cấu trúc repo

![Kiến trúc Nhóm 36](docs/week15/diagrams/kien-truc.svg)

- `backend/`: Node.js 20, Express, PostgreSQL/Supabase, JWT, bcrypt, SQL và tests.
- `admin-android/`: Java/XML, Retrofit, Gradle, biểu đồ; JDK 17, SDK 35.
- `client-flutter/`: Flutter/Dart, Android; Flutter 3.47.5 đã dùng khi build release.
- `docs/`: phân tích, CSDL, hợp đồng API, triển khai và các checkpoint.
- `postman_collection.json`, `postman/`: collection kiểm thử API.

Thiết kế cuối **20 bảng, 32 FK**: [ERD và từ điển](docs/database.md). [Use Case và quyền](docs/use-case.md). [Bộ sơ đồ PNG/SVG/DOT](docs/week15/diagrams/README.md).

## 3. Chạy dự án

Chạy từng khối từ gốc repo trong Windows CMD. [Triển khai chi tiết, migration và ký APK](docs/DEPLOY.md).

### Backend local

```cmd
cd backend
npm ci
copy .env.example .env
```

Điền DATABASE_URL, JWT_SECRET và biến môi trường cần thiết. Dùng DB thử nghiệm được cấp quyền, không commit .env. Schema/seed có DROP nên chỉ reset DB test được phép xóa; DB đang sử dụng cần migration phù hợp.

```cmd
npm start
```

Kiểm tra `http://localhost:3000/health` (theo PORT), test `npm test`. Hai app có thể gọi Render thay vì local.

### Admin Android

Cấu hình SDK trong local.properties hoặc Android Studio.

```cmd
cd admin-android
set "DEBUG_BASE_URL=https://nhom-36-laptrinhdidong-backend-api.onrender.com/"
gradlew.bat :app:assembleDebug
```

APK debug: `app/build/outputs/apk/debug/app-debug.apk`. Test: `gradlew.bat :app:testDebugUnitTest :app:lintDebug`.

### Client Flutter

```cmd
cd client-flutter
flutter pub get
flutter run --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com
```

Build debug: `flutter build apk --debug --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com`. Test: `flutter test`, `flutter analyze`.

### APK release / cài thử

Hai APK release đã build và ký từ commit sản phẩm nói trên: **N36-Admin-release.apk**, **N36-Client-release.apk**. [SHA-256 và bằng chứng](docs/week15/QA-RELEASE.md#3-hai-apk-release). [Tải hai APK và xem video thuyết minh](https://drive.google.com/drive/folders/1DCl6J6mLMiiPRYQ3Gb3x8ZrKE8cXc1yS?usp=sharing). Không gửi keystore hoặc mật khẩu. Nếu đã cài debug khác chữ ký, cần gỡ bản cũ trước khi cài release (mất dữ liệu local).

Render Free có thể khởi động chậm sau thời gian không sử dụng; nếu gặp 429, chờ rồi thử lại, không gửi liên tục.

## 4. Tài khoản demo

Tài khoản mẫu dành cho giảng viên kiểm tra đồ án. Không sử dụng thông tin đăng nhập của tài khoản cá nhân hoặc hệ thống thực tế.

| Vai trò | Số điện thoại demo | Mật khẩu demo |
| --- | --- | --- |
| Chủ chuỗi | `0900000001` | `123456` |
| Quản lý N36 Quận 1 | `0900000011` | `123456` |
| Khách thành viên | `0900000101` | `123456` |
| Khách vãng lai | Không cần đăng nhập; dùng QR bàn hợp lệ | — |


**QR bàn để thử Client:**

| Chi nhánh | Bàn / QR |
| --- | --- |
| N36 Quận 1 | Bàn 01 · [Xem QR](docs/bao-cao/qr-quan-1-ban-01.svg) |
| N36 Quận 3 | Bàn 01 · [Xem QR](docs/bao-cao/qr-quan-3-ban-01.svg) |
| N36 Thủ Đức | Bàn 01 · [Xem QR](docs/bao-cao/qr-thu-duc-ban-01.svg) |

Mở mã QR của chi nhánh cần thử, dùng Client quét mã. Có thể xem lại mã bàn đang bật trong **Bàn & QR** trên Admin.

## 5. Tiến trình và kiểm thử

| Mốc | Hồ sơ / kết quả |
| --- | --- |
| Tuần 8–9 | Khởi tạo, phân công và [chốt phân tích 08/11](docs/week9/final.pdf) |
| Tuần 10–11 | Chuẩn bị tích hợp; [checkpoint 29/11](docs/week11/checkpoint-week11.pdf), 19 bảng, 70/70 backend |
| Tuần 12 | [Báo cáo/khuyến mãi và Postman QA](docs/week12/HANDOVER.md) |
| Tuần 13 | [Final Sprint Rev10](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV10.md), gate backend local có bảo lưu |
| Tuần 14 | PR17–19: tích hợp chọn lọc, 20 bảng/64 route, sửa luồng voucher/topping/quote/giá CN |
| Tuần 15 | PR20/21; main, hai APK ký, Render live 27/12; [hồ sơ cuối](docs/week15/FINAL.md) |

Số liệu ứng viên cuối gần nhất: Backend 929 PASS/202 SKIP; Client 9/9 test, analyze 0 warning/error (34 info); Admin 32/32 unit test, lint 0 lỗi/173 cảnh báo. Các kết quả ở những ứng viên/lượt khác nhau; không phải một lần chạy full suite trên main. [Chi tiết môi trường, kiểm thử thiết bị và phần cần xác minh](docs/week15/QA-RELEASE.md).

## 6. Thành viên

| Mã | Họ tên | MSSV | Vai trò |
| --- | --- | --- | --- |
| P1 | Huỳnh Anh Tuấn | 231A290052 | Nhóm trưởng, Backend core/CSDL |
| P2 | Huỳnh Dương Gia Huy | 231A010310 | App Admin Android |
| P3 | Phạm Quang Huy | 231A290095 | App Client Flutter |
| P4 | Nguyễn Tuấn Thành | 211A290018 | Thư ký/tài liệu, Backend nghiệp vụ, QA/Deploy, tích hợp cuối; hỗ trợ Admin |

[Bảng phân công và đóng góp](phan-cong.md) (tỷ lệ cuối kỳ đã chốt 100%; bảng ký xác nhận nộp kèm) · [GitHub Contributors](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/graphs/contributors).

## 7. Tài liệu

[Đề và yêu cầu giảng viên](https://docs.google.com/document/d/1_DzxsE9_UP2vxySnHRBAB6aFAmccer2s/edit) · [Kế hoạch](PLAN.md) · [Hợp đồng API](docs/api-contract.md) · [Hướng dẫn triển khai](docs/DEPLOY.md) · [Chỉ mục cuối kỳ](docs/week15/FINAL.md). Hồ sơ lịch sử W9/W11/W12/W13 giữ nguyên để đối chiếu quá trình phát triển. Báo cáo PDF cuối lưu trong thư mục báo cáo; video và APK tại thư mục Drive liên kết phía trên.
