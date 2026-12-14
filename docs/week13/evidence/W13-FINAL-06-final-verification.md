# W13-FINAL-06 · Round 2/2 — Final Verification

**Final Verification PARTIAL · chờ PM và BA/PO nghiệm thu.** Chính thức **40/71 (56,34%)**. Giai đoạn 05 **7/8**, 05.08 PARTIAL. Giai đoạn 06 **0/6 nghiệm thu**. P4 gốc **20/24 (83,33%)**.

## Baseline và phạm vi

Đã đối chiếu **110/110 đường dẫn** manifest Round 1, SHA-256 `0d221bbebc8ed703283dc9fd2b63c1f1278b3c74d603d8c1f745d78434f1bb1f`, và ZIP Round 1 SHA-256 `33b2b6e3641e1a151a475e785a29f2311671e67b8a91567af09caed3a4c6b9a1`. Branch `feat/p4-final-backend`, HEAD `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`. Baseline gồm file chưa commit 05 và 06. Round 2 dùng MASTER Rev5 và ghi kết quả tại Rev6, giữ tất cả 71 ID, acceptance và dependency. Giữ yêu cầu PM về đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend trước khi tích hợp main, giữ nguyên 71 ID. Round 2 là vòng cuối. Quyền và phạm vi QA còn lại chờ PM quyết định. [Round 1](W13-FINAL-06-customer-points-reviews.md) · [MASTER Rev6](../N36_MASTER_FINAL_SPRINT_71_REV6.md)

## Nhiệm vụ

| ID | Trạng thái Round 2 | Căn cứ |
| --- | --- | --- |
| 06.01 | PASS kỹ thuật | Giữ đăng ký, đăng nhập, quyền hiện hành, 401/403 và bcrypt đã kiểm ở Round 1. F62-M01 kiểm 72 byte khi đăng ký và login legacy 74 byte bằng mật khẩu gốc của fixture. |
| 06.02 | PASS kỹ thuật kế thừa | F6-PG02 và hồi quy giữ lịch sử theo chủ đơn, thứ tự, snapshot tiền và ranh giới member/guest. |
| 06.03 | PASS kỹ thuật | F62-PG01 tái hiện lệch số dư/ledger rồi xác nhận cả hai dùng cùng snapshot. Hợp đồng 50 dòng và transaction C23 giữ nguyên. |
| 06.04 | PARTIAL · PostgreSQL ghi BLOCKED | Mock validation, ownership và UNIQUE đạt. Tester thiếu quyền INSERT/DELETE và USAGE sequence cho ghi/cleanup thật. |
| 06.05 | PARTIAL · PostgreSQL đọc kế thừa | PostgreSQL mốc 0 và SQL VALUES từ Round 1. Mock refresh có nhiều đánh giá đạt. Ghi thật và oracle GET/menu sau ghi còn BLOCKED. |
| 06.06 | PARTIAL | Phần điểm và QA trong quyền cấp đạt. Provenance guest legacy OPEN, chuyển đợt tổng QA Backend. Ghi review thật còn BLOCKED. |

## Bằng chứng trước và sau

F62-PG01 dừng GET điểm sau câu đọc số dư. Endpoint PATCH trạng thái hoàn tất đúng một đơn fixture trị giá 19.999 đồng sau giảm. Sau COMMIT, observer đối chiếu số dư 1, một dòng ledger và delta +1, rồi cho GET tiếp tục. Cùng fixture, bộ lọc và barrier ở hai lượt.

| Lượt | Điểm trả về | Dòng sổ điểm trong response |
| --- | ---: | ---: |
| Baseline GET đang chạy, PATCH commit xen giữa hai câu đọc | 0 | 1 |
| Sau sửa, cùng lịch xen kẽ | 0 | 0 |
| GET mới sau commit | 1 | 1 |

`diemCuaKhach` dùng helper `trongGiaoDich` có sẵn. Hai SELECT chạy trên cùng client với `REPEATABLE READ, READ ONLY` cục bộ trong request. DTO, thứ tự, giới hạn 50, mã lỗi và C23 giữ theo baseline. Trace PostgreSQL xác nhận cùng PID, isolation trước SELECT và COMMIT trước response. Candidate khóa **111 đường dẫn**, SHA-256 manifest `e074961a3c03e3e92bbe28b437d46347ba5ba67f218fb83aa4a0a133579e0cd5`. [Source điểm](../../../backend/src/controllers/reviewController.js#L120) · [Test F62-PG01](../../../backend/test/customer-points.integration.test.js)

`bcryptjs` cài local phiên bản 2.4.3 có giới hạn 72 byte. F62-M01 kiểm fixture UTF-8 đúng 72 byte đăng ký và đăng nhập thành công, payload 74 byte bị từ chối lúc đăng ký, mật khẩu gốc 74 byte của tài khoản legacy mô phỏng vẫn đăng nhập được. Hash đã lưu không cho biết độ dài mật khẩu gốc. Giữ handler đăng nhập hiện hành để bảo toàn tương thích, do chưa có bằng chứng cần đổi cho tài khoản thực. [Source auth](../../../backend/src/controllers/authController.js#L10) · [HTTP mock](../../../backend/test/customer.test.js)

## ACL và 06.04–06.05

Preflight và postflight trên `127.0.0.1:55432 / nhom36_qa` đều đọc ACL qua observer. Tester có `SELECT` trên `danh_gia`. `INSERT`, `DELETE`, `UPDATE`, `TRUNCATE`, `USAGE` và `UPDATE` sequence đều false. Guard hiện hành yêu cầu trạng thái này. Đã trình PM duyệt riêng profile guard và thao tác PM cấp `INSERT/DELETE` trên bảng, `USAGE` trên sequence trong cửa sổ được duyệt, sau đó thu hồi. PM chưa xác nhận thực thi cấp quyền hoặc duyệt guard riêng trong lượt này. Ca ghi review thật dừng tại preflight. File `qa/pm-review-acl.md` trong ZIP có trình tự kiểm identity, cấp quyền, tiêu chí test, cleanup và thu hồi.

Round 2 chỉ dùng tester và observer. Profile kiểm điểm giữ pin guard, identity, HBA runtime, ACL, snapshot và ledger. Các negative probe cần credential admin được bỏ qua riêng trong profile mới theo giới hạn công việc. Không có thay đổi guard, ACL, danh mục fixture review hoặc lệnh ghi review trên DB thật. Mock race 201/409 và thống kê sau refresh được giữ như bằng chứng mock.

## R1-QA-04 · Guest legacy

Source tạo đơn gắn khách cho member; GET/hủy UUID nhận đơn khi `khach_id IS NULL`. FK `fk_don_hang_khach` có `ON DELETE SET NULL`. Audit routes và lịch sử Git cục bộ chưa tìm thấy câu xóa vật lý tài khoản trong Backend. Hồ sơ bootstrap QA `bootstrap.json` khớp checksum `schema.sql` và `seed.sql` đang dùng, ghi nhận nạp seed trong transaction, đủ xác minh nguồn khởi tạo QA. Hồ sơ deploy, Git và tài liệu hiện có chưa có nhật ký đầy đủ về xóa khách vật lý, nhập hoặc restore dữ liệu lịch sử sẽ phát hành. Số lượng 38 guest/28 member chỉ phản ánh phân loại hiện tại của QA, không chứng minh nguồn gốc từng hàng.

Giữ **OPEN** và bàn giao P1/P4 ở đợt tổng QA Backend. Tiêu chí nghiệm thu là đối chiếu nhật ký nguồn nhập, tác vụ xóa, restore và phạm vi triển khai của public UUID. Nếu phát hiện đơn member đã mất liên kết hoặc không loại trừ được trong dữ liệu dự định phát hành, chặn release luồng UUID công khai của phạm vi đó cho đến khi PM duyệt và kiểm được phân loại an toàn. [FK đơn](../../../backend/db/schema.sql#L392) · [Quy tắc C19](../../api-contract.md#154-public-uuid-theo-c19)

## Execution và cleanup

| Lượt kiểm | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| F62-PG01 baseline đối chứng, kỳ vọng quan sát lệch | 1 | 0 | 0 |
| F62-PG01 sau sửa | 1 | 0 | 0 |
| HTTP mock khách/đánh giá/bcrypt | 7 | 0 | 0 |
| Hồi quy mặc định 34 file, 1.120 leaf | 920 | 0 | 200 |

Giữ nguyên 1.118 leaf baseline theo TAP đã đối chiếu checksum, bao gồm trạng thái và lý do skip. Một mock mới PASS, một ca PG mới mặc định SKIP và có lượt opt-in riêng. QA 55432 khớp **19/19 bảng**, digest `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a`. Hai cohort cleanup khớp trong transaction trước COMMIT và observer sau COMMIT. Còn 0 fixture, 0 phiên ngoài observer và 0 prepared transaction. Sequence `seq_ma_don` giữ `5,true`; log ID 290→292, ledger ID 65→67 do hai lần hoàn tất fixture. ACL trước/sau trùng. Không cấp quyền nên không có quyền bổ sung cần thu hồi trong đợt đã chạy. Smart shutdown xác nhận không listener/pidfile. Không kết nối 5432 hoặc môi trường bên ngoài.

## QA debt

| ID | Kết quả | Chủ trì · đích xử lý | Tiêu chí đóng |
| --- | --- | --- | --- |
| 06.04–06.06 · review thật | BLOCKED · thiếu bằng chứng PostgreSQL ghi, race và đọc lại | PM duyệt guard và thực hiện cấp/thu hồi. P4 QA · đề xuất đưa vào đợt tổng QA Backend | Cấp đúng ACL tạm, kiểm hai request trả 201/409 DA_DANH_GIA và đúng một hàng, các ca từ chối không ghi, GET/menu khớp oracle tại 0 và nhiều hàng, cleanup 19 bảng rồi thu hồi. |
| R1-QA-04 · guest legacy | OPEN · tác động cao nếu đơn member đã mất liên kết | P1 xác minh nguồn dữ liệu, P4 đối chiếu và PM/BA-PO nghiệm thu · đợt tổng QA Backend trước tích hợp main | Kiểm lịch sử import, xóa vật lý và restore đối với dữ liệu sẽ phát hành. Nếu có đơn member từng mất liên kết hoặc không loại trừ được trên phạm vi phát hành, chặn release public UUID cho phạm vi đó đến khi có phương án phân loại và bằng chứng được duyệt. |
| 05.08 · R1-QA-03 điều chuyển | BLOCKED theo quyết định PM | P4/P1 · 07.02 | Hai endpoint thật, quyền, khóa và cleanup. |
| R1-QA-02 · Postman độc lập | DEFERRED | P4 · 07.03 | Chạy collection độc lập trên môi trường đã xác minh. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING | P4/P1 · giai đoạn 7 | Final Gate và acceptance đã lập. |
| R1-E2E-01 | DEFERRED | P2/P3/P4 · 08.07 | App, QR và luồng thiết bị thật. |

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

**Tổng 40/71 (56,34%). P4 gốc 20/24 (83,33%).** [MASTER Rev6](../N36_MASTER_FINAL_SPRINT_71_REV6.md)

## CC–KT

| Mã | Căn cứ | Đối chiếu Round 2 |
| --- | --- | --- |
| CC-01 | Đúng đắn | Tái hiện và sửa response điểm lệch snapshot bằng oracle PostgreSQL. |
| CC-02 | Toàn vẹn | Giữ C23, ledger fixture, cleanup và snapshot 19 bảng. |
| CC-03 | Bảo mật | ACL tối thiểu, guard, HBA runtime và không xuất mật khẩu/hash/token. |
| CC-04 | Phân quyền | Giữ quyền khách từ DB, ghi nhận giới hạn review và hậu kiểm ACL. |
| CC-05 | Đóng gói | Giữ DTO điểm/đánh giá. Kiểm đăng nhập fixture không trả password hash. |
| CC-06 | Nghiệp vụ | Giữ scope điểm, giới hạn 50 và hợp đồng liên module. |
| CC-07 | Nhất quán | Số dư và ledger cùng snapshot, request mới thấy commit mới. |
| CC-08 | Tương thích | Giữ login legacy và 1.118 leaf baseline. |
| CC-09 | Đặc tả | Đối chiếu C19, C23, UC-06, MASTER và đề INT4211. |
| CC-10 | Cần thiết | Isolation chỉ ở request điểm. Bảo lưu phần chưa được cấp quyền. |
| KT-01 | Kế thừa P1 | Giữ login, C23, review DTO, menu và schema hiện hành. |
| KT-02 | Thêm kiểm thử/bằng chứng | Thêm đối chứng PG, biên bcrypt, audit provenance và ACL. |
| KT-03 | Sửa lỗi có bằng chứng | Sửa truy vấn điểm sau khi tái hiện lệch response. |
| KT-04 | Hoàn thiện endpoint đặc tả còn thiếu | Không áp dụng, endpoint đã có. |
| KT-05 | Phát triển bổ sung nền P1 | Không phát sinh nghiệp vụ bổ sung. |
| KT-06 | Chức năng mới | Không phát sinh. |
