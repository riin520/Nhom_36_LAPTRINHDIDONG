# INT4211 · Nhóm 36 · Đề 1: Quản lý chuỗi quán cà phê – trà sữa

Hệ thống gồm Backend (Node.js + Express + PostgreSQL 15 trên Supabase), App Admin (Android Java + XML) và App Client (Flutter / Dart).

## 1. Thành viên & phân công
| Thành viên | MSSV | GitHub | Vai trò |
| --- | --- | --- | --- |
| Huỳnh Anh Tuấn | 231A290052 | `1ovevibecoding` | P1 – Backend core + CSDL (`schema.sql`, `seed.sql`, auth, đơn hàng, ca làm) |
| Nguyễn Tuấn Thành | 211A290018 | *(cập nhật)* | P2 – App Admin (`admin-android`) |
| Phạm Quang Huy | 231A290095 | *(cập nhật)* | P3 – App Client (`client-flutter`) |
| Huỳnh Dương Gia Huy | 231A010310 | `riin520` | P4 – Backend báo cáo/KM/NV, deploy Render, QA |

## 2. Cấu trúc repo
- `backend/`: Express API (`src/`), CSDL (`db/schema.sql`, `db/seed.sql`), unit test (`test/`), `.env.example`
- `admin-android/`: App Android Java (`com.nhom36.cafeadmin`)
- `client-flutter/`: App Flutter (`com.nhom36.cafeclient`)
- `docs/`: Tài liệu thiết kế, hướng dẫn deploy (`DEPLOY.md`), kiểm toán (`AUDIT-W11.md`, `PRE-PUSH.md`)

## 3. Hướng dẫn chạy từng phần
- **Backend:**
  ```powershell
  cd backend
  npm install
  copy .env.example .env   # điền DATABASE_URL (Supabase Session pooler, port 5432) và JWT_SECRET
  npm run db:reset
  npm test
  node src/index.js
  ```
- **App Admin (`admin-android`):** mở bằng Android Studio → chọn Emulator/máy thật → Run (debug dùng `http://10.0.2.2:3000/`, release dùng `https://coffee-pos-system.onrender.com/`).
- **App Client (`client-flutter`):**
  ```powershell
  cd client-flutter
  flutter pub get
  flutter run --dart-define=API_BASE=http://10.0.2.2:3000
  ```

## 4. Tài khoản thử nghiệm (mật khẩu chung `123456`)
- Chủ chuỗi (`CHU_CHUOI`): `0900000001`
- Quản lý ca (`QUAN_LY`, CN 1 / 2 / 3): `0900000011`, `0900000012`, `0900000013`
- Khách hàng (`KHACH`): `0900000101`, `0900000102`

## 5. Link API & Tiến độ mốc tuần 11
- **Link API Render:** `https://coffee-pos-system.onrender.com` *(cập nhật sau khi deploy xong; Render Free ngủ sau 15 phút, gọi `/health` trước 2–3 phút)*.
- **Tiến độ thực tế:**
  - Backend: `npm test` đạt 70/70; `/health`, auth, menu, bàn, đơn hàng, ca làm đã chạy thật với Supabase.
  - App Admin: `assembleDebug` thành công; Đăng nhập + Quản lý Thực đơn chạy thật trên emulator.
  - App Client: `flutter analyze` 0 error; 2 màn hình Quét QR/Nhập mã bàn + Thực đơn đã gọi API thật.
