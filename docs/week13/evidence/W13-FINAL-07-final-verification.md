# W13-FINAL-07 · Round 2/2 — Final Verification

**Kết quả kỹ thuật ngày 14/12/2026 · 07.04 PARTIAL / BLOCKED phát hành.** Branch `feat/p4-final-backend`, HEAD `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`. Kiểm đầu lượt khớp 119/119 hash. Duy trì toàn bộ source nghiệp vụ của ứng viên và các thay đổi kế thừa chưa commit. Kết quả cần PM và BA/PO review. [Round 1](W13-FINAL-07-backend-qa.md) · [MASTER Rev8](../N36_MASTER_FINAL_SPRINT_71_REV8.md)

## Kết quả theo ID

| ID | Trạng thái kỹ thuật | Bằng chứng và việc còn lại |
| --- | --- | --- |
| 07.01 | PASS kỹ thuật | Kiểm 119/119 đường dẫn đầu lượt. Inventory 59 route mount và hash trùng Round 1. Manifest và Git snapshot cuối ở `qa/` trong ZIP. |
| 07.02 | PARTIAL | Đối chiếu đủ archive Repair2. 29/75 ca SQL lịch sử PASS trên 55432. 46/75 ca lịch sử và 50 ca tạo đơn BLOCKED tại preflight. DB trống cần môi trường được phê duyệt riêng. |
| 07.03 | PARTIAL | Final regression trên Node 20 và 24 giữ 1.120 leaf, trạng thái và lý do skip. BA/PO đã chấp nhận R1-QA-02 cho Newman đọc, 18/18 request và 51/51 assertion từ Round 1. Collection ghi NOT RUN. |
| 07.04 | PARTIAL / BLOCKED | Gate 03.06 cần hai lượt 50/50 liên tiếp trên cùng ứng viên. 03.07, 05.08 và 06.04–06.06 giữ trong cổng độc lập. |
| 07.05 | PASS kỹ thuật trong phạm vi | Inventory, tài liệu, secret scan, manifest và dữ liệu mẫu khớp. Kiểm schema/seed trên DB trống vẫn nằm ở blocker 07.02. |
| 07.06 | NOT RUN | Chờ nghiệm thu cổng tổng QA và quyết định PR tích hợp. |
| 07.07 | NOT RUN | Chờ quyền triển khai riêng sau 07.06. |
| 07.08 | NOT RUN | Chờ revision triển khai và quyền smoke cloud. |

## Archive Repair2 và gate tạo đơn

| Artifact Repair2 | So byte với archive | SHA-256 tệp manifest | SHA-256 canonical theo quy ước archive |
| --- | --- | --- | --- |
| 81 đường dẫn | 81/81 | `0e25d767c341f90bec148336111c2e4cdcfa3cfee1aaebf9f2165ddd4d3aade3` | `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` |
| 83 đường dẫn | 83/83 | `030f9bb3e83b10749711e99a73a31949c7552d3795386ab61d6f5b4a8867e62d` | `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5` |

81 đường dẫn chung có cùng hash. Bản 83 bổ sung `backend/test/orders.integration.test.js` và `backend/test/support/orderIntegration.js`. Canonical dùng các dòng nối bằng chuỗi ký tự `\n`, theo định dạng hash lưu trong hồ sơ Repair2. Các hash này xác nhận tính toàn vẹn archive. Dùng manifest Round 2 riêng để định danh ứng viên hiện tại. `qa/repair2-manifest-audit.json` ghi chi tiết đối chiếu.

Hồ sơ lịch sử ghi Gate V1 50/50, V2 17 PASS, 1 FAIL DQ-01, 32 SKIP. Repair 1 có 47 PASS, 1 FAIL H-07, 2 SKIP. Lượt chẩn đoán riêng có 50/50. Repair2 V1 có 41 PASS, 1 FAIL H-01, 8 SKIP, V2 NOT RUN. Quy trình thu hồi fixture H-01 đã được ghi ở evidence lịch sử. Nguyên nhân của phiên PostgreSQL thiếu metadata chưa đủ chứng cứ để quy trách nhiệm. Bốn ca chọn lọc Final-07 Round 1 giữ phạm vi chọn lọc. Hai lượt chạy hoàn chỉnh trên một ứng viên vẫn BLOCKED. [Evidence tạo đơn lịch sử](W13-FINAL-03-pricing-orders.md)

## Adapter và PostgreSQL QA

| Suite | Kết quả Round 2 | Phạm vi đã kiểm hoặc điểm dừng |
| --- | --- | --- |
| Branch | 6 PASS, 0 FAIL, 0 SKIP | Oracle SQL danh sách chi nhánh/bàn, scope và JWT qua fixture đã đổi chi nhánh/khóa. |
| Product | 12 PASS, 0 FAIL, 0 SKIP | C14, FK và giá/hết hàng, PUT/PATCH đồng thời theo hai thứ tự trên PostgreSQL thật. |
| Voucher | 11 PASS, 0 FAIL, 0 SKIP | UNIQUE tạo đồng thời, FK và rollback, PUT đợi SQL tăng lượt, timestamp và tiền đơn lịch sử. |
| Employee | 15 BLOCKED | Preflight thiếu `UPDATE (dang_hoat_dong)` cho khóa hàng trên `chi_nhanh` và fixture đổi trạng thái. |
| Shift | 31 BLOCKED | Cùng ACL, gồm khóa chi nhánh khi mở ca và fixture đổi trạng thái C17. |
| Order gate | 50 BLOCKED | Cùng ACL cho fixture/khóa liên module. Adapter đã chuẩn bị đường đọc metadata/sequence qua observer. Chưa có lượt hoàn chỉnh kiểm các acceptance. |

Runner `node backend/scripts/legacy-qa-55432.cjs <suite>` trên Node 24 kiểm SHA của guard và kết nối bằng role đã định danh. Cài transport fixture trước khi nạp app, bật đúng cờ SQL của suite. Lệnh mặc định không dùng runner này. Observer dùng cho metadata khóa và hai phép đọc `seq_ma_don` của order preflight và DQ-07. Tester giữ fixture và được ghi ledger theo PID và `backend_start`. Các câu oracle, assertion, tên và thứ tự của 125 ca gốc giữ nguyên. Chỉ ba suite đủ ACL được nạp. [Runner](../../../backend/scripts/legacy-qa-55432.cjs) · [Order support](../../../backend/test/support/orderIntegration.js) · [Shift support](../../../backend/test/support/shiftIntegration.js)

| Thay đổi | Trước lượt | Sau lượt |
| --- | --- | --- |
| `integrationDatabase.js`, branch/voucher suite, product/employee support | Adapter lịch sử mở client qua cấu hình 5432, đọc khóa bằng tester và cleanup riêng theo suite. | Adapter 55432 truyền observer và cleanup có snapshot trước COMMIT. Đường gọi cũ có fallback nội bộ cho chế độ lịch sử. Runner 55432 cố định guard độc lập, không có fallback đích. |
| `orderIntegration.js`, `shiftIntegration.js` | Preflight ghim identity 5432. Order đọc sequence bằng tester. SQL metadata thấy giới hạn phiên khác role. | Chấp nhận identity được guard truyền từ config QA đã xác minh, đặt oracle sequence và metadata vào observer. Suite thiếu ACL dừng ngay trong preflight. |
| Runner/TAP | Lượt branch đầu có sáu leaf `ok` và cleanup đủ, nhưng socket observer giữ tiến trình nên TAP thiếu footer. | Sau xác minh cleanup, đóng riêng tiến trình Node còn phiên observer idle. Sửa runner chỉ `unref` socket observer lúc idle, giữ `ref` khi đang query. Chạy lại branch hoàn chỉnh 6/6. Lượt đầu lưu riêng, không cộng vào tổng 29. |

Oracle C14-SQL-10 xác nhận chuỗi chờ PID `23972 → 24812 → 16860`, theo thứ tự PUT rồi PATCH. C14-SQL-11 ghi `21592 → 19268 → 23108`, thứ tự PATCH rồi PUT. Cả hai kết thúc với một dòng có giá `35.000` và `het_hang=true`. Voucher xác nhận chờ khóa trước khi kiểm bộ đếm mới nhất. Ca voucher dùng SQL tăng lượt, phạm vi kết luận là cạnh tranh tại hàng mã. [Product support](../../../backend/test/support/productIntegration.js) · [Voucher integration](../../../backend/test/vouchers.integration.test.js)

## Cleanup, session và sequence

- PostgreSQL 15.20, `127.0.0.1:55432`, `nhom36_qa`, OID `16391`, system identifier `7718766425688974576`. Hai role `n36_qa_tester` và `n36_qa_observer` qua guard SHA-256 `ca06c6cd8ddf0ff208a4527b84ca7657a6c9335aeba8bbf33b3159a3d0cedccc`. ACL ngoài phạm vi kiểm vẫn giữ nguyên. Không kết nối 5432 hoặc cloud.
- Lượt hoàn chỉnh có 13 lần cleanup trước COMMIT và kiểm lại sau COMMIT. Lượt branch đầu có một cleanup riêng. Tất cả 19/19 bảng có SHA và số dòng trùng digest `f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a`. Suite branch/product xác nhận cohort rỗng. Voucher kiểm nguyên các bảng liên quan và toàn bộ digest. Observer độc lập xác nhận 0 đơn fixture, 0 phiên client ngoài observer, 0 prepared transaction. PostgreSQL QA đã smart shutdown, listener 55432 đóng và pidfile vắng.
- `seq_ma_don` giữ **9,true → 9,true** bằng phép đọc độc lập. Sequence PK có drift thông thường khi fixture INSERT hoặc transaction rollback. `chi_nhanh_id_seq` 3→9, `nguoi_dung_id_seq` 8→24, `mon_id_seq` 35→41, `nhom_mon_id_seq` 7→10, `nhom_tuy_chon_id_seq` 4→5, `topping_id_seq` 6→7, `tuy_chon_id_seq` 11→12, `don_hang_id_seq` 75→76, `ma_giam_gia_id_seq` 3→17. Số liệu gồm lượt branch đầu. Không reset sequence. Sequence review không đọc được `last_value` từ tester theo ACL và fixture review chưa chạy.
- Mẫu cuối giữ 3 chi nhánh với 10 bàn mỗi chi nhánh, 32 món, 3 voucher, 66 đơn trong 14 ngày giờ Việt Nam, gồm 58 hoàn tất và 8 hủy.

## Final regression, Postman và pre-push

| Lượt | File | PASS | FAIL | SKIP | Leaf |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node 24.11.1, regression cuối Round 2 | 34 | 920 | 0 | 200 | 1.120 |
| Node 20.20.2, regression cuối Round 2 | 34 | 920 | 0 | 200 | 1.120 |
| PostgreSQL 55432, ba suite lịch sử Round 2 | 3 | 29 | 0 | 0 | 29 |

Mỗi test file chạy riêng process. Node 24 dùng `node --test --test-isolation=none --test-reporter=tap <file>`, Node 20 dùng `node <file>` với `node:test`. Tắt tất cả opt-in SQL trong regression. Đối chiếu TAP theo từng file, tên leaf, trạng thái và lý do skip với bản Round 1 có SHA đã xác minh. Validation trước/sau bao gồm kiểm cú pháp file bị ảnh hưởng, adapter PostgreSQL và hồi quy mặc định. Các lượt dùng chung định danh nên không cộng PASS giữa runtime hoặc giữa regression và PostgreSQL.

Newman đọc được BA/PO chấp nhận từ Round 1 trong phạm vi 18/18 request, 51/51 assertion. Round 2 xác minh inventory cùng hash `b3cc6544fc45086816e2e8eec33ac41ec3e141b3f08eb3c98d8c8f81cf7f46e2`. Các khoảng trống chính là E2E 50 ca tạo đơn đầy đủ, điều chuyển đồng thời thật, employee/shift SQL, review thật, provenance guest và DB trống. Kết quả chọn lọc Round 1 và collection đọc không làm thay đổi các trạng thái này. [Inventory](../BACKEND-API-INVENTORY.md)

Scan theo tên file và mẫu phổ biến trên 53 revision reachable và toàn bộ text tracked/nonignored trong workspace. Chỉ ghi tên file phù hợp, không in dữ liệu nhạy cảm. Kết quả workspace không có hit theo bộ mẫu. Hit lịch sử là placeholder đã được phân loại ở Round 1, gồm ba README thư viện và tài liệu triển khai. `backend/.env.example` là template. QA artifact chứa hash dữ liệu, số dòng và log test đã quét, không lưu row dump, credential, JWT, QR hoặc UUID khả dụng.

## CC–KT theo MASTER §8

| Mã | Đối chiếu Round 2 |
| --- | --- |
| CC-01 | Tính đúng được kiểm qua oracle chi nhánh, C14, voucher và regression. Gate tạo đơn còn thiếu. |
| CC-02 | UNIQUE, FK, rollback, lock và cleanup 19/19 đã có bằng chứng cho suite thực thi. |
| CC-03 | Guard/ACL hiện hành, HBA runtime, ledger và scan pre-push. |
| CC-04 | Kiểm C14, scope, voucher owner và quyền người dùng từ DB. Điều chuyển hai endpoint còn BLOCKED. |
| CC-05 | DTO giữ nguyên, log chỉ có dữ liệu cần đối chiếu. |
| CC-06 | Acceptance nghiệp vụ cũ giữ nguyên. Review ghi thật vẫn chưa bao phủ. |
| CC-07 | Hash ứng viên, identity/skip reason, snapshot trước/sau, sequence và tiến độ tách rõ. |
| CC-08 | Node 20/24, 59 route và Postman đọc kế thừa. E2E thiết bị giữ 08.07. |
| CC-09 | Đối chiếu C.3, đề 1 và dữ liệu mẫu. Schema/seed trên DB trống chờ môi trường riêng. |
| CC-10 | Chỉ đổi hạ tầng test và bằng chứng. Giữ đích ghi 55432, guard và ACL. |
| KT-01 | Bảo toàn source nghiệp vụ kế thừa P1–P4. |
| KT-02 | Bổ sung hạ tầng QA, minh chứng SQL, TAP, manifest và checklist. |
| KT-03 | Lỗi treo xuất footer TAP có bằng chứng, đã sửa trong runner. Không phát sinh sửa nghiệp vụ. |
| KT-04 | Không áp dụng. Lượt này không triển khai chức năng còn thiếu. |
| KT-05 | Không áp dụng. Lượt này không mở rộng nghiệp vụ. |
| KT-06 | Không áp dụng. Lượt này không thêm chức năng ứng dụng. |

## Tiến độ chính thức và chuyển giao

| Giai đoạn | Chính thức |
| --- | ---: |
| 00 | 8/8 |
| 01 | 6/6 |
| 02 | 8/8 |
| 03 | 5/7 |
| 04 | 6/6 |
| 05 | 7/8 |
| 06 | 3/6 |
| 07 | 0/8 |
| 08 | 0/7 |
| 09 | 0/7 |
| **Tổng** | **43/71 (60,56%)** |

P4 gốc **20/24 (83,33%)**. Giữ sáu debt **03.06 BLOCKED, 03.07 PENDING, 05.08 PARTIAL, 06.04 PARTIAL, 06.05 PARTIAL, 06.06 PARTIAL**. Bộ quyền tối thiểu, người phụ trách, đích xử lý và checklist tổng QA nằm trong hồ sơ riêng. Chờ PM và BA/PO trước tích hợp main. [Checklist và bảng quyền](../QA-BACKEND-RELEASE-GATE.md) · [PLAN](../../../PLAN.md)
