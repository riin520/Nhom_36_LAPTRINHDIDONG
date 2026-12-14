# N36 · Final Verification Android 08.02–08.04

## Ứng viên

- Nhánh `feat/p4-final-android`, HEAD `70243a5e92709a16808c410c9ab2ca8a89a32fcf`. Commit cha là Backend chuẩn `0d1b22bd91f00b6bf3eb22aaefc45876386948a6`.
- Giữ hồ sơ Round 1 và dùng MASTER Rev10 để đối chiếu phạm vi. Hồ sơ này xác nhận ứng viên kỹ thuật trên máy local. PM và BA/PO duyệt commit; kiểm thử thiết bị thuộc 08.07. [Hồ sơ Round 1](DEV-HANDOVER-08.02-08.04.md) · [MASTER Rev10](../docs/week13/N36_MASTER_FINAL_SPRINT_71_REV10.md) · [CC–KT](../AGENTS.MD#12-quy-trình-cckt) · [API contract](../docs/api-contract.md)
- Index trống. Diff so với `70243a5` có **32 file tracked sửa (+1.489/−1.174 dòng)** và **8 file mới đề xuất**, gồm hai hồ sơ, ba file Java dùng trong app và ba file test. `admin-android/.vscode/settings.json` là file untracked riêng của IDE. Backend và Flutter khớp commit chuẩn. `git diff --check` và kiểm whitespace trên các file mới đều đạt.

## Kết luận FV01–FV06

| ID | Kết luận | Phát hiện và xác minh |
| --- | --- | --- |
| FV01 · Phiên và chi nhánh | **FIXED** | `BranchRepo.java` và `Net.java` đã có trong diff Round 1 thực tế. Cache bây giờ ghi đúng generation lúc bắt đầu yêu cầu và kết quả cũ không thể đè cache mới. Main chỉ giữ một request xác minh phạm vi và hủy khi Activity bị hủy. Callback kiểm cả phiên, view và chi nhánh đang hiển thị. Test JVM kiểm chủ chuỗi → quản lý và chiều ngược lại, kết quả GET đến muộn và phạm vi sau điều chuyển. Backend quyết định quyền ở mỗi request. |
| FV02 · Điều chuyển nhân viên | **FIXED** | Trước sửa, ID không tìm thấy trả vị trí 0 của danh sách và PATCH luôn gửi ID tại vị trí đó. Form tải lại danh sách chi nhánh, mặc định **Giữ nguyên** và bỏ `chi_nhanh_id` khỏi PATCH khi giữ nguyên, kể cả chi nhánh hiện tại tạm nghỉ hoặc vắng trong danh sách. Chỉ chi nhánh đang hoạt động xuất hiện ở lựa chọn tạo hoặc điều chuyển. Draft dùng ID thay cho vị trí spinner. Test Retrofit kiểm body bỏ ID, email null và body điều chuyển có ID. |
| FV03 · Draft và kết quả ghi chưa xác định | **FIXED** | Sửa nhân viên và chốt ca dùng lại `showDraftForm` với khóa theo ID. Khi xoay lúc đang ghi, draft giữ trạng thái chờ trong bộ nhớ. Form bị timeout, mất kết nối hoặc 5xx yêu cầu đối chiếu dữ liệu trước khi mở lại để gửi. Menu xem lại sau ghi chưa rõ kết quả. Form hủy đơn giữ trạng thái trong lúc gửi và đọc lại danh sách sau phản hồi. Đã rà form login, menu, bàn, mở ca, voucher và nhân viên. Draft qua process death và hành vi xoay trên máy thật chưa kiểm. |
| FV04 · Gán tùy chọn/topping | **FIXED** | Với món vắng ở menu công khai, UI báo không đọc được liên kết. Khi có dữ liệu công khai, dấu chọn chỉ là gợi ý một phần. Chủ chuỗi phải bật ý định thay thế và xác nhận riêng từng loại, kể cả khi chủ động chọn danh sách rỗng. Sửa món hoặc lưu một loại giữ nguyên loại còn lại. Backend hiện chưa cung cấp danh sách liên kết đầy đủ để chỉnh tăng giảm từng mục mà bảo toàn mọi liên kết ẩn. |
| FV05 · Lifecycle, polling và scope đơn | **FIXED** | Poll 3 giây khi màn hình hoạt động, chờ batch trước hoàn tất, hủy yêu cầu đọc khi đổi bộ lọc hoặc rời view, chạy lại khi quay về. Hai GET chờ pha/đang pha thuộc cùng một lượt tải. Khi quản lý điều chuyển, Backend có thể trả đơn chi nhánh mới dù query còn dùng ID cũ. App bỏ trang hoặc chi tiết sai phạm vi, dọn UI cũ và đọc lại chi nhánh. Trang rỗng không mang ID, app đối chiếu định kỳ với GET chi nhánh. PATCH 409 hoặc kết quả chưa rõ kích hoạt đọc lại trước khi thao tác tiếp. Âm báo chỉ dùng đơn chờ pha đã xác minh, bỏ batch đầu, ghi nhớ ID trong ngữ cảnh hiện tại và giải phóng bộ phát âm khi dừng. Kiểm test logic, fixture HTTP và rà source; âm báo/lifecycle thật chờ thiết bị. |
| FV06 · Phân trang trên 200 đơn | **DEFERRED** | Endpoint giới hạn 200 hàng, sort `tao_luc DESC, id DESC`. Tab Cần xử lý giữ tối đa 200 hàng **mỗi trạng thái** và cảnh báo khi `tong` vượt số hàng tải. Tab lịch sử tiếp tục tải theo offset. Âm báo chỉ theo dõi những đơn chờ pha xuất hiện trong 200 hàng đầu của lượt đọc; một đợt vượt cửa sổ có thể bỏ sót cảnh báo. Fixture HTTP xác nhận mức trần và offset rỗng. Dữ liệu local đã nghiệm thu có 66 đơn toàn bộ, nên không mở rộng thành tính năng cuộn hàng đợi cho vòng này. Xử lý trước khi vận hành với backlog vượt trần mỗi trạng thái. |

Đối chiếu chính với [BranchRepo](app/src/main/java/com/nhom36/cafeadmin/ui/common/BranchRepo.java), [Net](app/src/main/java/com/nhom36/cafeadmin/ui/common/Net.java), [MainActivity](app/src/main/java/com/nhom36/cafeadmin/MainActivity.java), [Nhân viên](app/src/main/java/com/nhom36/cafeadmin/ui/nhanvien/NhanVienFragment.java), [Ca làm](app/src/main/java/com/nhom36/cafeadmin/ui/ShiftFragment.java), [FormDialog](app/src/main/java/com/nhom36/cafeadmin/ui/common/FormDialog.java), [Menu](app/src/main/java/com/nhom36/cafeadmin/ui/MenuFragment.java), [Đơn hàng Android](app/src/main/java/com/nhom36/cafeadmin/ui/OrderFragment.java), [Scope và phân trang Backend](../backend/src/controllers/orderController.js#L555) và [evidence dữ liệu local](../docs/week13/evidence/W13-FINAL-07-release-acceptance.md).

Round 2 sửa `MainActivity`, `AdminModels`, `JsonBodies`, `BranchRepo`, `Net`, `ScreenFragment`, `FormDialog` và các màn `ChiNhanhFragment`, `NhanVienFragment`, `ShiftFragment`, `MenuFragment`, `OrderFragment`, `BanQrFragment`, `KhuyenMaiFragment`. `MenuManageViewModel` giữ trạng thái ghi chưa rõ kết quả khi xoay. Thêm test vào hai file test hiện có của Round 1 và tạo hồ sơ Final Verification này.

## Kết quả kiểm thử

| Kiểm tra | Kết quả |
| --- | --- |
| Retrofit và Express | **47/47** khai báo method/path khớp với **59 route** mount từ source Backend chuẩn. Có 12 route dành cho luồng khách/công khai hoặc ngoài nhu cầu Android Admin này. Kiểm kê route chạy với DB thay thế để tránh kết nối. |
| `testDebugUnitTest` | **19 PASS / 0 FAIL / 0 SKIP**. Giữ đủ 15 test Round 1, thêm 4 test. Test suite DTO/Retrofit có 11 ca, session/cache 4 ca, ngày/tiền/âm báo 4 ca. |
| Fixture HTTP và DTO | **4/4 PASS** với Express và middleware của Backend hiện tại trên loopback, dùng DB adapter giả lập. Chủ chuỗi thấy hai chi nhánh fixture, quản lý thấy chi nhánh 2. GET đơn quản lý gửi chi nhánh 1 nhưng trả chi nhánh 2, `limit=201` được giới hạn 200 và `offset=201` trả trang rỗng. Gson 2.11.0 giải mã bốn body do chính controller trả. PostgreSQL thật và APK chạy trên thiết bị chưa tham gia phép thử này. |
| `assembleDebug` | **PASS**. APK ký debug hợp lệ. |
| `lintDebug` | **PASS**, **0 lỗi, 204 cảnh báo**. |
| `assembleRelease` | **PASS**. R8, shrink resources và lint vital đã chạy. APK release chưa ký và không mang cờ debuggable. |
| Ký release | **BLOCKED** với cấu hình hiện tại. `apksigner verify` xác nhận APK unsigned. Việc ký với keystore phát hành nằm ngoài lượt này. |
| PostgreSQL QA tích hợp với app, emulator và thiết bị | **NOT RUN**. Hai cluster QA có hồ sơ đã dừng. Lượt này dùng unit test và fixture HTTP local; thiết bị nằm ngoài phạm vi chạy đã giao. |

Bốn test mới gồm `lateBranchResultsStayOutOfTheNextSessionInBothDirections`, `aBranchChangeInvalidatesTheOldScreenScope`, `ordersFromANewManagerBranchCannotPopulateTheOldScope` và `employeePatchOnlySendsBranchForAnExplicitTransfer`. [TokenStoreTest](app/src/test/java/com/nhom36/cafeadmin/TokenStoreTest.java) · [AdminContractTest](app/src/test/java/com/nhom36/cafeadmin/api/AdminContractTest.java) · [Báo cáo unit test](app/build/reports/tests/testDebugUnitTest/index.html)

Chạy từ `admin-android` với JDK 17.0.9, Gradle 9.5.0 và AGP 9.3.3. Terminal báo `BUILD SUCCESSFUL` và `95 actionable tasks: 95 executed`. Các task kiểm được thực thi lại, cờ `--no-build-cache` vô hiệu cache output. Gradle dùng SDK và dependency đã có, ở chế độ offline.

```powershell
$env:DEBUG_BASE_URL = 'http://10.0.2.2:3000/'
$env:RENDER_BASE_URL = 'https://nhom-36-laptrinhdidong-backend-api.onrender.com/'
.\gradlew.bat --offline --console=plain --rerun-tasks --no-build-cache --continue :app:assembleDebug :app:testDebugUnitTest :app:lintDebug :app:assembleRelease
```

| APK | URL xác minh trong DEX | SHA-256 |
| --- | --- | --- |
| [app-debug.apk](app/build/outputs/apk/debug/app-debug.apk) | `http://10.0.2.2:3000/` | `553b3bb763a1c0d883cf0835d746b6287a82563b60ee933047c2d399472bcb23` |
| [app-release-unsigned.apk](app/build/outputs/apk/release/app-release-unsigned.apk) | `https://nhom-36-laptrinhdidong-backend-api.onrender.com/` | `ccfa6174e6af4d135dce1e821abf553a03680d2cf5aa69165e0ef6aa8ee817b9` |

Kiểm ZIP của hai APK, chữ ký và thuộc tính package `com.nhom36.cafeadmin`, minSdk 24, targetSdk 35. Debug và release chỉ có URL tương ứng trong DEX. Release dùng cấu hình mạng cấm cleartext. URL được kiểm trong artifact, không gọi Render. [Cấu hình release](app/src/release/res/xml/network_security_config.xml)

## Cảnh báo và công việc bàn giao

- **Cần lưu ý khi chạy và phát hành.** `InsecureBaseConfiguration` áp dụng cho bản debug để chạy loopback HTTP. `DataExtractionRules` ghi nhận cấu hình sao lưu Android 12+ còn dùng `allowBackup=false`. Kiểm quy trình chuyển thiết bị/khôi phục session trước phát hành. `OldTargetApi` giữ mốc 35 đã duyệt. `StaticFieldLeak` báo singleton `App`, các điểm gán context dùng application context.
- **Có thể giữ trong ứng viên.** Lint còn `HardcodedText`, `SetTextI18n`, `UnusedResources`, `Autofill`, `ButtonStyle`, `Overdraw`, `NotifyDataSetChanged`, `MissingApplicationIcon` và các cảnh báo phiên bản Gradle/dependency. Hai `SimpleDateFormat` nằm trong `ReportFragment` cũ ngoài luồng báo cáo đang điều hướng. Gradle báo tuỳ chọn AGP cũ, thuộc tính `package` dư trong manifest chính và lời gọi deprecated trong `MenuFragment`. [Lint đầy đủ](app/build/reports/lint-results-debug.html)
- **08.07 · Kiểm trên thiết bị.** Đổi tài khoản hoặc chuyển chi nhánh khi GET cũ đang chờ, token hết hạn/401/403, rotate lúc nhập và lúc đang ghi, mất mạng rồi quay lại đơn, 409 và âm báo, cảnh báo backlog, xuất/quét QR trên Android 24–28 và 29+, mở/chốt ca, chart theo ngày Việt Nam, voucher và chuyển nhân viên trên Backend QA.
- **Phát triển tùy chọn của P2.** Giữ source và layout Tổng quan/màn báo cáo cũ trong cây. Điều hướng dùng màn báo cáo đã tích hợp. Sửa chi nhánh, xóa bàn/voucher và reset mật khẩu nhân viên cần hợp đồng riêng nếu được đưa vào phạm vi sau này. Backend hiện chỉ cho gán toàn bộ và không công bố các liên kết ẩn đầy đủ qua menu công khai.
- **Phạm vi Git và dữ liệu.** Ứng viên chỉ gồm file Android theo danh sách dưới đây. So diff với Backend chuẩn, rà tên file và quét mẫu khóa riêng, JWT và chuỗi PostgreSQL có credentials trên các file đề xuất. Loại `.vscode/settings.json`, `local.properties`, cache, APK, build output và keystore. Lượt này không ghi PostgreSQL/production và không stage, commit, push, merge, deploy hoặc cập nhật MASTER.

## CC–KT

| Mã | Đối chiếu |
| --- | --- |
| CC-01 | Đối chiếu 47 khai báo Retrofit, 4 body Express và 19 unit test. |
| CC-02 | PATCH nhân viên bỏ ID khi giữ nguyên. Assignment cần ý định và xác nhận từng danh sách. Form ghi chưa rõ kết quả yêu cầu đọc lại. |
| CC-03 | Cô lập cache và callback theo phiên, hạn chế log và quét mẫu bí mật. Release dùng HTTPS. |
| CC-04 | Giữ quyền Backend, loại dữ liệu trả về sai phạm vi UI và còn kiểm thiết bị đối với điều chuyển thật. |
| CC-05 | Giữ nguyên DTO nguồn, email null tường minh và chỉ gửi ID điều chuyển khi đã chọn. |
| CC-06 | Giữ quy trình chốt ca, cập nhật trạng thái đơn, QR, voucher và nhân viên. Có hồ sơ giới hạn phân trang. |
| CC-07 | Dùng cơ chế draft, quy ước lỗi và chi nhánh nhất quán. HTTP 409 đọc lại trạng thái, 403 tài khoản khóa xử lý riêng. |
| CC-08 | Backend và Flutter khớp baseline chuẩn. So method/path, fixture và DTO; E2E hai app ở 08.07. |
| CC-09 | Đối chiếu C.1 và 08.02–08.04, gồm scope theo vai trò, hai RecyclerView, biểu đồ, trạng thái mạng và giữ draft. Xoay, âm báo và QR cần thiết bị. |
| CC-10 | Sửa ở Android. Giới hạn còn lại gồm APK chưa ký, chưa có evidence thiết bị và cửa sổ 200 đơn. |
| KT-01 | Giữ nguyên Backend P1 và phần Android P2 đã kế thừa ngoài các điểm FV. |
| KT-02 | Bổ sung bốn unit test, fixture HTTP đối chiếu Gson và xác minh build từ đầu. |
| KT-03 | Sửa lỗi đã xác định trong cache, điều chuyển, draft, assignment và vòng đời/order scope. |
| KT-04 | Hoàn thiện cơ chế giữ draft đã có cho hai form bắt buộc. |
| KT-05 | Không áp dụng. Phạm vi nghiệp vụ hiện hành đủ để xử lý FV. |
| KT-06 | Không áp dụng. Round 2 chỉ sửa và xác minh ứng viên. |

## Danh sách đề xuất stage

40 đường dẫn. Danh sách tổng hợp cả Round 1 và Round 2, tính từ gốc repo.

```text
admin-android/DEV-HANDOVER-08.02-08.04.md
admin-android/FINAL-VERIFICATION-08.02-08.04.md
admin-android/app/build.gradle
admin-android/app/src/main/java/com/nhom36/cafeadmin/LoginActivity.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/MainActivity.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/TokenStore.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/api/AdminModels.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiClient.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/api/JsonBodies.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/api/MenuModels.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/BanQrFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/ChiNhanhFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/MenuFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/OrderAdapter.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/OrderFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/PendingOrderAlerts.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/ShiftFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/TongQuanFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/baocao/BaoCaoFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/ApiErrors.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/BranchRepo.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/Fmt.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/FormDialog.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/MoneyWatcher.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/Net.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/QrImage.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/common/ScreenFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/khuyenmai/KhuyenMaiFragment.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/menu/MenuManageViewModel.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/menu/MonManageAdapter.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/menu/SimpleManageAdapter.java
admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/nhanvien/NhanVienFragment.java
admin-android/app/src/main/res/layout/activity_login.xml
admin-android/app/src/main/res/layout/dialog_form_mon.xml
admin-android/app/src/main/res/layout/item_mon_manage.xml
admin-android/app/src/release/AndroidManifest.xml
admin-android/app/src/test/java/com/nhom36/cafeadmin/TokenStoreTest.java
admin-android/app/src/test/java/com/nhom36/cafeadmin/api/AdminContractTest.java
admin-android/app/src/test/java/com/nhom36/cafeadmin/ui/AdminInputsTest.java
```
