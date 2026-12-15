# REST API – Nhóm 36

**Đề tài:** Hệ thống quản lý chuỗi quán cà phê – trà sữa.

**Phiên bản:** Checkpoint tuần 11.

## 1. Base URL

Local development:

http://localhost:3000

Android Emulator (backend local):

http://10.0.2.2:3000

Backend triển khai trên Render:

https://nhom-36-laptrinhdidong-backend-api.onrender.com

## 2. Quy ước chung

- Định dạng dữ liệu: JSON.
- Content-Type: application/json.
- Xác thực: Authorization: Bearer <token>.
- Tiền tệ: VNĐ, sử dụng số nguyên.
- Giá trị đơn hàng do backend tính toán.
- Phản hồi lỗi có cấu trúc error gồm code và message.

## 3. API đã nghiệm thu tại tuần 11

| Method | Endpoint                   | Chức năng                | Kết quả |
| ------ | -------------------------- | ------------------------ | ------- |
| GET    | `/health`                  | Kiểm tra backend và CSDL | PASS    |
| POST   | `/api/auth/dang-nhap`      | Đăng nhập                | PASS    |
| GET    | `/api/menu?chi_nhanh_id=1` | Lấy thực đơn chi nhánh   | PASS    |
| GET    | `/api/ban/:maQr`           | Xác thực mã QR bàn       | PASS    |

Ngày kiểm thử: 29/11/2026.

### 3.1. Health check

GET /health

Response:

```json
{
  "status": "ok",
  "db": true
}
```

### 3.2. Đăng nhập

POST /api/auth/dang-nhap

Request body:

```json
{
  "sdt": "<SO_DIEN_THOAI_TEST>",
  "mat_khau": "<MAT_KHAU_TEST>"
}
```

Các trường phản hồi chính:

- token
- vai_tro
- chi_nhanh_id
- ho_ten

Vai trò người dùng:

- CHU_CHUOI
- QUAN_LY
- PHUC_VU
- PHA_CHE
- KHACH

### 3.3. Lấy thực đơn

GET /api/menu?chi_nhanh_id=1

Các trường phản hồi chính:

- chi_nhanh: thông tin chi nhánh.
- nhom: danh sách nhóm món.
- mon: danh sách món trong từng nhóm.

Dữ liệu món bao gồm tên, mô tả, giá, URL ảnh,
trạng thái hết hàng, tuỳ chọn và topping.

### 3.4. Xác thực mã QR bàn

GET /api/ban/:maQr

Mã QR bàn là chuỗi hex gồm 32 ký tự.

Ví dụ phản hồi khi xác thực Bàn 01:

```json
{
  "id": 1,
  "chi_nhanh_id": 1,
  "ten_ban": "Bàn 01",
  "dang_dung": true,
  "dang_hoat_dong": true,
  "co_ca_mo": true
}
```

## 4. Kiểm thử

Postman collection:

[postman_collection.json](postman_collection.json)

Backend automated tests:

```cmd
cd backend
npm test
```

Kết quả tại checkpoint tuần 11: 70/70 tests PASS.

## 5. Phạm vi nghiệm thu

Tài liệu này chỉ liệt kê các API đã được kiểm thử
trực tuyến tại checkpoint tuần 11.

Các API nghiệp vụ khác có thể đã được triển khai
nhưng chưa được nghiệm thu đầy đủ.

Không sử dụng kết quả trên để xác nhận toàn bộ
nghiệp vụ của hệ thống đã hoàn thành.

## 6. Tài liệu liên quan

- [Hợp đồng API](docs/api-contract.md)
- [Thiết kế CSDL](docs/database.md)
- [Hướng dẫn triển khai](docs/DEPLOY.md)
- [Kế hoạch dự án](PLAN.md)

## 4. API quản trị (tuần 12)

Báo cáo (tổng quan, doanh thu theo giờ VN), ca làm (mở/chốt/lịch sử), mã giảm giá (CRUD), nhân viên, chi nhánh, bàn: xem `docs/api-admin.md`. Bộ Postman chỉ đọc: `postman_admin_collection.json`.
