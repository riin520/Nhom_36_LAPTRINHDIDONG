# Cổng tổng QA Backend trước 07.06

## Cập nhật hiện hành — Rev10 (14/12/2026)

**CLOSED 9/9 · phạm vi QA local có bảo lưu.** B09.8 hoàn tất theo quyết định PM/BA-PO tại commit nghiệm thu. MASTER 54/71; P4 20/24. [MASTER Rev10](N36_MASTER_FINAL_SPRINT_71_REV10.md) · [Biên bản và giới hạn](evidence/W13-FINAL-07-release-acceptance.md). Phần Rev9 và checklist gốc bên dưới là lịch sử, không phải trạng thái hiện hành. T01 đã sửa LPAD tại schema/migration, QA biên và regression PASS; migration Supabase còn PENDING. 07.06, 07.07, 07.08 cần PM duyệt riêng. Không coi local QA là production release.


## Cập nhật hiện hành — Rev9 (14/12/2026)

**PARTIAL · 8/9 · B09.8 OPEN · BLOCKED release.** MASTER 49/71 (69,01%), P4 20/24. Quyết định PM/BA-PO và evidence tại [biên bản Rev9](evidence/W13-FINAL-07-partial-acceptance.md), [MASTER Rev9](N36_MASTER_FINAL_SPRINT_71_REV9.md). Sáu ID mới DONE: 03.06, 05.08, 06.04–06.06, 07.01. Giữ 03.07, 07.02–05 chưa DONE. LPAD I01 là release blocker. Các checklist và bảng dưới là baseline lịch sử Rev8; không suy ra mọi mục đã đóng. Commit local không phải phép 07.06, merge/deploy/smoke.


**PENDING · Chờ PM và BA/PO.** Đây là cổng độc lập ngoài 71 ID. Giai đoạn 07 đã dùng hai vòng. Kết quả cổng được nghiệm thu theo ứng viên có manifest riêng. Tiến độ chính thức vẫn **43/71 (60,56%)** và P4 gốc **20/24**. [MASTER Rev8](N36_MASTER_FINAL_SPRINT_71_REV8.md) · [Final Verification](evidence/W13-FINAL-07-final-verification.md)

## Quyền và môi trường cần PM quyết định

| Quyền tối thiểu / quyết định | Role và đích | Guard cần review | Test phụ thuộc | Xác minh, cleanup và thu hồi |
| --- | --- | --- | --- | --- |
| `UPDATE (dang_hoat_dong)` trên `public.chi_nhanh` | `n36_qa_tester`, `nhom36_qa:55432` | Thêm kỳ vọng ACL **cấp cột** chính xác trong bản guard được PM duyệt. Giữ `UPDATE` cấp bảng và quyền trên mọi cột khác ở `false`. Khóa hàng `FOR SHARE` cần `UPDATE` trên ít nhất một cột. Các fixture đổi trạng thái dùng chính cột này. | 05.08 điều chuyển và thao tác đơn/bàn/hết hàng qua hai endpoint thật. Suite order 50, employee 15, shift 31. Các suite chưa chạy fixture sau preflight Round 2. | PM mở cửa sổ bảo trì theo runbook. Tester và observer cùng xác minh cột được cấp và từ chối các cột khác, DDL và quyền cấp tiếp. Dùng chi nhánh fixture đã ghi ledger. Kiểm snapshot 19 bảng trước COMMIT và lại bằng observer. PM thu hồi đúng quyền cấp cột, rồi xác minh lại ACL nguyên gốc. |
| `INSERT`, `DELETE` trên `public.danh_gia`, `USAGE` trên `public.danh_gia_id_seq` | `n36_qa_tester`, `nhom36_qa:55432` | Review ba quyền và cập nhật phạm vi cleanup review có kiểm FK/ownership. Giữ `UPDATE`, `TRUNCATE`, grant option và quyền ghi observer ở `false`. | 06.04–06.05. POST hợp lệ, hai POST đồng thời 201/409, oracle đúng một hàng, validation không ghi, GET và menu khớp trước/sau. | Đọc ACL hiệu lực bằng guard trước ghi. Dọn đúng hàng đánh giá fixture bằng khóa đơn/món/khách từ ledger trước khi dọn đơn. Kiểm 19 bảng và báo riêng drift sequence. PM thu hồi hai quyền bảng và `USAGE`, trả guard về profile mặc định và kiểm lại bằng observer. |
| Quyền đang có cho metadata và `SELECT public.seq_ma_don` | `n36_qa_observer`, `nhom36_qa:55432` | Giữ nguyên profile đọc và `pg_read_all_stats`. | Hai lượt Gate 03.06, kiểm mã đơn kế tiếp của DQ-07, lock và session cho các suite lịch sử. | Kiểm ACL đầu/cuối, dùng metadata để ghép PID với `backend_start`. Đóng phiên observer và xác minh shutdown. Không phát sinh quyền để thu hồi ở mục này. |
| Quyền đang có cho branch 6, product 12, voucher 11 | `n36_qa_tester`, `nhom36_qa:55432` | Giữ allowlist hiện tại và SHA-256 guard. | Đã chạy 29/29 Round 2. Chạy lại trên manifest tổng QA nếu ứng viên hoặc môi trường kiểm thay đổi. | Kiểm ACL, fixture ownership, snapshot và sequence theo cùng quy trình. Không phát sinh quyền để thu hồi ở mục này. |
| Phê duyệt riêng DB trống và role bootstrap giới hạn đích | Môi trường khác do PM chỉ định, tách 55432 hiện hành, 5432 và cloud | Cần profile khóa rõ host/cổng, database, OID và cluster cho đích mới. Giữ nguyên guard hiện tại. | Kiểm `schema.sql` và `seed.sql` trên DB trống theo C.3. | Xác minh instance mới và database rỗng trước DDL. Chạy schema/seed, đối chiếu constraint, FK, 19 bảng và dữ liệu mẫu. Đóng quyền bootstrap theo runbook riêng và lưu evidence. |

Round 2 xác nhận cả quyền `UPDATE` trên bất kỳ cột `chi_nhanh` và ba quyền ghi đánh giá đều thiếu. Các quyền trong bảng là đề xuất cho PM. Chỉ chạy suite bị chặn sau khi PM duyệt cửa sổ, ACL và guard, đồng thời xác minh trạng thái thực tế. [Nghiệp vụ điều chuyển](../../backend/src/controllers/employeeController.js#L83) · [Adapter](../../backend/scripts/legacy-qa-55432.cjs)

## Checklist bắt buộc trước khi bàn giao 07.06

- [ ] PM chỉ định ứng viên và lịch QA, chốt HEAD, hash toàn văn và manifest. Gắn phiên bản Node, dependency, schema, seed, guard và môi trường với từng kết quả.
- [ ] PM phê duyệt ACL cần thiết và môi trường DB trống. Xác minh admission, tester/observer, HBA runtime, cluster identity, không phiên lạ hoặc prepared transaction, snapshot 19 bảng và sequence đầu lượt.
- [ ] QA-DEBT-03.06 đạt **hai lượt liên tiếp, mỗi lượt 50/50**, trên cùng ứng viên. Giữ identity, oracle, money, lock, rollback, idempotency và UUID. Lưu TAP, session ledger, snapshot trước COMMIT, observer sau COMMIT và sequence riêng cho cả hai lượt. 03.07 chờ review 03.06, regression và evidence theo manifest.
- [ ] Tái chạy employee 15 và shift 31 sau khi guard xác nhận ACL. Hoàn tất ca hai endpoint thật của 05.08, kiểm actor đổi scope/khóa giữa auth và ghi. Trace SQL fixture chỉ là minh chứng bổ trợ.
- [ ] Hoàn tất review SQL thật 06.04–06.05, gồm duplicate đồng thời, không có đánh giá, nhiều đánh giá, GET và menu khớp oracle. Kết thúc cleanup theo FK và xác minh thu hồi quyền.
- [ ] P1/P4 và BA/PO xử lý 06.06 / R1-QA-04. Đối chiếu nguồn import/vận hành và thành phần có quyền xóa tài khoản. Ghi bằng chứng đủ để phân loại guest legacy và chốt tác động ownership. Chặn phát hành nếu xác nhận có mất quan hệ sở hữu trong luồng đang dùng hoặc chưa xác minh được rủi ro nghiêm trọng đó. [Evidence khách hàng](evidence/W13-FINAL-06-final-verification.md)
- [ ] Xác minh schema/seed trên môi trường trống riêng, hợp đồng và 59 API. Giữ R1-QA-02 đã được chấp nhận trong phạm vi Newman đọc. Collection ghi **NOT RUN**. Nếu cần chạy collection ghi, PM phê duyệt môi trường, fixture và phép chạy riêng.
- [ ] Chạy affected và final regression trên ứng viên chốt. So toàn bộ identity, trạng thái, skip reason với baseline. Giữ TAP theo từng runtime. Kiểm ứng viên, manifest, dấu hiệu secret, schema/seed, toàn bộ tài liệu và SHA-256 gói bàn giao.
- [ ] Đối chiếu 19/19 bảng, 0 fixture, 0 phiên lạ/prepared transaction, ACL trước/sau và drift sequence. PM thu hồi quyền tạm, xác minh lại guard và HBA runtime, đóng QA bằng smart shutdown.
- [ ] PM và BA/PO nghiệm thu bằng văn bản, xác định blocker/debt, rồi quyết định riêng cho 07.06. 07.07 và 07.08 cần quyền riêng theo MASTER. E2E thiết bị giữ 08.07.

## Sổ QA debt chuyển giao

| ID | Trạng thái và ảnh hưởng | Chủ trì và đích | Điều kiện đóng |
| --- | --- | --- | --- |
| 03.06 | BLOCKED · chặn phát hành tạo đơn | P4/P1, PM cấp cửa sổ · cổng tổng QA | Hai lượt 50/50 liên tiếp trên một manifest, đủ oracle và cleanup. |
| 03.07 | PENDING · chặn nghiệm thu giai đoạn 03 | BA/PO và PM, P4 chuẩn bị evidence · cổng tổng QA | 03.06 đạt, Final Verification có regression, manifest và quyết định nghiệm thu. |
| 05.08 | PARTIAL · rủi ro sai quyền khi actor đổi chi nhánh | P1/P4 · cổng tổng QA | Chạy đúng hai endpoint qua PostgreSQL, quan sát lock và phạm vi sau cập nhật. |
| 06.04 | PARTIAL · chưa kiểm ghi/race review | P4, PM duyệt ACL · cổng tổng QA | Qua luồng ghi thật, concurrency 201/409 và đúng một hàng oracle. |
| 06.05 | PARTIAL · chưa kiểm GET/menu sau ghi và nhiều đánh giá | P4 · cổng tổng QA | GET và menu khớp oracle sau khi ghi, gồm số lượng 0 và nhiều hàng. |
| 06.06 | PARTIAL · R1-QA-04 OPEN, điều kiện chặn release public UUID | P1/P4 và BA/PO · cổng tổng QA | Xác minh provenance và ownership trên dữ liệu sẽ phát hành, hoặc PM duyệt cách xử lý khi chưa loại trừ được rủi ro. |
