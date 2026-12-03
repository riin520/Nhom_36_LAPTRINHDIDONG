# W12-P4-13 · QA/Postman checkpoint tuần 12

Ngày kiểm thử 03/12/2026 trên nhánh `feat/p4-week12`, HEAD `785d28b`. Newman 6.2.3 chạy HTTP trên launcher loopback `127.0.0.1:3100`. PostgreSQL local `nhom36_test` được xác minh bằng guard trước khi launcher mở cổng. [Launcher](../../../backend/scripts/qa-postman-local.js) · [Guard](../../../backend/test/support/testDatabase.js) · [Adapter](../../../backend/test/support/integrationDatabase.js)

## Cách chạy

Chạy từ thư mục gốc repo. Lệnh đầu chỉ chạy collection đọc. Lệnh thứ hai chạy collection đọc rồi mới chạy luồng ghi khuyến mãi đã được duyệt.

```powershell
node backend/scripts/qa-postman-local.js
node backend/scripts/qa-postman-local.js --write
```

Lượt nghiệm thu dùng lệnh có `--write`. Cờ chỉ có hiệu lực cho lần gọi đó. Launcher dùng Newman 6.2.3 có sẵn, tìm trong npm cache local hoặc qua `N36_NEWMAN_MODULE` trỏ tới thư mục gói đã cài. Mật khẩu demo được đối chiếu với hash của tài khoản local. Launcher dùng giá trị của fixture trong seed hoặc nhận `N36_QA_OWNER_PASSWORD` và `N36_QA_MANAGER_PASSWORD` khi mật khẩu local đã đổi. Mật khẩu không khớp hoặc thiếu thì dừng ở `BLOCKED` trước khi mở HTTP. QR lấy qua guard. JWT và biến runtime chỉ dùng trong bộ nhớ.

Collection chính mặc định trỏ loopback và chỉ có thao tác đọc dữ liệu nghiệp vụ. Collection ghi dùng địa chỉ loopback cố định và đường dẫn ngẫu nhiên của phiên launcher. Launcher kiểm tra URL sau khi resolve biến, gửi đúng danh sách method và đường dẫn đã duyệt, tắt redirect và từ chối request ngoài phiên. Nếu cổng bị chiếm, launcher báo `BLOCKED`. Backend được nạp qua `app.js` sau khi đã cài adapter. [Collection đọc](../../../postman_collection.json) · [Collection ghi](../../../postman/week12-voucher-write.postman_collection.json)

## Kết quả lượt xác nhận cuối

| Nhóm Newman | Request | PASS | FAIL | SKIP | Assertion PASS / tổng |
| --- | ---: | ---: | ---: | ---: | ---: |
| Đọc, gồm hồi quy tuần 11 và báo cáo | 18 | 18 | 0 | 0 | 51/51 |
| Ghi · tạo hai mã và thử trùng | 3 | 3 | 0 | 0 | 6/6 |
| Ghi · cập nhật, tắt, lặp lại và báo giá | 5 | 5 | 0 | 0 | 10/10 |
| **Tổng** | **26** | **26** | **0** | **0** | **67/67** |

Bao phủ **12 endpoint duy nhất**, tính theo method và mẫu đường dẫn. Trong 8 request của luồng ghi, 6 request gọi route ghi và 2 request kiểm tra mã công khai chỉ đọc. Các response `400`, `403` và `409` đúng kỳ vọng được tính là PASS. Các assertion đều PASS, 0 FAIL, 0 SKIP. Một lượt chạy ban đầu cũng đạt, sau đó chạy lại khi bổ sung cơ chế chặn truy vấn từ handler còn dang dở lúc shutdown. Bảng chỉ tính lượt xác nhận cuối.

| Endpoint | Kết quả HTTP local |
| --- | --- |
| `GET /health` | `200`, `status=ok` và `db=true`. |
| `POST /api/auth/dang-nhap` | `200` cho `QUAN_LY` và `CHU_CHUOI`. Vai trò và phạm vi chi nhánh khớp. |
| `GET /api/menu` | `200`, đúng chi nhánh và có nhóm món. |
| `GET /api/ban/:maQr` | `200`, đúng bàn đang dùng và chi nhánh. |
| `GET /api/bao-cao/doanh-thu` | Khớp SQL ở chế độ ngày, tuần và chi nhánh. Chuỗi ngày đúng định dạng, tuần bắt đầu thứ Hai. Khoảng rỗng trả `[]`. Quản lý xem CN mình thành công, xem CN khác hoặc dùng nhóm chi nhánh trả `403`. Ngày không tồn tại trả `400 VALIDATION`. |
| `GET /api/bao-cao/top-mon` | Khớp SQL về món, tên snapshot, số lượng và tiền dòng. Tối đa 10 món, ID duy nhất và thứ tự đồng hạng đúng. |
| `GET /api/bao-cao/gio-cao-diem` | Khớp SQL từng giờ Việt Nam. Giờ tăng dần trong 0–23 và tổng số đơn bằng doanh thu cùng phạm vi. |
| `GET /api/ma-giam-gia` | Chủ chuỗi nhận đủ bản ghi theo ID giảm dần từ snapshot. Quản lý nhận `403 FORBIDDEN`. |
| `POST /api/ma-giam-gia` | `201` cho `PHAN_TRAM` và `SO_TIEN`, cấu hình khớp và `da_dung=0`. Mã trùng trả `409 DU_LIEU_DA_TON_TAI`. |
| `PUT /api/ma-giam-gia/:id` | `200` với ID trả từ POST, cấu hình thay đổi đúng và các trường bất biến giữ nguyên. |
| `PATCH /api/ma-giam-gia/:id/bat-tat` | `200`, chỉ đổi cờ. Gửi lại cùng giá trị trả cùng bản ghi. |
| `POST /api/ma-giam-gia/kiem-tra` | `200` với `MA_KHONG_TON_TAI` cho mã không tồn tại. Mã fixture áp mức 5.000 đ trước khi tắt và trả `MA_TAT` sau khi tắt, giữ giá gốc. |

Bốn request hồi quy tuần 11 tại local đạt **4/4 request, 14/14 assertion**. Ca đăng nhập chủ chuỗi được tính riêng như ca bổ sung tuần 12. Kết quả checkpoint tuần 11 trực tuyến là **4/4 request, 10/10 assertion**, theo bằng chứng lịch sử. [Newman checkpoint tuần 11](../../week11/evidence/05-newman-tests.txt#L30)

## Đối chiếu SQL và cleanup

Oracle SQL chạy `READ ONLY`, chuyển thời điểm hoàn tất sang `Asia/Ho_Chi_Minh` trước khi lọc ngày, rồi tổng hợp độc lập. Phạm vi CN1 từ **18/11/2026 đến 01/12/2026** có **19 đơn hoàn tất, 1.587.000 đ**. Số đơn, doanh thu và giá trị trung bình từng nhóm đều khớp. Top món đối chiếu theo ID, tên snapshot gần nhất độc lập và tiền dòng. Giờ cao điểm đối chiếu từng giờ và cộng lại đúng 19 đơn.

Khi kết thúc, launcher ngừng nhận request, chặn truy vấn mới từ handler HTTP, đợi các truy vấn đang chạy rồi dọn hai mã fixture theo đúng chuỗi mã đã đăng ký và kiểm tra chưa tồn tại trước lượt chạy. Cleanup nằm trong `finally`. Snapshot độc lập trước/sau trùng khớp, gồm ba mã seed `N36GIAM10`, `GIAM20K`, `CHAOHE15K` và 66 đơn ban đầu.

| Dữ liệu | Trước | Sau | SHA-256 trước và sau |
| --- | ---: | ---: | --- |
| Mã khuyến mãi seed | 3 | 3 | `b05ff626e52b4644a032171d2266bc4641435eb691f0fb15583be3e1e2fa344b` |
| Đơn hàng ban đầu | 66 | 66 | `d24e520653cef67aeda15ec0c9f325f4cbf6ac0c32f5114a5eb569666c0d7c74` |
| Fixture khuyến mãi còn lại | 0 | 0 | — |
| Fixture đơn hàng còn lại | 0 | 0 | — |

## Giới hạn

Lượt này chỉ chạy HTTP local. Các ca FK, rollback và tranh chấp SQL giữ kết quả đã nghiệm thu ở W12-P4-08B. Ca tranh chấp đó kiểm chứng câu SQL tăng lượt, còn toàn bộ luồng tạo đơn thuộc phạm vi khác. Việc ép assertion thất bại hoặc ngắt tiến trình giữa lúc ghi chưa được thực thi trong lượt xác nhận này. [Bằng chứng khuyến mãi W12](W12-P4-voucher-api.md) · [Bằng chứng báo cáo W12](W12-P4-report-api.md)
