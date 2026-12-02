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

Bốn API đã được kiểm thử HTTP với PostgreSQL local qua DB adapter. Tất cả yêu cầu `Authorization: Bearer <token>` của tài khoản `CHU_CHUOI`. POST, PUT và PATCH gửi JSON với `Content-Type: application/json`. [Bằng chứng nghiệm thu](week12/evidence/W12-P4-voucher-api.md)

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
| `chi_nhanh_id` | `null` cho toàn chuỗi hoặc ID nguyên dương của chi nhánh tồn tại. Chấp nhận chi nhánh đang tạm nghỉ | Mặc định `null` | Bắt buộc, chấp nhận `null` |
| `dang_bat` | Boolean cấu hình bật/tắt | Mặc định `true` | Cập nhật qua PATCH |
| `tao_luc` | Timestamp UTC do server ghi | Server cấp | Chỉ đọc |

- `tu_luc` và `den_luc` nhận ngày giờ ISO-8601 hợp lệ có `Z` hoặc offset tường minh, ví dụ `+07:00`, `+0700` hoặc `+07`. Phần giây có tối đa 3 chữ số thập phân. Response chuẩn hóa về UTC dạng `YYYY-MM-DDTHH:mm:ss.sssZ`. Hai timestamp biểu diễn cùng một thời điểm không thỏa điều kiện `den_luc > tu_luc`. Có thể cấu hình khoảng thời gian trong quá khứ.
- ID trên URL phải gồm chữ số thập phân và biểu diễn được thành số nguyên dương an toàn trong JavaScript. Body chỉ được chứa trường được phép cho thao tác. Với PUT, gửi đầy đủ 8 trường cấu hình, gồm cả hai trường nullable. Các trường `ma`, `id`, `tao_luc`, `da_dung` và `dang_bat` trong body PUT trả `400 VALIDATION`. Muốn đổi chuỗi mã, tắt mã cũ và tạo mã mới.
- PUT kiểm tra lượt trên dòng đã khóa. Giới hạn mới có thể bằng `da_dung` nếu vẫn dương. Khi đó mã đã hết lượt. `dang_bat` là cờ cấu hình, nên một mã đang bật vẫn có thể hết hạn, chưa đến hạn hoặc hết lượt.

### 9.2. Danh sách khuyến mãi

`GET /api/ma-giam-gia`, không cần query hoặc body. Trả `200` với mảng sắp xếp theo `id` giảm dần, gồm cả mã tắt, chưa đến hạn, hết hạn hoặc hết lượt. Danh sách rỗng trả `[]`.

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
| `403` | `FORBIDDEN` | Người dùng đã xác thực có vai trò khác `CHU_CHUOI`. |
| `403` | `TAI_KHOAN_BI_KHOA` | Tài khoản đang bị khóa. |
| `404` | `NOT_FOUND` | ID mã hợp lệ nhưng bản ghi không tồn tại khi PUT hoặc PATCH. |
| `404` | `CHI_NHANH_KHONG_TON_TAI` | ID chi nhánh hợp lệ nhưng không tồn tại khi POST hoặc PUT. |
| `409` | `DU_LIEU_DA_TON_TAI` | Tạo mã trùng. |
| `409` | `SO_LUOT_NHO_HON_DA_DUNG` | Giới hạn lượt trong PUT thấp hơn số lượt đã dùng. |
| `500` | `INTERNAL`, `CAU_HINH_SAI` | Lỗi ngoài dự kiến hoặc cấu hình xác thực không hợp lệ. |

Ví dụ `409` khi PUT giảm giới hạn dưới số lượt đã dùng.

```json
{
  "error": {
    "code": "SO_LUOT_NHO_HON_DA_DUNG",
    "message": "So luot toi da nho hon so luot da dung"
  }
}
```

### 9.7. Tương thích với kiểm tra mã và đơn hàng

`POST /api/ma-giam-gia/kiem-tra` tiếp tục là route công khai, nhận `{ma, ban_id, mon}` hoặc dùng `items` thay cho `mon`. Server tính báo giá từ dữ liệu thật theo bàn. Mã áp dụng được trả `200 {hop_le: true, so_tien_giam, thanh_tien}`. Mã không áp dụng được trả `200` với `hop_le: false`, `so_tien_giam: 0`, `thanh_tien` trước giảm và `loi: {code, message}`. Mã lỗi nghiệp vụ gồm `MA_KHONG_TON_TAI`, `MA_TAT`, `MA_HET_HAN`, `MA_HET_LUOT`, `CHUA_DU_DIEU_KIEN` và `MA_KHONG_AP_DUNG`. Lỗi bàn hoặc giỏ hàng vẫn theo quy tắc của luồng báo giá.

Engine tính `PHAN_TRAM` từ tổng tiền hàng và áp mức trần nếu có. Với `SO_TIEN`, engine lấy mức cố định. Tiền giảm được làm tròn xuống bội 1.000 đ và giới hạn bằng tổng tiền hàng. [Engine tính giảm giá](../backend/src/services/pricing.js#L242)

Kiểm tra mã chỉ báo giá. Tạo đơn tính lại và tăng lượt trong transaction hiện có. PUT và PATCH khuyến mãi giữ nguyên tiền đã lưu trên đơn lịch sử. Đơn đang xử lý có thể dùng cấu hình khuyến mãi đã đọc trước khi chủ chuỗi cập nhật nếu vẫn thỏa điều kiện kiểm tra cuối transaction. [Luồng tạo đơn](../backend/src/controllers/orderController.js#L307)
