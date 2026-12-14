# W13-FINAL-07 — Biên bản nghiệm thu từng phần · MASTER Rev9

Ngày 14/12/2026 ICT. Nhóm 36, INT4211. PM yêu cầu nghiệm thu các mục đủ điều kiện và commit local; BA/PO đối chiếu MASTER Rev8, checklist Release Gate và output terminal PM cung cấp. Đây là checkpoint nội bộ, không phải phê duyệt release/merge/deploy.

## Quyết định

| ID | Trạng thái | Evidence / giới hạn |
|---|---|---|
| 03.06 | DONE | B04: 2 lượt 50/50, cùng ứng viên, oracle và cleanup 19 bảng; seq 12→132. 75 SQL lịch sử: 29 Round2 + 46 B03, không gộp các lượt khác để đạt 50. I01 chứng minh LPAD collision, không chứng minh sửa lỗi. |
| 05.08 | DONE | B05: điều chuyển 200, ba thao tác scope cũ 403; transactionid lock proof, cleanup, seq132. |
| 06.04 | DONE | B06: 12 ca invalid, 2 duplicate, race 201/409 SQLSTATE23505, đúng một hàng. |
| 06.05 | DONE | B06: 0 review và nhiều review, 3 hàng hợp lệ, GET/menu khớp oracle SQL; cleanup, review seq drift được ghi nhận. |
| 06.06 | DONE | B07: 66 đơn khớp UUID seed, 38 guest/28 member; P4 xác nhận provenance và PM duyệt closure. Không có audit cloud độc lập; ON DELETE SET NULL còn rủi ro nếu xóa vật lý sau này. |
| 07.01 | DONE | Inventory 59 unique routes, contract/coverage 59, manifest 123/123; ứng viên chốt. |

**Checkpoint:** 43/71 → 49/71 (69,01%). P4 gốc 20/24. 05 8/8; 06 6/6; 03 6/7; 07 1/8. Release Gate 8/9; B09.8 OPEN.

## Tổng QA đã quan sát

- B01: sửa runner audit ngoài repo, cleanup 12 hàng, 4/4 ca chọn lọc sau sửa oracle scope manager; snapshot baseline.
- B02: 69/69 native SQL (10 catalog, 4 list, 4 customer, 1 points, 50 order status); profile release không chạy admission probe lịch sử.
- B03: employee 15/15, shift 31/31. ACL cấp cột tạm đã thu hồi. Evidence ACL bổ sung không phải bằng chứng hồi tố.
- B04: hai lượt order-create 50/50, riêng biệt, cùng ứng viên. B05/B06/B07 như bảng trên.
- B08: cluster sạch 55433 import schema/seed, 19 bảng, 3 chi nhánh, 32 món, 30 bàn, 66 đơn trong 14 ngày; metadata constraint/FK còn thiếu đối chiếu riêng.
- B09.4: Node20.20.2 / Node24.11.1, mỗi runtime 34 suite, 1120 leaf, 920 PASS / 0 FAIL / 200 SKIP. Hai runtime khớp 34/34; baseline khớp 34/34 sau giải mã CP850→UTF8 nghiêm ngặt, không bỏ tên hoặc lý do SKIP. Affected 2 PASS/69 SKIP (69 SQL đã chạy B02). Không coi SKIP là PASS.
- B09.5: inventory 59/59, 59 unique, matrix 59, coverage/contract references 59; Newman đọc 9 route, 18 request/51 assertion từ Round1; không phải 100% code coverage.
- B09.6: 53 Git revision reachable; regex không phát hiện secret thật trong phạm vi đã phân loại. dotenv README marker 7; PostgreSQL URL 41 (template 23 cùng blob, docs/DEPLOY 4, README thư viện 14). Các phân loại cũ theo secret-resolution-round1.txt; giới hạn regex. .env ignored.
- B09.7: observer xác minh digest f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a; 19 bảng, seq132,true trước/sau, 0 fixture order/session lạ/prepared, 7 quyền kiểm tra false. Cả hai cluster 55432/55433 dừng; 55432 QA_STOP_PASS, cả hai không PID/listener. Không dùng production.

## Sổ vấn đề còn lại (không tính DONE)

| ID | Mức / trạng thái | Chủ trì / đích | Điều kiện |
|---|---|---|---|
| 03.07 | PENDING | PM/BA-PO · 07.04 | 07.04 đạt và quyết định closure riêng. |
| 07.02 | PARTIAL | P4 · B08 | Đối chiếu constraint/FK trên cluster sạch, không import lại; lưu metadata và shutdown. |
| 07.02 | NOT RUN · admission | PM/P4 | Quyết định phạm vi bảo lưu hoặc kiểm trên đích riêng; không giả PASS. |
| 07.03 | PARTIAL · collection ghi NOT RUN | PM/BA-PO · 07.03 | Quyết định phạm vi Newman ghi; không ghi production; giữ evidence đọc. |
| 07.04 | RELEASE BLOCKER · LPAD | P4/P1, PM/BA-PO | schema.sql mặc định mã đơn chứa lpad(nextval(seq_ma_don)::text,4,'0'), I01 xác nhận 10000 và 10001 cùng suffix 1000; UNIQUE ma_don. Cần xử lý hoặc phương án giới hạn vận hành được chứng minh an toàn trước release; không reset seq. |
| 07.04–05 | OPEN | P4/PM · B09.8 | Chốt hồ sơ QA, tài liệu/hash bàn giao, cập nhật coverage evidence B05–B07, quyết định phát hành riêng. |
| 06.06 | Bảo lưu đã chấp nhận | P4/P1 | Không có cloud audit độc lập; không xóa vật lý khách; đánh giá lại nếu provenance thay đổi. |
| 07.02 | Bảo lưu B03 | P4 | Giữ evidence ACL bổ sung, không gọi là chứng cứ lịch sử. |
| 08.07 | DEFERRED | P4/P3 | E2E thiết bị thật theo MASTER. |

07.06–08 chưa chạy và chưa được cấp phép. Không mở Round 3.

## Định danh evidence và commit

- Branch `feat/p4-final-backend`; HEAD trước commit `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`.
- Manifest 123 đường dẫn trước cập nhật hồ sơ: SHA256 `1E65459BC11F049E2447E4470225E06E2819CEEF4396F03A9DD2A8639D0B1E16`; tất cả 123 hash khớp. [Bản lưu manifest](W13-FINAL-07-release-gate-candidate.sha256). Helper B02 duy nhất thay đổi so baseline candidate (`backend/test/support/orderStatusIntegration.js` SHA256 73727813E9B394D26497DE407AB8A10381FC0E436379CFE4E1E7900CEE2C74AA).
- Baseline ZIP SHA256 `e09c213a7ba94a83ac0cd0360a868d5dd3a2f80cfe5a15157355b8f0e3d9e7b8`; Round2 ZIP SHA256 `b5b5a0a40a80be793823ddafb4db9f0cc18da34fd3314a0e0d015e8cfb925a11`.
- Evidence thô giữ local trong audit: pm-b03-acl-recheck.txt, pm-b04-order-run1.tap, pm-b04-order-run2.tap, pm-b05-transfer.ndjson, pm-b06-review.ndjson, pm-b08-final-evidence.txt, pm-b09-regression-parity-normalized.csv, pm-b09-inventory/, pm-b09-before.json, pm-b09-after.json. Biên bản này tổng hợp output đã cung cấp, không thay raw logs hoặc ký xác nhận hash gói cuối chưa có.
- Commit local bao gồm 41 đường dẫn ứng viên đã kiểm và 3 tài liệu mới; cập nhật PLAN, AGENTS, gate (docs only). Manifest lưu là snapshot trước cập nhật các tài liệu này, không giả là manifest byte của commit mới. Không sửa source nghiệp vụ; không push, merge hoặc deploy. Git HEAD sau commit do PM xác minh bằng terminal.
