# W13-FINAL-06 · Round 1/2 — Khách hàng, điểm và đánh giá

**Round 1 PARTIAL · chờ BA/PO review.** MASTER chính thức **40/71 (56,34%)**, giai đoạn 05 **7/8 đã kết thúc theo PM**, 05.08 giữ PARTIAL. Giai đoạn 06 **0/6 đã nghiệm thu**. P4 gốc **20/24 (83,33%)**.

## Baseline và quyết định

Branch `feat/p4-final-backend`, HEAD `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`. Đã xác minh **106/106** đường dẫn từ manifest bàn giao Stage 05 Round 2 trước khi sửa, SHA-256 manifest `1d2f71438f7155c0d0c955e84435b1905b61acab697d353e2e710783bdd341ce`; ZIP `973e44c4e45c8c966b64e3ede8ac0f5379c6565b125bce8db3bbeea0897fb73a`. Baseline gồm thay đổi chưa commit, preserved qua đối chiếu theo file. PM nghiệm thu 05.01–05.07, chuyển phần điều chuyển còn BLOCKED của 05.08 sang 07.02, mở 06 Round 1. PM yêu cầu một đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend sau khi hoàn thiện Backend và trước tích hợp main. Ghi trong kế hoạch hiện hành, giữ nguyên 71 ID.

## Nhiệm vụ

| ID | Round 1 | Căn cứ |
| --- | --- | --- |
| 06.01 | PASS kỹ thuật | F6-M01–02, F6-PG01 xác minh đăng ký KHACH, bcrypt, ràng buộc SĐT/email, đăng nhập, token hết hạn và token cũ khi tài khoản khóa. |
| 06.02 | PASS kỹ thuật | F6-PG02 đối chiếu lịch sử theo thứ tự, DTO và tiền lưu trên đơn. Đơn khách khác và đơn guest không thể đọc qua ID bằng token khách. |
| 06.03 | PASS kỹ thuật | F6-PG02 khớp số dư và sổ điểm độc lập. Đơn 19.999 đồng sau giảm nhận 1 điểm, dưới ngưỡng, đơn hủy và hoàn tất lặp không cộng. |
| 06.04 | PARTIAL · ghi PostgreSQL BLOCKED | F6-M03–06 kiểm validation, quyền, điều kiện đơn và chồng lấn hai lượt gửi. PostgreSQL xác nhận UNIQUE nhưng ACL không cho INSERT. |
| 06.05 | PARTIAL · đọc PostgreSQL PASS | F6-PG03 xác nhận 0 lượt; SQL VALUES và F6-M06 xác nhận điểm 4,3/3 lượt và 4,5/4 lượt khi refresh. Đọc lại sau ghi thật còn phụ thuộc 06.04. |
| 06.06 | PARTIAL | Đăng ký/đăng nhập, lịch sử, điểm, đọc đánh giá và menu đã kiểm trên QA. Audit guest legacy chưa có bằng chứng luồng xóa khách hiện hành. Toàn chuỗi ghi đánh giá thật còn BLOCKED. |

## Bằng chứng trước và sau

| Hiện trạng dựa trên code gốc và đối chứng | Bản sửa và bằng chứng |
| --- | --- |
| F6-M01: email mảng một phần tử đi qua ép kiểu của regex. Tên/email quá dài không được kiểm theo VARCHAR. Mật khẩu đăng ký vượt giới hạn bcrypt. | Đăng ký kiểm kiểu, mã hóa và giới hạn trước truy vấn. Tên tối đa 100, email tối đa 120 ký tự, bcrypt 6 ký tự trở lên và tối đa 72 byte UTF-8. |
| F6-M02: trùng email trả mã unique chung. | Ánh xạ theo `uq_nguoi_dung_sdt` và `uq_nguoi_dung_email`. DB thật xác nhận hai mã 409. Role KHACH cố định trong INSERT. |
| F6-M03: gọi trim trước kiểm kiểu, các kiểu đầu vào có thể bị `Number()` ép thành ID hoặc số sao. | Kiểm ID nguyên dương, safe integer, sao 1–5, kiểu nhận xét trước trim và tối đa 500 Unicode code point, bao gồm emoji. |
| F6-M05: hai lượt gửi có thể qua SELECT kiểm trùng, sau đó lỗi unique ở INSERT trả mã chung. | Dùng constraint làm nguồn quyết định, ánh xạ đúng `uq_danh_gia_mot_lan` sang 409 DA_DANH_GIA. Hai HTTP mock chồng lấn đạt 201/409. |
| F6-M06: nhận xét 500 emoji bị tính theo UTF-16 và trả 400. | 500 Unicode code point hợp lệ. DTO POST giữ dữ liệu đánh giá đã lưu, GET/menu dùng thống kê sau lần tải lại. |

Hai controller thay đổi. Harness thêm profile opt-in `N36_CUSTOMER_SQL_TEST` trên baseline sequence 5,true. Hai suite mới ghi nhận 06.01–06.06. Transaction hoàn tất đơn/C23, middleware JWT, menu, schema và nền 05 giữ nguyên. [Đăng ký](../../../backend/src/controllers/authController.js#L10) · [Đánh giá và lịch sử](../../../backend/src/controllers/reviewController.js) · [SQL integration](../../../backend/test/customer.integration.test.js) · [HTTP mock](../../../backend/test/customer.test.js)

## PostgreSQL và hồi quy

| Lượt | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| Mock đối chứng trước sửa | 1 | 5 | 0 |
| Mock sau sửa | 6 | 0 | 0 |
| PostgreSQL F6-PG01–04 | 4 | 0 | 0 |
| Hồi quy mặc định, 33 file, 1.118 leaf | 919 | 0 | 199 |

Đã xác minh checksum và giữ nguyên **1.108/1.108** định danh cũ, trạng thái và lý do SKIP. Bốn SKIP tăng thêm là F6-PG01–04 opt-in đã chạy riêng. Candidate kiểm thử có 108 đường dẫn, SHA-256 manifest `69a9a148e061536c1d314f901552064dd96444a8cd43c3e301a8039d5f13496c`.

F6-PG01 dùng tài khoản fixture riêng, xác minh bcrypt, SĐT/email trùng, mã 401 và tài khoản khóa từ DB. F6-PG02 kiểm phạm vi lịch sử và snapshot giá 29.999 − 10.000 = 19.999, 1 dòng ledger +1, số dư 1. F6-PG03 so món chưa có đánh giá trên hai API với SQL. Oracle PostgreSQL đọc-only bằng VALUES cho bộ sao 5,4,4 rồi 5,4,4,5 cho 4,3/3 và 4,5/4 như mock. Bằng chứng VALUES kiểm phép tính, còn ghi, nối reader và race trên hàng thật vẫn BLOCKED.

Guard 55432, observer và ledger xác minh 19/19 bảng, digest `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a` trước và sau 3 cohort có ghi. Còn 0 fixture, 0 phiên ngoài observer, 0 prepared transaction. `seq_ma_don` giữ `5,true`. Sequence ID QA tăng hợp lệ: người dùng 6→8 (một INSERT thành công và một lần vi phạm email), ledger điểm 64→65, log đơn 287→290. Cụm QA đã smart shutdown. 5432 qua guard chỉ đọc, snapshot 19 bảng và sequence `381,true` trùng. Supabase/Render nằm ngoài đợt QA.

## R1-QA-04 và phần BLOCKED

R1-QA-04: FK `ON DELETE SET NULL` làm mất dấu chủ đơn nếu tài khoản bị xóa vật lý, trong khi C19 tra guest bằng `khach_id IS NULL`. Rà route và source hiện hành cho thấy quản trị nhân viên cập nhật/khóa và luồng khách đăng ký/đọc, không có luồng xóa tài khoản. F6-PG04 xác minh metadata và **38 hàng được phân loại guest, 28 hàng còn liên kết thành viên** trong 66 đơn QA. Hai số này không chứng minh provenance lịch sử của từng hàng. Chưa có bằng chứng luồng đang chạy tạo sự cố nên giữ OPEN. Nếu audit vận hành phát hiện xóa vật lý hoặc dữ liệu cũ đã mất liên kết, cần phân loại release blocker cho ra mắt public capability. [FK](../../../backend/db/schema.sql#L392) · [C19](../../api-contract.md#154-public-uuid-theo-c19)

Review ghi thật: role QA thiếu quyền INSERT/DELETE trên `danh_gia` và USAGE trên `danh_gia_id_seq`. Phạm vi PM cho phép giữ nguyên ACL, không chạy thao tác bị chặn. Đề xuất PM chọn môi trường test có quyền được duyệt và quy trình thu hồi/cleanup để chạy ca ghi cùng UNIQUE + refresh ở Round 2. Trước khi có kết quả, F6-PG03 PASS cho phần đọc và kiểm ACL.

## QA debt

| Debt | Mức và trạng thái | Phụ trách · đích | Tiêu chí xử lý |
| --- | --- | --- | --- |
| 06.04–06.06 · PostgreSQL ghi đánh giá | BLOCKED · thiếu kiểm chứng ghi, unique race và refresh trên DB thật | PM quyết định môi trường/quyền. P4 QA · đề xuất 06 Round 2 | Trên môi trường test đã duyệt, hai lượt gửi cùng đơn/món trả 201/409 DA_DANH_GIA, một hàng được lưu, GET/menu khớp oracle, cleanup 19 bảng. |
| R1-QA-04 · guest legacy | OPEN · khả năng mất provenance, tác động cao nếu từng xóa khách vật lý hoặc nhập dữ liệu đã mất liên kết | P1 và P4 · 06.06/đợt tổng QA Backend, PM quyết định | Xác minh nguồn dữ liệu legacy và lịch sử tác vụ vận hành. Nếu phát hiện thực tế, xếp release blocker cho public capability và chốt biện pháp phân loại an toàn trước release. |
| R1-QA-03 · điều chuyển nhân viên | BLOCKED chuyển theo quyết định PM | P4 QA, phối hợp P1/PM · 07.02 | Hai endpoint thật trong môi trường được phép, kiểm khóa, quyền chi nhánh mới, cleanup. 05.08 vẫn PARTIAL. |
| R1-QA-02 | DEFERRED · Postman độc lập | P4 · 07.03 | Chạy trên môi trường đã xác minh và lưu kết quả. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING | P4 phối hợp P1 · giai đoạn 7 | Hoàn thiện Final Gate theo kế hoạch. |
| R1-E2E-01 | DEFERRED · thiết bị | P2/P3 và P4 · 08.07 | Xác minh hai app trên thiết bị, QR và luồng liên app. |

## Tiến độ chính thức

| Giai đoạn | Phạm vi | Chính thức |
| --- | --- | --- |
| 00 | Baseline | 8/8 |
| 01 | Chi nhánh và RBAC | 6/6 |
| 02 | Ca làm và nhân viên | 8/8 |
| 03 | Tính tiền và tạo đơn | 5/7 |
| 04 | Đơn hàng và trạng thái | 6/6 |
| 05 | Thực đơn, bàn và QR | 7/8 |
| 06 | Khách hàng, điểm và đánh giá | 0/6 |
| 07 | Tổng nghiệm thu Backend và phát hành | 0/8 |
| 08 | Tích hợp Android và Flutter | 0/7 |
| 09 | Hồ sơ và bảo vệ | 0/7 |

**Tổng 40/71 (56,34%), P4 gốc 20/24 (83,33%).** [MASTER Rev5](../N36_MASTER_FINAL_SPRINT_71_REV5.md)

## CC–KT

| Mã | Căn cứ | Áp dụng 06 Round 1 |
| --- | --- | --- |
| CC-01 | Đúng đắn | Validation, SQL oracle lịch sử, điểm, đánh giá và menu. |
| CC-02 | Toàn vẹn | FK/UNIQUE schema hiện hành, C23, cleanup 19 bảng. |
| CC-03 | Bảo mật | Bcrypt, JWT hiện hành, ACL/guard và quét ZIP. |
| CC-04 | Phân quyền | Đăng ký cố định KHACH, kiểm tài khoản khóa, quyền đọc và gửi review. |
| CC-05 | Đóng gói dữ liệu | Không trả hash. GET đánh giá chỉ trả thống kê món. |
| CC-06 | Phù hợp nghiệp vụ | Chỉ đánh giá món trong đơn đã hoàn tất và đúng khách. |
| CC-07 | Nhất quán | Tổng hợp cùng quy tắc cho menu và đánh giá, ánh xạ lỗi theo constraint. |
| CC-08 | Tương thích | Giữ tên, kiểu DTO và luồng tải lại cho Flutter. |
| CC-09 | Yêu cầu giảng viên và đặc tả | INT4211 C.2/C.3, UC-06, C19/C23 và MASTER 06.01–06.06. |
| CC-10 | Cần thiết của can thiệp | Chỉ sửa validation, ràng buộc lỗi và guard ID trong controller liên quan. |
| KT-01 | Kế thừa P1 | Giữ đăng nhập, middleware, tiền, C19 và transaction C23. |
| KT-02 | Bổ sung kiểm thử phần kế thừa | Mock, SQL oracle, audit ACL và hồi quy. |
| KT-03 | Sửa lỗi đã xác định | Kiểu dữ liệu, giới hạn và lỗi unique qua đối chứng trước/sau. |
| KT-04 | Hoàn thiện chức năng đặc tả còn thiếu | Không phát sinh endpoint thiếu. |
| KT-05 | Phát triển bổ sung trên nền P1 | Không phát sinh nghiệp vụ bổ sung. |
| KT-06 | Chức năng mới | Không phát sinh. |
