# W13-FINAL-04 · Đơn hàng, theo dõi và trạng thái

## 04.02 · QA danh sách và chi tiết theo ID

PM đã nghiệm thu 04.01 và duyệt C19–C25. 04.02 triển khai hai GET, đạt Double Verification HTTP/unit và chờ BA/PO review, PM nghiệm thu. Checkpoint chính thức **28/71 (39,44%)**, giai đoạn 3 **5/7**, giai đoạn 4 **1/6**, P4 **20/24 (83,33%)**. 03.06 BLOCKED với QA-DEBT-03.06 đã chuyển giai đoạn 7, repair budget đã dùng 2/2, 03.07 pending. [Phân tích 04.01](W13-FINAL-03-pricing-orders.md#w13-final-0401--phân-tích-chỉ-đọc-về-đơn-hàng-trạng-thái-và-theo-dõi) · [Pre-change Evidence](W13-FINAL-03-pricing-orders.md#w13-final-0401--pre-change-evidence) · [Đính chính DTO](W13-FINAL-03-pricing-orders.md#đính-chính-0402-về-dto-create-và-replay) · [Contract §15](../../api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25)

### Baseline và archive giai đoạn 3

Branch `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`. Trước thay đổi có 21 đường dẫn, 11 tracked thay đổi, 10 untracked, index trống.

Archive xác minh tại `D:/Development/N36-QA-Archive/W13-FINAL-03-Repair2`. Gồm đúng 83 file ứng viên theo đường dẫn gốc, bốn tài liệu đầu lượt, script 04.01, hai manifest, Git baseline và README phục hồi trong checkout cô lập. Tổng 92 file đã đối chiếu hash. `backend/.env.example` là mẫu cấu hình placeholder có sẵn trong manifest. Archive không chứa cấu hình môi trường thực, khóa đăng nhập, dependencies hay bản sao dữ liệu DB. Ổ D dùng cho bảo toàn ứng viên trước sửa, tách khỏi quy trình QA-debt.

| Đối chiếu | SHA-256 |
| --- | --- |
| Manifest lịch sử 81 file | `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` |
| Manifest Repair 2 lịch sử 83 file và bản archive | `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5` |
| Controller trước 04.02 | `bad10593b833b3bc289786c92ac1325e5dbe09840e6810c27275624f498eae7d` |
| Script HTTP mock 04.01 gốc và bản archive | `df6ad0e15d63ea58f626e67209d15737d76d63f210dd1dfc6e8b2803c0b9d0de` |
| Candidate 04.02, 84 file | `59c8e9d6e1a8cbb4913162afd0441605581a0796266df23a66fa171b4c1a105b` |

Candidate gồm các path của manifest lịch sử, hash mới của controller và `backend/test/order-read.test.js`. 82 hash cũ còn lại khớp. Dòng `sha256 path` dùng UTF-8, nối bằng hai ký tự literal backslash và n, bỏ phân cách cuối. Bản danh sách 84 dòng lưu ngoài repo ở `C:/Users/rin/AppData/Local/Temp/N36-W13-FINAL-04.02-18be527531144940a37c416db2c661d60/manifest-04.02-84.sha256`.

### Đính chính evidence 04.01

Create 201 và replay 200 trả `id, ma_don, trang_thai, tong_tien_hang, tien_giam, thanh_tien`. `ma_client` do phía client quản lý và không có trong hai response đó. Đính chính đã append sau đúng 314.689 byte evidence cũ. [Source create/replay](../../../backend/src/controllers/orderController.js#L256) · [Contract §14.1](../../api-contract.md#141-endpoint-quyền-và-dto) · [Bản đính chính](W13-FINAL-03-pricing-orders.md#đính-chính-0402-về-dto-create-và-replay)

### Căn cứ và phân loại từng thay đổi

Đã đối chiếu INT4211 C.3 và Đề 1, hồ sơ tuần 9, UC-01/03/04, AGENTS §3.2/3.4, §6 và §7.4, contract §14, source P1 và evidence 04.01. Quy ước cũ về chuyển BIGINT sang Number có căn cứ ở AGENTS §3.2. 04.02 giữ parser chung và bổ sung miền số chính xác cho đường đọc. Dòng P1 bên dưới thuộc revision `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`. [Đề INT4211](../../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Phân tích tuần 9](../../../final.docx) · [Use-case](../../use-case.md#uc-03-cập-nhật-trạng-thái-đơn-kèm-âm-báo-đơn-mới) · [Định nghĩa KT](W13-FINAL-03-pricing-orders.md#l-ghi-nhận-kt)

| Mã | Nguồn P1 | Phương diện vấn đề | Căn cứ nghiệp vụ | Bằng chứng trước | Thay đổi tối thiểu | Bằng chứng sau | KT | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GET-01 | `orderController.js:446–465`, `auth.js:37–64` | Quyền quản lý | C20, AGENTS §6 và UC-03 | C20-01–07 giữ chi nhánh, C20-X cho 200 rỗng với ngữ cảnh NULL giả lập | Giữ lọc P1. 403 khi ID tài khoản/phạm vi không xác minh được, dừng trước truy vấn đơn | `GET-A05–A09, A12`, JWT cũ nhận phạm vi DB mới [List](../../../backend/src/controllers/orderController.js#L534) | KT-01/02 cho filter, KT-03 cho auth scope | Triển khai, mock PASS |
| GET-02 | `orderController.js:345–368` | Sở hữu và phạm vi GET ID | C21, AGENTS §3.4/§6 | C19-05/07, C21 xác nhận kiểm quyền trước SELECT snapshot, source cũ dùng Number cho so ID | Đọc ID header dạng text và xác minh ID trước so sánh. Caller sai phạm vi 403, header DB không dùng được 500 chung | `GET-A10–A13, N08`, trace không đọc chi tiết bị từ chối [Detail](../../../backend/src/controllers/orderController.js#L429) | KT-01/02, KT-03 cho miền số | Triển khai, mock PASS |
| GET-03 | `orderController.js:14–17,496–512` | ID, offset và chính xác đầu vào | C22, INT4211 C.3 | C22-ID-08 và C22-QUERY-09 bind số bị làm tròn | Kiểm phần lẻ từ chuỗi gốc, ID/offset trong miền an toàn. Giữ dạng linh hoạt và cap 200 với limit nguyên dương hữu hạn | `GET-V01–V21`, 400 trước query nghiệp vụ [Input](../../../backend/src/controllers/orderController.js#L21) | KT-03 và KT-02 | Triển khai, mock PASS |
| GET-04 | `orderController.js:446–537` | Lọc, phân trang, tính tương thích | C20/C22/C25, UC-03 | C22-QUERY-12–16, C25-09 ghi nhận count/page riêng | Giữ status, ngày VN, sort, limit 50, cap 200, offset 0 và hai truy vấn. Count đọc text rồi kiểm số an toàn | `GET-V16–V22, N17`, trace cận ngày và tham số [Danh sách](../../../backend/src/controllers/orderController.js#L534) | KT-01/02, KT-03 cho độ chính xác count | Triển khai, PG timezone chờ 04.05 |
| GET-05 | `orderController.js:51–55,131–142` | Đóng gói capability | C19/C22 và UC-01, D06–D10 | GET theo ID và list dùng `d.*`, cả hai đưa UUID ra DTO. P2/P3 không cần trường này trên hai GET | Projection tường minh bỏ đúng `ma_client` ở list và ID. Giữ field và FK còn lại. Public UUID tiếp tục trả mã | `GET-D01/D02/P01` kiểm exact keys và SQL [Projection](../../../backend/src/controllers/orderController.js#L90) | KT-05, KT-02 | Triển khai, C19 chờ 04.03 |
| GET-06 | `orderController.js:62–129`, `db.js:6` | Tiền, ID và toàn vẹn snapshot | C22, AGENTS §3.2, tiền và tên ghi lịch sử | C22-DTO cho thấy hai khóa sau Number trùng, snapshot ghép sai trong mock | Cast BIGINT text cho đơn, dòng và option/topping. Dùng `docIdDb`/`soJson` trước bind/ghép/trả. Giữ bigint sort, số 0, null và snapshot lịch sử | `GET-D01–D04, N01–N18, P02`. Header lỗi dừng trước bind chi tiết, detail lỗi dừng trước truy vấn lựa chọn [Ghép snapshot](../../../backend/src/controllers/orderController.js#L126) | KT-03 và KT-02 | Triển khai, driver PostgreSQL chờ 04.05 |
| GET-07 | `orders.js:10–11`, `orderController.js:373–441` | Hồi quy policy public UUID | C19, phạm vi 04.02 | 37 ca trước sửa của 04.01 | Giữ policy, chỉ dùng chung guard số cho public GET | `GET-P01/P02` và 18 ca hủy từ script gốc [Public GET và POST](../../../backend/src/controllers/orderController.js#L461) | KT-01/02, KT-05 C19 ở 04.03 | Mock PASS, chưa đổi quyền |

P1 giữ giao dịch, thứ tự khóa, viết log và cộng điểm. C23 giữ công thức trên tiền sau giảm, C24 giữ lượt voucher khi hủy. Parser mutation, lý do hủy, C19, quyền tại thời điểm ghi và chứng minh PostgreSQL thuộc các bước đã nêu ở §15. 04.02 không phát sinh KT-06 và không tính lại tỷ lệ đóng góp.

### Kết quả QA

Dùng Node v24.11.1, từng file một tiến trình. Lệnh cho mỗi file là `node --test --test-isolation=none --test-reporter=tap backend/test/<file>.test.js`. Cả ba lượt regression đều đặt `N36_ORDER_SQL_TEST`, `N36_SHIFT_SQL_TEST`, `N36_BRANCH_SQL_TEST`, `N36_EMPLOYEE_SQL_TEST`, `N36_PRODUCT_SQL_TEST`, `N36_VOUCHER_SQL_TEST`, `N36_REPORT_SQL_TEST` về `0` trong process chạy.

| Lượt | File | Số test | PASS | FAIL | SKIP | Cancelled | Todo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline đầu 04.02 | 25 | 756 | 625 | 0 | 131 | 0 | 0 |
| Suite GET mới, lượt riêng cuối | 1 | 69 | 69 | 0 | 0 | 0 | 0 |
| Script baseline gốc, chọn nhóm hủy UUID | 1 | 18 | 18 | 0 | 0 | 0 | 0 |
| Double Verification V1 | 26 | 825 | 694 | 0 | 131 | 0 | 0 |
| Double Verification V2 | 26 | 825 | 694 | 0 | 131 | 0 | 0 |

Danh tính, trạng thái và lý do SKIP của 756 test cũ khớp baseline đã chạy lại. Cả 825 danh tính khớp giữa V1/V2. 131 SKIP gồm order 50, shift 31, branch 6, employee 15, product 12, voucher 11 và report 6. Manifest 84 file khớp trước V1, giữa V1/V2 và sau V2. 694 là số test mặc định PASS riêng biệt cho ứng viên, không cộng lặp hai vòng hoặc các ca chạy tập trung. Bản TAP rút gọn của ba lượt nằm trong thư mục tạm ghi cạnh manifest ứng viên.

Suite mới dùng app, JWT middleware, router và controller thật với pool mock. Oracle đọc list SELECT để tạo đúng các cột text, bắt buộc cast ở tất cả các trường BIGINT đã chọn, kiểm exact keys, SQL bind, trace chỉ đọc và fixture không đổi. Ca sát nửa đêm, FK null, số 0, ID va chạm sau Number và snapshot lựa chọn được thực hiện bằng fixture. [Suite GET](../../../backend/test/order-read.test.js)

Lượt hủy tập trung đặt `N36_C19_PHASE=before` và chạy script gốc với `--test-name-pattern=^C19-(02|04)|^C19-(09|10) capability cancel|^C19-X (cancel member|guest cancelled)`. Giữ nguyên hủy guest/thành viên ở `CHO_PHA`, các mã lỗi `DANG_PHA`/terminal, UUID sai, UUID vắng mặt, actor/log, dữ liệu tiền, điểm, lượt voucher và trace COMMIT/ROLLBACK trong mô hình. Script và hash gốc giữ nguyên. 04.03 dùng suite dẫn xuất riêng nếu cần đổi assertion DTO. C19 sau triển khai cần so exact DTO public của guest, JSON 404 giống UUID vắng mặt, xác nhận không ghi và transaction kết thúc đúng. [Ma trận 04.01](W13-FINAL-03-pricing-orders.md#c-c19-baseline-trước-bổ-sung)

Đã khảo sát chỉ đọc PostgreSQL 15.20 qua guard tại `127.0.0.1:5432`, database `nhom36_test` và role `nhom36_tester`, non-superuser, SSL false. Snapshot 19/19 bảng khớp hash `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`, 66 đơn, 3 voucher, 0 fixture, 0 phiên khác, sequence 381. Không thay quyền hoặc chạy suite SQL ghi. Lượt đọc này xác nhận dữ liệu môi trường, không thực thi hai GET qua PostgreSQL. Driver BIGINT, projection SQL, cận ngày, oracle và khóa thật còn chờ QA 04.05. [Guard](../../../backend/test/support/testDatabase.js) · [Snapshot read-only](../../../backend/test/support/orderIntegration.js#L220)

### Phụ thuộc P2 và P3

- P2 PR #10 tại `055cc188170ea3a0821a6076351cceaefc30d667`. `admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java:17–21` và `ui/OrderFragment.java:124–138` vẫn nhận danh sách trực tiếp, trong khi Backend đã dùng envelope từ P1. `api/DonHangResponse.java:6–10` đọc ID, mã đơn, trạng thái, tiền và thời điểm, không dùng UUID. P2 cần decode `don_hang` và dùng kiểu phù hợp cho ID/tiền. Main `005b2b0b6e2e119a82bd2b714d7be7cd1fe38a4d` cũng khai Retrofit dạng danh sách, fragment ở revision đó gọi tại dòng 50.
- P3 PR #12 tại `37dfc50ab59017bacf3ca4dd2a34156cfbfd504e`. `client-flutter/lib/screens/order_track_screen.dart:89,106–115` dùng polling và đọc object, `:677–679` hủy UUID, `:745` lấy UUID đã lưu. `models/don_hang_tom_tat.dart:19–35` đọc các field đơn và chi tiết, không đọc lại UUID từ response. `models/cart_model.dart:31–33,433–444` tự tạo và giữ UUID. Với C19, P3 phải dùng ID + JWT cho đơn thành viên, vẫn cần UUID phía client cho guest và replay của cùng intent. Main còn decode theo danh sách và lấy `auth.sdt` ở `order_track_screen.dart:79–85,452`. PR #12 đã thay hai phần đó.

### Integrity và bàn giao

Trong manifest cũ chỉ sửa controller, phần quote/create/replay, public cancel và PATCH giữ nguyên byte ở các khối thực thi. Common app/auth/db/errorHandler, router, test cũ, schema/seed, Android, Flutter và Postman giữ nguyên. Contract §1–14 giữ 78.250 byte, SHA-256 `21b164443aeffcacf0bcd972e81c9dffb90986fe0f25fc95a7b22846faa44cbc`. Evidence giai đoạn 3 giữ 314.689 byte lịch sử, SHA-256 `d4454db1e2c020df21577dd3e928fb8e91dd7566a2df4b3490bd3bc4dd3dd7cd`. Hai file repo mới là suite GET và evidence này. Index trống, HEAD và parent giữ nguyên. Kết quả kỹ thuật **PASS**, chờ nghiệm thu trước 04.03.

## 04.03 — Public UUID capability và bảo vệ đơn thành viên

PM nghiệm thu 04.02. Checkpoint chính thức **29/71 (40,85%)**, giai đoạn 3 **5/7**, giai đoạn 4 **2/6**, P4 **20/24 (83,33%)**. 04.03 đã đạt HTTP mock/unit, chờ BA/PO review và PM nghiệm thu. PATCH chờ 04.04, PostgreSQL QA chờ 04.05. QA-DEBT-03.06 giữ BLOCKED ở giai đoạn 7, repair 2/2, 03.07 pending. [Contract §15](../../api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25)

### Baseline và archive

Branch `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Đầu lượt có 23 đường dẫn, 11 tracked thay đổi, 12 untracked, index trống. Revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`.

| Đối tượng | SHA-256 |
| --- | --- |
| Manifest lịch sử 81 file | `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` |
| Manifest lịch sử 83 file | `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5` |
| Manifest 04.02 đầu lượt, 84 file | `59c8e9d6e1a8cbb4913162afd0441605581a0796266df23a66fa171b4c1a105b` |
| Manifest 04.03, 85 file | `69f71f78458967e4d7e3360f567e731b7006efd9185f3ce9f4556900120fa96c` |
| Script gốc 04.01 `pre-change-orders.cjs` | `df6ad0e15d63ea58f626e67209d15737d76d63f210dd1dfc6e8b2803c0b9d0de` |
| Suite dẫn xuất 04.03, `backend/test/order-public.test.js` | `910ef87d1abce86f39ef3dfd8b5311564202b15eb0109ec4fcdcc11fad8a74ff` |
| 13.672 byte evidence 04.02 | `e6dcbc1ae74baaac6d9c95acde8d4d46a5a9f552ea870932c96243503e13225d` |

Archive `D:/Development/N36-QA-Archive/W13-FINAL-03-Repair2` khớp 83/83 và giữ script gốc. Archive `D:/Development/N36-QA-Archive/W13-FINAL-04.02` giữ manifest, Git metadata, README và chín bản gốc đã đối chiếu byte. Manifest dùng `sha256 path` UTF-8, nối bằng hai ký tự literal backslash và n, bỏ phân cách cuối. [Bằng chứng trước](W13-FINAL-03-pricing-orders.md#w13-final-0401--pre-change-evidence)

### KT-01–KT-06 và bảng đối chiếu

| Mã | Định nghĩa đã duyệt | Áp dụng ở 04.03 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Giữ luồng guest, DTO, UUID, chuyển trạng thái, khóa, transaction, actor NULL, tiền/điểm/lượt voucher và trim lý do bắt buộc. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Oracle HTTP, snapshot, quyền ID, trace, log và Double Verification cho phần được giữ. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Parser, chặn NUL trước DB, độ chính xác ID/tiền public cancel. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Giới hạn UUID cho guest và thống nhất giới hạn lý do 255 Unicode code point. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh. |

Dòng source gốc thuộc revision P1 nêu trên. Căn cứ gồm INT4211 C.3 và Đề 1, hồ sơ tuần 9, UC-01/03, AGENTS §6/§7.4 và D06–D10. Bằng chứng biết UUID ở baseline giới hạn trong các tình huống mock đã chạy. [INT4211](../../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Hồ sơ tuần 9](../../../final.docx) · [UC-01](../../use-case.md#uc-01-đặt-món-bằng-qr) · [UC-03](../../use-case.md#uc-03-cập-nhật-trạng-thái-đơn-kèm-âm-báo-đơn-mới) · [D06–D10](../../api-contract.md#145-create-replay-và-voucher-trong-transaction)

| Mã | Nguồn P1 | Phương diện vấn đề | Căn cứ nghiệp vụ | Bằng chứng trước | Thay đổi P4 | Bằng chứng sau | KT | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UUID-01 | `backend/src/routes/orders.js:10`, `backend/src/controllers/orderController.js:137,373` | Bảo mật, quyền sở hữu, DTO | C19, INT4211 C.3, AGENTS §6/§7.4 | C19-03 và C19-X đọc đơn thành viên qua UUID. Lookup P1 chỉ dựa trên UUID | Giữ route, DTO guest và regex. Thêm `khach_id IS NULL` ngay khi lookup, 404 chung | C19-01/03/09/10, C19-X, PUBLIC-A01/A02, GET-P01/P02. Không SELECT chi tiết khi bị từ chối [Lookup](../../../backend/src/controllers/orderController.js#L218) | KT-01/02 cho nền, KT-05 cho phạm vi | Mock PASS, PG chờ |
| UUID-02 | `backend/src/routes/orders.js:11`, `backend/src/controllers/orderController.js:386–441` | Quyền, trạng thái, transaction | C19/C21/C23–C25, AGENTS §7.4 | C19-04 và C19-X có thể hủy đơn thành viên `CHO_PHA` hoặc thấy mã trạng thái. P1 đã viết log actor NULL | Giữ khóa và UPDATE theo trạng thái cũ, lọc guest cùng câu `FOR UPDATE`, giữ log actor NULL và lỗi trạng thái guest | C19-02/04–10, C19-X và PUBLIC-A03/A04, PUBLIC-T01–T04 [Hủy](../../../backend/src/controllers/orderController.js#L493) | KT-01/02, KT-05 cho phạm vi | Mock PASS, PG chờ |
| UUID-03 | `backend/src/app.js:9`, `backend/src/routes/orders.js:11`, `backend/src/middleware/errorHandler.js:23–28` | Validation, mã lỗi | C22, INT4211 C.3, §10.7/§12.5/§14 | 04.01 thấy parser Express chung trả 500 khi JSON lỗi | Mount riêng POST trước parser chung, dùng nguyên `docJsonDatMon`. Giữ parser còn lại | PUBLIC-P01–P03 và hồi quy quote/create/PATCH [Mount](../../../backend/src/app.js#L16) · [Parser](../../../backend/src/utils/orderInput.js#L14) | KT-03 | Mock PASS, PATCH chờ 04.04 |
| UUID-04 | `backend/src/controllers/orderController.js:388–397` | Dữ liệu đầu vào | C22, ghi chú §14, `VARCHAR(255)` | P1 trim, kiểm bắt buộc, đếm UTF-16. Mock 04.01 thấy NUL vào tham số ghi rồi lỗi mô phỏng | Giữ bắt buộc, trim và thông báo cũ tương ứng. Chặn NUL trước DB. Dùng 255 Unicode code point theo PM | PUBLIC-V01/V02, ca hủy C19 lưu lý do trim [Validator](../../../backend/src/controllers/orderController.js#L493) | KT-01/02 cho luật cũ, KT-03 NUL, KT-05 đơn vị đếm | Mock PASS, driver chờ |
| UUID-05 | `backend/src/controllers/orderController.js:399–441`, `backend/src/db.js:6` | Chính xác, tính nguyên tử, toàn vẹn | C22 và miền JSON an toàn | `SELECT *` và `RETURNING *` dùng Number ngay tại pg, có thể bind ID sai hoặc trả tiền làm tròn | Cast text ở lookup và RETURNING, kiểm ID/tiền trước ghi và trước COMMIT, giữ DTO sáu trường | PUBLIC-N01–N05, PUBLIC-T01/T02 [Đọc số](../../../backend/src/controllers/orderController.js#L475) · [RETURNING](../../../backend/src/controllers/orderController.js#L534) | KT-03/02 | Mock PASS, driver/rollback chờ |

### Đối chiếu 37 ca C19

Cột trước dùng số quan sát thực 04.01 của script gốc đã lưu và kiểm hash trên archive. Cột sau lấy diagnostics của suite 04.03. 24 kết quả đổi theo C19, 13 giữ đúng baseline. 18 ca hủy tập trung 04.02 là bằng chứng riêng của phiên bản trước.

| Danh tính test | 04.01 quan sát | 04.03 quan sát |
| --- | --- | --- |
| C19-01 guest GET capability | 200 | 200 |
| C19-02 guest cancel capability | 200 | 200 |
| C19-03 member capability GET without JWT | 200 | 404 `NOT_FOUND` |
| C19-04 member capability cancel without JWT | 200 | 404 `NOT_FOUND` |
| C19-05 member reads own numeric ID | 200 | 200 |
| C19-06 member cancels own order by ID | 200 | 200 |
| C19-07 unrelated member cannot read numeric ID | 403 `FORBIDDEN` | 403 `FORBIDDEN` |
| C19-08 unrelated member cannot cancel numeric ID | 403 `FORBIDDEN` | 403 `FORBIDDEN` |
| C19-09 capability GET invalid or absent | 404 `NOT_FOUND` | 404 `NOT_FOUND` |
| C19-09 capability cancel invalid or absent | 404 `NOT_FOUND` | 404 `NOT_FOUND` |
| C19-10 capability GET invalid or absent | 400 `VALIDATION` | 400 `VALIDATION` |
| C19-10 capability cancel invalid or absent | 400 `VALIDATION` | 400 `VALIDATION` |
| C19-X GET member CHO_PHA owner JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member CHO_PHA owner JWT | 200 | 404 `NOT_FOUND` |
| C19-X GET member CHO_PHA other JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member CHO_PHA other JWT | 200 | 404 `NOT_FOUND` |
| C19-X GET member DANG_PHA no JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member DANG_PHA no JWT | 400 `TRANSITION_KHONG_HOP_LE` | 404 `NOT_FOUND` |
| C19-X GET member DANG_PHA owner JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member DANG_PHA owner JWT | 400 `TRANSITION_KHONG_HOP_LE` | 404 `NOT_FOUND` |
| C19-X GET member DANG_PHA other JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member DANG_PHA other JWT | 400 `TRANSITION_KHONG_HOP_LE` | 404 `NOT_FOUND` |
| C19-X GET member HOAN_TAT no JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member HOAN_TAT no JWT | 409 `DON_DA_KET_THUC` | 404 `NOT_FOUND` |
| C19-X GET member HOAN_TAT owner JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member HOAN_TAT owner JWT | 409 `DON_DA_KET_THUC` | 404 `NOT_FOUND` |
| C19-X GET member HOAN_TAT other JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member HOAN_TAT other JWT | 409 `DON_DA_KET_THUC` | 404 `NOT_FOUND` |
| C19-X GET member HUY no JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member HUY no JWT | 409 `DON_DA_KET_THUC` | 404 `NOT_FOUND` |
| C19-X GET member HUY owner JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member HUY owner JWT | 409 `DON_DA_KET_THUC` | 404 `NOT_FOUND` |
| C19-X GET member HUY other JWT | 200 | 404 `NOT_FOUND` |
| C19-X cancel member HUY other JWT | 409 `DON_DA_KET_THUC` | 404 `NOT_FOUND` |
| C19-X guest cancelled from DANG_PHA | 400 `TRANSITION_KHONG_HOP_LE` | 400 `TRANSITION_KHONG_HOP_LE` |
| C19-X guest cancelled from HOAN_TAT | 409 `DON_DA_KET_THUC` | 409 `DON_DA_KET_THUC` |
| C19-X guest cancelled from HUY | 409 `DON_DA_KET_THUC` | 409 `DON_DA_KET_THUC` |

Ma trận 37 có không JWT, JWT chủ đơn và JWT khách khác. Suite bổ sung staff JWT cho bốn trạng thái thành viên trên cả hai route, Authorization malformed/hết hạn, guest GET các trạng thái còn lại và UUID trim/chữ hoa. Ca staff là kiểm bổ sung sau sửa.

Suite dẫn xuất giữ danh tính và oracle của script 04.01. Mock giữ cả hai loại đơn, diễn giải projection text và predicate guest từ SQL thực tế. Chỉ PATCH P1 vẫn dùng biểu diễn từ Number parser. GET guest kiểm toàn bộ object và snapshot. GET theo ID kiểm exact keys đã duyệt ở 04.02. Với 404, GET dừng trước detail. POST mỗi request có ROLLBACK/RELEASE, không ghi, không COMMIT thành công. So toàn fixture gồm đơn, tiền, lựa chọn, điểm, lịch sử điểm và lượt voucher. [Suite dẫn xuất](../../../backend/test/order-public.test.js)

JSON 404 quan sát cho cả hai route:

```json
{"error":{"code":"NOT_FOUND","message":"Khong tim thay don hang"}}
```

JSON hủy thành công với dữ liệu tổng hợp:

```json
{"id":101,"ma_don":"QA-101","trang_thai":"HUY","tong_tien_hang":72600,"tien_giam":10000,"thanh_tien":62600}
```

Trace thành công `BEGIN → SELECT FOR UPDATE → UPDATE → INSERT log → COMMIT → RELEASE`. Oracle kiểm đúng hàng đã khóa, lý do trim, timestamp, đúng một log và actor NULL kể cả gửi JWT, PATCH chính chủ ghi actor thành viên. Fault sau UPDATE, sau INSERT log, trước khi mô hình áp dụng COMMIT và lỗi RETURNING đều rollback. Giữ COMMIT thì HTTP chưa thành công. Hai hủy cùng đơn cho 200/409 và một log trong mô hình. Chưa kiểm kết quả COMMIT khi kết nối PostgreSQL thật bị mất.

### Double Verification

| Lượt | File | Danh tính | PASS | FAIL | SKIP | Cancelled | Todo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline 04.02 V2 | 26 | 825 | 694 | 0 | 131 | 0 | 0 |
| Suite dẫn xuất riêng | 1 | 99 | 99 | 0 | 0 | 0 | 0 |
| Suite GET riêng | 1 | 69 | 69 | 0 | 0 | 0 | 0 |
| 04.03 V1 | 27 | 924 | 793 | 0 | 131 | 0 | 0 |
| 04.03 V2 | 27 | 924 | 793 | 0 | 131 | 0 | 0 |

Node v24.11.1, mỗi file một process bằng `node --test --test-isolation=none --test-reporter=tap backend/test/<file>.test.js`. Bảy cờ ORDER, SHIFT, BRANCH, EMPLOYEE, PRODUCT, VOUCHER và REPORT SQL đều đặt 0. 823 danh tính cũ giữ kết quả và lý do SKIP. Hai vòng khớp 924 danh tính và manifest giữ nguyên tại ba mốc. 793 PASS riêng biệt đã gồm các test của file mới.

| Case | Tên 04.02 | Tên và yêu cầu 04.03 |
| --- | --- | --- |
| GET-P01 | public UUID vẫn đọc được guest và đơn thành viên cùng DTO cũ | public UUID giữ DTO guest và trả 404 chung cho đơn thành viên. Mock áp dụng predicate guest trong SQL. |
| GET-P02 | public UUID giữ mã 400/404 và chặn số unsafe trong DTO dùng chung | public UUID giữ 400, chặn guest unsafe và ẩn đơn thành viên unsafe. Fixture guest dùng cho 500, kiểm member 404 cùng JSON vắng mặt. |

PUBLIC-P02 dùng transport test phát tín hiệu abort khi vẫn có thể trả response và mô phỏng framing sai kích thước để parser Express thật xử lý. Ca khác đặt stream ở trạng thái parser ngoài dự kiến để kiểm 500 và gửi body thiếu Content-Type để kiểm 400. Không suy ra socket client ngắt thật sẽ nhận được HTTP response.

### PostgreSQL, legacy và consumer

PostgreSQL 15.20 local qua guard ở `127.0.0.1:5432`, `nhom36_test`, `nhom36_tester` non-superuser, SSL false. Snapshot read-only 19/19 bảng khớp `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`, 66 đơn, 3 voucher, 0 fixture và phiên khác, sequence 381. Không ghi hoặc cấp quyền. Còn chờ 04.05 cho SQL projection, driver BIGINT, Unicode/NUL, quan sát row lock, rollback, terminal vs chốt ca và oracle SQL. 04.03 xác nhận các API qua mock. [Guard](../../../backend/test/support/testDatabase.js) · [Snapshot](../../../backend/test/support/orderIntegration.js#L220)

- P2 PR #10 `055cc188170ea3a0821a6076351cceaefc30d667`, `admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java:17–21` nhận danh sách trực tiếp. `DonHangResponse.java:6–10` không dùng UUID. 04.06/giai đoạn 8 kiểm envelope, kiểu ID/tiền và polling.
- P3 PR #12 `37dfc50ab59017bacf3ca4dd2a34156cfbfd504e` poll qua UUID ở `client-flutter/lib/screens/order_track_screen.dart:89,106–115`, hủy ở `:677–679`, dùng mã đã lưu ở `:745`. `client-flutter/lib/models/cart_model.dart:31–33,421,433–444` tự tạo và giữ UUID. Guest giữ UUID. Thành viên lưu ID từ create/replay, đọc bằng ID + JWT và hủy qua PATCH. Giữ UUID cho retry cùng intent/principal, khôi phục phiên JWT và dữ liệu đơn khi hết hạn, giữ giỏ tới khi biết kết quả create, xử lý 403/404/409 và giữ polling. QA consumer chờ 04.06/giai đoạn 8.
- Main `005b2b0b6e2e119a82bd2b714d7be7cd1fe38a4d` còn đọc danh sách và dùng `auth.sdt` ở `order_track_screen.dart:85,452`. PR #12 đã đổi hai đoạn đó. Không sửa app trong lượt này.
- Schema dùng `khach_id NULL` cho guest. FK `ON DELETE SET NULL` có thể tạo cùng trạng thái nếu tài khoản bị xóa. Phạm vi C19 căn cứ trên liên kết hiện có. [Schema](../../../backend/db/schema.sql#L365)

### Integrity cuối lượt

Trong 84 file cũ chỉ đổi controller, router, app mount và hai expectation GET-P01/P02 cùng nhánh mock trực tiếp. 80 file còn lại khớp hash. Khối quote/create/replay, GET list/detail ID, PATCH, parser chung, auth, db, schema, 17 unit test P1 và support giai đoạn 3 giữ nguyên. Contract §1–14 giữ 78.250 byte. Evidence §04.02 giữ 13.672 byte và evidence giai đoạn 3 giữ nguyên file. AGENTS dẫn chiếu seed cho mật khẩu demo thay cho bản rõ, để ZIP chứa đúng toàn văn đã cập nhật mà không kèm mật khẩu. Index trống. 04.03 **PASS** về QA mock/unit, chờ nghiệm thu trước 04.04.

## 04.04 — PATCH trạng thái, log, điểm và chính thức hóa CC–KT

PM đã nghiệm thu 04.03. Checkpoint chính thức **30/71 (42,25%)**, giai đoạn 3 **5/7**, giai đoạn 4 **3/6**, P4 **20/24 (83,33%)**. 04.04 đã đạt QA HTTP mock/unit, chờ BA/PO review và PM nghiệm thu. QA-DEBT-03.06 vẫn BLOCKED ở giai đoạn 7, repair budget 2/2, 03.07 pending. PostgreSQL QA 04.05 chưa chạy. [Hợp đồng PATCH](../../api-contract.md#155-patch-trạng-thái-hủy-và-điểm) · [Quy tắc chính thức §16](../../api-contract.md#16-quản-trị-thay-đổi-theo-cckt)

### Baseline và integrity lịch sử

Branch `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Đầu lượt 24 đường dẫn gồm 11 tracked thay đổi, 13 untracked, index trống. Revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`.

| Đối tượng | SHA-256 |
| --- | --- |
| Manifest 81 file lịch sử | `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` |
| Manifest 83 file Repair 2 | `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5` |
| Manifest 84 file 04.02 | `59c8e9d6e1a8cbb4913162afd0441605581a0796266df23a66fa171b4c1a105b` |
| Manifest 85 file 04.03 | `69f71f78458967e4d7e3360f567e731b7006efd9185f3ce9f4556900120fa96c` |
| Manifest 87 file 04.04 | `84a56b40174feac0cf04b09ce7a1fec1a522802b748366dd872d2950af6e3323` |
| Script baseline 04.01 gốc | `df6ad0e15d63ea58f626e67209d15737d76d63f210dd1dfc6e8b2803c0b9d0de` |
| Tiền tố 30.003 byte evidence đầu lượt | `0e2a7f242cef4501572b1aed283827ec8e66cedd0178f7c5728a97e712cff7cf` |

Archive lịch sử Repair 2 khớp 83/83 file và script. Checkpoint 04.02 khớp manifest 84. Archive 04.03 ở `D:/Development/N36-QA-Archive/W13-FINAL-04.03` gồm manifest, Git metadata, hướng dẫn và 12 bản gốc. Manifest dùng các dòng SHA-256/path UTF-8 ghép bằng hai ký tự literal backslash và n, bỏ dấu phân cách cuối. [Baseline 04.01](W13-FINAL-03-pricing-orders.md#w13-final-0401--pre-change-evidence)

### Bảng CC–KT và căn cứ

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 04.04 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. State machine P1 và oracle ID, tiền, điểm ở PATCH-A/N/D. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Guard số, điểm nguyên tử, log và rollback ở PATCH-N/D/T. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Chặn so quyền bằng số bị làm tròn và che dữ liệu ngoài phạm vi ở PATCH-A03/A07/N06. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Quyền theo vai trò, chi nhánh hiện tại và chủ đơn ở PATCH-A. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng đánh giá bảo toàn. DTO mutation giữ đúng sáu trường và không mở ra capability ở PATCH-N/D. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Giữ chuyển trạng thái, công thức điểm và lượt voucher ở PATCH-A/D/T08. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Parser và Unicode/NUL dùng cùng quy ước public ở PATCH-P/V. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Bảo toàn GET, C19 và các suite cũ qua Double Verification. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. INT4211 C.3 và UC-03/04 đối chiếu lỗi, quyền, transaction và điểm. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng đánh giá phạm vi cho từng hạng mục. Chỉ thay PATCH và adapter trực tiếp, giữ khóa hiện hành. |

| Mã | Định nghĩa lịch sử | Áp dụng 04.04 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Giữ state machine, giao thức transaction và quy tắc điểm, log, voucher của P1. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Bổ sung HTTP mock, oracle, lỗi từng bước ghi và hồi quy cho phần kế thừa. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Áp dụng. Sửa parser, chặn NUL, bảo vệ ID/tiền/biên INTEGER và kiểm kết quả UPDATE điểm. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Áp dụng. Đồng bộ giới hạn 255 Unicode code point theo quyết định C22. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh. |

CC xác lập lý do và phạm vi. KT ghi phần việc thực tế. Quy tắc áp dụng thường trực cho P1–P4, với chủ thể gốc được ghi đúng theo công việc. [Quy trình AGENTS §12](../../../AGENTS.MD#12-quy-trình-cckt) · [Contract §16](../../api-contract.md#16-quản-trị-thay-đổi-theo-cckt)

Đối chiếu INT4211 C.3 và Đề 1, hồ sơ tuần 9, UC-03/04, AGENTS §3/§7.4, C18–C25 và schema hiện hành. Mọi dòng nguồn P1 dưới đây theo `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`. [Đề INT4211](../../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Hồ sơ tuần 9](../../../final.docx) · [UC-03](../../use-case.md#uc-03-cập-nhật-trạng-thái-đơn-kèm-âm-báo-đơn-mới) · [UC-04](../../use-case.md#uc-04-chốt-ca)

| Mã công việc | Chủ thể và revision gốc | Đường dẫn source | Căn cứ nghiệp vụ | CC | Bằng chứng trước | Mức ảnh hưởng | Quyết định PM | Thay đổi thực tế | Bằng chứng sau | KT | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PATCH-01 | P1 `c3b4a2c` | `backend/src/services/orderState.js:7–63` và `backend/src/controllers/orderController.js:543–564` | C21, UC-03, INT4211 C.3 | CC-01/04/06/08/09/10 | 17 unit test P1, C21 xác nhận quyền trước terminal | Cao với quyền và mã lỗi. CC-10 giữ nguyên state machine | Giữ vai trò, thứ tự kiểm và transition | Tái dùng helper, cung cấp ID chính xác cho phép so sánh. Giữ 403 trước tiền/trạng thái ngoài quyền | PATCH-A01–A11, 17 unit P1 [State machine](../../../backend/src/services/orderState.js#L22) | KT-01/02 | Mock PASS |
| PATCH-02 | P1 `c3b4a2c` | `backend/src/app.js:9`, `backend/src/routes/orders.js:23` | C22, INT4211 C.3, chuẩn parser §14 | CC-01/07/09/10 | C22-JSON 04.01 trả 500 với malformed và có thể chạy parser trước auth | Mã lỗi nhầm phía client. CC-10 chỉ mount PATCH | Auth trước parser, giữ giới hạn và parser chung | Mount riêng với `xacThuc` trước `docJsonDatMon` | PATCH-P01/P02, A11 [Router](../../../backend/src/routes/orders.js#L42) | KT-03/02 | Mock PASS |
| PATCH-03 | P1 `c3b4a2c` | `backend/src/controllers/orderController.js:14–17,543–577`, `backend/src/db.js:6` | C21/C22, quyền owner, quản lý và khách | CC-01/02/03/04/10 | So/bind ID qua Number có nguy cơ làm tròn. C22-ID-08 và C22-DTO cho thấy lỗi miền số ở các đường dùng Number | Cao với quyền và liên kết log. CC-10 guard cục bộ | Giữ quy tắc cũ khi số exact, từ chối sai miền | Dùng `docIdTruyVan` và `docIdPhamVi`. Cast ID đơn, chi nhánh và khách nullable. Truyền giá trị chính xác vào kiểm quyền | PATCH-A03/A04/A05/A07 và N01–N06 [Lookup và quyền](../../../backend/src/controllers/orderController.js#L651) | KT-03/02 | Mock PASS, pg driver chờ |
| PATCH-04 | P1 `c3b4a2c` | `backend/src/services/orderState.js:65–73` | C22, quy ước ghi chú, VARCHAR(255) và public cancel 04.03 | CC-01/02/06/07/10 | P1 bắt buộc/trim. UTF-16 đếm sai đơn vị đã duyệt, NUL tới tham số ghi ở mock 04.01 | Lỗi input và dữ liệu. CC-10 chỉ sửa validation lý do PATCH | 255 Unicode code point, chặn NUL, giữ thứ tự quyền/terminal | Giữ bắt buộc và trim, đổi đơn vị đếm và từ chối NUL trước write | PATCH-V02–V04, A07/A08 [Lý do hủy](../../../backend/src/services/orderState.js#L65) | KT-01/02 phần giữ, KT-03 NUL, KT-05 Unicode | Mock PASS, PostgreSQL Unicode/NUL chờ |
| PATCH-05 | P1 `c3b4a2c` | `backend/src/controllers/orderController.js:565–607`, `backend/src/db.js:6` | C22, DTO mutation và số nguyên JSON | CC-01/02/05/07/08/10 | P1 dùng SELECT/RETURNING *, số đã qua Number và serialize sau transaction | Cao với tiền và ID. CC-10 projection đúng trường sử dụng | Giữ sáu trường, kiểm trước ghi và trước commit | Cast tiền, dùng lại kiểm số chính xác. Kiểm ID RETURNING khớp đơn đã khóa và trả DTO sau COMMIT | PATCH-N05/N07/N08, T01/T02. Public cancel dùng cùng helper với phép đổi tên cơ học [UPDATE và DTO](../../../backend/src/controllers/orderController.js#L688) | KT-03/02 | Mock PASS, pg driver chờ |
| PATCH-06 | P1 `c3b4a2c` | `backend/src/services/orderState.js:12–16`, `backend/src/controllers/orderController.js:581–595` | C23, điểm từ thành tiền sau giảm | CC-01/02/06/10 | Unit P1, mock C23 và C25-01 xác nhận floor và giao dịch ở mô hình | Cao cho số dư. CC-10 giữ công thức và UPDATE cộng | Giữ điểm một lần theo transition hợp lệ | Chia nguyên cục bộ bằng BigInt trên tiền đã kiểm, giữ chỉ cộng khi thành viên có điểm dương | PATCH-D01, N04, T03/T07 [Công thức](../../../backend/src/services/orderState.js#L13) | KT-01/02 công thức, KT-03 độ chính xác số | Mock PASS |
| PATCH-07 | P1 `c3b4a2c` | `backend/src/controllers/orderController.js:581–589`, `backend/db/schema.sql:76,530` | C23 và miền INTEGER | CC-01/02/07/10 | P1 UPDATE cộng nguyên tử, chưa kiểm rowCount. PostgreSQL INTEGER có biên, chưa có ca driver xác nhận lỗi ở 04.04 | Cao với số dư và lịch sử. CC-10 giữ một UPDATE cộng, không đọc/ghi số dư tuyệt đối | Kiểm miền và đúng một dòng trước lịch sử | Guard mức cộng trước ghi. Điều kiện biên trong cùng UPDATE, 0 hoặc khác 1 dòng gây 500/rollback | PATCH-D02–D04, T07. Đồng thời hai đơn mô phỏng có hai lượt cộng [UPDATE điểm](../../../backend/src/controllers/orderController.js#L705) · [Schema](../../../backend/db/schema.sql#L524) | KT-03/02 | Mock PASS, giới hạn và concurrency PG chờ |
| PATCH-08 | P1 `c3b4a2c` | `backend/src/controllers/orderController.js:565–607`, `backend/src/controllers/caLamController.js:273–280` trên baseline C18 | C24, C18, UC-04 | CC-02/06/08/10 | C19/C23/C25 giữ snapshot và lượt voucher. C18 chỉ cộng tiền HOAN_TAT | Cao với đối soát. CC-10 giữ write set cũ | Giữ tiền đã ghi và lượt voucher | Không thay đường tính tiền/voucher hay query chốt ca. Log dùng actor đã đọc từ DB và ID đã khóa | PATCH-A06/A09, T05/T08, suite public 99 ca [Log](../../../backend/src/controllers/orderController.js#L723) · [Chốt ca](../../../backend/src/controllers/caLamController.js#L273) | KT-01/02 | Mock PASS |
| PATCH-09 | P1 `c3b4a2c` | `backend/src/controllers/orderController.js:543–607`, `backend/src/db.js:36–54` | C25, UC-03/04 | CC-02/06/08/10 | C25-01–09 mô hình khóa, rollback và các giới hạn snapshot | Cao với transaction. CC-10 giữ khóa, isolation và helper | Giữ giao thức và xác minh trước khi thay thêm | Giữ SELECT FOR UPDATE, predicate trạng thái cũ, một client/transaction và COMMIT trước HTTP 200 | PATCH-T01–T08, rollback và kết quả PostgreSQL thật hẹn 04.05 [Transaction](../../../backend/src/db.js#L36) | KT-01/02 | Mock PASS, PG chờ |

Quyền đúng thời điểm ghi và count/page cùng snapshot giữ OPEN/PARTIAL. Quy tắc CC–KT được chính thức hóa bằng tài liệu quản trị, không có API mới hoặc thay đổi tỷ lệ đóng góp.

### Đối chiếu CC bổ sung cho 04.02 và 04.03

Ánh xạ được ghi bổ sung ngày **13/12/2026** khi chính thức hóa CC. Bảng dùng bằng chứng đã có và giữ nguyên phân loại KT, kết quả và checkpoint lịch sử. CC-10 ở mỗi dòng giải thích phạm vi giữ tối thiểu. [Evidence 04.02](#0402--qa-danh-sách-và-chi-tiết-theo-id) · [Evidence 04.03](#0403--public-uuid-capability-và-bảo-vệ-đơn-thành-viên)

| Hạng mục | CC | Căn cứ, bằng chứng và phạm vi CC-10 |
| --- | --- | --- |
| GET-01 | CC-03/04/06/08/10 | GET-A05–A09/A12 xác nhận chi nhánh DB và JWT cũ. Giữ semantics, guard phạm vi quản lý tại controller. |
| GET-02 | CC-01/03/04/10 | GET-A10–A13/N08 xác nhận quyền và tránh SELECT snapshot ngoài phạm vi. Giữ quyền cũ, đổi phép đọc ID chính xác. |
| GET-03 | CC-01/07/09/10 | GET-V01–V21 xác nhận miền số và cú pháp exact. Giữ cap và các biểu diễn đã duyệt. |
| GET-04 | CC-01/06/07/08/10 | GET-V16–V22/N17 xác nhận ngày VN, count và page. Giữ hai statement và cùng predicate. |
| GET-05 | CC-03/05/08/10 | GET-D01/D02/P01 và source P2/P3 xác nhận trường không cần. Bỏ riêng `ma_client` ở hai GET xác thực. |
| GET-06 | CC-01/02/07/08/10 | GET-D01–D04/N01–N18/P02 xác nhận snapshot, ID, tiền. Chỉ đổi projection read và guard số, giữ parser chung. |
| GET-07 | CC-06/08/10 | GET-P01/P02 và 18 ca hủy tập trung bảo toàn public tại 04.02. C19 triển khai ở bước riêng. |
| UUID-01 | CC-03/04/05/08/10 | 37 ca C19 và PUBLIC-A kiểm cùng 404, giữ DTO guest. Thêm một điều kiện ở lookup public. |
| UUID-02 | CC-02/03/04/06/08/10 | C19 cancel/PUBLIC-T giữ đúng một log, actor NULL và rollback. Thêm điều kiện guest trong cùng khóa đơn. |
| UUID-03 | CC-01/07/09/10 | PUBLIC-P01–P03 khớp lỗi JSON và precedence đã duyệt. Mount riêng, tái dùng parser, giữ parser chung. |
| UUID-04 | CC-01/02/07/10 | PUBLIC-V01/V02 khớp trim, NUL và Unicode. Chỉ can thiệp validator lý do public. |
| UUID-05 | CC-01/02/07/08/10 | PUBLIC-N01–N05/T01/T02 so ID và tiền trước ghi/commit. Dùng projection chính xác và giữ sáu trường. |

### QA và Double Verification

| Lượt | File | Danh tính | PASS | FAIL | SKIP | Cancelled | Todo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline 04.03 V2 từ evidence | 27 | 924 | 793 | 0 | 131 | 0 | 0 |
| PATCH mới, lượt focus đầu | 1 | 116 | 82 | 34 | 0 | 0 | 0 |
| PATCH mới, lượt focus cuối | 1 | 116 | 116 | 0 | 0 | 0 | 0 |
| Public 04.03, focus sau đổi adapter | 1 | 99 | 99 | 0 | 0 | 0 | 0 |
| GET 04.02 và Unit P1, focus riêng | 2 | 86 | 86 | 0 | 0 | 0 | 0 |
| 04.04 V1 | 28 | 1040 | 909 | 0 | 131 | 0 | 0 |
| 04.04 V2 | 28 | 1040 | 909 | 0 | 131 | 0 | 0 |

34 ca focus đầu sai cùng nhãn trace trong suite mới. Model trả tên đầy đủ `INSERT INTO don_hang_log`, assertion dùng `INSERT don_hang_log`. Đã sửa nhãn trong hai assertion của suite mới và chạy lại, giữ oracle HTTP, SQL và snapshot. Suite cũ giữ danh tính và kết quả.

Node v24.11.1, mỗi file một process qua `node --test --test-isolation=none --test-reporter=tap backend/test/<file>.test.js`. Cả bảy cờ SQL opt-in là 0. V1/V2 khớp 1040 danh tính, giữ 924 danh tính baseline và 131 lý do SKIP. Manifest 87 file khớp ở ba mốc. 909 PASS là số ca riêng biệt, gồm 116 mới. [Suite PATCH](../../../backend/test/order-status.test.js) · [Adapter SQL/transaction](../../../backend/test/support/orderStatusHttp.js#L130)

Adapter 04.03 chỉ đổi nhánh xác định lookup theo WHERE và bổ sung kiểm projection/RETURNING text cho PATCH. Fixture, ma trận 37 ca C19, assertion exact DTO, cùng JSON 404, snapshot, actor/log và rollback giữ nguyên. 99 ca public và 69 ca GET đạt hồi quy. [Adapter public](../../../backend/test/order-public.test.js#L166)

116 test mới gồm quyền 29, parser 13, validation 21, độ chính xác 26, điểm 11 và transaction 16. Oracle điểm dùng mức kỳ vọng riêng, gồm 0, 9.999, 10.000, 47.000, 62.600 sau voucher và 105.000 đồng, biên INTEGER, overflow và UPDATE 0 dòng. Hai đơn cùng khách cộng 6 + 4 điểm trong mô hình. Giữ COMMIT cho thấy HTTP chưa thành công và dữ liệu chưa nhìn thấy từ request khác. Ca điểm/terminal lặp chỉ có một giao dịch đi tới write thành công. Log từ actor xác thực, public vẫn NULL. [Điểm](../../../backend/test/order-status.test.js#L330) · [Chốt ca trước/sau terminal](../../../backend/test/order-status.test.js#L479)

Fault được chèn sau UPDATE đơn, UPDATE điểm, INSERT lịch sử, INSERT log và trước khi mô hình áp dụng COMMIT. Oracle yêu cầu snapshot nguyên, cùng client, ROLLBACK/RELEASE. RETURNING sai miền hoặc ID an toàn nhưng sai đơn đều rollback trước điểm/log. Kết quả này không xác định outcome khi kết nối thật mất trong COMMIT. Mô hình khóa JavaScript dùng để điều khiển thứ tự, PostgreSQL cần quan sát độc lập. Test parser dùng Express thật, transport mô phỏng abort khi còn trả được response và size mismatch.

### Acceptance PostgreSQL 04.05

Snapshot chỉ đọc qua guard khớp 19/19 bảng với SHA-256 `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`. PostgreSQL 15.20 local, non-superuser, SSL false, 66 đơn, 3 voucher, 0 fixture, 0 phiên khác, sequence 381. Quyền không đổi, role hiện không có `pg_read_all_stats`. Trước 04.05 cần PM duyệt cách quan sát holder/waiter, nhận diện phiên và cleanup an toàn với quyền tối thiểu. [Guard](../../../backend/test/support/testDatabase.js) · [Snapshot read-only](../../../backend/test/support/orderIntegration.js#L220)

1. Kiểm thật BIGINT, projection, khóa Map và oracle snapshot, gồm ranh giới ngày Việt Nam.
2. Kiểm Unicode/NUL qua driver và miền INTEGER của điểm hoặc số dư. Hai đơn cùng khách phải giữ cả hai lượt cộng.
3. Quan sát holder/waiter và oracle SQL cho hai complete, hai cancel, start/chờ hủy, C19 và tranh chấp hai đường hủy guest.
4. Kiểm hoàn tất/hủy trước và sau chốt ca theo C18. Đối chiếu doanh thu, tiền mặt, chuyển khoản và đơn pending.
5. Chặn từng bước ghi và COMMIT theo harness đã duyệt. Bao phủ rollback, log/điểm đúng một lần, cleanup và snapshot độc lập trước/sau.

### Bàn giao

Trong 85 file cũ, năm file đổi đúng phạm vi gồm app, router, controller, orderState và adapter public. 80 hash còn lại giữ nguyên. Thêm suite PATCH và support cục bộ. Quote/create/replay, GET list/detail, public GET UUID, public cancel, common parser/auth/db/errorHandler, schema/seed, 69 test GET và 17 unit P1 giữ nguyên nghiệp vụ và phạm vi đã duyệt. Contract §1–14 giữ 78.250 byte. Evidence giai đoạn 3 và 30.003 byte lịch sử giai đoạn 4 giữ nguyên. Không SQL ghi, không cấp quyền, index trống. Kết quả kỹ thuật **PASS** và dừng trước 04.05.

## 04.05-A — PostgreSQL Readiness và kế hoạch Runtime QA

**CONDITIONAL.** PM đã nghiệm thu 04.04. Chỉ thực hiện Gate A read-only. Gate B cần BA/PO review, xác minh điều kiện cô lập và PM cấp phép SQL ghi riêng. Hai gate cùng thuộc 04.05. Checkpoint **31/71 (43,66%)**, giai đoạn 3 **5/7**, giai đoạn 4 **4/6**, P4 **20/24 (83,33%)**. QA-DEBT-03.06 vẫn ở giai đoạn 7, 03.06 BLOCKED, repair 2/2, 03.07 pending. [Contract §15–16](../../api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25)

### Baseline và bảo toàn archive

Branch `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`, revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`. So danh sách Git với 04.04, đủ **27** đường dẫn cùng trạng thái, **12 tracked, 15 untracked, index trống**.

| Manifest | File | SHA-256 |
| --- | ---: | --- |
| Trước SQL giai đoạn 3 | 81 | `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` |
| Repair 2 | 83 | `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5` |
| 04.02 | 84 | `59c8e9d6e1a8cbb4913162afd0441605581a0796266df23a66fa171b4c1a105b` |
| 04.03 | 85 | `69f71f78458967e4d7e3360f567e731b7006efd9185f3ce9f4556900120fa96c` |
| 04.04, giữ nguyên trong Gate A | 87 | `84a56b40174feac0cf04b09ce7a1fec1a522802b748366dd872d2950af6e3323` |

Mỗi manifest dùng UTF-8 và nối dòng bằng hai ký tự literal backslash và n, không có phân cách cuối. Archive Repair 2 và checkpoint 04.02/04.03 đã đối chiếu. Bản `D:/Development/N36-QA-Archive/W13-FINAL-04.04` có 64 mục, gồm ZIP gốc đã giải nén và kiểm hash ở 04.04, manifest đầy đủ, Git metadata, tài liệu, hướng dẫn và 28 TAP mỗi vòng V1/V2. ZIP nguồn 04.04 khớp SHA-256 `df5b4203d119c1bdff312b3f61e7cc21d6d7929117788ee07dbe67c415b76590`. Script pre-change nguyên trạng ở Repair 2 khớp `df6ad0e15d63ea58f626e67209d15737d76d63f210dd1dfc6e8b2803c0b9d0de`. Không phục hồi hoặc chạy lại gate lịch sử.

### Hai bộ luật CC–KT

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 04.05-A |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. GA-01/02 đối chiếu đúng đích và snapshot. PG19–PGF là acceptance dự kiến. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. GA-02, GA-05/06 kiểm snapshot, exit guard, đóng phiên và không ghi. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Kết nối đúng loopback qua guard, không xuất credential, không dùng quyền ngoài cấp. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. GA-03/05 đối chiếu ACL với quan hệ ledger. Chặn phiên ngoài phạm vi. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Artifact chỉ chứa metadata cần thiết, count/hash và kế hoạch oracle DTO. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. PG19–PG25 và PG18X bám C18–C25, giữ quy tắc đã nghiệm thu. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ format snapshot/manifest, guard và cách nhận diện phiên lịch sử. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Giữ source/adapter và tham chiếu acceptance liên module cùng ứng viên. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Ma trận bám §13–16, UC-01/03/04 và evidence INT4211 đã đối chiếu. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Chỉ khảo sát đọc, chọn prerequisite nhỏ nhất và đưa lựa chọn môi trường cho PM. |

| Mã | Định nghĩa lịch sử | Áp dụng 04.05-A |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Giữ nguyên phần P1, guard, test/support đã nghiệm thu và manifest 87. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Bổ sung khảo sát đọc, negative control và kế hoạch kiểm chứng trước runtime. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Không phát sinh. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không phát sinh. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh. |

CC xác lập căn cứ can thiệp và phạm vi. KT ghi công việc thực tế. Quy trình áp dụng cho P1–P4 trên mọi thành phần. Mọi ca PG trong ma trận dưới đây **dự kiến KT-02** cho kiểm chứng hành vi, chưa ghi nhận thực thi hoặc KT mới. [AGENTS §12](../../../AGENTS.MD#12-quy-trình-cckt) · [Contract §16](../../api-contract.md#16-quản-trị-thay-đổi-theo-cckt)

| Kiểm chứng Gate A | Nguồn và yêu cầu | CC | Bằng chứng | KT |
| --- | --- | --- | --- | --- |
| GA-01 guard | Đích test xác minh ở connect; adapter thay module db trước app | 02/03/04/07/10 | PostgreSQL 15.20, đích local, tester non-superuser, SSL false. Không import production db/app khi khảo sát | KT-01/02 |
| GA-02 snapshot | Baseline 19 bảng, CC toàn vẹn | 01/02/07 | Hash tổng và 19 hash/count trước–sau khớp, 66 đơn, 3 voucher, sequence 381 | KT-02 |
| GA-03 quyền | Quyền tối thiểu và quy tắc phiên ngoài ledger | 03/04/10 | Đọc ACL và metadata được phép, không SET ROLE. Tester không có quyền đọc HBA và không dùng được role cao hơn | KT-02 |
| GA-04 quan sát | Source metadata Repair 2/C18 | 02/04/07/08 | Observer nhìn đủ metadata phiên cùng role và probe SQL; không tạo blocker nghiệp vụ | KT-01/02 |
| GA-05 negative | Exit guard fail closed | 02/03/04/10 | Client cùng role và application name, khác PID/backend_start và vắng ledger. Guard gốc từ chối | KT-01/02 |
| GA-06 kết thúc | client.end cần đối chiếu từ phiên khác | 02/07/10 | Observer xác nhận worker/client phủ định biến mất, verifier xác nhận observer biến mất và 0 phiên khác | KT-02 |

### Môi trường và quan sát thực tế

Guard đọc đúng file cấu hình local, xác minh cả host/port/database/current_user/session_user/non-superuser và đóng nếu sai. Adapter cài vào `require.cache` trước khi import app, từ chối nếu đã nạp module DB. `orderIntegration` dùng client guard cho snapshot, bật adapter trước chạy app và gắn context HTTP để thu trace. `shiftIntegration` cũng cài adapter trước app. Không có fallback pool production trên các đường này. Gate A chỉ import guard và hai hàm phân loại/chờ thoát phiên có sẵn, không khởi động app. [Guard](../../../backend/test/support/testDatabase.js#L55) · [Adapter](../../../backend/test/support/integrationDatabase.js#L34) · [Order harness](../../../backend/test/support/orderIntegration.js#L300) · [Shift harness](../../../backend/test/support/shiftIntegration.js#L104)

| Kiểm tra | Quan sát ngày 13/12/2026 |
| --- | --- |
| Đích guard | PostgreSQL 15.20, `127.0.0.1:5432`, `nhom36_test`, current_user và session_user đều `nhom36_tester`, non-superuser, SSL phiên false. |
| Snapshot | `REPEATABLE READ READ ONLY`, UTC, `to_jsonb(t)::text`, COLLATE "C", newline mỗi dòng, thứ tự 19 bảng lịch sử. Tổng `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` trước/sau, 19/19 count/hash khớp, 66 đơn, 3 voucher, 0 fixture, sequence 381 và `is_called=true`. Không gọi nextval/setval. |
| Quyền | Tester không có SUPERUSER/CREATEROLE/CREATEDB, `pg_read_all_stats` MEMBER/USAGE false, `pg_monitor` USAGE false, không có role quản trị hoặc ADMIN OPTION đọc stats có thể sử dụng. Quyền đọc activity/locks và gọi blocker function có sẵn. Quyền SELECT view HBA false. Trước/sau khớp. |
| Admission | `listen_addresses=*`, Windows thấy TCP 5432 wildcard IPv4/IPv6. ACL CONNECT của PUBLIC còn bật, có 1 role đăng nhập khác đủ CONNECT theo ACL. HBA/firewall và thực tế quyền đăng nhập khác role chưa xác minh. 0 prepared transaction. |
| Setting đọc | `track_activities=on`, `autovacuum=on`, `max_connections=100`. Không đổi cấu hình, service hoặc quyền. |

| Phiên khảo sát | PID / backend_start epoch chính xác | Quan sát |
| --- | --- | --- |
| Observer | 23860 / 1797161124.926619 | Client backend qua guard, query metadata autocommit và refresh snapshot. |
| Worker đăng ký | 19468 / 1797161125.110035 | Client backend, application name `N36-GATE-A-READ-ONLY`. Thấy idle, idle in transaction với xact_start `2026-12-13 18:25:25.134233+07`, rồi active với `Timeout/PgSleep`. `pg_blocking_pids=[]`, `pg_locks` có 1 dòng, 0 đang chờ, 0 tuple. Sau ROLLBACK trở lại idle/ClientRead, xact_start null. |
| Negative control | 22116 / 1797161126.359429 | Cùng role và application name, client backend idle/ClientRead, xact_start null. Vắng ledger nên bị phân loại `unknown-client`. Guard gốc trả invariant `only-owned-ended-clients-and-autovacuum-workers-may-be-awaited`, chặn trước cleanup. |
| Final verifier | 14900 / 1797161126.420640 | Observer đã thấy worker/negative biến mất bằng metadata mới. Verifier thấy observer biến mất và 0 phiên khác. Sau khi đóng verifier, Windows xác nhận PID verifier đã thoát. |

Negative control PASS cho chặn client cùng role ngoài ledger. Không dùng DELETE hoặc fixture. Probe PgSleep chỉ quan sát wait metadata, chưa chứng minh holder/waiter hay quyền quan sát khác role. PostgreSQL cho tài khoản thường thấy session và thuộc tính chung nhưng nhiều cột bị ẩn với role khác. Quyền thống kê rộng hơn làm rõ metadata, không thay thế quyền admission và cô lập. [PostgreSQL 15 · Viewing Statistics](https://www.postgresql.org/docs/15/monitoring-stats.html) · [Predefined roles](https://www.postgresql.org/docs/15/predefined-roles.html) · [pg_blocking_pids](https://www.postgresql.org/docs/15/functions-info.html)

Script khảo sát ngoài repo `gate-a-readiness.cjs` SHA-256 `24492eb5ea07fba768d643003ab3c244f22ac1cbb700b24d7d1a69cd1f29c1c3`. Chạy bằng Node v24.11.1 từ root workspace. Artifact kèm log NDJSON chỉ chứa metadata, count/hash và phase, không có bản ghi nghiệp vụ.

### Điểm nghẽn lịch sử 03.06

| Lượt lịch sử | Điều đã chứng minh | Giới hạn |
| --- | --- | --- |
| DQ-01 | Thấy chờ khóa `Lock/transactionid`. Test dừng ở fixture teardown với `ERR_ASSERTION`, một cohort được phục hồi sau đó. | Assertion con không lưu đủ, chưa biết nguyên nhân trực tiếp. Kết thúc HTTP hoặc socket phía client không đủ xác nhận backend đã biến mất. |
| H07 | Fault trước COMMIT rollback và retry 201. Dừng ở drain với một phiên chưa định danh, cohort đã phục hồi. | Timestamps autoanalyze/autovacuum cùng khoảng chỉ là dấu hiệu thời gian. Không có backend_type của phiên tại thời điểm lỗi. |
| H01 | Fault header 500 và retry 201. Trước transaction cleanup thấy PID 19612 thiếu backend_type, backend_start, state, wait event và xact_start, phân loại `unclassified-backend`. Cohort đã phục hồi. | Danh tính PID và nguyên nhân chưa xác định. NULL không chứng minh autovacuum hay vắng transaction. |

Gate A giữ phân biệt lỗi body/rollback, lỗi guard và thiếu chứng minh teardown. Không cộng các lượt diagnostic 50/50 vào cùng một Final Gate. Timeout không thành quyền bỏ qua phiên. Final Gate 03.06 vẫn thuộc QA-DEBT giai đoạn 7. [DQ-01](W13-FINAL-03-pricing-orders.md#guard-ownership-và-phục-hồi-dq-01) · [H07](W13-FINAL-03-pricing-orders.md#h07--dữ-liệu-còn-lại-và-giả-thuyết-đã-thu-hẹp) · [H01/quyền](W13-FINAL-03-pricing-orders.md#phương-án-b-và-trạng-thái-quyền-postgresql) · [QA debt](W13-FINAL-03-pricing-orders.md#qa-debt-0306--giai-đoạn-7)

### Lựa chọn môi trường cho Gate B

**A. Instance hiện tại có điều kiện.** Ít thay đổi nhất vì guard và hạ tầng đang khớp. Trước cấp phép ghi, cần người quản trị được ủy quyền đối chiếu HBA, ACL CONNECT và giới hạn đường kết nối, đồng thời thiết lập hoặc xác nhận cửa sổ chỉ harness được dùng đúng DB/role. Cần chặn hoặc loại trừ các nguồn dùng chung role trong cả khoảng giữa kiểm phiên và cleanup, xác nhận 0 prepared transaction, kiểm lại metadata mới và negative control dưới điều kiện đó. Nếu có second role hợp lệ, chỉ dùng trong phép thử được duyệt riêng để xác nhận nhận diện/trạng thái che dữ liệu. Vai trò kiểm thử vẫn non-superuser. Một lần đọc thấy 0 phiên hoặc một lần negative cùng role không chứng minh môi trường cô lập mọi lúc. [PostgreSQL 15 · HBA](https://www.postgresql.org/docs/15/auth-pg-hba-conf.html)

**B. Instance local riêng nếu A không cô lập được.** Máy có PostgreSQL binary 15.20, `initdb`/`pg_ctl`/`psql`, ổ D NTFS trống 100.965.494.784 byte lúc khảo sát. 55432 và 55433 chưa có listener tại thời điểm kiểm. Dự kiến `D:/Development/N36-QA-PG/W13-FINAL-04.05-B`, thư mục chưa tồn tại. Chọn lại cổng trước khi khởi tạo, chỉ listen loopback và giới hạn kết nối đúng DB/role QA. Dùng tên DB/role riêng, tài khoản runtime non-superuser, không CREATEROLE/CREATEDB và không quyền mở rộng ra instance đang chạy. Bootstrap do người có thẩm quyền thực hiện trên instance mới được duyệt, cấp tối thiểu DML/sequence cho bảng fixture cần dùng và ngắt bootstrap trước gate. Chỉ áp `schema.sql`/`seed.sql` đã bảo vệ lên DB trống riêng sau khi xác minh đích. Schema có DROP, tuyệt đối không áp vào instance hiện tại. Giữ guard hiện có và review guard riêng khóa cứng đích mới, version, role, SSL và nguồn cấu hình QA. Tái kiểm baseline, luồng kết nối, sở hữu phiên, quyền, cổng log và cleanup trước khi ghi. Cuối lượt xác minh snapshot rồi đóng instance riêng theo lệnh do PM duyệt. [Schema](../../../backend/db/schema.sql)

Với cả hai phương án, ưu tiên role giống nhau cho các session harness nếu đạt isolation đã xác minh. Chỉ khi còn nhu cầu quan sát khác role mới trình admin phạm vi và cách giới hạn quyền đọc. `pg_read_all_stats` bao phủ cả instance và không phải yêu cầu mặc định. Nếu PM và admin duyệt quyền tạm thời thì đối chiếu MEMBER/USAGE trước, khi chạy, sau thu hồi và lưu evidence. Không dùng quyền signal/kill hoặc N36 tester để tự đổi cấu hình. Việc tạo instance, role/db, chuyển guard, GRANT hoặc SQL fixture đều nằm ngoài Gate A.

### Harness và cleanup dự kiến

- Đề xuất suite riêng `backend/test/order-status.integration.test.js` và support `backend/test/support/orderStatusIntegration.js`. Cờ riêng `N36_ORDER_STATUS_SQL_TEST` mặc định 0. Nếu opt-out, không nạp guard runtime, không mở pool hoặc app và ghi lý do SKIP. Không bật cờ `N36_ORDER_SQL_TEST` của 50 ca lịch sử. Hai file mới là đề xuất diff trong Gate B, chưa tạo ở Gate A.
- Tái dùng guard/adapter đã duyệt nếu chọn A, snapshot theo 19 bảng và nguyên tắc drain/observe của Repair 2/C18. Diff Gate B cần adapter theo request và client đã đăng ký, SQL trace đã lọc, barrier trước/sau câu SQL, oracle đọc độc lập và registry fixture riêng. Không sửa harness Repair 2. Nếu chọn B, dùng guard riêng và chỉ tái dùng adapter qua đường kết nối đã kiểm công khai, tránh bất kỳ dependency nào âm thầm trỏ về 5432. [Oracle và preflight cũ](../../../backend/test/support/orderIntegration.js#L198) · [Observer cũ](../../../backend/test/support/orderIntegration.js#L459)
- Ledger khóa bằng PID + backend_start text, không dùng tên phiên làm quyền. Ghi label, request/case, phase mở/đang chạy/client-ended/backend-exited và quan hệ holder/waiter. Quan sát mới từ client guard riêng, đối chiếu cả ID phiên, predicate query chuẩn hóa, wait type/event và `pg_blocking_pids`. Câu SQL chỉ lưu mẫu đã lọc và tham số chỉ dùng để kiểm trong bộ nhớ. Hai barrier được nhả theo bằng chứng SQL, không theo sleep. Nếu waiter không chờ đúng giả thuyết, ghi timeline và dừng ca liên quan để review. Đường chốt ca đọc pending có thể kết thúc mà không chờ dòng đơn.
- Sổ fixture gồm marker riêng theo lượt/case, bảng/PK đơn hoặc composite, FK và số dòng. Giữ BIGINT dạng text/BigInt, không Number. Với ID đặt tường minh phải lấy khoảng đã duyệt, kiểm khả năng biểu diễn int64, khóa/collision, UNIQUE và FK trước khi ghi. Mỗi fixture tham chiếu cohort đã kiểm soát, cấm chỉnh 66 đơn và 3 voucher mẫu. Dùng `ma_don` fixture duy nhất nếu tạo trực tiếp. Ca create thật có thể tăng sequence dù rollback, ghi trước/sau và kiểm không reset, không gọi setval để tạo ID biên. Sequence không thuộc hash 19 bảng.
- Trước cleanup, dừng nhận HTTP và drain tới khi handler/COMMIT/ROLLBACK thật đã kết thúc. Đóng client, đối chiếu backend exit từ observer. Ngoại lệ duy nhất lúc cửa sổ cleanup mở là observer/client cleanup đã đăng ký và đúng phase. Phiên lạ, PID tái dùng không khớp backend_start, metadata thiếu, giao dịch prepared/chưa rõ, timeout hoặc commit khó xác minh đều chặn. Không force-kill hoặc xóa thủ công để báo đạt.
- Trong transaction cleanup, xác minh marker/ID/counter và FK, kiểm external references, trigger/rule liên quan. Khóa đúng cohort theo kế hoạch đã duyệt, dọn child trước parent. Kiểm chính xác số dòng xóa và hash/count cả 19 bảng trước COMMIT, lệch thì ROLLBACK và dừng các suite ghi. Sau COMMIT dùng phiên mới đọc snapshot độc lập, kiểm 0 fixture và 0 phiên ngoài kiểm soát. Nếu trạng thái COMMIT chưa biết thì dừng SQL ghi, giữ evidence và trình PM xác minh độc lập.
- Oracle dùng SELECT tham số và PG cast text cho số lớn, không dùng helper production tính kỳ vọng. Đối chiếu đơn/chi tiết/lựa chọn theo FK, voucher và số dư/log/ledger theo ID. Với C18, lấy các đơn của ca qua SELECT độc lập rồi cộng BigInt theo trạng thái và phương thức. Giữ số SQL fixture tối thiểu cho đường truy vấn, quyền và driver. Các biến thể JWT, DTO và rollback lặp cùng nhánh đã có trong 37 ca C19 mock, không nhân bản toàn bộ thành 37 cohort SQL.

### Ma trận acceptance dự kiến

50 mục thiết kế dưới đây gồm ca runtime, hai probe read-only và một số mục dẫn chiếu cùng lượt chạy. Số ca thực thi sẽ được chốt khi duyệt Gate B. CC là căn cứ, KT-02 là loại kiểm chứng dự kiến. Cột cleanup dùng **Q** cho probe chỉ đọc, rollback/đóng phiên và kiểm baseline, **R** cho cohort đã dựng chỉ đọc hoặc bị từ chối, chứng minh API không ghi trước cleanup, **W** cho cohort có write set dự kiến rồi dọn theo FK/snapshot, **H** cho cohort BIGINT cần sổ text, kiểm xung đột và định danh exact ở cả khi dọn. Mọi cohort đều phải đạt quy trình cleanup chung. [C19 baseline](W13-FINAL-03-pricing-orders.md#c-c19-baseline-trước-bổ-sung) · [Contract §15](../../api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25) · [Integration C18](W13-FINAL-02-shifts-employees.md#o-0207--postgresql-integration-concurrency-và-regression)

#### PG19 · Capability C19

§15.4, ma trận C19 37 ca và PUBLIC-A của 04.03.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PG19-01 | CC-03/04/05/08 | Guest thuộc đủ trạng thái, có snapshot món/lựa chọn. | GET UUID từng trạng thái, không JWT. | 200, object guest có UUID, snapshot và exact keys. | SELECT header và detail theo FK. So DTO, audit 0 ghi. | R |
| PG19-02 | CC-02/03/04/06 | Guest CHO_PHA, có voucher fixture. | POST UUID /huy với lý do có khoảng trắng. | 200, sáu trường, actor NULL. | Một UPDATE đúng đơn, 1 log, huy_luc đúng cận đồng hồ DB. Snapshot/điểm/voucher giữ nguyên. | W |
| PG19-03 | CC-01/04/07 | Guest DANG_PHA và hai guest terminal HOAN_TAT/HUY. | POST UUID /huy từng đơn, body hợp lệ. | 400 TRANSITION_KHONG_HOP_LE hoặc 409 DON_DA_KET_THUC tương ứng. | Không UPDATE, không log mới, không đổi order hoặc voucher. Đối chiếu rollback rồi release. | R |
| PG19-04 | CC-03/04/05 | Bốn đơn thành viên ở bốn trạng thái và một UUID vắng mặt. | GET và POST UUID cho từng trạng thái. POST dùng lý do hợp lệ. | Cả hai đường trả 404 NOT_FOUND. Body đúng bằng trường hợp vắng mặt. | GET không truy vấn snapshot, POST không ghi. Hash order/detail/điểm/log/voucher khớp. | R |
| PG19-05 | CC-03/04/08 | Đơn thành viên CHO_PHA và một guest riêng. | Chạy GET/POST UUID với JWT chính chủ/staff hợp lệ, sai hoặc hết hạn. Chỉ một POST guest thành công trên fixture riêng. | Member 404 chung. Guest vẫn truy cập được, POST 200 actor NULL. | Trace public không truy vấn auth để cấp thêm quyền. Đếm log/điểm/lượt trước-sau. | W |
| PG19-06 | CC-03/04/06 | Đơn KHACH CHO_PHA, JWT của chính chủ. | GET theo ID rồi PATCH HUY với JWT. | 200 object không UUID, 200 sáu trường. | Một log actor đúng DB user, số tiền/điểm giữ nguyên. Không dùng raw capability trong artifact. | W |
| PG19-07 | CC-02/03/06 | Guest cùng fixture cho staff và public. | Chạy hai thứ tự ở PG25-05/06. | Chỉ tuyến thắng 200, còn lại 409. | Cùng oracle PG25-05/06, tính một lần thực thi mỗi thứ tự. | W |

#### PG20/21 · Scope và state machine

§15.2–15.5, UC-03, C20/C21 và PATCH-A của 04.04.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PG20-01 | CC-04/06/08 | Hai chi nhánh fixture, mỗi bên có đơn riêng. | GET list owner toàn chuỗi/lọc A. Quản lý A gửi filter B. | Owner thấy tập hợp đúng, quản lý 200 chỉ thấy A. | Đối chiếu predicate chi nhánh độc lập cho tong và page; dữ liệu khác scope không xuất hiện. | R |
| PG20-02 | CC-03/04/06 | Quản lý fixture với JWT cũ A, DB fixture đổi sang B trước gọi. | GET list/detail và PATCH hợp lệ ở B. Lặp truy cập A. | List/detail B và PATCH B được phép, GET/PATCH A trả 403. | SQL độc lập đọc chi nhánh hiện hành, so trace và log một đơn ở B. | W |
| PG21-01 | CC-03/04/05 | Đơn khách B terminal, khác chủ; thêm đơn khác chi nhánh quản lý. | GET ID và PATCH HUY bằng JWT A hoặc quản lý ngoài phạm vi. | 403 trước lộ trạng thái/tiền/chủ đơn. | 0 SELECT snapshot ngoài scope, 0 ghi, JSON lỗi không mang DTO. | R |
| PG21-02 | CC-01/04/06 | Một đơn CHO_PHA, một DANG_PHA; owner, quản lý và khách fixture. | Staff cho pha → hoàn tất, thử nhảy/chạy lại; KHACH thử hủy CHO_PHA và DANG_PHA qua ID. | Staff hợp lệ 200, nhảy 400, terminal 409. KHACH tự hủy CHO_PHA 200 và DANG_PHA 403. | So chỉ lần hợp lệ đổi trạng thái và ghi log actor đúng. Mỗi lần hoàn tất đủ điểm có ledger. | W |

#### PG22 · Projection, driver và dữ liệu

C22, AGENTS §3.2, §15.2–15.5, GET-V/D/N và PATCH-P/V/N.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PG22-01 | CC-01/02/07 | Hai BIGINT 2^53 và 2^53+1, SELECT tham số trong transaction read-only. | Probe driver trực tiếp, chạy sau cài adapter trong process riêng. | Hai giá trị text tách biệt, ghi nhận giá trị OID 20 thực tế với parser chung. | Đối chiếu chính PG bằng ::text và kiểm driver không được dùng Number cho khóa fixture. | Q |
| PG22-02 | CC-01/02/08 | Hai order ID MAX_SAFE và MAX_SAFE−1, cùng timestamp, detail/option/topping khớp từng FK. | GET list/detail theo ID, PATCH một đơn. | Đúng thứ tự, ghép snapshot đúng, JSON số exact, sáu field PATCH. | SELECT FK/tiền cast text, truy vết hai bound ID và đúng một UPDATE/log. | H |
| PG22-03 | CC-01/02/04 | Hai đơn với ID unsafe liền nhau ở chi nhánh fixture, không đụng PK có sẵn. | GET/PATCH ID unsafe, GET list branch chứa cả hai. | ID input trả 400 trước truy vấn đơn. Page trả 500 chung, không trả một phần. | So giá trị PG text khác nhau, 0 ghi, 0 snapshot nhập nhầm; kiểm binds và một page không có DTO. | H |
| PG22-04 | CC-01/02/05 | Guest nullable và thành viên. Ca tiền 0, ca tổng/giảm hoặc thành tiền tại MAX_SAFE. | GET list/detail và public UUID guest. PATCH guest để khỏi phát sinh điểm ngoài INTEGER. | ID nullable vẫn null, tiền 0 và biên exact. List/detail theo ID không có UUID, guest UUID giữ DTO. | SELECT giá trị cast text, so các trường response và write set. | W |
| PG22-05 | CC-01/02/03/05 | Header/detail hoặc option/topping fixture có số BIGINT hợp lệ ở PG nhưng ngoài miền hợp đồng. Tách fixture cho từng điểm lỗi. | GET list/detail và public guest GET. Thử PATCH cho header tiền unsafe. | 500 INTERNAL chung, không trả DTO sai hoặc ghi một phần. | So amount/ID bằng ::text, từ chối trước binder/fetch tiếp theo trong phạm vi source đã duyệt. Member UUID vẫn 404. | H |
| PG22-06 | CC-02/06/08 | Một đơn lịch sử và catalog chỉ của fixture. | GET rồi đổi tên món, giá chi nhánh và tùy chọn fixture. GET và hủy bản guest. | DTO snapshot giữ tên/tiền cũ. | Đọc catalog mới và snapshot cũ bằng SQL riêng, so chỉ status/log thay đổi khi hủy. | W |
| PG22-07 | CC-01/07/08 | Bản ghi ở trước/sát đầu ngày VN, trước/sát đầu ngày sau den, hai bản cùng tao_luc. | GET list với tu/den, status, limit/offset và branch. | Cận đầu gồm, đầu ngày kế tiếp loại, sort tao_luc DESC, id DESC. | Oracle timestamp UTC tính độc lập từ mốc VN cố định. So tong và từng ID page khi fixture không đổi. | R |
| PG22-08 | CC-01/02/07 | Các guest và member CHO_PHA riêng, lý do 255/256 code point trộn BMP/ngoài BMP và NUL đầu/giữa/cuối. | POST public cancel và PATCH hủy với quyền tương ứng. | 255 hợp lệ lưu đúng lý do trim, 256/NUL trả 400 trước ghi. | Đọc ly_do_huy, char_length và tồn tại log; ca lỗi không có UPDATE/INSERT. | W |
| PG22-09 | CC-01/02/07 | Probe riêng, không fixture nghiệp vụ. | Trong transaction read-only dùng SELECT $1::text, bind chuỗi tổng hợp có NUL. | Ghi nhận hành vi driver/server và SQLSTATE đã lọc, không suy từ HTTP. | Kiểm thử gốc chỉ SELECT, ROLLBACK khi lỗi, phiên mới xác nhận snapshot. Không log payload. | Q |

#### PG23 · Điểm

C23, §15.5, schema INTEGER của điểm, PATCH-D01–D04 và T03/T07.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PG23-01 | CC-01/02/06 | Guest DANG_PHA và member 0/9.999 đồng, mỗi đơn riêng. | PATCH HOAN_TAT bằng staff. | 200, không cộng điểm/ledger. | SELECT trạng thái, điểm và log. Một log mỗi đơn, không row lịch sử. | W |
| PG23-02 | CC-01/02/06 | Member DANG_PHA, 10.000/47.000/105.000 và đơn 72.600 − 10.000. | PATCH HOAN_TAT từng đơn. | 200, cộng tương ứng 1/4/10/6. | Oracle phép chia số nguyên từ thanh_tien ::text, so actor, một lịch sử và delta số dư. | W |
| PG23-03 | CC-01/02/07 | Điểm tính ra đúng 2.147.483.647 với số dư 0, và đơn riêng điểm vượt 1. | PATCH HOAN_TAT hai ca. | Ca biên 200, ca vượt 500 chung. | So cột INTEGER và delta exact. Với ca vượt 0 write/status/log. | W |
| PG23-04 | CC-01/02/07 | Số dư ban đầu MAX−6 và MAX−5, điểm 6 ở hai customer fixture. | PATCH HOAN_TAT. | Chạm MAX 200, vượt miền 500/rollback. | UPDATE đúng một dòng cho ca hợp lệ. Ca vượt UPDATE điểm 0 và rollback status, không ledger/log. | W |
| PG23-05 | CC-02/06/08 | Một đơn hai lần hoàn tất và hai đơn khác nhau cùng một khách. | Thực hiện PG25-01 và PG25-07. | Một lần credit/đơn, hai đơn có hai ledger. | Oracle và tính case dùng lại PG25, không cộng lặp khi báo số test. | W |
| PG23-06 | CC-01/02/10 | Member hợp lệ, chỉ fault adapter dự kiến tại UPDATE điểm. | PATCH HOAN_TAT, test adapter trả rowCount 0 trước gọi SQL nếu được PM duyệt. | 500 và rollback trạng thái, không ledger/log. | Phân biệt fault-injection với ca nghiệp vụ overflow PG23-04. Không tạo FK hỏng để ép lỗi. | W |

#### PG24 · Tiền và voucher

C24, §14.5, §15.4/15.5, UC-04 và C18.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PG24-01 | CC-02/06/08 | Một guest và một member có các voucher fixture đã ghi lượt dùng. | Hủy guest qua UUID và KHACH qua PATCH. | 200, không hoàn lượt hoặc cộng điểm. | Đối chiếu tiền snapshot/chi tiết/phương thức, số lượt, điểm, log và lịch sử. | W |
| PG24-02 | CC-02/06/08 | Một ca gồm đơn hoàn tất và đơn hủy có voucher. | PATCH chốt ca theo PG18X-03/04. | 200 chỉ tính HOAN_TAT. | Oracle aggregate độc lập theo phương thức bỏ HUY. Tính một lần với PG18X. | W |

#### PG25 · Concurrency PostgreSQL

C25, §15.5, C19, PATCH-T03–T07 và source P1.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PG25-01 | CC-01/02/06 | Một member DANG_PHA net 62.600, khách có số dư đã biết. | Hai PATCH HOAN_TAT. Giữ bên thứ nhất sau UPDATE trạng thái, bên hai chờ SELECT đơn FOR UPDATE. | 200/409 terminal. | Quan sát blocker và một UPDATE trạng thái, điểm +6, 1 ledger, 1 log actor thắng, voucher không đổi. | W |
| PG25-02 | CC-02/04/06 | Một đơn CHO_PHA. | Hai PATCH HUY của staff. Holder giữ sau UPDATE trạng thái, waiter chờ khóa đơn. | 200/409. | Một log/actor, 0 điểm/ledger, tiền và voucher không đổi. | W |
| PG25-03 | CC-02/04/06 | Một member CHO_PHA. | Staff PATCH DANG_PHA giữ sau UPDATE, KHACH PATCH HUY chờ khóa đơn. | Staff 200, KHACH 403. | Chỉ một log CHO_PHA→DANG_PHA, không đổi số điểm hoặc lượt. | W |
| PG25-04 | CC-02/04/06 | Một member CHO_PHA. | KHACH PATCH HUY giữ sau UPDATE, staff PATCH DANG_PHA chờ khóa đơn. | KHACH 200, staff 409. | Một log HUY actor KHACH, 0 ledger, voucher và tiền nguyên. | W |
| PG25-05 | CC-02/03/04/06 | Một guest CHO_PHA có voucher fixture. | POST hủy public giữ sau UPDATE, staff PATCH HUY chờ khóa đơn. | Public 200, staff 409. | Cùng một hàng đã khóa, một log actor NULL, 0 ledger, lượt và tiền nguyên. | W |
| PG25-06 | CC-02/03/04/06 | Một guest CHO_PHA có voucher fixture. | Staff PATCH HUY giữ sau UPDATE, POST hủy public chờ khóa đơn. | Staff 200, public 409. | Một log actor staff, 0 ledger, lượt và tiền nguyên. | W |
| PG25-07 | CC-01/02/06 | Hai đơn DANG_PHA của cùng khách, điểm 6 và 4. | Giữ holder sau UPDATE điểm, waiter khóa đơn riêng rồi chờ tại UPDATE nguoi_dung. | Cả hai 200 nếu số dư đủ miền. | Hai log và hai ledger đúng order, tổng delta +10, không lost update, voucher nguyên. | W |
| PG25-08 | CC-02/06/10 | Một member DANG_PHA. | Giữ holder sau UPDATE đơn, waiter chờ khóa. Tiêm fault trước COMMIT holder rồi nhả. | Holder 500, waiter 200 theo trạng thái cũ đã phục hồi. | Một log và một ledger từ waiter, điểm +6 đúng một lần, voucher nguyên. | W |

#### PG18X · Giao thoa C18

§13.4, UC-04, C24/C25, ca PATCH-T08. Đường chốt ca khóa người dùng rồi ca, đọc pending bằng SELECT thường. Đường cập nhật trạng thái khóa đơn. Hai đường có thể kết thúc kiểm pending mà không đợi cùng khóa.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PG18X-01 | CC-01/02/06 | Ca fixture có đơn CHO_PHA/DANG_PHA đã commit. | PATCH chốt ca bằng quản lý mở ca. | 409 CON_DON_CHUA_KET_THUC, danh sách đúng mã fixture. | SELECT pending cùng ca độc lập, ca còn DANG_MO, snapshot tài chính không ghi. | R |
| PG18X-02 | CC-02/06/08 | Đơn cuối ca DANG_PHA, transition terminal chưa commit. | Giữ PATCH sau UPDATE đơn, gọi chốt. Phân biệt timeline quan sát từ SELECT pending, không giả định lock wait. | Chốt đọc trước commit thấy pending và trả 409. Sau commit retry theo PG18X-03/04. | Quan sát đồng hồ SQL/barrier, giữ ca mở sau lần 409 và số liệu nhất quán sau retry. | W |
| PG18X-03 | CC-01/02/06 | Đơn cuối ca TIEN_MAT hoàn tất có voucher, có thêm completed CHUYEN_KHOAN. | Cho terminal commit trước chốt. Chốt với tiền kiểm đếm fixture. | 200 và snapshot đúng. | Đối chiếu doanh thu, đầu ca + thu tiền mặt, tổng chuyển khoản, chênh lệch và không đổi ca khác. | W |
| PG18X-04 | CC-01/02/06 | Đơn cuối ca HUY có voucher cộng các đơn đã hoàn tất. | Cho HUY commit trước SELECT pending, rồi chốt ca. | 200 và loại doanh thu đơn hủy. | So C18 theo SQL độc lập, không mất điểm/lượt voucher và chỉ cập nhật ca đích. | W |
| PG18X-05 | CC-02/06/08 | Đơn cuối ca DANG_PHA. | Fault cho transition rollback, sau đó chốt. | PATCH 500, chốt 409. | Order vẫn pending, ca vẫn mở, log/điểm và doanh thu không đổi. | W |
| PG18X-06 | CC-01/02/06/08/09 | Bàn, ca, khách, giá và voucher đều thuộc fixture. | POST create tính giá server → PATCH DANG_PHA → PATCH HOAN_TAT → PATCH chốt ca. | 201 → 200 → 200 → 200. | Tính độc lập từ catalog snapshot và voucher fixture. So tiền, lượt +1, điểm floor(net/10000), lịch sử, log, doanh thu, tiền mặt/chuyển khoản/chênh lệch. | W |

#### PGF · Fault-injection

C25, §15.4/15.5, transaction helper và PATCH-T01/T02, PUBLIC-T01/T03. Bắt lỗi tại adapter sau SQL thật đã hoàn thành hoặc trước gửi COMMIT, giữ nguyên production.

| Case | CC dự kiến | Fixture | HTTP hoặc probe / barrier | Kỳ vọng | Oracle sau | Cleanup |
| --- | --- | --- | --- | --- | --- | --- |
| PGF-01 | CC-02/07/10 | Member DANG_PHA có điểm dương. | PATCH HOAN_TAT, fault sau UPDATE đơn. | 500, không thành công một phần. | Phiên độc lập so trạng thái/điểm/ledger/log/voucher và snapshot fixture trước/sau. | W |
| PGF-02 | CC-02/07/10 | Member DANG_PHA, số dư hợp lệ. | PATCH fault sau UPDATE điểm. | 500, cả UPDATE điểm và đơn rollback. | Oracle trạng thái, số dư, ledger, log, voucher không đổi. | W |
| PGF-03 | CC-02/07/10 | Member DANG_PHA đủ điều kiện. | PATCH fault sau INSERT lịch sử điểm. | 500. | Không còn ledger/điểm hoặc trạng thái mới và không ghi log. | W |
| PGF-04 | CC-02/07/10 | Member hoàn tất đủ điều kiện. | PATCH fault sau INSERT log. | 500. | Cả bốn phần ghi rollback, voucher và snapshot tiền nguyên. | W |
| PGF-05 | CC-02/07/10 | Member DANG_PHA. | Giữ cổng ngay trước gửi COMMIT PATCH. Đọc độc lập trước/sau, rồi tiêm fault trước gửi. | Chưa có HTTP thành công khi cổng giữ, cuối ca 500. | Oracle thấy dữ liệu cũ, ghi rõ COMMIT chưa gửi, ROLLBACK/RELEASE. | W |
| PGF-06 | CC-02/03/07 | Guest CHO_PHA. | POST hủy public fault sau UPDATE. | 500. | Status/huy_luc/lý do và log giữ baseline. | W |
| PGF-07 | CC-02/03/07 | Guest CHO_PHA. | POST hủy public fault sau INSERT log. | 500. | UPDATE và log rollback, không điểm hoặc thay lượt voucher. | W |
| PGF-08 | CC-02/03/07/10 | Guest CHO_PHA. | Giữ cổng trước COMMIT public cancel, rồi fault trước gửi. | Không thành công khi giữ cổng, sau fault 500. | Dữ liệu cũ thấy từ phiên độc lập, ROLLBACK/RELEASE trước kiểm snapshot. | W |

### Double Verification và điều kiện dừng

04.04 giữ mốc 28 suite, 909 PASS, 131 SKIP, 1.040 danh tính, 0 FAIL/cancelled/todo. Gate A xem và archive hai TAP, không chạy lại regression. Gate B dự kiến hai vòng mặc định trên cùng ứng viên mới với 8 cờ SQL đều 0, hai vòng riêng chỉ bật cờ mới và hồi quy dependency theo danh sách PM duyệt. So manifest ba mốc, danh tính/lý do SKIP, snapshot trước/sau từng suite ghi và số liệu sequence riêng. Số PASS mới ghi từ TAP thật và không cộng hai vòng.

Hồi quy đề xuất gồm ba ca SHIFT `CLOSE quyền và không lộ đơn pending hoặc trạng thái ca ngoài quyền`, `CLOSE pending CHO_PHA, DANG_PHA, cả hai và cách ly theo ca`, `CLOSE oracle số tiền sau giảm, chênh lệch âm/dương/0 và ghi chú`. Voucher gồm `Kiểm tra mã công khai đọc giá món và trạng thái mã thật` và `Sửa và tắt mã giữ số tiền của đơn lịch sử gắn với mã fixture`. Từng file riêng, dùng tên đầy đủ và xác minh trước cấu hình chọn ca, danh tính cùng fixture hooks. Nếu guard của suite cũ không tương thích instance B hoặc tên lọc không bảo đảm cô lập, chuyển các acceptance này sang suite mới sau review, không chạy nhầm suite cũ qua 5432. PG18X-06 là hồi quy liên module mới, không thay thế 03.06. Các SQL suite còn lại giữ opt-out. [Shift cases](../../../backend/test/shifts.integration.test.js#L396) · [Voucher cases](../../../backend/test/vouchers.integration.test.js#L292)

Quyền tại thời điểm ghi, một snapshot xuyên count/page/detail, isolation mới, khóa ca/tài khoản bổ sung, phân loại guest legacy và schema điểm/ID vẫn OPEN/PARTIAL. Giữ nguyên 87/87 file, test/support, schema/seed và quyền/cấu hình PostgreSQL. Contract giữ nguyên 78.250 byte lịch sử, evidence 04 giữ 50.725 byte của baseline, evidence 03 giữ nguyên. Không SQL ghi, không fixture và không mở Gate B.

## 04.05-A.1 — PostgreSQL QA độc lập và readiness

**READY FOR PM AUTHORIZATION.** PM đã duyệt phương án B sau kết luận CONDITIONAL của Gate A. PostgreSQL QA riêng đã đạt kiểm tra readiness và đang dừng. Gate B chưa bắt đầu. Checkpoint chính thức **31/71 (43,66%)**, giai đoạn 3 **5/7**, giai đoạn 4 **4/6**, P4 **20/24 (83,33%)**. 03.06 BLOCKED và QA-DEBT-03.06 thuộc giai đoạn 7. Repair budget 2/2 đã dùng và 03.07 vẫn pending.

### A. Baseline và quyết định PM

Lượt 13/12/2026 trên `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`, revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`. Đầu vào có 27 đường dẫn, 12 tracked, 15 untracked và index trống. PM cho phép initdb, bootstrap và readiness trên QA mới. Các lệnh quản trị PostgreSQL trong lượt đều chỉ đích `D:\Development\N36-QA-PG\data` hoặc `127.0.0.1:55432`. [Phạm vi Gate A](#0405-a--postgresql-readiness-và-kế-hoạch-runtime-qa)

### B. CC–KT và đối chiếu trước/sau

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 04.05-A.1 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Đối chiếu system identifier qua control file và SQL, kiểm baseline độc lập trên QA. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. So snapshot 19/19 hai đầu trên cả hai cluster, xác minh các phiên trước khi dừng. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. ACL NTFS, IPv4 loopback, SCRAM, từ chối sai đích và lọc artifact. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Kiểm HBA thật, quyền hiệu lực từng bảng/sequence và ownership ledger hai role. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Guard tách khỏi cấu hình app. Bằng chứng chỉ có metadata, count, hash và định nghĩa constraint. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng ở mức đối chiếu phạm vi. Giữ C18–C25 và ma trận 50 mục. Readiness chứng minh điều kiện QA. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ thuật toán snapshot lịch sử, baseline tách riêng và định danh PID cùng backend_start. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Giữ nguyên adapter và test lịch sử. Adapter Gate B được đề xuất riêng sau phê duyệt. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Giữ căn cứ INT4211 C.3, §13–16 và UC-01/03/04 cho acceptance nghiệp vụ. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Chỉ cấp quyền thử nghiệm cần thiết trên cluster mới và dùng advisory lock có timeout. |

| Mã | Định nghĩa lịch sử | Áp dụng 04.05-A.1 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Giữ nguyên source P1, schema/seed, guard và harness lịch sử theo manifest 87 file. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Bổ sung guard, probe và minh chứng môi trường QA độc lập ngoài repo. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Không áp dụng. Phạm vi là điều kiện môi trường QA. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không áp dụng. Các chức năng đã đặc tả giữ nguyên phạm vi nghiệm thu trước đó. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không áp dụng. Kế hoạch acceptance nghiệp vụ giữ nguyên. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không áp dụng. Cluster, guard và probe là hạ tầng chuẩn bị QA. |

| Hạng mục | Căn cứ CC | Bằng chứng trước | Quyết định PM | Thao tác thực tế | Bằng chứng sau | KT | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bảo toàn 5432 | CC-02/03/07/10 | GA-01/02 và snapshot lịch sử | Chỉ đọc qua guard lịch sử | Hai snapshot và kiểm metadata phiên, listener, service | 19/19, SHA-256 và metadata trùng khớp | KT-01/02 | PASS |
| Cô lập QA | CC-01/02/03/10 | Gate A CONDITIONAL, port 55432 trống | Khởi tạo cluster riêng trên D | Initdb 15.20, NTFS ACL, cấu hình loopback | Control file, SQL và process khớp danh tính QA | KT-02 | PASS |
| Quyền và admission | CC-03/04/05/10 | Vai trò observer khác role chưa có trên 5432 | Dùng tester/observer riêng, quyền tối thiểu | Áp dụng HBA và kiểm quyền hiệu lực trên QA | 2 phiên được chấp nhận, 5 phiên bị từ chối đúng điều kiện | KT-02 | PASS |
| Bootstrap và oracle | CC-01/02/06/07 | Hai cặp schema/seed khớp manifest 87 file | Nạp đúng schema/seed đã duyệt vào DB trống | psql dừng khi lỗi, một transaction, snapshot đọc độc lập | 19 bảng, 30 FK và baseline mới ổn định | KT-01/02 | PASS |
| Guard, ledger, lock | CC-01/02/03/04/08/10 | GA-03/05, dấu chờ phiên cần kiểm soát | Cho phép metadata và advisory transaction lock | 9 cấu hình sai, 1 mock đích sai, metadata và 2 phiên ngoài ledger | Guard đóng khi sai đích, blocker thật được quan sát, không fixture | KT-02 | PASS |
| Kết thúc và Gate B | CC-02/05/06/08/09/10 | 50 mục acceptance đã review, TAP 04.04 | Chuẩn bị hạ tầng và dừng tại readiness | Đóng phiên, smart shutdown, so snapshot, khóa phạm vi kế hoạch | Artifact và kế hoạch sẵn sàng cho PM duyệt 04.05-B | KT-01/02 | READY FOR PM AUTHORIZATION |

Nguồn đối chiếu gồm guard lịch sử, schema/seed đã khóa và kết quả probe ngoài repo. [Guard cũ](../../../backend/test/support/testDatabase.js) · [Schema](../../../backend/db/schema.sql) · [Seed](../../../backend/db/seed.sql) · [Contract §16](../../api-contract.md#16-quản-trị-thay-đổi-theo-cckt)

### C. Instance 5432 trước và sau

Qua `ketNoiCSDLKiemThu` một phiên mỗi mốc. PostgreSQL 15.20, `127.0.0.1:5432 / nhom36_test / nhom36_tester`, non-superuser, SSL phiên false. Listener Windows `0.0.0.0:5432` PID **6516**, service `postgresql-x64-15` RUNNING PID **5072** ở cả hai mốc. So khớp postmaster start time, settings quan sát được, metadata quyền và fingerprint quyền bảng hữu hiệu của tester. Truy vấn snapshot ở chế độ chỉ đọc. Hai mốc khớp **19/19** bảng, **66 đơn**, **3 voucher**, **0 fixture** so với baseline lịch sử, `seq_ma_don last_value=381, is_called=true`.

- Aggregate SHA-256 `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`.
- Bằng chứng JSON trước/sau của database và hệ điều hành lần lượt cùng SHA-256 `2ef4d620890aec53a8b0c41474c6d0a74aca73d0ff0ce59aa72fc08dc720fbd5` và `a4ddcdbec61c3af0d9860e157b42b0f7de7e84137754d4a407c8d6f2fa075475`.

### D. Preflight và binary

`initdb.exe`, `postgres.exe`, `pg_ctl.exe`, `psql.exe` và `pg_controldata.exe` đều là 15.20 trong `C:\Program Files\PostgreSQL\15\bin`. Ổ D là NTFS, trống **100.964.048.896 byte** (~94,03 GiB) ở preflight. Thư mục QA chưa tồn tại, port 55432 trống, tài khoản Windows chạy cluster là tài khoản hiện tại có quyền ghi ổ D và không thuộc phiên nâng quyền quản trị Windows. [PostgreSQL 15 initdb](https://www.postgresql.org/docs/15/app-initdb.html)

### E. Cluster QA độc lập

| Thuộc tính | Giá trị đã xác minh |
| --- | --- |
| Data directory | `D:\Development\N36-QA-PG\data` |
| Endpoint và database | `127.0.0.1:55432 / nhom36_qa` |
| Cluster system identifier, database OID | `7718766425688974576`, `16391` |
| Encoding, collation, ctype | UTF8, C, C |
| Kết nối và bền vững | IPv4 loopback, SCRAM-SHA-256, SSL local off, max_connections 100, autovacuum/fsync/full_page_writes/synchronous_commit đều on |
| Quyền file | NTFS ACL chỉ tài khoản Windows hiện tại và SYSTEM trên root/data/config/logs/private và file credential. File mật khẩu tạm của initdb đã xóa. |
| Quản lý tiến trình | `pg_ctl` với data directory cố định. Cấu hình và runbook ngoài Git. |

Bootstrap đối chiếu system identifier từ PostgreSQL với `pg_controldata` và kiểm đường dẫn data thật. Listener, postmaster PID và binary Windows được xác minh cùng nhau. [PostgreSQL 15 pg_ctl](https://www.postgresql.org/docs/15/app-pg-ctl.html)

### F. HBA, admission và ACL

HBA runtime có đúng hai rule theo thứ tự. Rule đầu cho `n36_qa_tester,n36_qa_observer` vào `nhom36_qa` qua IPv4 `127.0.0.1/32` và SCRAM. Rule thứ hai từ chối phần còn lại trên loopback. `pg_hba_file_rules` trả hai dòng đúng cấu hình, `error = NULL`. Đã quan sát đúng một listener IPv4 loopback trên 55432. [PostgreSQL 15 pg_hba.conf](https://www.postgresql.org/docs/15/auth-pg-hba-conf.html)

| Kiểm tra kết nối thật | Kết quả |
| --- | --- |
| Tester và observer vào `nhom36_qa` | PASS, guard chấp nhận 2 role sau kiểm danh tính và ACL |
| Tester hoặc observer vào `postgres` | PASS, từ chối cả hai với `28000` |
| Role ngoài allowlist | PASS, `28000` |
| Sai mật khẩu tester | PASS, `28P01` |
| Admin ở chế độ runtime với credential đúng | PASS, `28000` |

- `n36_qa_admin` sở hữu đối tượng, dùng trong bootstrap và đã đóng phiên trước readiness.
- `n36_qa_tester` có SELECT/INSERT/DELETE trên 18 bảng cần cho API và fixture tương lai. UPDATE trên `nguoi_dung`, `ca_lam`, `ma_giam_gia`, `mon`, `mon_chi_nhanh`, `tuy_chon`, `don_hang`. USAGE trên tổng 16 sequence, gồm `seq_ma_don` và sequence của các bảng được duyệt. `danh_gia` ngoài phạm vi runtime.
- `n36_qa_observer` có SELECT trên 19 bảng và `seq_ma_don`, cùng membership `pg_read_all_stats` để đọc metadata khác role. Guard kiểm quyền ghi bảng, CREATE/TEMP, TRUNCATE, GRANT OPTION, role nâng quyền và quyền EXECUTE cancel/terminate đều vắng. Tester cũng không có quyền quản trị hoặc SIGNAL.
- PUBLIC đã được thu hồi quyền trên QA và ba DB mặc định của cluster mới. Runtime/observer chỉ có CONNECT trên QA và USAGE schema public. Cả hai role được EXECUTE riêng hàm `pg_control_system()` để đo danh tính, non-superuser.
- ACL được kiểm bằng quyền hiệu lực. Probe không gửi DML trái quyền. HBA và credential bảo vệ admission, còn ledger kiểm ownership. Một process có cùng tài khoản Windows có thể có quyền truy cập credential, nên mọi phiên chưa đăng ký vẫn chặn readiness hoặc cleanup. [PostgreSQL 15 predefined roles](https://www.postgresql.org/docs/15/predefined-roles.html)

### G. Schema/seed và baseline QA

`backend/db/schema.sql` và `backend/db/seed.sql` khớp hai bản `backend/schema.sql` và `backend/seed.sql` theo byte. SHA-256 lần lượt là `6576924f84738c7a4aa1016b5244d1f34f10b52a2f571f24050d5d5e1959ab` và `865a07a156d29ffe8f5024cab1320e06592be6a07e2093dc7427baa5eec670b6`. Đã rà lệnh đổi đích, cluster DDL, `DROP TABLE`, `DROP SEQUENCE` và extension `pgcrypto`. Các lệnh drop của schema chỉ chạy trên database QA đã kiểm trống. psql chạy `-X -w --host 127.0.0.1 --port 55432 --username n36_qa_admin --dbname nhom36_qa -v ON_ERROR_STOP=1 --single-transaction`. Bước xác minh danh tính và database trống chạy ngay trên cùng kết nối trước hai file SQL. Exit code 0.

Snapshot độc lập do observer đọc trong `REPEATABLE READ READ ONLY`, UTC, tuần tự 19 bảng. Mỗi dòng `to_jsonb(t)::text` được xếp bằng `COLLATE "C"`, băm SHA-256 theo newline, rồi băm JSON tổng hợp đúng thứ tự lịch sử. **19/19** bảng khớp trước/sau, **30 FK**, **99 constraint hợp lệ**, **4 partial unique index**. Có 58 đơn hoàn tất và 8 đơn hủy, tất cả 66 đơn đều thuộc seed. `seq_ma_don` mới **1**, `is_called=false` vì seed chỉ định `ma_don` trực tiếp. **0 fixture** phát sinh trong readiness. Kết quả không đổi sau probe.

Aggregate QA trước/sau **`f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a`**. Hash của QA được tính từ lần nạp seed mới. Mốc thời gian và giá trị sinh khi seed chạy có thể khác 5432.

| Bảng | Số dòng | SHA-256 trước và sau |
| --- | ---: | --- |
| `chi_nhanh` | 3 | `466c1d305fdd33d21b63a384d539ed01ca03a00ecae6fb473de6f3f7461fb17e` |
| `nguoi_dung` | 6 | `d824e080f6beff0570e362d4e58d26ea87c1b18cb403593e31710ac0aaa048e2` |
| `ban` | 30 | `b3aaed644cce7c1131ee9c823ec77e80ea3492ed23d56d872ee8b6991d231f3f` |
| `ca_lam` | 45 | `f3eee0d23a1815ddcdc917b6af0634cde4ba943e6ef0017bcbea58700b1cd641` |
| `ma_giam_gia` | 3 | `63a146655a24421aa0fcb35ce1765c06facc4a361421b8c384b7f48a4dbd1742` |
| `nhom_mon` | 5 | `4b7b5138862e6449cf60ab8b546c08011e69324bfb609b743e78450b938e1908` |
| `mon` | 32 | `b27a9e1f575198b39c0dae280349131044ab6013bf811cb4f671e94be0399302` |
| `mon_chi_nhanh` | 87 | `121a9f3ced57b854c39b2c2b68c597b142a0b716bcfcdf9b32f6ae9072e111ce` |
| `nhom_tuy_chon` | 3 | `42356a1ce545f2eb5c7ee3bdcbe820105a206c273d0c63fcddc9b7accb037700` |
| `tuy_chon` | 9 | `050b639f2cbcbadf8f79e85aebf6e0617fe15c13da36282ef803c126231c87be` |
| `mon_tuy_chon` | 75 | `cbe8a3d76f7d057883a207662f526ee0135bdf2281ba070d7cd12bdef2b3e2d4` |
| `topping` | 5 | `d7113daa9f401429bb61e313aab87366bd53f19bb02bf9a02efa788b8a29265d` |
| `mon_topping` | 76 | `925d8201e5034fb57611cda61a178b8e9d7beb3c8d8bfb930979319484ab75ae` |
| `don_hang` | 66 | `0a0c3c4a00ec9ab3a79552b5bc3a507cc965e640b94601de21d24e64dea14c5a` |
| `chi_tiet_don` | 136 | `aef497c0a7ee3ff0845c8c2a8ecacef1f2ab5c23d2e1cb11eb4c9dcbc4ca2f4d` |
| `chi_tiet_don_tuy_chon` | 405 | `4cd4891e6c81684e9f90bf0e58cb61aa55d712ad0a62111e6e81f4e9bb192deb` |
| `danh_gia` | 0 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `lich_su_diem` | 26 | `233f5ef83b957e22a9f62dbbf9a6dd6ca033344270bbf76051c5a01d2ab1a385` |
| `don_hang_log` | 190 | `cc37d9679dd548d4eb1de7d06e518b057b3a774abe85adc3043416681b415441` |

### H. Guard và negative controls

Các script ngoài repo đọc file cấu hình và credential riêng dưới QA root. Guard cố định host, port, DB, role, system identifier, OID và sequence allowlist, rồi đối chiếu SQL identity và quyền hiệu lực trước khi trả client. SYSID/OID và backend_start lưu dạng chuỗi. Guard đóng client nếu kết nối thành công nhưng danh tính thật hoặc ACL sai. **9/9** biến thể đầu vào bị chặn trước khi mở socket, gồm host, port, database, role, system identifier kỳ vọng sai, thiếu cấu hình, thiếu system identifier, port 5432, và thiếu OID. Mock system identifier thực tế sai xác nhận **1/1** client đã mở được đóng. Hai role đã qua guard trên PostgreSQL thật. Guard không nạp cấu hình production hoặc harness 5432.

### I. Quan sát metadata khác role

Observer xác minh worker **20216**, `backend_start=1797165658.684627`, `backend_type=client backend`. Worker đi từ `idle in transaction / Client / ClientRead` đến `active / Timeout / PgSleep` trong cùng transaction đọc, `xact_start=1797165658.812094`. Ledger dùng `PID + backend_start` làm khóa, xác minh cả role và application_name. Một phiên cùng runtime role và application_name, và một phiên observer ngoài ledger với cùng application_name đều khiến điều kiện cleanup bị từ chối. Negative control thiếu danh tính hoặc `backend_type=NULL` cũng bị chặn. [PostgreSQL 15 statistics](https://www.postgresql.org/docs/15/monitoring-stats.html)

### J. Advisory holder/waiter

| Quan sát | Kết quả |
| --- | --- |
| Holder | PID **23692**, `backend_start=1797165660.442031`, advisory ExclusiveLock granted |
| Waiter | PID **20532**, `backend_start=1797165660.491753`, state active, wait event Lock/advisory và đúng câu probe |
| Blocker và quan hệ lock | `pg_blocking_pids(20532)=[23692]`. `pg_locks` cho thấy cùng resource, holder granted, waiter chưa granted. |
| Nhả khóa và đóng phiên | Holder rollback, waiter lấy khóa, danh sách blocker rỗng, waiter rollback. Dùng lock timeout 5 giây. |

Probe chỉ khóa advisory theo transaction trên khóa tổng hợp, không khóa hàng/bảng nghiệp vụ, không tính vào C25 hoặc 50 mục acceptance.

### K. Vòng đời phiên và shutdown

Observer kiểm SQL xác nhận worker, holder, waiter và hai phiên ngoài ledger đã biến mất theo cặp PID + backend_start. Trước khi đóng, chỉ còn observer. `client.end()` đóng kết nối observer. Việc chính observer đã biến mất được xác nhận bổ trợ bằng shutdown của instance, `pg_ctl status` báo không có server, không còn pidfile và port 55432 không có listener. Control file ghi `shut down`. PIDs postmaster QA đã quan sát là **24684**, **19760**, **17808**. Tất cả đã thoát.

Lần đầu xác minh restart gộp vào một lệnh PowerShell có bắt stdout làm việc chờ tiến trình kéo dài. Cổng 55432 đã bind trong lần đó và cluster được dừng riêng bằng `pg_ctl -m smart`. Chạy lại từng lệnh start, stop riêng xác nhận thành công theo runbook. Cluster hiện dừng và giữ lại data/config/roles. Không thao tác với Windows service cũ.

### L. Điều kiện mở Gate B

- PM duyệt riêng chính xác adapter, fixture, SQL ghi và cleanup trên QA 55432. `N36_ORDER_STATUS_SQL_TEST=0` mặc định không mở kết nối. Giá trị 1 chỉ dùng QA guard mới. Bảy cờ SQL lịch sử vẫn opt-out trong các lượt chạy suite mới.
- Đề xuất triển khai `order-status.integration.test.js` và `orderStatusIntegration.js` sau duyệt. Mọi client và giao dịch đi qua guard và ledger theo cặp PID + backend_start. Observer riêng đọc oracle. Runtime dừng nếu baseline, danh tính, ACL hoặc metadata ngoài ledger không đạt.
- PM cần duyệt DML giới hạn cohort fixture và cleanup đúng ID theo thứ tự FK. Chỉ tiêm fault trên adapter test, giữ production transaction. Dùng SQL độc lập để so C18–C25, kiểm khóa hàng nghiệp vụ, rollback và snapshot. Nếu đã có commit fixture, cleanup chỉ tiến hành khi ownership được xác minh. So 19/19 và báo biến động sequence riêng, không reset hay reseed.
- Giữ nguyên SHA-256 ma trận **`6a9384bae746c442efa61d096a6cd1101356e890877d84ea517f12418096ee2d`**, đủ **50 mục** (PG19 7, PG20/21 4, PG22 9, PG23 6, PG24 2, PG25 8, PG18X 6, PGF 8). Giữ Double Verification 04.04. PM duyệt hai vòng, phạm vi hồi quy C18/voucher và điều kiện dừng trước khi chạy. Hồi quy dependency chuyển sang adapter mới nếu test cũ vẫn ghim 5432. Không tính một test nhiều lần nếu phục vụ nhiều acceptance.

### M. Integrity và bàn giao

Manifest **87/87** khớp và aggregate `84a56b40174feac0cf04b09ce7a1fec1a522802b748366dd872d2950af6e3323`. Các manifest lịch sử, TAP 04.04 và ZIP Gate A đã được đối chiếu hash. Evidence trước lượt giữ nguyên **91.981 byte** SHA-256 `ff3216292313947a241be79b611b20cd63b170dafdb6d8edb9c99f2292a67471`. Contract §1–14 giữ nguyên **78.250 byte** SHA-256 `21b164443aeffcacf0bcd972e81c9dffb90986fe0f25fc95a7b22846faa44cbc`. Source và test đã review giữ nguyên. Không chạy lại 909 test mặc định. Gói `N36/W13-FINAL-04.05-A.1-full-text.zip` ở Windows Known Folder Desktop chứa bốn tài liệu, script thực tế, cấu hình không nhạy cảm, snapshot hash/count, evidence probe đã lọc, manifest, ma trận, runbook và SHA256SUMS. Gói được giải nén để xác minh từng file.

### N. Kết luận

**READY FOR PM AUTHORIZATION** cho phạm vi 04.05-B nêu trên. Kết quả chỉ xác nhận điều kiện môi trường độc lập. Vấn đề gốc H01/PID 19612 của 03.06 chưa được xác định trong lượt này. Gate B chưa chạy. Checkpoint **31/71 (43,66%)**, giai đoạn 4 **4/6**. QA-DEBT-03.06 vẫn ở giai đoạn 7.

## W13-FINAL-04 — ROUND 1/2: Runtime QA và Backend handover

**READY FOR ROUND 2.** 04.05-B đạt 50/50 mục acceptance. 04.06 hoàn thành bàn giao Backend ở mức HTTP/contract. BA/PO review và PM nghiệm thu trước khi cập nhật checkpoint. Chính thức **31/71 (43,66%)**, giai đoạn 4 **4/6**, P4 **20/24 (83,33%)**. Đề xuất xem xét 04.05 và 04.06 sau Round 2, tối đa **33/71 (46,48%)**. QA-DEBT-03.06 vẫn ở giai đoạn 7, 03.06 BLOCKED, 03.07 pending, repair 2/2 đã dùng.

### Baseline và quyết định PM

PM áp dụng hai lượt từ giai đoạn 4. Round 1 triển khai phần còn lại và tự kiểm thử. Round 2 xử lý lỗi và kiểm chứng cuối. PR #11 đóng và MERGED vào main tại `58b425127334fdcc03cd06b546e846441fa4a172`, từ `005b2b0b6e2e119a82bd2b714d7be7cd1fe38a4d`, head nhân viên `5123eae52e15778c75b96c41e723ad62046e7d1a`. Xác minh qua GitHub và `git ls-remote --exit-code origin refs/heads/main`. Main mới là checkpoint tích hợp nhân viên. Source của main chưa có giao thức khóa dòng người dùng khi mở ca hoặc các thay đổi giai đoạn 1–4 của ứng viên local. PR #13 tạm ngưng theo chỉ thị PM. [PR #11](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/11) · [Giao thức mở ca local](../../../backend/src/controllers/caLamController.js#L115)

Branch `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`, revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`. Baseline đầu lượt 27 đường dẫn, 12 tracked, 15 untracked, index trống. Đã lưu baseline tại `D:\Development\N36-QA-Archive\W13-FINAL-04-ROUND1-BASELINE` với 109 mục đầu vào đã kiểm từng SHA-256. Toàn bộ 87 file nguồn bảo vệ khớp `84a56b40174feac0cf04b09ce7a1fec1a522802b748366dd872d2950af6e3323`. Ứng viên kiểm thử khóa trước khi chạy, **89 file** với SHA-256 `b49394566c8c5dfc186d91df9ecbe21d7ae5625d024d65cf3cd5c76fe4233414`. Hash guard QA cập nhật `e56582847365c0a2406d6e851d03630465c29e85fc3215264fc8a58aaa3c8e48`. Gói có manifest đầu, ứng viên và bàn giao cuối để đối chiếu riêng.

### CC–KT và quyết định

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng Round 1 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Oracle SQL riêng kiểm DTO, log, điểm, chốt ca và 50 mục acceptance. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Khóa worker, kiểm FK, rollback và so đủ 19 bảng trước và sau COMMIT cleanup. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. C19 kiểm 404 chung, guard ghim danh tính cluster và artifact loại credential/capability. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Kiểm vai trò, chi nhánh hiện hành, hai role QA và quyền SELECT danh_gia duy nhất. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Đối chiếu DTO xác thực không có UUID, và phạm vi snapshot theo hợp đồng. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. PostgreSQL thật kiểm state machine, tiền sau giảm, điểm và giao thoa C18. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ manifest lịch sử, ma trận 50 mục và đối chiếu 1.040 định danh test cũ. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Bàn giao HTTP/contract P2/P3, giữ consumer và phân công hiện tại. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Đối chiếu C18–C25, INT4211 C.3, UC-01/03/04 và evidence QA. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Chỉ thay adapter/test, quyền đọc QA, Postman và tài liệu theo phạm vi PM. |

| Mã | Định nghĩa lịch sử | Áp dụng Round 1 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Kế thừa nguyên trạng production source, schema/seed và guard lịch sử 04.04. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Thêm Runtime QA, oracle, hồi quy và bằng chứng tương thích Backend. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Không áp dụng. Lượt chạy không ghi nhận lỗi source sản phẩm cần sửa. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không áp dụng. Hành vi C18–C25 hiện hành đã được kiểm. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không áp dụng. Phạm vi Round 1 tập trung kiểm thử và bàn giao. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không áp dụng. Không có chức năng nghiệp vụ mới. |

| Hạng mục | Căn cứ, source và bằng chứng trước | Ảnh hưởng | Quyết định PM | Thao tác thực tế và bằng chứng sau | KT | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| 04.05-B · môi trường | CC-02/03/04/10. A.1 xác minh cluster nhưng tester chưa đọc đủ 19 bảng | Cần snapshot trước COMMIT cleanup | Chỉ cấp SELECT danh_gia trên 55432 | GRANT đúng bảng, guard kiểm quyền hiệu lực và HBA. Hai role qua guard | KT-02 | PASS |
| 04.05-B · đơn hàng | CC-01/02/04/05/06/07/09. P1 và ứng viên 04.04, controller `layTheoMaClient`, `huyTheoMaClient`, `doiTrangThai` | Quyền, trạng thái, DTO, điểm và log | Chạy ma trận thật trên cohort QA | Runtime PG19–PG25 và PGF đạt, SQL oracle và lock/thứ tự commit đã thu | KT-01/02 | PASS |
| 04.05-B · C18/voucher | CC-01/02/06/08/10. P1 `taoDon`, module ca `chotCa`, voucher P4 `capNhat` | Quote, tạo/replay, tiền/điểm, vòng đời ca | Chạy hồi quy giao thoa trên 55432 | PG18X-01–06, REG-CREATE-01, REG-VOUCHER-01 đạt | KT-01/02 | PASS |
| 04.05-B · regression | CC-07/08. Hai TAP 04.04 có 1.040 leaf cũ | Tách process và opt-in SQL | Một lượt chính thức trên ứng viên khóa | 1.040/1.040 định danh, trạng thái và lý do skip cũ trùng khớp. Một test opt-out mới đạt | KT-02 | PASS |
| 04.06 · bàn giao | CC-03/05/06/08/09. §14–15, UC-01/03/04, consumer dependency đã ghi trước | Android và Flutter cần endpoint/ID và xử lý conflict | Xác minh Backend, app E2E ở giai đoạn 8 | HTTP PASS, handover và hai bộ request Postman | KT-01/02 | Backend PASS, app NOT RUN |

Nguồn triển khai và vị trí đối chiếu. [Guest lookup và cancel](../../../backend/src/controllers/orderController.js#L478) · [PATCH trạng thái](../../../backend/src/controllers/orderController.js#L650) · [Chốt ca](../../../backend/src/controllers/caLamController.js#L224) · [Voucher PUT/PATCH](../../../backend/src/controllers/voucherAdminController.js#L118) · [Integration suite](../../../backend/test/order-status.integration.test.js) · [Adapter runtime](../../../backend/test/support/orderStatusIntegration.js)

### 04.05-B · quyền và an toàn môi trường

Dùng PostgreSQL 15.20 tại `127.0.0.1:55432`, DB `nhom36_qa`, OID `16391`, system identifier `7718766425688974576`. Sau kiểm danh tính trong chế độ bảo trì, admin chỉ cấp `GRANT SELECT ON TABLE public.danh_gia TO n36_qa_tester`. HBA runtime được phục hồi và kiểm hai dòng parse thành công. Admin bị chặn với `28000`. Sai DB trả `28000` và sai mật khẩu trả `28P01`. Guard yêu cầu tester và observer non-superuser, ACL đúng từng bảng/sequence. Prepared transaction và phiên ngoài ledger đều bằng 0 khi preflight.

Adapter nạp trước app và không tạo production pool. Test mặc định xác nhận flag 0 chặn trước khi nạp guard hoặc production DB. Flag 1 dùng tester cho app và transaction, observer đọc SQL oracle và metadata. Mọi phiên được xác minh bằng PID + backend_start. Lượt kỹ thuật trước khóa ứng viên tạo một cohort tối thiểu, GET 200, cleanup khớp 19/19 và không tăng sequence.

Cleanup lấy `SHARE ROW EXCLUSIVE NOWAIT` trên 18 bảng runtime có quyền ghi và `ACCESS SHARE NOWAIT` trên `danh_gia`. Cả hai role runtime không có quyền ghi trực tiếp `danh_gia`. Các bảng cha tham gia FK đã khóa chặn ghi, trigger FK có thể chạy khi cleanup xóa hàng thuộc cohort. Kiểm FK ngoài ledger trước xóa. Các phép xóa dùng PK đã xác nhận, kiểm số dòng và tính đủ 19 hash trong cùng transaction trước COMMIT. Observer so lại snapshot sau COMMIT. [PostgreSQL 15 LOCK](https://www.postgresql.org/docs/15/sql-lock.html)

### Kết quả chính thức Round 1

| Lượt | Suite hoặc mục | PASS | FAIL | SKIP | BLOCKED / NOT RUN |
| --- | --- | ---: | ---: | ---: | --- |
| Regression · 28 file cũ | 1.040 leaf, định danh, trạng thái và lý do SKIP khớp TAP 04.04 | 909 | 0 | 131 | 0 |
| Regression · suite mới, flag 0 | 51 leaf | 1 | 0 | 50 | 0 |
| **Regression tổng** | **29 file, 1.091 leaf** | **910** | **0** | **181** | **0** |
| Runtime · test độc lập | 47 test cho ma trận và 3 test bổ sung | **50** | **0** | **0** | **0** |
| Runtime · acceptance | PG19 7, PG20/21 4, PG22 9, PG23 6, PG24 2, PG25 8, PG18X 6, PGF 8 | **50** | **0** | **0** | **0** |

Regression chạy từng file trong tiến trình riêng, mọi cờ SQL bằng 0. Runtime chỉ bật `N36_ORDER_STATUS_SQL_TEST=1`, exit 0 và tắt cờ khi kết thúc. Lệnh chính dùng `node --test --test-isolation=none --test-reporter=tap`. Gói bàn giao có TAP đầy đủ, hash ma trận gốc `6a9384bae746c442efa61d096a6cd1101356e890877d84ea517f12418096ee2d` và bảng 50 ID có trạng thái. PG19-07 dùng lại PG25-05/06, PG23-05 dùng lại PG25-01/07, PG24-02 dùng lại PG18X-03/04. Các case dùng chung kết quả không được đếm thêm như test độc lập. Một lượt kiểm chứng chính thức trên ứng viên Round 1.

### Concurrency, fault và hồi quy giao thoa

- **8/8 race PG25** quan sát waiter chờ `Lock/transactionid`, kiểm `pg_blocking_pids`, `pg_locks`, cặp PID + backend_start và SQL đang chờ. Ví dụ PG25-01 holder **25596**, waiter **7624**. PG25-07 khóa cập nhật điểm giữa hai đơn khác nhau của một khách và tổng +10. PG25-08 holder rollback trước COMMIT, waiter tiếp tục. Bản ghi lock có đủ tám cặp thực tế trong `runtime-evidence.ndjson`.
- **PGF-01–08** kiểm lỗi sau ghi status, điểm, ledger, log và lỗi trước gửi COMMIT cho PATCH/public cancel. Các ca sau SQL ghi xác nhận rowCount và bản ghi trước/sau. Gác trước COMMIT xác nhận HTTP chưa trả response khi đang giữ, rồi rollback. **PG23-06** mô phỏng rowCount 0 trước khi gửi UPDATE điểm, khác với overflow thật PG23-04. REG-CREATE-01 giữ snapshot đủ 19 bảng trong cohort sau rollback ở trước COMMIT, kể cả lượt voucher đã tăng trong transaction.
- **PG18X-01–06** kiểm pending chặn chốt, đọc trạng thái pending trước terminal commit và rollback không mất pending. Oracle PG18X-03 doanh thu **112.300**, tiền mặt kỳ vọng **82.600**, chuyển khoản **49.700**, chênh lệch **7.800**. PG18X-04 chốt sau hủy, doanh thu **49.700**.
- **PG18X-06** chạy quote, kiểm voucher, tạo 201, replay 200, bắt đầu pha, hoàn tất và chốt ca. Giá thật **72.600**, giảm **10.000**, net **62.600**, voucher **+1**, điểm **+6**, doanh thu ca **62.600**, tiền mặt kỳ vọng **82.600**, chênh lệch **0**. REG-VOUCHER-01 kiểm sửa và tắt voucher vẫn giữ tiền và snapshot đơn lịch sử. Cả ba trải nghiệm dependency có TAP trong suite 55432.
- **PG22-01/09** driver với parser OID 20 theo ứng dụng nhận Number và làm trùng hai BIGINT unsafe. SELECT `::text` giữ hai giá trị khác nhau. Bind NUL qua driver bị PostgreSQL từ chối với `22021`. HTTP chặn lý do có NUL trước SQL ghi.

### Snapshot và lifecycle

| Môi trường | Trước | Sau | Sequence | Trạng thái |
| --- | --- | --- | --- | --- |
| QA 55432 | 19 bảng, 66 đơn, 3 voucher, 0 fixture | 19/19 bảng cùng digest `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a`, 0 fixture | `1,false → 2,true` | 48 cleanup có DML đã kiểm trước/sau COMMIT. Hai ca chỉ probe. Phiên ngoài và prepared transaction đều 0. Smart shutdown PASS, port đóng. |
| Lịch sử 5432 | Guard cũ, chỉ đọc | 19/19 cùng digest `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`, 66 đơn, 3 voucher, 0 fixture | `381,true` hai đầu | PID listener IPv4 6516 và service 5072 cùng settings/quyền hiệu lực đã đối chiếu giữ nguyên. |

Hai lần cấp mã đơn tương ứng create thành công và create rollback. PostgreSQL sequence tiến độc lập với rollback, nên giá trị 2 được giữ lại. Trước khi dừng QA, observer độc lập đọc lại đúng baseline, xác nhận không còn client khác hoặc prepared transaction. `pg_ctl -m smart` đóng QA và HBA vẫn ở runtime mode. Data giữ tại ổ D.

### 04.06 · tương thích và bàn giao

**Backend HTTP/contract PASS.** P2 có list envelope, scope chi nhánh, DTO theo ID với snapshot chính xác, mã lỗi, transition và GET lại sau 409. P3 có tách guest UUID và member ID/JWT, hủy đúng quyền, replay cùng UUID và payload của lần đặt và giá do Backend xác nhận. COMPAT-04.06 kiểm lỗi 400/401/403/404/409 và GET lại cả detail và queue. PG22 xác minh biên tiền/ID. Handover ghi polling nhận diện theo ID và điều kiện UI phát âm báo một lần, cùng ví dụ xử lý lỗi. Android và Flutter runtime **NOT RUN**, chuyển E2E thiết bị thật sang giai đoạn 8. Collection đọc và mẫu ghi fixture đã kiểm JSON và cổng chặn request. Chạy trực tiếp Postman **NOT RUN**. [Bàn giao P2/P3](../HANDOVER-ORDER-STATUS.md) · [Postman đọc](../../../postman/week13-order-status-read.postman_collection.json) · [Postman ghi fixture](../../../postman/week13-order-status-write.postman_collection.json)

### Danh sách Round 2 và QA debt

Runtime không ghi nhận lỗi nghiệp vụ FAIL hoặc release blocker mới trong phạm vi đã chạy. Tiếp tục giữ các trạng thái đã biết về quyền tại thời điểm ghi, nhất quán count/page và khả năng phân loại guest legacy.

| ID | Nhiệm vụ | Test ID | Hiện tượng | Expected/Actual | Căn cứ source | CC | KT dự kiến | Mức độ | Nguyên nhân | Phương án sửa | Retest |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R1-QA-01 | 04.05 Round 2 | PG18X-06, REG-CREATE-01 | Preflight Round 1 ghim sequence ban đầu | Dữ liệu đủ 19 bảng khớp, sequence hợp lệ hiện là `2,true`. Lần chạy tiếp cần chấp nhận mốc đã ghi nhận | [startDatabase](../../../backend/test/support/orderStatusIntegration.js#L135) | CC-02/07/10 | KT-02 | QA-DEBT | Create và rollback đã cấp số thật | Ghim sequence đầu Round 2 theo snapshot cuối Round 1 và kiểm drift riêng. Không reseed | Preflight + PG18X-06/REG-CREATE-01 |
| R1-QA-02 | 04.06 | Postman ghi | Mẫu Postman chỉ dùng khóa request fixture. Adapter cấp khóa nội bộ | HTTP thật qua test PASS. Postman độc lập NOT RUN | [createHttp](../../../backend/test/support/orderStatusIntegration.js#L206) | CC-02/03/08 | KT-02 | QA-DEBT | Suite chạy HTTP và cleanup theo cohort tự quản lý | Nếu team cần chạy bằng Postman CLI, bổ sung bridge tạo và thu hồi khóa theo cohort, giữ cổng fail closed | Verify attestation, request match và before/after snapshot |
| R1-QA-03 | C20/C25 | PG20-02, PG22-07 | Auth đọc quyền trước transaction và count/page là hai statement | Kiểm được JWT stale trước request và oracle với dữ liệu ổn định. Quyền đổi giữa request và snapshot xuyên statement giữ OPEN/PARTIAL | [Auth](../../../backend/src/middleware/auth.js#L37) · [Count/page](../../../backend/src/controllers/orderController.js#L626) | CC-02/04/07/08 | KT-02 | QA-DEBT | Boundary snapshot hiện hành của P1 đã ghi nhận | BA/PO quyết định phạm vi consistency rồi xây case race nếu duyệt | Race quyền và biến động count/page |
| R1-QA-04 | C19 | PG19-04 | Schema có thể tạo `khach_id = NULL` khi xóa tài khoản | Guest/member hiện tại PASS, khả năng phân loại lịch sử đã mất FK chưa xác minh nghiệp vụ mới | [Schema](../../../backend/db/schema.sql#L392) | CC-03/04/06 | KT-02 | QA-DEBT | `ON DELETE SET NULL` và guest cùng biểu diễn NULL | Chốt phân loại guest legacy trước khi can thiệp contract hay schema | Case legacy sau quyết định |
| R1-E2E-01 | 04.06 | COMPAT-04.06 | Chưa có lượt thiết bị Android/Flutter | HTTP PASS. UI, polling và âm báo NOT RUN | [Handover](../HANDOVER-ORDER-STATUS.md) | CC-06/08/09 | KT-02 | DEFERRED | Phạm vi Round 1 chỉ Backend | Giữ thiết bị thật ở giai đoạn 8 | E2E P2/P3 tại giai đoạn 8 |

QA debt còn lại sau Round 2 vào sổ tích lũy giai đoạn 5 nếu chưa có đích riêng. QA-DEBT-03.06 giữ giai đoạn 7 và E2E P2/P3 giữ giai đoạn 8.

### Integrity và bàn giao

Giữ nguyên **113.855 byte** đầu evidence, hash `5c83b31f694485a6d7ecf1cfd3daaa30cf03c7d1d3bfacadd804e8f32f704479`. Giữ contract §1–14 **78.250 byte**, SHA-256 `21b164443aeffcacf0bcd972e81c9dffb90986fe0f25fc95a7b22846faa44cbc`. Source/guard lịch sử 87/87, archive và ZIP A.1 được kiểm lại nguyên vẹn. Branch, HEAD, parent và index giữ nguyên. Gói Desktop/N36 `W13-FINAL-04-ROUND1-full-text.zip` có các file thêm/sửa, manifest, TAP, evidence đã lọc và SHA256SUMS để kiểm khi giải nén.

## W13-FINAL-04 — ROUND 2/2: Final Verification và đóng giai đoạn 4

**READY FOR PHASE 4 ACCEPTANCE.** 04.05 Final Verification **PASS**, 04.06 Backend HTTP/contract **PASS**. Đề xuất PM nghiệm thu 04.05 và 04.06, đưa giai đoạn 4 lên **6/6** và FINAL SPRINT lên **33/71 (46,48%)**. Checkpoint chính thức hiện vẫn **31/71 (43,66%)**, giai đoạn 4 **4/6**, giai đoạn 3 **5/7**, P4 **20/24 (83,33%)**. Việc nghiệm thu, đồng bộ Git và phát hành thuộc quyết định PM. Hai lượt triển khai của giai đoạn 4 đã hoàn thành.

### A. Baseline và Git

BA/PO đã REVIEW PASS Round 1. Nhánh `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. `git ls-remote --exit-code origin refs/heads/main` xác nhận main `58b425127334fdcc03cd06b546e846441fa4a172` có PR #11 đã merge. Round 2 giữ ứng viên local và trạng thái tạm ngưng PR #13. Baseline đầu lượt **32 đường dẫn**, 12 tracked thay đổi, 20 untracked, index trống. [PR #11](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/11)

ZIP Round 1 SHA-256 `b7db2d23fc9bfb4c8dfb38d815ae80bb8b9503b619f032fddaa14e9480166097`, 79 mục đã kiểm. Đã archive 79 mục cùng ZIP gốc tại `D:\Development\N36-QA-Archive\W13-FINAL-04-ROUND1`. Archive baseline Round 1 trước đó có 109 mục được xác minh. Manifest bảo vệ **87/87** khớp `84a56b40174feac0cf04b09ce7a1fec1a522802b748366dd872d2950af6e3323`. Manifest Round 1 có **89 file ứng viên** và **96 file bàn giao**, SHA-256 tương ứng `b49394566c8c5dfc186d91df9ecbe21d7ae5625d024d65cf3cd5c76fe4233414` và `e49089d8691979180b16c6ac786d9d1963b5880a0efb6e43e2d418d4c9d7168d`.

### B. Quyết định PM và CC–KT

Từ giai đoạn 4, PM đặt mục tiêu hoàn thiện **80% phạm vi tổng thể** phục vụ phát hành và bảo vệ. Dung sai tối đa **8% trong phạm vi mục tiêu** chỉ áp dụng cho vấn đề không nghiêm trọng đã có hồ sơ quản lý. Dung sai là mức trần, không phải chỉ tiêu tạo lỗi. Các yêu cầu bắt buộc của giảng viên giữ hiệu lực đầy đủ. Lỗi bảo mật, phân quyền, sai tiền, mất dữ liệu hoặc transaction không nguyên tử vẫn chặn phát hành. Giữ đúng trạng thái PASS, FAIL, BLOCKED và NOT RUN. Ưu tiên luồng nghiệp vụ chính, tối đa hai Round mỗi giai đoạn và chuyển QA debt theo phạm vi đã duyệt. Trong Round 2, kết quả đạt theo tiêu chí kiểm thử hiện hành, không cần dùng dung sai. [Quản trị tiến độ](../../../PLAN.md#13-quản-trị-final-sprint-từ-giai-đoạn-4) · [Quy trình CC–KT](../../../AGENTS.MD#12-quy-trình-cckt)

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng Round 2 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Đối chiếu lại 50 mục acceptance, oracle độc lập và số liệu liên module. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Kiểm 19 bảng, 48 cohort cleanup, sequence độc lập và rollback trên PostgreSQL. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Kiểm đúng đích, fail closed, quyền truy cập và giới hạn đưa capability vào artifact. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Kiểm guest/member, quản lý theo chi nhánh, quyền QA và backlog đổi quyền trong request. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Giữ DTO, snapshot và điều kiện dữ liệu có thể được công khai. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Xác minh state machine, giá server, lượt voucher, điểm và giao thoa chốt ca. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ 87 file bảo vệ, ma trận và định danh toàn bộ test qua hai Round. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Xác nhận HTTP/contract P2/P3 và giữ phạm vi E2E ở giai đoạn 8. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Duy trì yêu cầu bắt buộc của đề và đối chiếu C18–C25. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Giới hạn sửa harness vào mốc sequence, giữ nguyên tải kiểm và quyền SQL. |

| Mã | Định nghĩa lịch sử | Áp dụng Round 2 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Kế thừa nguyên trạng source P1 và production candidate của Round 1. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Cập nhật mốc preflight của harness và bổ sung bằng chứng xác nhận cuối. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Không áp dụng. Thay mốc sequence thuộc harness QA. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không áp dụng. Hợp đồng nghiệp vụ giữ phạm vi đã duyệt. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không áp dụng. Round 2 xác minh các hành vi hiện có. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không áp dụng. Round 2 không phát sinh chức năng nghiệp vụ mới. |

| Hạng mục | Revision, nguồn và bằng chứng trước | Ảnh hưởng và căn cứ | Quyết định PM | Thao tác thực tế và bằng chứng sau | KT | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| R1-QA-01 | Ứng viên Round 1, `startDatabase`, preflight yêu cầu 1,false. Oracle cuối lượt ghi 2,true. | Chặn preflight của lượt tiếp theo. CC-02/07/10 | Ghim 2,true, đo drift riêng | Đổi đúng một dòng, so byte với archive, runtime preflight qua và kết thúc 4,true | KT-02 | Đã xử lý |
| 04.05 Final Verification | Source 04.04 từ baseline `3cf56de` và ứng viên Round 1. `doiTrangThai`, `huyTheoMaClient`, `chotCa`, `taoDon` và guard QA | Bảo toàn quyền, tiền, trạng thái, dữ liệu khi có tranh chấp. CC-01/02/03/04/06/07/09 | Một lượt regression và một lượt runtime trên 55432 | Đối chiếu TAP theo identity, oracle, khóa, fault, 48 cohort và 19 hash | KT-01/02 | PASS, đề xuất nghiệm thu |
| 04.06 handover | Contract §14–15, handover Round 1 tại baseline 96 file | Tương thích P2/P3. CC-03/04/05/06/08/09 | Giữ handover và collection, E2E ở giai đoạn 8 | COMPAT-04.06 và acceptance liên quan PASS. Thiết bị và Postman độc lập NOT RUN | KT-01/02 | Backend PASS, đề xuất nghiệm thu |
| QA debt và tiến độ | R1-QA-02–04, QA-DEBT-03.06, R1-E2E-01 | Theo dõi phạm vi chưa xác minh. CC-02/03/04/07/08/10 | Phân bổ sang giai đoạn phù hợp, checkpoint thuộc PM | Ghi tiến độ chính thức, mức đề xuất và sổ QA debt | KT-02 | OPEN/PARTIAL hoặc DEFERRED theo từng ID |

### C. R1-QA-01 và phạm vi sửa

`startDatabase` ghim `{ last_value: '2', is_called: true }` theo snapshot cuối Round 1. Hash trước `915622aa054a61eeebc0a826ee34e0c08bad3ea88b9084bc9014b2e1600bd1f3`, sau `fb2b684a0fe2ed071af3afdc8a6e2fe1f5e08173508616f8264c6f2e53e07ff4`. Bộ kiểm byte xác nhận một thay đổi. Suite giữ SHA-256 `c005c2485ba097c8ac32d60c233941b84fad11002a8263e34d4ed2cbabc0fbd5`, guard giữ `e56582847365c0a2406d6e851d03630465c29e85fc3215264fc8a58aaa3c8e48`. Script tổng hợp Round 2 kiểm mốc 2,true → 4,true và so evidence với Round 1. [Dòng sửa preflight](../../../backend/test/support/orderStatusIntegration.js#L215) · [Suite Runtime QA](../../../backend/test/order-status.integration.test.js)

### D–F. Hai lượt xác nhận trên cùng production candidate

| Hạng mục | Round 1 | Round 2 | Đối chiếu |
| --- | --- | --- | --- |
| Regression mặc định | 29 file, 910 PASS, 181 SKIP, 0 FAIL | 29 file, 910 PASS, 181 SKIP, 0 FAIL | **1.091/1.091** identity, kết quả và lý do SKIP giống nhau. Trong đó 1.040 leaf lịch sử, 51 leaf suite mới. |
| Runtime độc lập | 50 PASS, 0 FAIL, 0 SKIP | 50 PASS, 0 FAIL, 0 SKIP | **50/50** identity và trạng thái khớp. |
| Ma trận | 50 PASS | 50 PASS | **50/50** mapping và trạng thái khớp. PG19 7, PG20/21 4, PG22 9, PG23 6, PG24 2, PG25 8, PG18X 6, PGF 8. |
| Oracle, lock và fault | 8 lock, 12 bản ghi fault, các oracle từng case | 8 lock, 12 bản ghi fault, các oracle từng case | Khớp wait type, lock mode, vị trí fault, cờ gửi SQL, rollback và oracle. PID/backend_start của phiên thuộc lượt thực tế. |
| Fixture | 48 cohort ghi, 0 tồn đọng | 48 cohort ghi, 0 tồn đọng | Khớp bảng và số dòng cleanup theo case, 19 hash trước/sau COMMIT. 2 ca driver chỉ đọc. |
| Sequence QA | 1,false → 2,true | 2,true → 4,true | Mốc cuối Round 1 là mốc đầu Round 2. Drift Round 2 bằng hai lượt cấp mã đã quan sát. |

Mỗi Round chạy một lượt chính thức trên ứng viên đã khóa. Regression mỗi file một tiến trình, dùng `node --test --test-isolation=none --test-reporter=tap`, với toàn bộ cờ SQL 0. Runtime chỉ bật `N36_ORDER_STATUS_SQL_TEST=1` và đã tắt sau khi chạy. 50 mục acceptance ánh xạ tới 47 execution ma trận. Ba test thêm là REG-CREATE-01, REG-VOUCHER-01 và COMPAT-04.06. Ma trận gốc giữ hash `6a9384bae746c442efa61d096a6cd1101356e890877d84ea517f12418096ee2d`. Manifest ứng viên Round 2 **89 file** có SHA-256 `eccf9b842d37fa7ff128a6e101092ec633259694127b1595b3a4ceed41739796`. Hai lượt xác nhận cùng production candidate, với hash harness khác nhau do mốc sequence hợp lệ.

### G. Concurrency, fault và oracle

- **PG25 8/8.** Quan sát lại waiter thật qua `pg_stat_activity`, `pg_locks`, `pg_blocking_pids` và ledger. PG25-01 ghi holder **9508**, waiter **22144**, `Lock/transactionid`, ShareLock chờ ExclusiveLock. PG25-07 giữ tổng điểm +10 qua hai đơn cùng khách. PG25-08 xác nhận waiter tiếp tục sau khi holder rollback.
- **PGF 8/8.** Dữ liệu trước/sau khớp với lỗi sau cập nhật trạng thái, điểm, ledger, log và lỗi trước gửi COMMIT. COMPAT-04.06 và PGF xác nhận đúng mã lỗi hoặc chưa có response tại mốc giữ. PG23-06 kiểm rowCount mô phỏng bằng 0 khi UPDATE điểm chưa gửi. REG-CREATE-01 xác nhận rollback create và lượt voucher dù đã chạy các SQL ghi con.
- **C18 và voucher.** PG18X-01–06 giữ oracle Round 1. PG18X-03 có doanh thu 112.300 đồng, tiền mặt kỳ vọng 82.600, chuyển khoản 49.700 và chênh lệch 7.800. PG18X-06 xác nhận quote, mã, create 201, replay 200, chuyển trạng thái và chốt ca. Gross 72.600, giảm 10.000, net 62.600, voucher +1, điểm +6. REG-VOUCHER-01 giữ tiền đơn lịch sử khi sửa và tắt voucher.
- **Projection và driver.** Cùng kết quả Round 1 cho safe integer, Unicode, nullable, ảnh chụp giá và dữ liệu ngoài miền. Probe NUL của PostgreSQL trả 22021. [Nguồn PATCH](../../../backend/src/controllers/orderController.js#L650) · [Nguồn chốt ca](../../../backend/src/controllers/caLamController.js#L224)

### H. Snapshot, sequence và shutdown

| Đích đã xác minh | Snapshot trước/sau | Sequence | Cleanup và phiên |
| --- | --- | --- | --- |
| PostgreSQL 15.20, `127.0.0.1:55432`, DB `nhom36_qa`, OID 16391, system identifier 7718766425688974576 | **19/19**, 66 đơn, 3 voucher, SHA-256 `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a` | `2,true → 4,true`, drift +2 | 48 cohort cleanup chuẩn PK/FK, tester snapshot trước COMMIT, observer xác minh lại sau COMMIT và cuối lượt. 0 fixture, 0 client ngoài phiên observer cuối, 0 prepared transaction. |
| Instance lịch sử `127.0.0.1:5432` qua guard chỉ đọc | **19/19**, 66 đơn, 3 voucher, SHA-256 `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | `381,true` | 0 fixture. Quyền hiệu lực, listener PID 6516 và service PID 5072 khớp đầu/cuối lượt. |

PG18X-06 cấp một mã khi tạo thành công. REG-CREATE-01 cấp một mã khi INSERT thực thi trước rollback. Replay giữ đơn cũ. Sequence cuối được đo trực tiếp bởi observer độc lập sau suite. Chạy cluster bằng runbook ở chế độ runtime, giữ tester/observer và quyền SELECT danh_gia đã cấp Round 1. Smart shutdown xác nhận postmaster PID **18864** đã dừng, control file `shut down`, pidfile vắng, port 55432 đóng, HBA runtime nguyên hash. Cấu hình và data directory giữ trên ổ D.

### I. 04.06 Backend

**PASS** với guest UUID, member ID/JWT, scope admin, list/detail/DTO snapshot, chuyển trạng thái, hủy, lỗi 400/401/403/404/409 và refresh sau 409. PG18X-06 xác nhận replay và giá do Backend quyết định. Handover và hai collection Round 1 giữ nguyên byte. Postman độc lập **NOT RUN, DEFERRED**. Android/Flutter runtime, polling, âm báo và giao diện **NOT RUN**, thuộc giai đoạn 8. [Bàn giao P2/P3](../HANDOVER-ORDER-STATUS.md) · [Hợp đồng §15](../../api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25)

### J–K. QA debt và release blocker

R1-QA-01 đã xử lý. R1-QA-02 DEFERRED. R1-QA-03 OPEN/PARTIAL chuyển giai đoạn 5. R1-QA-04 OPEN/PARTIAL chuyển giai đoạn 6, xem xét sớm hơn nếu có rủi ro bảo mật trong luồng hiện hành. QA-DEBT-03.06 giữ giai đoạn 7. R1-E2E-01 giữ giai đoạn 8. Không phát hiện release blocker mới qua phạm vi Final Verification. [Sổ QA debt tích lũy](../../../PLAN.md#sổ-qa-debt-tích-lũy)

### L–M. Integrity và đề xuất nghiệm thu

Giữ nguyên **133.314 byte** đầu evidence, SHA-256 `81bea13fb401920d407535f49b2e028971f63879624aa3cc13769fb458f937c8`. Giữ nguyên **114.020 byte** contract Round 1, SHA-256 `65500e2536e696a7029d126521e481d020e1282449f4bc084a1b8d9ed2612445`, gồm **78.250 byte** lịch sử §1–14. Đã kiểm manifest, syntax, JSON, link, git diff --check, per-file SHA-256 và đóng gói TAP/evidence trong `W13-FINAL-04-ROUND2-full-text.zip`.

**Đề xuất nghiệm thu 04.05 và 04.06**, giai đoạn 4 **6/6**, FINAL SPRINT **33/71 (46,48%)** sau quyết định PM. Giai đoạn 3 giữ **5/7**. Checkpoint chính thức vẫn **31/71 (43,66%)** và giai đoạn 4 **4/6**. Chốt hồ sơ **READY FOR PHASE 4 ACCEPTANCE**.
