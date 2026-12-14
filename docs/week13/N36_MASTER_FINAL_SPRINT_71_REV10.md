# N36 — MASTER FINAL SPRINT 71 · REVISION 10

**Ngày cập nhật:** 14/12/2026 (ICT). **Dự án:** INT4211 HK261, Nhóm 36, đề 01 — Hệ thống quản lý chuỗi quán cà phê – trà sữa.

**Trạng thái:** PM/BA-PO nghiệm thu Backend local theo T07 (có bảo lưu); **54/71 (76,06%)**, P4 gốc **20/24 (83,33%)**, Release Gate **9/9** trong phạm vi QA local. 07.06–08 chưa được phê duyệt. [Biên bản Rev10](evidence/W13-FINAL-07-release-acceptance.md).

## 0. Nguồn sự thật và cách sử dụng

- File này là bảng điều hành 71 vị trí. `AGENTS.MD` giữ quy tắc, `docs/api-contract.md` giữ hợp đồng chi tiết; `PLAN.md` giữ lịch sử và checkpoint. Khi có mâu thuẫn, đề giảng viên > quyết định PM đã duyệt và contract phù hợp đề > source/evidence mới nhất theo module > tài liệu cũ. Source code không tự trở thành đặc tả.
- Tải file vào Desktop thực tế/N36; PM giữ một bản, Codex đọc bản local và lưu bản theo quy trình dự án, ChatGPT đọc file này khi được đính kèm/tra cứu. Không giả định đồng bộ ba bản tự động. Rev3 được lưu trong repo theo chỉ thị PM và liên kết từ AGENTS.MD. PM giữ nguyên bản Rev2 đã duyệt.
- Giữ ID ổn định. Mỗi báo cáo ghi revision, task ID, status, source/evidence/hash, debt, quyết định PM, checkpoint trước/sau. Chỉ tăng DONE khi PM duyệt. Lưu revision mới và changelog, giữ bản cũ. Không đổi mẫu số 71/24 hoặc trùng đếm khi nhận thêm việc.
- Từ nay cuối mỗi tin nhắn công việc: bảng nhiệm vụ của giai đoạn đang làm (ID, việc, trạng thái, Round), bảng tổng 10 giai đoạn, P4 gốc và QA debt quan trọng. Không gọi UI chat là ghim cố định; dùng footer nhất quán.
- Hai Round/giai đoạn: Round 1 triển khai toàn bộ + tự test + một báo cáo; BA/PO review tập trung; Round 2 sửa lỗi + final verification + một báo cáo. Không tự mở Round 3; debt chuyển đúng đích, blocker nghiêm trọng chặn phát hành chức năng liên quan. Không dùng deadline để sửa expected hoặc bỏ guard.
- Mục tiêu 80% phạm vi, dung sai tối đa 8% trong phạm vi đó (tương đương tối đa 6,4 điểm % tổng phạm vi nếu có mẫu số đo hợp lệ). Không phải 8% giao dịch sai, không phải tỷ lệ chất lượng thực đo. Giữ mọi yêu cầu bắt buộc của đề; chỉ giảm phần nâng cao/coverage rủi ro thấp, không bỏ phân quyền, tiền, dữ liệu, transaction, bảo mật, luồng chính. Lỗi chưa đạt phải có severity/owner/đích/acceptance; không tính DONE giả. Không dùng số test PASS để suy ra chất lượng 80%.

## 1. Baseline Rev2 và nguồn đối chiếu

| Nguồn | Revision / nhận xét |
|---|---|
| Repo chính | https://github.com/riin520/Nhom_36_LAPTRINHDIDONG |
| main | `58b425127334fdcc03cd06b546e846441fa4a172` — PR11 đã merge; 57 endpoint, chưa tích hợp P4 local giai đoạn 1–4 |
| P4 local | `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`, working tree Round2 (33 đường dẫn, 13 tracked sửa, 20 untracked, index trống) |
| P4 employee PR11 | `5123eae52e15778c75b96c41e723ad62046e7d1a` đã merge; bản remote chưa chứa sửa giao thức mở ca C16 local |
| PR7 | `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` — lịch sử P1, contract nháp; không merge nguyên trạng |
| PR10 | `055cc188170ea3a0821a6076351cceaefc30d667` — nguồn Android cũ, PR13 chứa PR10 |
| PR12 | `37dfc50ab59017bacf3ca4dd2a34156cfbfd504e` — Flutter candidate; kiểm revision mới khi 08 |
| PR13 | `c53834922e4e9afa1bab8ddf81912357ef827ae0` — Android candidate mới hơn nhưng Backend/contract cũ hơn P4, chưa nghiệm thu, tạm gác |
| Render | https://nhom-36-laptrinhdidong-backend-api.onrender.com — theo hồ sơ deploy, main cũ 005b2b0, auto-deploy off; xác minh lại khi 07, không giả đã deploy 58b4251 |
| DOCX đề gốc | DoAn_CuoiKy_25DeTai_INT4211.docx, Git blob `54db111948d3e66481d60238bfe43947fa95b76b`, SHA256 `5a44f402c6a156bf5d35335122e6dbcc3c94ffa1576ab9c1b372a2dd9d05710a`; khớp byte với blob repo đã ghi nhận |
| Round2 ZIP | W13-FINAL-04-ROUND2-full-text.zip, SHA256 `e9e87e5433e8a1119d36314dd6af0cbcaa9415126b2c14ee9a7d5751c678f1bb` |
| Manifest | 87 bảo vệ `84a56b40174feac0cf04b09ce7a1fec1a522802b748366dd872d2950af6e3323`; ứng viên 89 `eccf9b842d37fa7ff128a6e101092ec633259694127b1595b3a4ceed41739796`; bàn giao 97 `2fea15ac73a89b16224dff2acaacf3a1610fb426bf18a61d7f53f91d6da28839` |
| Contract local | 119237 byte SHA256 `832abb4a2731b10a77f1ce98f47f85b223fcf83247c19bdaf62e6e611b56322b`, §1–16; evidence 04 149295 byte SHA256 `97e582a76b5d10b92d861fe8e6080bad183e16bd437657b1f34064ce3c3cc7c6` |
| Tài liệu lịch sử | N36_MASTER_FINAL_SPRINT_71_RECOVERY(1).md, N36_SAVE_GAME_2026-12-12_C14_PENDING_SQL(1).md, evidence 01/02/03, ZIP 04.02–04.05 và Round1/2. Giữ nguyên bản lịch sử, không lấy trạng thái cũ thay mốc mới. |

**Phạm vi rà soát và giới hạn:** kiểm inventory 13 PR và 9 nhánh; đọc/đối chiếu các tài liệu nghiệp vụ chính của main và biến thể contract PR7/10/12/13, source controller/router/schema liên quan, các artifact local Round2, hồ sơ Recovery và đề Word. Không khẳng định đã đọc từng dòng mọi file binary/ảnh/tài liệu trùng trên mọi revision hoặc chạy lại code trên laptop. Trước từng giai đoạn Codex đối chiếu source local thực tế theo manifest; main có lỗi lịch sử C14 đã sửa local, không sửa lại chỉ vì main cũ. Tên nguyên văn 00.01–00.08, 03.01–03.07 và 05–09 không phục hồi đầy đủ. 05–09 là **36 ID tái lập mới**, không gọi là nguyên văn cũ. Các nhãn 03 lấy từ phạm vi evidence. 00 giữ vị trí lịch sử không invent acceptance.

### 1.1 Nguồn cụ thể theo module

| Nguồn | Vị trí / công dụng |
|---|---|
| main AGENTS.MD / PLAN.md / README.md / phan-cong.md / docs/phan-cong.md | quy định, mốc, nhóm, phạm vi và baseline lịch sử |
| main docs/api-contract.md (752 dòng, blob 0dc6da39), api.md (183 dòng) | §8 report, §9 voucher, §10 staff; không thay contract local mới |
| main docs/database.md / backend/db/schema.sql / seed.sql | 19 bảng, FK/unique, 3 CN/32 món/30 bàn/66 đơn trong 14 ngày ở seed; verify thực tế lúc release |
| main docs/use-case.md / docs/week9/final / checkpoint-week11 | UC01–07, phân tích/thiết kế, 70/70 checkpoint cũ, hai màn mỗi app cũ |
| main docs/AUDIT-W11.md / docs/DEPLOY.md / docs/PRE-PUSH.md | lỗi lịch sử, deploy và secret hygiene |
| main docs/week12/HANDOVER.md L27,59–85,89–151,156–192 | audit assignment/SQL, P1-01–04, P2-01–04, P3-01–05, P4 |
| main docs/week12/evidence/W12-P4-{report-api,voucher-api,qa-postman}.md | bằng chứng report/voucher/Newman lịch sử; không cộng lặp |
| main docs/week13/HANDOVER-P4.md / evidence/W13-P4-employee-api.md | 175 distinct PASS checkpoint employee, C16 dependency sau này xử lý local |
| PR7 PLAN.md (196 dòng), contract (155 dòng), phan-cong cũ | lịch sử, có schema 15 bảng và phân công P2/P4 cũ; không dùng thay main 19 bảng và phân công mới |
| PR10 contract 258 dòng; PR12 585 dòng; PR13 261 dòng và docs/api-admin.md 109 dòng | so khác biệt hợp đồng, PR13 không là chuẩn Backend mới. PR13 thêm dashboard/detail/delete/reset/branch PUT ngoài scope đã duyệt; review sau 07 |
| main productController.js L71–225,246–309,328–425 | omit PUT, monPost nhiều bước, assignment placeholder thiếu $, DELETE trước INSERT, CRUD còn cần kiểm; C14 local đã xử lý scope và monGet |
| main menuController.js L9–132; productBoardController.js L47–125; boards.js | public menu, QR flags và board scope, duplicate name; PR13 có mapping 23505 nhưng chưa nhận source |
| main reviewController.js L27–126, authController.js L9–91, schema L498–537 | trim trước type, review duplicate UNIQUE, ownership, auth/history/points |
| local contract §11–16 + QA RUNBOOK / HANDOVER-ORDER-STATUS / PLAN §13 | baseline nghiệp vụ C14–25 và debt hiện hành |

## 2. Tiến độ chính thức và baseline lịch sử

| Giai đoạn | Rev6 | Rev7/8 | Rev9 | Rev10 | Tổng |
|---|---:|---:|---:|---:|---:|

| 00 Chuẩn bị và baseline | 8 | 8 | 8 | 8 | 8 |
| 01 Chi nhánh và RBAC | 6 | 6 | 6 | 6 | 6 |
| 02 Ca làm và nhân viên | 8 | 8 | 8 | 8 | 8 |
| 03 Tính tiền và tạo đơn | 5 | 5 | 6 | 7 | 7 |
| 04 Đơn hàng và trạng thái | 6 | 6 | 6 | 6 | 6 |
| 05 Thực đơn, bàn và QR | 7 | 7 | 8 | 8 | 8 |
| 06 Khách hàng, điểm và đánh giá | 0 | 3 | 6 | 6 | 6 |
| 07 Tổng nghiệm thu Backend và phát hành | 0 | 0 | 1 | 5 | 8 |
| 08 Tích hợp Android và Flutter | 0 | 0 | 0 | 0 | 7 |
| 09 Hồ sơ và bảo vệ | 0 | 0 | 0 | 0 | 7 |
| **Tổng** | **40 (56,34%)** | **43 (60,56%)** | **49 (69,01%)** | **54 (76,06%)** | **71** |

**Giai đoạn hiện tại:** 07.01–05 DONE trong phạm vi QA local và bảo lưu đã duyệt. 07.06–08 chưa được phép; không mở Round 3.

## 3. MASTER — 71 nhiệm vụ, source, acceptance, dependency

`DONE*`: nghiệm thu lịch sử cấp giai đoạn, chưa tìm tên/acceptance gốc từng mốc. `RECOVERY/EVIDENCE`: tên hoặc phạm vi có căn cứ trong hồ sơ cũ; `EVIDENCE-LABEL`: nhãn tóm tắt mới cho phạm vi cũ. `R2-NEW`: ID và acceptance tái lập theo nguồn, chưa triển khai. `REVIEW PASS → PM`: đạt review kỹ thuật nhưng chưa cộng. `BLOCKED/PENDING→07`: nợ giữ ID cũ. Các prefix 05.A–H chỉ liên hệ prompt trước, **ID điều hành là 05.01–05.08**. Không tạo thêm task đếm tiến độ.

### 00. Chuẩn bị và baseline — 8 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 00.01 | Mốc lịch sử 00.01 — tên gốc chưa khôi phục | Có manh mối ID trong RECOVERY; giữ hồ sơ chuẩn bị tiếp quản. | Giữ nghiệm thu cấp giai đoạn 0; không tự bổ sung acceptance lịch sử. | — | DONE* | HIST-MISSING |
| 00.02 | Git setup — tên gốc chưa khôi phục | Tạo feat/p4-final-backend từ 5123eae; kiểm Git baseline, working tree. | Evidence Git setup trong RECOVERY §3; không chạy lại. | 00.01 | DONE* | HIST-CLUE |
| 00.03 | Mốc lịch sử 00.03 — tên gốc chưa khôi phục | Giữ nguyên vị trí đã nghiệm thu; tên và phạm vi từng hàng thiếu. | Nghiệm thu cấp giai đoạn 0 (8/8); không suy diễn chứng cứ riêng. | — | DONE* | HIST-MISSING |
| 00.04 | Mốc lịch sử 00.04 — tên gốc chưa khôi phục | Giữ nguyên vị trí đã nghiệm thu; tên và phạm vi từng hàng thiếu. | Nghiệm thu cấp giai đoạn 0 (8/8); không suy diễn chứng cứ riêng. | — | DONE* | HIST-MISSING |
| 00.05 | Mốc lịch sử 00.05 — tên gốc chưa khôi phục | Giữ nguyên vị trí đã nghiệm thu; tên và phạm vi từng hàng thiếu. | Nghiệm thu cấp giai đoạn 0 (8/8); không suy diễn chứng cứ riêng. | — | DONE* | HIST-MISSING |
| 00.06 | Mốc lịch sử 00.06 — tên gốc chưa khôi phục | Giữ nguyên vị trí đã nghiệm thu; tên và phạm vi từng hàng thiếu. | Nghiệm thu cấp giai đoạn 0 (8/8); không suy diễn chứng cứ riêng. | — | DONE* | HIST-MISSING |
| 00.07 | Mốc lịch sử 00.07 — tên gốc chưa khôi phục | Giữ nguyên vị trí đã nghiệm thu; tên và phạm vi từng hàng thiếu. | Nghiệm thu cấp giai đoạn 0 (8/8); không suy diễn chứng cứ riêng. | — | DONE* | HIST-MISSING |
| 00.08 | Mốc lịch sử 00.08 — tên gốc chưa khôi phục | Giữ nguyên vị trí đã nghiệm thu; tên và phạm vi từng hàng thiếu. | Nghiệm thu cấp giai đoạn 0 (8/8); không suy diễn chứng cứ riêng. | — | DONE* | HIST-MISSING |

### 01. Chi nhánh và RBAC — 6 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 01.01 | Chốt contract API danh sách chi nhánh | Contract §11; nguồn CN theo DB, owner toàn chuỗi, manager CN hiện tại. | DTO 8 trường, scope và mã lỗi; quyết định đã duyệt. | 00 | DONE | RECOVERY |
| 01.02 | Triển khai và QA API danh sách chi nhánh | branchController.js, branches.js, app.js; tests. | 14 mock + 6 SQL, giữ DTO và giờ HH:mm:ss. | 01.01 | DONE | RECOVERY |
| 01.03 | Phân quyền dữ liệu dùng chung toàn chuỗi | products router/controller; C14, 14 route ghi owner-only, 5 GET staff. | KHACH không gọi admin; public menu giữ; dữ liệu global chỉ owner ghi. | 01.02 | DONE | RECOVERY |
| 01.04 | Tách quyền thiết lập giá và hết hàng | PUT giá owner; PATCH hết hàng owner/manager đúng CN. | Giá 0..10M, giữ flag khi omit, PATCH không tạo dòng/đổi giá; scope. | 01.03 | DONE | RECOVERY |
| 01.05 | Kiểm thử RBAC / PostgreSQL C14 | Bộ QA C14, SQL branch/product và regression. | Fixture/rollback/scope đúng, giữ chứng cứ và số liệu lịch sử. | 01.03–04 | DONE | RECOVERY |
| 01.06 | Nghiệm thu, tài liệu và commit | Contract §12, evidence 01, commit 192b93a. | Nghiệm thu lịch sử; không mở lại C14. | 01.05 | DONE | RECOVERY |

### 02. Ca làm và nhân viên — 8 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 02.01 | Phân tích và chốt contract | C15–18, §13, UC04, giao thức nhân viên. | Đối chiếu source, quyết định ca, note, scope, khóa. | 01.06 | DONE | EVIDENCE |
| 02.02 | API ca hiện tại | GET hien-tai, DTO ca mở. | 404 thiếu ca; scope, tạm tính, nullable. | 02.01 | DONE | EVIDENCE |
| 02.03 | API mở ca và validation | POST mo, parser route và input. | HTTP 200, context chi_nhanh_id, tiền đầu ca, 400/413/415, conflict. | 02.01 | DONE | EVIDENCE |
| 02.04 | Giao thức khóa với nhân viên | Khóa user FOR UPDATE, đọc lại role/locked/CN, branch FOR SHARE. | Mở ca vs khóa/điều chuyển cả hai thứ tự; stale 409, khóa 403. | 02.03 | DONE | EVIDENCE |
| 02.05 | Chốt ca và đối soát | PATCH chot, actual cash/bank, note, C17. | Chặn pending, chỉ đúng người mở, chênh thực-kỳ vọng, ca tạm nghỉ vẫn chốt, hủy loại doanh thu. | 02.01–04 | DONE | EVIDENCE |
| 02.06 | Lịch sử ca | GET ca-lam; DTO live/closed C18. | Ngày VN, scope, sort, giới hạn 200, giữ snapshot đóng. | 02.02,05 | DONE | EVIDENCE |
| 02.07 | PostgreSQL integration, concurrency và regression | SQL thực, actor lock/shift, oracle, snapshot. | 31 SQL PASS; bảo toàn ledger và evidence C16; 545 regression PASS tại checkpoint. | 02.02–06 | DONE | EVIDENCE |
| 02.08 | Evidence, nghiệm thu và commit | Evidence 02 và commit 3cf56de. | Bảo toàn 01, CC–KT, nghiệm thu và commit lịch sử. | 02.07 | DONE | EVIDENCE |

### 03. Tính tiền và tạo đơn — 7 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 03.01 | Phân tích và chốt contract pricing/order | §14, F01–F14, D01–D13, UC01/02. | Bảng nguồn, quyết định đã duyệt, baseline mock. | 02.08 | DONE | EVIDENCE-LABEL |
| 03.02 | Pricing engine và validation | pricing.js, pricingService.js, input; server DB-first, BigInt. | Giá giả bị bỏ qua, số nguyên, options/topping, qty, giá 0, đúng CN. | 03.01 | DONE | EVIDENCE-LABEL |
| 03.03 | Quote và kiểm tra voucher | quoteService, public check, parser; §9.7/14. | Cùng công thức, read-only, mã case-sensitive, đúng giới hạn và DTO. | 03.02 | DONE | EVIDENCE-LABEL |
| 03.04 | Create, replay và ownership | orderController, route, orderReplay; UUID + payload, guest/KHACH. | 201/200/409, replay không trùng dù ca đóng, snapshot, không gửi giá/capability ngoài contract. | 03.02–03 | DONE | EVIDENCE-LABEL |
| 03.05 | Transaction, voucher và rollback tạo đơn | Lock ca, recheck, conditional voucher update, header/detail/log; commit trước response. | Mock protocol/rollback, không tăng lượt khi fail, race/commit ambiguous không suy diễn. | 03.04 | DONE | EVIDENCE-LABEL |
| 03.06 | PostgreSQL integration và final gate tạo đơn | QA-DEBT-03.06; suite orders integration; archive Repair2. | Khôi phục gate trên QA cô lập: 50 acceptance order, hồi quy 75 SQL lịch sử và baseline identity; cleanup 19 bảng. Không cộng kết quả khác ứng viên để lấy PASS. | 07.02; 03.02–05 | DONE · PM/BA-PO Rev9 · gate 50/50 × 2 | EVIDENCE-LABEL |
| 03.07 | Nghiệm thu và đóng giai đoạn 3 | Evidence/contract, hồ sơ commit theo PM. | 03.06 đạt/PM xử lý blocker rõ ràng; không ghi DONE nếu chưa đạt; không commit giả. | 03.06,07.04 | DONE · Rev10 · 03.06, T01, T07 | EVIDENCE-LABEL |

### 04. Đơn hàng và trạng thái — 6 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 04.01 | Phân tích chỉ đọc về đơn hàng, trạng thái và theo dõi | Audit 04.01, C19–25, 120 HTTP mock + 17 unit baseline. | Chốt ma trận quyền, DTO, state, lock, điểm. | 03.01–05 | DONE | EVIDENCE |
| 04.02 | Danh sách và chi tiết theo ID | GET list/detail, safe bigint, snapshot, scope, ngày VN. | Envelope, ma trận scope, pagination, không phát tán UUID; mock đạt. | 04.01 | DONE | EVIDENCE |
| 04.03 | Theo dõi và hủy theo capability | Public UUID guest-only, generic404, lock cancel, parser. | Guest/member tách đúng; status 200/400/409; 99 mock PASS. | 04.01–02 | DONE | EVIDENCE |
| 04.04 | PATCH trạng thái, log và điểm | C21–25; lock row, state, atomic points/history/log. | Điểm floor(net/10000), một lần, overflow rollback; regression 909 PASS tại 04.04. | 04.01–03 | DONE | EVIDENCE |
| 04.05 | HTTP/PostgreSQL và concurrency | QA 55432, 50 acceptance, 50 independent runtime tests qua 2 Round. | 50/50, PG25 8/8, PGF 8/8, 19 bảng khớp, 0 fixture, 910 PASS/181 SKIP. | 04.02–04 | ACCEPTED | EVIDENCE |
| 04.06 | Tương thích P2/P3, tài liệu và nghiệm thu phần trạng thái | HANDOVER-ORDER-STATUS, HTTP/contract và Postman collections. | Backend PASS; polling/âm báo/app thực NOT RUN → 08; Postman độc lập NOT RUN → 07. Không coi E2E đã đạt. | 04.05 | ACCEPTED | EVIDENCE |

### 05. Thực đơn, bàn và QR — 8 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 05.01 | 05.A — Public menu và truy vấn quản trị | GET /api/menu, GET /api/mon; menuController.js, productController.js monGet; audit C01/C02/C04/C15; §3.3/12. | Đúng CN/nhóm/giá/cờ, 0 khác hết hàng, không mượn giá; mô tả/ảnh/options/topping/rating DTO giữ; validation ID/filter; C14 scope và tổ hợp $n. Tìm kiếm client theo tên/mô tả, không bắt buộc API mới. | 01.03–05,04.06 | ACCEPTED | R2-NEW |
| 05.02 | 05.B — CRUD nhóm món và món gốc | nhomMonCrud, monPut, monDelete, products router; C03/C06/C07. | Owner-only ghi; omit giữ giá trị theo contract, nullable rõ, lỗi validation/FK/unique có mã đúng, không xóa lịch sử. Tạo món thuộc 05.03. | 01.03,05.01 | ACCEPTED | R2-NEW |
| 05.03 | 05.C — Tạo món và cấu hình giá nguyên tử | monPost; kiểm owner chi_nhanh_id null theo C14, giữ cách cấu hình giá đã duyệt, không tự bắt tạo giá mọi CN. | Validate trước ghi; nếu nghiệp vụ nhiều bước dùng transaction, fault sau INSERT không orphan, response sau commit. Happy path owner và lỗi FK/giá. | 05.02,01.04 | ACCEPTED | R2-NEW |
| 05.04 | 05.D — CRUD nhóm tùy chọn, tùy chọn và topping; assignment nguyên tử | nhomTuyChon*, tuyChon*, topping*, monPutTuyChon, monPutTopping; C10–13. | Bảo toàn omit/flags/giá; validate ID và FK, tham số $n đúng, DELETE+INSERT cùng transaction, lỗi giữ toàn bộ liên kết cũ; concurrency cùng món; quote/create đúng. Không tạo DELETE mới. | 05.02–03,03.02–05 | ACCEPTED | R2-NEW |
| 05.05 | 05.E — Hồi quy giá theo chi nhánh và hết hàng | PUT /mon/:id/chi-nhanh/:cnid, PATCH /het-hang; C08/09/14 đã nghiệm thu. | Owner giá; manager chỉ cờ CN mình, owner cũng được PATCH; 0 hợp lệ, chưa cấu hình 404, omit giữ flag, public menu và pricing nhất quán. Không viết lại nếu đạt. | 01.04–05,05.01,05.03–04 | ACCEPTED | R2-NEW |
| 05.06 | 05.F — Quản lý bàn đúng scope và CRUD hiện hành | GET/POST /chi-nhanh/:id/ban, PATCH /ban/:id; productBoardController.js; D03–05. | Owner/manager đúng phạm vi, guest/member 403; validate ID/tên/cờ, duplicate cùng CN 409 kể cả race, khác CN được, PATCH không mất field, giữ lịch sử/không chuyển CN. Không thêm DELETE. | 01.01–05 | ACCEPTED | R2-NEW |
| 05.07 | 05.G — QR sinh, đổi và xác thực | GET /ban/:maQr, POST /ban/:id/doi-qr; D06–09, UC01. | Hex32 random, QR cũ vô hiệu, mới đúng bàn/CN; DTO cờ dang_dung/dang_hoat_dong/co_ca_mo theo contract; QR→menu→quote→create chặn bàn/CN/ca sai. Export ảnh/camera thuộc 08. | 05.01,05.05–06,02,03 | ACCEPTED | R2-NEW |
| 05.08 | 05.H — QA liên module, consistency và contract | HTTP/mock + PG 55432; audit R1-QA-03, contract/UC/evidence/Postman; không nhập PR13. | Coverage 05.01–07, regression, oracle giá/assignment/QR/rollback; kiểm actor đổi scope lúc ghi, count/page; lỗi nghiêm trọng chặn release. Snapshot 19 bảng, ledger, cleanup; Round 2 và PM mới đóng. | 05.01–07 | DONE · PM/BA-PO Rev9 · B05 | R2-NEW |

### 06. Khách hàng, điểm và đánh giá — 6 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 06.01 | Đăng ký khách và xác thực tài khoản | authController, auth middleware/routes; audit B02; §2/14/15. | KHACH-only đăng ký, bcrypt, unique SĐT/email theo schema, lỗi kiểu, 401/403 đúng, không hash/privilege escalation; JWT cũ dùng DB scope. | 01,04 | ACCEPTED | R2-NEW |
| 06.02 | Lịch sử đơn của khách | GET /api/khach/toi/lich-su-don và GET /api/don-hang/:id; H01. | Chỉ đơn của mình, sort/DTO/snapshot tiền, khách khác bị chặn; guest capability tách riêng. Không mở endpoint quản trị khách ngoài đề. | 06.01,04.02–03 | ACCEPTED | R2-NEW |
| 06.03 | Số điểm và lịch sử điểm | GET /api/khach/toi/diem; H02–04; reuse C23. | Số dư và ledger độc lập SQL; điểm floor(net/10000) chỉ khi hoàn tất, không nhân đôi/đơn hủy; không tạo cơ chế đổi điểm ngoài đề. | 04.04–05,06.01 | ACCEPTED | R2-NEW |
| 06.04 | Gửi đánh giá món sau đơn hoàn tất | POST /api/danh-gia, reviewController; H05–07; uq_danh_gia_mot_lan. | KHACH đúng đơn, HOAN_TAT và món thuộc đơn, sao 1–5, note đúng kiểu trước trim/giới hạn, duplicate 409 kể cả race; no leakage. | 06.01–02,04 | DONE · PM/BA-PO Rev9 · B06 | R2-NEW |
| 06.05 | Đọc đánh giá và tổng hợp điểm món | GET /api/mon/:id/danh-gia, menuController, H08–09. | Rating/count khớp oracle, không dữ liệu cá nhân dư; thống nhất DTO với menu/Flutter, response ghi và cách refresh; zero review ổn. | 06.04,05.01 | DONE · PM/BA-PO Rev9 · B06 | R2-NEW |
| 06.06 | QA khách, điểm, đánh giá và guest legacy | PG + mock, R1-QA-04, evidence/contract/HANDOVER. | Đánh giá ON DELETE SET NULL, không tự thêm xóa khách/migration; nếu rủi ro hiện hành chặn release. Kiểm auth/history/review/points, regression affected, cleanup 19 bảng, Round 2. | 06.01–05 | DONE · PM/BA-PO Rev9 · B07 có bảo lưu provenance | R2-NEW |

### 07. Tổng nghiệm thu Backend và phát hành — 8 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 07.01 | Chốt ứng viên Backend và inventory API | So main mới, local candidate, routes thực, contract, schema/seed; kiểm phạm vi giữ PR11. | Manifest, full API inventory method/path/auth/status; phân loại optional vs mandatory, debt ledger. Không tự merge PR7/13. | 05.08,06.06 | DONE · PM/BA-PO Rev9 · manifest và inventory | R2-NEW |
| 07.02 | Khép QA-DEBT-03.06 và PostgreSQL tích hợp | Archive Repair2, 55432 guard; tái tạo đúng ma trận 03.06 và regression 75 SQL cũ (6 branch,15 employee,12 product,31 shift,11 voucher); report 6 riêng. | 50 order acceptance, legacy identities, lock/rollback, 19 bảng và cleanup; đối chiếu 625 PASS/131 SKIP lịch sử, không bắt số cũ làm tổng mới; báo thiếu, blocker. Schema+seed chạy lại trên DB trống cô lập được PM duyệt, không reseed QA hiện hành. | 03.06,05–06,07.01 | DONE · Rev10 · B01–B08, T02; bảo lưu admission, SQL lịch sử | R2-NEW |
| 07.03 | Regression tổng hợp, API/Postman và bảo mật nghiệp vụ | Default regression tất cả, HTTP thật, Postman hoặc collection execution an toàn; R1-QA-02. | Mọi route chính có coverage; thử trực tiếp 401/403, tamper price, scope, ca/đơn/voucher/review/report; khớp test identity, đủ chứng cứ, không ghi production. | 07.01–02 | DONE · Rev10 · 34 suite, Newman đọc; write NOT RUN | R2-NEW |
| 07.04 | Final Verification và nghiệm thu Backend | Round 2 sửa lỗi tập trung, run affected + final regression; 03.07 closure. | Không blocker release; debt có chủ sở hữu, đích và mức độ; 03.06/07 chỉ +2 khi PM nghiệm thu riêng; source/hash/evidence rõ. | 07.01–03 | DONE · Rev10 · T01–T07, B09.8; local QA | R2-NEW |
| 07.05 | Đồng bộ tài liệu và kiểm tra security/pre-push | api.md, Postman, contract, README, DEPLOY, schema/seed, CC–KT; Git history. | Không secret/token/.env; nếu đã lộ phải rotate, không chỉ xóa; dữ liệu demo đạt 3/30/10 mỗi CN/60 trong 14 ngày; docs khớp route. | 07.01–04 | DONE · Rev10 · security scan, docs và evidence | R2-NEW |
| 07.06 | PR tích hợp Backend và review main | Backup working tree; kiểm ancestry 5123eae đã merge, dùng branch/worktree an toàn, diff và conflict review. | PM duyệt stage/commit/push/merge riêng; không đè main, không thay lịch sử đóng góp, xác nhận SHA sau merge và regression candidate tích hợp. | 07.04–05 | TODO | R2-NEW |
| 07.07 | Deploy Backend chung lên Render/Supabase | Cấu hình service P4, backup/rollback, deploy SHA đã duyệt. | PM cấp phép deploy; Render HTTPS, Supabase active, pooler, env đúng, không reset seed production; xác nhận revision thực. | 07.06 | TODO | R2-NEW |
| 07.08 | Smoke cloud và bàn giao baseline chính thức | Health từ mạng khác, login demo, menu/QR/report đọc, URL chung/contract/revision. | Smoke read-only nghiệp vụ, 401/403 an toàn, không test ghi cloud ngoài phép; HANDOVER chung và P2/P3. Nếu cần E2E ghi demo thì kế hoạch riêng có PM duyệt. | 07.07 | TODO | R2-NEW |

### 08. Tích hợp Android và Flutter — 7 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 08.01 | Đóng hợp đồng tích hợp và chọn source ứng viên | Review diff PR13/P2, PR12/P3 mới nhất lúc thực hiện, main/backend release. | Giữ source dùng được, không lấy backend cũ; P4 tiếp quản Android, P3 giữ Flutter; CC–KT, branch plan, URL/DTO chung. | 07.08 | TODO | R2-NEW |
| 08.02 | Android nền tảng, auth, branch và thực đơn | P2 MenuFragment/ApiClient/BranchRepo; C.1/C14. | Java/XML min24, login/logout 401/locked403, cache theo session/scope, owner/manager, CRUD/giá/hết hàng, form giữ xoay, RecyclerView 1, loading/error. | 08.01,05 | TODO | R2-NEW |
| 08.03 | Android đơn hàng, bàn/QR và ca làm | OrderFragment, BanQrFragment, ShiftFragment; C19–25/C15–18. | RecyclerView thứ 2, poll theo lifecycle (nhóm 3s nếu giữ), âm báo một lần đơn mới, detail/transition/409, QR export/scan tương thích, mở/chốt thực nhập. | 08.02,02,04,05 | TODO | R2-NEW |
| 08.04 | Android báo cáo, khuyến mãi, nhân viên | BaoCaoFragment/KhuyenMaiFragment/NhanVienFragment; §8–11. | Biểu đồ doanh thu/ngày/tuần/CN, top10, giờ cao điểm, voucher exact case/ISO/owner, staff chỉ quản lý, active branch, số ca, role lock; không lấy reset/xóa ngoài scope. | 08.02,07.08 | TODO | R2-NEW |
| 08.05 | Flutter QR, menu, giỏ hàng, quote và tạo đơn | P3 PR12 hoặc mới hơn; rà F01–18, giữ source P3. | Camera QR, đúng bàn/CN, search/ảnh/mô tả, required options, qty, voucher case, cash/bank, server quote, UUID retry bền vững, không cart chéo CN, mounted. | 08.01,05,03 | TODO | R2-NEW |
| 08.06 | Flutter auth, tracking, lịch sử, điểm và đánh giá | P3 tracking/auth/history, C19/C21/C23 và 06. | Guest UUID, member ID/JWT, hủy đúng trạng thái, poll lifecycle, 409 refresh, register/login/shared_preferences, history/points/review; C.2 đủ 2 ListView.builder, undo, navigation. | 08.05,06,04 | TODO | R2-NEW |
| 08.07 | E2E hai app, thiết bị thật và nghiệm thu tích hợp | Backend chung, Android+Flutter runtime, R1-E2E-01, C.1/C.2 toàn bộ. | QR→menu→quote/create→Android nhận/âm báo→complete→Flutter tracking→điểm/review→chốt ca/report; tamper giá Postman; mạng lỗi, rotate, role, 6 màn mỗi app, 2 danh sách đúng loại, flutter analyze 0 error. Test local QA hoặc demo cloud có phép, evidence thật. | 08.02–06 | TODO | R2-NEW |

### 09. Hồ sơ và bảo vệ — 7 nhiệm vụ

| ID | Nhiệm vụ | Phạm vi / nguồn | Nghiệm thu tối thiểu | Dependency | Trạng thái | Nguồn ID/tên |
|---|---|---|---|---|---|---|
| 09.01 | Freeze release và đóng gói APK | Build Android release và Flutter release, version/tag/SHA, URL HTTPS. | Hai APK cài trên máy Android thật, login và smoke; giữ hash/artifact, không ký bằng secret đưa repo. | 08.07 | TODO | R2-NEW |
| 09.02 | Hoàn thiện báo cáo PDF | 20–35 trang, 9 mục D.2, sơ đồ, 5–7 UC, API, UI, triển khai, QA. | ≥25 test có kết quả thật, ghi fail/limits trung thực, CC–KT và tự đánh giá; không giả test. | 07–08,09.01 | TODO | R2-NEW |
| 09.03 | Video demo có thuyết minh | Quay thực tế 5–8 phút, luồng chính 2 app, giá server, ca/report/QR. | Video đúng thời lượng, revision release, không cảnh giả, không lộ bí mật. | 08.07,09.01 | TODO | R2-NEW |
| 09.04 | Slide và kịch bản bảo vệ | 10 phút trình bày + 10 phút hỏi đáp; từng người hiểu phần làm. | Demo có backup, phân vai, câu hỏi kỹ thuật SQL/transaction/JWT, giá server và scope; slide là chuẩn bị nội bộ, không coi bắt buộc nộp nếu đề không ghi. | 09.02–03 | TODO | R2-NEW |
| 09.05 | Hồ sơ đóng góp và đăng ký nhóm | Commit history, CC–KT, bảng phân công thật, review chéo, xác minh Google Sheet nhóm36. | E.3 ≥15 commit ý nghĩa/người rải 8 tuần; không tạo commit giả/đổi tác giả. Bảng phân công tỷ lệ thực được nhóm xác nhận/chữ ký; giảng viên quyết hệ số. | 07.06,08.07 | TODO | R2-NEW |
| 09.06 | Checklist nộp bài và quyền truy cập | D.1 đủ 8 sản phẩm, phụ lục 4 đủ 18 mục, quyền repo cho GV, README, link demo/tài khoản thử. | Kiểm file/link APK/PDF/video, repo/health từ ngoài, thông tin nhóm và mốc LMS; warmup, Supabase active. Không tự nộp thay PM. | 09.01–05 | TODO | R2-NEW |
| 09.07 | Bàn giao cuối, backup và bảo vệ | Archive source/release/evidence, report, known issues, future work. | PM chốt checkpoint thực, verify danh sách nộp, backup riêng không share secret, demo 10+10, ghi debt không giả DONE. | 09.06 | TODO | R2-NEW |

## 4. Chỉ thị triển khai giai đoạn 05 (để thay phần mapping mơ hồ trong Prompt 1 cũ)

- 05.01=A; 05.02=B; 05.03=C; 05.04=D; 05.05=E; 05.06=F; 05.07=G; 05.08=H + R1-QA-03. Không để DEV tự đặt tên ID. Bảng §3 là phạm vi điều hành chính thức sau PM duyệt; prompt cũ vẫn dùng các guard/acceptance kỹ thuật phù hợp, thay mọi câu “tìm/mapping MASTER gốc” bằng mapping này.
- Không bắt đầu khi PM chưa duyệt nghiệm thu 04.05–06 và Rev2. Round1 làm tất cả 05.01–08 trong một lượt, 05.08 là QA/handover kỹ thuật nội bộ; Round2 sửa lỗi và xác minh cuối, PM mới cộng task đạt. Không lặp lại stage 1–4 đã đạt hoặc review PR13 ngay lúc này. Nếu monPost owner chỉ tạo món gốc, không tự thêm bước giá chỉ để test transaction; kiểm flow nhiều bước thực sự tồn tại/được contract duyệt, không để orphan khi lỗi. Tách CRUD món và create; 05.05 chỉ regression C14 trừ bug có bằng chứng.
- Giữ semantics QR: `dang_dung` là enabled không phải occupied; lookup và menu chỉ đọc theo contract, không tự áp chặn ca mở vào menu đọc; quote/create mới phải kiểm đúng ngữ cảnh. Mã QR bàn hex32 khác UUID ma_client. Không thêm DELETE bàn/CRUD branch/reset mật khẩu/dashboard/chi_tiet=1 từ PR13; nếu cần cho app đánh giá riêng sau Backend.
- C14 owner-only dữ liệu dùng chung; owner PUT giá, manager chỉ PATCH hết hàng CN mình (owner cũng PATCH được); không quay về quyền quản lý giá ở doc cũ. Schema 19 bảng và snapshots đơn giữ nguyên. Sửa tối thiểu source + tests, không mở UI. Tài liệu append contract, use-case, evidence, PLAN, AGENTS; CC–KT đầy đủ. Cập nhật đúng ID, không dùng lại C14 làm checkpoint mới.
- Baseline 04 Round2: 29 file, 910 PASS/181 SKIP/0 FAIL, 1091 leaf; 50 runtime độc lập PASS, 50 acceptance, 8 PG25 + 8 PGF, cleanup 48 cohort; cùng production candidate qua hai lượt; harness chỉ đổi sequence. Oracle 72600−10000=62600; voucher +1, điểm +6. Không dùng số PASS hai lượt cộng trùng.
- QA ghi duy nhất 127.0.0.1:55432 / nhom36_qa, PG15.20, OID16391, system identifier 7718766425688974576, `D:\Development\N36-QA-PG\data`, tester n36_qa_tester, observer n36_qa_observer. Digest 19 bảng `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a`, sequence 4,true. 5432 nhom36_test chỉ đọc digest `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`, seq381,true; không fallback hoặc chạy legacy SQL ghi 5432. Supabase/Render không test ghi tự ý.
- QA runtime guard trước socket/fixture, identity/HBA SCRAM loopback/role, admin NOLOGIN runtime, ledger PID+backend_start, không phiên lạ/prepared xact, fixture exact IDs, cleanup transaction cùng client kiểm snapshot 19 bảng trước COMMIT và observer sau; không setval/reset/reseed/TRUNCATE/kill phiên lạ. Sequence drift ghi riêng. Chỉ cấp quyền UPDATE tối thiểu cần thiết trên nhom_mon, nhom_tuy_chon, topping, ban theo prompt PM duyệt; không cấp ngoài scope. Dừng SQL ghi nếu guard/cleanup fail, tiếp tục phần độc lập. Dùng runbook, smart shutdown đúng cluster, verify cổng.
- Kiểm source thực tế và quyền tester trước test; không sửa expected cũ. Mọi opt-in mặc định 0. Regression một lượt đầy đủ cuối Round1, final verification Round2; targeted SQL affected, không bắt chạy lại toàn bộ 04 nếu không ảnh hưởng. Harness 04 ghim 2,true là mốc lịch sử, nếu tái dùng xác minh sequence thực và điều chỉnh có evidence, không nới guard.
- ZIP `Desktop thực tế/N36/W13-FINAL-05-ROUND1-full-text.zip` rồi ROUND2 riêng; full modified/new text paths, manifest candidate, per-file SHA256SUMS, TAP, oracle, lock/rollback/cleanup, debt, 8 ID, báo cáo. Archive D:\Development\N36-QA-Archive\W13-FINAL-05-ROUND1/2 riêng. Không secret/JWT/raw UUID/password verifier/dump; không ghi đè archive. Không stage/commit/push/merge/deploy nếu chưa duyệt.

## 5. QA debt và đích nghiệm thu — lịch sử Rev8 (trạng thái hiện hành ở §17)

| ID | Trạng thái đầu Rev2 | Đích | Điều kiện |
|---|---|---|---|
| R1-QA-01 | CLOSED | 04.05 | Mốc sequence 2,true→4,true, hai lần cấp mã, không reset |
| R1-QA-02 | TECHNICAL PASS → REVIEW | 07.03 | Newman local độc lập 18/18 request, 51/51 assertion trên 55432 với observer. Collection ghi riêng NOT RUN. |
| R1-QA-03 | PARTIAL · TRANSFER BLOCKED | 07.02 | Count/page và khóa actor đã xác minh. PM chuyển ca điều chuyển qua hai endpoint thật sang 07.02. 05.08 chưa nghiệm thu. |
| R1-QA-04 | OPEN · dữ liệu legacy chưa đủ bằng chứng | Đợt tổng QA Backend | P1 audit nguồn dữ liệu/nhật ký xóa, nhập, restore; P4 đối chiếu public UUID. Chặn release phần liên quan nếu xác nhận hoặc không loại trừ được đơn member mất liên kết trong dữ liệu phát hành. |
| QA-DEBT-03.06 | BLOCKED (Repair 2/2 đã dùng) | 07.02/04 | Không mở repair3; lưu archive và tái nghiệm thu isolated; không coi nguyên nhân H01 đã xác định. 03.07 pending. |
| R1-E2E-01 | DEFERRED/NOT RUN | 08.07 | Camera, UI, polling, âm báo, thiết bị thật; 04.06 chỉ Backend |

03.06 lịch sử: lượt V1 50 PASS, V2 17 PASS/1 FAIL/32 SKIP; Repair1 47 PASS/1 FAIL/2 SKIP; Repair2 41 PASS/1 FAIL/8 SKIP, chưa V2. Không cộng các lượt để kết luận 50/50 final. Archive `D:\Development\N36-QA-Archive\W13-FINAL-03-Repair2`. H01 PID19612 chưa chứng minh nguyên nhân. Khi 07, khôi phục gate theo hồ sơ cũ và môi trường an toàn; 625 default PASS + 50 order SQL + 75 SQL cũ = 750 distinct PASS ở baseline lịch sử dự kiến, 6 report riêng; không dùng số cố định thay cho identity/candidate mới. Nếu không đạt, báo PM và chặn phần liên quan, không sửa số liệu.

## 6. Bảng P4 theo phân công ban đầu — độc lập MASTER

| Nhóm | Đạt | Tổng | Đối chiếu module |
|---|---:|---:|---|
| Chuẩn bị/phân tích | 2 | 2 | 00, hồ sơ tuần9–12 |
| Backend báo cáo | 4 | 4 | §8, 07 regression, 08.04 UI |
| Backend khuyến mãi | 5 | 5 | §9, 03/04/07 giao thoa, 08.04 UI |
| Backend nhân viên | 4 | 4 | §10, PR11, 02 C16, 08.04 UI |
| Android P4 | 0 | 4 | 08.04 + 08.07; báo cáo, voucher, staff, tích hợp/QA (nhãn module, không phải ID gốc) |
| QA/Deploy tuần12 | 5 | 5 | mốc lịch sử, 07 mới là release cuối |
| **Tổng** | **20** | **24** | **83,33%** |

Tên/ID 24 hàng gốc và mapping 1:1 chưa khôi phục; không tự phát minh. P4 tiếp quản P1/P2 không cộng vào mẫu 24 gốc. 4 việc Android P4 chỉ cập nhật khi thực nghiệm thu. Tỷ lệ phân công dự kiến 24/26/24/26 giữ lịch sử, không suy ra tỷ lệ thực từ commit/test/checkpoint. P1 provisional 70/100 không phải điểm GV, không tự đổi. P2 đồng ý P4 sửa source; commit ghi đúng người thực hiện, giữ credit gốc theo CC–KT; P3 tiếp tục Flutter, P4 hỗ trợ contract và E2E. Không ghi sai tác giả để đạt 15 commit.

## 7. Yêu cầu giảng viên — checklist đối chiếu bắt buộc

Nguồn DOCX đề 01, phần A–E, F đề 1 (trang 8–10 của bản Word render), phụ lục 4. Chỉ dùng phần áp dụng chung/đề 01, không thêm đề 2–25. Hướng dẫn dịch vụ cloud trong đề là hướng dẫn của môn, trạng thái cloud thực tế kiểm riêng lúc release. Bảng E.1 có hàng lỗi `[object Object]`; các hàng điểm đọc được cộng 10, không tự suy diễn hàng lỗi.

| Nhóm | Yêu cầu | Đích |
|---|---|---|
| A/B | Android Java+XML minSdk24, Flutter3.35+/Dart3, Node20/Express4, pg SQL, Supabase PostgreSQL, Render, JWT+bcrypt, repo chung 3 thư mục. Mỗi app ≥6 màn hình; DB ≥8 bảng FK. Kiểm Node local 24.11.1 khác Node20 đề, xác minh runtime/khả năng tương thích và ghi rõ/ xin xác nhận nếu cần, không tự đổi toolchain. Phần B đề cập 3 nhánh chính, D.1 yêu cầu 3 thư mục; xác minh cách tổ chức branch với GV nếu cần, không tự phá lịch sử. | 07.01/05–08,08.07 |
| C.1.1–10 | Admin login/token/logout; ≥2 role; ≥2 RecyclerView+Adapter+ViewHolder; Fragment/Activity; form validation; confirm delete+Toast/Snackbar; chart MPAndroidChart hoặc tự vẽ; 3 trạng thái mạng; giữ form xoay; app name/TAG mã nhóm. E.4 thêm package name mã nhóm. | 08.02–04,08.07 |
| C.2.1–10 | Flutter đăng ký/login/shared_preferences; Navigator trả kết quả; ≥2 ListView.builder tải API; Form validator; Scaffold+Drawer/NavigationBar; confirm+SnackBar undo; 3 trạng thái; ảnh loading/error; mounted sau await; analyze 0 error (warning nhỏ chấp nhận). | 08.05–07 |
| C.3.1–10 | REST đúng method/status; JWT middleware; server RBAC; bcrypt không trả mật khẩu; SQL $n; FK/NOT NULL/UNIQUE ≥8 bảng; transaction; schema/seed chạy DB trống; api.md hoặc Postman đủ route; kiểm trực tiếp sai role. | 05–07 |
| Đề 1 Admin | 2 role và phạm vi CN; nhóm/món/size/topping/giá/hết hàng; queue realtime và âm báo; bàn/QR export; mở/chốt cash/bank/diff; doanh thu ngày/tuần/CN, top10, giờ cao điểm; voucher %/số tiền/thời hạn/lượt; nhân viên thêm/khóa/role/số ca. | 01–05,07,08.02–04 |
| Đề 1 Client | Camera QR không cần đăng nhập để xem đúng bàn/CN; nhóm/search/ảnh/mô tả; size/đường/đá/topping giá cập nhật; cart/voucher/cash-bank; tracking đơn mình realtime; đăng ký/login/điểm/history; review 1–5 sao+nhận xét sau hoàn tất. | 03–06,08.05–07 |
| Điểm nhấn | Hai app dùng cùng DB, realtime luồng đơn; server tính giá/phụ thu/giảm; demo sửa giá client không ảnh hưởng tiền thật. | 07.03,08.07,09.03–04 |
| Dữ liệu mẫu | ≥3 CN, ≥30 món, ≥10 bàn mỗi CN, ≥60 đơn rải trong 14 ngày; xác minh SQL thực tại release, không chỉ tổng số. | 07.02/05 |
| Gợi ý không bắt buộc | VietQR, WebSocket/poll5s, dự báo 4 tuần là mở rộng; realtime/âm báo vẫn bắt buộc, dùng polling hiện hành. Không thêm gateway, inventory, delivery, web admin. | future work |
| D.1/D.2 | 8 sản phẩm: repo có quyền GV/README, API+health, APK Admin release, APK Client release, PDF 20–35 trang, video 5–8 phút, demo account mỗi role, bảng phân công % có chữ ký; báo cáo 9 mục, 5–7 UC, ≥25 test thực, Git contribution. | 09.01–07 |
| D.3 | Tuần8 đăng ký trước 23:59 CN, tuần9 phân tích, tuần11 mốc 1 điểm không bù, tuần13 demo API thật luồng chính, tuần15 bảo vệ 10+10 phút. Không suy ra giờ/ngày nộp LMS chưa xác minh. | 09.06–07 |
| E.1 | Backend/DB 2.5; Admin2; Client2; nghiệp vụ1; security0.5; tuần11 1; báo cáo/video1. | release checklist |
| E.2–4 | Điểm cá nhân = nhóm × hệ số GV (1/0.8/0.5/0); commit thật tài khoản riêng ≥15 meaningful rải 8 tuần, hiểu code khi hỏi, bảng tự đánh giá chéo; AI được phép nếu hiểu code, nguồn ngoài ghi rõ. Không giả lịch sử/tác giả. | 09.05 |

### Phụ lục 4 của đề — 18 kiểm tra trước nộp

| # | Hạng mục diễn đạt theo đề | Đích |
|---:|---|---|
| 1 | Health HTTPS 200 từ máy khác | 07.08 |
| 2 | Postman thiếu token 401 | 07.03 |
| 3 | Token khách gọi API admin 403 | 07.03 |
| 4 | Supabase active | 07.07/09.06 |
| 5 | schema+seed chạy DB trống an toàn | 07.02 |
| 6 | Dữ liệu mẫu đúng số tối thiểu | 07.05 |
| 7 | APK Admin cài máy Android thật và login | 09.01 |
| 8 | APK Client cài máy thật và login | 09.01 |
| 9 | Hai app thấy cùng dữ liệu: Admin thêm → Client thấy | 08.07 |
| 10 | Mất Wi-Fi có thông báo, không crash | 08.07 |
| 11 | Xoay màn hình không mất form | 08.07 |
| 12 | flutter analyze 0 error | 08.06–07 |
| 13 | .env không nằm repo/lịch sử; nếu lộ rotate | 07.05 |
| 14 | README đủ API, demo account từng role, hướng dẫn chạy | 07.05/09.06 |
| 15 | ≥15 commit thật mỗi thành viên riêng account | 09.05 |
| 16 | PDF 9 mục, ERD, ≥25 test thực | 09.02 |
| 17 | Video 5–8 phút thật có thuyết minh | 09.03 |
| 18 | Warmup API khoảng 3 phút trước demo | 09.06–07 |

## 8. CC–KT bất biến

| CC | Căn cứ | Áp dụng ở Rev2 |
|---|---|---|
| CC-01 | Tính đúng đắn của hệ thống | lập acceptance luồng chính, sửa lỗi có bằng chứng |
| CC-02 | Tính toàn vẹn dữ liệu | transaction, FK, guard, cleanup, snapshot |
| CC-03 | Tính bảo mật | không secret, ownership, JWT/capability |
| CC-04 | Tính đúng đắn về phân quyền | C14 và C19–25, role/CN DB, direct API |
| CC-05 | Tính đóng gói dữ liệu | DTO, không hash/UUID dư, snapshot |
| CC-06 | Tính phù hợp với nghiệp vụ | phạm vi đề 01, không tự mở rộng |
| CC-07 | Tính nhất quán của hệ thống | revision, giá/điểm, ledger, progress |
| CC-08 | Tính tương thích giữa các thành phần | contract P2/P3, hồi quy, E2E |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | checklist A–E/đề1/phụ lục4 |
| CC-10 | Tính cần thiết của việc can thiệp | sửa tối thiểu, không review ngoài scope, không giả khôi phục |

| KT | Định nghĩa lịch sử | Áp dụng tại lúc lập kế hoạch |
|---|---|---|
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | dự kiến khi giữ nguyên source, chưa nghiệm thu 05 |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | dự kiến QA source kế thừa |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | dự kiến lỗi 05/06 có chứng cứ trước/sau |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | chỉ nếu chứng minh đặc tả có trước và source thiếu |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | chỉ nếu PM duyệt và có căn cứ |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | chưa áp dụng cho code ở lượt lập kế hoạch |

Áp dụng tương ứng source P1–P4, giữ đúng nghĩa. Bắt buộc ghi trong mọi contract/evidence/tài liệu chỉnh sửa: revision/file/hàm/dòng → yêu cầu → bằng chứng trước → ảnh hưởng → quyết định PM → sửa tối thiểu → bằng chứng sau → CC và KT + áp dụng/không áp dụng. KT dự kiến không là attribution thực tế; schema/seed/auth có đóng góp nền P4 PR4/5 và P1 PR7, không gán toàn bộ cho một người. Không tự chốt tỷ lệ đóng góp. Rev2 lập kế hoạch. Áp dụng CC–KT cho thay đổi thực thi theo §11.

## 9. Footer lịch sử sau Round 1 giai đoạn 07

**Đang làm:** W13-FINAL-07 Round 1/2 đã bàn giao để review, 50 acceptance, 75 SQL lịch sử và các dependency vẫn cần xử lý trước Final Verification.

**Tổng chính thức:** 00 8/8 · 01 6/6 · 02 8/8 · 03 5/7 · 04 6/6 · 05 7/8 · 06 3/6 · 07 0/8 · 08 0/7 · 09 0/7. Tổng 43/71 (60,56%). P4 gốc 20/24 (83,33%).

**Debt:** 03.06 BLOCKED và 03.07 PENDING. 05.08 PARTIAL tại 07.02. 06.04–06.06 PARTIAL trước tích hợp. R1-QA-02 chạy Newman độc lập, chờ review. R1-QA-04 OPEN. R1-E2E-01→08.07.

## 10. Change log

- Rev1 lịch sử: bảng 71 gốc thất lạc, không có full transcript.
- RECOVERY: bảo tồn vị trí, nguồn, phạm vi lịch sử, MISSING; không phải kế hoạch mới.
- Rev2 (13/12/2026): tái lập 36 nhiệm vụ 05–09, giữ 35 vị trí 00–04 và tiến độ. Chốt mapping A–H cho 05; bổ sung checklist giảng viên và Phụ lục 4, debt, release gates, P4 tracker. Tại thời điểm soạn, bản Rev2 chờ PM xác nhận. Quyết định duyệt ghi tại §11.
- Danh sách lớp: xem file riêng `N36_GROUP_REFERENCE.md`; URL đã lưu nhưng chưa đọc được Sheet. Không chép MSSV vào MASTER dùng chung nếu không cần; chỉ hồ sơ nội bộ.

## 11. Changelog · quyết định PM và trạng thái Round 1

- PM duyệt MASTER Rev2 và chốt 04.05, 04.06 ngày 14/12/2026. Giai đoạn 4 đóng 6/6, Final Sprint 33/71, giai đoạn 3 giữ 5/7 và P4 gốc 20/24.
- PM mở giai đoạn 5 Round 1/2 theo tám ID hiện hành. Rev3 chỉ ghi nhận kết quả kỹ thuật và QA debt. Giai đoạn 5 còn 0/8 chính thức.
- MASTER Rev2 gốc có SHA-256 9d45c12af11392ab72e118a32502a9f1a8ff696333c7316c8204b8623aea48c1. Phạm vi, acceptance và dependency của 71 ID giữ nguyên.
- 05.08 giữ OPEN/PARTIAL cho count/page và BLOCKED cho ca phối hợp hai endpoint nhân viên–đơn hàng. Quyền actor khi ghi đã được kiểm lại trong transaction. Round 2 cần PM cho phép.

[Evidence Round 1](evidence/W13-FINAL-05-menu-boards-qr.md) · [PLAN](../../PLAN.md)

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

## 12. Changelog · Final Verification giai đoạn 5

- PM mở Round 2/2 trên MASTER Rev3, HEAD 2139195d94b5e717a9cc55c1bf10f81d29ed3ae3. Giữ nguyên 71 ID, tiêu chí, dependency và 24 mục P4.
- Kết quả Round 2 ghi nhận 05.01–05.07 PASS kỹ thuật kế thừa và 05.08 PARTIAL. Hồi quy 913 PASS / 0 FAIL / 195 SKIP. PostgreSQL R2 4/4 PASS trong phạm vi thực thi.
- Baseline QA ở §4 ghi mốc vào Round 1. Round 2 dùng 55432 với sequence 5,true trước và sau, digest 19 bảng khớp. Guard và ACL giữ từ Round 1.
- R1-QA-03 phần count/page và khóa actor đã xác minh. Ca điều chuyển hai endpoint thật BLOCKED. PM quyết định quyền tối thiểu và đích kiểm lại. R1-QA-04, QA-DEBT-03.06/03.07, Postman độc lập và E2E giữ đích đã duyệt.
- Checkpoint 33/71 (46,48%), giai đoạn 05 0/8 chính thức, P4 20/24. Chờ PM/BA-PO nghiệm thu trước khi cập nhật checkpoint.

[Evidence Round 2](evidence/W13-FINAL-05-final-verification.md) · [MASTER Rev3](N36_MASTER_FINAL_SPRINT_71_REV3.md) · [Sổ QA debt](../../PLAN.md#qa-debt-sau-final-verification)

### CC–KT Round 2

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

## 13. Changelog · Quyết định PM và 06 Round 1/2

- PM nghiệm thu 05.01–05.07 và kết thúc giai đoạn 05 với 7/8. 05.08 giữ PARTIAL, phần điều chuyển còn BLOCKED chuyển 07.02. MASTER chính thức 40/71 (56,34%), P4 gốc 20/24.
- PM mở 06 Round 1/2 trên HEAD 2139195d94b5e717a9cc55c1bf10f81d29ed3ae3 cùng ứng viên Round 2 chưa commit đã đối chiếu manifest 106 file.
- 06.01–06.03 đạt kỹ thuật. 06.04–06.06 PARTIAL vì PostgreSQL ghi đánh giá cần môi trường được PM duyệt. 06 vẫn 0/6 chính thức.
- PM yêu cầu một đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend sau khi hoàn thiện Backend và trước tích hợp main. Ghi trong kế hoạch hiện hành, giữ nguyên 71 ID.

[Evidence 06 Round 1](evidence/W13-FINAL-06-customer-points-reviews.md) · [Rev4](N36_MASTER_FINAL_SPRINT_71_REV4.md) · [PLAN](../../PLAN.md#16-giai-đoạn-6--round-12)

### CC–KT Round 1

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

## 14. Changelog · 06 Final Verification

- PM mở Round 2/2 trên Rev5, HEAD 2139195d94b5e717a9cc55c1bf10f81d29ed3ae3 cùng baseline 110 đường dẫn.
- 06.03 sửa snapshot đọc điểm. 06.01–06.03 PASS kỹ thuật, 06.04–06.06 PARTIAL. Regression 920 PASS / 0 FAIL / 200 SKIP giữ 1.118 leaf. PostgreSQL kiểm điểm trước/sau và cleanup đã xác minh.
- Quyền reviewer vẫn BLOCKED do ACL và duyệt guard riêng. R1-QA-04 còn OPEN, chuyển audit provenance sang đợt tổng QA Backend.
- Không đổi trạng thái chính thức, 40/71, giai đoạn 05 7/8, giai đoạn 06 0/6, P4 20/24.
- Giữ yêu cầu PM về đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend trước khi tích hợp main, giữ nguyên 71 ID. Round 2 là vòng cuối. Quyền và phạm vi QA còn lại chờ PM quyết định.

[Evidence 06 Final Verification](evidence/W13-FINAL-06-final-verification.md) · [MASTER Rev5](N36_MASTER_FINAL_SPRINT_71_REV5.md) · [PLAN](../../PLAN.md#17-giai-đoạn-6--final-verification)

### CC–KT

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

## 15. Changelog · Tổng nghiệm thu Backend Round 1

- PM nghiệm thu 06.01–06.03, giai đoạn 06 kết thúc 3/6. Ba debt 06.04–06.06 giữ đích tổng QA Backend trước merge main. Chính thức 43/71 (60,56%), P4 gốc 20/24.
- 07.01–07.05 trong phạm vi Round 1. 07.06–07.08 chưa được phép thực hiện. Giữ 71 ID, nội dung, acceptance và dependency.
- Inventory 59 API. Regression 920 PASS / 0 FAIL / 200 SKIP trên Node 20 và 24. Newman 18 request, 51 assertion. Sáu SQL report và bốn ca chọn lọc trên 55432 đạt. Bộ 50 acceptance/75 SQL lịch sử và DB trống chưa có kết quả mới.
- Cổng tổng kiểm thử và nghiệm thu độc lập toàn bộ Backend đặt ngoài 71 ID và bắt buộc trước 07.06, theo quyết định PM. Round 2 và thay đổi trạng thái chính thức chờ phê duyệt.

[Evidence](evidence/W13-FINAL-07-backend-qa.md) · [Inventory](BACKEND-API-INVENTORY.md) · [Rev6](N36_MASTER_FINAL_SPRINT_71_REV6.md) · [PLAN](../../PLAN.md#18-giai-đoạn-7--tổng-nghiệm-thu-backend-round-1)

### CC–KT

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

## 16. Changelog · 07 Round 2/2 Final Verification

- PM phê duyệt Round 2 trên `feat/p4-final-backend`, HEAD `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`. Rev7 và baseline 119 đường dẫn đã được xác minh.
- Hai manifest Repair2 khớp 81/81 và 83/83. PostgreSQL QA 55432 đạt 29/75 SQL lịch sử. 46 ca lịch sử và 50 ca tạo đơn dừng preflight do ACL. Giữ hai lượt 50/50 liên tiếp làm tiêu chí của 03.06. DB trống chờ duyệt môi trường riêng.
- Regression Node 20/24 giữ 920 PASS, 0 FAIL, 200 SKIP và 1.120 định danh. BA/PO chấp nhận R1-QA-02 cho Newman đọc 18 request, 51 assertion. Collection ghi NOT RUN.
- Không ghi nhận sửa nghiệp vụ. 07.04 PARTIAL/BLOCKED. Giữ các debt 03.06, 03.07, 05.08, 06.04, 06.05 và 06.06 trong cổng tổng QA độc lập. 07.06–07.08 chờ cổng và quyết định PM. Round 2 là lượt cuối.
- **Tiến độ chính thức** 00 8/8 · 01 6/6 · 02 8/8 · 03 5/7 · 04 6/6 · 05 7/8 · 06 3/6 · 07 0/8 · 08 0/7 · 09 0/7. Tổng **43/71 (60,56%)**, P4 gốc **20/24 (83,33%)**.

[MASTER Rev7](N36_MASTER_FINAL_SPRINT_71_REV7.md) · [Final Verification và ma trận CC–KT](evidence/W13-FINAL-07-final-verification.md) · [Checklist và các quyền cần duyệt](QA-BACKEND-RELEASE-GATE.md)

## 17. Changelog · Rev9 — nghiệm thu từng phần sau B09.7

- PM yêu cầu chốt các ID đủ điều kiện, đưa phần còn lại vào bảng xem xét và commit local. BA/PO duyệt đúng sáu ID: 03.06, 05.08, 06.04, 06.05, 06.06, 07.01. Không cộng lại nhiệm vụ lịch sử.
- Checkpoint 43/71 → 49/71 (69,01%); P4 gốc giữ 20/24. 05 và 06 CLOSED; 03 còn 03.07. B01–B08 CLOSED trong phạm vi đã duyệt; B09.1–7 đạt, B09.8 OPEN. Không phê duyệt phát hành.
- 03.06: B04 hai lượt 50/50 liên tiếp trên cùng ứng viên; I01 là minh chứng giới hạn LPAD, không phải minh chứng đã sửa. 05.08: B05; 06.04–05: B06; 06.06: B07 với bảo lưu provenance; 07.01: manifest 123 và inventory 59.
- 03.07, 07.02–05 chưa DONE. LPAD là blocker phát hành; còn xác minh metadata constraint/FK DB sạch, quyết định admission và Newman write, hoàn thiện hồ sơ QA/hash. 07.06–08 và 08.07 chưa chạy. Không mở Round 3. Không coi commit local là release.
- Giữ Rev8, evidence lịch sử và manifest trước cập nhật tài liệu. Commit gồm ứng viên Backend đã kiểm và hồ sơ Rev9; không thay đổi source nghiệp vụ sau manifest. Raw evidence ở thư mục audit local, không commit credentials/log nhạy cảm. [Biên bản](evidence/W13-FINAL-07-partial-acceptance.md) · [Manifest ứng viên đã kiểm](evidence/W13-FINAL-07-release-gate-candidate.sha256).

**Tổng hiện hành:** 00 8/8 · 01 6/6 · 02 8/8 · 03 6/7 · 04 6/6 · 05 8/8 · 06 6/6 · 07 1/8 · 08 0/7 · 09 0/7. **49/71 (69,01%)**, P4 **20/24 (83,33%)**.


## 18. Changelog · Rev10 — nghiệm thu Backend local sau T07

- 03.07, 07.02–07.05 DONE theo quyết định PM/BA-PO khi thực thi script nghiệm thu. 49/71 → 54/71 (76,06%); P4 gốc 20/24; Release Gate 9/9 trong phạm vi local.
- T01 KT-03: sửa hai schema và migration, QA PostgreSQL 55433 mốc 9999/10000/10001 PASS, 417/417 regression liên quan. Migration Supabase còn PENDING tại 07.07. T02 KT-02: 99 constraint validated (30 FK). T03–T06 bảo lưu đã commit.
- T07: Node 20, 34/34 parity, 1120 tests, 920 PASS, 0 FAIL, 200 SKIP. Manifest 134 file tại HEAD 9ea87e0 trước cập nhật docs. Node 24 và SQL integration trước T01 là evidence lịch sử, không giả là đã chạy trên ứng viên mới.
- 07.06 PR/review, 07.07 migration/deploy và 07.08 cloud smoke (401/403, nghiệp vụ), 08.07 E2E chưa chạy. Không tự push/merge/deploy. Giữ các revision cũ và giới hạn bằng chứng. [Biên bản Rev10](evidence/W13-FINAL-07-release-acceptance.md).

**Tổng hiện hành:** 00 8/8 · 01 6/6 · 02 8/8 · 03 7/7 · 04 6/6 · 05 8/8 · 06 6/6 · 07 5/8 · 08 0/7 · 09 0/7. **54/71 (76,06%)**, P4 **20/24 (83,33%)**.
