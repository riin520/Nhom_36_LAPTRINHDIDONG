# Hướng dẫn triển khai – Nhóm 36

**Phiên bản:** Checkpoint tuần 11.
**Ngày cập nhật:** 29/11/2026.
**Phụ trách triển khai:** P4 – Nguyễn Tuấn Thành.

## 1. Kiến trúc triển khai

- Database: PostgreSQL trên Supabase.
- Backend: Node.js / Express trên Render.
- App Admin: Android Java/XML.
- App Client: Flutter/Dart.

Hai ứng dụng sử dụng chung REST API trực tuyến.

## 2. Cơ sở dữ liệu Supabase

Các tệp SQL:

- `backend/db/schema.sql`
- `backend/db/seed.sql`

Thiết kế gồm 19 bảng và 30 khai báo khóa ngoại.

Dữ liệu demo đã xác minh tại tuần 11:

| Dữ liệu   | Số lượng |
| --------- | -------: |
| Chi nhánh |        3 |
| Món       |       32 |
| Bàn       |       30 |
| Đơn hàng  |       66 |

Backend sử dụng DATABASE_URL để kết nối PostgreSQL.

Khuyến nghị sử dụng Supabase Session Pooler,
cổng 5432, phù hợp với môi trường backend hiện tại.

Thông tin kết nối phải lấy từ Supabase Dashboard
và lưu dưới dạng biến môi trường.

Không đưa mật khẩu database vào tài liệu hoặc GitHub.

Không chạy lại schema hoặc seed trên CSDL đang hoạt động
nếu chưa kiểm tra nguy cơ mất hoặc trùng dữ liệu.

## 3. Chạy Backend local

Yêu cầu:

- Node.js 20 trở lên.
- npm.
- Kết nối Supabase hợp lệ.

Từ thư mục gốc repository:

```cmd
cd backend
npm ci
```

Nếu chưa có file `.env`:

```cmd
copy .env.example .env
```

Cấu hình DATABASE_URL và JWT_SECRET cùng các biến
cần thiết theo `.env.example`.

Không ghi đè file `.env` đang sử dụng.

Khởi động:

```cmd
npm start
```

Backend local:

http://localhost:3000

Kiểm thử:

```cmd
npm test
```

Kết quả tuần 11: 70/70 tests PASS.

## 4. Triển khai Backend trên Render

### 4.1. Thông tin dịch vụ

| Cấu hình          | Giá trị                            |
| ----------------- | ---------------------------------- |
| Service           | Nhom_36_LAPTRINHDIDONG_BACKEND_API |
| Repository        | riin520/Nhom_36_LAPTRINHDIDONG     |
| Branch            | deploy/week11                      |
| Root Directory    | backend                            |
| Runtime           | Node                               |
| Build Command     | npm ci                             |
| Start Command     | node src/index.js                  |
| Health Check Path | /health                            |
| Auto-Deploy       | Off                                |

Nhánh deploy/week11 được sử dụng cho checkpoint tuần 11.

Chỉ chuyển sang main sau khi Pull Request được
kiểm tra, merge và cấu hình Render được cập nhật.

Không xóa nhánh deploy/week11 khi Render còn sử dụng.

### 4.2. Biến môi trường

| Biến           | Giá trị hoặc hướng dẫn           |
| -------------- | -------------------------------- |
| DATABASE_URL   | Chuỗi kết nối PostgreSQL bảo mật |
| JWT_SECRET     | Secret ngẫu nhiên, đủ mạnh       |
| JWT_EXPIRES_IN | 12h                              |
| NODE_ENV       | production                       |
| NODE_VERSION   | 20                               |

Các biến SUPABASE cần thiết được cấu hình riêng
trong Render Dashboard theo môi trường hiện hành.

Không công khai giá trị secret hoặc thông tin kết nối.

Render cung cấp PORT cho backend tự động.

### 4.3. Deploy

1. Kiểm tra nhánh triển khai.
2. Kiểm tra biến môi trường.
3. Chọn Manual Deploy trên Render.
4. Theo dõi build log và runtime log.
5. Xác nhận backend khởi động và kết nối CSDL.
6. Kiểm tra endpoint /health.

### 4.4. URL trực tuyến

Base URL:

https://nhom-36-laptrinhdidong-backend-api.onrender.com

Health check:

https://nhom-36-laptrinhdidong-backend-api.onrender.com/health

Response thành công:

```json
{
  "status": "ok",
  "db": true
}
```

## 5. Build App Admin Android

Yêu cầu:

- JDK 17.
- Gradle Wrapper.
- Android SDK API 35.

Mở hoặc tạo `admin-android/local.properties`.

Cấu hình đường dẫn Android SDK trên máy cá nhân
và bổ sung:

```properties
debug.baseUrl=https://nhom-36-laptrinhdidong-backend-api.onrender.com/
```

Không commit file local.properties.

Build từ thư mục gốc repository:

```cmd
cd admin-android
gradlew.bat assembleDebug
```

APK:

`app/build/outputs/apk/debug/app-debug.apk`

Cài đặt lên thiết bị Android hoặc emulator:

```cmd
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Kết quả tuần 11:

- Build APK thành công.
- Cài đặt thành công.
- Đăng nhập tài khoản quản lý thành công.
- Hiển thị thực đơn từ Backend Render thành công.

## 6. Build App Client Flutter

Yêu cầu Flutter SDK và Android SDK.

Từ thư mục gốc repository:

```cmd
cd client-flutter
flutter pub get
flutter build apk --debug --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com
```

APK:

`build/app/outputs/flutter-apk/app-debug.apk`

Cài đặt:

```cmd
adb install -r build/app/outputs/flutter-apk/app-debug.apk
```

Kết quả tuần 11:

- Build APK thành công.
- Cài đặt thành công.
- Hiển thị thực đơn, giá và hình ảnh.
- Nhập mã QR bàn thủ công thành công.
- Xác thực Bàn 01 qua Backend Render.

## 7. Kiểm thử API sau khi triển khai

| Method | Endpoint                 | Tuần 11 |
| ------ | ------------------------ | ------- |
| GET    | /health                  | PASS    |
| POST   | /api/auth/dang-nhap      | PASS    |
| GET    | /api/menu?chi_nhanh_id=1 | PASS    |
| GET    | /api/ban/:maQr           | PASS    |

Tham chiếu:

- [Postman collection](../postman_collection.json)
- [Hợp đồng API](api-contract.md)
- [Báo cáo kiểm thử](AUDIT-W11.md)

## 8. Xử lý lỗi thường gặp

### Backend không kết nối được Supabase

- Kiểm tra DATABASE_URL.
- Kiểm tra mật khẩu và trạng thái Supabase.
- Kiểm tra cấu hình Session Pooler.
- Kiểm tra runtime log trên Render.

### Android không build được

- Kiểm tra JDK 17.
- Kiểm tra Android SDK API 35.
- Kiểm tra local.properties.
- Sử dụng Gradle Wrapper của dự án.
- Ưu tiên đường dẫn dự án không chứa ký tự đặc biệt.

### Ứng dụng không kết nối được Backend

- Kiểm tra endpoint /health.
- Kiểm tra Base URL của ứng dụng.
- Kiểm tra kết nối Internet.
- Build lại APK nếu đã thay đổi Base URL.

### Render phản hồi chậm

Render Free có thể cần thời gian khởi động lại
sau một khoảng thời gian không hoạt động.

## 9. Bảo mật và lưu ý bàn giao

- Không commit file .env.
- Không commit JWT_SECRET hoặc mật khẩu database.
- Không công khai access token.
- Không commit local.properties.
- Không commit APK hoặc thư mục build.
- Thay đổi thông tin xác thực nếu nghi ngờ đã bị lộ.
- Tài khoản và dữ liệu demo chỉ phục vụ kiểm thử.
- Chưa nghiệm thu đầy đủ bảo mật production.

## 10. Kết luận tuần 11

Backend đã triển khai thành công trên Render
và kết nối cơ sở dữ liệu Supabase.

Cả hai ứng dụng đã build và kiểm thử thành công
các chức năng cơ bản trên Android Emulator.

Chưa nghiệm thu toàn bộ nghiệp vụ end-to-end.

Tiếp tục hoàn thiện và kiểm thử trong tuần 12–15.

## 11. Gate Backend trước tích hợp và triển khai

Ứng viên W13-FINAL-07 được kiểm Node.js 20.20.2 với dependency hiện hành. Bản QA local dùng PostgreSQL 55432 và guard riêng. Postman chính chạy 18 request đọc nghiệp vụ với Newman 6.2.3. Collection ghi chỉ được bật trong cửa sổ QA đã xác minh. 07.06–07.08 chờ PM sau đợt tổng kiểm thử và nghiệm thu độc lập Backend. [Inventory](week13/BACKEND-API-INVENTORY.md) · [Evidence](week13/evidence/W13-FINAL-07-backend-qa.md)


## Rev10 — điều kiện phát hành T01

Tại 07.07, P4 xác minh đúng Supabase target, backup/đối chiếu DEFAULT, sequence và dữ liệu trước khi áp dụng riêng `backend/db/migrations/20261214-t01-order-code.sql`; không chạy schema/seed reset trên database đang dùng. Xác minh DEFAULT và dữ liệu sau migration; thực hiện deploy/smoke 07.08 khi PM duyệt. Hiện migration production, deploy và smoke đều PENDING.
