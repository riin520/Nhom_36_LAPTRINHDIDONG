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

_(Kiểm tra lại `git status` trước khi commit, rồi tự chạy lệnh dưới đây)_:

```powershell
git remote add origin https://github.com/riin520/Nhom_36_LAPTRINHDIDONG
git push -u origin main
```

_(Nếu remote `origin` đã tồn tại, dùng `git remote set-url origin https://github.com/riin520/Nhom_36_LAPTRINHDIDONG` rồi `git push -u origin main`.)_

---

## Kiểm tra bổ sung trước khi bàn giao tuần 11

**Ngày:** 29/11/2026.

**Người thực hiện:** P4 – Nguyễn Tuấn Thành.

**Nhánh:** deploy/week11.

### 1. Kiểm tra tích hợp và triển khai

- [x] Tích hợp source code từ PR #7 của P1.
- [x] Giữ nguyên nhánh main trong quá trình tích hợp.
- [x] Backend local kết nối Supabase.
- [x] Backend tests: 70/70 PASS.
- [x] Backend triển khai thành công trên Render.
- [x] Kiểm thử 4 API trực tuyến.
- [x] Build và kiểm thử App Admin Android.
- [x] Build và kiểm thử App Client Flutter.
- [x] Kiểm tra file .env được Git ignore.
- [x] Loại bỏ chuỗi kết nối nhạy cảm khỏi tài liệu triển khai.
- [x] Tạo lại JWT_SECRET trên Render.

### 2. Kiểm tra trước Pull Request vào main

- [x] Hoàn thành cập nhật tài liệu tuần 11.
- [x] Đồng bộ Postman collection.
- [x] Newman: 4 requests, 10/10 assertions PASS.
- [x] Kiểm tra API từ iPhone qua mạng 5G.
- [x] Kiểm tra git diff sau khi chỉnh sửa tài liệu.
- [x] Rà soát sơ bộ thông tin nhạy cảm trong minh chứng.
- [x] Lưu 9 minh chứng kiểm thử.
- [x] Hoàn thành báo cáo DOCX và PDF.
- [x] Chuẩn bị hai APK demo ngoài repository.
- [ ] Kiểm tra các file chuẩn bị commit.
- [ ] Rà soát thông tin xác thực trong source code.
- [ ] Xác minh thông tin xác thực cũ cùng P1.
- [ ] Kiểm tra không commit .env, APK hoặc build cache.
- [ ] Commit và push nhánh deploy/week11.
- [ ] Tạo Pull Request vào main.
- [ ] Review trước khi merge.

Việc xác minh và xử lý thông tin xác thực cũ
được chuyển sang buổi làm việc tiếp theo cùng P1.

### 3. Lưu ý bảo mật

Việc xóa thông tin xác thực khỏi tài liệu hiện tại
không đồng nghĩa thông tin đó đã biến mất khỏi
lịch sử Git hoặc các Pull Request trước đó.

Cần thay đổi hoặc thu hồi thông tin xác thực
nếu xác định đã bị lộ.

Kết quả rà soát hiện tại không phải chứng nhận
an toàn bảo mật cho môi trường production.

### 4. Lưu ý triển khai

Render hiện sử dụng nhánh deploy/week11.

Không xóa nhánh này khi chưa chuyển cấu hình
triển khai sang main và kiểm thử lại thành công.
