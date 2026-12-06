# W13-P4 · Bàn giao Backend nhân viên cho P2

Bốn API quản trị nhân viên đã qua review và QA PostgreSQL local trên nhánh `feat/p4-week13-employee`, baseline `005b2b0`. Phiên bản này chưa merge vào `main` hoặc deploy lên Render. Dùng mục 10 làm hợp đồng tích hợp. [API contract](../api-contract.md#10-api-quản-trị-nhân-viên-tuần-13) · [Bằng chứng nghiệm thu](evidence/W13-P4-employee-api.md)

## Endpoint và DTO

Cả bốn API yêu cầu `Authorization: Bearer <token>` của `CHU_CHUOI`. Nhân viên trong module là `QUAN_LY`. Giữ ba vai trò hiện hành và chỉ gửi các trường đã định nghĩa trong contract.

| Method và đường dẫn | Request | Thành công |
| --- | --- | --- |
| `GET /api/nguoi-dung` | Không có body hoặc tham số lọc/phân trang. | `200` với mảng nhân viên trực tiếp, ID giảm dần, gồm tài khoản bị khóa. Rỗng trả `[]`. |
| `POST /api/nguoi-dung` | Bắt buộc `ho_ten`, `sdt`, `mat_khau`, `chi_nhanh_id`. `email` tùy chọn và có thể là `null`. | `201` với đối tượng nhân viên trực tiếp, `so_ca_da_lam = 0`. |
| `PATCH /api/nguoi-dung/:id` | Ít nhất một trong `ho_ten`, `sdt`, `email`, `chi_nhanh_id`. Trường bỏ qua giữ nguyên. | `200` với đối tượng nhân viên sau cập nhật. |
| `PATCH /api/nguoi-dung/:id/khoa` | Một trường `bi_khoa`, boolean JSON `true` để khóa hoặc `false` để mở khóa. | `200` với đối tượng nhân viên sau thao tác. Gửi lặp cùng giá trị giữ nguyên cờ. |

| Trường response | Kiểu và ý nghĩa |
| --- | --- |
| `id`, `chi_nhanh_id` | Số nguyên dương trong miền số nguyên an toàn của JavaScript. Dùng `long` hoặc `Long` trong DTO Android. |
| `ho_ten`, `sdt`, `chi_nhanh_ten` | Chuỗi. Giữ số điện thoại dạng chuỗi để giữ chữ số `0` đầu. Tên chi nhánh phản ánh phân công hiện tại. |
| `email` | Chuỗi hoặc `null`. POST bỏ trường thì lưu `null`. PATCH bỏ trường thì giữ nguyên, gửi `null` thì xóa giá trị hiện tại. |
| `vai_tro`, `bi_khoa` | Chuỗi `QUAN_LY` và boolean. Vai trò chỉ đọc trong module. |
| `so_ca_da_lam` | Số nguyên không âm. Đếm ca `DA_DONG` theo nhân viên, kể cả ở chi nhánh cũ. Chưa có ca đóng trả `0`. |
| `tao_luc` | Chuỗi thời gian ISO-8601 UTC do server ghi. |

Response chứa đúng 10 trường trên. Mật khẩu chỉ có trong request tạo mới. Với nút xóa email, kiểm tra JSON thực tế qua Retrofit/Gson có `"email": null`. Khi người dùng không đụng vào email, bỏ trường khỏi body PATCH. Khi sửa, giữ nguyên chữ hoa/thường. [Validation và response](../api-contract.md#102-kiểu-dữ-liệu-và-validation)

## Trạng thái UI và lỗi

- Danh sách hiển thị trạng thái tải, rỗng, dữ liệu và lỗi có thể thử lại. Dùng `bi_khoa` từ response làm trạng thái hiển thị. Khi thao tác thành công, cập nhật dòng theo đối tượng server trả về.
- Form tạo bắt buộc chỉ định một chi nhánh đang hoạt động. Khi chỉnh sửa, giữ được liên kết chi nhánh hiện tại nếu chi nhánh đó đã tạm nghỉ. Chỉ cho chọn chi nhánh đang hoạt động khi điều chuyển. Khi có ca mở, quản lý vẫn có thể được sửa thông tin cá nhân nếu giữ nguyên chi nhánh.
- Khi khóa hoặc điều chuyển nhận `409 NHAN_VIEN_DANG_CO_CA_MO`, giữ trạng thái server đang hiển thị và báo cần xử lý ca mở trước. Giữ thông tin form đã nhập để người dùng có thể tiếp tục sau đó.

| HTTP / `error.code` | Xử lý UI |
| --- | --- |
| `400 VALIDATION` | Giữ form, hiển thị lỗi dữ liệu và kiểm tra đúng các trường, kiểu hoặc cách serialize. |
| `401 UNAUTHORIZED` | Xử lý hết phiên theo luồng xác thực hiện hành. |
| `403 FORBIDDEN` | Báo thiếu quyền và giữ phiên đăng nhập. |
| `403 TAI_KHOAN_BI_KHOA` | Xóa token cục bộ và điều hướng về màn hình đăng nhập. Android áp dụng hành vi này theo `error.code`. |
| `404 NOT_FOUND` | Mục tiêu thiếu hoặc ngoài phạm vi nhân viên. Làm mới danh sách. |
| `404 CHI_NHANH_KHONG_TON_TAI` | Báo chi nhánh không còn hợp lệ và tải lại nguồn chi nhánh đã được xác nhận. |
| `409 SDT_DA_TON_TAI`, `EMAIL_DA_TON_TAI` | Gắn lỗi vào trường tương ứng. Tính duy nhất áp dụng trên toàn bộ tài khoản. |
| `409 CHI_NHANH_TAM_NGHI` | Báo chi nhánh đã tạm nghỉ và yêu cầu chọn đích hợp lệ. |
| `409 NHAN_VIEN_DANG_CO_CA_MO` | Báo lý do chặn khóa hoặc điều chuyển. |
| `413 VALIDATION`, `415 VALIDATION` | Kiểm tra kích thước body, charset hoặc content encoding. |
| `500 INTERNAL`, `CAU_HINH_SAI` | Hiển thị lỗi hệ thống và giữ dữ liệu form. |

Lỗi dùng envelope `{"error":{"code":"…","message":"…"}}`. Interceptor Android hiện xử lý tự đăng xuất khi gặp `401` có token. P2 bổ sung xử lý `403 TAI_KHOAN_BI_KHOA` và giữ hành vi `403 FORBIDDEN` theo ngữ cảnh. Backend đọc trạng thái khóa ở mỗi request xác thực. JWT cũ còn hiệu lực có thể được chấp nhận lại sau mở khóa. [Mã lỗi](../api-contract.md#107-http-status-và-mã-lỗi) · [Interceptor Android](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiClient.java#L65)

## Nguồn chi nhánh cần xác nhận

Ở revision kiểm tra, hộp chọn chi nhánh trong `MainActivity` đọc `branch_names` và `branch_ids` từ resource. Các route chi nhánh/bàn hiện có nhận ID chi nhánh để quản lý bàn. Danh sách mount ở backend chưa xác nhận một API danh sách chi nhánh phù hợp cho form nhân viên. P2 cần đối chiếu source hoặc PR đang phụ trách để chốt nguồn có ID, tên và trạng thái hoạt động. `chi_nhanh_ten` trong response nhân viên chỉ đủ hiển thị chi nhánh đã gán. Giữ contract nhân viên và trao đổi trước nếu cần hợp đồng dùng chung mới. [Chọn chi nhánh Android](../../admin-android/app/src/main/java/com/nhom36/cafeadmin/MainActivity.java#L203) · [Route bàn](../../backend/src/routes/boards.js#L7) · [Các router backend](../../backend/src/app.js#L8)

## Việc liên module và backlog

| Trạng thái | Việc cần làm |
| --- | --- |
| Bắt buộc, P1 | Đưa mở ca vào transaction, khóa dòng `nguoi_dung` trước khi kiểm tra hoặc ghi ca và đọc lại trạng thái khóa, vai trò, chi nhánh sau khi lấy khóa. |
| Bắt buộc, P1 và P2 | Chốt cách request mở ca mang ngữ cảnh chi nhánh mà quản lý đã xác nhận, mã lỗi khi ngữ cảnh cũ và cách tải lại trên Android. Có đề xuất gửi ID chi nhánh đang hiển thị để đối chiếu, nhưng request/response chính thức vẫn chờ PM và BA/PO duyệt. Phối hợp cập nhật contract mở ca rồi nối Android theo hợp đồng đã duyệt. |
| Bắt buộc, P1 và P4 | Kiểm thử tích hợp endpoint mở ca thật và PATCH khóa/điều chuyển thật sau khi áp dụng giao thức chung. Bao phủ cả hai thứ tự lấy khóa, commit/rollback và ngữ cảnh cũ. Evidence hiện có dùng SQL fixture mô phỏng phía mở ca. |
| Tạm hoãn, ưu tiên thấp | Chuẩn hóa email toàn hệ thống. Module giữ so sánh theo schema hiện hành và có thể lưu hai giá trị chỉ khác hoa/thường. |
| Ngoài phạm vi | Thu hồi JWT vĩnh viễn sau khi khóa tài khoản. Giữ cơ chế JWT hiện hành. |

P2 có thể tích hợp bốn endpoint nhân viên theo mục 10 trong khi chờ thống nhất contract mở ca. [Giao thức khóa](../api-contract.md#108-giao-thức-đồng-thời-giữa-p4-và-p1) · [Luồng mở ca hiện tại](../../backend/src/controllers/caLamController.js#L92)
