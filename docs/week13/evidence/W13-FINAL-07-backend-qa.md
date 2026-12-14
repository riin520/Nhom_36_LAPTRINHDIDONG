# W13-FINAL-07 · Round 1/2 — Tổng nghiệm thu Backend

**Round 1 PARTIAL · chờ BA/PO review.** MASTER chính thức **43/71 (60,56%)**, P4 gốc **20/24 (83,33%)**. PM nghiệm thu 06.01–06.03. Giai đoạn 06 kết thúc **3/6**, các debt 06.04–06.06 vẫn trước merge main. Giai đoạn 07 **0/8 chính thức**.

## Baseline và phạm vi

Branch `feat/p4-final-backend`, HEAD `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`. Manifest 113/113 đường dẫn khớp byte với Round 2 giai đoạn 06, SHA-256 `372a6905ce533fc13b4c74b2307ff5a6cca820212adecc62a410e978139d6e31`. ZIP baseline SHA-256 `3845a85007133e84ecd8632ec965deb4c0ca0f56145b9691cf473e44756b3cfe`. Production, test, schema và seed giữ nguyên qua manifest. [Evidence 06](W13-FINAL-06-final-verification.md) · [MASTER Rev7](../N36_MASTER_FINAL_SPRINT_71_REV7.md)

`git ls-remote` xác minh main GitHub là `58b425127334fdcc03cd06b546e846441fa4a172`. Merge base `5123eae52e15778c75b96c41e723ad62046e7d1a` có trong cả hai, là commit Backend nhân viên PR11. Main có 1 commit riêng, ứng viên có 3 commit riêng. Working tree còn phần QA đã bàn giao chưa commit. Source app mount 59 cặp method/path. Hai file router `ban.js`, `thuc-don.js` tồn tại ngoài graph mount. [Inventory](../BACKEND-API-INVENTORY.md) · [Đề INT4211](../../../DoAn_CuoiKy_25DeTai_INT4211.docx)

## Nhiệm vụ

| ID | Trạng thái Round 1 | Kết quả |
| --- | --- | --- |
| 07.01 | PASS kỹ thuật | Khớp 113/113 baseline. Xác minh main qua GitHub, PR11, ancestry và inventory 59 API. |
| 07.02 | PARTIAL | Bốn ca QA chọn lọc và sáu ca report SQL đạt. Bộ 50 acceptance, tái chạy 75 SQL lịch sử, DB trống, ca điều chuyển và review thật còn BLOCKED. |
| 07.03 | PARTIAL · Postman đã chạy | 920 PASS/0 FAIL/200 SKIP trên Node 24 và Node 20, giữ 1.120 leaf. Newman 18/18 request và 51/51 assertion. Phần ghi và các nhánh QA bị chặn giữ trạng thái riêng. |
| 07.04 | PENDING Final Verification | Đã lập ma trận blocker và tiêu chí Round 2. Chờ BA/PO review. |
| 07.05 | PASS kỹ thuật trong phạm vi kiểm | Đối chiếu tài liệu, secret scan và dữ liệu mẫu. Node 20 và dependency khớp. Dựng DB trống còn là blocker của 07.02. |
| 07.06 | NOT RUN · ngoài phép | PR tích hợp sau cổng tổng nghiệm thu độc lập. |
| 07.07 | NOT RUN · ngoài phép | Deploy cần phê duyệt riêng. |
| 07.08 | NOT RUN · ngoài phép | Smoke cloud và baseline sau deploy. |

## Kiểm thử thực tế trên ứng viên

| Lượt | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| 34 file hồi quy mặc định · Node 24.11.1 | 920 | 0 | 200 |
| 34 file hồi quy mặc định · Node 20.20.2 | 920 | 0 | 200 |
| Report trên 55432 · 5 validation và 6 fixture SQL riêng | 11 | 0 | 0 |
| PostgreSQL F7-PG01–04 | 4 | 0 | 0 |

Giữ **1.120/1.120 leaf** theo tên, thứ tự, trạng thái và lý do SKIP. Hai runtime dùng từng process riêng theo file. Lượt thử Node 20 dùng `--test` trong sandbox dừng ở spawn EPERM trước khi chạy assertion. Lượt cuối chạy file trực tiếp bằng Node 20, cách ly process và đủ leaf. Binary chính thức Node 20.20.2 kiểm SHA-256 `56c1520ee33b801e8bdb92fb321cf2e98529735b6d12bd4a2a6dec0ac0bab937`. Lockfile có 128 package entry, khớp bản local và dải engine Node 20. Một optional dependency `fsevents` vắng trên Windows.

Newman **6.2.3** chạy độc lập collection chính qua bridge cục bộ, **18/18 request, 51/51 assertion**. Các request gồm health, đăng nhập, menu/QR, sáu tổ hợp báo cáo và các ca quyền/lỗi, danh sách và kiểm voucher. Root collection chạy đọc, kể cả các POST đăng nhập/kiểm voucher không ghi nghiệp vụ. Dùng observer và transaction chỉ đọc. Collection ghi riêng được giữ ở NOT RUN. F7-PG04 bổ sung HTTP 401/403, scope quản lý, đọc ca/điểm và từ chối review đơn chưa hoàn tất. Report SQL opt-in dùng đúng sáu fixture CTE, riêng với kết quả collection. R1-QA-02 có bằng chứng chạy Newman, chờ review.

F7-PG01 xác minh tổng trước giảm **72.600**, giảm **10.000** và thực trả **62.600 đồng** theo SQL, giữ giá server khi body có trường giá. F7-PG02 quan sát chờ khóa `transactionid` thật trên ca giữa hai yêu cầu cùng UUID, nhận 201/200, một đơn và một lượt voucher. F7-PG03 chèn lỗi tại adapter QA sau ghi chi tiết, quan sát ROLLBACK và khớp snapshot 19 bảng khi fixture còn tồn tại. Retry cùng UUID trả 201. Bốn cohort dùng PK/FK ledger và cleanup. Observer xác nhận 19/19 bảng khớp digest `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a`, 0 fixture, 0 phiên ngoài observer, 0 prepared transaction, ACL khớp; sequence mã đơn `5,true → 9,true`. Cụm 55432 đã smart shutdown. Không kết nối 5432 hoặc môi trường ngoài phạm vi.

## Gate còn thiếu

Archive Repair2 đã đối chiếu 81/83 manifest và hash suite/harness lưu riêng. Evidence lịch sử có một lượt 50/50 và 75/75, nhưng Double Verification tiếp tục BLOCKED ở cleanup/session của một lượt khác. 50 acceptance của ứng viên hiện tại giữ 50 identity và SKIP theo mặc định. Harness đó pin 5432, cần đọc trực tiếp sequence bằng tester và khóa hàng khi cleanup. 55432 không có SELECT sequence mã đơn ở tester và không có UPDATE cấp cột trên `chi_nhanh` để lấy row lock kiểu cũ. Giữ **03.06 BLOCKED và 03.07 PENDING**. Bốn ca F7-PG là bằng chứng chọn lọc độc lập. [Repair2 và Final Gate](W13-FINAL-03-pricing-orders.md#u-w13-final-0306--postgresql-integration-và-concurrency-qa)

| Suite lịch sử | Leaf | Trạng thái 07 Round 1 |
| --- | ---: | --- |
| Branch | 6 | Đã đối chiếu identity, chạy lại bộ cũ BLOCKED do adapter ghi pin 5432. |
| Employee | 15 | Đã đối chiếu identity, adapter cũ pin 5432. Ca điều chuyển thật thiếu quyền lấy khóa hàng chi nhánh. |
| Product | 12 | Đã đối chiếu identity, adapter cũ pin 5432. Kết quả Catalog giai đoạn 05 là evidence riêng. |
| Shift | 31 | Đã đối chiếu identity, preflight pin 5432. Đọc ca trực tiếp F7-PG04 đạt. |
| Voucher | 11 | Đã đối chiếu identity, adapter cũ pin 5432. Newman đọc và F7-PG01–03 có bằng chứng khác lượt. |

Để mở 50/75 ca trên 55432, dùng adapter theo từng suite với observer được guard cho sequence/metadata, xác minh ACL trước khi ghi, đăng ký fixture theo ledger và khép cleanup nguyên tử. Không cần nâng quyền chỉ để lấy giá trị sequence nếu observer đã được duyệt đọc. Nếu giữ thao tác `FOR UPDATE/FOR SHARE` cũ trên chi nhánh, quyền tối thiểu là UPDATE trên một cột được PM chọn. Kiểm schema/seed trên DB trống cần target độc lập do PM duyệt. Role tester hiện không được CREATE trên public. Seed và schema của QA khớp dữ liệu mẫu đang kiểm, nhưng chưa chạy lại trên database trống trong lượt này.

## Pre-push

SQL observer ghi nhận **3 chi nhánh, 32 món, 10 bàn mỗi chi nhánh, 66 đơn trải 14 ngày lịch Việt Nam**, 58 hoàn tất và 8 hủy. So README, DEPLOY, api.md, contract, Postman và source. Source API có 59 route, collection chính có 18 request và phạm vi đọc được ghi rõ. Xác minh secret theo mẫu chuỗi trên 53 revision reachable và cây làm việc Git không ignore. Chỉ `.env.example` xuất hiện trong lịch sử file env. `.env` và `.env.test.local` local đang ignore. Các hit lịch sử là placeholder và mẫu README dependency. Không phát hiện secret thật trong phạm vi quét. Quét mẫu không chứng minh tập dữ liệu ngoài Git hoặc một mẫu định dạng chưa biết.

## QA debt và cổng tổng nghiệm thu Backend

| ID/debt | Mức, trạng thái | Chủ trì · đích | Tiêu chí |
| --- | --- | --- | --- |
| QA-DEBT-03.06 · 50 acceptance tạo đơn | Release blocker · BLOCKED | PM và P4, hỗ trợ P1 · 07.02/04 | Chốt adapter 55432 theo runbook. Giữ chính xác 50 identity/kỳ vọng, lock, rollback, idempotency, oracle và cleanup 19 bảng. Dùng observer cho sequence và metadata, ledger tester cho fixture. |
| 03.07 · Final Verification tạo đơn | PENDING | BA/PO/PM và P4 · 07.04 | 03.06 đạt trên cùng ứng viên, hồi quy và Final Verification có hash và phê duyệt riêng. |
| 75 SQL cũ và schema/seed DB trống | BLOCKED | PM và P4 · 07.02/cổng tổng QA | Xác minh guard, target và ACL theo từng suite, chạy đúng nhất quán. Cấp một DB trống cô lập riêng cho schema/seed và đối chiếu dữ liệu. |
| 05.08 · điều chuyển thật | PARTIAL, PostgreSQL BLOCKED | P4, P1 và PM · 07.02 | Duyệt UPDATE cấp đúng một cột ở chi_nhanh cho thao tác khóa hàng, hoặc phương án tương đương được duyệt. Chạy hai endpoint, quyền mới, lock và cleanup. |
| 06.04–06.05 · ghi review và đọc sau ghi | PARTIAL, PostgreSQL BLOCKED | PM duyệt guard và quyền; P4 · tổng QA Backend | INSERT và DELETE trên danh_gia, USAGE sequence với guard được duyệt. 201/409 ra đúng một hàng, SQL oracle khớp GET/menu và cleanup. |
| 06.06 / R1-QA-04 · guest legacy | PARTIAL/OPEN · điều kiện chặn release | P1 và P4 · tổng QA Backend | Audit import, restore và xóa vật lý trên dữ liệu sẽ chuyển. Chặn public UUID nếu xác nhận hoặc chưa loại trừ được đơn member mất liên kết trong phạm vi release. |
| R1-QA-02 · Postman | Đã chạy độc lập · chờ review | P4 và BA/PO · 07.03 | So evidence 18/18 request, 51/51 assertion local QA read. Collection ghi riêng vẫn NOT RUN. |
| R1-E2E-01 · thiết bị | DEFERRED | P2/P3/P4 · 08.07 | Quét QR, xuất QR, polling/âm báo và flow hai app trên thiết bị. |
| Tổng kiểm thử và nghiệm thu Backend ngoài 71 ID | **Cổng trước 07.06** · PENDING | PM, BA/PO và P4 | Fix blocker, chương trình kiểm độc lập cuối cùng, cùng source/hash, kết quả và quyền release riêng. |

Round 2 xử lý adapter 55432, quyền tối thiểu và DB trống trước Final Verification. Tách rõ cổng tổng QA Backend độc lập do PM yêu cầu, nằm ngoài 71 ID và phải hoàn tất trước 07.06. Giữ release, deploy và smoke cloud chờ chỉ thị PM.

## Tiến độ chính thức

| Giai đoạn | Tên | Nghiệm thu |
| --- | --- | --- |
| 00 | Chuẩn bị và baseline | 8/8 |
| 01 | Chi nhánh và RBAC | 6/6 |
| 02 | Ca làm và nhân viên | 8/8 |
| 03 | Tính tiền và tạo đơn | 5/7 |
| 04 | Đơn hàng và trạng thái | 6/6 |
| 05 | Thực đơn, bàn và QR | 7/8 |
| 06 | Khách hàng, điểm và đánh giá | 3/6 |
| 07 | Tổng nghiệm thu Backend và phát hành | 0/8 |
| 08 | Tích hợp Android và Flutter | 0/7 |
| 09 | Hồ sơ và bảo vệ | 0/7 |

**Tổng 43/71 (60,56%). P4 gốc 20/24 (83,33%).**

## CC–KT

| Mã | Căn cứ | Đối chiếu Round 1 |
| --- | --- | --- |
| CC-01 | Đúng đắn | Đối chiếu 59 route và oracle tiền, voucher, báo cáo. |
| CC-02 | Toàn vẹn | Kiểm UNIQUE, rollback, sequence, ACL và snapshot 19/19 bảng. |
| CC-03 | Bảo mật | Giữ guard, preflight role, kiểm Git lịch sử và bảo vệ artifact. |
| CC-04 | Phân quyền | HTTP 401/403, scope chi nhánh và thu hẹp phép thử ghi. |
| CC-05 | Đóng gói dữ liệu | Giữ DTO, cắt secrets và không xuất JWT/QR có hiệu lực. |
| CC-06 | Phù hợp nghiệp vụ | Quote/create, idempotency, voucher, ca, điểm, review và báo cáo. |
| CC-07 | Nhất quán | Cùng ứng viên, two runtime hồi quy, trace và số liệu nguồn minh bạch. |
| CC-08 | Tương thích | Node 20/24, lockfile và 1.120 định danh giữ nguyên. |
| CC-09 | Đặc tả giảng viên | C.3, Đề 1 và kiểm dữ liệu demo. |
| CC-10 | Phạm vi cần thiết | Adapter read-only và fixture chọn lọc, giữ nguyên nghiệp vụ. |
| KT-01 | Kế thừa P1 | Giữ nguyên toàn bộ source nghiệp vụ của ứng viên Round 2 giai đoạn 06. |
| KT-02 | Kiểm thử và minh chứng phần kế thừa | SQL oracle, runtime lock/rollback, report, Newman và hồi quy Node 20. |
| KT-03 | Sửa lỗi có bằng chứng | Không phát sinh sửa source nghiệp vụ Round 1. Lỗi khởi chạy runner được xử lý ở lệnh QA. |
| KT-04 | Hoàn thiện chức năng đặc tả còn thiếu | Không có chức năng mới trong lượt tổng QA. |
| KT-05 | Phát triển trên nền P1 | Không phát sinh nghiệp vụ. |
| KT-06 | Chức năng mới | Không phát sinh. |
