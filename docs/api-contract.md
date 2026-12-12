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
