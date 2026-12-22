# REST API – Nhóm 36

**Đề tài:** Hệ thống quản lý chuỗi quán cà phê – trà sữa.

**Phiên bản:** Checkpoint tuần 11.

[Phần bổ sung API báo cáo tuần 12](#7-api-báo-cáo-tuần-12) có phạm vi nghiệm thu riêng trên backend local.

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

## 7. API báo cáo tuần 12

Ba API báo cáo đã được BA/PO nghiệm thu trên local `http://localhost:3000`. Bản sửa tuần 12 chưa deploy lên Render.

| Method | Endpoint | Response `200` |
| --- | --- | --- |
| GET | `/api/bao-cao/doanh-thu` | Mảng các nhóm ngày, tuần hoặc chi nhánh, với `so_don`, `doanh_thu` sau giảm giá và `gia_tri_tb` làm tròn đến đồng. |
| GET | `/api/bao-cao/top-mon` | Mảng tối đa 10 món với `mon_id`, `ten_mon`, `so_luong_ban` và `doanh_thu` dòng món trước giảm giá cấp đơn. |
| GET | `/api/bao-cao/gio-cao-diem` | Mảng `{gio, so_don}`, chỉ gồm giờ có đơn và sắp theo giờ tăng dần. |

- Cả ba API yêu cầu Bearer JWT, `tu` và `den` dạng `YYYY-MM-DD`. Chênh lệch tối đa 366 ngày, bao gồm cả hai đầu theo `Asia/Ho_Chi_Minh`. Chỉ tính đơn `HOAN_TAT` theo thời điểm hoàn tất.
- `chi_nhanh_id` tùy chọn và phải là ID nguyên dương. Chủ chuỗi bỏ ID để xem toàn chuỗi. Quản lý chỉ xem chi nhánh của mình. Khi không có đơn trong phạm vi được phép, kể cả chi nhánh hợp lệ về định dạng nhưng không tồn tại, trả `200 []`.
- Doanh thu mặc định `theo=ngay`, hỗ trợ `tuan` và `chi_nhanh`. Ngày và tuần trả `YYYY-MM-DD`, tuần bắt đầu thứ Hai. Chế độ `chi_nhanh` chỉ dành cho chủ chuỗi và áp dụng bộ lọc chi nhánh nếu có.
- Top món gộp theo `mon_id`, lấy tên snapshot có thời điểm đặt mới nhất trong tập đơn phù hợp và xếp theo số lượng giảm dần. Đồng hạng xếp `mon_id` tăng dần.
- Lỗi thường gặp gồm `400 VALIDATION` cho tham số sai, `401 UNAUTHORIZED` cho token thiếu hoặc sai và `403 FORBIDDEN` cho vai trò hoặc chi nhánh ngoài quyền truy cập.

Chủ chuỗi lọc CN1 theo chi nhánh với `GET /api/bao-cao/doanh-thu?tu=2026-11-12&den=2026-11-25&theo=chi_nhanh&chi_nhanh_id=1`. Quản lý xem giờ cao điểm chi nhánh mình với `GET /api/bao-cao/gio-cao-diem?tu=2026-11-12&den=2026-11-25`.

[Tham số, quyền, mã lỗi và JSON mẫu](docs/api-contract.md#8-api-báo-cáo-tuần-12) · [Bằng chứng nghiệm thu W12-P4](docs/week12/evidence/W12-P4-report-api.md)

## 8. API quản trị khuyến mãi tuần 12

GET chấp nhận Bearer JWT của `CHU_CHUOI` và `QUAN_LY`. Ba API ghi chỉ dành cho `CHU_CHUOI`. Kết quả đã được kiểm chứng bằng HTTP với PostgreSQL local.

| Phương thức và endpoint | Request | Thành công |
| --- | --- | --- |
| `GET /api/ma-giam-gia` | Không cần query hoặc body | `200` mảng mã trong phạm vi tài khoản theo ID giảm dần, `[]` khi rỗng |
| `POST /api/ma-giam-gia` | Chuỗi mã và cấu hình `PHAN_TRAM` hoặc `SO_TIEN` | `201` bản ghi mới, `da_dung=0` |
| `PUT /api/ma-giam-gia/:id` | Cấu hình đầy đủ và phạm vi, mã đang áp dụng trả 409 MA_DANG_AP_DUNG | `200` bản ghi cập nhật, giữ chuỗi mã, lượt đã dùng, cờ bật và thời điểm tạo |
| `PATCH /api/ma-giam-gia/:id/bat-tat` | `{"dang_bat": true}` hoặc `{"dang_bat": false}` | `200` bản ghi sau khi đặt cờ. Gửi lặp lại cùng giá trị giữ nguyên trạng thái |

Chuỗi mã phân biệt hoa/thường, duy nhất toàn bảng và bất biến sau khi tạo. `tu_luc` và `den_luc` yêu cầu múi giờ tường minh, tối đa millisecond và trả UTC. Giới hạn mới không được thấp hơn lượt đã dùng. Mã trùng trả `409 DU_LIEU_DA_TON_TAI`. ID chi nhánh hợp lệ nhưng không tồn tại trả `404 CHI_NHANH_KHONG_TON_TAI`.

`POST /api/ma-giam-gia/kiem-tra` vẫn là route công khai và giữ cấu trúc `hop_le` của luồng báo giá hiện tại.

[Validation, mã lỗi và mẫu request/response cho bốn API](docs/api-contract.md#9-api-quản-trị-khuyến-mãi-tuần-12) · [Bằng chứng nghiệm thu khuyến mãi](docs/week12/evidence/W12-P4-voucher-api.md)

## Ứng viên Backend tuần 13

Inventory ứng viên W13-FINAL-07 ghi **59 API đang mount** cùng method, đường dẫn, xác thực, role, request, response, HTTP status và coverage. Menu công khai dùng GET /api/menu. GET /api/mon là truy vấn quản trị. QR bàn trả thông tin bàn và cờ trạng thái, menu gọi riêng. [Inventory](docs/week13/BACKEND-API-INVENTORY.md) · [Hợp đồng chi tiết](docs/api-contract.md)

## Final Backend Completion

Xem [contract BE-01–BE-06](docs/api-contract.md#20-final-backend-completion--be-01-đến-be-06) và [bàn giao P2/P3](docs/week13/HANDOVER-FINAL-BACKEND-COMPLETION.md) cho phạm vi voucher, topping có số lượng, bảo vệ báo giá và thiết lập giá hàng loạt.
