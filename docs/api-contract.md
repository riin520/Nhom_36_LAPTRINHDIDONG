# Hợp đồng API – Nhóm 36

**Môn:** INT4211 – Lập trình trên các thiết bị di động.

**Đề tài:** Hệ thống quản lý chuỗi quán cà phê – trà sữa.

**Phiên bản:** v1.1 – Checkpoint tuần 11.

Tài liệu là hợp đồng tích hợp giữa Backend (P1, P4),
App Admin Android (P2) và App Client Flutter (P3).

Kế thừa thiết kế nghiệp vụ tuần 9 và cập nhật theo
kết quả triển khai thực tế tại tuần 11.

## 1. Base URL

| Môi trường       | Base URL                                                  |
| ---------------- | --------------------------------------------------------- |
| Local            | `http://localhost:3000`                                   |
| Android Emulator | `http://10.0.2.2:3000`                                    |
| Render           | `https://nhom-36-laptrinhdidong-backend-api.onrender.com` |

Base URL không bao gồm tiền tố `/api`.

## 2. Quy ước chung

- Giao tiếp qua REST API.
- Dữ liệu request và response sử dụng JSON.
- Content-Type: application/json.
- Endpoint cần xác thực sử dụng Authorization: Bearer token.
- Tiền tệ là VNĐ, sử dụng số nguyên.
- Backend chịu trách nhiệm kiểm tra dữ liệu và tính tiền.
- Client không quyết định giá trị cuối cùng của đơn hàng.

### 2.1. Vai trò

| Vai trò        | Quyền hạn theo thiết kế          |
| -------------- | -------------------------------- |
| CHU_CHUOI      | Quản trị toàn chuỗi              |
| QUAN_LY        | Quản lý chi nhánh được phân công |
| PHUC_VU        | Nhân viên phục vụ của một chi nhánh: xem đơn, giao món, hủy đơn |
| PHA_CHE        | Nhân viên pha chế của một chi nhánh: xem đơn, nhận pha, pha xong |
| KHACH          | Chức năng dành cho khách hàng    |
| Khách vãng lai | Sử dụng các API công khai        |

### 2.2. Cấu trúc lỗi

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Thông báo lỗi"
  }
}
```

### 2.3. HTTP status

| Status | Ý nghĩa                              |
| ------ | ------------------------------------ |
| 200    | Thành công                           |
| 201    | Tạo tài nguyên thành công            |
| 400    | Request không hợp lệ                 |
| 401    | Chưa xác thực hoặc xác thực thất bại |
| 403    | Không có quyền truy cập              |
| 404    | Không tìm thấy tài nguyên            |
| 409    | Xung đột trạng thái hoặc dữ liệu     |
| 500    | Lỗi máy chủ                          |

Đây là quy ước chung. Mã lỗi cụ thể của từng nghiệp vụ
cần được đối chiếu với source code và kiểm thử riêng.

## 3. API đã nghiệm thu tuần 11

### 3.1. Kiểm tra backend và CSDL

- Method: GET
- Endpoint: `/health`
- Authentication: Không yêu cầu.

Response thành công:

```json
{
  "status": "ok",
  "db": true
}
```

Kết quả kiểm thử: PASS.

### 3.2. Đăng nhập

- Method: POST
- Endpoint: `/api/auth/dang-nhap`
- Authentication: Không yêu cầu.

Request body:

```json
{
  "sdt": "<SO_DIEN_THOAI_TEST>",
  "mat_khau": "<MAT_KHAU_TEST>"
}
```

Các trường response thành công:

```json
{
  "token": "<JWT>",
  "vai_tro": "QUAN_LY",
  "chi_nhanh_id": 1,
  "ho_ten": "<HO_TEN>"
}
```

App sử dụng token cho các request cần xác thực.

Không ghi token hoặc mật khẩu thật vào repository.

Kết quả kiểm thử: PASS.

### 3.3. Thực đơn theo chi nhánh

- Method: GET
- Endpoint: `/api/menu`
- Authentication: Không yêu cầu.

Query parameter:

| Tham số      | Kiểu    | Ví dụ |
| ------------ | ------- | ----- |
| chi_nhanh_id | Integer | 1     |

Ví dụ:

`GET /api/menu?chi_nhanh_id=1`

Cấu trúc dữ liệu chính:

- `chi_nhanh`: thông tin chi nhánh.
- `nhom`: danh sách nhóm món.
- `nhom[].mon`: danh sách món thuộc từng nhóm.
- `gia`: giá bán tại chi nhánh.
- `het_hang`: trạng thái hết hàng.
- `anh_url`: URL hình ảnh.
- `nhom_tuy_chon`: dữ liệu tuỳ chọn món.
- `topping`: dữ liệu topping.

Ví dụ cấu trúc rút gọn:

```json
{
  "chi_nhanh": {
    "id": 1
  },
  "nhom": [
    {
      "id": 1,
      "ten": "Cà phê",
      "mon": []
    }
  ]
}
```

Ví dụ trên chỉ minh hoạ cấu trúc, không phải toàn bộ
response hoặc dữ liệu thực tế của chi nhánh.

Kết quả kiểm thử: PASS trên Backend, Admin và Client.

### 3.4. Xác thực mã QR bàn

- Method: GET
- Endpoint: `/api/ban/:maQr`
- Authentication: Không yêu cầu.

Mã QR bàn được biểu diễn bằng chuỗi hex 32 ký tự.

Server sử dụng mã QR để xác định bàn và chi nhánh.

Response đã kiểm thử với Bàn 01:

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

Client sử dụng thông tin bàn và chi nhánh để tiếp tục
luồng gọi món.

Kết quả kiểm thử: PASS.

Đã kiểm thử nhập mã QR thủ công trên Flutter.
Chưa kiểm thử quét QR bằng camera.

## 4. Các nhóm API nghiệp vụ còn lại

Các nhóm nghiệp vụ sau thuộc phạm vi thiết kế tuần 9
và cần tiếp tục đối chiếu, hoàn thiện, kiểm thử:

| Nhóm nghiệp vụ                           | Phụ trách backend |
| ---------------------------------------- | ----------------- |
| Xác thực và phân quyền                   | P1                |
| Quản lý thực đơn, tuỳ chọn, topping      | P1                |
| Tạo đơn và tính tiền                     | P1                |
| Trạng thái đơn hàng                      | P1                |
| Quản lý bàn và QR                        | P1                |
| Mở ca và chốt ca                         | P1                |
| Đánh giá và tích điểm                    | P1                |
| Báo cáo doanh thu, top món, giờ cao điểm | P4                |
| Quản lý mã giảm giá                      | P4                |
| Quản lý nhân viên                        | P4                |

Việc xuất hiện trong bảng không đồng nghĩa API đã hoàn
thiện hoặc đã được nghiệm thu.

Đường dẫn, request, response và mã lỗi của các API dành cho app Admin
(báo cáo, ca làm, mã giảm giá, nhân viên, chi nhánh, bàn) đã được mô tả trong
[api-admin.md](api-admin.md). Các API này mới kiểm thử trên Postgres cục bộ,
chưa nghiệm thu trên Render.

## 5. Kiểm thử checkpoint tuần 11

Ngày kiểm thử: 29/11/2026.

| API    | Local | Render |
| ------ | ----- | ------ |
| Health | PASS  | PASS   |
| Login  | PASS  | PASS   |
| Menu   | PASS  | PASS   |
| QR bàn | PASS  | PASS   |

Backend automated tests: 70/70 PASS.

Postman collection:
[postman_collection.json](../postman_collection.json).

## 6. Quy trình thay đổi hợp đồng

- Thống nhất thay đổi giữa backend và các app liên quan.
- Cập nhật endpoint, request, response và mã lỗi.
- Cập nhật Postman collection.
- Kiểm thử trước khi merge vào main.
- Không tự ý thay đổi contract làm ảnh hưởng ứng dụng khác.
- Lưu lại lịch sử thay đổi bằng Git.

## 7. Tài liệu tham chiếu

- [API tra cứu nhanh](../api.md)
- [API quản trị cho app Admin](api-admin.md)
- [Thiết kế CSDL](database.md)
- [Phân tích Use Case](use-case.md)
- [Phân công thành viên](../phan-cong.md)
- [Hồ sơ checkpoint tuần 9](week9/final.pdf)
