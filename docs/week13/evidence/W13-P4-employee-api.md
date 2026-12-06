# W13-P4 · Bằng chứng nghiệm thu Backend quản trị nhân viên

W13-P4-01 đến W13-P4-04 đã qua BA/PO review trên nhánh `feat/p4-week13-employee`, baseline `005b2b0`. Bằng chứng dưới đây lấy từ các lượt kiểm thử đã thực hiện trong W13-P4-04. Backend đã QA trên PostgreSQL local và chưa merge hoặc deploy. [Hợp đồng API, mục 10](../../api-contract.md#10-api-quản-trị-nhân-viên-tuần-13) · [Bàn giao P2](../HANDOVER-P4.md)

## Phạm vi và môi trường

Bốn API quản trị gồm `GET /api/nguoi-dung`, `POST /api/nguoi-dung`, `PATCH /api/nguoi-dung/:id` và `PATCH /api/nguoi-dung/:id/khoa`. Quyền gọi thuộc `CHU_CHUOI`, tài nguyên được quản trị là tài khoản `QUAN_LY`.

| Tệp | Vai trò |
| --- | --- |
| [app.js](../../../backend/src/app.js#L10) | Mount router nhân viên trước parser JSON toàn cục. |
| [employees.js](../../../backend/src/routes/employees.js#L27) | Bốn route, middleware quyền và parser riêng. |
| [employeeController.js](../../../backend/src/controllers/employeeController.js) | Truy vấn danh sách, tạo tài khoản, cập nhật và khóa/mở khóa. |
| [employees.test.js](../../../backend/test/employees.test.js) | HTTP mock với DB stub, bao gồm validation, phân quyền, bcrypt, cập nhật, khóa và xử lý lỗi. |
| [employees.integration.test.js](../../../backend/test/employees.integration.test.js) | HTTP loopback với PostgreSQL thật, đối chiếu SQL và kiểm tra tranh chấp. |
| [employeeIntegration.js](../../../backend/test/support/employeeIntegration.js) | Fixture, quan sát khóa, snapshot và cleanup. |

Guard xác minh PostgreSQL 15.20 tại `127.0.0.1:5432`, database `nhom36_test`, user và session user `nhom36_tester` không có quyền superuser. Guard đọc cấu hình `backend/.env.test.local`. Adapter được cài trước khi nạp app. HTTP server chỉ nghe trên loopback với port động và dùng JWT secret riêng của tiến trình kiểm thử. Cờ `N36_EMPLOYEE_SQL_TEST` được bật riêng cho lượt ghi local rồi tắt sau khi chạy. [Guard](../../../backend/test/support/testDatabase.js) · [Adapter](../../../backend/test/support/integrationDatabase.js)

## Kết quả theo lượt

| Lượt | PASS | FAIL | SKIP | Phạm vi |
| --- | ---: | ---: | ---: | --- |
| HTTP mock nhân viên | 33 | 0 | 0 | Backend HTTP thật với DB stub, chưa mở kết nối PostgreSQL. |
| Hồi quy mặc định | 160 | 0 | 32 | 11 file, mỗi file một tiến trình, cả ba cờ SQL tắt. Skip gồm 15 ca nhân viên, 11 ca khuyến mãi và 6 fixture SQL báo cáo. |
| PostgreSQL nhân viên, lần đầu | 8 | 7 | 0 | Cả 7 ca lỗi dừng tại bước tạo ca fixture. Cleanup đạt và snapshot năm bảng trùng khớp. |
| PostgreSQL nhân viên, lượt xác nhận cuối | 15 | 0 | 0 | Chỉ bật `N36_EMPLOYEE_SQL_TEST=1`. |

Tổng hợp theo **ca test duy nhất** có **175 PASS** gồm 160 từ hồi quy và 15 từ lượt PostgreSQL nhân viên cuối. 33 ca mock đã nằm trong 160 ca hồi quy. **17 ca SQL khuyến mãi/báo cáo chưa chạy lại ở W13-P4-04.**

Lượt đầu, PostgreSQL báo `42P08` khi tham số trạng thái ca `$3` vừa dùng làm giá trị INSERT vừa dùng trong biểu thức `CASE` và bị suy kiểu không nhất quán. Helper fixture ép rõ kiểu `varchar(10)` ở cả hai vị trí. Lượt xác nhận sau sửa đạt 15/15. Thay đổi chỉ nằm ở bộ test, source nghiệp vụ và contract giữ nguyên. [SQL tạo ca fixture](../../../backend/test/support/employeeIntegration.js#L186)

## 15 ca tích hợp đã xác nhận

| # | Ca | Kết quả quan sát ở lượt cuối |
| --- | --- | --- |
| 1 | GET và oracle SQL độc lập | PASS. Mảng 5 quản lý đúng 10 trường, ID giảm dần, có tài khoản bị khóa và đúng tên chi nhánh hiện tại. Hai ca đóng xuyên chi nhánh cho kết quả `2`, ca đang mở bị loại, quản lý chưa có ca đóng trả `0`. |
| 2 | POST, bcrypt, đăng nhập và email | PASS. INSERT đúng `QUAN_LY`, `bi_khoa=false` và `diem_tich_luy=0`. Bcrypt cost 10, so sánh mật khẩu và đăng nhập fixture đều thành công. Email bỏ qua hoặc `null` lưu `null`. Email được trim, giữ hoa/thường và hai cách viết chỉ khác hoa/thường cùng tồn tại. |
| 3 | POST trùng dữ liệu và lỗi chi nhánh | PASS. Trùng SĐT/email với tài khoản khách trả mã `409` tương ứng. Chi nhánh thiếu trả `404`, tạm nghỉ trả `409`. Request lỗi không tạo tài khoản. |
| 4 | PATCH từng trường, nhiều trường và điều chuyển | PASS. SQL xác nhận các trường không gửi giữ nguyên, email nullable, ID, vai trò và hash giữ nguyên. Lịch sử và số ca đã đóng không đổi sau điều chuyển. |
| 5 | PATCH khi có ca mở hoặc chi nhánh tạm nghỉ | PASS. Sửa hồ sơ và gửi lại chi nhánh hiện tại đều được chấp nhận. Ca mở tại chi nhánh khác chặn điều chuyển. Chi nhánh đích thiếu/tạm nghỉ làm rollback cả trường gửi kèm. |
| 6 | PATCH trùng dữ liệu hoặc ID ngoài phạm vi | PASS. Lỗi unique SĐT/email rollback toàn bộ các trường gửi. Cả hai PATCH trả `404` cho ID thiếu hoặc ID fixture chủ chuỗi/khách. |
| 7 | PATCH khóa/mở và JWT | PASS. Gửi lặp cùng cờ giữ trạng thái. Khi khóa, đăng nhập và JWT đã cấp bị chặn. JWT cũ còn hạn được chấp nhận lại sau mở khóa. Ca mở chặn khóa, lịch sử và tài khoản fixture khác giữ nguyên. |
| 8 | Hai POST cạnh tranh SĐT | PASS. Một `201`, một `409 SDT_DA_TON_TAI`, đúng một dòng. |
| 9 | Hai POST cạnh tranh email | PASS. Một `201`, một `409 EMAIL_DA_TON_TAI` với hai SĐT khác nhau, đúng một dòng theo email. |
| 10 | Hai PATCH cùng người, khác trường | PASS. Quan sát cả hai phiên chờ khóa, sau commit tên và email đều được lưu. |
| 11 | PATCH khóa chờ giao dịch tạo ca commit | PASS. PostgreSQL ghi nhận PATCH chờ. Sau commit, PATCH thấy ca mới và trả `409 NHAN_VIEN_DANG_CO_CA_MO`. |
| 12 | PATCH điều chuyển chờ giao dịch tạo ca commit | PASS. PostgreSQL ghi nhận PATCH chờ. Sau commit, PATCH trả cùng mã `409` và chi nhánh giữ nguyên. |
| 13 | PATCH điều chuyển chờ giao dịch tạo ca rollback | PASS. Sau khi ghi nhận chờ khóa và rollback, PATCH trả `200`, chi nhánh đổi và không còn ca mở. |
| 14 | Chi nhánh commit tạm nghỉ trước khi POST lấy `FOR SHARE` | PASS. POST chờ đúng điểm lấy khóa. Sau commit, POST trả `409 CHI_NHANH_TAM_NGHI` và không INSERT. |
| 15 | POST giữ `FOR SHARE` trước UPDATE chi nhánh | PASS. POST chờ ở unique constraint trong khi UPDATE chi nhánh chờ chính POST. Giao dịch giữ unique rollback, POST trả `201` rồi UPDATE commit. |

Oracle GET đọc riêng người dùng, chi nhánh và ca trong transaction `REPEATABLE READ READ ONLY`, sau đó ghép và đếm `DA_DONG` trong JavaScript. Ca unique và rollback kiểm tra trực tiếp số dòng hoặc trạng thái bản ghi sau HTTP. Các ca chờ khóa dùng `pg_stat_activity` và `pg_blocking_pids()` trước khi giải phóng giao dịch giữ khóa. [Oracle GET](../../../backend/test/employees.integration.test.js#L59) · [Quan sát phiên chờ](../../../backend/test/support/employeeIntegration.js#L211)

Ca 11–13 gọi PATCH nhân viên thật và dùng **transaction SQL fixture mô phỏng phía P1**. Endpoint mở ca thật chưa được gọi trong các ca này. Nghiệm thu tranh chấp giữa hai endpoint thật cần thực hiện sau khi P1 áp dụng cùng giao thức khóa và nhóm duyệt cách xác nhận ngữ cảnh chi nhánh.

## Snapshot và cleanup

So sánh snapshot sắp xếp theo ID trong transaction chỉ đọc. Kết quả lượt xác nhận cuối ghi số dòng và trạng thái SHA-256 trùng nhau.

| Bảng | Trước | Sau | SHA-256 |
| --- | ---: | ---: | --- |
| `nguoi_dung` | 6 | 6 | Trùng |
| `chi_nhanh` | 3 | 3 | Trùng |
| `ca_lam` | 45 | 45 | Trùng |
| `don_hang` | 66 | 66 | Trùng |
| `ma_giam_gia` | 3 | 3 | Trùng |

Sau cleanup còn **0 fixture người dùng, 0 fixture chi nhánh, 0 fixture ca làm**. Suite chặn DB work mới khi đóng HTTP, chờ truy vấn đang chạy và xóa fixture theo dấu nhận diện cùng ID hoặc giá trị đã giữ chỗ. Xóa ca trước tài khoản và chi nhánh. [Cleanup và kiểm tra snapshot](../../../backend/test/support/employeeIntegration.js#L234)

- Sequence nằm ngoài snapshot và có thể tăng sau INSERT hoặc rollback. Suite giữ nguyên sequence sau lượt chạy.
- Cleanup phụ thuộc hook kết thúc tiến trình. Nếu tiến trình bị cưỡng chế tắt trước hook, fixture có thể còn lại và cần xác minh theo dấu nhận diện của lượt chạy trước khi dọn.
- Snapshot chỉ bao phủ năm bảng liệt kê. Kết luận bảo toàn dữ liệu dựa trên năm bảng đó.
- Đầu ra lượt chạy ghi tổng số ca, kết quả từng ca, quan sát chờ khóa, số dòng, cờ SHA-256 trùng và số fixture còn lại. Giá trị SHA-256 cụ thể, cặp PID, snapshot thô và payload chứa thông tin xác thực không được lưu làm bằng chứng bàn giao.
