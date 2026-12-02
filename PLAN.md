# Kế hoạch triển khai đồ án INT4211 – Nhóm 36

**Đề tài 1:** Hệ thống quản lý chuỗi quán cà phê – trà sữa.

**Học kỳ:** HK261.

**Thời gian:** Tuần 8 – Tuần 15.

**Phiên bản:** Bổ sung và cập nhật tại checkpoint tuần 11.

## 1. Mục tiêu và phạm vi

Xây dựng hệ thống quản lý chuỗi quán cà phê – trà sữa
từ 3–10 chi nhánh tại TP.HCM, gồm:

- Backend REST API dùng chung.
- Cơ sở dữ liệu PostgreSQL trên Supabase.
- App Admin Android (Java/XML).
- App Client Flutter (Dart).

Kế thừa phạm vi nghiệp vụ và thiết kế đã trình bày
trong hồ sơ checkpoint tuần 9.

Không mở rộng tính năng ngoài phạm vi đề tài.

## 2. Nguyên tắc kỹ thuật

- Backend là nguồn dữ liệu nghiệp vụ chính.
- Giá trị đơn hàng phải do server tính toán.
- Tiền được biểu diễn bằng số nguyên, đơn vị VNĐ.
- Sử dụng JWT, bcrypt và phân quyền theo vai trò.
- Kiểm tra quyền truy cập theo chi nhánh.
- Sử dụng transaction cho nghiệp vụ tạo đơn hàng.
- Lưu snapshot tên món, giá và phụ thu tại thời điểm đặt.
- Không commit thông tin xác thực hoặc file `.env`.
- Hai ứng dụng sử dụng chung hợp đồng API.

## 3. Thiết kế cơ sở dữ liệu

Thiết kế hiện hành gồm 19 bảng và 30 khai báo
khóa ngoại trong schema SQL.

### Nhóm vận hành (5 bảng)

- chi_nhanh
- nguoi_dung
- ban
- ca_lam
- ma_giam_gia

### Nhóm thực đơn (8 bảng)

- nhom_mon
- mon
- mon_chi_nhanh
- nhom_tuy_chon
- tuy_chon
- mon_tuy_chon
- topping
- mon_topping

### Nhóm giao dịch (6 bảng)

- don_hang
- chi_tiet_don
- chi_tiet_don_tuy_chon
- danh_gia
- lich_su_diem
- don_hang_log

Tham chiếu:

- `backend/db/schema.sql`
- `backend/db/seed.sql`
- [Thiết kế CSDL](docs/database.md)
- [Hồ sơ tuần 9](docs/week9/final.pdf)

## 4. Phân công thành viên

| Mã  | Thành viên          | Phụ trách chính                         |
| --- | ------------------- | --------------------------------------- |
| P1  | Huỳnh Anh Tuấn      | Backend core + CSDL                     |
| P2  | Huỳnh Dương Gia Huy | App Admin Android                       |
| P3  | Phạm Quang Huy      | App Client Flutter                      |
| P4  | Nguyễn Tuấn Thành   | Backend nghiệp vụ + báo cáo + QA/Deploy |

Chi tiết nhiệm vụ và tỷ lệ dự kiến:
[Bảng phân công](phan-cong.md).

Phân công nhiệm vụ không đồng nghĩa với xác nhận
khối lượng công việc thực tế đã hoàn thành.

## 5. Kế hoạch theo tuần

| Tuần | Mục tiêu                                                     |
| ---- | ------------------------------------------------------------ |
| 8    | Đăng ký đề tài, khởi tạo repository và dự án                 |
| 9    | Chốt phân tích, Use Case, ERD và phân công dự kiến           |
| 10   | Triển khai API cơ bản, xây dựng màn hình ứng dụng            |
| 11   | Backend trực tuyến, ít nhất 3 API thật và 2 màn hình mỗi app |
| 12   | Tiếp tục hoàn thiện các nghiệp vụ chính                      |
| 13   | Hoàn thiện bản chạy được và kiểm thử liên thông              |
| 14   | Feature freeze, sửa lỗi, kiểm thử, báo cáo và video          |
| 15   | Hoàn thiện hồ sơ và bảo vệ đồ án                             |

Lịch phân công chi tiết từng thành viên được duy trì
tại `phan-cong.md`.

## 6. Checkpoint tuần 9

Trạng thái: Đã nộp hồ sơ phân tích.

Nội dung kế thừa:

- Phạm vi và yêu cầu hệ thống.
- Sơ đồ Use Case và đặc tả nghiệp vụ.
- Thiết kế CSDL và ERD.
- Thiết kế transaction.
- Phân công và kế hoạch dự kiến.

Bản PDF tuần 9 được giữ nguyên tại `docs/week9/final.pdf`.

## 7. Checkpoint tuần 11

Ngày kiểm thử: 29/11/2026.

### Backend và CSDL

- [x] Kiểm tra schema 19 bảng, 30 khai báo khóa ngoại.
- [x] Xác minh dữ liệu demo trên Supabase.
- [x] Backend local kết nối CSDL thành công.
- [x] Backend tests: 70/70 PASS.
- [x] Triển khai Backend trên Render.
- [x] Kiểm thử 4 API trực tuyến.

### App Admin Android

- [x] Build APK Debug.
- [x] Cài đặt trên máy ảo Android.
- [x] Đăng nhập qua Backend Render.
- [x] Hiển thị đúng vai trò quản lý.
- [x] Hiển thị thực đơn từ backend.

### App Client Flutter

- [x] Build APK Debug.
- [x] Cài đặt trên máy ảo Android.
- [x] Hiển thị thực đơn, giá và hình ảnh.
- [x] Nhập mã QR bàn thủ công.
- [x] Xác thực bàn qua Backend Render.

### Bàn giao checkpoint

- [x] Hoàn thiện tài liệu tuần 11.
- [x] Đồng bộ Postman collection.
- [x] Kiểm thử Newman: 4 requests, 10/10 assertions PASS.
- [x] Kiểm tra API từ iPhone qua mạng 5G.
- [x] Lưu 9 minh chứng kiểm thử.
- [x] Chuẩn bị APK demo cho hai ứng dụng.
- [x] Hoàn thành báo cáo bổ sung DOCX và PDF.
- [x] Rà soát bảo mật sơ bộ minh chứng.
- [ ] Xác minh và xử lý thông tin xác thực cũ cùng P1.
- [ ] Chuẩn bị Pull Request vào main.

### Hồ sơ tuần 11

- [Báo cáo PDF](docs/week11/checkpoint-week11.pdf)
- [Báo cáo Word](docs/week11/checkpoint-week11.docx)
- [Minh chứng kiểm thử](docs/week11/evidence/)

Bản tích hợp tuần 11 được xây dựng dựa trên
source code PR #7 của P1.

P4 thực hiện tích hợp, triển khai và kiểm thử
backend cùng hai ứng dụng.

## 8. API đã kiểm thử trực tuyến

Base URL:

https://nhom-36-laptrinhdidong-backend-api.onrender.com

| Method | Endpoint                 | Kết quả |
| ------ | ------------------------ | ------- |
| GET    | /health                  | PASS    |
| POST   | /api/auth/dang-nhap      | PASS    |
| GET    | /api/menu?chi_nhanh_id=1 | PASS    |
| GET    | /api/ban/:maQr           | PASS    |

Mã QR bàn sử dụng chuỗi hex 32 ký tự.

Hợp đồng API chi tiết được duy trì tại
`docs/api-contract.md`.

## 9. Kế hoạch tuần 12–13

### P1 – Backend core và CSDL

- Hoàn thiện và kiểm tra nghiệp vụ tạo đơn.
- Kiểm tra engine tính tiền và transaction.
- Hoàn thiện trạng thái đơn, bàn/QR và ca làm.
- Kiểm tra đánh giá và tích điểm.

### P2 – App Admin Android

- Hoàn thiện quản lý thực đơn.
- Quản lý và cập nhật trạng thái đơn.
- Polling và âm báo đơn mới.
- Quản lý bàn, QR, mở ca và chốt ca.

### P3 – App Client Flutter

- Hoàn thiện quét QR bằng camera.
- Tuỳ chọn món và giỏ hàng.
- Đặt đơn qua API thật.
- Theo dõi trạng thái đơn.
- Tài khoản, lịch sử, đánh giá và tích điểm.

### P4 – Backend nghiệp vụ và QA/Deploy

- Hoàn thiện API báo cáo.
- Hoàn thiện API khuyến mãi và nhân viên.
- Hoàn thiện các màn hình Admin tương ứng.
- Kiểm tra dữ liệu demo phục vụ báo cáo.
- Kiểm thử API và tích hợp giữa các thành phần.

Các nhiệm vụ trên cần đối chiếu với source code hiện có
trước khi triển khai để tránh viết lại chức năng đã có.

## 10. Kiểm thử nghiệp vụ trước khi bảo vệ

- [ ] Client sửa giá gửi lên nhưng server vẫn tính đúng.
- [ ] Từ chối món không bán tại chi nhánh.
- [ ] Từ chối tuỳ chọn không thuộc món.
- [ ] Từ chối số lượng không hợp lệ.
- [ ] Kiểm tra mã giảm giá hết hạn hoặc hết lượt.
- [ ] Tổng tiền không được âm.
- [ ] Từ chối chuyển trạng thái đơn không hợp lệ.
- [ ] Quản lý không truy cập trái phép chi nhánh khác.
- [ ] Đơn hủy không được tính vào doanh thu chốt ca.
- [ ] Kiểm tra xác thực và xử lý lỗi đăng nhập.
- [ ] Kiểm thử luồng đặt đơn liên thông hai ứng dụng.

Checklist này cần được nghiệm thu riêng.
Kết quả 70/70 backend tests tại tuần 11 không đồng nghĩa
với việc toàn bộ các kịch bản trên đã được nghiệm thu.

## 11. Hạn chế và lưu ý kỹ thuật

- Chưa nghiệm thu toàn bộ nghiệp vụ end-to-end.
- Quét QR bằng camera chưa được kiểm thử.
- Android Gradle Plugin còn cảnh báo tương thích SDK.
- Backend còn cảnh báo dependency cần rà soát.
- Cần tiếp tục kiểm tra bảo mật và phân quyền.
- Render Free có thể khởi động chậm sau thời gian không hoạt động.
- Không sử dụng dữ liệu demo làm dữ liệu kinh doanh thực tế.

## 12. Quy trình quản lý mã nguồn

- Mỗi thành viên sử dụng tài khoản GitHub riêng.
- Làm việc trên nhánh riêng.
- Merge main thông qua Pull Request.
- Review và kiểm thử trước khi merge.
- Không commit APK, build cache hoặc thông tin xác thực.
- Bảo toàn tài liệu của các checkpoint trước.
- Cập nhật tài liệu khi thay đổi thiết kế hoặc API.
