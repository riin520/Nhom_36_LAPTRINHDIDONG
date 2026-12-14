# W13-FINAL-05 · Round 2/2 — Final Verification

**Final Verification · PARTIAL — chờ PM và BA/PO review.** Checkpoint chính thức **33/71 (46,48%)**, giai đoạn 05 **0/8 nghiệm thu**, giai đoạn 04 **6/6 CLOSED**, giai đoạn 03 **5/7**, P4 gốc **20/24 (83,33%)**.

## Nguồn và phạm vi

Branch `feat/p4-final-backend`, HEAD `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`. PM đã mở Round 2 trên MASTER Rev3, SHA-256 `d8b10afb3aa4c66a4f65f7d092299f6283a1141ad075ad5beab45aa9f50c093b`. ZIP Round 1 đã xác minh SHA-256 `84b54667e4f77b321ab203a2db7deb6c3186a82e723f71a3b97551d5a040a267`. Ma trận SQL Catalog 10/10 PASS và hồi quy 913 PASS / 0 FAIL / 191 SKIP của Round 1 là bằng chứng kế thừa. Round 2 tập trung vào 05.08. [Round 1](W13-FINAL-05-menu-boards-qr.md) · [MASTER Rev3](../N36_MASTER_FINAL_SPRINT_71_REV3.md) · [MASTER Rev4](../N36_MASTER_FINAL_SPRINT_71_REV4.md)

## Nhiệm vụ 05.01–05.08

| ID | Round 2 | Căn cứ |
| --- | --- | --- |
| 05.01 | PASS kỹ thuật kế thừa | Oracle public menu và truy vấn C14 của Round 1. Hồi quy mặc định 05.01-M01 và các test C14 đạt. |
| 05.02 | PASS kỹ thuật kế thừa | CRUD nhóm món và món gốc, nullable, FK và trùng tên từ Round 1. Hồi quy 05.02-M01 đạt. |
| 05.03 | PASS kỹ thuật kế thừa | Tạo món gốc và PUT cấu hình riêng theo hợp đồng C14, bằng chứng 05.03-PG01. |
| 05.04 | PASS kỹ thuật kế thừa | 05.04-PG01–03 xác minh validation, rollback và khóa hai thao tác assignment. |
| 05.05 | PASS kỹ thuật kế thừa | 05.05-PG01 và bộ C14. Round 2 kiểm thêm API hết hàng khi tài khoản bị khóa đồng thời. |
| 05.06 | PASS kỹ thuật kế thừa | 05.06-PG01 giữ phạm vi bàn và unique theo chi nhánh. Round 2 kiểm thêm PATCH bàn khi tài khoản bị khóa đồng thời. |
| 05.07 | PASS kỹ thuật kế thừa | 05.07-PG01 kiểm vòng đời QR và oracle QR → Menu → Quote → Create. Camera và xuất ảnh thuộc 08.07. |
| 05.08 | PARTIAL · chờ nghiệm thu | Count/page, giới hạn quyền đã duyệt và API khóa nhân viên thật đạt. Điều chuyển qua hai endpoint thật vẫn BLOCKED. |

## Sửa lỗi count/page

Source `danhSach` từng gọi `truyVan` riêng cho count, page và chi tiết. Đối chứng PostgreSQL trên HEAD gốc chặn sau count, commit đổi trạng thái đúng một đơn fixture trên phiên khác, rồi cho page tiếp tục. Bộ lọc đang có hai đơn trước commit và một đơn sau commit. `offset=1`, `limit=1` làm lộ sai lệch. SQL oracle lọc ngày Việt Nam bằng cách chuyển `tao_luc` sang `Asia/Ho_Chi_Minh` rồi ép `date` và đọc danh sách ID có thứ tự. [Source danhSach](../../../backend/src/controllers/orderController.js#L555) · [PostgreSQL 15 Transaction Isolation](https://www.postgresql.org/docs/15/transaction-iso.html)

| Trường hợp | Tổng | Số phần tử trang | Phiên count/page |
| --- | ---: | ---: | --- |
| Trước sửa, commit xen kẽ | 2 | 0 | Hai phiên |
| Sau sửa, cùng ca commit xen kẽ | 2 | 1 | Một phiên |
| Request mới sau commit | 1 | 0 | Kết quả đúng ở offset 1 |

`danhSach` dùng helper transaction hiện có và đặt `REPEATABLE READ, READ ONLY` cho request danh sách. Đọc count, headers và chi tiết trang trên cùng client. Trả JSON sau COMMIT. DTO, tham số, scope, timezone, thứ tự `tao_luc DESC, id DESC` và lỗi giữ theo §15.2. R2-PG02 đối chiếu biên ngày, hai timestamp bằng nhau, owner lọc chi nhánh, manager bị ép chi nhánh, offset 0/2/3 và `Number.MAX_SAFE_INTEGER`. Test `GET-N17` tiếp tục trả 500 INTERNAL cho count không biểu diễn số an toàn và kiểm ROLLBACK. [Hợp đồng GET](../../api-contract.md#152-get-danh-sách-đơn-hàng) · [Bộ kiểm thử](../../../backend/test/order-list.integration.test.js#L97)

## Quyền actor và giao thức khóa

Round 1 đọc account hiện hành dưới `FOR SHARE` trong transaction ghi của đổi trạng thái đơn, bàn và hết hàng. Quản trị nhân viên khóa hàng tương ứng bằng `FOR UPDATE` khi cập nhật. Luồng đổi trạng thái khóa đơn rồi đọc actor. Luồng bàn và tồn kho đọc actor trước khi ghi tài nguyên. Round 2 giữ cơ chế đó và gọi `PATCH /api/nguoi-dung/:id/khoa` thật với tài khoản fixture không có ca mở. API nhân viên trả 200 và commit, các API ghi nhận 403 `TAI_KHOAN_BI_KHOA`. Observer thấy ba waiter `transactionid` với cùng cặp PID/backend_start trong ledger, và xác minh trạng thái đơn, bàn, tồn kho và log không đổi. [Khóa actor](../../../backend/src/services/catalogAuthorization.js#L3) · [Khóa nhân viên](../../../backend/src/controllers/employeeController.js#L148) · [Test hai endpoint khóa thật](../../../backend/test/order-list.integration.test.js#L180)

**Điều chuyển qua hai endpoint thật vẫn BLOCKED.** `khoaChiNhanhHoatDong` chạy `SELECT ten, dang_hoat_dong ... WHERE id=$1 FOR SHARE`. R2-PG04 đọc ACL bằng guard, xác nhận `SELECT` đủ trên `id`, `ten`, `dang_hoat_dong` nhưng `has_table_privilege(...,'UPDATE')` và `has_any_column_privilege(...,'UPDATE')` đều false. PostgreSQL 15 yêu cầu thêm quyền `UPDATE` trên ít nhất một cột của bảng được khóa. PM cần quyết định có cho phép một quyền `UPDATE` cấp cột trên `public.chi_nhanh` cho tester QA hay không. Quyền đó cho phép ghi vào cột được cấp. Nếu PM duyệt, phải xác định cột, kiểm ACL hiệu lực, phạm vi thời gian và việc thu hồi theo runbook. Đợt này giữ nguyên ACL và guard. PASS R2-PG04 chỉ xác nhận quyền thiếu. Bằng chứng đổi scope bằng SQL fixture ở Round 1 không thay thế test điều chuyển qua HTTP thật. [Câu lệnh lấy khóa](../../../backend/src/controllers/employeeController.js#L83) · [PostgreSQL 15 SELECT](https://www.postgresql.org/docs/15/sql-select.html#SQL-FOR-UPDATE-SHARE)

## Kiểm thử và bảo toàn dữ liệu

| Lượt độc lập | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| R2-PG01 đối chứng code HEAD ban đầu, kỳ vọng tái hiện lỗi | 1 | 0 | 0 |
| PostgreSQL R2-PG01–04 | 4 | 0 | 0 |
| HTTP mock danh sách/chi tiết đơn | 69 | 0 | 0 |
| Hồi quy mặc định, 31 file, 1.108 leaf | 913 | 0 | 195 |

Đã so TAP 30 file baseline với checksum ZIP Round 1. Giữ **1.104/1.104** định danh leaf, trạng thái và lý do SKIP. Bốn SKIP tăng thêm là bốn ca R2-PG mặc định opt-out, đã chạy riêng với `N36_ORDER_LIST_SQL_TEST=1`. Catalog 05.01–05.07 dùng kết quả runtime đã lưu ở Round 1. Candidate kiểm thử có **104 file**, aggregate SHA-256 `e8953428ad592c990ba471681d5ad8fc9c39471ab9a3c0b29cfc9401a1f3402f`. Dữ liệu và ACL Supabase/Render nằm ngoài đợt QA local.

Guard QA runtime xác minh PostgreSQL 15.20, `127.0.0.1:55432`, database `nhom36_qa`, OID 16391, system identifier 7718766425688974576, role tester/observer và HBA runtime. Bốn cohort ghi tạo đúng fixture có ledger và kiểm FK theo thứ tự cleanup. Snapshot đủ **19 bảng** của từng cleanup khớp trước COMMIT và sau COMMIT. Observer độc lập xác nhận digest `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a`, fixture còn **0**, session ngoài observer **0**, prepared transaction **0**, sequence **5,true → 5,true**. 5432 chỉ đọc, digest `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` và sequence **381,true** khớp. QA 55432 đã smart shutdown, listener và pidfile vắng.

## QA debt và chủ trì

| ID | Mức và trạng thái | Phụ trách · đích xử lý | Tiêu chí nghiệm thu |
| --- | --- | --- | --- |
| R1-QA-03 · count/page | Lỗi nhất quán đã sửa và xác minh | P4 · 05.08 | Oracle trước/sau commit xen kẽ. Count và trang cùng snapshot. Offset vượt tổng vẫn trả tổng đúng và mảng rỗng. |
| R1-QA-03 · actor và khóa tài khoản | Release blocker Round 1 đã sửa. Round 2 kiểm khóa qua HTTP thật | P4 phối hợp P1 · 05.08 | Khóa nhân viên thực sự cạnh tranh trên hàng tài khoản. Đơn, bàn và hết hàng đều trả 403 sau commit khóa và giữ nguyên dữ liệu nghiệp vụ. |
| R1-QA-03 · actor và điều chuyển | BLOCKED · thiếu xác minh liên module đối với scope quyền ghi | PM duyệt quyền, P4 QA và P1 đối chiếu · giữ hồ sơ 05.08, đề xuất chạy tại 07.02 sau phê duyệt | Driver tester được duyệt đủ quyền khóa hàng. Hai endpoint điều chuyển và ghi cùng chạy thật, quan sát khóa rồi kiểm quyền chi nhánh mới, transaction và 19 bảng. |
| R1-QA-04 | OPEN/PARTIAL · guest legacy | P4 phối hợp P1 · 06.06 | Kiểm ownership và DTO sau ON DELETE SET NULL trên dữ liệu legacy theo quyết định PM. |
| R1-QA-02 | DEFERRED · Postman độc lập NOT RUN | P4 · 07.03 | Chạy collection độc lập với môi trường đã xác minh, đối chiếu kết quả và lưu bằng chứng. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING | P4 phối hợp P1 · giai đoạn 7 | Khép Final Gate theo hồ sơ hiện có và tiêu chí 07.02. |
| R1-E2E-01 | DEFERRED · thiết bị NOT RUN | P2/P3 phối hợp P4 · 08.07 | Kiểm hai app trên thiết bị, quét QR, xuất ảnh QR và luồng đơn liên app. |

## Tiến độ chính thức

| Giai đoạn | Phạm vi | Chính thức |
| --- | --- | --- |
| 00 | Chuẩn bị và baseline | 8/8 |
| 01 | Chi nhánh và RBAC | 6/6 |
| 02 | Ca làm và nhân viên | 8/8 |
| 03 | Tính tiền và tạo đơn | 5/7 |
| 04 | Đơn hàng và trạng thái | 6/6 |
| 05 | Thực đơn, bàn và QR | 0/8 |
| 06 | Khách hàng, điểm và đánh giá | 0/6 |
| 07 | Tổng nghiệm thu Backend và phát hành | 0/8 |
| 08 | Tích hợp Android và Flutter | 0/7 |
| 09 | Hồ sơ và bảo vệ | 0/7 |

**Tổng 33/71 (46,48%). P4 gốc 20/24 (83,33%).** Round 2 là vòng cuối. Đề nghị PM và BA/PO quyết định nghiệm thu theo từng hạng mục và phê duyệt đích xử lý phần điều chuyển.

## CC–KT

| Mã | Định nghĩa | Áp dụng Round 2 |
| --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Có. SQL oracle hai snapshot và offset theo hợp đồng. |
| CC-02 | Tính toàn vẹn dữ liệu | Có. Rollback khi count lỗi, cleanup đủ 19 bảng và sequence không đổi. |
| CC-03 | Tính bảo mật | Có. Guard/HBA/ledger, role tối thiểu và quét gói bàn giao. |
| CC-04 | Tính đúng đắn về phân quyền | Có. Scope QUAN_LY, khóa actor thật và kiểm quyền còn thiếu cho điều chuyển. |
| CC-05 | Tính đóng gói dữ liệu | Có. Giữ envelope, kiểu số và projection hiện hành. |
| CC-06 | Tính phù hợp với nghiệp vụ | Có. Sửa tính nhất quán của hàng đợi đơn đang thay đổi trạng thái. |
| CC-07 | Tính nhất quán của hệ thống | Có. Một snapshot cho count, page và chi tiết của trang. |
| CC-08 | Tính tương thích giữa các thành phần | Có. Giữ hợp đồng GET và giao thức khóa lúc ghi. 1.104 leaf baseline giữ định danh, trạng thái và lý do skip. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có. INT4211 C.3, C14, C19–C25 và MASTER Rev3 §3–5. |
| CC-10 | Tính cần thiết của việc can thiệp | Có. Giới hạn isolation trong một request, không cấp thêm quyền hoặc sửa schema. |
| KT-01 | P4 kế thừa phần P1 đã làm | Áp dụng cho validation, lọc, thứ tự, phân quyền và nghiệp vụ ghi giữ từ baseline. |
| KT-02 | P4 bổ sung kiểm thử và bằng chứng cho phần kế thừa | Áp dụng cho oracle, test tuần tự hóa qua API thật và ma trận hồi quy. |
| KT-03 | P4 sửa lỗi đã xác định bằng đối chiếu và kiểm thử | Áp dụng cho lệch count/page được tái hiện bằng commit xen kẽ. |
| KT-04 | P4 hoàn thiện chức năng đã đặc tả nhưng còn thiếu | Không phát sinh. Endpoint và chức năng đã có ở baseline. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 | Không phát sinh. Hành vi sửa nằm trong contract GET hiện hành. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới | Không phát sinh chức năng mới. |
