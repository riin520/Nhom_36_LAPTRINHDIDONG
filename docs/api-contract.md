# Hợp đồng API – Nhóm 36

**Môn:** INT4211 – Lập trình trên các thiết bị di động.

**Đề tài:** Hệ thống quản lý chuỗi quán cà phê – trà sữa.

**Phiên bản hiện hành:** 2.0 – Tổng hợp tuần 15, 28/12/2026 (baseline 8d56305).

Các mục 1–19 giữ nội dung checkpoint v1.1 và các lượt W12–W13 để truy vết, không phải toàn bộ trạng thái hiện hành. Khi có khác biệt, ưu tiên source tại baseline, [inventory 64 route](../api.md), §20 (PR19) và §21 (PR17); ví dụ quyền đọc voucher của quản lý, phạm vi nhiều CN, số phần topping và quote dự kiến. Xem [lịch sử và phạm vi](week15/FINAL.md).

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
| [Báo cáo doanh thu, top món, giờ cao điểm](#8-api-báo-cáo-tuần-12) | P4 |
| [Quản lý mã giảm giá](#9-api-quản-trị-khuyến-mãi-tuần-12) | P4 |
| Quản lý nhân viên                        | P4                |

Việc xuất hiện trong bảng không đồng nghĩa API đã hoàn
thiện hoặc đã được nghiệm thu.

Đường dẫn, request, response và mã lỗi của từng API
sẽ được cập nhật sau khi đối chiếu source code thực tế.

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
- [Thiết kế CSDL](database.md)
- [Phân tích Use Case](use-case.md)
- [Phân công thành viên](../phan-cong.md)
- [Hồ sơ checkpoint tuần 9](week9/final.pdf)

## 8. API báo cáo tuần 12

Hợp đồng này mô tả ba API báo cáo đã được BA/PO nghiệm thu trên backend local tại `http://localhost:3000` trong tuần 12. Bản sửa tuần 12 chưa deploy lên Render. [Bằng chứng nghiệm thu W12-P4](week12/evidence/W12-P4-report-api.md)

### 8.1. Tham số, quyền truy cập và khoảng báo cáo

Ba endpoint dùng `GET`, truyền tham số qua query string và yêu cầu header `Authorization: Bearer <token>`. Chỉ `CHU_CHUOI` và `QUAN_LY` được truy cập. `KHACH` đã xác thực nhận `403 FORBIDDEN`.

| Tham số | Bắt buộc | Kiểu và quy tắc |
| --- | --- | --- |
| `tu` | Có | Chuỗi ngày lịch `YYYY-MM-DD` bắt đầu khoảng báo cáo. |
| `den` | Có | Chuỗi ngày lịch `YYYY-MM-DD` kết thúc khoảng báo cáo. |
| `chi_nhanh_id` | Tùy chọn | ID nguyên dương viết bằng chữ số thập phân, từ `1` đến `9223372036854775807`. Bỏ hẳn tham số để dùng phạm vi mặc định của vai trò. |
| `theo` | Tùy chọn, chỉ ở `/doanh-thu` | `ngay`, `tuan` hoặc `chi_nhanh`. Bỏ trống hoặc bỏ qua dùng `ngay`. |

- `tu` và `den` phải là ngày tồn tại, chẳng hạn `2024-02-29` hợp lệ và `2026-02-30` không hợp lệ. Điều kiện là `0 ≤ den - tu ≤ 366` ngày lịch. Cả hai ngày đều được tính. Chênh lệch đúng 366 ngày tương ứng tối đa 367 ngày lịch trong tập lọc.
- Báo cáo chỉ tính đơn `HOAN_TAT` theo `hoan_tat_luc`, từ 00:00 đầu ngày `tu` đến trước 00:00 ngày kế tiếp của `den` theo `Asia/Ho_Chi_Minh`.
- `CHU_CHUOI` xem toàn chuỗi khi bỏ `chi_nhanh_id`, hoặc lọc chi nhánh được chỉ định. Chế độ doanh thu `theo=chi_nhanh` chỉ dành cho vai trò này.
- `QUAN_LY` bỏ `chi_nhanh_id` hoặc truyền ID chi nhánh của mình đều nhận dữ liệu của chi nhánh được phân công. Truyền ID hợp lệ khác chi nhánh của mình hoặc yêu cầu `theo=chi_nhanh` trả `403 FORBIDDEN`.
- Cả ba API trả mảng JSON trực tiếp. Khi phạm vi truy vấn được phép nhưng không có đơn hoàn tất phù hợp, trả `200 []`. Quy tắc này cũng áp dụng khi chủ chuỗi truyền ID hợp lệ của một chi nhánh không tồn tại.

| HTTP | Mã lỗi | Điều kiện |
| --- | --- | --- |
| `200` | — | Có kết quả hoặc trả `[]` khi tập đơn phù hợp rỗng. |
| `400` | `VALIDATION` | Thiếu ngày, sai định dạng, ngày không tồn tại, `tu > den`, chênh quá 366 ngày, ID chi nhánh hoặc `theo` không hợp lệ. |
| `401` | `UNAUTHORIZED` | Thiếu token, token sai hoặc hết hạn, hoặc tài khoản của token không còn tồn tại. |
| `403` | `FORBIDDEN` | Vai trò không được phép, quản lý yêu cầu chi nhánh khác hoặc dùng `theo=chi_nhanh`. |
| `403` | `TAI_KHOAN_BI_KHOA` | Tài khoản của token đang bị khóa. |
| `500` | `INTERNAL`, `CAU_HINH_SAI` | Lỗi hệ thống ngoài dự kiến hoặc cấu hình xác thực không hợp lệ. |

Ví dụ lỗi khi truyền `chi_nhanh_id=0`.

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "chi_nhanh_id khong hop le"
  }
}
```

### 8.2. Doanh thu

`GET /api/bao-cao/doanh-thu`

| Trường | Kiểu JSON | Ý nghĩa |
| --- | --- | --- |
| `ngay` | Chuỗi | Chỉ có với `theo=ngay`. Ngày Việt Nam dạng `YYYY-MM-DD`. |
| `tuan` | Chuỗi | Chỉ có với `theo=tuan`. Ngày thứ Hai đầu tuần dạng `YYYY-MM-DD`. Nhãn tuần có thể đứng trước `tu` khi khoảng lọc bắt đầu giữa tuần. |
| `chi_nhanh_id` | Số nguyên | Chỉ có với `theo=chi_nhanh`. |
| `chi_nhanh_ten` | Chuỗi | Chỉ có với `theo=chi_nhanh`. |
| `so_don` | Số nguyên | Số đơn hoàn tất trong nhóm. |
| `doanh_thu` | Số nguyên | Tổng `don_hang.thanh_tien` sau giảm giá cấp đơn, tính bằng đồng. |
| `gia_tri_tb` | Số nguyên | `Math.round(doanh_thu / so_don)`, tính bằng đồng. |

Kết quả sắp tăng dần theo ngày, tuần hoặc tên chi nhánh tùy chế độ. Mỗi nhóm trả về có ít nhất một đơn phù hợp. Khi nhóm theo tuần, chỉ các đơn thuộc khoảng lọc mới được cộng vào nhóm.

- Chủ chuỗi lọc doanh thu CN1 theo chi nhánh. `GET /api/bao-cao/doanh-thu?tu=2026-11-12&den=2026-11-25&theo=chi_nhanh&chi_nhanh_id=1`
- Quản lý CN1 xem doanh thu từng ngày trong chi nhánh mình. `GET /api/bao-cao/doanh-thu?tu=2026-11-12&den=2026-11-25&theo=ngay`

Mẫu response ngày của chủ chuỗi trên toàn chuỗi với `tu=2026-11-12&den=2026-11-12`.

```json
[
  { "ngay": "2026-11-12", "so_don": 2, "doanh_thu": 195000, "gia_tri_tb": 97500 }
]
```

Dòng đầu của response tuần trên toàn chuỗi trong khoảng 12–25/11/2026.

```json
[
  { "tuan": "2026-11-09", "so_don": 10, "doanh_thu": 839000, "gia_tri_tb": 83900 }
]
```

Mẫu response khi chủ chuỗi lọc CN1 theo chi nhánh trong cùng khoảng.

```json
[
  {
    "chi_nhanh_id": 1,
    "chi_nhanh_ten": "N36 Quận 1",
    "so_don": 19,
    "doanh_thu": 1587000,
    "gia_tri_tb": 83526
  }
]
```

### 8.3. Top món

`GET /api/bao-cao/top-mon`

| Trường | Kiểu JSON | Ý nghĩa |
| --- | --- | --- |
| `mon_id` | Số nguyên | ID món. Mỗi ID xuất hiện tối đa một lần. |
| `ten_mon` | Chuỗi | Tên snapshot từ dòng món có thời điểm đặt đơn mới nhất trong tập đơn phù hợp. Nếu trùng thời điểm, chọn dòng món có ID lớn nhất. |
| `so_luong_ban` | Số nguyên | Tổng `chi_tiet_don.so_luong` của món. |
| `doanh_thu` | Số nguyên | Tổng `chi_tiet_don.thanh_tien` của món, tính bằng đồng, gồm phụ thu và tính trước giảm giá cấp đơn. |

Xếp theo `so_luong_ban` giảm dần, rồi `mon_id` tăng dần khi đồng hạng. Trả tối đa 10 món. Tên snapshot cũ và mới của cùng một món được gộp theo ID.

- Chủ chuỗi xem top món toàn chuỗi. `GET /api/bao-cao/top-mon?tu=2026-11-12&den=2026-11-25`
- Quản lý CN1 xem top món của CN1. `GET /api/bao-cao/top-mon?tu=2026-11-12&den=2026-11-25&chi_nhanh_id=1`

Hai dòng đầu của response top món CN1.

```json
[
  { "mon_id": 3, "ten_mon": "Bạc xỉu", "so_luong_ban": 7, "doanh_thu": 245000 },
  { "mon_id": 23, "ten_mon": "Trà dứa", "so_luong_ban": 4, "doanh_thu": 188000 }
]
```

### 8.4. Giờ cao điểm

`GET /api/bao-cao/gio-cao-diem`

| Trường | Kiểu JSON | Ý nghĩa |
| --- | --- | --- |
| `gio` | Số nguyên | Giờ hoàn tất đơn theo `Asia/Ho_Chi_Minh`, từ `0` đến `23`. |
| `so_don` | Số nguyên | Số đơn hoàn tất trong khung giờ, cộng qua các ngày thuộc khoảng lọc. |

Kết quả chỉ gồm các giờ có đơn và sắp theo `gio` tăng dần.

- Chủ chuỗi xem giờ cao điểm toàn chuỗi. `GET /api/bao-cao/gio-cao-diem?tu=2026-11-12&den=2026-11-25`
- Quản lý CN1 xem giờ cao điểm chi nhánh mình. `GET /api/bao-cao/gio-cao-diem?tu=2026-11-12&den=2026-11-25&chi_nhanh_id=1`

Hai dòng đầu của response toàn chuỗi.

```json
[
  { "gio": 7, "so_don": 8 },
  { "gio": 8, "so_don": 10 }
]
```

## 9. API quản trị khuyến mãi tuần 12

Bốn API đã được kiểm thử HTTP với PostgreSQL local qua DB adapter. GET yêu cầu JWT `CHU_CHUOI` hoặc `QUAN_LY`. POST, PUT và PATCH chỉ dành cho `CHU_CHUOI`. POST, PUT và PATCH gửi JSON với `Content-Type: application/json`. [Bằng chứng nghiệm thu](week12/evidence/W12-P4-voucher-api.md)

### 9.1. Trường dữ liệu và validation

Mỗi bản ghi response có đủ các trường sau. Tiền là số nguyên đồng. Giá trị số nguyên trong request phải biểu diễn chính xác bằng JavaScript, trong miền an toàn đến `9007199254740991`, với giới hạn riêng cho số lượt.

| Trường | Kiểu và ý nghĩa | POST | PUT |
| --- | --- | --- | --- |
| `id` | Số nguyên dương, ID của bản ghi | Server cấp | Chỉ dùng ở đường dẫn |
| `ma` | Chuỗi 1–20 ký tự sau khi bỏ khoảng trắng hai đầu, phân biệt hoa/thường, duy nhất toàn bảng | Bắt buộc | Bất biến |
| `loai_giam` | Chuỗi `PHAN_TRAM` hoặc `SO_TIEN` | Bắt buộc | Bắt buộc |
| `gia_tri` | Số nguyên 1–100 với `PHAN_TRAM`, số nguyên dương tính bằng đồng với `SO_TIEN` | Bắt buộc | Bắt buộc |
| `don_toi_thieu` | Số nguyên không âm, ngưỡng tổng tiền hàng trước giảm | Mặc định `0` | Bắt buộc |
| `giam_toi_da` | Với `PHAN_TRAM`, `null` hoặc số nguyên dương tính bằng đồng. Với `SO_TIEN`, dùng `null` | Mặc định `null` | Bắt buộc, chấp nhận `null` |
| `tu_luc`, `den_luc` | Timestamp có múi giờ tường minh, với `den_luc > tu_luc` | Bắt buộc | Bắt buộc |
| `so_luot_toi_da` | Số nguyên từ 1 đến `2147483647` | Bắt buộc | Bắt buộc |
| `da_dung` | Số nguyên không âm, số lượt đã sử dụng | Server khởi tạo `0` | Chỉ đọc |
| `chi_nhanh_id` | Trường tương thích cũ. `null` dành cho toàn chuỗi. Với phạm vi riêng, trả ID mốc của tập chi nhánh. | Tùy chọn khi dùng định dạng cũ | Dùng khi PUT theo định dạng cũ cho mã một chi nhánh hoặc toàn chuỗi |
| `pham_vi`, `chi_nhanh_ids` | DTO mới. `TOAN_CHUOI` trả `[]`, `CHI_NHANH` trả toàn bộ ID được áp dụng. | Chọn định dạng mới hoặc cũ | Dùng định dạng mới để cập nhật mã nhiều chi nhánh |
| `dang_bat` | Boolean cấu hình bật/tắt | Mặc định `true` | Cập nhật qua PATCH |
| `tao_luc` | Timestamp UTC do server ghi | Server cấp | Chỉ đọc |

- `tu_luc` và `den_luc` nhận ngày giờ ISO-8601 hợp lệ có `Z` hoặc offset tường minh, ví dụ `+07:00`, `+0700` hoặc `+07`. Phần giây có tối đa 3 chữ số thập phân. Response chuẩn hóa về UTC dạng `YYYY-MM-DDTHH:mm:ss.sssZ`. Hai timestamp biểu diễn cùng một thời điểm không thỏa điều kiện `den_luc > tu_luc`. Có thể cấu hình khoảng thời gian trong quá khứ.
- ID trên URL phải gồm chữ số thập phân và biểu diễn được thành số nguyên dương an toàn trong JavaScript. Body chỉ được chứa trường được phép cho thao tác. Với PUT, gửi đủ cấu hình, gồm trần giảm và một cách khai báo phạm vi duy nhất. Xem mục 20. Các trường `ma`, `id`, `tao_luc`, `da_dung` và `dang_bat` trong body PUT trả `400 VALIDATION`. Muốn đổi chuỗi mã, tắt mã cũ và tạo mã mới.
- PUT kiểm tra lượt và trạng thái trên dòng đã khóa. Mã đang bật, trong hạn và còn lượt trả 409 MA_DANG_AP_DUNG. Có thể sửa mã chưa bắt đầu, hết hạn, hết lượt hoặc đang tắt. Giới hạn mới có thể bằng `da_dung` nếu vẫn dương. Khi đó mã đã hết lượt. `dang_bat` là cờ cấu hình, nên một mã đang bật vẫn có thể hết hạn, chưa đến hạn hoặc hết lượt.

### 9.2. Danh sách khuyến mãi

`GET /api/ma-giam-gia`, không cần query hoặc body. Trả `200` với mảng sắp xếp theo `id` giảm dần, gồm cả mã tắt, chưa đến hạn, hết hạn hoặc hết lượt. Danh sách rỗng trả `[]`. Quản lý chỉ nhận mã toàn chuỗi và mã áp dụng tại chi nhánh hiện hành lấy từ DB.

Ví dụ response `200`.

```json
[
  {
    "id": 41,
    "ma": "CAFFE10",
    "loai_giam": "PHAN_TRAM",
    "gia_tri": 10,
    "don_toi_thieu": 0,
    "giam_toi_da": 20000,
    "tu_luc": "2026-12-01T00:00:00.010Z",
    "den_luc": "2026-12-31T16:59:59.999Z",
    "so_luot_toi_da": 100,
    "da_dung": 0,
    "chi_nhanh_id": null,
    "dang_bat": true,
    "tao_luc": "2026-12-02T02:10:00.000Z"
  }
]
```

### 9.3. Tạo khuyến mãi

`POST /api/ma-giam-gia`. Ví dụ request tạo mã phần trăm toàn chuỗi.

```json
{
  "ma": "  CAFFE10  ",
  "loai_giam": "PHAN_TRAM",
  "gia_tri": 10,
  "giam_toi_da": 20000,
  "tu_luc": "2026-12-01T07:00:00.010+07:00",
  "den_luc": "2026-12-31T23:59:59.999+07:00",
  "so_luot_toi_da": 100
}
```

Ví dụ response `201`.

```json
{
  "id": 41,
  "ma": "CAFFE10",
  "loai_giam": "PHAN_TRAM",
  "gia_tri": 10,
  "don_toi_thieu": 0,
  "giam_toi_da": 20000,
  "tu_luc": "2026-12-01T00:00:00.010Z",
  "den_luc": "2026-12-31T16:59:59.999Z",
  "so_luot_toi_da": 100,
  "da_dung": 0,
  "chi_nhanh_id": null,
  "dang_bat": true,
  "tao_luc": "2026-12-02T02:10:00.000Z"
}
```

### 9.4. Cập nhật khuyến mãi

`PUT /api/ma-giam-gia/:id`. Ví dụ request cho `/api/ma-giam-gia/41`, đổi sang số tiền cố định ở CN1 và dùng lại timestamp từ response.

```json
{
  "loai_giam": "SO_TIEN",
  "gia_tri": 15000,
  "don_toi_thieu": 50000,
  "giam_toi_da": null,
  "tu_luc": "2026-12-01T00:00:00.010Z",
  "den_luc": "2026-12-31T16:59:59.999Z",
  "so_luot_toi_da": 80,
  "chi_nhanh_id": 1
}
```

Ví dụ response `200`.

```json
{
  "id": 41,
  "ma": "CAFFE10",
  "loai_giam": "SO_TIEN",
  "gia_tri": 15000,
  "don_toi_thieu": 50000,
  "giam_toi_da": null,
  "tu_luc": "2026-12-01T00:00:00.010Z",
  "den_luc": "2026-12-31T16:59:59.999Z",
  "so_luot_toi_da": 80,
  "da_dung": 0,
  "chi_nhanh_id": 1,
  "dang_bat": true,
  "tao_luc": "2026-12-02T02:10:00.000Z"
}
```

### 9.5. Bật hoặc tắt khuyến mãi

`PATCH /api/ma-giam-gia/:id/bat-tat`. Gửi `true` để bật hoặc `false` để tắt. Gửi lặp lại cùng giá trị giữ nguyên trạng thái cờ. Có thể bật mã đã hết hạn hoặc hết lượt. Khi áp dụng mã, backend vẫn kiểm tra thời gian, số lượt và các điều kiện còn lại.

Ví dụ request tắt mã ở `/api/ma-giam-gia/41/bat-tat`.

```json
{ "dang_bat": false }
```

Ví dụ response `200`, với duy nhất cờ `dang_bat` thay đổi so với bản ghi sau PUT.

```json
{
  "id": 41,
  "ma": "CAFFE10",
  "loai_giam": "SO_TIEN",
  "gia_tri": 15000,
  "don_toi_thieu": 50000,
  "giam_toi_da": null,
  "tu_luc": "2026-12-01T00:00:00.010Z",
  "den_luc": "2026-12-31T16:59:59.999Z",
  "so_luot_toi_da": 80,
  "da_dung": 0,
  "chi_nhanh_id": 1,
  "dang_bat": false,
  "tao_luc": "2026-12-02T02:10:00.000Z"
}
```

### 9.6. Mã lỗi quản trị

| HTTP | Mã lỗi | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION` | JSON sai cú pháp, body hoặc ID sai, trường lạ hoặc giá trị vi phạm validation. |
| `401` | `UNAUTHORIZED` | Thiếu token, token sai hoặc hết hạn, hoặc tài khoản trong token không tồn tại. |
| `403` | `FORBIDDEN` | Quyền không phù hợp với route hoặc quản lý thiếu phạm vi chi nhánh hợp lệ. |
| `403` | `TAI_KHOAN_BI_KHOA` | Tài khoản đang bị khóa. |
| `404` | `NOT_FOUND` | ID mã hợp lệ nhưng bản ghi không tồn tại khi PUT hoặc PATCH. |
| `404` | `CHI_NHANH_KHONG_TON_TAI` | ID chi nhánh hợp lệ nhưng không tồn tại khi POST hoặc PUT. |
| `409` | `DU_LIEU_DA_TON_TAI` | Tạo mã trùng. |
| `409` | `SO_LUOT_NHO_HON_DA_DUNG` | Giới hạn lượt trong PUT thấp hơn số lượt đã dùng. |
| `409` | `MA_DANG_AP_DUNG` | Mã đang bật, trong hạn và còn lượt. |
| `500` | `INTERNAL`, `CAU_HINH_SAI` | Lỗi ngoài dự kiến hoặc cấu hình xác thực không hợp lệ. |

Ví dụ `409` khi PUT giảm giới hạn dưới số lượt đã dùng.

```json
{
  "error": {
    "code": "SO_LUOT_NHO_HON_DA_DUNG",
    "message": "Số lượt tối đa nhỏ hơn số lượt đã dùng"
  }
}
```

### 9.7. Tương thích với kiểm tra mã và đơn hàng

`POST /api/ma-giam-gia/kiem-tra` tiếp tục là route công khai, nhận `{ma, ban_id, mon}` hoặc dùng `items` thay cho `mon`. Server tính báo giá từ dữ liệu thật theo bàn. Mã áp dụng được trả `200 {hop_le: true, so_tien_giam, thanh_tien}`. Mã không áp dụng được trả `200` với `hop_le: false`, `so_tien_giam: 0`, `thanh_tien` trước giảm và `loi: {code, message}`. Mã lỗi nghiệp vụ gồm `MA_KHONG_TON_TAI`, `MA_TAT`, `MA_HET_HAN`, `MA_HET_LUOT`, `CHUA_DU_DIEU_KIEN` và `MA_KHONG_AP_DUNG`. Lỗi bàn hoặc giỏ hàng vẫn theo quy tắc của luồng báo giá.

Engine tính `PHAN_TRAM` từ tổng tiền hàng và áp mức trần nếu có. Với `SO_TIEN`, engine lấy mức cố định. Tiền giảm được làm tròn xuống bội 1.000 đ và giới hạn bằng tổng tiền hàng. [Engine tính giảm giá](../backend/src/services/pricing.js#L242)

Kiểm tra mã chỉ báo giá. Tạo đơn tính lại và tăng lượt trong transaction hiện có. PUT và PATCH khuyến mãi giữ nguyên tiền đã lưu trên đơn lịch sử. UPDATE tăng lượt kiểm tra phiên bản cấu hình đã dùng để tính tiền. Thay đổi cấu hình hoặc phạm vi trong lúc tạo đơn trả `409 BAO_GIA_DA_THAY_DOI` và rollback. [Luồng tạo đơn](../backend/src/controllers/orderController.js#L307)

## 10. API quản trị nhân viên tuần 13

Hợp đồng W13-P4-01, Revision 2, phục vụ triển khai Backend và tích hợp Android. Bốn endpoint dưới đây chưa được triển khai tại baseline `005b2b0`.

### 10.1. Quyền truy cập và phạm vi

- Cả bốn endpoint yêu cầu `Authorization: Bearer <token>` và chỉ cấp quyền cho `CHU_CHUOI`. Nhân viên trong module này là tài khoản `QUAN_LY`. Tài khoản `CHU_CHUOI` và `KHACH` không xuất hiện trong danh sách và không được sửa hoặc khóa qua module này.
- Mỗi quản lý thuộc đúng một chi nhánh tại một thời điểm. Một chi nhánh có thể có nhiều quản lý. Khi tạo mới hoặc điều chuyển thực sự, chi nhánh đích phải tồn tại và đang hoạt động. Chi nhánh tạm nghỉ sau khi phân công vẫn giữ liên kết đã có.
- Vai trò cố định khi tạo và bất biến qua các API này. Phạm vi gồm danh sách, tạo, cập nhật và khóa/mở khóa. Ngoài phạm vi có xóa tài khoản, đặt lại mật khẩu và sửa lịch sử ca.

### 10.2. Kiểu dữ liệu và validation

Body của POST và PATCH là JSON object. Chỉ gửi các trường được phép ở từng endpoint. Trường ngoài danh sách hoặc giá trị sai trả `400 VALIDATION`.

| Trường | Quy tắc |
| --- | --- |
| `ho_ten` | Chuỗi, trim trước khi kiểm tra, khác rỗng và tối đa 100 ký tự. |
| `sdt` | Chuỗi khớp `^0[0-9]{9,10}$`. Duy nhất trên toàn bảng `nguoi_dung`. |
| `email` | `null` hoặc chuỗi. Trim khoảng trắng trước khi kiểm tra định dạng và giới hạn 120 ký tự. Chuỗi rỗng sau trim, sai định dạng hoặc quá dài trả `400 VALIDATION`. Giữ nguyên chữ hoa/thường và kiểm tra tính duy nhất theo `UNIQUE (email)` trên toàn bảng `nguoi_dung`. |
| `mat_khau` | Chuỗi ít nhất 6 ký tự và tối đa 72 byte khi mã hóa UTF-8. Chỉ nhận khi tạo mới. Băm bằng `bcryptjs` với cost 10. |
| `:id`, `chi_nhanh_id` | Số nguyên dương trong miền safe integer của JavaScript (`1` đến `9007199254740991`). `:id` là đoạn chữ số thập phân trên URL. `chi_nhanh_id` trong body là số JSON. |
| `bi_khoa` | Boolean JSON `true` hoặc `false`. Chỉ nhận ở endpoint khóa/mở khóa. |

Response nhân viên dùng cùng cấu trúc cho cả bốn API. `id`, `chi_nhanh_id` và `so_ca_da_lam` là số nguyên. `ho_ten`, `sdt` và `chi_nhanh_ten` là chuỗi. `email` có thể là `null`. `vai_tro` luôn là `QUAN_LY`. `bi_khoa` là boolean. `tao_luc` là timestamp ISO-8601 UTC do server ghi. `chi_nhanh_ten` là tên chi nhánh hiện tại. `so_ca_da_lam` đếm các ca `DA_DONG` theo `ca_lam.nguoi_dung_id`, kể cả ở chi nhánh cũ. Mặc định số ca bằng `0` khi chưa có ca đã đóng.

Truy vấn SQL dùng tham số. Response nhân viên chỉ gồm các trường đã liệt kê. Mật khẩu thô, hash và JWT không được trả hoặc ghi log. Điểm tích lũy không nằm trong response nhân viên.

Giá trị email chỉ khác chữ hoa/thường có thể được lưu thành hai giá trị khác nhau. Chuẩn hóa email toàn hệ thống được theo dõi riêng và đã tạm hoãn. Module nhân viên dùng schema và cơ chế xác thực hiện hành.

### 10.3. Danh sách nhân viên

`GET /api/nguoi-dung`. Không có tham số query hoặc body trong phạm vi hiện tại. Trả `200` với mảng JSON trực tiếp, gồm cả quản lý đang hoạt động và quản lý bị khóa, sắp xếp theo `id` giảm dần. Danh sách rỗng trả `[]`. Chưa hỗ trợ phân trang.

Ví dụ response `200`.

```json
[
  {
    "id": 42,
    "ho_ten": "Nguyễn Minh An",
    "sdt": "0912345678",
    "email": "minh.an@example.com",
    "vai_tro": "QUAN_LY",
    "chi_nhanh_id": 2,
    "chi_nhanh_ten": "Chi nhánh 2",
    "bi_khoa": false,
    "so_ca_da_lam": 7,
    "tao_luc": "2026-12-06T02:30:00.000Z"
  }
]
```

### 10.4. Tạo nhân viên

`POST /api/nguoi-dung`. Bắt buộc có `ho_ten`, `sdt`, `mat_khau` và `chi_nhanh_id`. Nếu bỏ `email` hoặc gửi `email: null`, server lưu `null`. Server tạo quản lý và gắn chi nhánh trong cùng thao tác. Server cố định `vai_tro = QUAN_LY`, `bi_khoa = false` và `diem_tich_luy = 0`.

Ví dụ request. Giá trị `mat_khau` dưới đây là mẫu.

```json
{
  "ho_ten": "Trần Minh Hà",
  "sdt": "0912345679",
  "email": null,
  "mat_khau": "<mat-khau-moi>",
  "chi_nhanh_id": 1
}
```

Ví dụ response `201`. Trả trực tiếp đối tượng nhân viên với số ca ban đầu bằng `0`.

```json
{
  "id": 43,
  "ho_ten": "Trần Minh Hà",
  "sdt": "0912345679",
  "email": null,
  "vai_tro": "QUAN_LY",
  "chi_nhanh_id": 1,
  "chi_nhanh_ten": "Chi nhánh 1",
  "bi_khoa": false,
  "so_ca_da_lam": 0,
  "tao_luc": "2026-12-06T02:45:00.000Z"
}
```

### 10.5. Cập nhật nhân viên

`PATCH /api/nguoi-dung/:id`. Gửi ít nhất một trong bốn trường `ho_ten`, `sdt`, `email`, `chi_nhanh_id`. Trường không gửi giữ nguyên. Gửi `email: null` để xóa giá trị email. Body rỗng hoặc có trường khác như `id`, `vai_tro`, `bi_khoa` hay `mat_khau` trả `400 VALIDATION`. Lịch sử ca giữ nguyên khi sửa hồ sơ hoặc điều chuyển.

- Được sửa thông tin cá nhân khi có ca `DANG_MO` nếu giữ nguyên chi nhánh.
- Khi `chi_nhanh_id` khác giá trị hiện tại, kiểm tra chi nhánh đích tồn tại, đang hoạt động và quản lý không có ca `DANG_MO` ở bất kỳ chi nhánh nào. Gửi lại ID hiện tại không được tính là điều chuyển, kể cả khi chi nhánh hiện tại tạm nghỉ.

Ví dụ request cho `/api/nguoi-dung/43`.

```json
{
  "email": "minh.ha@example.com",
  "chi_nhanh_id": 2
}
```

Trả `200` với đối tượng nhân viên đã cập nhật theo cấu trúc ở mục 10.2. Trong ví dụ, `chi_nhanh_id` và `chi_nhanh_ten` phản ánh chi nhánh mới, còn số ca vẫn tính trên toàn bộ lịch sử của nhân viên.

### 10.6. Khóa hoặc mở khóa nhân viên

`PATCH /api/nguoi-dung/:id/khoa`. Body có đúng một trường `bi_khoa`. Gửi `true` để khóa hoặc `false` để mở khóa. Nếu yêu cầu khóa khi nhân viên đang có ca `DANG_MO`, trả `409 NHAN_VIEN_DANG_CO_CA_MO`. Cho phép mở khóa. Request lặp cùng giá trị không làm đảo trạng thái.

Ví dụ request khóa.

```json
{ "bi_khoa": true }
```

Trả `200` với đối tượng nhân viên theo cấu trúc ở mục 10.2 và `bi_khoa` có giá trị theo request.

### 10.7. HTTP status và mã lỗi

Lỗi giữ cấu trúc chung `{ "error": { "code": "...", "message": "..." } }`.

| HTTP | Mã lỗi | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION` | ID sai định dạng, JSON sai cú pháp ở POST/PATCH, hoặc body, trường được gửi hay giá trị không hợp lệ. |
| `401` | `UNAUTHORIZED` | Thiếu token, token sai hoặc hết hạn, hoặc tài khoản trong token không tồn tại. |
| `403` | `FORBIDDEN` | Người gọi đã xác thực có vai trò khác `CHU_CHUOI`. |
| `403` | `TAI_KHOAN_BI_KHOA` | Tài khoản của người gọi đang bị khóa. |
| `404` | `NOT_FOUND` | Cả hai PATCH trả lỗi này khi ID hợp lệ nhưng không tìm thấy nhân viên thuộc phạm vi quản trị. Áp dụng cho ID không tồn tại hoặc thuộc tài khoản `CHU_CHUOI` hay `KHACH`. |
| `404` | `CHI_NHANH_KHONG_TON_TAI` | Chi nhánh hợp lệ về định dạng nhưng không tồn tại khi tạo hoặc điều chuyển. |
| `409` | `SDT_DA_TON_TAI` | Số điện thoại đã thuộc tài khoản khác trong `nguoi_dung`. |
| `409` | `EMAIL_DA_TON_TAI` | Email khác `null` đã thuộc tài khoản khác trong `nguoi_dung`. |
| `409` | `CHI_NHANH_TAM_NGHI` | Chi nhánh đích đang tạm nghỉ khi tạo hoặc điều chuyển. |
| `409` | `NHAN_VIEN_DANG_CO_CA_MO` | Yêu cầu khóa hoặc điều chuyển quản lý đang có ca `DANG_MO`. |
| `413` | `VALIDATION` | Body quá lớn. |
| `415` | `VALIDATION` | Charset hoặc content encoding không được hỗ trợ. |
| `500` | `INTERNAL` | Lỗi hệ thống ngoài dự kiến. |
| `500` | `CAU_HINH_SAI` | Middleware xác thực gặp cấu hình JWT thiếu hoặc không hợp lệ theo kiểm tra hiện hành. |

Ví dụ response `409`.

```json
{
  "error": {
    "code": "NHAN_VIEN_DANG_CO_CA_MO",
    "message": "Nhân viên đang có ca mở"
  }
}
```

Module ánh xạ PostgreSQL `23505` theo tên constraint `uq_nguoi_dung_sdt` → `409 SDT_DA_TON_TAI` hoặc `uq_nguoi_dung_email` → `409 EMAIL_DA_TON_TAI`, kể cả khi hai request ghi đồng thời. Error handler chung hiện trả mã tổng quát `DU_LIEU_DA_TON_TAI` cho `23505` và `DU_LIEU_DANG_DUOC_SU_DUNG` cho `23503`. Ánh xạ riêng thuộc module nhân viên. [Ràng buộc CSDL](../backend/db/schema.sql#L95) · [Xử lý lỗi chung](../backend/src/middleware/errorHandler.js#L3) · [Xử lý trùng SĐT khi đăng ký](../backend/src/controllers/authController.js#L25)

Xác thực JWT và kiểm tra quyền `CHU_CHUOI` trước khi đọc JSON body. Khi người gọi qua hai bước này, JSON sai cú pháp ở POST/PATCH trả `400 VALIDATION` với envelope lỗi chung. Dự kiến mount router nhân viên trước `express.json()` toàn cục và dùng parser cục bộ tương tự router quản trị khuyến mãi. Giữ nguyên parser và error handler cho các module khác. Log không được chứa raw body, mật khẩu hoặc token. [Thứ tự mount hiện tại](../backend/src/app.js#L8) · [Parser khuyến mãi](../backend/src/routes/vouchers.js#L9)

### 10.8. Giao thức đồng thời giữa P4 và P1

P4 và P1 dùng transaction, khóa cùng dòng `nguoi_dung` bằng `SELECT ... FOR UPDATE`, kiểm tra lại dữ liệu sau khi lấy khóa và giữ khóa tới `COMMIT` hoặc `ROLLBACK`. Dự kiến dùng `READ COMMITTED` và cùng một client cho mọi truy vấn trong mỗi transaction. `trongGiaoDich` hiện dùng `BEGIN` theo mức cô lập mặc định của phiên nên cần xác nhận mức cô lập khi triển khai. [Tiện ích transaction](../backend/src/db.js#L30)

Phương án triển khai cho cả hai PATCH của P4 là khóa dòng mục tiêu, đọc lại vai trò, trạng thái khóa và chi nhánh, rồi cập nhật đúng các trường được gửi và được phép. Xác định có điều chuyển thực sự từ dữ liệu vừa khóa. Với yêu cầu khóa hoặc điều chuyển thực sự, dùng câu truy vấn tiếp theo trong cùng transaction để kiểm tra ca `DANG_MO` theo `nguoi_dung_id`. Nếu có ca mở, từ chối theo nghiệp vụ.

P1 cần áp dụng cùng giao thức ở `POST /api/ca-lam/mo`. Khóa dòng người dùng trước khi kiểm tra hoặc ghi ca, rồi kiểm tra lại `bi_khoa`, vai trò và chi nhánh. Luồng mở ca tại baseline dùng `req.nguoiDung` rồi INSERT trực tiếp. Index duy nhất chỉ giới hạn số ca đang mở theo người dùng hoặc chi nhánh. [Route mở ca](../backend/src/routes/caLam.js#L8) · [Luồng mở ca hiện tại](../backend/src/controllers/caLamController.js#L92) · [Index ca mở](../backend/db/schema.sql#L307)

Phụ thuộc P1 chưa hoàn thành. Cần kiểm thử tích hợp chung trên PostgreSQL local sau khi cả hai bên áp dụng giao thức. Nếu mở ca commit trước và ca vẫn `DANG_MO`, yêu cầu khóa hoặc điều chuyển phải bị từ chối. Nếu khóa tài khoản commit trước, yêu cầu mở ca phải thấy trạng thái bị khóa. Nếu điều chuyển commit trước, yêu cầu mở ca không được tạo ca ở chi nhánh cũ. Cách truyền ngữ cảnh chi nhánh mà người dùng đã xác nhận, phản hồi khi ngữ cảnh đã cũ và cách Android tải lại thông tin còn chờ PM và BA/PO duyệt. Ưu tiên đang được xem xét là từ chối yêu cầu cũ thay vì tự mở ca tại chi nhánh mới. Hợp đồng `POST /api/ca-lam/mo` chưa thay đổi.

### 10.9. JWT và tích hợp Android

Giữ JWT hiện hành. Middleware xác minh token và đọc lại bản ghi người dùng theo `sub` trên mỗi request cần xác thực. Khi tài khoản đang bị khóa, middleware từ chối với `403 TAI_KHOAN_BI_KHOA`. Sau khi mở khóa, JWT cũ còn hiệu lực có thể được chấp nhận lại. Phạm vi này giữ nguyên secret và không bổ sung `token_version` hoặc bảng phiên. [Middleware xác thực](../backend/src/middleware/auth.js#L37)

Android cần đọc `error.code` khi nhận `403`. Khi mã là `TAI_KHOAN_BI_KHOA`, xóa token cục bộ và đưa người dùng về màn hình đăng nhập. Các lỗi `403` khác giữ xử lý theo ngữ cảnh. Đây là yêu cầu tích hợp mới. Interceptor hiện hành xử lý tự đăng xuất cho `401`. [Interceptor Android](../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiClient.java#L65)

## 11. API danh sách chi nhánh

### 11.1. Request và phân quyền

`GET /api/chi-nhanh` yêu cầu header `Authorization: Bearer <token>`. Không cần body hoặc query parameter. Endpoint chưa hỗ trợ lọc theo query. Các query parameter được bỏ qua.

- `CHU_CHUOI` xem tất cả chi nhánh.
- `QUAN_LY` chỉ xem chi nhánh hiện tại do middleware xác thực đọc từ DB. Claim chi nhánh trong JWT và tham số client không tham gia quyết định phạm vi. Nếu bản ghi tài khoản thiếu ID chi nhánh hợp lệ, trả `403 FORBIDDEN`.
- `KHACH` nhận `403 FORBIDDEN`.

### 11.2. Response

`200` trả trực tiếp mảng JSON, gồm cả chi nhánh đang hoạt động và tạm nghỉ trong phạm vi, sắp xếp theo `id` tăng dần. Không có bản ghi phù hợp trả `[]`.

| Trường | Kiểu |
| --- | --- |
| `id` | Number theo quy ước BIGINT hiện hành của Backend. |
| `ten`, `dia_chi`, `quan` | Chuỗi. |
| `sdt` | Chuỗi hoặc `null`. |
| `gio_mo`, `gio_dong` | Chuỗi `HH:mm:ss`, theo giờ vận hành của chi nhánh. |
| `dang_hoat_dong` | Boolean. |

```json
[
  {
    "id": 1,
    "ten": "Chi nhánh 1",
    "dia_chi": "Địa chỉ chi nhánh",
    "quan": "Quận 1",
    "sdt": null,
    "gio_mo": "07:00:00",
    "gio_dong": "22:00:00",
    "dang_hoat_dong": true
  }
]
```

### 11.3. Lỗi

Lỗi dùng envelope chung `{"error":{"code":"...","message":"..."}}`.

| HTTP | Mã lỗi | Điều kiện |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Token thiếu, sai, hết hạn hoặc tài khoản trong token không còn tồn tại. |
| `403` | `FORBIDDEN` | Vai trò không có quyền hoặc quản lý thiếu ngữ cảnh chi nhánh hợp lệ. |
| `403` | `TAI_KHOAN_BI_KHOA` | Tài khoản đang bị khóa. |
| `500` | `INTERNAL`, `CAU_HINH_SAI` | Lỗi ngoài dự kiến hoặc middleware xác thực gặp cấu hình không hợp lệ. Response lỗi không chứa chi tiết SQL, stack trace hoặc thông tin kết nối. |

## 12. API quản trị thực đơn theo C14

PM duyệt quyết định C14 ngày 12/12/2026. Quyền ghi danh mục dùng chung và thiết lập giá chuyển sang chủ chuỗi. Quyền quản lý trong module này gồm đọc danh mục quản trị và thay đổi cờ hết hàng trong phạm vi được phân công. [Thiết kế use case và lịch sử thay đổi](use-case.md#1-tác-nhân-và-quan-hệ)

### 12.1. Ma trận quyền

Các route quản trị dưới đây yêu cầu Bearer JWT. `GET /api/menu`, `GET /api/mon/:id/danh-gia` và API QR tiếp tục công khai.

| Method và đường dẫn | `CHU_CHUOI` | `QUAN_LY` | `KHACH` |
| --- | --- | --- | --- |
| GET `/api/nhom-mon`, `/api/nhom-tuy-chon`, `/api/tuy-chon`, `/api/topping` | Đọc danh mục dùng chung | Đọc danh mục dùng chung | 403 |
| GET `/api/mon` | Toàn chuỗi hoặc một chi nhánh | Chi nhánh hiện tại | 403 |
| POST `/api/nhom-mon`, `/api/mon`, `/api/nhom-tuy-chon`, `/api/tuy-chon`, `/api/topping` | Có | 403 | 403 |
| PUT `/api/nhom-mon/:id`, `/api/mon/:id`, `/api/nhom-tuy-chon/:id`, `/api/tuy-chon/:id`, `/api/topping/:id` | Có | 403 | 403 |
| PUT `/api/mon/:id/tuy-chon`, `/api/mon/:id/topping` | Có | 403 | 403 |
| DELETE `/api/nhom-mon/:id`, `/api/mon/:id` | Có | 403 | 403 |
| PUT `/api/mon/:id/chi-nhanh/:cnid` | Mọi chi nhánh | 403 | 403 |
| PATCH `/api/mon/:id/chi-nhanh/:cnid/het-hang` | Mọi chi nhánh | Chi nhánh hiện tại | 403 |

### 12.2. GET danh mục món quản trị

`GET /api/mon?chi_nhanh_id=&nhom_mon_id=&dang_ban=&q=`. Các bộ lọc là tùy chọn. Nếu gửi `chi_nhanh_id`, giá trị phải là một chuỗi chữ số thập phân biểu diễn số nguyên dương an toàn trong JavaScript. `dang_ban` lấy từ query. `q` tìm theo tên món, phân biệt tên với mô tả và không phân biệt hoa/thường.

- Với `QUAN_LY`, bỏ `chi_nhanh_id` thì dùng chi nhánh hiện tại từ bản ghi middleware đọc trong DB. Nếu gửi ID hợp lệ của chi nhánh khác hoặc tài khoản thiếu ngữ cảnh chi nhánh hợp lệ, trả `403 FORBIDDEN`. Claim JWT không quyết định phạm vi.
- Khi chỉ định hoặc áp phạm vi chi nhánh, `LEFT JOIN` vẫn trả món gốc chưa có cấu hình tại chi nhánh đó. Các trường `gia_co_ban`, `het_hang`, `chi_nhanh_id` của dòng chưa cấu hình là `null`.
- Chủ chuỗi bỏ `chi_nhanh_id` giữ response toàn chuỗi hiện hành. Một món có thể xuất hiện nhiều dòng, mỗi dòng ứng với một chi nhánh đã thiết lập. Response `200` là mảng các trường món gốc kèm ba trường cấu hình trên.

### 12.3. PUT thiết lập giá bán

`PUT /api/mon/:id/chi-nhanh/:cnid` chỉ cho `CHU_CHUOI`. ID món và chi nhánh là chữ số thập phân biểu diễn số nguyên dương an toàn trong JavaScript. Chi nhánh có thể đang hoạt động hoặc tạm nghỉ. Body là object, chỉ có `gia_co_ban` bắt buộc là số nguyên JSON từ 0 đến 10.000.000 và `het_hang` tùy chọn là boolean JSON.

```json
{ "gia_co_ban": 35000 }
```

UPSERT trả `200`. Khi gửi `het_hang` thì dùng giá trị tường minh. Khi bỏ trường, dòng mới mặc định `false`, dòng hiện có giữ giá trị đang lưu trong DB.

### 12.4. PATCH cờ hết hàng

`PATCH /api/mon/:id/chi-nhanh/:cnid/het-hang` nhận body có đúng một trường `het_hang` kiểu boolean. Giá trị gửi lại giống lần trước vẫn thành công. QUAN_LY chỉ được cập nhật tại chi nhánh hiện tại trong DB. PATCH chỉ cập nhật cờ trên dòng `mon_chi_nhanh` đã có, giữ giá và trả `404 NOT_FOUND` nếu chưa thiết lập. Nếu gửi kèm `gia_co_ban`, kể cả giá hiện tại, trả `400 VALIDATION`.

```json
{ "het_hang": true }
```

Cả PUT và PATCH trả đối tượng cấu hình theo dạng sau khi thành công.

```json
{
  "mon_id": 1,
  "chi_nhanh_id": 1,
  "gia_co_ban": 35000,
  "het_hang": true
}
```

### 12.5. Lỗi

Lỗi dùng envelope chung `{"error":{"code":"...","message":"..."}}`.

PUT giá và PATCH hết hàng xác thực và kiểm tra vai trò trước parser JSON cục bộ. Kiểm tra phạm vi chi nhánh của PATCH diễn ra trong controller sau parser. Body rỗng, `null`, hoặc request có `Content-Type` không phải JSON sẽ không có object hợp lệ để controller xử lý và trả `400 VALIDATION`. Thiếu `Content-Type` không tự sinh `415`.

| HTTP | Mã lỗi | Điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION` | ID chi nhánh/món sai định dạng, body cấu hình không hợp lệ hoặc parser nhận JSON sai cú pháp, request bị ngắt hay kích thước body không khớp. Khi transport đã ngắt, client có thể không nhận được response. |
| `400` | `GIA_KHONG_HOP_LE` | Giá là số nguyên nhưng nằm ngoài khoảng cho phép. |
| `401` | `UNAUTHORIZED` | Token thiếu, sai, hết hạn hoặc tài khoản không còn tồn tại. |
| `403` | `FORBIDDEN` | Sai vai trò, khác phạm vi chi nhánh hoặc quản lý thiếu ngữ cảnh chi nhánh hợp lệ. |
| `403` | `TAI_KHOAN_BI_KHOA` | Tài khoản đang bị khóa. |
| `404` | `NOT_FOUND` | PUT thiếu món hoặc chi nhánh, hoặc PATCH không có dòng cấu hình cần cập nhật. |
| `413` | `VALIDATION` | Body PUT/PATCH cấu hình vượt giới hạn parser JSON. |
| `415` | `VALIDATION` | Parser JSON của PUT/PATCH cấu hình gặp charset hoặc content encoding không hỗ trợ. |
| `500` | `INTERNAL`, `CAU_HINH_SAI` | Lỗi hệ thống ngoài dự kiến hoặc cấu hình xác thực không phù hợp. |

## 13. API ca làm theo C15–C18

C15–C18 đã triển khai. BA/PO đã review và người dùng đã nghiệm thu 02.01–02.07, gồm HTTP mock và kiểm thử runtime cả bốn endpoint trên Backend local với PostgreSQL local. Gói 02.08 chờ review kết quả đóng gói và commit. Bản này đang ở nhánh làm việc cục bộ, chưa deploy Render. QA HTTP tranh chấp tạo đơn và chốt ca thuộc giai đoạn 3–4. Mục 10.8 lưu trạng thái tại thời điểm nghiệm thu nhân viên. [Giao thức lịch sử mục 10.8](#108-giao-thức-đồng-thời-giữa-p4-và-p1) · [UC-04](use-case.md#uc-04-chốt-ca) · [Evidence giai đoạn 2](week13/evidence/W13-FINAL-02-shifts-employees.md#p-w13-final-0208--nghiệm-thu-và-đóng-gói-giai-đoạn-2)

### 13.1. C15 · Phân quyền

Cả bốn endpoint yêu cầu Bearer JWT. Phạm vi quản lý dựa trên chi nhánh hiện tại của tài khoản đọc từ DB. Khi quản lý thiếu ngữ cảnh chi nhánh hợp lệ, từ chối với `403 FORBIDDEN`.

| Method và đường dẫn | `CHU_CHUOI` | `QUAN_LY` | `KHACH` |
| --- | --- | --- | --- |
| GET `/api/ca-lam/hien-tai` | Một chi nhánh chỉ định | Chi nhánh hiện tại | 403 |
| GET `/api/ca-lam` | Toàn chuỗi hoặc một chi nhánh | Chi nhánh hiện tại | 403 |
| POST `/api/ca-lam/mo` | 403 | Chi nhánh hiện tại | 403 |
| PATCH `/api/ca-lam/:id/chot` | 403 | Ca do chính mình mở tại chi nhánh hiện tại | 403 |

Ca đã đóng không có thao tác sửa hoặc đóng cưỡng chế trong phạm vi này. Quyền quản trị nhân viên giữ theo mục 10. Chỉ chủ chuỗi được quản trị. Tài khoản đang có ca mở bị chặn khóa và điều chuyển. Điều chuyển giữ nguyên lịch sử ca. [Quyền nhân viên](#101-quyền-truy-cập-và-phạm-vi)

### 13.2. GET ca hiện tại

`GET /api/ca-lam/hien-tai?chi_nhanh_id=1` trả `200` với một đối tượng `DANG_MO` đúng 17 trường. Chủ chuỗi bắt buộc chỉ định chi nhánh. Quản lý có thể bỏ tham số hoặc gửi đúng chi nhánh hiện tại do middleware đọc từ DB. Quản lý thiếu ngữ cảnh chi nhánh hợp lệ hoặc gửi ID hợp lệ khác chi nhánh trả `403 FORBIDDEN`.

`chi_nhanh_id` trong query phải là một chuỗi chỉ gồm chữ số thập phân, biểu diễn số nguyên dương an toàn. ID sai định dạng, rỗng, lặp, dạng array/object hoặc chủ chuỗi bỏ tham số trả `400 VALIDATION`. Chi nhánh tạm nghỉ vẫn đọc được ca mở đang tồn tại. ID hợp lệ nhưng không có ca mở trong phạm vi trả `404 NOT_FOUND`.

Response gồm 14 trường chung ở mục 13.6 và ba chỉ số UC-04 chỉ trả ở GET ca hiện tại. `so_don_hoan_tat` đếm đơn `HOAN_TAT`, `so_don_huy` đếm đơn `HUY`, `tong_tien_giam` cộng `tien_giam` của đơn `HOAN_TAT` cùng ca. Chỉ số và tổng tiền không có đơn phù hợp bằng 0. Ca chưa có đơn có tiền mặt kỳ vọng bằng tiền đầu ca. `dong_luc`, hai khoản thực nhập và chênh lệch đều là `null`.

```json
{
  "id": 21,
  "chi_nhanh_id": 1,
  "nguoi_dung_id": 7,
  "tien_dau_ca": 500000,
  "mo_luc": "2026-12-12T00:00:00.000Z",
  "dong_luc": null,
  "trang_thai": "DANG_MO",
  "ghi_chu": "Mở ca sáng",
  "doanh_thu_ca": 500000,
  "tien_mat_ky_vong": 800000,
  "tien_ck_ky_vong": 200000,
  "tien_mat_thuc_te": null,
  "tien_ck_thuc_te": null,
  "tien_chenh_lech": null,
  "so_don_hoan_tat": 2,
  "so_don_huy": 1,
  "tong_tien_giam": 20000
}
```

### 13.3. POST mở ca và giao thức C16/C17

`POST /api/ca-lam/mo` chỉ cho `QUAN_LY` và giữ HTTP `200` khi thành công. Body phải là JSON object, bắt buộc `chi_nhanh_id` và `tien_dau_ca`, tùy chọn `ghi_chu`. Từ chối trường ngoài danh sách. Chi nhánh xác nhận phải nằm trong body. `chi_nhanh_id` là số JSON nguyên dương an toàn. `tien_dau_ca` là số JSON nguyên từ 0 đến `Number.MAX_SAFE_INTEGER`. Giá trị sai kiểu hoặc ngoài miền trả `400 VALIDATION`. `ghi_chu` khi gửi phải là chuỗi, trim hai đầu và lưu SQL NULL nếu rỗng sau trim. Bỏ trường lưu SQL NULL. `null` hoặc chuỗi chứa NUL trả `400 VALIDATION`. [Kiểu TEXT trong PostgreSQL 15](https://www.postgresql.org/docs/15/datatype-character.html)

```json
{
  "chi_nhanh_id": 1,
  "tien_dau_ca": 500000,
  "ghi_chu": "Mở ca sáng"
}
```

Server xác thực JWT và kiểm vai trò trước khi đọc body bằng parser JSON cục bộ. Body rỗng, JSON sai, thiếu hoặc sai Content-Type dẫn đến body không hợp lệ trả `400 VALIDATION`. Body quá lớn trả `413 VALIDATION`, charset hoặc content encoding không hỗ trợ trả `415 VALIDATION`. Khi transport đã ngắt, client có thể không nhận được response. [Parser route mở ca](../backend/src/routes/caLam.js#L27)

`chi_nhanh_id` là ngữ cảnh đã xác nhận trên app. Server lấy ID người gọi từ middleware và dùng một transaction `READ COMMITTED` với cùng một client.

1. Khóa dòng `nguoi_dung` của người gọi bằng `SELECT ... FOR UPDATE`. Đọc lại vai trò, trạng thái khóa và chi nhánh sau khi lấy khóa.
2. Tài khoản không còn tồn tại trả `401 UNAUTHORIZED`. Tài khoản đã khóa trả `403 TAI_KHOAN_BI_KHOA`. Vai trò quản lý hoặc phạm vi chi nhánh không còn hợp lệ trả `403 FORBIDDEN`. Ngữ cảnh trong body khác chi nhánh vừa đọc trả `409 CHI_NHANH_DA_THAY_DOI`. App cần tải lại và yêu cầu xác nhận trước khi gửi yêu cầu mới.
3. Khóa dòng chi nhánh bằng `FOR SHARE` sau khi khóa người dùng. Chi nhánh không tồn tại sau khi xác thực ngữ cảnh trả `404 NOT_FOUND`. Chi nhánh tạm nghỉ trả `409 CHI_NHANH_TAM_NGHI`. Giữ thứ tự khóa **người dùng trước, chi nhánh sau**, tương thích phía nhân viên.
4. INSERT nếu thỏa điều kiện, kiểm tra DTO từ `RETURNING` rồi commit trước khi gửi thành công. Hai partial unique index hiện hành là `ux_ca_lam_mo_theo_chi_nhanh` và `ux_ca_lam_mo_theo_nguoi_dung`. Chỉ SQLSTATE `23505` mang đúng một trong hai tên index này trả `409 DA_CO_CA_MO`. Lỗi ngoài dự kiến đi qua rollback của transaction helper và trả `500 INTERNAL`. Client không tự gửi lại khi chưa xác định kết quả commit.

Response là đối tượng `DANG_MO` có đúng 14 trường chung theo mục 13.6. Ca mới có doanh thu và chuyển khoản kỳ vọng bằng 0, tiền mặt kỳ vọng bằng tiền đầu ca. Thời điểm đóng, hai khoản thực tế và chênh lệch là `null`. Ba chỉ số UC-04 chỉ có trong GET ca hiện tại. Ví dụ response mở ca với các giá trị minh họa.

```json
{
  "id": 21,
  "chi_nhanh_id": 1,
  "nguoi_dung_id": 7,
  "tien_dau_ca": 500000,
  "mo_luc": "2026-12-12T00:00:00.000Z",
  "dong_luc": null,
  "trang_thai": "DANG_MO",
  "ghi_chu": "Mở ca sáng",
  "doanh_thu_ca": 0,
  "tien_mat_ky_vong": 500000,
  "tien_ck_ky_vong": 0,
  "tien_mat_thuc_te": null,
  "tien_ck_thuc_te": null,
  "tien_chenh_lech": null
}
```

| Giao dịch kết thúc trước | Kết quả của giao dịch chờ |
| --- | --- |
| Mở ca commit, ca vẫn mở | Khóa hoặc điều chuyển nhận `409 NHAN_VIEN_DANG_CO_CA_MO` từ API nhân viên. |
| Khóa nhân viên commit | Mở ca nhận `403 TAI_KHOAN_BI_KHOA`. |
| Điều chuyển commit | Mở ca từ ngữ cảnh cũ nhận `409 CHI_NHANH_DA_THAY_DOI`. |
| Mở ca rollback | Khóa/điều chuyển có thể tiếp tục nếu không còn ca mở và đáp ứng điều kiện hiện hành. |

Hai phía dùng `READ COMMITTED` và `FOR UPDATE` trên cùng dòng `nguoi_dung`. Phía nhân viên kiểm ca mở theo ID người dùng bằng câu truy vấn riêng sau khi lấy khóa. Phía mở ca đọc lại tài khoản rồi khóa chi nhánh trước INSERT. 02.04 đã đối chiếu source và HTTP mock. 02.07 đã quan sát phiên giữ khóa, phiên chờ và đối chiếu trạng thái sau commit hoặc rollback trong cả tám ca C16 qua HTTP thật. [Transaction nhân viên](../backend/src/controllers/employeeController.js#L149) · [Transaction mở ca](../backend/src/controllers/caLamController.js#L115) · [Kết quả C16](week13/evidence/W13-FINAL-02-shifts-employees.md#c16--tám-kịch-bản-http-đồng-thời)

### 13.4. PATCH chốt ca theo C17

`PATCH /api/ca-lam/:id/chot` chỉ dành cho `QUAN_LY`. ID ca trên URL chỉ gồm chữ số thập phân, trong khoảng 1 đến `Number.MAX_SAFE_INTEGER`. Body là JSON object, bắt buộc `tien_mat_thuc_te` và `tien_ck_thuc_te`, đều là số JSON nguyên an toàn không âm. `ghi_chu` tùy chọn theo mục 13.8. Server từ chối trường ngoài whitelist, kể cả ID, người mở, chi nhánh, doanh thu, số tiền kỳ vọng và chênh lệch do client gửi. Hai khoản thực nhập phải nằm trong body.

```json
{
  "tien_mat_thuc_te": 780000,
  "tien_ck_thuc_te": 190000,
  "ghi_chu": "Đối soát tiền cuối ca"
}
```

Route xác thực và kiểm vai trò trước parser JSON cục bộ. Body không hợp lệ trả `400 VALIDATION`. Giới hạn body hoặc charset/encoding không hỗ trợ lần lượt trả `413 VALIDATION` hoặc `415 VALIDATION`. Validation xong mới mở transaction.

Trong transaction `READ COMMITTED`, trước hết khóa `nguoi_dung FOR UPDATE` rồi đọc lại tài khoản, vai trò và chi nhánh. Nếu tài khoản biến mất thì trả `401 UNAUTHORIZED`. Tài khoản bị khóa trả `403 TAI_KHOAN_BI_KHOA`. Vai trò hoặc chi nhánh không hợp lệ trả `403 FORBIDDEN`. Kế tiếp lấy khóa `FOR UPDATE` của P1 trên dòng ca. Ca không tồn tại trả `404 NOT_FOUND`. Quản lý phải là người mở ca và vẫn thuộc chi nhánh của ca. Ngoài quyền trả `403 FORBIDDEN` trước khi kiểm trạng thái, truy vấn đơn hoặc tính số liệu. Ca đã đóng trong phạm vi quyền trả `409 CA_DA_DONG`. Chi nhánh tạm nghỉ vẫn được chốt ca đang tồn tại.

Còn đơn `CHO_PHA` hoặc `DANG_PHA` thì giữ `409 CON_DON_CHUA_KET_THUC`. Mảng `ma_don` nằm ở cấp ngoài `error` theo envelope hiện hành của P1.

```json
{
  "error": { "code": "CON_DON_CHUA_KET_THUC", "message": "Còn đơn chưa kết thúc" },
  "ma_don": ["DON-001", "DON-002"]
}
```

Nếu đủ điều kiện, server tổng hợp `thanh_tien` của đơn `HOAN_TAT` thuộc ca, ghi snapshot và đúng hai khoản thực nhập. Tiền chênh lệch có thể âm, dương hoặc bằng 0. Bỏ ghi chú giữ giá trị hiện tại, gửi chuỗi rỗng sau trim xóa ghi chú thành SQL NULL. UPDATE chỉ tác động ca `DANG_MO` theo ID. Nếu UPDATE không tác động dòng nào, trả `409 CA_DA_DONG`. Sau khi kiểm DTO từ RETURNING và COMMIT xong, trả `200` với đối tượng `DA_DONG` đúng 14 trường. [Controller chốt ca](../backend/src/controllers/caLamController.js#L224)

### 13.5. GET lịch sử ca theo C18

`GET /api/ca-lam` trả `200` với mảng JSON trực tiếp, mỗi ca có 14 trường theo mục 13.6. Chủ chuỗi có thể bỏ chi nhánh để xem toàn chuỗi hoặc chỉ định một chi nhánh, kể cả chi nhánh tạm nghỉ. Chi nhánh không có ca phù hợp trả `200 []`. Quản lý đọc mọi ca tại chi nhánh hiện tại do middleware đọc từ DB, kể cả ca của quản lý khác. Chi nhánh tài khoản thiếu hoặc không hợp lệ, hoặc yêu cầu ID hợp lệ của chi nhánh khác, trả `403 FORBIDDEN`. Sau điều chuyển, quyền đọc theo chi nhánh hiện tại. Ca lịch sử vẫn giữ chi nhánh và người mở đã lưu.

| Query tùy chọn | Quy tắc |
| --- | --- |
| `chi_nhanh_id` | Chuỗi chỉ gồm chữ số thập phân, biểu diễn ID từ 1 đến `Number.MAX_SAFE_INTEGER`. |
| `trang_thai` | Chỉ nhận đúng `DANG_MO` hoặc `DA_DONG`. Bỏ tham số thì lấy cả hai trạng thái. |
| `tu`, `den` | Ngày lịch có thật dạng `YYYY-MM-DD`, năm từ 0001 đến 9999. Có thể bỏ cả hai, gửi từng cận hoặc gửi cả hai với `tu <= den`. |

Tham số rỗng, lặp, dạng array/object hoặc sai định dạng trả `400 VALIDATION`. Lịch sử lọc `mo_luc` theo `Asia/Ho_Chi_Minh`, bao gồm 00:00 ngày `tu` và loại trừ 00:00 ngày kế tiếp của `den`. Ví dụ `tu=2026-12-12&den=2026-12-12` tương ứng `[2026-12-11T17:00:00Z, 2026-12-12T17:00:00Z)`. Tối đa 200 ca sau bộ lọc, sắp xếp theo `mo_luc DESC, id DESC`. Khoảng ngày không có giới hạn 366 ngày của API báo cáo. API đọc dữ liệu bằng một câu SQL và trả `[]` khi không có kết quả. [Controller lịch sử](../backend/src/controllers/caLamController.js#L398)

Ví dụ mảng lịch sử với một ca mở và một ca đóng.

```json
[
  {
    "id": 21,
    "chi_nhanh_id": 1,
    "nguoi_dung_id": 7,
    "tien_dau_ca": 500000,
    "mo_luc": "2026-12-12T08:00:00.000Z",
    "dong_luc": null,
    "trang_thai": "DANG_MO",
    "ghi_chu": null,
    "doanh_thu_ca": 300000,
    "tien_mat_ky_vong": 800000,
    "tien_ck_ky_vong": 0,
    "tien_mat_thuc_te": null,
    "tien_ck_thuc_te": null,
    "tien_chenh_lech": null
  },
  {
    "id": 20,
    "chi_nhanh_id": 1,
    "nguoi_dung_id": 7,
    "tien_dau_ca": 500000,
    "mo_luc": "2026-12-12T00:00:00.000Z",
    "dong_luc": "2026-12-12T08:00:00.000Z",
    "trang_thai": "DA_DONG",
    "ghi_chu": "Đối soát tiền cuối ca",
    "doanh_thu_ca": 500000,
    "tien_mat_ky_vong": 800000,
    "tien_ck_ky_vong": 200000,
    "tien_mat_thuc_te": 780000,
    "tien_ck_thuc_te": 190000,
    "tien_chenh_lech": -20000
  }
]
```

### 13.6. DTO và công thức đối soát

DTO chung có 14 trường. GET ca hiện tại có thêm đúng ba trường UC-04 ở mục 13.2. `id`, `chi_nhanh_id`, `nguoi_dung_id` là số nguyên dương. ID trên URL dùng chữ số thập phân và nằm trong miền số nguyên an toàn của JavaScript. `mo_luc` và `dong_luc` dùng timestamp ISO-8601 UTC khi có giá trị. `trang_thai` là chuỗi `DANG_MO` hoặc `DA_DONG`. `ghi_chu` là chuỗi hoặc `null`. Tiền trả bằng số nguyên đồng hoặc `null` theo bảng. Trường `tien_dau_ca` là số nguyên không âm đã lưu cho cả hai trạng thái.

| Trường số liệu | `DANG_MO` | `DA_DONG` |
| --- | --- | --- |
| `doanh_thu_ca` | Tổng `thanh_tien` của đơn `HOAN_TAT` trong ca | Snapshot đã lưu |
| `tien_mat_ky_vong` | `tien_dau_ca` + tổng `thanh_tien` của đơn `HOAN_TAT` thanh toán `TIEN_MAT` | Snapshot đã lưu |
| `tien_ck_ky_vong` | Tổng `thanh_tien` của đơn `HOAN_TAT` thanh toán `CHUYEN_KHOAN` | Suy từ snapshot khi đủ và nhất quán |
| `tien_mat_thuc_te`, `tien_ck_thuc_te` | `null` | Giá trị thực nhập đã lưu |
| `tien_chenh_lech` | `null` | Chênh lệch tiền mặt đã lưu |
| `dong_luc` | `null` | Thời điểm đóng đã lưu |

Tiền đầu ca không tính vào doanh thu. Đơn hủy và đơn chưa hoàn tất không tính vào các tổng. `tien_ck_thuc_te` là số người dùng nhập. Chênh lệch chuyển khoản có thể tính khi hiển thị bằng số thực tế trừ số kỳ vọng nếu đủ hai giá trị.

Ca vừa chốt trả `tien_ck_ky_vong` từ tổng chuyển khoản đã kiểm trong transaction. Giá trị này phải khớp `doanh_thu_ca - (tien_mat_ky_vong - tien_dau_ca)` với snapshot mới. Snapshot mới thiếu, bất nhất hoặc chứa số tiền bắt buộc ngoài miền số nguyên an toàn trả `500 INTERNAL` và rollback. GET lịch sử chỉ tổng hợp đơn cho các ca `DANG_MO` trong tập đã lọc. Ca `DA_DONG` trả snapshot đã lưu và suy riêng `tien_ck_ky_vong` theo mục 13.8.

Ví dụ response chốt ca khi tiền đầu ca 500.000 đồng, đơn hoàn tất tiền mặt 300.000 đồng, chuyển khoản 200.000 đồng và có thêm đơn hủy 100.000 đồng.

```json
{
  "id": 21,
  "chi_nhanh_id": 1,
  "nguoi_dung_id": 7,
  "tien_dau_ca": 500000,
  "mo_luc": "2026-12-12T00:00:00.000Z",
  "dong_luc": "2026-12-12T08:00:00.000Z",
  "trang_thai": "DA_DONG",
  "ghi_chu": "Đối soát tiền cuối ca",
  "doanh_thu_ca": 500000,
  "tien_mat_ky_vong": 800000,
  "tien_ck_ky_vong": 200000,
  "tien_mat_thuc_te": 780000,
  "tien_ck_thuc_te": 190000,
  "tien_chenh_lech": -20000
}
```

### 13.7. Mã lỗi

Cấu trúc chung là `{"error":{"code":"...","message":"..."}}`. Riêng lỗi còn đơn có thêm `ma_don` ở cấp ngoài.

| HTTP | Mã | Nguồn và điều kiện |
| --- | --- | --- |
| `400` | `VALIDATION` | Quy ước hiện hành. Request sai kiểu, thiếu trường bắt buộc, ID/ngày sai, query lặp hoặc body sai. |
| `401` | `UNAUTHORIZED` | Token thiếu, sai, hết hạn hoặc tài khoản không còn tồn tại tại auth hay lần đọc lại dưới khóa ở mở/chốt ca. |
| `403` | `FORBIDDEN` | Auth/phân quyền hiện hành. Sai vai trò, sai phạm vi chi nhánh hoặc chốt ca người khác mở. |
| `403` | `TAI_KHOAN_BI_KHOA` | Tài khoản bị khóa tại auth hoặc tại lần đọc lại dưới khóa khi mở/chốt ca. |
| `404` | `NOT_FOUND` | Không thấy ca mở phù hợp, ca cần chốt không tồn tại hoặc chi nhánh mở ca không tồn tại sau khi xác thực ngữ cảnh. |
| `409` | `DA_CO_CA_MO`, `CA_DA_DONG`, `CON_DON_CHUA_KET_THUC` | Mã của ca làm P1, giữ nguyên. |
| `409` | `CHI_NHANH_TAM_NGHI` | Kế thừa mã nghiệp vụ đang dùng ở nhân viên/đặt món cho trường hợp mở ca tại chi nhánh tạm nghỉ. |
| `409` | `CHI_NHANH_DA_THAY_DOI` | Mã mới theo C16 khi ngữ cảnh mở ca khác chi nhánh vừa đọc dưới khóa. |
| `409` | `NHAN_VIEN_DANG_CO_CA_MO` | Mã hiện hành của API nhân viên khi khóa hoặc điều chuyển. |
| `413` | `VALIDATION` | Parser JSON cục bộ của route ghi gặp body vượt giới hạn. |
| `415` | `VALIDATION` | Parser JSON cục bộ của route ghi gặp charset hoặc encoding không hỗ trợ. |
| `500` | `INTERNAL`, `CAU_HINH_SAI` | Lỗi hệ thống, số liệu bắt buộc vượt miền an toàn hoặc lỗi cấu hình xác thực. |

### 13.8. Quyết định kỹ thuật đã duyệt

- **Ghi chú.** `ghi_chu` tùy chọn ở cả mở và chốt. Nếu gửi, giá trị phải là chuỗi JSON không chứa NUL. Trim hai đầu, chuỗi rỗng sau trim lưu SQL NULL. `null` và kiểu khác trả `400 VALIDATION`. Mở ca bỏ trường thì lưu NULL, chốt ca bỏ trường thì giữ giá trị đã lưu. Cả hai trả giá trị ghi chú từ DB.
- **Snapshot lịch sử.** Ca `DA_DONG` giữ nguyên các giá trị đã lưu, kể cả khi khác tổng đơn hiện tại hoặc chênh lệch đã lưu khác phép tính hiện tại. Trường snapshot thiếu giữ `null`. Lịch sử không tính lại từ đơn để thay thế snapshot. Chỉ suy `tien_ck_ky_vong = doanh_thu_ca - (tien_mat_ky_vong - tien_dau_ca)` khi đủ doanh thu, tiền mặt kỳ vọng và tiền đầu ca biểu diễn chính xác. Phần tiền mặt từ đơn phải nằm trong khoảng từ 0 đến doanh thu. Nếu thiếu căn cứ hoặc phần tiền mặt nằm ngoài khoảng, chỉ `tien_ck_ky_vong` trả `null`. Tiền chuyển khoản thực nhập và chênh lệch đã lưu không tham gia phép suy này. Ca `DANG_MO` trả tổng đơn hoàn tất đúng ca. Khi chưa có đơn hoàn tất, doanh thu và chuyển khoản kỳ vọng là 0, mặt kỳ vọng bằng tiền đầu ca. Tiền thực nhập, chênh lệch và thời điểm đóng đều là `null`.
- **Miền số nguyên an toàn.** GET lịch sử đọc ID, tiền, aggregate và snapshot dưới dạng text từ SQL để kiểm trước khi serialize. ID phải dương, tiền không âm trừ chênh lệch có dấu. Giá trị số bắt buộc không biểu diễn hợp lệ trong miền số nguyên an toàn trả `500 INTERNAL` cho cả request. Trường được phép `null` giữ đúng `null`. GET ca hiện tại và PATCH chốt giữ cách kiểm biên đã nghiệm thu. Khi chốt, dùng BigInt để cộng tiền đầu ca với tiền mặt từ đơn, lưu đúng hai khoản thực nhập và chênh lệch, kiểm RETURNING trong transaction. Parser BIGINT/NUMERIC chung giữ nguyên.
- **Chỉ số UC-04.** GET ca hiện tại trả ba trường ở mục 13.2. Chúng là số liệu tạm tính theo cùng ca. DTO của các endpoint khác dùng 14 trường chung, schema tiếp tục dùng các cột snapshot hiện có.
- **Parser và khóa chi nhánh.** Hai route ghi dùng chung router `routeMoCa`, là tên export lịch sử, mount trước parser chung theo C14. Mỗi route xác thực và kiểm quyền trước parser cục bộ. Mở ca khóa người dùng trước rồi khóa chi nhánh `FOR SHARE` và trả `404 NOT_FOUND` nếu thiếu chi nhánh sau khi xác thực ngữ cảnh. [Thứ tự mount](../backend/src/app.js#L9) · [Parser hai route ghi](../backend/src/routes/caLam.js#L26)
- **Kiểm quyền lúc chốt.** Trong transaction chốt, khóa người dùng trước, đọc lại trạng thái tài khoản, vai trò và chi nhánh, rồi khóa ca. Kiểm đúng người mở và chi nhánh trước khi cung cấp trạng thái ca hay danh sách đơn. Giữ kiểm tra đơn chưa kết thúc và lỗi chốt lặp của P1. Triển khai đã kiểm bằng HTTP mock ở 02.05.

## 14. API tính tiền và tạo đơn — Giai đoạn 3

<a name="14-api-tính-tiền-và-tạo-đơn--dự-thảo-giai-đoạn-3"></a>

**Trạng thái.** D01–D13 và triển khai 03.02–03.05 đã nghiệm thu. QA PostgreSQL local 03.06 đã phục hồi DQ-01, H07 và H01. Final Gate vẫn BLOCKED và được dời sang giai đoạn 7 theo QA-DEBT-03.06. Phần kiểm mã công khai giữ hợp đồng §9.7. [Evidence 03.06](week13/evidence/W13-FINAL-03-pricing-orders.md#u-w13-final-0306--postgresql-integration-và-concurrency-qa)

### 14.1. Endpoint, quyền và DTO

| API | Quyền | Success và tác dụng |
| --- | --- | --- |
| `POST /api/don-hang/tam-tinh` | Công khai | 200 với `ban`, `chi_tiet`, `tong_tien_hang`, `tien_giam`, `thanh_tien`, `ma_giam_gia`. Đọc giá theo bàn. |
| `POST /api/ma-giam-gia/kiem-tra` | Công khai | 200 với `hop_le`, `so_tien_giam`, `thanh_tien`. Mã không áp dụng được thêm `loi: {code,message}`, vẫn 200, giảm 0 và thành tiền bằng tổng trước giảm. |
| `POST /api/don-hang` | Khách vãng lai không gửi Authorization hoặc KHACH có Bearer hợp lệ | 201 tạo mới hoặc 200 replay hợp lệ. Đúng sáu trường `id`, `ma_don`, `trang_thai`, `tong_tien_hang`, `tien_giam`, `thanh_tien`. |

Quote/check kiểm bàn đang dùng và chi nhánh hoạt động. Hai route đọc báo giá khi gọi, không kiểm ca mở và không giữ giá hoặc lượt voucher. Create mới kiểm ca mở và tính lại trong transaction. Mô hình giá và DTO đều dùng chung engine. Client hiển thị số tiền server trả sau tạo. [Quote](../backend/src/controllers/orderController.js#L148) · [Kiểm mã](../backend/src/controllers/voucherController.js#L20) · [Luồng tạo](../backend/src/controllers/orderController.js#L201)

### 14.2. Request và validation

Body là JSON object. `ban_id` và mọi ID lựa chọn là số nguyên JSON dương an toàn. Mỗi request gửi đúng một alias `mon` hoặc `items`, là mảng không rỗng. Mỗi dòng là object chứa `mon_id` và `so_luong` nguyên 1–99. `tuy_chon_id` và `topping_id` có thể bỏ qua để dùng mảng rỗng. Nếu gửi, mỗi trường là mảng phẳng ID hợp lệ, không trùng trong chính mảng đó của dòng. Nhiều dòng cùng món được giữ riêng.

| Trường bổ sung | Quy tắc |
| --- | --- |
| `ghi_chu` | Dòng món và root create cho phép bỏ qua hoặc `null`. Chuỗi trim, rỗng thành `null`, tối đa 255 ký tự sau trim và không chứa NUL. |
| `ma` | Chỉ kiểm mã. Chuỗi bắt buộc khác rỗng sau trim, giữ nguyên hoa/thường. |
| `ma_giam_gia` | Quote/create tùy chọn. Chuỗi trim và giữ hoa/thường. Thiếu, `null` hoặc rỗng sau trim là không áp mã. |
| `ma_client` | Chỉ create. UUID chuỗi theo mẫu hex có dấu gạch ngang, trim và lowercase. Giữ validator hiện có. |
| `phuong_thuc_tt` | Chỉ create. `TIEN_MAT` hoặc `CHUYEN_KHOAN`. Mặc định `TIEN_MAT` khi thiếu. Null, kiểu sai hoặc enum sai trả 400. |
| Giá và ngữ cảnh do client khai báo | Bỏ qua `gia`, `don_gia`, `gia_co_ban`, `phu_thu`, `thanh_tien`, `tong_tien`, `tong_tien_hang`, `tien_giam` ở root và dòng kể cả sai kiểu. `chi_nhanh_id`, `khach_id` và các field dư không tham gia tính tiền hoặc replay. |

Hai cờ nhóm độc lập. `bat_buoc=true` yêu cầu ít nhất một và `chon_nhieu=false` giới hạn tối đa một. Tùy chọn/topping phải đang dùng và được gán cho món. Món phải đang bán, có cấu hình giá tại chi nhánh và chưa hết hàng. Giá cơ bản 0 hợp lệ.

Ví dụ create. Quote dùng cùng `ban_id`, `mon` và `ma_giam_gia`. Kiểm mã dùng `ma` thay cho `ma_giam_gia`.

```json
{
  "ban_id": 1,
  "mon": [
    {"mon_id": 7, "tuy_chon_id": [2], "topping_id": [], "so_luong": 1, "ghi_chu": null}
  ],
  "ma_giam_gia": "ViDu10",
  "phuong_thuc_tt": "TIEN_MAT",
  "ma_client": "11111111-1111-4111-8111-111111111111"
}
```

### 14.3. Response mẫu

Quote trả `ban` gồm `id`, `ten_ban`, `chi_nhanh_id`, `chi_nhanh_ten`. Mỗi dòng `chi_tiet` có `mon_id`, `ten_mon`, `don_gia`, `phu_thu` mỗi đơn vị, `so_luong`, `thanh_tien`, `ghi_chu` nullable và hai danh sách `tuy_chon`/`topping`. Voucher là `null` hoặc `{ma,loai_giam,gia_tri}`.

```json
{
  "ban": {"id": 1, "ten_ban": "Bàn 01", "chi_nhanh_id": 1, "chi_nhanh_ten": "Chi nhánh A"},
  "chi_tiet": [
    {"mon_id": 7, "ten_mon": "Trà sữa", "don_gia": 29000, "phu_thu": 6000, "so_luong": 1, "thanh_tien": 35000,
     "ghi_chu": null, "tuy_chon": [{"id": 2, "ten": "L", "phu_thu": 6000}], "topping": []}
  ],
  "tong_tien_hang": 35000,
  "tien_giam": 3000,
  "thanh_tien": 32000,
  "ma_giam_gia": {"ma": "ViDu10", "loai_giam": "PHAN_TRAM", "gia_tri": 10}
}
```

Kiểm mã giữ hai dạng 200 theo §9.7.

```json
{"hop_le": true, "so_tien_giam": 3000, "thanh_tien": 32000}
```

```json
{"hop_le": false, "so_tien_giam": 0, "thanh_tien": 35000, "loi": {"code": "MA_HET_LUOT", "message": "Ma giam gia da het luot"}}
```

Create 201 và replay 200 cùng cấu trúc. Replay có mã và tiền đã lưu, trạng thái hiện tại của đơn.

```json
{"id": 101, "ma_don": "HD2612120101", "trang_thai": "CHO_PHA", "tong_tien_hang": 35000, "tien_giam": 3000, "thanh_tien": 32000}
```

### 14.4. Giá và lỗi

Đơn giá theo `mon_chi_nhanh` của chi nhánh suy từ bàn. Phụ thu một đơn vị bằng tổng phụ thu tùy chọn và giá topping. Thành tiền dòng bằng (giá cơ bản + phụ thu) × số lượng. Tổng hàng bằng tổng các dòng. Phần trăm lấy phần nguyên của tổng × tỷ lệ / 100 rồi áp trần nếu có. Số tiền cố định lấy giá trị cấu hình. Làm tròn phần giảm xuống bội 1.000 đồng, rồi kẹp từ 0 đến tổng hàng. Thành tiền bằng tổng hàng trừ tiền giảm. Backend tính số nguyên chính xác, chỉ serialize số JSON an toàn. [Engine](../backend/src/services/pricing.js)

| HTTP | Mã và phạm vi |
| --- | --- |
| 400 | `VALIDATION` khi sai dạng JSON, alias, kiểu hoặc giá trị. `BAN_KHONG_HOP_LE` khi bàn thiếu hoặc ngừng dùng. Các lỗi giỏ theo nghiệp vụ gồm `SO_LUONG_KHONG_HOP_LE`, `MON_KHONG_BAN_TAI_CN`, `MON_HET_HANG`, `TUY_CHON_KHONG_HOP_LE`, `TOPPING_KHONG_HOP_LE`. |
| 400 hoặc 200 | Sáu lỗi voucher giữ mã §9.7. Quote/create trả 400 với mã không áp dụng được, check trả 200 với `hop_le=false` nếu bàn và giỏ hợp lệ. |
| 401 / 403 | Create đã gửi Authorization sai dạng, JWT sai/hết hạn hoặc tài khoản không tồn tại trả `401 UNAUTHORIZED`. KHACH bị khóa trả `403 TAI_KHOAN_BI_KHOA`. Token quản trị hợp lệ trả `403 FORBIDDEN`. |
| 409 | `CHI_NHANH_TAM_NGHI`, `CHUA_MO_CA` khi tạo đơn mới hoặc `MA_CLIENT_XUNG_DOT` khi UUID đã dùng và không xác nhận được replay. |
| 413 / 415 | `VALIDATION` khi quá giới hạn parser hoặc charset/content encoding không hỗ trợ. |
| 500 | `INTERNAL` với lỗi hệ thống hoặc số DB/kết quả không thể biểu diễn an toàn. `CAU_HINH_SAI` khi JWT không có cấu hình hợp lệ. |

### 14.5. Create, replay và voucher trong transaction

Auth và cấu trúc request được kiểm trước lookup. Đơn đã commit cùng ý định có thể replay khi ca đã đóng, bàn tắt, chi nhánh tạm nghỉ, danh mục đổi, voucher tắt/hết hạn/hết lượt hoặc đơn đã đổi trạng thái. Comparator dùng cùng quy tắc ở lookup sớm, lookup sau khóa, khi điều kiện vận hành thất bại và khi bắt đúng `23505 uq_don_hang_ma_client` sau rollback. So principal guest/KHACH, bàn và chi nhánh gắn với bàn/đơn, voucher, payment, ghi chú và đa tập dòng món. Giữ bội số dòng, so ID tùy chọn/topping không phụ thuộc thứ tự, bỏ giá client và giá hiện tại. Guest đổi sang KHACH hoặc ngược lại là khác principal. Replay không repricing, sửa đơn, ghi log hay tăng lượt.

Dùng snapshot hiện có. Nếu phát hiện thiếu chi tiết hoặc liên kết voucher không xác minh được thì từ chối an toàn. FK khách/voucher có thể SET NULL khi xóa ngoài nghiệp vụ hiện có. Snapshot không phân biệt được mọi trường hợp mất liên kết, chẳng hạn khách đã bị xóa không còn ID hoặc voucher giảm 0 đã mất FK. Không backfill. API theo dõi/hủy bằng UUID giữ nguyên. [Comparator](../backend/src/services/orderReplay.js) · [Ma trận 03.01](week13/evidence/W13-FINAL-03-pricing-orders.md#g-idempotency)

```json
{"error":{"code":"MA_CLIENT_XUNG_DOT","message":"Ma yeu cau dat don da duoc su dung"}}
```

Đơn mới dùng một client `READ COMMITTED`. Kiểm bàn/chi nhánh, khóa ca mở `FOR UPDATE`, kiểm lại UUID, đọc giá, ghi đơn `CHO_PHA`, chi tiết, snapshot lựa chọn, log và tăng lượt có điều kiện trước COMMIT. Không gửi 201 trước khi COMMIT hoàn tất. Cả bước kiểm hạn voucher của create và bước UPDATE cuối dùng so sánh TIMESTAMPTZ tại `now()` của transaction PostgreSQL. Cờ bật, khoảng hiệu lực và lượt được kiểm ở UPDATE cuối. UPDATE cuối còn so phiên bản cấu hình đã đọc. UPDATE 0 dòng rollback và trả `409 BAO_GIA_DA_THAY_DOI` nếu phiên bản đã khác, hoặc `400 MA_HET_LUOT` nếu guard lượt/hiệu lực thất bại với cùng phiên bản. Transaction có thể kết thúc sau lúc voucher hết hạn nếu mốc bắt đầu còn trong hạn. Hai phương thức thanh toán là ghi nhận thủ công. [Transaction create](../backend/src/controllers/orderController.js#L201) · [Guard voucher](../backend/src/services/pricingService.js#L23)

Mất kết nối trong COMMIT có thể chưa biết kết quả. App giữ UUID, payload và principal của intent để xác minh hoặc replay. 03.06 đã kiểm trường hợp hủy nhận HTTP và replay sau COMMIT, chưa kiểm ngắt kết nối PostgreSQL đúng COMMIT. SQL đọc xác nhận `LPAD` có thể trùng hậu tố mã đơn sau sequence 9.999. Scope này giữ nguyên schema, ca làm và các endpoint đọc/trạng thái/hủy đơn. [Evidence runtime và cleanup](week13/evidence/W13-FINAL-03-pricing-orders.md#u-w13-final-0306--postgresql-integration-và-concurrency-qa)

## 15. API đơn hàng, theo dõi và trạng thái theo C19–C25

PM đã nghiệm thu 04.01–04.04 và duyệt C19–C25. Checkpoint 31/71 (43,66%), giai đoạn 4 đạt 4/6. Gate A chỉ đọc, kết luận **CONDITIONAL**. PM đã duyệt phương án B. 04.05-A.1 đã đạt readiness. Runtime 04.05-B và bàn giao Backend 04.06 đã kiểm thử Round 1. [Evidence Round 1](week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-12-runtime-qa-và-backend-handover) [Bằng chứng 04.05-A.1](week13/evidence/W13-FINAL-04-order-status.md#0405-a1--postgresql-qa-độc-lập-và-readiness) [Readiness và acceptance dự kiến](week13/evidence/W13-FINAL-04-order-status.md#0405-a--postgresql-readiness-và-kế-hoạch-runtime-qa) D01–D13 tiếp tục theo §14. [Evidence 04.03](week13/evidence/W13-FINAL-04-order-status.md#0403--public-uuid-capability-và-bảo-vệ-đơn-thành-viên) · [Evidence 04.04](week13/evidence/W13-FINAL-04-order-status.md#0404--patch-trạng-thái-log-điểm-và-chính-thức-hóa-cckt)

### 15.1. Quyết định, nguồn và tình trạng

Nguồn nghiệp vụ gồm INT4211 C.3 và Đề 1 về lỗi REST, phân vai, nhà hàng nhận đơn và khách theo dõi, hồ sơ tuần 9 về quyền và giao dịch UC-01/03/04, AGENTS §3, §6 và §7.4. Revision P1 đối chiếu là `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`. Số dòng trong bảng ghi cho revision P1. Link trỏ vị trí tương ứng trên ứng viên. [INT4211](../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Hồ sơ tuần 9](../final.docx) · [UC-01](use-case.md#uc-01-đặt-món-bằng-qr) · [UC-03](use-case.md#uc-03-cập-nhật-trạng-thái-đơn-kèm-âm-báo-đơn-mới) · [UC-04](use-case.md#uc-04-chốt-ca) · [AGENTS](../AGENTS.MD)

| Quyết định | Hành vi P1, căn cứ và ảnh hưởng | PM duyệt, phân loại và bằng chứng |
| --- | --- | --- |
| C19 | `orders.js:10–11` và `orderController.js:137,373,386` tra UUID cho cả guest và thành viên. AGENTS §6 mô tả public tracking guest, §7.4 yêu cầu quyền sở hữu của KHACH. UC-01 và D06–D10 gắn replay với principal. Ở baseline trước C19, UUID của đơn thành viên đủ để đọc hoặc hủy khi đơn đang chờ. | KT-05. Public UUID chỉ dành cho đơn guest. Thành viên dùng ID + JWT. C19-01–10 và các trạng thái/vai trò mở rộng đã có baseline 37 ca. `GET-P01/P02` và 18 ca hủy tập trung bảo toàn baseline ở 04.02. 04.03 đã triển khai giới hạn guest, đối chiếu đủ 37 ca HTTP mock. PostgreSQL chờ 04.05. [Router](../backend/src/routes/orders.js#L28) · [Public GET](../backend/src/controllers/orderController.js#L465) |
| C20 | `orderController.js:446–537`, `auth.js:37–64` dùng chi nhánh hiện tại từ DB và bỏ query của quản lý. AGENTS §3.4 và §6 yêu cầu không trả ngoài chi nhánh. Dữ liệu auth ngoài miền có thể gây bộ lọc sai hoặc dùng phạm vi không xác minh được. | KT-01/02 cho filter P1, KT-03 cho chặn ngữ cảnh không xác minh được. 04.02 trả 403 trong trường hợp đó, giữ 200 đúng phạm vi nếu query quản lý chỉ chi nhánh khác. `GET-A05–A12`. [Danh sách](../backend/src/controllers/orderController.js#L558) · [Auth](../backend/src/middleware/auth.js#L37) |
| C21 | `orderController.js:345–368,543–614` và `orderState.js:22–63` kiểm phạm vi trước khi đọc snapshot hoặc báo trạng thái ngoài quyền. AGENTS §5, §7.4 và INT4211 C.3 quy định mã lỗi và kiểm quyền phía server. | KT-01/02. Giữ 401/403/404 và lỗi trạng thái theo §15.5. `GET-A01–A13` xác nhận auth, thiếu đơn và chặn SELECT snapshot ngoài quyền. 04.02 kiểm miền ID trước so sánh. C22 public cancel đã nghiệm thu 04.03. PATCH giữ quyền và lỗi P1, bổ sung kiểm miền số và QA ở 04.04. [Chi tiết theo ID](../backend/src/controllers/orderController.js#L433) · [Helper chuyển trạng thái](../backend/src/services/orderState.js#L22) |
| C22 · Số và snapshot | `orderController.js:14–17,51–129,496–512` ép Number trước kiểm và ghép snapshot. `db.js:6` chuyển BIGINT theo AGENTS §3.2. 04.01 ghi nhận đầu vào bị làm tròn, hai khóa khác nhau trùng sau khi ép Number và DTO có thể sai. | KT-03. Bảo vệ miền số ở GET, cast text trong truy vấn đọc, dùng `docIdDb`/`soJson` rồi ghép. `GET-V01–V22`, `GET-N01–N18`. Kiểm driver, projection và cận ngày thật ở 04.05. [Validation GET](../backend/src/controllers/orderController.js#L21) · [Snapshot](../backend/src/controllers/orderController.js#L126) · [Helper số](../backend/src/services/pricing.js#L4) |
| C22 · Đóng gói DTO | `orderController.js:51–55` dùng `d.*` ở list và detail. C19, UC-01 và D06–D10 giới hạn mục đích dùng UUID. Hai GET xác thực cho vai trò vận hành không cần mã đó. | KT-05. 04.02 bỏ riêng `ma_client` khỏi SQL projection list và detail theo ID, giữ các trường còn lại và kiểu số. Public GET giữ trường UUID trong DTO guest. Phạm vi hiện tại theo §15.4. `GET-D01/D02/P01/P02`. [Projection](../backend/src/controllers/orderController.js#L90) |
| C22 · Parser và lý do hủy | `app.js:9` chạy parser trước route. `orderController.js:386–397` và `orderState.js:65–72` dùng trim và `.length`. Mock 04.01 cho thấy malformed trả 500 thật, NUL đến tham số ghi trong mô hình. Hành vi sai khi input client lỗi ảnh hưởng xử lý UI. | KT-03 cho parser public và tiền kiểm NUL, KT-05 cho quy tắc 255 Unicode code point đã duyệt. 04.03 thực hiện cho public cancel. 04.04 đồng bộ PATCH và đặt auth trước parser. C22 public cancel cũng kiểm BIGINT dạng text trước ghi và trước commit (KT-03). Driver, Unicode/NUL và rollback chờ 04.05. [Parser public](../backend/src/routes/orders.js#L31) · [Lý do và số liệu](../backend/src/controllers/orderController.js#L493) |
| C23 | `orderState.js:12–16` tính floor trên tiền sau giảm. `orderController.js:543–614` ghi trạng thái, số dư, lịch sử điểm và log trong transaction. AGENTS §1, §7.4 và UC-03 yêu cầu đúng giá trị và đúng một lần. | KT-01/02. Giữ công thức và transaction. 17 unit test P1 giữ PASS. 04.04 bảo vệ kiểu INTEGER và số dòng UPDATE điểm, oracle PATCH-D và PATCH-T. Kiểm một lần cộng điểm và rollback trên PostgreSQL ở 04.05. [Điểm](../backend/src/services/orderState.js#L12) · [Transaction trạng thái](../backend/src/controllers/orderController.js#L651) |
| C24 | `orderController.js:386–441,543–614` hủy bằng cập nhật trạng thái và log, giữ tiền và lượt voucher. AGENTS §7.3, §7.4 và §14.5 quy định tăng lượt tại create. | KT-01/02. Giữ lượt đã dùng khi hủy. Oracle hủy 04.01 và lượt tập trung 04.02 đối chiếu số lượt và tiền. Kiểm bằng SQL thật ở 04.05. [Hủy](../backend/src/controllers/orderController.js#L493) |
| C25 | `orderController.js:386–441,543–614` và `db.js:36–59` dùng khóa đơn, UPDATE kèm trạng thái cũ và COMMIT trước response. Count/page đọc hai statement. UC-03 yêu cầu polling và UC-04 chặn chốt ca khi còn đơn pending. Mô hình 04.01 xác nhận trace và ghi nhận giới hạn snapshot. | KT-01/02. Giữ thứ tự khóa, isolation và count/page riêng. Quan sát khóa, rollback và tương tác chốt ca trong 04.05. Quyền đúng thời điểm ghi hoặc snapshot xuyên hai statement cần căn cứ và phê duyệt riêng. [DB transaction](../backend/src/db.js#L36) · [C18](#134-patch-chốt-ca-theo-c17) |

04.04 dùng CC–KT theo quy tắc chung của đồ án. KT-04 và KT-06 không phát sinh. [Hai bảng chính thức §16](#16-quản-trị-thay-đổi-theo-cckt) · [Đối chiếu CC–KT](week13/evidence/W13-FINAL-04-order-status.md#0404--patch-trạng-thái-log-điểm-và-chính-thức-hóa-cckt)

### 15.2. GET danh sách đơn hàng

`GET /api/don-hang` dùng `Authorization: Bearer <jwt>`. CHU_CHUOI đọc toàn chuỗi hoặc lọc chi nhánh. QUAN_LY chỉ đọc chi nhánh hiện tại của tài khoản trong DB, server bỏ qua query `chi_nhanh_id` của vai trò này. KHACH nhận 403. Ngữ cảnh tài khoản và ID chi nhánh cần để giới hạn quyền phải an toàn, nếu không xác minh được trả 403. GET chỉ đọc dữ liệu.

| Query tùy chọn | Kiểu và quy tắc |
| --- | --- |
| `chi_nhanh_id` | Với CHU_CHUOI, ID dương, nguyên chính xác và không vượt `Number.MAX_SAFE_INTEGER`. Vắng hoặc rỗng thì đọc toàn chuỗi. Chi nhánh hợp lệ không có đơn cho kết quả rỗng. |
| `trang_thai` | `CHO_PHA`, `DANG_PHA`, `HOAN_TAT` hoặc `HUY`. Vắng hoặc rỗng thì bỏ lọc. |
| `tu`, `den` | Ngày lịch `YYYY-MM-DD`, theo `tao_luc` và `Asia/Ho_Chi_Minh`. `tu` gồm đầu ngày, `den` loại trừ đầu ngày kế tiếp. Có thể gửi riêng từng cận. Khi có cả hai, `tu ≤ den`. |
| `limit` | Số nguyên dương hữu hạn, mặc định 50 khi vắng hoặc rỗng. Cap ở 200 trước truy vấn, kể cả số nguyên lớn hữu hạn. |
| `offset` | Số nguyên chính xác không âm và không vượt `Number.MAX_SAFE_INTEGER`, mặc định 0 khi vắng hoặc rỗng. |

ID và phân trang giữ dạng số linh hoạt khi biểu diễn giá trị nguyên, gồm dạng khoa học, hexadecimal và khoảng trắng bao quanh. Các query số vẫn nhận mảng một giá trị theo cách Express phân tích query. Nhiều giá trị hoặc object bị từ chối. Số có phần lẻ bị Number làm tròn và số ngoài miền được chỉ định trả 400 `VALIDATION`. Sau lọc, sort `tao_luc DESC, id DESC`. `tong` là số hàng khớp trước phân trang, hai truy vấn count và page giữ riêng như P1. Ví dụ CHU_CHUOI gọi `GET /api/don-hang?chi_nhanh_id=2&trang_thai=CHO_PHA&limit=50`. Cùng request với quản lý chi nhánh 1 trả các đơn của chi nhánh 1.

Response 200 có envelope `{don_hang,tong,limit,offset}`. Header có các trường của bảng đơn trừ `ma_client` và hai tên `ten_ban`, `chi_nhanh_ten`. `mon` chứa `mon_id, ten_mon, so_luong, thanh_tien` của từng dòng lịch sử. Nếu trang trống, `don_hang` là mảng rỗng và `tong` vẫn đếm toàn bộ tập khớp.

```json
{"don_hang": [], "tong": 0, "limit": 50, "offset": 0}
```

Từ W13-FINAL-05 Round 2, count, trang và chi tiết của trang dùng cùng một snapshot PostgreSQL trong transaction chỉ đọc của request. Request tiếp theo đọc snapshot mới. Giữ nguyên bộ lọc, phạm vi, thứ tự, limit/offset và mã lỗi. [Bằng chứng count/page](week13/evidence/W13-FINAL-05-final-verification.md#sửa-lỗi-countpage)

### 15.3. GET chi tiết đơn theo ID

`GET /api/don-hang/:id` dùng JWT. ID dương, nguyên chính xác trong miền safe integer. CHU_CHUOI đọc mọi đơn. QUAN_LY đọc trong chi nhánh hiện hành ở DB. KHACH chỉ đọc đơn có `khach_id` đúng tài khoản. Guest nhận 401. Server xác minh quyền bằng ID chính xác trước khi đọc snapshot. Ví dụ KHACH đọc đơn của mình bằng `GET /api/don-hang/42`.

Response 200 là một object. Header giống list, dùng `chi_tiet` thay cho `mon`. Trường thời gian là chuỗi ISO-8601 UTC hoặc null theo dữ liệu. Các ID dương, số lượng và tiền là JSON number, tiền 0 vẫn hợp lệ. `khach_id`, `ca_lam_id` và `ma_giam_gia_id` giữ null khi thiếu liên kết. Chi tiết, tùy chọn/topping và giá tiếp tục đọc snapshot, không tính lại theo catalog. Mọi giá trị BIGINT cần giữ chính xác được đọc dạng text và kiểm miền trước serialize. Nếu số DB ngoài miền hợp đồng, trả lỗi chung cho toàn response.

```json
{
  "id": 42,
  "ma_don": "HD2609130042",
  "chi_nhanh_id": 2,
  "ban_id": 9,
  "khach_id": 7,
  "ca_lam_id": 15,
  "ma_giam_gia_id": null,
  "trang_thai": "CHO_PHA",
  "tong_tien_hang": 25000,
  "tien_giam": 0,
  "thanh_tien": 25000,
  "phuong_thuc_tt": "TIEN_MAT",
  "ghi_chu": null,
  "ly_do_huy": null,
  "tao_luc": "2026-12-13T01:00:00.000Z",
  "hoan_tat_luc": null,
  "huy_luc": null,
  "ten_ban": "Bàn 09",
  "chi_nhanh_ten": "Chi nhánh 2",
  "chi_tiet": [
    {
      "id": 72,
      "don_hang_id": 42,
      "mon_id": 11,
      "ten_mon": "Trà",
      "don_gia": 23000,
      "phu_thu": 2000,
      "so_luong": 1,
      "thanh_tien": 25000,
      "ghi_chu": null,
      "tuy_chon": [{"id": 3, "ten": "Ít đá", "phu_thu": 0}],
      "topping": [{"id": 8, "ten": "Thạch", "gia": 2000}]
    }
  ]
}
```

| HTTP | Mã lỗi cho hai GET |
| --- | --- |
| 400 | `VALIDATION` cho ID hoặc bộ lọc không hợp lệ. |
| 401 | `UNAUTHORIZED` với token thiếu, sai hoặc hết hạn. |
| 403 | `TAI_KHOAN_BI_KHOA` nếu tài khoản bị khóa. `FORBIDDEN` khi sai vai trò, sai chi nhánh/chủ đơn hoặc ngữ cảnh cần thiết không xác minh được. |
| 404 | `NOT_FOUND` với ID hợp lệ không có đơn ở route chi tiết. |
| 500 | `INTERNAL` với lỗi bất ngờ hoặc dữ liệu DB vượt miền số. Auth giữ lỗi cấu hình sẵn có `CAU_HINH_SAI`. |

```json
{"error": {"code": "INTERNAL", "message": "Loi he thong"}}
```

### 15.4. Public UUID theo C19

04.02 giữ phạm vi UUID của P1. Từ ứng viên 04.03, hai public route chỉ tra đơn có `khach_id IS NULL`. UUID hợp lệ được trim và chuẩn hóa chữ thường theo regex hiện hành. Các route không yêu cầu JWT. Header Authorization, kể cả thiếu, sai, hết hạn hoặc của chủ đơn, khách khác hay staff, không thay đổi phạm vi và actor. Đơn thành viên dùng GET theo ID và PATCH trạng thái với JWT theo quyền ở §15.3/§15.5. [Baseline và đối chiếu C19](week13/evidence/W13-FINAL-04-order-status.md#0403--public-uuid-capability-và-bảo-vệ-đơn-thành-viên)

| Request | Thành công | Lỗi nghiệp vụ với input hợp lệ |
| --- | --- | --- |
| `GET /api/don-hang/ma-client/:maClient` | 200, object chi tiết của guest ở mọi trạng thái. Giữ toàn bộ DTO public cũ, gồm `ma_client`, `chi_tiet`, giá và tên snapshot. | 404 `NOT_FOUND` với UUID đơn thành viên hoặc vắng mặt. 500 `INTERNAL` nếu dữ liệu guest ngoài miền số đã quy định. |
| `POST /api/don-hang/ma-client/:maClient/huy`, body JSON ở §15.5 | 200 nếu guest `CHO_PHA`. Giữ DTO sáu trường và log actor NULL. | 404 `NOT_FOUND` với UUID đơn thành viên hoặc vắng mặt. Guest `DANG_PHA` trả 400 `TRANSITION_KHONG_HOP_LE`. Guest `HOAN_TAT`/`HUY` trả 409 `DON_DA_KET_THUC`. Dữ liệu guest ngoài miền số trả 500 `INTERNAL`. |

UUID sai định dạng trả 400 `VALIDATION`. Với input hợp lệ, cả hai public route trả đúng cùng JSON dưới đây cho UUID đơn thành viên và UUID không tồn tại. GET giới hạn ngay khi lookup rồi mới đọc snapshot guest. POST tìm và khóa hàng với cùng điều kiện guest trong transaction P1. Hủy bị từ chối không ghi dữ liệu và rollback nếu đã mở transaction.

```json
{"error":{"code":"NOT_FOUND","message":"Khong tim thay don hang"}}
```

Schema dùng `khach_id NULL` để biểu thị guest. FK `ON DELETE SET NULL` có thể tạo cùng giá trị khi tài khoản chủ đơn từng bị xóa. Theo schema hiện tại, C19 chỉ phân biệt theo liên kết còn lưu. [Schema đơn](../backend/db/schema.sql#L365)

### 15.5. PATCH trạng thái, hủy và điểm

`PATCH /api/don-hang/:id/trang-thai` yêu cầu JWT. Thứ tự xử lý là xác thực, parser JSON cục bộ, validation request, khóa/kiểm quyền trên đơn và chạy state machine. Thiếu, sai hoặc hết hạn JWT trả 401 ngay cả khi JSON malformed. Tài khoản khóa trả 403 trước parser. ID phải biểu diễn số nguyên dương chính xác trong miền safe integer. Dạng số linh hoạt của §15.2 vẫn hợp lệ, số ngoài miền hoặc có phần lẻ bị làm tròn trả 400 trước lookup đơn.

Body object có `trang_thai` bắt buộc và `ly_do_huy` bắt buộc khi đích là `HUY`. Các field dư và lý do ở transition khác `HUY` được bỏ qua theo P1. Lý do hủy được trim, còn nội dung, không chứa NUL và tối đa 255 Unicode code point. Quyền và trạng thái terminal được xét trước validation lý do để giữ mã lỗi nghiệp vụ.

```json
{"trang_thai":"HUY","ly_do_huy":"Khach yeu cau huy"}
```

| Vai trò | Phạm vi cập nhật |
| --- | --- |
| CHU_CHUOI | Đơn ở mọi chi nhánh, theo transition hợp lệ. |
| QUAN_LY | Đơn thuộc chi nhánh hiện tại từ DB, theo transition hợp lệ. |
| KHACH | Chỉ hủy đơn của mình khi còn `CHO_PHA`. |
| Guest | 401 qua PATCH. Dùng UUID public của đơn guest theo §15.4. |

Staff chuyển `CHO_PHA → DANG_PHA → HOAN_TAT` hoặc hủy từ `CHO_PHA`/`DANG_PHA`. `HOAN_TAT` và `HUY` là terminal. Actor log lấy từ ID tài khoản do middleware đọc DB. Từ chối ngoài quyền trước khi trả trạng thái hoặc xử lý tiền. Nếu phạm vi tài khoản không xác minh được trả 403. ID, chi nhánh, khách nullable và tiền đọc dạng text và kiểm miền trước ghi. Cặp ID lookup và UPDATE phải khớp đơn đã khóa. Ứng viên trả tóm tắt sáu trường JSON number với ID và tiền, sau kiểm DTO trong transaction và sau COMMIT.

```json
{"id":42,"ma_don":"HD-MAU","trang_thai":"HOAN_TAT","tong_tien_hang":72600,"tien_giam":10000,"thanh_tien":62600}
```

| HTTP | Mã lỗi PATCH |
| ---: | --- |
| 400 | `VALIDATION` khi sai ID, body, enum hoặc lý do. JSON malformed, null, primitive, array hoặc body trống trả 400. Nếu request abort còn trả được response hoặc size mismatch, trả 400. Thiếu Content-Type đi qua kiểm body. `TRANSITION_KHONG_HOP_LE` khi staff yêu cầu bước sai. |
| 401 | `UNAUTHORIZED` khi thiếu/sai/hết hạn JWT hoặc tài khoản không còn tồn tại. |
| 403 | `TAI_KHOAN_BI_KHOA` nếu tài khoản khóa. `FORBIDDEN` khi sai vai trò, ngoài chi nhánh, sai chủ đơn, ngữ cảnh không xác minh được hoặc khách hủy đơn của mình ở `DANG_PHA`. |
| 404 | `NOT_FOUND` với ID hợp lệ không tồn tại. |
| 409 | `DON_DA_KET_THUC` khi caller có quyền gặp đơn terminal hoặc UPDATE trạng thái không còn tác động dòng. |
| 413 | `VALIDATION` khi body quá lớn. Dùng giới hạn parser đang có. |
| 415 | `VALIDATION` khi charset hoặc content encoding không hỗ trợ. |
| 500 | `INTERNAL` khi lỗi bất ngờ, số DB sai miền, ID RETURNING sai, điểm vượt miền hoặc UPDATE điểm không tác động đúng một khách. Auth giữ mã cấu hình hiện hành. |

```json
{"error":{"code":"INTERNAL","message":"Loi he thong"}}
```

Số điểm là `floor(thanh_tien / 10000)` tính nguyên từ tiền sau giảm. Chỉ cộng khi thành viên vừa chuyển hợp lệ sang `HOAN_TAT` và điểm dương. Cả mức cộng và số dư phải nằm trong miền INTEGER không âm, tối đa 2.147.483.647. Server dùng một UPDATE cộng nguyên tử với điều kiện số dư còn đủ miền và kiểm đúng một dòng trước khi ghi lịch sử điểm. Guest, điểm 0, hủy và hoàn tất lặp không sinh lịch sử điểm. Đơn trạng thái, số dư, lịch sử và log cùng transaction, giữ khóa đơn và predicate trạng thái cũ. Lỗi sau UPDATE rollback toàn bộ. Hủy không hoàn lượt voucher và giữ tiền, phương thức, món và lựa chọn snapshot. C18 chỉ thu tiền từ đơn `HOAN_TAT` khi chốt ca. [Controller](../backend/src/controllers/orderController.js#L651) · [State machine](../backend/src/services/orderState.js#L22) · [C18](#134-patch-chốt-ca-theo-c17)

Public POST nhận JSON object với `ly_do_huy` bắt buộc. Chuỗi được trim, phải còn nội dung, tối đa 255 Unicode code point và không chứa NUL. Sai kiểu hoặc thiếu lý do trả 400 `VALIDATION`. Field dư tiếp tục được bỏ qua.

```json
{"ly_do_huy":"Khach yeu cau huy"}
```

Public POST dùng parser cục bộ với cùng giới hạn body của Express hiện hành. Thứ tự xử lý là parser HTTP, định dạng UUID, lý do hủy rồi lookup guest.

| Trường hợp | HTTP | Mã |
| --- | ---: | --- |
| JSON malformed, null, primitive, array, body trống hoặc sai cấu trúc | 400 | `VALIDATION` |
| Request bị abort còn khả năng trả response, hoặc size mismatch | 400 | `VALIDATION` |
| Body quá lớn | 413 | `VALIDATION` |
| Charset hoặc encoding không hỗ trợ | 415 | `VALIDATION` |
| Lỗi parser ngoài dự kiến | 500 | `INTERNAL` |

Thiếu Content-Type đi qua kiểm body. Body không hợp lệ trả 400. Khi có nhiều lỗi, lỗi đầu tiên theo thứ tự xử lý được trả. Quy tắc JSON 404 chung áp dụng sau validation. [Parser cục bộ](../backend/src/routes/orders.js#L31) · [Xử lý hủy](../backend/src/controllers/orderController.js#L493)

Public cancel khóa đơn guest bằng `FOR UPDATE`. ID và ba trường tiền được đọc dạng text, kiểm miền trước khi ghi và kiểm lại DTO từ RETURNING trước khi transaction kết thúc. UPDATE kèm điều kiện trạng thái cũ, lưu `huy_luc`, lý do và đúng một log actor NULL. Chỉ trả 200 sau COMMIT. Hủy giữ nguyên giá, chi tiết, điểm, lịch sử điểm và lượt voucher. Public cancel và PATCH giữ cùng cấu trúc tóm tắt sáu trường.

```json
{
  "id":42,
  "ma_don":"HD-MAU",
  "trang_thai":"HUY",
  "tong_tien_hang":72600,
  "tien_giam":10000,
  "thanh_tien":62600
}
```

PM đã nghiệm thu 04.04 trên HTTP mock/unit. Gate A 04.05 khảo sát chỉ đọc và kết luận **CONDITIONAL**. Sau khi PM duyệt phương án B, 04.05-A.1 đã xác minh readiness trên PostgreSQL 15.20 QA riêng ở `127.0.0.1:55432 / nhom36_qa`. Baseline 5432 giữ nguyên 19/19 bảng, 66 đơn, 3 voucher và sequence 381. QA mới có baseline riêng 19 bảng, 66 đơn, 3 voucher và `seq_ma_don=1, is_called=false`. Guard kiểm danh tính cluster và quyền tester/observer. HBA IPv4 loopback/SCRAM cùng ledger đã qua probe. PM duyệt Gate B trong Round 1. Round 1 đã hoàn thành QA PostgreSQL local 50/50 mục acceptance, regression 910 PASS / 0 FAIL / 181 SKIP và bàn giao Backend HTTP/contract 04.06. E2E Android/Flutter ở giai đoạn 8. Checkpoint chờ BA/PO review và PM nghiệm thu. QA-DEBT-03.06 ở giai đoạn 7. Cluster QA 55432 đã dừng sau cleanup. [Evidence Round 1](week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-12-runtime-qa-và-backend-handover) Runtime đã kiểm driver, Unicode/NUL, biên INTEGER, khóa hàng, rollback và oracle chốt ca trên ứng viên QA local đã khóa. Quyền tại thời điểm ghi và snapshot count/page giữ OPEN/PARTIAL. QA-DEBT-03.06 vẫn thuộc giai đoạn 7. [Bằng chứng 04.05-A.1](week13/evidence/W13-FINAL-04-order-status.md#0405-a1--postgresql-qa-độc-lập-và-readiness)

### 15.6. Tương thích Backend · 04.06 Round 1

04.05-B đạt 50/50 acceptance trên PostgreSQL 15.20 QA riêng, gồm C18 và tương tác voucher/quote/create/replay. Contract request, DTO và mã lỗi §14–15 giữ nguyên. 04.06 đã bàn giao P2/P3. Ứng dụng Android và Flutter thực tế chưa chạy, chuyển E2E thiết bị sang giai đoạn 8. [Bàn giao P2/P3](week13/HANDOVER-ORDER-STATUS.md) · [Evidence Round 1](week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-12-runtime-qa-và-backend-handover)

Main `58b425127334fdcc03cd06b546e846441fa4a172` chứa checkpoint nhân viên đã merge. Các kết quả Runtime trong Round 1 thuộc ứng viên local. [PR #11](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/11)

## 16. Quản trị thay đổi theo CC–KT

PM chính thức hóa hai bộ luật bất biến cho toàn bộ đồ án ngày 13/12/2026. Định nghĩa KT lịch sử của P1 giữ nguyên.

CC xác lập căn cứ và sự cần thiết của việc can thiệp. KT ghi đúng phạm vi, bản chất và công việc thực tế sau triển khai. Mỗi mã CC áp dụng có phân tích, nguồn và bằng chứng. Một hạng mục có thể dùng nhiều mã. CC-10 đánh giá mức ảnh hưởng và phạm vi tối thiểu, quyền mở rộng thuộc PM. Mã không áp dụng ghi “Không áp dụng” hoặc “Không phát sinh”.

Quy tắc áp dụng cho P1–P4 trên Backend, Android và Flutter, gồm source, test, schema, cấu hình, hợp đồng tích hợp, tài liệu chung và riêng. Khi tiếp nhận công việc thành viên khác, thay chủ thể tương ứng và giữ bản chất KT. Công việc gốc của P4 ghi đúng nguồn gốc và bản chất. Hồ sơ thay đổi giữ đủ hai bảng định nghĩa và trạng thái áp dụng. Source, JSON, fixture và TAP dẫn đến các bảng qua evidence và manifest.

1. Xác định nguồn gốc và người phụ trách ban đầu.
2. Xác định hành vi hiện tại.
3. Đối chiếu yêu cầu nghiệp vụ, tài liệu và source.
4. Xác định CC tương ứng.
5. Thu thập bằng chứng trước thay đổi.
6. Đánh giá ảnh hưởng và phạm vi tối thiểu.
7. Lấy quyết định PM.
8. Triển khai đúng phạm vi.
9. Kiểm chứng và đối chiếu sau thay đổi.
10. Xác định KT.
11. Cập nhật hợp đồng, tài liệu và evidence.

Dùng source proof khi đã đủ căn cứ. Khi source chưa đủ, kiểm thử trước khi quyết định. Nếu PM yêu cầu trước/sau như C19, thực hiện đủ cả hai. Giữ định nghĩa và lịch sử đã duyệt. Đánh giá code qua yêu cầu và kết quả quan sát, tránh suy diễn về người viết hoặc đổi code chỉ vì cách trình bày.

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 04.04 | Áp dụng 04.05-A | Áp dụng 04.05-A.1 | Áp dụng Round 1 |
| --- | --- | --- | --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. State machine P1 và oracle ID, tiền, điểm ở PATCH-A/N/D. | Áp dụng. GA-01/02 đối chiếu đúng đích và snapshot. PG19–PGF là acceptance dự kiến. | Áp dụng. Đối chiếu system identifier qua control file và SQL, kiểm baseline độc lập trên QA. | Áp dụng. Oracle SQL riêng kiểm DTO, log, điểm, chốt ca và 50 mục acceptance. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Guard số, điểm nguyên tử, log và rollback ở PATCH-N/D/T. | Áp dụng. GA-02, GA-05/06 kiểm snapshot, exit guard, đóng phiên và không ghi. | Áp dụng. So snapshot 19/19 hai đầu trên cả hai cluster, xác minh các phiên trước khi dừng. | Áp dụng. Khóa worker, kiểm FK, rollback và so đủ 19 bảng trước và sau COMMIT cleanup. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Chặn so quyền bằng số bị làm tròn và che dữ liệu ngoài phạm vi ở PATCH-A03/A07/N06. | Áp dụng. Kết nối đúng loopback qua guard, không xuất credential, không dùng quyền ngoài cấp. | Áp dụng. ACL NTFS, IPv4 loopback, SCRAM, từ chối sai đích và lọc artifact. | Áp dụng. C19 kiểm 404 chung, guard ghim danh tính cluster và artifact loại credential/capability. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Quyền theo vai trò, chi nhánh hiện tại và chủ đơn ở PATCH-A. | Áp dụng. GA-03/05 đối chiếu ACL với quan hệ ledger. Chặn phiên ngoài phạm vi. | Áp dụng. Kiểm HBA thật, quyền hiệu lực từng bảng/sequence và ownership ledger hai role. | Áp dụng. Kiểm vai trò, chi nhánh hiện hành, hai role QA và quyền SELECT danh_gia duy nhất. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng đánh giá bảo toàn. DTO mutation giữ đúng sáu trường và không mở ra capability ở PATCH-N/D. | Áp dụng. Artifact chỉ chứa metadata cần thiết, count/hash và kế hoạch oracle DTO. | Áp dụng. Guard tách khỏi cấu hình app. Bằng chứng chỉ có metadata, count, hash và định nghĩa constraint. | Áp dụng. Đối chiếu DTO xác thực không có UUID, và phạm vi snapshot theo hợp đồng. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Giữ chuyển trạng thái, công thức điểm và lượt voucher ở PATCH-A/D/T08. | Áp dụng. PG19–PG25 và PG18X bám C18–C25, giữ quy tắc đã nghiệm thu. | Áp dụng ở mức đối chiếu phạm vi. Giữ C18–C25 và ma trận 50 mục. Readiness chứng minh điều kiện QA. | Áp dụng. PostgreSQL thật kiểm state machine, tiền sau giảm, điểm và giao thoa C18. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Parser và Unicode/NUL dùng cùng quy ước public ở PATCH-P/V. | Áp dụng. Giữ format snapshot/manifest, guard và cách nhận diện phiên lịch sử. | Áp dụng. Giữ thuật toán snapshot lịch sử, baseline tách riêng và định danh PID cùng backend_start. | Áp dụng. Giữ manifest lịch sử, ma trận 50 mục và đối chiếu 1.040 định danh test cũ. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Bảo toàn GET, C19 và các suite cũ qua Double Verification. | Áp dụng. Giữ source/adapter và tham chiếu acceptance liên module cùng ứng viên. | Áp dụng. Giữ nguyên adapter và test lịch sử. Adapter Gate B được đề xuất riêng sau phê duyệt. | Áp dụng. Bàn giao HTTP/contract P2/P3, giữ consumer và phân công hiện tại. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. INT4211 C.3 và UC-03/04 đối chiếu lỗi, quyền, transaction và điểm. | Áp dụng. Ma trận bám §13–16, UC-01/03/04 và evidence INT4211 đã đối chiếu. | Áp dụng. Giữ căn cứ INT4211 C.3, §13–16 và UC-01/03/04 cho acceptance nghiệp vụ. | Áp dụng. Đối chiếu C18–C25, INT4211 C.3, UC-01/03/04 và evidence QA. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng đánh giá phạm vi cho từng hạng mục. Chỉ thay PATCH và adapter trực tiếp, giữ khóa hiện hành. | Áp dụng. Chỉ khảo sát đọc, chọn prerequisite nhỏ nhất và đưa lựa chọn môi trường cho PM. | Áp dụng. Chỉ cấp quyền thử nghiệm cần thiết trên cluster mới và dùng advisory lock có timeout. | Áp dụng. Chỉ thay adapter/test, quyền đọc QA, Postman và tài liệu theo phạm vi PM. |

| Mã | Định nghĩa lịch sử | Áp dụng 04.04 | Áp dụng 04.05-A | Áp dụng 04.05-A.1 | Áp dụng Round 1 |
| --- | --- | --- | --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Giữ state machine, giao thức transaction và quy tắc điểm, log, voucher của P1. | Áp dụng. Giữ nguyên phần P1, guard, test/support đã nghiệm thu và manifest 87. | Áp dụng. Giữ nguyên source P1, schema/seed, guard và harness lịch sử theo manifest 87 file. | Áp dụng. Kế thừa nguyên trạng production source, schema/seed và guard lịch sử 04.04. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Bổ sung HTTP mock, oracle, lỗi từng bước ghi và hồi quy cho phần kế thừa. | Áp dụng. Bổ sung khảo sát đọc, negative control và kế hoạch kiểm chứng trước runtime. | Áp dụng. Bổ sung guard, probe và minh chứng môi trường QA độc lập ngoài repo. | Áp dụng. Thêm Runtime QA, oracle, hồi quy và bằng chứng tương thích Backend. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Áp dụng. Sửa parser, chặn NUL, bảo vệ ID/tiền/biên INTEGER và kiểm kết quả UPDATE điểm. | Không phát sinh. | Không áp dụng. Phạm vi là điều kiện môi trường QA. | Không áp dụng. Lượt chạy không ghi nhận lỗi source sản phẩm cần sửa. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh. | Không phát sinh. | Không áp dụng. Các chức năng đã đặc tả giữ nguyên phạm vi nghiệm thu trước đó. | Không áp dụng. Hành vi C18–C25 hiện hành đã được kiểm. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Áp dụng. Đồng bộ giới hạn 255 Unicode code point theo quyết định C22. | Không phát sinh. | Không áp dụng. Kế hoạch acceptance nghiệp vụ giữ nguyên. | Không áp dụng. Phạm vi Round 1 tập trung kiểm thử và bàn giao. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh. | Không phát sinh. | Không áp dụng. Cluster, guard và probe là hạ tầng chuẩn bị QA. | Không áp dụng. Không có chức năng nghiệp vụ mới. |

04.05-A áp dụng CC–KT cho guard, snapshot và negative control chỉ đọc. Giữ nguyên manifest 87 file. Hai bảng ghi riêng trạng thái của Gate A và 04.05-A.1. KT-01/02 ghi nhận source kế thừa và minh chứng môi trường QA. Round 1 giữ nguyên 87 file bảo vệ, thêm hai file kiểm thử để khóa ứng viên 89 file. C18–C25 và 50 mục acceptance đã chạy tại QA 55432 theo KT-01/02. [Bảng đối chiếu Gate A](week13/evidence/W13-FINAL-04-order-status.md#0405-a--postgresql-readiness-và-kế-hoạch-runtime-qa). Mỗi công việc dẫn tới source, evidence trước/sau và quyết định PM. Bảng ánh xạ CC bổ sung cho 04.02 và 04.03 dùng evidence đã nghiệm thu. [Quy trình trong AGENTS](../AGENTS.MD#12-quy-trình-cckt) · [Evidence và bảng đối chiếu 04.04](week13/evidence/W13-FINAL-04-order-status.md#0404--patch-trạng-thái-log-điểm-và-chính-thức-hóa-cckt)

### 16.1. Final Verification và đề xuất nghiệm thu giai đoạn 4

04.05 Final Verification **PASS**, 04.06 Backend HTTP/contract **PASS**. Đề xuất PM nghiệm thu 04.05 và 04.06, đưa giai đoạn 4 lên **6/6** và FINAL SPRINT lên **33/71 (46,48%)**. Checkpoint chính thức hiện vẫn **31/71 (43,66%)**, giai đoạn 4 **4/6**, giai đoạn 3 **5/7**, P4 **20/24 (83,33%)**. Hai lượt Runtime QA xác nhận cùng production candidate. Round 2 chỉ cập nhật mốc sequence preflight trong harness. Contract C18–C25 giữ nguyên. PG19–PG25, PG18X và PGF đạt 50/50 mục acceptance trong mỗi lượt. 04.06 xác nhận Backend HTTP/contract. Android/Flutter runtime và Postman độc lập NOT RUN. [Evidence Round 2](week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-22-final-verification-và-đóng-giai-đoạn-4) · [Bàn giao P2/P3](week13/HANDOVER-ORDER-STATUS.md)

Chính sách PM về hai Round và dung sai áp dụng theo kế hoạch FINAL SPRINT. Việc xác nhận test và phạm vi đặc tả giữ nguyên. Quyền đổi trong request, snapshot count/page và guest legacy tiếp tục theo sổ QA debt. [Quản trị tiến độ và QA debt](../PLAN.md#13-quản-trị-final-sprint-từ-giai-đoạn-4)

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng Round 2 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Đối chiếu lại 50 mục acceptance, oracle độc lập và số liệu liên module. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Kiểm 19 bảng, 48 cohort cleanup, sequence độc lập và rollback trên PostgreSQL. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Kiểm đúng đích, fail closed, quyền truy cập và giới hạn đưa capability vào artifact. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Kiểm guest/member, quản lý theo chi nhánh, quyền QA và backlog đổi quyền trong request. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Giữ DTO, snapshot và điều kiện dữ liệu có thể được công khai. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Xác minh state machine, giá server, lượt voucher, điểm và giao thoa chốt ca. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ 87 file bảo vệ, ma trận và định danh toàn bộ test qua hai Round. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Xác nhận HTTP/contract P2/P3 và giữ phạm vi E2E ở giai đoạn 8. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Duy trì yêu cầu bắt buộc của đề và đối chiếu C18–C25. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Giới hạn sửa harness vào mốc sequence, giữ nguyên tải kiểm và quyền SQL. |

| Mã | Định nghĩa lịch sử | Áp dụng Round 2 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Kế thừa nguyên trạng source P1 và production candidate của Round 1. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Cập nhật mốc preflight của harness và bổ sung bằng chứng xác nhận cuối. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Không áp dụng. Thay mốc sequence thuộc harness QA. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không áp dụng. Hợp đồng nghiệp vụ giữ phạm vi đã duyệt. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không áp dụng. Round 2 xác minh các hành vi hiện có. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không áp dụng. Round 2 không phát sinh chức năng nghiệp vụ mới. |

## 17. Thực đơn, bàn và QR · Giai đoạn 5 Round 1

Bổ sung cách đọc, validation và xử lý đồng thời cho các endpoint hiện có trên Backend local. Ma trận phân quyền quản trị danh mục, giá và hết hàng theo §12. [MASTER Rev3](week13/N36_MASTER_FINAL_SPRINT_71_REV3.md) · [Evidence Round 1](week13/evidence/W13-FINAL-05-menu-boards-qr.md)

| Nhóm | Request và quyền | Kết quả |
| --- | --- | --- |
| Public menu | `GET /api/menu?chi_nhanh_id=` nhận ID thập phân dương an toàn, public. | DTO §3.3. Giá theo chi nhánh. Giá 0 hợp lệ, món hết hàng vẫn xuất hiện với cờ true. Chưa cấu hình hoặc ngừng bán không xuất hiện. `diem_tb`, `so_danh_gia` và `so_luot_danh_gia` cùng nguồn tổng hợp đánh giá. |
| Truy vấn quản trị | `GET /api/mon` theo §12.2. `nhom_mon_id` hợp lệ khi gửi khác rỗng, `dang_ban` nhận true/false, `q` là chuỗi tìm theo tên. | 200 mảng món. Ba trường giá/cờ/CN là null nếu chưa cấu hình tại CN được hỏi. 400 bộ lọc không hợp lệ, 403 manager khác phạm vi. |
| CRUD món và nhóm | Owner theo §12.1. Tạo món gốc chỉ dùng nhóm, tên, mô tả, ảnh và cờ bán. PUT giữ trường omit, mô tả và ảnh nhận null để xóa giá trị. | 201 khi tạo, 200 khi sửa/xóa. 400 validation. 404 đối tượng hoặc FK cha thiếu. 409 trùng dữ liệu hoặc dữ liệu đang được tham chiếu. Giá từng CN thiết lập riêng qua §12.3. |
| Tùy chọn và topping | Owner theo §12.1. PUT giữ trường omit, cờ nhận boolean và phụ thu/giá 0..1.000.000. Gán dùng `nhom_tuy_chon_ids` hoặc `topping_ids` kiểu mảng, giữ alias hỗ trợ hiện hành. | 200 với `inserted, deleted`. Mảng rỗng xóa liên kết của món, phần tử lặp được gộp. Thiếu danh sách, kiểu sai hoặc nhiều alias trả 400. FK thiếu trả 404 trước DELETE. Cả hai bước thay liên kết nằm trong cùng transaction. |
| Quản lý bàn | `GET/POST /api/chi-nhanh/:id/ban`, `PATCH /api/ban/:id`, `POST /api/ban/:id/doi-qr`. Chủ chuỗi mọi CN, quản lý theo CN hiện hành. | GET 200 mảng, POST tạo 201, PATCH/đổi QR 200 DTO bàn. Tên trim tối đa 30 ký tự, trùng trong cùng CN 409. PATCH giữ trường omit và CN hiện tại. |
| QR khách | `GET /api/ban/:maQr` public, đúng 32 ký tự hex. Tra mã chấp nhận hoa/thường, mã đã thay hoặc UUID đơn trả 400 BAN_KHONG_HOP_LE. | 200 gồm `id, chi_nhanh_id, ten_ban, dang_dung, dang_hoat_dong, co_ca_mo`. Cờ đọc từ cùng statement. Lookup cho biết trạng thái bàn/CN/ca, còn quote và create áp dụng điều kiện hiện hành §14. |

Ghi bàn, cờ hết hàng và PATCH trạng thái đơn kiểm lại actor dưới khóa dòng tài khoản trong transaction trước khi ghi. Mã sai phạm vi vẫn 403 FORBIDDEN, tài khoản bị khóa trả 403 TAI_KHOAN_BI_KHOA. Trong Round 1, count/page theo §15.2 có thể thấy snapshot khác khi có cập nhật đồng thời. Round 2 đã sửa hành vi tại §15.2. [QA debt](../PLAN.md#qa-debt-sau-05-round-12)

### CC–KT giai đoạn 5

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 05 Round 1 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Oracle menu, tồn kho, cờ QR, dữ liệu quote/create và response lỗi. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Khóa món, rollback assignment, giữ lịch sử và so snapshot 19 bảng. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. QR hex32, guard DB và artifact lọc bí mật/capability. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. C14, scope bàn và đọc lại quyền actor trong transaction. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Giữ DTO, trạng thái null, giá 0, envelope lỗi và snapshot. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Giữ quy tắc công khai menu và luồng QR → menu → quote → create. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ 71 ID, 1.091 identity hồi quy và schema/seed. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Kiểm DTO và hành vi Backend liên module, handover chưa tới thiết bị. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Tôn trọng INT4211 C.3, C14, C19–C25 và MASTER Rev2. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Sửa đúng lỗi được quan sát, chỉ cấp UPDATE bốn bảng QA theo PM. |

| Mã | Định nghĩa lịch sử | Áp dụng 05 Round 1 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Kế thừa schema, seed, pricing, create, DTO và nghiệp vụ C14 đã nghiệm thu. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Thêm minh chứng HTTP, PostgreSQL, rollback, concurrency và QA debt. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Áp dụng. Sửa PUT mất giá trị, assignment thiếu nguyên tử và phạm vi ghi theo actor cũ. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh trong phạm vi thực hiện. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không phát sinh trong phạm vi thực hiện. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh chức năng nghiệp vụ mới. |

## 18. Đăng ký khách, lịch sử, điểm và đánh giá · Giai đoạn 06

| Endpoint và quyền | Request | Response |
| --- | --- | --- |
| `POST /api/auth/dang-ky` · công khai | `ho_ten`, `sdt`, `mat_khau`, `email?`. Role và chi nhánh do server xác định. | 201 `{id,ho_ten,sdt,email,vai_tro,chi_nhanh_id,diem_tich_luy,tao_luc}`. Khởi tạo KHACH, `chi_nhanh_id:null`, 0 điểm. |
| `GET /api/khach/toi/lich-su-don` · KHACH | JWT, lấy tài khoản hiện hành từ DB. | 200 `{don_hang}` tối đa 50 đơn của khách, thứ tự `tao_luc DESC, id DESC`. Mỗi dòng `{id,ma_don,trang_thai,thanh_tien,tao_luc}` với tiền lưu trên đơn. |
| `GET /api/khach/toi/diem` · KHACH | JWT. | 200 `{id,diem_tich_luy,lich_su_diem}`. Ledger tối đa 50 dòng theo `tao_luc DESC`, mỗi dòng `{id,khach_id,don_hang_id,thay_doi,ly_do,tao_luc}`. |
| `POST /api/danh-gia` · KHACH | `{don_hang_id,mon_id,so_sao,nhan_xet?}`. Chủ đơn, `HOAN_TAT`, món phải thuộc đơn. | 201 `{id,don_hang_id,mon_id,so_sao,nhan_xet}`. |
| `GET /api/mon/:id/danh-gia` · công khai | ID món nguyên dương an toàn. | 200 `{id,diem_tb,so_luot_danh_gia}`. Điểm trung bình làm tròn 1 chữ số thập phân. Món chưa có đánh giá trả 0/0. |

Đăng ký trim tên, yêu cầu 1–100 Unicode code point. SĐT gồm 10–11 chữ số, bắt đầu bằng 0. Email bỏ qua, null hoặc chuỗi rỗng lưu null. Nếu có, email phải là chuỗi đúng định dạng, tối đa 120 ký tự. Mật khẩu tối thiểu 6 Unicode code point và tối đa 72 byte UTF-8, băm bcrypt cost 10. Trùng SĐT hoặc email trả 409 `SDT_DA_TON_TAI` hoặc `EMAIL_DA_TON_TAI`. Validation trả 400 `VALIDATION`. Đăng nhập, JWT và tài khoản khóa tiếp tục theo §2. [Source đăng ký](../backend/src/controllers/authController.js#L10)

Chỉ KHACH xác thực được đọc lịch sử và điểm. Đọc chi tiết theo ID giữ §15.3. C19 giữ route UUID public theo phạm vi guest tại §15.4. C23 cộng `floor(thanh_tien / 10000)` khi lần đầu hoàn tất đơn có tài khoản khách, sử dụng số tiền sau giảm trên đơn. Đơn hủy và lần gửi lại không cộng điểm. [Evidence](week13/evidence/W13-FINAL-06-customer-points-reviews.md)

Đánh giá nhận ID nguyên dương trong miền safe integer, số sao nguyên 1–5, nhận xét chuỗi hoặc null. Sau trim, chuỗi rỗng lưu null và chuỗi có nội dung tối đa 500 Unicode code point. Lỗi 400 gồm `VALIDATION`, `DON_CHUA_HOAN_TAT`, `MON_KHONG_IN_DON`. Thiếu/sai JWT trả 401 `UNAUTHORIZED`. Sai vai trò hoặc đơn khách khác trả 403 `FORBIDDEN`. Tài khoản khóa trả 403 `TAI_KHOAN_BI_KHOA`. Đơn hoặc món được tra không tồn tại trả 404 `NOT_FOUND`. Constraint `uq_danh_gia_mot_lan` ánh xạ 409 `DA_DANH_GIA`.

GET đánh giá chỉ trả dữ liệu tổng hợp. Menu giữ `diem_tb`, `so_danh_gia`, `so_luot_danh_gia`. Flutter tải lại menu hoặc GET đánh giá để lấy số mới sau 201. DTO menu Flutter tiếp tục đọc `so_danh_gia`. Đối chiếu GET PostgreSQL ở mốc 0, mock refresh ở mốc có dữ liệu và ghi/race thật đang BLOCKED theo ACL QA. [Flutter DTO](../client-flutter/lib/models/mon_model.dart#L46) · [UC-06](use-case.md#uc-06-đánh-giá-món)

### 18.1. Snapshot đọc điểm và tương thích mật khẩu

`GET /api/khach/toi/diem` đọc `diem_tich_luy` và `lich_su_diem` trong cùng snapshot PostgreSQL chỉ đọc của một request. Request kế tiếp có thể đọc lần hoàn tất vừa commit. Giữ DTO, giới hạn 50 dòng, thứ tự ledger và giao dịch cộng điểm C23.

Giới hạn 72 byte UTF-8 áp dụng cho mật khẩu đăng ký mới. Đăng nhập tiếp tục xác thực với hash bcrypt đã lưu để giữ tương thích với tài khoản legacy. [Final Verification](week13/evidence/W13-FINAL-06-final-verification.md)

## 19. Inventory Backend ứng viên giai đoạn 07

59 cặp method/path đã đối chiếu với graph mount Express và hợp đồng. Coverage được ghi theo lượt thực thi. Collection chính đã chạy Newman chỉ đọc trên PostgreSQL QA địa phương. Các contract trước giữ làm nguồn DTO và mã lỗi chi tiết. Trạng thái ứng viên, các ca BLOCKED và cổng tổng QA trước tích hợp nằm trong evidence. [Inventory method/path và coverage](week13/BACKEND-API-INVENTORY.md) · [Evidence](week13/evidence/W13-FINAL-07-backend-qa.md)


## Cập nhật Rev10 — mã đơn và QA (14/12/2026)

Ghi chú LPAD ở §03.06 là kết quả lịch sử trước T01. T01 đã sửa DEFAULT tại hai schema để hậu tố có ít nhất 4 chữ số, không cắt khi vượt 9999; giữ tiền tố, mã cũ, kiểu VARCHAR(20) và UNIQUE. Migration trên QA 55433 và mốc 9999/10000/10001 PASS; không đổi API/DTO. Supabase chưa migration; cần thực hiện tại 07.07. Các giới hạn QA và kết quả T07 xem [biên bản Rev10](week13/evidence/W13-FINAL-07-release-acceptance.md).


## 20. Final Backend Completion · BE-01 đến BE-06

[Mẫu request/response, quy trình triển khai và hướng dẫn cho P2/P3](week13/HANDOVER-FINAL-BACKEND-COMPLETION.md).

- `POST/PUT /api/ma-giam-gia` nhận phạm vi mới `pham_vi` bằng `TOAN_CHUOI` hoặc `CHI_NHANH`. Với `CHI_NHANH`, gửi `chi_nhanh_ids` là mảng số nguyên dương, không rỗng, không trùng, các chi nhánh phải tồn tại. Chọn cách gửi cũ `chi_nhanh_id` hoặc cách gửi mới. GET, POST, PUT, PATCH trả thêm `pham_vi` và `chi_nhanh_ids`. Mã nhiều chi nhánh yêu cầu PUT dùng định dạng mới.
- Yêu cầu giỏ hàng tại check, quote và create nhận `topping: [{id, so_luong}]` hoặc `topping_id: [id]`. Định dạng cũ tương đương mỗi topping một phần. Không gửi cả hai trường. Không gửi lựa chọn số lượng 0. Snapshot và DTO chi tiết trả `so_luong`, `gia` vẫn là giá mỗi phần. Công thức nhân số phần với đơn giá topping trước khi nhân số lượng món. Lịch sử danh sách giữ dạng tóm tắt. Chi tiết đơn đọc snapshot.
- Quote trả `bao_gia_du_kien` có `tong_tien_hang`, `tien_giam` và `thanh_tien`. Create nhận object tùy chọn cùng tên để đối chiếu với giá CSDL tính lại. Chênh lệch trả `409 BAO_GIA_DA_THAY_DOI` trước bước ghi đơn. Client lấy báo giá mới và yêu cầu xác nhận lại. Client cũ bỏ qua trường này. Replay đúng ý định vẫn trả đơn đã lưu.
- `POST /api/mon` nhận tùy chọn `cau_hinh_gia`. `PUT /api/mon/:id/gia-chi-nhanh` nhận cấu hình giá hàng loạt với `pham_vi`, `gia_mac_dinh`, `chi_nhanh_ids` nếu chọn tập riêng và `gia_ngoai_le` nếu có. POST trả thêm `gia_chi_nhanh` khi gửi cấu hình. PUT trả `{mon_id, gia_chi_nhanh}`. Giá nguyên từ 0 đến 10.000.000đ. Hai route chỉ dành cho chủ chuỗi. PUT bảo toàn cờ `het_hang` và cấu hình các chi nhánh khác. Chế độ toàn chuỗi lấy những chi nhánh đang tồn tại khi truy vấn.
- BE-05 sửa câu chữ trong `message` bằng tiếng Việt UTF-8. Client tiếp tục phân nhánh dựa trên HTTP status và `code`.

## 21. Bổ sung PR17 — hợp đồng cuối

| Route | Quyền | Request | Response thành công |
| --- | --- | --- | --- |
| POST /api/auth/doi-mat-khau | T | mat_khau_cu, mat_khau_moi | 200 {da_doi:true} |
| POST /api/nguoi-dung/:id/dat-lai-mat-khau | C | id quản lý, mat_khau? | 200 {id,da_dat_lai:true,mat_khau_tam?} |
| PUT /api/chi-nhanh/:id | C | ten, dia_chi, quan, gio_mo, gio_dong; sdt?, dang_hoat_dong? | 200 DTO chi nhánh |
| GET /api/bao-cao/tong-quan | A | chi_nhanh_id? | 200 DTO tổng quan |

- Đổi mật khẩu kiểm mật khẩu cũ, mật khẩu mới tối thiểu 6 ký tự và tối đa 72 byte UTF-8; lỗi 400/401/403/409 theo điều kiện. Không trả mật khẩu/hash.
- Reset chỉ cho chủ chuỗi đối với quản lý; nếu không truyền mật khẩu, server sinh mật khẩu tạm và trả một lần trong response có Cache-Control: no-store. Không ghi thông tin này vào log/README. Mã lỗi 400/403/404/409 theo điều kiện.
- Sửa chi nhánh yêu cầu các trường tên/địa chỉ/quận/giờ; sdt có thể null. Không tạm ngừng CN đang có ca mở (409). Không bổ sung endpoint tạo/xóa chi nhánh trong bản này.
- Tổng quan: chi_nhanh_id, hom_nay {so_don, doanh_thu, gia_tri_tb, tien_mat, chuyen_khoan, so_don_huy}, hom_qua {so_don, doanh_thu}, thang_nay, dang_xu_ly {cho_pha,dang_pha}, so_ca_dang_mo, so_mon_het_hang, so_ma_dang_ap_dung, so_ban_dang_dung, so_ban. Quản lý chỉ CN hiện hành; chủ chuỗi toàn chuỗi hoặc chọn CN. Số mã áp dụng theo phạm vi BE01.
- Voucher GET là A (quản lý chỉ đọc theo phạm vi); POST/PUT/PATCH chỉ C. Hợp đồng §9 được mở rộng bởi §20.
- 64 route cuối đối chiếu tại [api.md](../api.md). Các ca QA đã chạy và còn hạn chế xem [QA cuối](week15/QA-RELEASE.md).
