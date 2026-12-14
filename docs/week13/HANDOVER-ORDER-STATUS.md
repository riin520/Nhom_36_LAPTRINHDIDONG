# 04.06 — Bàn giao Backend đơn hàng cho P2 và P3

**HTTP/contract PASS trên QA local của Round 1.** Android/Flutter runtime, polling trên thiết bị, âm báo và giao diện đều **NOT RUN**. E2E thiết bị thật thuộc giai đoạn 8. Backend trong gói này chờ BA/PO review và Round 2. [Contract §15](../api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25) · [Evidence Round 1](evidence/W13-FINAL-04-order-status.md#w13-final-04--round-12-runtime-qa-và-backend-handover)

| Endpoint | Request | Auth | Response | Error | Lưu ý DTO | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| `GET /api/don-hang` | `chi_nhanh_id, trang_thai, tu, den, limit, offset` đều tùy chọn | CHU_CHUOI toàn chuỗi, QUAN_LY theo DB hiện hành | 200 `{don_hang,tong,limit,offset}` | 400 VALIDATION, 401, 403, 500 | Sort `tao_luc DESC,id DESC`. Header và `mon` snapshot. `tong` đếm trước phân trang. | PG20-01/02, PG22-02/03/07, COMPAT-04.06 |
| `GET /api/don-hang/:id` | ID dương safe integer | CHU_CHUOI, QUAN_LY đúng chi nhánh, KHACH chính chủ | 200 đơn kèm `chi_tiet` | 400, 401, 403, 404, 500 | Snapshot tên, tiền, tùy chọn, topping. ID và tiền JSON number trong miền an toàn. Giữ FK nullable và số 0. | PG19-06, PG21-01, PG22-02/04/05/06, COMPAT-04.06 |
| `POST /api/don-hang/tam-tinh` | `ban_id, mon, ma_giam_gia?` | Public | 200 chi tiết giá và tổng tiền | 400 hợp đồng giỏ/giá/mã, 409 chi nhánh, 500 | Chỉ gửi lựa chọn. Giá server là nguồn chính thức. | PG18X-06 |
| `POST /api/don-hang` | Giỏ, `ma_client`, `phuong_thuc_tt`, ghi chú tùy chọn | Guest hoặc JWT KHACH | 201. Replay cùng yêu cầu trả 200, sáu trường | 400, 401, 403, 409 theo §14, 500 | Sinh và lưu UUID một lần cho yêu cầu đặt. Dùng cùng UUID và payload khi retry. | PG18X-06, REG-CREATE-01 |
| `GET /api/don-hang/ma-client/:maClient` | UUID của đơn guest | Public | 200 chi tiết guest kèm `ma_client` | 400, 404 chung với member hoặc UUID vắng mặt, 500 | Capability bí mật. Chỉ dùng với đơn guest, tránh ghi log hoặc chia sẻ. | PG19-01/04/05, PG22-04/05 |
| `POST /api/don-hang/ma-client/:maClient/huy` | UUID guest, `{ly_do_huy}` | Public | 200 sáu trường khi CHO_PHA | 400 VALIDATION hoặc TRANSITION_KHONG_HOP_LE, 404, 409, 500 | Lý do trim, tối đa 255 code point. Actor log NULL. | PG19-02/03/04/05/07, PG24-01, PGF-06–08 |
| `PATCH /api/don-hang/:id/trang-thai` | `trang_thai`, bắt buộc `ly_do_huy` khi HUY | Staff đúng phạm vi. KHACH chính chủ chỉ hủy CHO_PHA | 200 sáu trường | 400, 401, 403, 404, 409 terminal, 500 | Sáu trường `id,ma_don,trang_thai,tong_tien_hang,tien_giam,thanh_tien`. Sau 409 đọc lại detail và queue. | PG19-06, PG21-01/02, PG23–PG25, COMPAT-04.06 |

## P2 · Android

- Dùng `GET /api/don-hang` cho polling hàng đợi theo contract hiện hành. Theo dõi các `id` đã thấy trong cùng phạm vi lọc. Khởi tạo tập đã thấy khi tải lần đầu, chỉ báo một lần khi gặp ID mới trong các lượt poll thành công. Dữ liệu trang mới hoặc thay đổi bộ lọc cần xử lý riêng trong app. Dùng ID nguyên an toàn và kiểu `long` phù hợp DTO.
- Authenticated DTO không chứa `ma_client`. Lấy detail bằng ID khi mở đơn. Tiền, tên món, tùy chọn và topping từ snapshot Backend.
- Sau 409 `DON_DA_KET_THUC`, đọc lại detail và queue. 403 `FORBIDDEN` biểu thị sai quyền hoặc phạm vi. Xử lý `TAI_KHOAN_BI_KHOA` theo auth hiện hành. Luồng âm báo một lần và việc polling trên thiết bị chưa được chạy.

## P3 · Flutter

- Tạo đơn với UUID đã lưu cho lần đặt. Sử dụng response sáu trường và tiền Backend. Sau 201 hoặc replay 200, guest mở màn theo UUID, thành viên mở theo ID với JWT. Tách các đường dẫn ngay khi chọn kiểu phiên.
- Guest hủy qua UUID khi CHO_PHA. Thành viên hủy đơn của mình từ CHO_PHA qua PATCH ID. Sau 409 đọc lại trạng thái. Xử lý 400 dữ liệu/transition, 401 auth, 403 quyền, 404 vắng mặt hoặc capability không được cấp và 409 conflict độc lập.
- Kiểm tại thiết bị ở giai đoạn 8 gồm retry khi mạng gián đoạn, polling sau khi đặt, hoàn tất/hủy và các trạng thái UI.

## Postman local

[Collection đọc](../../postman/week13-order-status-read.postman_collection.json) chứa năm GET. [Collection ghi fixture](../../postman/week13-order-status-write.postman_collection.json) chứa hai lệnh chuyển trạng thái staff, một ca 409, hủy member và hủy guest. Biến môi trường mặc định rỗng. Collection ghi yêu cầu loopback và khóa request đã đăng ký bởi adapter fixture. Round 1 thực thi hành vi ghi qua suite Runtime QA. Chạy trực tiếp collection ghi từ Postman ở trạng thái **NOT RUN** vì adapter hiện chỉ đăng ký request nội bộ. Không dùng URL backend thường để thử thao tác ghi.

## CC–KT

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng Round 1 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Oracle SQL riêng kiểm DTO, log, điểm, chốt ca và 50 mục acceptance. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Khóa worker, kiểm FK, rollback và so đủ 19 bảng trước và sau COMMIT cleanup. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. C19 kiểm 404 chung, guard ghim danh tính cluster và artifact loại credential/capability. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Kiểm vai trò, chi nhánh hiện hành, hai role QA và quyền SELECT danh_gia duy nhất. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Đối chiếu DTO xác thực không có UUID, và phạm vi snapshot theo hợp đồng. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. PostgreSQL thật kiểm state machine, tiền sau giảm, điểm và giao thoa C18. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ manifest lịch sử, ma trận 50 mục và đối chiếu 1.040 định danh test cũ. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Bàn giao HTTP/contract P2/P3, giữ consumer và phân công hiện tại. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Đối chiếu C18–C25, INT4211 C.3, UC-01/03/04 và evidence QA. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Chỉ thay adapter/test, quyền đọc QA, Postman và tài liệu theo phạm vi PM. |

| Mã | Định nghĩa lịch sử | Áp dụng Round 1 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Kế thừa nguyên trạng production source, schema/seed và guard lịch sử 04.04. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Thêm Runtime QA, oracle, hồi quy và bằng chứng tương thích Backend. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Không áp dụng. Lượt chạy không ghi nhận lỗi source sản phẩm cần sửa. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không áp dụng. Hành vi C18–C25 hiện hành đã được kiểm. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không áp dụng. Phạm vi Round 1 tập trung kiểm thử và bàn giao. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không áp dụng. Không có chức năng nghiệp vụ mới. |
