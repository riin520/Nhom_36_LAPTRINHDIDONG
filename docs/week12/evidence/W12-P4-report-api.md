# W12-P4 · Bằng chứng nghiệm thu API báo cáo

**Trạng thái.** BA/PO đã review controller và bộ test, nghiệm thu đạt module backend báo cáo tuần 12. Bản sửa được kiểm thử trên `http://localhost:3000` với dữ liệu Supabase hiện có. Bản sửa tuần 12 chưa deploy lên Render.

| Nhánh | HEAD tại đợt kiểm thử | Phạm vi |
| --- | --- | --- |
| `feat/p4-week12` | `fc2dd31` | Doanh thu, top món và giờ cao điểm |

## Tiến trình W12-P4-01 đến W12-P4-04

| Bước | Bằng chứng đã thực hiện |
| --- | --- |
| W12-P4-01 | Đọc source và ràng buộc schema. Xác định truy vấn doanh thu theo chi nhánh bỏ bộ lọc, vẫn trả dòng 0 khi khoảng rỗng, và cả ba API lọc ngày theo múi giờ phiên PostgreSQL. Ghi nhận validation ngày/ID còn lỏng, nhãn ngày có thể lùi ngày khi đọc theo UTC, top món có thể tách theo tên snapshot và chưa có thứ tự phụ khi đồng hạng. |
| W12-P4-02 | Chạy 65 request báo cáo trước sửa và đối chiếu SQL đọc dữ liệu. Kết quả 51 PASS, 14 FAIL. PostgreSQL dùng UTC, dữ liệu thật thiếu đơn hoàn tất trước 07:00 giờ Việt Nam và thiếu món có nhiều tên snapshot trong tập đối chiếu. |
| W12-P4-03 | Sửa controller và bổ sung 11 automated tests. Chạy toàn bộ suite với `N36_REPORT_SQL_TEST=1`, đạt 81/81, 0 skip. Các truy vấn kiểm thử dùng fixture trong transaction chỉ đọc. |
| W12-P4-04 | Sau khi PM khởi động lại backend local, chạy lại cùng 65 request và đối chiếu SQL độc lập. Kết quả 65 PASS, 0 FAIL, 0 BLOCKED trong tập request đã gửi. Chạy lại toàn bộ 81 test và collection Newman. |

## Đối chiếu trước và sau sửa

| Test ID | Trước sửa | Sau sửa | Request từng lỗi |
| --- | --- | --- | ---: |
| DT-04 | Chủ chuỗi lọc CN1 ở `theo=chi_nhanh` vẫn nhận cả 3 chi nhánh, 58 đơn. | `200`, chỉ CN1 với 19 đơn và 1.587.000 đ. | 1 |
| DT-06 | Khoảng rỗng ở `theo=chi_nhanh` trả 3 dòng có số đơn và doanh thu bằng 0. | `200 []`. | 1 |
| VL-02 | `2026-02-30` gây `500 INTERNAL` trên cả ba API. PostgreSQL trả SQLSTATE `22008` khi ép kiểu chuỗi ngày. | Cả ba trả `400 VALIDATION`. | 3 |
| VL-04 | ID `0` và `-1` qua validation. Chế độ thường trả mảng rỗng, chế độ theo chi nhánh trả cả ba chi nhánh. | Cả 8 request trả `400 VALIDATION`. | 8 |
| VL-05 | ID dương không tồn tại trả mảng rỗng ở chế độ thường, nhưng `theo=chi_nhanh` trả cả ba chi nhánh. | Cả 4 request trả `200 []`. | 1 |
| **Tổng** | **51/65 PASS** | **65/65 PASS** | **14** |

Doanh thu theo ngày và tuần tiếp tục khớp SQL sau sửa. Nhãn ngày 12/11 trước sửa là `2026-11-11T17:00:00.000Z`. Sau sửa, JSON trả `ngay: "2026-11-12"` và nhãn tuần trả `tuan: "2026-11-09"`. CN1 có đồng hạng ở ngưỡng top 10 và kết quả sau sửa khớp thứ tự `mon_id` tăng dần. Quản lý CN1 tiếp tục nhận `403` khi truy cập CN2 hoặc dùng `theo=chi_nhanh`.

## Đối chiếu SQL độc lập

Giao dịch chạy ở chế độ `READ ONLY` và phiên PostgreSQL dùng UTC. SQL tách ngày và giờ sau khi chuyển `hoan_tat_luc` sang `Asia/Ho_Chi_Minh`, rồi tổng hợp lại theo nhóm. Kết quả top món được đối chiếu theo `mon_id`, số lượng, tổng tiền dòng và tên snapshot. Khoảng chính là 12–25/11/2026, bao gồm cả hai đầu. Khoảng rỗng dùng 26/11/2026.

| Chỉ tiêu | SQL đọc dữ liệu | Đối chiếu API |
| --- | --- | --- |
| Đơn hoàn tất | 58 `HOAN_TAT` | Tổng số đơn theo ngày, tuần, chi nhánh và giờ đều là 58. |
| Đơn hủy | 8 `HUY` | Các nhóm báo cáo chỉ khớp khi tính đơn hoàn tất. |
| CN1 · Quận 1 | 19 đơn · 1.587.000 đ | Khớp. |
| CN2 · Quận 3 | 19 đơn · 1.866.000 đ | Khớp. |
| CN3 · Thủ Đức | 20 đơn · 2.267.000 đ | Khớp. |
| Doanh thu đơn sau giảm giá | 5.720.000 đ | Tổng doanh thu trên 14 nhóm ngày, 3 nhóm tuần và 3 nhóm chi nhánh đều khớp. Giá trị trung bình từng nhóm cũng khớp. |
| Tổng tiền dòng món trước giảm giá cấp đơn | 5.882.000 đ | Tổng SQL trên tất cả dòng món trước giới hạn top 10. Số lượng và tiền của từng món API trả về khớp SQL. |
| Tổng giảm giá cấp đơn | 162.000 đ | SQL xác nhận đúng chênh lệch giữa tổng tiền dòng món trước giảm giá và doanh thu đơn sau giảm giá. |
| Giờ cao điểm | 08:00 · 10 đơn | Khớp. Tổng 13 khung giờ có đơn là 58 đơn. |

Mốc hoàn tất sớm nhất là 07:22 ngày 12/11/2026 và muộn nhất là 17:27 ngày 25/11/2026, theo giờ Việt Nam.

## Automated tests và hồi quy Newman

- `npm.cmd test` với `N36_REPORT_SQL_TEST=1` đạt **81/81 PASS, 0 FAIL, 0 SKIP** ở W12-P4-03 và W12-P4-04. Bộ gồm 70 test cũ và 11 test báo cáo mới. Sáu test mới chạy SQL với dữ liệu `VALUES` trong transaction `READ ONLY`. [Bộ test báo cáo](../../../backend/test/reports.test.js)
- Newman lần đầu đạt **2/4 request, 4/10 assertion**. Health và Menu đạt. Login Admin trả `401` vì biến mật khẩu demo để trống, Verify Table QR trả `404` vì biến QR để trống.
- Newman chạy lại đạt **4/4 request, 10/10 assertion**. Bốn request Health, Login Admin, Menu và Verify Table QR đều trả `200`. Biến demo và QR có sẵn được nạp trong bộ nhớ. Collection chỉ thực hiện bốn thao tác checkpoint và không ghi dữ liệu nghiệp vụ. [Postman collection](../../../postman_collection.json)

## Ca biên và giới hạn dữ liệu thật

| Ca kiểm thử | Fixture | Supabase thực tế |
| --- | --- | --- |
| DB-05 · Mốc nửa đêm giờ Việt Nam | PASS. Kiểm đơn ngay trước và đúng đầu ngày, ngay trước và đúng đầu ngày kế tiếp. Báo cáo ngày giữ kết quả khi đổi múi giờ phiên từ UTC sang `America/Los_Angeles`. | BLOCKED. Tập dữ liệu có 0 đơn hoàn tất từ 00:00 đến trước 07:00 giờ Việt Nam. |
| Nhóm tuần Chủ nhật–thứ Hai | PASS. Hai mốc sát ranh giới được xếp đúng nhóm tuần. | Các nhóm tuần thực tế khớp SQL. Ca sát nửa đêm được kiểm chứng bằng fixture. |
| TM-03 · Cùng `mon_id` đổi tên snapshot | PASS. Gộp tên cũ và mới, chọn tên theo thời điểm đặt gần nhất trong tập lọc. | BLOCKED. SQL tìm thấy 0 món có nhiều tên snapshot trong tập đơn kiểm thử. |
| Đồng hạng ở ngưỡng top 10 | PASS. Sắp theo ID tăng dần khi cùng số lượng, rồi cắt ở 10 món. | PASS. CN1 có đồng hạng ở ngưỡng cắt và kết quả khớp SQL. |

Hai ca thiếu dữ liệu thật nằm ngoài mẫu số 65 request. Không tạo dữ liệu thử trong Supabase để bổ sung các ca này.

## Source đã nghiệm thu

- [Controller báo cáo](../../../backend/src/controllers/reportController.js) cập nhật validation, lọc thời gian, doanh thu theo chi nhánh, nhãn kỳ và top món.
- [Bộ automated tests báo cáo](../../../backend/test/reports.test.js) được bổ sung để kiểm thử quyền, validation, dữ liệu tổng hợp và các ca biên.

Phạm vi nghiệm thu là backend local. Consumer Android được kiểm tra qua source, còn thiết bị Android và bản triển khai Render nằm ngoài đợt nghiệm thu này. [Hợp đồng API báo cáo tuần 12](../../api-contract.md#8-api-báo-cáo-tuần-12)
