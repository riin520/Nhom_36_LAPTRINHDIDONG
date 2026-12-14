# W13-FINAL-05 · Round 1/2 — Thực đơn, bàn và QR

**PARTIAL — READY FOR ROUND 2.** **Checkpoint chính thức 33/71 (46,48%)**. PM đã nghiệm thu 04.05 và 04.06, đóng giai đoạn 4 **6/6** và mở giai đoạn 5 Round 1/2. Giai đoạn 5 vẫn **0/8 chính thức**, giai đoạn 3 **5/7**, P4 theo phân công gốc **20/24 (83,33%)**.

## Quyết định và baseline

PM đã duyệt MASTER Rev2 với SHA-256 `9d45c12af11392ab72e118a32502a9f1a8ff696333c7316c8204b8623aea48c1`. Rev3 lưu quyết định và trạng thái Round 1, giữ 71 ID, dependency, acceptance và P4 gốc. Nhánh `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, main tham chiếu `58b425127334fdcc03cd06b546e846441fa4a172`. Đã đối chiếu 97/97 file baseline với ZIP giai đoạn 4 SHA-256 `e9e87e5433e8a1119d36314dd6af0cbcaa9415126b2c14ee9a7d5751c678f1bb`. Archive `D:\Development\N36-QA-Archive\W13-FINAL-05-ROUND1` giữ bản gốc Rev2 và ZIP giai đoạn 4. [MASTER Rev3](../N36_MASTER_FINAL_SPRINT_71_REV3.md)

Giữ hai Round, mục tiêu 80% và dung sai tối đa 8% cho vấn đề không nghiêm trọng. Kết quả PASS, FAIL, BLOCKED và NOT RUN được ghi theo thực thi. [Quản trị tiến độ](../../../PLAN.md#14-checkpoint-master-và-giai-đoạn-5)

## Nhiệm vụ 05.01–05.08

| ID | Nhiệm vụ | Round 1/2 | Bằng chứng |
| --- | --- | --- | --- |
| 05.01 | Public menu và truy vấn quản trị | PASS | 05.01-PG01, 05.01-M01, C14 |
| 05.02 | CRUD nhóm món và món gốc | PASS | 05.02-PG01, 05.02-M01 |
| 05.03 | Tạo món và cấu hình giá nguyên tử | PASS | 05.03-PG01 |
| 05.04 | Tùy chọn, topping và assignment nguyên tử | PASS | 05.04-PG01–03 |
| 05.05 | Hồi quy giá theo chi nhánh và hết hàng | PASS | 05.05-PG01, C14 |
| 05.06 | Quản lý bàn đúng phạm vi quyền | PASS | 05.06-PG01, 05.02-M01 |
| 05.07 | Sinh, đổi và xác thực QR | PASS | 05.07-PG01, QA Backend |
| 05.08 | QA liên module, consistency và contract | PARTIAL | 05.08-PG01 PASS, count/page OPEN/PARTIAL, hai endpoint liên module BLOCKED |

| Hạng mục | Source và hành vi trước | Thay đổi và bằng chứng sau | CC | KT |
| --- | --- | --- | --- | --- |
| 05.01 | Menu đọc điểm hai lần và query ID ép kiểu rộng. C14 đã có scope theo DB. | Menu giữ hai tên trường rating từ cùng aggregate. Kiểm ID đơn, kiểu bộ lọc và `$n`, giữ món chưa cấu hình trong admin với giá/cờ/CN null. PostgreSQL kiểm giá 0, hết hàng, ngừng bán và nhóm ẩn. Mock kiểm rating 4,5 với 2 lượt. | 01/04/05/07 | 01/02/03 |
| 05.02 | PUT từng ghi NULL vào cột bắt buộc hoặc dùng giá trị mặc định để ghi đè. | Omit bảo toàn cột với SQL một statement. Chỉ ảnh/mô tả được clear bằng null. Test 400/404/409, history FK và owner-only. | 01/02/04/06 | 01/02/03 |
| 05.03 | Nhánh tự cấu hình giá trong monPost gắn với ngữ cảnh chi nhánh, trong khi C14 chỉ cho owner tạo món gốc. | Owner INSERT một dòng bằng RETURNING. PUT giá là UPSERT riêng. Test FK, trùng tên, từ chối giá âm và cấu hình giá 0. | 01/02/04/10 | 01/02/03 |
| 05.04 | Assignment cũ thiếu dấu `$` ở placeholder, DELETE và INSERT tách rời. | Validate ID và FK trước DELETE, khóa dòng món, thay toàn bộ trong một transaction. Hai test cố định lỗi ở INSERT sau DELETE và quan sát đối thủ chờ khóa thật. | 01/02/06/07 | 02/03 |
| 05.05 | C14 đã nghiệm thu PUT giá và PATCH cờ. | Giữ UPSERT, giá 0 và quyền. PATCH đọc lại actor dưới khóa dòng, giữ nguyên giá và trả 404 khi thiếu cấu hình. Quote sau đổi cờ khớp SQL. | 01/02/04/08 | 01/02/03 |
| 05.06–07 | PATCH bàn lấy giá trị bỏ qua từ lần đọc cũ. QR lookup đọc cờ ca mở riêng. | Transaction kiểm quyền hiện hành, PATCH bảo toàn trường omit. Race trùng tên trả 201/409, tên giống ở CN khác hợp lệ. QR hex32 đổi thành mã khác, tra mới/cũ đúng, luồng thật trả 72.600 đồng và replay cùng ID. | 01/02/03/04/06/08 | 01/02/03 |
| 05.08 | R1-QA-03 có yêu cầu kiểm việc đổi scope giữa xác thực và ghi, count/page hai statement. | Sửa recheck trong PATCH trạng thái, bàn và hết hàng. PostgreSQL chứng minh kết quả từ chối và không đổi trạng thái/log/cờ. Count/page đề xuất QA debt. | 01/02/03/04/07/10 | 02/03 |

[Nguồn menu](../../../backend/src/controllers/menuController.js#L9) · [Catalog và C14](../../../backend/src/controllers/productController.js#L102) · [Bàn và QR](../../../backend/src/controllers/productBoardController.js#L32) · [PATCH trạng thái](../../../backend/src/controllers/orderController.js#L652) · [Suite PostgreSQL](../../../backend/test/catalog.integration.test.js)

## Kiểm thử và oracle

| Lượt | File hoặc test | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: | ---: |
| Regression đầy đủ đầu Round | 30 file, 1.104 leaf | 911 | 2 | 191 |
| Regression cuối Round | 30 file, 1.104 leaf | **913** | **0** | **191** |
| Runtime PostgreSQL catalog | 10 test | **10** | **0** | **0** |

Hai FAIL hồi quy đầu thuộc mock `order-public.test.js` chưa mô hình hóa SELECT actor FOR SHARE của PATCH xác thực. Bổ sung nhánh mock và assertion theo SQL mới. Sau đó 99/99 ca public và hồi quy đầy đủ đạt. Không đổi kỳ vọng kết quả HTTP. Mọi **1.091** định danh, trạng thái và lý do skip baseline giữ nguyên. Thêm 2 mock và 1 test opt-out PASS, cùng 10 ca SQL skip khi cờ mặc định tắt.

Ca runtime chạy trên ứng viên 100 file SHA-256 `77f54dc08553d4f6643476dbcbcae64aeed7ca7cbc6ac93739f41ae6b074cb4b`. Ứng viên hồi quy cuối SHA-256 `694169626156ae3730c59c53bd449d6145f15e1310ab432360fcb89924b09b3e` khác đúng file mock public, production source và suite PostgreSQL giống bản đã chạy. **3** ca quan sát khóa thật qua `pg_stat_activity`, `pg_locks`, `pg_blocking_pids` cùng PID + backend_start. Hai assignment quan sát blocker trên giao dịch cho cùng món. Ca tạo bàn song song xác nhận unique constraint theo chi nhánh.

R1-QA-03 ghi nhận trước sửa một PATCH trạng thái dùng quyền cũ sau khi thay đổi scope fixture. Sau sửa, `05.08-PG01` nhận 403 cho cả đơn, tồn kho, bàn và cho actor vừa bị khóa. Oracle giữ nguyên dữ liệu và log của các ca bị từ chối. Việc đổi quyền fixture qua SQL được phép nên kết quả này kiểm giao thức recheck với thay đổi đã commit trong PostgreSQL. Lượt qua hai endpoint thật gặp `permission denied for table chi_nhanh` khi API quản trị nhân viên lấy row lock, được ghi BLOCKED và không chạy lại. Bước khôi phục riêng kiểm fingerprint PK, 17 nhóm FK, trừ đúng 13 hàng thuộc probe rồi so snapshot 19 bảng trước/sau cleanup. Sequence mã đơn của probe vẫn `4,true`.

Postman đọc local được cung cấp với biến rỗng và kiểm giới hạn GET/loopback bằng test script. Round 1 chưa chạy Postman độc lập. Thiết bị và camera thuộc 08.07. [Postman đọc local](../../../postman/week13-catalog-boards-read.postman_collection.json)

## PostgreSQL, fixture và giới hạn an toàn

| Môi trường | Snapshot đầu/cuối | Sequence mã đơn | Kết quả |
| --- | --- | --- | --- |
| `nhom36_qa` 127.0.0.1:55432 | 19/19, `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a` | `4,true → 5,true` | 10 cohort runtime cleanup đúng PK/FK. Observer xác nhận 0 fixture, 0 session ngoài observer, 0 prepared transaction. Smart shutdown, port đóng. |
| `nhom36_test` 127.0.0.1:5432 | 19/19, `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | `381,true` | Guard chỉ đọc. Metadata và PID listener/service khớp đầu/cuối. |

Guard xác minh PG 15.20, OID 16391, system identifier 7718766425688974576, HBA loopback SCRAM và runtime admission. Chỉ cấp UPDATE cho tester ở `ban`, `nhom_mon`, `nhom_tuy_chon`, `topping` theo PM. Không có quyền bổ sung cho `chi_nhanh` hoặc observer. Mỗi cohort dùng giao dịch cleanup, so đủ 19 bảng trước COMMIT, observer độc lập đọc lại sau COMMIT. Một mã đơn mới từ create thành công. Replay và ba ca từ chối đặt hàng không làm tăng sequence. Không reset sequence/schema/seed.

Sandbox yêu cầu phê duyệt thao tác ghi archive ổ D, Desktop và quản lý cluster ngoài workspace. Đã dùng phê duyệt theo từng thao tác. Quyền PostgreSQL chặn ca hai endpoint như trên, không dùng dữ liệu hoặc quyền bổ sung để né giới hạn. Runtime QA và regression đã tách cờ opt-in, không stage, commit, push, merge hoặc deploy.

## QA debt và Round 2

| ID | Mức và trạng thái | Bằng chứng và hướng xử lý |
| --- | --- | --- |
| R1-QA-03 · actor | Release blocker đã sửa, chờ review Round 2 | Đọc lại role, chi nhánh và khóa tài khoản dưới khóa dòng trong transaction. 05.08-PG01 xác nhận 3 yêu cầu ngoài phạm vi và 1 yêu cầu từ tài khoản vừa khóa đều bị từ chối. |
| R1-QA-03 · count/page | QA debt · OPEN/PARTIAL | Hai statement có thể thấy hai trạng thái khác nhau khi có ghi đồng thời. Oracle quan sát `tong=1` và trang rỗng. Chờ quyết định về snapshot nhất quán. |
| 05.08 · hai endpoint thật | BLOCKED tại QA 55432 | API nhân viên cần quyền lấy khóa hàng trong bảng `chi_nhanh`. Giữ quyền đã duyệt. PASS PostgreSQL ở phần actor dựa trên thay đổi scope của chính fixture, qua SQL được phép. |
| R1-QA-04 | OPEN/PARTIAL · 06.06 | Guest legacy sau `ON DELETE SET NULL`. |
| R1-QA-02 | DEFERRED · 07.03 | Postman độc lập NOT RUN. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING · giai đoạn 7 | Giữ hồ sơ Repair 2/2 và đích nghiệm thu cũ. |
| R1-E2E-01 | DEFERRED · 08.07 | Camera QR, xuất ảnh QR và app trên thiết bị NOT RUN. |

Release blocker về actor đã được sửa và xác minh trên phạm vi ca thực thi. Count/page vẫn mở và không dùng dung sai để đổi trạng thái test. Giai đoạn 5 chờ BA/PO review, Round 2 và PM nghiệm thu. [Sổ QA debt](../../../PLAN.md#qa-debt-sau-05-round-12)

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

**Tổng 33/71 (46,48%). P4 gốc 20/24 (83,33%).** Giai đoạn 4 đã CLOSED 6/6 theo PM.

## CC–KT

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 05 Round 1 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Oracle menu, tồn kho, cờ QR, dữ liệu quote/create và response lỗi. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Khóa món, rollback assignment, giữ lịch sử và so snapshot 19 bảng. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. QR hex32, guard DB và artifact lọc bí mật/capability. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. C14, scope bàn và đọc lại quyền actor trong transaction. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Giữ DTO, trạng thái null, giá 0, envelope lỗi và snapshot. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Giữ quy tắc công khai menu và luồng QR → menu → quote → create. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ 71 ID, 1.091 identity hồi quy và schema/seed. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Kiểm DTO và hành vi Backend liên module, handover chưa tới thiết bị. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Tôn trọng INT4211 C.3, C14, C19–C25 và MASTER Rev2. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Sửa đúng lỗi được quan sát, chỉ cấp UPDATE bốn bảng QA theo PM. |

| Mã | Định nghĩa lịch sử | Áp dụng 05 Round 1 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Kế thừa schema, seed, pricing, create, DTO và nghiệp vụ C14 đã nghiệm thu. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Thêm minh chứng HTTP, PostgreSQL, rollback, concurrency và QA debt. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Áp dụng. Sửa PUT mất giá trị, assignment thiếu nguyên tử và phạm vi ghi theo actor cũ. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh trong phạm vi thực hiện. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không phát sinh trong phạm vi thực hiện. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh chức năng nghiệp vụ mới. |
