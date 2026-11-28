# Báo cáo Kiểm tra Trước khi Push — Mốc Tuần 11

## 1. Kiểm tra bí mật (A)
- `git ls-files`: không có `.env`, `*.keystore`, `*.jks`, khoá `service_role`.
- `git log --all -S"SUPABASE_SERVICE_KEY"` và `-S"postgres://"`: chỉ có placeholder trong `backend/.env.example` (không lộ khoá thật).

## 2. File loại ra & không commit (B, C)
- Đã chặn trong `.gitignore`: `node_modules/`, `.env`, `.env.*` (trừ `.env.example`), `*.keystore`, `*.jks`, `local.properties`, `build/`, `.gradle/`, `.dart_tool/`, `.idea/`, `*.apk`, `*.aab`.
- Giữ lại: `backend/package-lock.json`, `client-flutter/pubspec.lock`, `backend/.env.example`.
- Không có file > 5MB ngoài các thư mục build/cache đã ignore.

## 3. Danh sách phần sẽ commit
- `backend/`: `src/`, `db/schema.sql`, `db/seed.sql`, `test/`, `package.json`, `package-lock.json`, `.env.example`.
- `admin-android/`: mã nguồn Java/XML, `build.gradle`, `proguard-rules.pro` (không có `local.properties`, `*.jks`, `*.apk`).
- `client-flutter/`: mã nguồn `lib/`, `pubspec.yaml`, `pubspec.lock`, `android/` (không có `.dart_tool/`, `build/`).
- `docs/`, `AGENTS.MD`, `README.md`, `.gitignore`.

## 4. Vấn đề lịch sử commit (E)
- Kết quả `git log --format='%an <%ae>'`: cả 12 commit hiện tại đều đứng tên `mai anh tuan <tuanmai@student.dev>`.
- **Cách xử lý cho nhóm (không viết lại lịch sử):** từ các commit tiếp theo, mỗi thành viên cấu hình riêng trước khi commit phần của mình:
  ```powershell
  git config user.name "<Ten Thanh Vien>"
  git config user.email "<email_github_rieng>"
  ```
  và commit đúng thư mục phụ trách (`admin-android/`, `client-flutter/`, `backend/`) với thông điệp mô tả rõ việc đã làm.

## 5. Lệnh tự chạy để push lên GitHub (F)
*(Kiểm tra lại `git status` trước khi commit, rồi tự chạy lệnh dưới đây)*:
```powershell
git remote add origin https://github.com/riin520/Nhom_36_LAPTRINHDIDONG
git push -u origin main
```
*(Nếu remote `origin` đã tồn tại, dùng `git remote set-url origin https://github.com/riin520/Nhom_36_LAPTRINHDIDONG` rồi `git push -u origin main`.)*
