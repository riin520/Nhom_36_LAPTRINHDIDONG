# W12-P4 · Bằng chứng nghiệm thu API quản trị khuyến mãi

BA/PO đã review bốn API quản trị, DB adapter và bộ kiểm thử tích hợp. Đợt W12-P4-08B nghiệm thu 11 ca ghi trên PostgreSQL local. Đợt W12-P4-09 chạy hồi quy và bổ sung tài liệu trên nhánh `feat/p4-week12`, HEAD `73557dd`. [Hợp đồng API](../../api-contract.md#9-api-quản-trị-khuyến-mãi-tuần-12)

## Kết quả theo đợt

| Đợt | Phạm vi | PASS | FAIL | SKIP |
| --- | --- | ---: | ---: | ---: |
| W12-P4-07 | Hồi quy và 19 test HTTP khuyến mãi dùng DB stub trước khi bổ sung ca timestamp và adapter | 116 | 0 | 6 |
| W12-P4-08A | Hồi quy mặc định, 22 test HTTP khuyến mãi và 8 test adapter | 127 | 0 | 17 |
| W12-P4-08B | Chỉ chạy 11 test PostgreSQL local ghi khuyến mãi với `N36_VOUCHER_SQL_TEST=1` và `N36_REPORT_SQL_TEST=0` | 11 | 0 | 0 |
| W12-P4-09 | Hồi quy mặc định, từng file trong một tiến trình riêng, với cả hai cờ SQL bằng `0` | 127 | 0 | 17 |
| W12-P4-09 | Lượt riêng `reports.test.js` với PostgreSQL local chỉ đọc. Gồm 6 fixture SQL và 5 ca HTTP đã đạt trong hồi quy mặc định | 11 | 0 | 0 |

Trong 127 ca hồi quy đạt ở W12-P4-09 có **22 test HTTP khuyến mãi dùng DB stub**, **8 test adapter dùng mock** và **22 test bảo vệ kết nối**. 17 ca skip gồm 6 fixture SQL báo cáo và 11 integration tests ghi khuyến mãi. [HTTP mock tests](../../../backend/test/vouchers.test.js) · [Adapter tests](../../../backend/test/integrationDatabase.test.js) · [Test bảo vệ kết nối](../../../backend/test/testDatabase.test.js)

Tổng hợp theo **ca test duy nhất** đạt **144/144 qua các lượt riêng** gồm 127 ca từ hồi quy mặc định W12-P4-09, 6 fixture SQL báo cáo từ lượt local chỉ đọc W12-P4-09 và 11 ca ghi khuyến mãi từ W12-P4-08B. Kết quả tổng hợp trước W12-P4-09 là 138 PASS và 6 SKIP. W12-P4-09 dùng kết quả ghi đã nghiệm thu ở W12-P4-08B.

### Cách chạy hồi quy W12-P4-09

Chạy từ thư mục `backend`. Mỗi lệnh Node kiểm thử một file trong một tiến trình riêng.

```powershell
$env:N36_VOUCHER_SQL_TEST = '0'
$env:N36_REPORT_SQL_TEST = '0'
$files = Get-ChildItem -LiteralPath test -Filter '*.test.js' -File | Sort-Object Name
foreach ($file in $files) {
  node --test --test-isolation=none $file.FullName
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
```

Lượt bổ sung dùng `node -` để nạp adapter trước `reports.test.js`, cấp đúng một client từ `ketNoiCSDLKiemThu()`, rồi đặt phiên PostgreSQL local ở chế độ `READ ONLY`. Suite dùng CTE fixture, `BEGIN READ ONLY` và `ROLLBACK`. Module DB ứng dụng không được nạp trong lượt này. Lượt thăm dò bằng programmatic runner đã in kết quả từng ca nhưng bị dừng vì tiến trình chưa thoát. Số liệu trong bảng lấy từ lượt kế tiếp chạy cùng suite, có tổng kết **11 PASS** và mã thoát `0`. [Đường đọc SQL của test báo cáo](../../../backend/test/reports.test.js#L78) · [Adapter](../../../backend/test/support/integrationDatabase.js) · [Guard](../../../backend/test/support/testDatabase.js)

## Bằng chứng PostgreSQL local từ W12-P4-08B

| Ca | Kết quả đã quan sát |
| --- | --- |
| Danh sách, tạo và phân quyền | Danh sách chứa mã seed và hai loại mã mới. Bốn route quản trị chỉ chấp nhận vai trò `CHU_CHUOI` trong DB local, với `401` khi thiếu token và `403` cho quản lý hoặc khách. |
| UNIQUE đồng thời | Hai POST cùng mã trên client riêng trả một `201` và một `409 DU_LIEU_DA_TON_TAI`. DB có đúng một dòng theo mã đó. |
| FK và rollback | Chi nhánh không tồn tại trả `404 CHI_NHANH_KHONG_TON_TAI`. Giao dịch lỗi giữ bản ghi như trước, còn PUT hợp lệ kế tiếp thành công. |
| Trường bất biến, bật/tắt và giới hạn | PUT giữ ID, chuỗi mã, thời điểm tạo, lượt đã dùng và cờ bật. PATCH chỉ đổi cờ và lặp lại an toàn. Giới hạn dưới số đã dùng bị từ chối, giới hạn bằng số đã dùng được chấp nhận. |
| Khóa dòng và bộ đếm mới nhất | Test dùng `pg_stat_activity` và `pg_blocking_pids()` xác nhận PUT chờ khóa do client tăng lượt giữ. Sau commit, PUT đọc `da_dung=2` và trả `409 SO_LUOT_NHO_HON_DA_DUNG` cho giới hạn `1`. Bộ quan sát độc lập bỏ lỡ khoảng chờ nên không có cặp PID ghi riêng. |
| API công khai | Route kiểm tra mã dùng giá và trạng thái thật. Khi tắt mã, route trả lỗi nghiệp vụ `MA_TAT` trong response `200` với `hop_le: false`, giữ nguyên lượt đã dùng. |
| Timestamp qua POST/GET/PUT | Hai thời điểm UTC cách đúng 1 ms giữ nguyên sau khi ghi, đọc và gửi lại qua PUT. |
| Tiền đơn lịch sử | Sửa rồi tắt mã giữ nguyên `tong_tien_hang`, `tien_giam` và `thanh_tien` của đơn fixture đã hoàn tất. |

[Bộ integration tests](../../../backend/test/vouchers.integration.test.js) · [Ca kiểm tra khóa dòng](../../../backend/test/vouchers.integration.test.js#L246)

### Snapshot trước và sau cleanup

So sánh snapshot trong suite đạt. Snapshot độc lập dùng transaction `READ ONLY` và tính SHA-256 trên các bản ghi có thứ tự ID. Trước và sau đều có đúng ba mã seed `N36GIAM10`, `GIAM20K`, `CHAOHE15K` và 66 đơn ban đầu. Hai loại fixture đều có số lượng `0 → 0`. Cleanup trong suite chỉ dùng mã khuyến mãi và UUID đơn do lượt chạy tạo.

| Dữ liệu | Trước | Sau | SHA-256 trước và sau |
| --- | ---: | ---: | --- |
| Toàn bộ ba mã khuyến mãi seed | 3 | 3 | `0035fe08da8a751382ad1ded70112a3e06bc51bc681a394d2a1debc89ea4fc2f` |
| Toàn bộ bản ghi đơn hàng ban đầu | 66 | 66 | `1ee2b4f8ddebff6815d812168778c5d36735b79854936049a74e3202734add02` |
| Mã khuyến mãi fixture còn lại | 0 | 0 | — |
| Đơn hàng fixture còn lại | 0 | 0 | — |

## Bàn giao P1

Đơn đang xử lý có thể dùng cấu hình khuyến mãi đã đọc trước khi chủ chuỗi cập nhật nếu vẫn qua điều kiện kiểm tra cuối transaction. Ca tranh chấp hiện tại kiểm chứng PUT với **câu SQL tăng lượt**, còn toàn bộ luồng tạo đơn vẫn ngoài phạm vi kiểm chứng của ca này. Engine tính tiền và transaction tạo đơn của P1 giữ nguyên. [Engine](../../../backend/src/services/pricingService.js#L21) · [Kiểm tra cuối transaction](../../../backend/src/controllers/orderController.js#L307)
