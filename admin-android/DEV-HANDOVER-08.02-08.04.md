# Bàn giao DEV Android · 08.02–08.04

## Baseline và phạm vi

- Nhánh `feat/p4-final-android`, HEAD `70243a5`. Bản tại HEAD có 39 file Android và khớp toàn bộ cây Android ở PR13 `2b780a01402aca28172fb75fa6a657f56ffda2d9`. Commit cha Backend là `0d1b22bd91f00b6bf3eb22aaefc45876386948a6`.
- Java 17.0.9, Gradle 9.5.0, AGP 9.3.3, minSdk 24 và targetSdk 35. Giữ toolchain, P2 UI và tài nguyên đang dùng. Source Backend và Flutter không thay đổi. [Hợp đồng Backend](../docs/api-contract.md) · [Inventory](../docs/week13/BACKEND-API-INVENTORY.md) · [MASTER Rev10](../docs/week13/N36_MASTER_FINAL_SPRINT_71_REV10.md)
- Release mặc định dùng `https://nhom-36-laptrinhdidong-backend-api.onrender.com/`. Giữ `DEBUG_BASE_URL` và `debug.baseUrl` cho local. Bản debug xác minh cuối dùng `http://10.0.2.2:3000/` qua biến môi trường. Release giữ HTTPS.

## Đối chiếu từng gói

| Gói | Kế thừa P2 | Thay đổi DEV |
| --- | --- | --- |
| 08.02 | Login XML, DrawerLayout, bộ trạng thái loading/lỗi/thử lại, màn chi nhánh, menu RecyclerView, adapter nhóm món, form CRUD và ViewModel | Bỏ log HTTP payload/header. Chốt phiên cho từng request. Token hết hạn, 401 và 403 tài khoản khóa đưa về login, giữ xử lý riêng cho 403 sai quyền. Xóa trạng thái chi nhánh giữa các phiên. Danh sách chi nhánh chỉ đọc và lấy scope thật. Giá là thao tác riêng của chủ chuỗi. Báo hết hàng PATCH, chỉ gửi cờ. Dialog món và giá giữ draft khi xoay. |
| 08.03 | Card đơn, bộ lọc, tìm kiếm, phân trang, luồng đổi trạng thái, giao diện bàn, ZXing, màn ca và đối soát | Danh sách đơn dùng RecyclerView/Adapter/ViewHolder thứ hai. Poll 3 giây, chặn chu kỳ chồng và hủy read khi rời màn. Chỉ lấy detail theo ID khi mở. Cảnh báo đơn mới qua tập đã thấy, không báo lại batch đầu hoặc ID đã thấy. Đổi QR và bật/tắt bàn có xác nhận. Ca làm đọc số thật, dùng scope hiện tại và gửi đúng body mở/chốt ca. |
| 08.04 | BaoCaoFragment và ba MPAndroidChart, giao diện voucher, danh sách và form nhân viên | Báo cáo lấy ID chi nhánh thực, giữ ba endpoint và ngày Việt Nam. Voucher giữ nguyên hoa/thường, timestamp có offset và null tường minh trong PUT. Nhân viên chỉ QUAN_LY, chọn chi nhánh hoạt động khi tạo/điều chuyển. Tổng quan ẩn và source được giữ lại. |

Giữ nguyên `CafeAdminApp.java`, `App.java`, `Log.java`, các DTO phản hồi menu/QR/báo cáo, bố cục chart và điều hướng gốc, `proguard-rules.pro`, Gradle wrapper và phiên bản dependency ứng dụng. Chỉ thêm JUnit cho source set test.

## API và DTO trước/sau

Đã so **47/47 khai báo Retrofit** với 59 route mount trực tiếp của Express. Baseline có 51 khai báo. Bỏ 5 route ngoài hợp đồng và thêm một PATCH. [ApiService.java](app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java)

| API | Trước | Sau |
| --- | --- | --- |
| Auth | HTTP logger debug mức BODY. Phản hồi 401 của call cũ có thể xóa phiên mới. | Không ghi body/header. Phản hồi chỉ hủy phiên của chính request. Login công khai không đính Bearer. Chỉ vai trò chủ chuỗi/quản lý vào Admin. |
| Chi nhánh | PUT cập nhật và danh sách fallback cứng | GET danh sách thực theo scope. Bỏ PUT. |
| Món | Form món gốc gửi thêm giá và nối bước lưu giá | Body món gốc giữ các trường danh mục. PUT giá chỉ gửi `gia_co_ban` để giữ cờ. PATCH `het-hang` riêng chỉ gửi `het_hang`. Giữ hai alias assignment được Backend chấp nhận. |
| Đơn | Query `chi_tiet=1`, giao diện có thể dựa vào dữ liệu chi tiết của list | GET list đọc `mon` trong trang và GET theo ID đọc `chi_tiet` cùng tùy chọn/topping. PATCH giữ trạng thái và lý do hủy. Lỗi 409 kích hoạt đọc lại. |
| Bàn | Có DELETE | PATCH tên/cờ, POST đổi QR. QR chứa hex 32 ký tự, tương thích Flutter đọc chuỗi của QR bàn. Android 24–28 xuất từng ảnh bằng trình chọn tệp, Android 29+ giữ lưu hàng loạt qua MediaStore. |
| Ca | Mở ca thiếu `chi_nhanh_id`, lịch sử gửi `limit/offset`, vài trường vắng thành 0 | Mở ca gửi `chi_nhanh_id`, `tien_dau_ca`, ghi chú tùy chọn. Chốt gửi hai khoản thực nhập. Lịch sử dùng bộ lọc ngày/trạng thái. Số vắng giữ null, chênh lệch chuyển khoản tính khi có đủ hai số và có nhãn riêng. |
| Báo cáo | ID chi nhánh lấy từ tài nguyên cứng, tổng quan gọi route chưa có | Ba route báo cáo, phạm vi theo danh sách Backend. Bỏ khai báo API tổng quan và ẩn điều hướng. |
| Voucher | `tu_ngay/den_ngay`, mã uppercase, cập nhật có thể gửi `ma/dang_bat`, có DELETE | `tu_luc/den_luc`, giữ case. PUT đủ 8 trường, gửi JSON null cho `giam_toi_da/chi_nhanh_id`. PATCH bật/tắt riêng. Bỏ DELETE. |
| Nhân viên | Gửi `vai_tro`, xóa email bằng chuỗi rỗng, reset mật khẩu, hiển thị trường ca chưa có | POST không gửi vai trò, PATCH dùng email null để xóa. Giữ thêm/sửa/điều chuyển/khóa. Số ca từ `so_ca_da_lam`. Bỏ reset và trường không có. |

## File thay đổi và CC–KT

Đường dẫn Java bên dưới tính từ `app/src/main/java/com/nhom36/cafeadmin/`.

| Phạm vi | File | Căn cứ và loại công việc |
| --- | --- | --- |
| Build và đăng nhập | `app/build.gradle`, `app/src/release/AndroidManifest.xml`, `LoginActivity.java`, `MainActivity.java`, `TokenStore.java`, `api/ApiClient.java`, `app/src/main/res/layout/activity_login.xml` | CC-03–05, 07–10. KT-03 sửa URL, log, phiên cũ và cấu hình lint. KT-04 giữ draft mật khẩu khi xoay trong bộ nhớ. |
| Transport và dữ liệu dùng chung | `api/ApiService.java`, `api/AdminModels.java`, `api/MenuModels.java`, `api/JsonBodies.java`, `ui/common/ApiErrors.java`, `BranchRepo.java`, `Net.java`, `ScreenFragment.java`, `FormDialog.java`, `Fmt.java`, `MoneyWatcher.java` trong `ui/common/` | CC-01–08, 10. KT-03 sửa API sai, null, tiền và vòng đời. KT-04 giữ draft form trong khi xoay. |
| Chi nhánh và menu | `ui/ChiNhanhFragment.java`, `ui/MenuFragment.java`, `ui/menu/MenuManageViewModel.java`, `MonManageAdapter.java`, `SimpleManageAdapter.java`, `dialog_form_mon.xml`, `item_mon_manage.xml` | CC-01, 02, 04–10. KT-01 giữ catalog và giao diện có sẵn. KT-03 scope và giá. KT-04 tách thao tác ghi giá, cờ tồn kho và lưu danh sách gán độc lập. |
| Đơn, bàn và ca | `ui/OrderFragment.java`, `ui/OrderAdapter.java`, `ui/PendingOrderAlerts.java`, `ui/BanQrFragment.java`, `ui/common/QrImage.java`, `ui/ShiftFragment.java` | CC-01–02, 04–10. KT-01 giữ màn và luồng nghiệp vụ. KT-03 sửa query, lifecycle, QR và DTO. KT-04 RecyclerView thứ hai và lưu QR từng ảnh qua trình chọn tệp trên Android 24–28. |
| Báo cáo, voucher và nhân viên | `ui/baocao/BaoCaoFragment.java`, `ui/khuyenmai/KhuyenMaiFragment.java`, `ui/nhanvien/NhanVienFragment.java`, `ui/TongQuanFragment.java` | CC-01, 03–10. KT-01 giữ chart/card/form. KT-03 sửa phạm vi, thời điểm, quyền và contract. |
| Kiểm thử | `app/src/test/java/com/nhom36/cafeadmin/api/AdminContractTest.java`, `ui/AdminInputsTest.java`, `TokenStoreTest.java` dưới test root | CC-01, 03–05, 07–10. KT-02 bổ sung kiểm thử. Test âm xác nhận lỗi parser và giữ expected khi sửa KT-03. |

KT-05 và KT-06 không áp dụng. Không mở rộng nghiệp vụ hay thêm endpoint. CC-09 được đối chiếu với INT4211 C.1, gồm hai RecyclerView, biểu đồ, scope theo vai trò, loading/error/success, xác nhận và giữ draft. Kiểm chứng các hành vi UI cuối cần thiết bị.

## Kết quả kỹ thuật

| Kiểm tra | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Route Retrofit | PASS | 47 khai báo đối chiếu 59 cặp method/path thực tế, không có route sai. |
| `assembleDebug` | PASS | Bản debug dùng URL local, xác minh chữ ký debug bằng `apksigner`. |
| `testDebugUnitTest` | 15 PASS, 0 FAIL, 0 SKIP | 9 ca Retrofit/Gson và lỗi HTTP giả lập, 2 ca role/phiên, 4 ca tiền/ngày và âm báo. |
| `lintDebug` | PASS | 0 lỗi, 202 cảnh báo. Chủ yếu là text viết trực tiếp, resource chưa dùng, style và khuyến nghị nâng dependency. |
| `assembleRelease` | PASS | R8, shrink resources, lint vital và đóng gói đạt. `aapt` xác minh package, minSdk 24, targetSdk 35 và không có cờ debuggable. |
| Ký release | BLOCKED | APK release là `app-release-unsigned.apk`. `apksigner verify` báo chưa ký. Chưa có bộ cấu hình ký release cho lượt này. |
| Runtime emulator/thiết bị và QA ghi | NOT RUN | Chờ Final Verification trên môi trường thử nghiệm. |

```powershell
cd admin-android
$env:DEBUG_BASE_URL = 'http://10.0.2.2:3000/'
.\gradlew.bat --offline --console=plain --continue :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleRelease
```

Unit test đầu bắt trường hợp `-1.000` bị chuyển thành `1000`. Đã sửa parser và chạy lại cùng expected. Lint đầu thiếu artifact cache. Sau khi tải dependency lint, lần chạy đầu báo `PropertyEscape` ở cấu hình SDK local và `HardcodedDebugMode` ở manifest release. Đã sửa hai nguyên nhân rồi chạy lại đầy đủ.

- [APK debug](app/build/outputs/apk/debug/app-debug.apk) SHA-256 `47cdc99498707ec2b0db8827c3fa381fc13a7d1f3b98d5825f816206cd170475`.
- [APK release chưa ký](app/build/outputs/apk/release/app-release-unsigned.apk) SHA-256 `7cf3d7dd8b889ca817b1bc5550146c71f9ca0bcd367a75cd86969ff0fce06a2f`.
- [Báo cáo lint](app/build/reports/lint-results-debug.html) · [Báo cáo unit test](app/build/reports/tests/testDebugUnitTest/index.html).

## Final Verification trên emulator hoặc thiết bị

- Hai vai trò, login/logout, hết hạn khi app đang mở và ở nền, 401, 403 khóa tài khoản và 403 sai quyền. Đổi tài khoản hoặc chi nhánh khi request đang chờ, xác minh view hiện tại và cache.
- Mở các form, xoay trước và trong lúc gửi. Kiểm tra state loading, empty, lỗi mạng, validation theo ô và thông báo 409. Dữ liệu draft trong bộ nhớ phục vụ xoay màn hình, không lưu qua lần hệ điều hành hủy tiến trình.
- Poll lúc đang xem đơn và khi chuyển tab/màn hình. Kiểm tra gián đoạn mạng, tìm kiếm, tải trang tiếp, đơn mới chỉ báo một lần, detail theo ID, hủy và 409 từ hai thiết bị.
- Xuất và quét QR giữa Android/Flutter, thử cả Android 24–28 và Android 29+. Kiểm tra QR cũ sau đổi và bán lại bàn đã tắt.
- Mở/chốt ca bằng quản lý, ca không có, ca của người khác, ca đã đóng, chi nhánh thay đổi, ca còn đơn và snapshot kỳ vọng.
- So chart ngày/tuần/chi nhánh với dữ liệu kiểm thử Backend, kiểm create/update voucher và chuyển toàn chuỗi, thêm/sửa/điều chuyển/khóa nhân viên.

## Giới hạn và quyết định

- Backend chỉ cho đọc liên kết tùy chọn/topping đang hiện trên menu công khai. App ghi rõ đây là cấu hình hiển thị và xác nhận khi thay toàn bộ từng danh sách. Không suy ra liên kết ẩn hoặc bị tắt.
- Giữ phạm vi ID chi nhánh/danh mục/bàn theo kiểu số nguyên Android kế thừa. Ca và đơn dùng `long` cho ID chính. Chưa xác minh dữ liệu có ID chi nhánh/danh mục/bàn vượt miền `int`.
- Source tổng quan giữ lại để xem xét sau. PUT chi nhánh, DELETE bàn/voucher và reset mật khẩu nhân viên nằm ngoài hợp đồng hiện hành. Không tự thêm chức năng thay thế.
- `admin-android/local.properties` vẫn được Git bỏ qua. Chỉ sửa dấu phân cách trong `sdk.dir` để qua Windows PropertyEscape, giữ đường dẫn SDK và các giá trị override. `.vscode/settings.json` là tệp IDE untracked xuất hiện trong lượt, không thuộc bộ thay đổi triển khai.
- Không chạy emulator, không kiểm thử ghi production và không thay đổi Backend, Flutter hay MASTER. Không stage, commit, push, merge hoặc deploy.
