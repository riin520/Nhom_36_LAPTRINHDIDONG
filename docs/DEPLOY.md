# Triển khai, chạy dự án và đóng gói release

**Cập nhật 28/12/2026 · Baseline 8d56305.** Hướng dẫn hiện hành sau tích hợp hai app. Hồ sơ triển khai [tuần 11](week11/checkpoint-week11.pdf) và [phiên bản trước đồng bộ](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/8d5630551577511dba51f5b35744157c036792c4/docs/DEPLOY.md) giữ nguyên nhánh deploy/week11 và kết quả cũ.

## 1. Kiến trúc

![Kiến trúc](week15/diagrams/kien-truc.svg)

Android Admin Java/XML/Retrofit và Flutter Client/Dart gọi Backend HTTPS. Express/Node20 kết nối PostgreSQL Supabase bằng connection pooler Session mode cổng 5432; không đặt khóa DB trong APK.

- URL: https://nhom-36-laptrinhdidong-backend-api.onrender.com
- Health: https://nhom-36-laptrinhdidong-backend-api.onrender.com/health

## 2. Backend local (Windows CMD)

Yêu cầu Node.js 20, npm, PostgreSQL/Supabase được phép truy cập. Từ gốc repo:

```cmd
cd backend
npm ci
copy .env.example .env
```

Điền DATABASE_URL và JWT_SECRET đủ mạnh, cấu hình JWT_EXPIRES_IN (mặc định dự án 12h), PORT, NODE_ENV và SUPABASE_* nếu cần. Không công khai giá trị thật. Chỉ chạy `npm run db:reset` trên DB test trống/được phép xóa; schema/seed có DROP. DB đã tồn tại dùng [migration](../backend/db/migrations/20261223-voucher-scope-topping.sql) sau sao lưu và kiểm thử.

```cmd
npm start
```

Trong CMD khác, gọi `curl http://localhost:3000/health` (đổi cổng theo .env). Kiểm thử bằng `npm test`; suite opt-in QA chỉ chạy trên DB riêng theo guard, không chạy write test với production.

## 3. Render hiện hành

| Cấu hình | Giá trị ghi nhận ngày 27/12 |
| --- | --- |
| Source | main, 8d5630551577511dba51f5b35744157c036792c4 |
| Root Directory | backend |
| Runtime | Node 20.20.2 (NODE_VERSION=20) |
| Build | npm ci |
| Start | node src/index.js |
| Health | /health |
| Env | DATABASE_URL, JWT_SECRET, các biến cần thiết (bí mật do PM quản lý) |

Log PM: build successful, API cổng 10000, kết nối CSDL thành công, service live 19:18:54 ICT ngày 27/12. Tệp [render.yaml](../render.yaml) thuộc cấu hình theo repo; cấu hình thực chạy xác nhận bằng dashboard/log, không suy từ cấu hình lịch sử trong tệp.

Khi triển khai phiên bản mới: xác minh SHA main, cấu hình/migration DB nếu cần, Manual Deploy Latest Commit, đợi log live, gọi health và smoke API. Render Free có thể cold start 50 giây trở lên; nếu HTTP 429, tránh spam nút thử lại, đợi và kiểm lại. Không kết luận deploy mới tự sửa mọi 429.

## 4. App Admin

JDK 17, Android SDK API 35, minSdk 24, Gradle Wrapper (9.5.0 tại ứng viên release). Cấu hình SDK trong local.properties hoặc môi trường máy. Từ gốc repo:

```cmd
cd admin-android
set "DEBUG_BASE_URL=https://nhom-36-laptrinhdidong-backend-api.onrender.com/"
gradlew.bat :app:assembleDebug
set "RENDER_BASE_URL=https://nhom-36-laptrinhdidong-backend-api.onrender.com/"
gradlew.bat :app:assembleRelease
```

Debug: app/build/outputs/apk/debug/app-debug.apk. Release build mặc định cho ra app/build/outputs/apk/release/app-release-unsigned.apk. Kiểm thử/lint: `gradlew.bat :app:testDebugUnitTest :app:lintDebug`.

## 5. App Client

Flutter SDK 3.47.5 là phiên bản đã dùng để đóng gói; Android SDK. Từ gốc repo:

```cmd
cd client-flutter
flutter pub get
flutter build apk --debug --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com
flutter build apk --release --no-pub --dart-define=API_BASE=https://nhom-36-laptrinhdidong-backend-api.onrender.com
```

Đầu ra build/app/outputs/flutter-apk/app-release.apk. `flutter analyze`, `flutter test` dùng để kiểm thử; 34 lint info là baseline PR20. SDK giải lại test_api 0.7.12 thay 0.7.14 và bỏ listen trong worktree đóng gói; khôi phục pubspec.lock gốc sau build, không commit thay đổi tạm.

## 6. Ký và kiểm hai APK

Build từ worktree main sạch, ghi SHA. Keystore PKCS12 do PM tạo và giữ bên ngoài repo; không tạo khóa mới nếu cần cập nhật ứng dụng đã ký. Các ví dụ Windows CMD dùng đường dẫn đã thiết lập riêng, không chứa mật khẩu. Dùng Android build-tools 36.0.0.

```cmd
set "BT=%ANDROID_HOME%\build-tools\36.0.0"
set "KS=%USERPROFILE%\.n36-release\N36-release.p12"
set "OUT=%USERPROFILE%\N36_RELEASE_PACKAGE"
```

Từ thư mục Admin:

```cmd
"%BT%\zipalign.exe" -P 16 -f 4 "app\build\outputs\apk\release\app-release-unsigned.apk" "app\build\outputs\apk\release\app-release-aligned.apk"
"%BT%\apksigner.bat" sign --ks "%KS%" --ks-key-alias n36-release --out "%OUT%\N36-Admin-release.apk" "app\build\outputs\apk\release\app-release-aligned.apk"
```

Từ thư mục Client:

```cmd
"%BT%\zipalign.exe" -P 16 -f 4 "build\app\outputs\flutter-apk\app-release.apk" "build\app\outputs\flutter-apk\app-release-aligned.apk"
"%BT%\apksigner.bat" sign --ks "%KS%" --ks-key-alias n36-release --out "%OUT%\N36-Client-release.apk" "build\app\outputs\flutter-apk\app-release-aligned.apk"
```

Kiểm chữ ký, checksum:

```cmd
"%BT%\apksigner.bat" verify --verbose --print-certs "%OUT%\N36-Admin-release.apk"
"%BT%\apksigner.bat" verify --verbose --print-certs "%OUT%\N36-Client-release.apk"
certutil -hashfile "%OUT%\N36-Admin-release.apk" SHA256
certutil -hashfile "%OUT%\N36-Client-release.apk" SHA256
```

Đối chiếu [hash release đã chốt](week15/QA-RELEASE.md#3-hai-apk-release). APK debug và release có thể khác chứng thư, không thể cài đè nếu khác chữ ký. Chỉ gỡ bản cũ khi người dùng đồng ý mất dữ liệu local, sau đó cài bản release. Kiểm tra login, QR, gọi món/đơn trên hai app; không đưa keystore hoặc .env vào gói nộp.

## 7. Xử lý lỗi và bàn giao

- Backend không kết nối DB: kiểm biến môi trường, session pooler, trạng thái Supabase; không reset DB phục vụ.
- App không kết nối: kiểm URL, Internet, health, HTTPS, log HTTP; chờ cold start/429.
- Gradle/Flutter: kiểm JDK, SDK, cấu hình và wrapper; phân biệt warning/error.
- Khi nộp: Git repo, link Render/health, hai APK ký, báo cáo PDF, video, tài khoản demo đã xác nhận, bảng phân công có chữ ký. [Hồ sơ cuối](week15/FINAL.md), [QA](week15/QA-RELEASE.md).
