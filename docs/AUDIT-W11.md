# Báo cáo Kiểm toán Repo — Mốc Tuần 11 (Nhóm 36)

Ngày kiểm tra: 2026-11-28 · Phạm vi: chỉ đọc & kiểm thử, không sửa code nguồn.

---

## A) Trùng lặp, ghi đè và file mồ côi

### 1. File cùng chức năng xuất hiện nhiều bản
- **Backend (`backend/src/services/`):**
  - `pricing.js`, `pricingService.js`, `quoteService.js`: cùng xử lý tính tiền / báo giá đơn hàng.
- **Admin Android (`admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/`):**
  - `ShiftFragment.java` và `ui/shift/ShiftFragment.java` (trùng chức năng ca làm).
  - `ReportFragment.java` và `ui/baocao/BaoCaoFragment.java` (cùng màn báo cáo; `BaoCaoFragment` đang là skeleton `coming_soon`).
- **Client Flutter (`client-flutter/lib/`):**
  - `models/cart_model.dart` và `models/cart_item.dart` (tách state giỏ hàng & item).
  - `state/auth_state.dart` và `stores/auth_store.dart` (tách ChangeNotifier & SharedPreferences).

### 2. Dấu hiệu viết lại gần đây trong `git log`
- `d1bdc74` (`them dang ky dang nhap form validator va luu token`): thêm mới 44 file toàn bộ khung `client-flutter/`.
- `9171a0d` (`them API dat don transaction co idempotency`): sửa lớn `backend/src/controllers/orderController.js` (+604/-118 dòng).
- `246485e` (`them engine tinh tien va 15 ca kiem thu`): viết lại `pricingService.js` (-194/+225) và thêm `pricing.js`.

---

## B) Đối chiếu Schema (`backend/db/schema.sql`) và Code (`backend/src/`)

- `backend/db/schema.sql` có đủ **19 bảng, 30 khoá ngoại** khớp `AGENTS.MD` mục 4 (`chi_nhanh`, `nguoi_dung`, `nhom_mon`, `mon`, `mon_chi_nhanh`, `nhom_tuy_chon`, `tuy_chon`, `mon_tuy_chon`, `topping`, `mon_topping`, `ban`, `ca_lam`, `ma_giam_gia`, `don_hang`, `chi_tiet_don`, `chi_tiet_don_tuy_chon`, `danh_gia`, `lich_su_diem`, `don_hang_log`).
- Các truy vấn trong `productController.js`, `productBoardController.js`, `menuController.js` khớp tên bảng và tên cột trong `schema.sql`.

---

## C) Hợp đồng API & Base URL

| Nhóm endpoint (`AGENTS.MD` mục 6) | Backend | Admin Android | Client Flutter | Ghi chú lệch / thiếu |
| --- | --- | --- | --- | --- |
| `GET /health` | Đã cài | Có gọi | Chưa | Backend lỗi kết nối DB do `.env` |
| `POST /api/auth/dang-ky`, `dang-nhap`, `GET /toi` | Đã cài | Có `dang-nhap` | Có `dang-ky`, `dang-nhap`, `toi` | Khớp |
| `GET /api/menu`, `/api/mon`, `/api/ban/:maQr` | Đã cài | Có `menu`, CRUD `mon`, `ban` | Có `menu`, `ban/:maQr` | Khớp |
| `POST /api/don-hang*`, `PATCH /api/don-hang/:id/trang-thai` | Đã cài | Có `GET /api/don-hang` | Có đặt & theo dõi đơn | Khớp |
| `GET/POST/PUT /api/nhom-mon`, `nhom-tuy-chon`, `tuy-chon`, `topping` | Đã cài | Đã cài đủ trong `MenuFragment` | — | Khớp |
| `GET/POST/PATCH /api/ca-lam*` | Đã cài | Đang lỗi compile ở `ShiftFragment` | — | Cần sửa lỗi compile Android |
| `GET /api/bao-cao/*`, `ma-giam-gia`, `nguoi-dung` | Đã cài | `BaoCaoFragment`, `KhuyenMaiFragment`, `NhanVienFragment` là skeleton | — | Chờ P4 hoàn thiện |

**Base URL đang cấu hình:**
- `admin-android/app/build.gradle`: `debug` = `http://10.0.2.2:3000/`, `release` = `https://nhom36-backend.onrender.com/` (đọc từ `RENDER_BASE_URL` / `local.properties`).
- `client-flutter/lib/api/api_service.dart`: lấy từ `--dart-define=API_BASE` (mặc định `http://10.0.2.2:3000`).

---

## D) Kết quả chạy thử thực tế

| Lệnh kiểm tra | Kết quả thật | Chi tiết |
| --- | --- | --- |
| `cd backend && npm test` | **PASS (70/70)** | `70 pass, 0 fail` (3001.85ms) |
| `GET /health` (`backend/src/app.js`) | **FAIL (HTTP 500)** | `getaddrinfo ENOENT db.flverzcbhegyzcascegx.supabase.co` — `backend/.env` đang dùng Direct connection thay vì Connection pooler Session mode (port 5432) |
| `cd client-flutter && flutter analyze` | **165 issues** | Thoát mã 1 (gồm `info` và `warning`: `unused_import`, `non_constant_identifier_names`, `dead_code`, `use_build_context_synchronously`) |
| `cd admin-android && .\gradlew.bat assembleDebug` | **FAIL** | Lỗi tại `:app:compileDebugJavaWithJavac` trong `ShiftFragment.java`, `ShiftFragmentAdapter.java`, `ShiftHistoryViewHolder.java`, `MainActivity.java:138` |

---

## E) Bảo mật

- **`.env` trong Git:** `git log --all --full-history -- "**/.env" ".env"` trả về **trống** (`.env` chưa từng bị commit).
- **`backend/db/seed.sql`:** Mật khẩu mẫu `123456` đã được băm bằng `crypt('123456', gen_salt('bf', 10))` (`pgcrypto`).

---

## F) Chấm tiến độ mốc Tuần 11 & Thứ tự ưu tiên sửa

| Hạng mục tuần 11 | Trạng thái | Ghi chú |
| --- | --- | --- |
| Backend chạy & `/health` | **Hỏng (cấu hình)** | Code chạy, test 70/70 pass, nhưng `backend/.env` sai host Supabase (Direct thay vì Pooler) |
| ≥ 3 API thật (`auth`, `menu`, `ban`...) | **Đạt** | Đã cài đủ API cốt lõi |
| App Admin (≥ 2 màn hình) | **Hỏng (compile)** | `MenuFragment`, `LoginActivity` xong, nhưng `ShiftFragment*` lỗi compile làm gãy `assembleDebug` |
| App Client (≥ 2 màn hình) | **Thiếu sạch lint** | Chạy được khung 4 tab, nhưng `flutter analyze` còn 165 issues |

### Thứ tự ưu tiên cần sửa
1. **P1 (Khẩn):** Sửa `DATABASE_URL` trong `backend/.env` sang **Supabase Connection pooler (Session mode, port 5432)** để `/health` trả `200 {"status":"ok","db":true}`.
2. **P2 (Khẩn):** Sửa lỗi compile trong `admin-android` (`ShiftFragment.java`, `ShiftFragmentAdapter.java`, `ShiftHistoryViewHolder.java`, `MainActivity.java:138`) và xoá bản trùng `ui/shift/` để `assembleDebug` pass.
3. **P3:** Dọn 165 cảnh báo/info trong `client-flutter` để `flutter analyze` sạch (0 issues).
4. **P4:** Hoàn thiện `BaoCaoFragment` (MPAndroidChart), `KhuyenMaiFragment`, `NhanVienFragment` và kiểm tra deploy Render.
