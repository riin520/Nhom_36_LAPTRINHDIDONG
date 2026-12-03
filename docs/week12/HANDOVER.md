# Bàn giao checkpoint tuần 12 · Nhóm 36 · INT4211

Ngày rà soát 03/12/2026. Phạm vi là mã nguồn và bằng chứng trong repository tại thời điểm bàn giao. Trạng thái trên nhánh riêng của từng thành viên và trạng thái dịch vụ trực tuyến hiện tại chưa được xác minh trong lượt này.

## A. Bắt đầu từ phiên bản nào

Nhóm xây dựng hệ thống quản lý chuỗi quán cà phê và trà sữa. Admin Android Java/XML gọi Backend Node.js/Express qua Retrofit để vận hành chi nhánh. Client Flutter gọi cùng Backend để quét QR, chọn món và theo dõi đơn. PostgreSQL 15 lưu dữ liệu, Supabase là môi trường dùng chung và Render chạy Backend trực tuyến. Backend quyết định giá, giảm giá, trạng thái đơn và quyền truy cập. Xem [đề INT4211](../../DoAn_CuoiKy_25DeTai_INT4211.docx), [phân tích đã chốt](../../final.docx), [phân công và mốc](../../phan-cong.md), [AGENTS.MD](../../AGENTS.MD), [README](../../README.md), [PLAN](../../PLAN.md), [use case](../use-case.md), [database](../database.md) và [API contract](../api-contract.md).

| Phiên bản | Mốc và cách sử dụng |
| --- | --- |
| Mã nguồn đang bàn giao | `feat/p4-week12` tại `785d28b`. So với `origin/main` ở lần fetch gần nhất, nhánh đi trước 3 commit, thiếu 0. Ba commit lần lượt là báo cáo `fbb3a1c`, hạ tầng kết nối kiểm thử `73557dd` và khuyến mãi `785d28b`. Bốn file QA/Postman đã được BA/PO chấp nhận đang ở working tree của P4. |
| Main tích hợp | Mốc biết gần nhất là `fc2dd31`. Sau khi PR tuần 12 được review và merge, dùng `main` mới nhất làm nền chung. Trước lúc đó, dùng nhánh hoặc commit được PM thống nhất cho việc cần API tuần 12. |
| Render | Bằng chứng triển khai gần nhất trong repo là `deploy/week11`. Tuần 12 chưa merge và chưa deploy theo trạng thái bàn giao. Khi chạy demo, ghi rõ endpoint và revision đang dùng. [Triển khai](../DEPLOY.md) · [Checkpoint tuần 11](../week11/checkpoint-week11.pdf) |

1. Trước khi phát triển, đọc hiện trạng chung ở phần B, nhiệm vụ của mình, các quyết định chưa chốt và cách phối hợp ở phần C. Mở các file được dẫn. Kiểm tra `git status --short --branch` và xem diff trước khi đồng bộ. Nếu đang có thay đổi trên nhánh cũ, bảo toàn công việc và trao đổi trước khi tích hợp. Tránh reset hoặc ghi đè thay đổi của người khác.
2. Khi chuẩn bị bắt đầu phát triển, cập nhật thông tin remote bằng `git fetch origin`, xác nhận mốc tích hợp với PM rồi tạo nhánh `feat/<ten>-<viec>` từ nền đã thống nhất. Nhánh `main` chỉ nhận thay đổi qua PR.
3. Đối chiếu cấu hình từng app trước khi chạy. Android debug dùng `DEBUG_BASE_URL` hoặc `debug.baseUrl`, Flutter dùng `--dart-define=API_BASE=...`. Trên emulator Android mặc định cả hai trỏ về `10.0.2.2:3000`. Chốt lại địa chỉ khi dùng thiết bị thật hoặc launcher chạy cổng khác. Android release cần đặt URL Render đã duyệt. URL dự phòng trong Gradle khác URL trong hướng dẫn tuần 11. [Gradle](../../admin-android/app/build.gradle#L19) · [Flutter ApiService](../../client-flutter/lib/api/api_service.dart#L22) · [Triển khai](../DEPLOY.md)
4. Dùng PostgreSQL local đã xác minh cho QA ghi dữ liệu. Lệnh chạy Backend thường nạp cấu hình ứng dụng và có thể trỏ Supabase. Đọc launcher và dùng đúng profile local đã nghiệm thu. Dùng schema và seed chuẩn trong `backend/db` khi khởi tạo một CSDL trống riêng đã được duyệt. Script `db:reset` có thao tác ghi dữ liệu. [Điểm khởi động](../../backend/src/index.js) · [Pool ứng dụng](../../backend/src/db.js) · [Script backend](../../backend/package.json) · [Quy trình QA local](evidence/W12-P4-qa-postman.md)

## B. Hiện trạng dự án

### Backend, dữ liệu và QA

| Module | Hiện trạng và căn cứ |
| --- | --- |
| Health, đăng nhập, thực đơn công khai và QR bàn | **Đã nghiệm thu** bốn request checkpoint tuần 11 và hồi quy lại tại local tuần 12. Public QR xác định bàn/chi nhánh và cờ vận hành. Luồng cần menu gọi riêng `GET /api/menu`. [Bằng chứng tuần 11](../AUDIT-W11.md) · [QA tuần 12](evidence/W12-P4-qa-postman.md) · [Controller bàn](../../backend/src/controllers/productBoardController.js#L93) |
| Quản trị thực đơn và bàn | **Đã triển khai, còn lỗi tích hợp.** Có route nhóm món, món, giá theo chi nhánh, tùy chọn, topping và quản trị bàn trong phạm vi đề. `GET /api/mon` xung đột tham số SQL khi ghép bộ lọc chi nhánh. Gán tùy chọn/topping xóa liên kết cũ trước, sau đó câu INSERT cho danh sách mới thiếu placeholder `$n`, nên có thể báo lỗi sau khi liên kết cũ đã bị xóa. Router sản phẩm yêu cầu đăng nhập cho GET nhóm món/món. Danh sách chi nhánh tổng quát chưa có route được mount. [App và routes](../../backend/src/app.js) · [Routes sản phẩm](../../backend/src/routes/products.js) · [Lọc món](../../backend/src/controllers/productController.js#L125) · [Gán tùy chọn/topping](../../backend/src/controllers/productController.js#L246) · [Routes bàn](../../backend/src/routes/boards.js) |
| Tạm tính, tạo đơn, trạng thái, điểm và đánh giá | **Đã triển khai, chưa nghiệm thu liên thông hai app.** Có engine tính tiền chung, snapshot dòng món, transaction tạo đơn, tăng lượt mã, chuyển trạng thái, theo dõi bằng UUID, điểm và kiểm tra quyền đánh giá. Unit tests bao phủ tính tiền và chuyển trạng thái. Cần kịch bản thực tạo đơn, retry, đua lượt cuối, hoàn tất và cộng điểm. [Đơn hàng](../../backend/src/controllers/orderController.js) · [Pricing](../../backend/src/services/pricing.js) · [Tests tính tiền](../../backend/test/pricing.test.js) · [Tests trạng thái](../../backend/test/orderState.test.js) · [Đánh giá](../../backend/src/controllers/reviewController.js) |
| Ca làm | **Có API và lỗi xác định từ source.** Chốt ca lấy tiền mặt thực tế bằng số kỳ vọng, chuyển khoản thực tế bằng tổng đã ghi nhận, chênh lệch bằng 0. Chưa dùng giá trị thực nhập. Truy vấn chốt ca khóa theo ID và thiếu đối chiếu chi nhánh của bản ghi với quản lý. Ca hiện tại dựa trên chi nhánh JWT, gây vướng cho chủ chuỗi chọn chi nhánh. [Routes ca](../../backend/src/routes/caLam.js) · [Ca hiện tại](../../backend/src/controllers/caLamController.js#L78) · [Chốt ca](../../backend/src/controllers/caLamController.js#L138) |
| Báo cáo | **Backend đã nghiệm thu local.** Doanh thu theo ngày, tuần, chi nhánh, top 10 món và giờ cao điểm. Giờ Việt Nam, tuần bắt đầu thứ Hai, ngày/tuần `YYYY-MM-DD`, chỉ đơn hoàn tất, phân quyền theo chi nhánh. HTTP trước sửa 51/65 PASS, sau sửa 65/65 PASS. 81/81 automated tests, 0 skip tại mốc báo cáo. Bằng chứng ghi rõ ca dùng fixture và ca dữ liệu thật. [Controller](../../backend/src/controllers/reportController.js) · [Bằng chứng](evidence/W12-P4-report-api.md) |
| Quản trị khuyến mãi | **Backend đã nghiệm thu local.** GET, POST, PUT, PATCH bật/tắt dành cho chủ chuỗi. Có hai loại giảm, phạm vi chi nhánh, thời hạn, lượt dùng, mã bất biến và trạng thái bật/tắt. API kiểm tra mã công khai tiếp tục dùng engine hiện tại. 22 HTTP mock tests, 8 adapter mock tests và 11/11 PostgreSQL integration tests. Kết quả kiểm chứng trùng mã đồng thời, FK/rollback, khóa dòng, timestamp và tiền đơn lịch sử. Giới hạn giao thoa với tạo đơn ở P1-02. [Routes](../../backend/src/routes/vouchers.js) · [Controller quản trị](../../backend/src/controllers/voucherAdminController.js) · [Controller kiểm tra mã công khai](../../backend/src/controllers/voucherController.js) · [Bằng chứng](evidence/W12-P4-voucher-api.md) |
| Nhân viên | **Chưa triển khai API quản trị.** Schema đã có tài khoản, vai trò, chi nhánh, trạng thái khóa và tham chiếu người mở ca. Middleware xác thực yêu cầu và kiểm tra khóa. Chưa có route/controller quản trị nhân viên được mount, chưa trả số ca theo yêu cầu. [Schema](../../backend/db/schema.sql) · [Middleware](../../backend/src/middleware/auth.js) · [App](../../backend/src/app.js) |
| Dữ liệu và bảo vệ test | **Đã có schema, seed và hạ tầng đã nghiệm thu.** Schema chuẩn gồm 19 bảng. Seed có 3 chi nhánh, 32 món, 10 bàn/chi nhánh và 66 đơn rải 14 ngày. Guard kiểm tra cả cấu hình và danh tính PostgreSQL local trước khi cấp kết nối. Adapter đưa kết nối đã xác minh vào app test. Snapshot trước/sau các lượt fixture khuyến mãi trùng khớp, 3 mã seed và 66 đơn giữ nguyên. [Schema](../../backend/db/schema.sql) · [Seed](../../backend/db/seed.sql) · [Guard](../../backend/test/support/testDatabase.js) · [Adapter](../../backend/test/support/integrationDatabase.js) · [Bằng chứng khuyến mãi](evidence/W12-P4-voucher-api.md) |
| Automated tests và Postman | **Đã nghiệm thu phạm vi tuần 12.** 144/144 ca duy nhất đạt qua các lượt riêng, gồm 127 mặc định với 17 skip, 6 fixture SQL báo cáo chạy đọc riêng và 11 integration khuyến mãi chạy riêng. QA HTTP local đạt 12 endpoint, 26/26 request, 67/67 assertion. Nhóm đọc đạt 18/18 và 51/51 assertion. Nhóm luồng ghi đạt 8/8 và 16/16 assertion, gồm 6 thao tác ghi và 2 kiểm tra mã chỉ đọc. Bốn request hồi quy tuần 11 đạt 14/14 assertion trong lượt QA tuần 12, checkpoint trực tuyến tuần 11 ghi 10/10. Snapshot sạch sau QA. [Automated và SQL](evidence/W12-P4-voucher-api.md) · [QA Postman](evidence/W12-P4-qa-postman.md) · [Collection đọc](../../postman_collection.json) · [Collection ghi local](../../postman/week12-voucher-write.postman_collection.json) · [Launcher local](../../backend/scripts/qa-postman-local.js) |

### Hai ứng dụng

| Module | Luồng thực tế, giới hạn và bằng chứng |
| --- | --- |
| Android đăng nhập và Menu | **Đã có bằng chứng checkpoint tuần 11.** Đăng nhập, lưu token, xử lý 401 và menu chạy trên emulator ở mốc đó. Menu hiện gọi API thật, có RecyclerView/Adapter và form quản trị. Độ bao phủ CRUD, lưu khi xoay, tổ hợp bộ lọc, hai vai trò và build ở revision tuần 12 cần kiểm tra. [Checkpoint](../week11/checkpoint-week11.pdf) · [LoginActivity](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/LoginActivity.java) · [MenuFragment](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/MenuFragment.java) |
| Android đơn, bàn, ca | **Có một phần và có lỗi tương thích.** Drawer mở màn thật. Đơn hàng gọi một lần rồi hiển thị số lượng, thiếu danh sách, polling, âm báo và chuyển trạng thái. Backend trả envelope `don_hang, tong, limit, offset` trong khi Retrofit khai báo danh sách trực tiếp. Màn bàn gọi danh sách và đếm, CRUD và QR còn thiếu. Màn ca là placeholder, khai báo Retrofit mở/chốt ca chưa đúng contract. [Điều hướng](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/MainActivity.java) · [Retrofit](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java) · [Envelope đơn](../../backend/src/controllers/orderController.js#L532) |
| Android báo cáo, khuyến mãi, nhân viên | **Placeholder trong điều hướng hiện hành.** Drawer mở `BaoCaoFragment`, `KhuyenMaiFragment` và `NhanVienFragment`. Có `ReportFragment` cũ gọi doanh thu theo ngày, Drawer hiện không điều hướng tới lớp này. Chưa có bằng chứng biểu đồ báo cáo, CRUD khuyến mãi hay quản trị nhân viên từ Android. [Báo cáo hiện hành](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/baocao/BaoCaoFragment.java) · [Báo cáo cũ](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/ReportFragment.java) · [Khuyến mãi](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/khuyenmai/KhuyenMaiFragment.java) · [Nhân viên](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/nhanvien/NhanVienFragment.java) |
| Flutter thực đơn và xác định bàn | **Đã có bằng chứng tuần 11** cho menu và nhập QR thủ công. Menu gọi API công khai, có ảnh URL và trạng thái tải/lỗi. Camera, liên kết chọn tùy chọn, truyền ID bàn vào giỏ và chặn tại chi nhánh tạm nghỉ/chưa mở ca chưa hoàn chỉnh. [Menu](../../client-flutter/lib/screens/menu_screen.dart) · [QR](../../client-flutter/lib/screens/qr_scanner_screen.dart) · [Trạng thái bàn](../../client-flutter/lib/provider/table_provider.dart) |
| Flutter giỏ, mã và đặt đơn | **Có giao diện và giỏ local, chưa đặt đơn thật.** `CartModel` chưa đăng ký ở root, màn giỏ tự tạo nhiều instance, có chỗ lại đọc qua Provider. Luồng thiếu gọi tạm tính/kiểm mã, đang truyền ID bàn rỗng và tạo mã thời gian thay UUID. Nhánh đặt đơn hiện xóa giỏ nội bộ. [Provider gốc](../../client-flutter/lib/main.dart) · [CartScreen](../../client-flutter/lib/screens/cart_screen.dart) · [CartModel](../../client-flutter/lib/models/cart_model.dart) |
| Flutter theo dõi, tài khoản, lịch sử, đánh giá | **Có một phần, chưa xác minh luồng hoàn chỉnh.** Đăng nhập/đăng ký, lưu token, hồ sơ, điểm, lịch sử có lời gọi API. Màn theo dõi có polling 5 giây và hủy qua mã client, nhưng màn đang dùng số điện thoại làm mã và khóa khách vãng lai ở đầu vào. Đánh giá còn dựng tên và ID món từ đơn, thao tác xác nhận chỉ tải lại hồ sơ; phần lịch sử điểm còn thiếu. [Home](../../client-flutter/lib/screens/home_screen.dart) · [Theo dõi](../../client-flutter/lib/screens/order_track_screen.dart) · [AuthState](../../client-flutter/lib/state/auth_state.dart) · [Lịch sử](../../client-flutter/lib/screens/lich_su_don_screen.dart) |

### Đối chiếu yêu cầu giảng viên

- **Backend** đã có Express REST, JWT, bcrypt, truy vấn tham số hóa, transaction, 19 bảng, schema/seed, health và hợp đồng API. Cần kiểm chứng phân quyền chốt ca, chính sách sửa danh mục dùng chung và tích hợp hai app với số tiền do máy chủ tính. Mặc định ứng dụng là JWT 12 giờ trong khi cấu hình Render trong repo ghi 7 ngày. Giá trị đang sử dụng ở dịch vụ trực tuyến chưa xác minh. [Đề INT4211](../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Auth](../../backend/src/middleware/auth.js#L5) · [Render](../../render.yaml)
- **Admin** có Java/XML, Retrofit, cấu hình minSdk 24, phân menu theo vai trò và Adapter quản lý thực đơn. Cần chứng minh tối thiểu sáu màn hình thực dùng được, hai danh sách RecyclerView có Adapter/ViewHolder, xoay màn hình giữ form, xác nhận xóa, ba trạng thái tải/dữ liệu/lỗi, quản lý đơn chạy polling 3 giây và âm báo, QR và chốt ca, biểu đồ MPAndroidChart. [Yêu cầu dự án](../../AGENTS.MD) · [Cấu hình Android](../../admin-android/app/build.gradle) · [Điều hướng](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/MainActivity.java)
- **Client** có Flutter, điều hướng, lưu phiên, menu và ảnh. Cần chứng minh tối thiểu sáu màn hình dùng được, hai `ListView.builder` có dữ liệu API, form, trả kết quả điều hướng, trạng thái mạng, xác nhận và hoàn tác khi xóa, quét camera, theo dõi 5 giây và `flutter analyze` ở revision sẽ bàn giao. Kịch bản trọng tâm của đồ án là quét bàn → chọn món → gửi đơn → Android nhận/xử lý → Flutter thấy trạng thái, kèm gửi thử trường giá sai và đối chiếu tiền thật. [Yêu cầu dự án](../../AGENTS.MD) · [Kế hoạch](../../phan-cong.md) · [Client](../../client-flutter/lib/main.dart)

## C. Công việc theo thành viên

Thứ tự dưới đây ưu tiên các điểm chặn demo và phần còn thiếu của checkpoint tuần 12. Tuần 13 là mốc bản chạy được, tuần 14 đóng băng và tuần 15 bảo vệ theo kế hoạch. Lịch thực hiện và thứ tự PR cụ thể cần nhóm xác nhận. [Phân công](../../phan-cong.md) · [Kế hoạch](../../PLAN.md)

### P1 — Huỳnh Anh Tuấn · Backend core

#### P1-01 · Chốt ca đúng số tiền và chi nhánh · Ưu tiên 1, tồn tuần 12

- **Hiện trạng** Có transaction, khóa ca và kiểm đơn chưa kết thúc. Chốt ca bỏ qua tiền mặt/chuyển khoản thực nhập và ghi chú gửi vào, đồng thời thiếu kiểm tra chi nhánh của ca đã khóa. `hienTai` chỉ dùng chi nhánh JWT. Route mở/chốt hiện dành cho quản lý. [Controller ca](../../backend/src/controllers/caLamController.js#L138) · [Routes](../../backend/src/routes/caLam.js)
- **Việc và phạm vi** Sửa Backend ca và test chuyên biệt. Kiểm quyền trên bản ghi ca, xác nhận đầu vào theo contract đã thống nhất, ghi thực nhập và chênh lệch. Giữ khóa chung với transaction đơn, chỉ cộng đơn hoàn tất, giữ ràng buộc mỗi chi nhánh/người chỉ một ca mở.
- **Phụ thuộc** P2 nhận hợp đồng chốt ca và lỗi còn đơn. PM/BA/PO chốt quyền mở/chốt của chủ chuỗi và cách chủ chuỗi chọn chi nhánh xem ca hiện tại.
- **Nghiệm thu** PostgreSQL local qua guard cho thấy quản lý khác chi nhánh nhận 403, chốt ca có đơn đang xử lý nhận 409 kèm mã đơn, chốt lặp nhận 409. So sánh tổng ca với SQL đọc độc lập cho chênh lệch âm/dương, ít nhất một ca có chuyển khoản thực nhập khác tổng giao dịch và một đơn hủy bị loại. Ghi request/response đã bỏ thông tin bí mật.

#### P1-02 · Khép kín transaction tạo đơn và trạng thái · Ưu tiên 2, tồn tuần 12

- **Hiện trạng** Backend khóa ca, đọc giá thật, ghi đơn và đơn chi tiết/snapshot/log, tăng `da_dung` có điều kiện rồi commit. Kiểm ca đứng trước tìm đơn theo `ma_client` nên cần xác minh retry sau khi ca đóng hoặc bàn đổi trạng thái. State machine và điểm có trong source. Integration khuyến mãi kiểm chứng PUT tranh chấp với câu SQL tăng lượt, toàn bộ luồng tạo đơn còn cần kiểm thử. Một đơn đang xử lý có thể dùng cấu hình khuyến mãi đã đọc trước cập nhật nếu vẫn qua kiểm tra cuối transaction về bật/tắt, thời gian và lượt. [Tạo đơn](../../backend/src/controllers/orderController.js#L183) · [Tăng lượt](../../backend/src/controllers/orderController.js#L307) · [Đổi trạng thái](../../backend/src/controllers/orderController.js#L541) · [Bằng chứng khuyến mãi](evidence/W12-P4-voucher-api.md)
- **Việc và phạm vi** Dùng engine hiện hành cho tạm tính, kiểm mã và tạo đơn. Bổ sung test transaction tạo đơn thật gồm giá client bị bỏ qua, request lặp, đua lượt cuối với request tạo đơn, rollback giữa chừng và các bước trạng thái. Xác minh quy tắc retry quanh chốt ca và trình BA/PO nếu cần thay đổi. Giữ API báo cáo/quản trị khuyến mãi đã nghiệm thu, tiền nguyên đồng, khóa và snapshot lịch sử.
- **Phụ thuộc** P2 dùng hàng đợi và đổi trạng thái, P3 dùng tạm tính/tạo đơn/theo dõi, P4 chuẩn bị local fixture và review tác động khuyến mãi. Thay đổi contract, schema hoặc nghiệp vụ giao thoa cần thống nhất trước.
- **Nghiệm thu** Có bằng chứng SQL/HTTP local đã che dữ liệu bí mật. Cùng UUID tạo tối đa một đơn, hai request đua lượt cuối chỉ dùng được đúng số lượt còn lại, lỗi rollback không để lại dòng đơn/log/lượt tăng, trả tiền thật khi gửi giá giả. Kiểm quyền quản lý A/B, chuyển bước sai, hủy và điểm chỉ cộng một lần.

#### P1-03 · Ổn định API thực đơn, chi nhánh và QR · Ưu tiên 3, tồn tuần 12 trước tích hợp tuần 13

- **Hiện trạng** `monGet` ghép JOIN dùng `$1` với danh sách điều kiện cũng bắt đầu `$1`. Hai API gán tùy chọn/topping thiếu placeholder `$n` và tách thao tác xóa/thêm liên kết. Kiểm tra quyền ghi món/tùy chọn chung có chỗ so chi nhánh JWT với chính nó. Public QR và menu đã hoạt động nhưng có hình dạng riêng. API danh sách chi nhánh tổng quát chưa được mount. [Lọc món](../../backend/src/controllers/productController.js#L125) · [Gán tùy chọn](../../backend/src/controllers/productController.js#L265) · [Gán topping](../../backend/src/controllers/productController.js#L301) · [Routes sản phẩm](../../backend/src/routes/products.js) · [Controller QR](../../backend/src/controllers/productBoardController.js#L93) · [App](../../backend/src/app.js)
- **Việc và phạm vi** Sửa tham số hóa, bảo đảm thay liên kết tùy chọn/topping nguyên tử và kiểm tra phạm vi tài nguyên trong phần Backend danh mục/bàn đã thống nhất. Giữ API menu công khai dành cho Flutter. Cùng BA/PO chốt quyền đọc danh mục, quyền sửa mục dùng chung và nguồn danh sách chi nhánh cho Admin. Duy trì trả QR cho đúng bàn, quyền đổi QR và các cờ vận hành.
- **Phụ thuộc** P2 cung cấp request thực dùng từ form/menu. P3 xác nhận cần ID bàn, chi nhánh và trạng thái bán hàng. P4 cập nhật contract nếu nhóm duyệt thay đổi.
- **Nghiệm thu** Kiểm thử bộ lọc tổ hợp `chi_nhanh_id + nhom_mon_id + q`, vai trò và thay đổi giá chéo chi nhánh. Gán tùy chọn/topping thành công, nếu lỗi giữa chừng vẫn giữ liên kết cũ. Minh họa hai chi nhánh có món/giá khác nhau, QR hợp lệ/sai/đã đổi, bàn dừng sử dụng và chi nhánh tạm nghỉ. Cung cấp kết quả HTTP local.

#### P1-04 · Xác minh lịch sử, điểm và đánh giá · Ưu tiên 4, tuần 13

- **Hiện trạng** Có API khách xem lịch sử/điểm, kiểm đơn thuộc khách, hoàn tất, có món trong đơn và đánh giá duy nhất. Nghiệp vụ điểm chạy khi hoàn tất. Chưa có bằng chứng luồng này nối từ cả hai app. [Routes khách](../../backend/src/routes/guest.js) · [Review controller](../../backend/src/controllers/reviewController.js) · [Trạng thái đơn](../../backend/src/controllers/orderController.js#L541)
- **Việc và phạm vi** Xác nhận cấu trúc chi tiết đơn, lịch sử điểm và thông tin món để P3 dùng trực tiếp. Bổ sung hồi quy quyền sở hữu, trùng đánh giá và cập nhật điểm trong transaction. Giữ điểm `floor(thanh_tien/10000)`, quyền riêng tư và snapshot.
- **Phụ thuộc** P3 xác nhận DTO và nghiệm thu cùng P2 qua một đơn thật.
- **Nghiệm thu** Khách xem đúng đơn và điểm của mình, từ chối truy cập đơn người khác, từ chối đánh giá sai món hoặc chưa hoàn tất, trùng trả 409. Bằng chứng local gồm lịch sử, điểm và một đánh giá thật đã dọn fixture.

### P2 — Huỳnh Dương Gia Huy · Admin Android

#### P2-01 · Chốt Menu quản trị, phân quyền và cấu hình chạy · Ưu tiên 1, tồn tuần 12

- **Hiện trạng** `MenuFragment` gọi Retrofit thật, dùng `MonManageAdapter` và `SimpleManageAdapter`, có form nhóm/món/tùy chọn/topping và gán cùng giá theo chi nhánh. `MenuManageViewModel` có trạng thái form. Drawer chia chức năng theo vai trò và chọn chi nhánh từ resource tĩnh. Debug logger mức BODY có thể ghi thông tin xác thực. [MenuFragment](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/MenuFragment.java) · [ViewModel](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/menu/MenuManageViewModel.java) · [Điều hướng](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/MainActivity.java#L203) · [ApiClient](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiClient.java#L25)
- **Việc và phạm vi** Tận dụng Fragment/Adapter/ViewModel. Kiểm lại CRUD, hết hàng, lỗi mạng, lỗi theo trường và quyền theo chi nhánh. Kiểm giữ giá trị khi xoay thiết bị, xác nhận trước xóa và giảm hoặc che thông tin đăng nhập/token trong log. Đặt base URL đúng môi trường, giữ token và xử lý 401.
- **Phụ thuộc** P1-03 cung cấp tổ hợp bộ lọc và quy tắc quyền. PM xác nhận nguồn chi nhánh và URL dùng trong demo.
- **Nghiệm thu** Build APK debug, kiểm trên emulator với chủ chuỗi và quản lý hai chi nhánh, ảnh/video form khi xoay, xác nhận xóa, trạng thái lỗi/thử lại và hai RecyclerView có dữ liệu. Dùng log đã lọc thông tin xác thực.

#### P2-02 · Hàng đợi đơn thật, polling và xử lý đơn · Ưu tiên 2, tồn tuần 12 sang tuần 13

- **Hiện trạng** `OrderFragment` gọi GET một lần và hiển thị số lượng. Retrofit cần đổi từ danh sách trực tiếp sang envelope `don_hang, tong, limit, offset`. Chọn tất cả chi nhánh cần bỏ tham số thay vì tạo ID mặc định 0. Chưa có màn chi tiết, đổi trạng thái hoặc âm báo trong luồng hiện hành. [OrderFragment](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/OrderFragment.java) · [ApiService](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java) · [Backend](../../backend/src/controllers/orderController.js#L532)
- **Việc và phạm vi** Nối DTO phân trang và bộ lọc, tạo danh sách/chi tiết, nối PATCH trạng thái và lý do hủy, polling khoảng 3 giây gắn vòng đời view, chống gọi chồng và báo âm một lần cho đơn mới. Giữ quyền chi nhánh do Backend kiểm, xử lý 401/403/409 và lỗi mạng.
- **Phụ thuộc** P1-02 chốt hợp đồng và state machine. P3-03 tạo đơn thật và P3-04 theo dõi để demo cùng.
- **Nghiệm thu** Video local ghi Flutter tạo đơn, Android thấy đơn trong nhịp polling và xử lý các bước hợp lệ, âm báo một lần, rời màn dừng polling. Thử quản lý sai chi nhánh, 409 và giữ danh sách có thể tải lại.

#### P2-03 · Quản lý bàn và QR · Ưu tiên 3, tuần 13

- **Hiện trạng** `BanQrFragment` gọi danh sách bàn rồi đếm. API có danh sách/tạo/cập nhật/đổi QR. ZXing đã có trong build, luồng tạo và xuất QR chưa nối. [BanQrFragment](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/BanQrFragment.java) · [Routes bàn](../../backend/src/routes/boards.js) · [Gradle](../../admin-android/app/build.gradle)
- **Việc và phạm vi** Thêm danh sách, form bàn, trạng thái và thao tác đổi QR theo contract. Tạo ảnh từ `ma_qr` do Backend cấp, cho hiển thị/xuất phục vụ in. Khi cần chọn chi nhánh, dùng lựa chọn rõ ràng và gửi đúng ID.
- **Phụ thuộc** P1-03 xác nhận scope và payload. P3-01 quét mã thật.
- **Nghiệm thu** Cùng Flutter quét ảnh xuất, đúng chi nhánh/bàn, quản lý khác chi nhánh bị từ chối, QR cũ bị từ chối sau khi đổi. Bằng chứng gồm ảnh QR fixture và video, dữ liệu dọn tại local.

#### P2-04 · Tích hợp màn ca làm · Ưu tiên 4, tuần 13 sau P1-01

- **Hiện trạng** `ShiftFragment` là placeholder. Retrofit mở ca gửi body số, chốt ca khai báo PUT sai đường dẫn và hai `@Body`. Backend hiện dùng PATCH theo ID với một JSON body. [ShiftFragment](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/ShiftFragment.java) · [Retrofit](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java) · [Routes ca](../../backend/src/routes/caLam.js)
- **Việc và phạm vi** Nối ca hiện tại, mở, chốt và lịch sử. Tạo DTO cho số tiền đầu ca, tiền thực nhập, chênh lệch và lỗi còn đơn. Hiển thị rõ kỳ vọng, thực nhập và chênh lệch, giữ tiền kiểu nguyên đồng, nhập chuyển khoản theo ghi nhận thủ công.
- **Phụ thuộc** P1-01 ổn định Backend và quyền vai trò. P4 phối hợp giao diện, điều hướng và bản build chung cho các màn P4, giữ phạm vi các màn riêng.
- **Nghiệm thu** Chạy mở ca → xử lý đơn → chốt ca → xem lịch sử, hiển thị chênh lệch từ response và mã đơn chưa kết thúc. Ghi ảnh test lỗi, thành công và quản lý sai phạm vi.

### P3 — Phạm Quang Huy · Client Flutter

#### P3-01 · Xác định bàn và quét QR camera · Ưu tiên 1, tồn tuần 12 cho ngữ cảnh bàn, camera tuần 13

- **Hiện trạng** Màn nhập QR thủ công gọi REST, có package scanner nhưng chưa nối camera. Provider lưu mã QR, số bàn hiển thị, chi nhánh và trạng thái, chưa giữ `id` của bàn. Màn QR có fallback chi nhánh 1. Backend trả cờ hoạt động và ca mở. [Màn QR](../../client-flutter/lib/screens/qr_scanner_screen.dart) · [TableProvider](../../client-flutter/lib/provider/table_provider.dart) · [Backend QR](../../backend/src/controllers/productBoardController.js#L93)
- **Việc và phạm vi** Lưu ID bàn hợp lệ từ response cùng chi nhánh và trạng thái. Tránh cho đặt khi bàn dừng, chi nhánh tạm nghỉ hoặc chưa mở ca; giữ nhập tay. Nối camera, xử lý quyền, tránh scan lặp và trả kết quả để menu cập nhật.
- **Phụ thuộc** P1-03 xác nhận payload. P2-03 cấp QR sinh từ mã Backend.
- **Nghiệm thu** Quét bằng camera thiết bị thật, thử từ chối quyền và nhập tay, QR sai/bàn dừng/chi nhánh tạm nghỉ/chưa mở ca, chuyển giữa hai chi nhánh và thấy đúng menu. Ghi video đã che thông tin nhạy cảm.

#### P3-02 · Nối chi tiết món, tùy chọn và giỏ dùng chung · Ưu tiên 2, tồn tuần 12

- **Hiện trạng** Menu tải thật nhưng chưa nối tới `ItemOptionsScreen` và giỏ. Màn tùy chọn còn placeholder. `CartModel` chưa có Provider gốc, cart được tạo ở nhiều chỗ và gộp theo món, chưa phân biệt lựa chọn. [Menu](../../client-flutter/lib/screens/menu_screen.dart) · [Tùy chọn](../../client-flutter/lib/screens/item_options_screen.dart) · [CartModel](../../client-flutter/lib/models/cart_model.dart) · [Provider gốc](../../client-flutter/lib/main.dart)
- **Việc và phạm vi** Dùng một CartModel theo ngữ cảnh bàn, định danh dòng theo món và bộ lựa chọn, nối màn chi tiết với dữ liệu từ menu. Kiểm nhóm bắt buộc, nhóm chọn nhiều, số lượng, topping và món hết. Xử lý đổi bàn/chi nhánh, tìm món trong menu đã tải, xác nhận và hoàn tác khi xóa. Giữ trạng thái giao diện, gửi ID lựa chọn cho Backend.
- **Phụ thuộc** P1-03 và P1-02 xác nhận hình dạng menu và quote.
- **Nghiệm thu** Chọn hai biến thể cùng món, sửa số lượng, xoay/điều hướng lại vẫn thấy giỏ tương ứng, thử chọn thiếu bắt buộc và món hết, xóa rồi hoàn tác. Ghi test widget hoặc video và một giỏ có nhiều biến thể gửi quote ở local.

#### P3-03 · Kiểm mã, tạm tính và gửi đơn thật · Ưu tiên 3, tồn tuần 12

- **Hiện trạng** Giỏ đang chuyển `banId` rỗng, sinh `ma_client` từ thời gian, hiển thị tiền local. Luồng đặt hàng chưa gọi Backend và có thể xóa giỏ trước khi có đơn. Hộp nhập mã chưa gọi API. [CartScreen](../../client-flutter/lib/screens/cart_screen.dart) · [CartModel](../../client-flutter/lib/models/cart_model.dart) · [API công khai](../../api.md)
- **Việc và phạm vi** Nối `POST /api/don-hang/tam-tinh`, `POST /api/ma-giam-gia/kiem-tra` và `POST /api/don-hang`. Dùng UUID đúng định dạng, giữ cùng UUID khi retry một lần đặt. Payload chỉ có lựa chọn, ID bàn, mã giảm giá, ghi chú và phương thức được phép; tiền thanh toán lấy từ Backend. Giữ giỏ khi lỗi, xóa sau response tạo đơn thành công, chuyển UUID sang theo dõi.
- **Phụ thuộc** P1-02 xác nhận contract retry và trạng thái ca. P4 cung cấp mã fixture hợp lệ trên local và xác minh tương thích API kiểm mã.
- **Nghiệm thu** Hai loại mã, mã hết hạn/sai chi nhánh, giá thay đổi sau quote và request gửi giá giả vẫn nhận tiền chính thức. Retry do mất phản hồi giữ một đơn. Kiểm khách vãng lai và khách đăng nhập, tiền mặt/chuyển khoản ghi nhận thủ công, dùng fixture local và cung cấp response đã lọc.

#### P3-04 · Theo dõi và hủy bằng mã đơn phía client · Ưu tiên 4, tuần 13

- **Hiện trạng** `OrderTrackScreen` đã gọi GET và hủy bằng UUID nội bộ và có polling 5 giây. `DonCuaToiScreen` ở tab hiện hành lấy số điện thoại làm mã và yêu cầu đăng nhập trước khi vào luồng. [Home](../../client-flutter/lib/screens/home_screen.dart) · [Theo dõi](../../client-flutter/lib/screens/order_track_screen.dart#L452)
- **Việc và phạm vi** Nhận UUID từ P3-03, cho khách vãng lai vào đúng đơn, lưu mã theo dõi phù hợp và bỏ phụ thuộc số điện thoại. Giữ polling theo vòng đời và lý do hủy, chỉ mở thao tác đúng trạng thái, hỗ trợ thử lại.
- **Phụ thuộc** P1-02 về state machine, P2-02 cung cấp thao tác từ Android.
- **Nghiệm thu** Video hai app ghi đơn từ mới đến hoàn tất, Flutter cập nhật trong nhịp 5 giây, thử hủy khi `CHO_PHA` và từ chối khi đã qua trạng thái được phép. Mã UUID sai không lộ đơn khác.

#### P3-05 · Hoàn thiện tài khoản, lịch sử điểm và đánh giá · Ưu tiên 5, tuần 13

- **Hiện trạng** `AuthState` đã nối đăng ký/đăng nhập/hồ sơ/điểm/lịch sử và lưu token. Màn lịch sử còn placeholder cho sổ điểm. Gửi đánh giá đang chỉ gọi tải hồ sơ, ID món lấy từ ID đơn. [AuthState](../../client-flutter/lib/state/auth_state.dart) · [Lịch sử](../../client-flutter/lib/screens/lich_su_don_screen.dart#L175)
- **Việc và phạm vi** Dùng item thật của đơn đã hoàn tất, nối `POST /api/danh-gia`, hiển thị lịch sử điểm và lỗi nghiệp vụ. Kiểm báo lỗi đúng trường, 401 và chuyển tab, hai danh sách dựng từ dữ liệu API, trạng thái tải/lỗi và ảnh. Giữ xác thực và quy tắc sở hữu do Backend kiểm.
- **Phụ thuộc** P1-04 chốt DTO và quyền, cần đơn từ P3-03/P2-02.
- **Nghiệm thu** `flutter analyze` đạt trên revision demo, kiểm đăng ký/đăng nhập/phiên hết hạn, điểm tăng sau một đơn hoàn tất, chọn đúng món, gửi đánh giá thật, xử lý trùng 409. Cung cấp video và log đã lọc.

### P4 — Nguyễn Tuấn Thành · Nghiệp vụ và QA/Deploy

#### P4-01 · Đóng checkpoint và điều phối tích hợp · Ưu tiên 1, tồn tuần 12 rồi duy trì tuần 13–15

- **Hiện trạng** Backend báo cáo, khuyến mãi và hạ tầng PostgreSQL local đã nghiệm thu. QA đã qua trên 12 endpoint. Bốn file QA đã review và còn ở working tree; nhánh tuần 12 chưa lên main hoặc Render. [Báo cáo](evidence/W12-P4-report-api.md) · [Khuyến mãi](evidence/W12-P4-voucher-api.md) · [QA](evidence/W12-P4-qa-postman.md)
- **Việc và phạm vi** Sau review, điều phối PR checkpoint tuần 12 theo quyền repo. Chốt revision tích hợp, giữ collection đọc và collection ghi local riêng, bảo vệ DB trước khi launcher mở cổng, dọn fixture theo snapshot. Lên kịch bản E2E hai app, đưa lỗi liên quan về đúng owner và chuẩn bị deploy sau khi nhóm duyệt. Dùng bản QA đã nghiệm thu làm nền. Nhắc nhóm kiểm cấu hình thời hạn JWT trước khi phát hành.
- **Phụ thuộc** PM duyệt PR, môi trường và deploy. P1/P2/P3 gửi cách chạy và bằng chứng, BA/PO duyệt thay đổi nghiệp vụ.
- **Nghiệm thu** PR dẫn đủ bằng chứng, ghi revision và môi trường. Tại bản tuần 13 chạy hồi quy automated, smoke Postman, kiểm build hai app và demo QR → order → chốt ca → báo cáo. Bằng chứng snapshot local sạch và bảng phân biệt test mock/fixture/HTTP thật. Khi deploy đã được duyệt, xác minh đúng revision và smoke chỉ đọc theo hướng dẫn.

#### P4-02 · Biểu đồ báo cáo Android · Ưu tiên 2, tuần 13

- **Hiện trạng** Drawer mở `BaoCaoFragment` placeholder. Có một `ReportFragment` cũ gọi doanh thu theo ngày. Backend local đã duyệt hợp đồng. [Báo cáo hiện hành](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/baocao/BaoCaoFragment.java) · [Báo cáo cũ](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/ReportFragment.java) · [Contract](../api-contract.md)
- **Việc và phạm vi** Nối ba API trong màn hiện hành, form khoảng ngày/chế độ/chi nhánh, DTO tiền nguyên với kiểu đủ rộng, trục ngày/tuần dùng `YYYY-MM-DD`, trục giờ 0–23 và biểu đồ MPAndroidChart. Hiển thị loading/empty/error, khóa phạm vi theo vai trò và ẩn lựa chọn theo chi nhánh đối với quản lý. Giữ logic tính ở Backend và contract đã duyệt.
- **Phụ thuộc** P2 thống nhất điều hướng, ApiService và nguồn chi nhánh. P4-01 cung cấp ngày và dữ liệu demo.
- **Nghiệm thu** Ảnh/video chủ chuỗi và quản lý cho tất cả kiểu báo cáo, lọc rỗng và lỗi quyền, số trên màn khớp response/SQL dùng làm oracle local.

#### P4-03 · Quản trị khuyến mãi Android · Ưu tiên 3, tuần 13

- **Hiện trạng** Drawer chủ chuỗi mở `KhuyenMaiFragment` placeholder. Bốn API Backend đã nghiệm thu, thời gian UTC và bật/tắt theo giá trị idempotent. [Fragment](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/khuyenmai/KhuyenMaiFragment.java) · [API contract](../api-contract.md) · [Bằng chứng](evidence/W12-P4-voucher-api.md)
- **Việc và phạm vi** Nối danh sách/tạo/sửa/bật-tắt, form hai loại giảm và phạm vi. Khóa sửa mã và lượt đã dùng, chuyển input giờ sang timestamp UTC đúng contract, dùng lỗi từ Backend khi trùng hoặc hạn mức thấp hơn lượt đã dùng. Giữ API công khai kiểm mã.
- **Phụ thuộc** P2 thống nhất pattern adapter, quyền và điều hướng. P3-03 chạy kiểm mã với fixture do UI tạo.
- **Nghiệm thu** Chủ chuỗi tạo hai loại, sửa và tắt/bật; quản lý không vào được tính năng và API trả 403; Flutter kiểm mã theo trạng thái mới. Kiểm form xoay màn hình, lỗi trùng và số lượt. Chỉ ghi trên local đã xác minh, chứng minh dọn fixture.

#### P4-04 · Backend quản lý nhân viên · Ưu tiên 4, tuần 13 sau khi chốt nghiệp vụ

- **Hiện trạng** Schema và middleware có tài khoản/vai trò/khóa. Chưa có route quản trị và số ca. Yêu cầu hiện ghi GET, POST, PATCH cập nhật và PATCH khóa, chỉ chủ chuỗi. [Schema](../../backend/db/schema.sql) · [Auth middleware](../../backend/src/middleware/auth.js) · [Yêu cầu API](../../AGENTS.MD)
- **Việc và phạm vi** Cùng PM/BA/PO chốt đối tượng được liệt kê/tạo/sửa/khóa, tự khóa, quyền nâng vai trò, xử lý tài khoản có ca mở và nguồn `so_ca_da_lam`. Sau đó thêm module và tests trong phạm vi đã duyệt, tái dùng auth và bcrypt, kiểm chi nhánh/điện thoại duy nhất, chặn lộ hash. Mọi thay đổi contract/schema dùng chung cần trao đổi trước.
- **Phụ thuộc** P1 xác nhận quan hệ ca/người dùng và ảnh hưởng đến ca đang mở. P2 thống nhất khung Admin.
- **Nghiệm thu** HTTP mock và integration local cho danh sách/số ca, tạo hợp lệ, trùng số, thay đổi vai trò/chi nhánh hợp lệ và sai, khóa và token cũ bị chặn, 401/403/404. Dùng fixture riêng và xác minh snapshot sau cleanup.

#### P4-05 · Quản lý nhân viên Android · Ưu tiên 5, sau P4-04

- **Hiện trạng** `NhanVienFragment` là placeholder trong Drawer chủ chuỗi, chưa có API thực để tích hợp. [Fragment](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/nhanvien/NhanVienFragment.java) · [Điều hướng](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/MainActivity.java)
- **Việc và phạm vi** Nối danh sách và số ca, form thêm/sửa vai trò/chi nhánh và xác nhận khóa/mở theo contract đã thống nhất. Dùng mẫu RecyclerView, giữ form khi xoay, hiển thị lỗi đúng trường và trạng thái tải/dữ liệu/lỗi.
- **Phụ thuộc** P4-04 chốt API và test fixture, P2 review thay đổi dùng chung.
- **Nghiệm thu** Video chủ chuỗi thêm, cập nhật và khóa tài khoản fixture, đối chiếu số ca, xác nhận quản lý không có quyền và phiên cũ bị chặn. Không ghi mật khẩu trong log/bằng chứng.

### Việc cần PM và BA/PO chốt

Trao đổi với PM, BA/PO và các thành viên liên quan về quyết định nghiệp vụ chưa chốt trước khi triển khai phần phụ thuộc vào quyết định đó. Các nhiệm vụ độc lập vẫn có thể tiếp tục.

- Duyệt HANDOVER, người phụ trách PR/merge checkpoint và mốc revision chung cho tuần 13. Đối chiếu backlog với công việc đang có trên các nhánh riêng trước khi phân kỳ.
- Chốt Backend ca cho chủ chuỗi, quyền đọc/sửa danh mục toàn chuỗi, nguồn danh sách chi nhánh và trường dữ liệu QR giữa P1/P2/P3. Giải quyết khác biệt hợp đồng trước khi nối các màn hình.
- Chốt hành vi retry `ma_client` sau khi phiên ca/bàn thay đổi và kỳ vọng khi chủ chuỗi cập nhật cấu hình mã trong lúc đơn đang xử lý.
- Chốt phạm vi quản trị nhân viên và điều kiện khóa tài khoản có ca mở. Thống nhất phiên bản Backend, cấu hình URL/JWT và quyền triển khai khi nghiệm thu bản demo.

### Cách phối hợp

- Trước lúc làm, đọc phần nhiệm vụ của mình, xem source, bảo toàn thay đổi, cập nhật mốc main đã duyệt và dùng nhánh riêng. Trong lúc làm, giữ ranh giới module và trao đổi trước về mọi thay đổi API/schema chung, nhất là DTO và tài nguyên theo chi nhánh.
- Báo ngắn trong nhóm việc đang làm, kết quả và phần còn thiếu. Báo sớm nếu vướng thời gian, phụ thuộc hoặc cần hỗ trợ/đổi mốc. Giữ mật khẩu, JWT, thông tin kết nối và dữ liệu nhạy cảm ngoài GitHub. Mọi thao tác ghi kiểm thử dùng local đã xác minh và fixture có cleanup.
- Khi hoàn thành, tự kiểm thử, commit/push nhánh riêng và mở PR vào `main`. Ghi nội dung thay đổi, lệnh/kết quả kiểm thử, bằng chứng và giới hạn. P4 điều phối review theo quyền repo, người phụ trách sửa theo phản hồi. Chỉ merge khi đạt tiêu chí và đã được duyệt. Không push trực tiếp vào `main`.
