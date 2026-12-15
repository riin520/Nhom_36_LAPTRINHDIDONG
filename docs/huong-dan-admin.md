# Hướng dẫn dùng ứng dụng Admin và checklist kiểm thử

Tài liệu cho app `admin-android` (nhân viên và chủ chuỗi). API chi tiết xem [api-admin.md](api-admin.md).

> **Chưa kiểm thử** trên Render/Supabase và chưa chạy thật trên máy/emulator Android. Phần dưới là
> kịch bản để làm việc đó; kết quả điền vào cột "Đạt?" khi chạy.

## 1. Tài khoản mẫu (mật khẩu `123456`)

| Vai trò   | Số điện thoại | Chi nhánh | Dùng để                                      |
| --------- | ------------- | --------- | -------------------------------------------- |
| CHU_CHUOI | `0900000001`  | toàn chuỗi | xem mọi chi nhánh, quản lý nhân viên/khuyến mãi/chi nhánh |
| QUAN_LY   | `0900000011`  | CN1       | quản lý một chi nhánh, mở/chốt ca            |
| QUAN_LY   | `0900000012`  | CN2       |                                              |
| QUAN_LY   | `0900000013`  | CN3       |                                              |
| PHUC_VU   | `0900000021`  | CN1       | xem đơn, giao món, hủy đơn, báo hết hàng     |
| PHA_CHE   | `0900000022`  | CN1       | xem đơn, nhận pha, pha xong, báo hết hàng    |
| PHUC_VU   | `0900000023`  | CN2       | kiểm tra không đụng được dữ liệu CN1         |
| PHA_CHE   | `0900000024`  | CN2       |                                              |
| KHACH     | `0900000101`  | —         | **không** đăng nhập được app Admin           |

## 2. Mỗi vai trò thấy và làm được gì

| Chức năng                    | CHU_CHUOI | QUAN_LY | PHUC_VU | PHA_CHE |
| ---------------------------- | :-------: | :-----: | :-----: | :-----: |
| Tổng quan, Báo cáo           | ✔ (chọn chi nhánh hoặc toàn chuỗi) | ✔ chi nhánh mình | ✘ | ✘ |
| Thực đơn (thêm/sửa món)      | ✔ | ✔ | ✘ | ✘ |
| Đơn hàng: xem                | ✔ | ✔ | ✔ | ✔ |
| Đơn hàng: nhận pha           | ✔ | ✔ | ✘ | ✔ |
| Đơn hàng: hoàn tất (giao)    | ✔ | ✔ | ✔ | ✔ |
| Đơn hàng: hủy                | ✔ | ✔ | ✔ | ✘ |
| Bàn và mã QR                 | ✔ | ✔ | ✘ | ✘ |
| Mở/chốt ca                   | ✘ (chỉ xem) | ✔ | ✘ | ✘ |
| Báo hết hàng / có hàng lại   | ✔ (trong Thực đơn) | ✔ (trong Thực đơn) | ✔ (menu Báo hết hàng) | ✔ (menu Báo hết hàng) |
| Mã giảm giá, Nhân viên, Chi nhánh | ✔ | ✘ | ✘ | ✘ |
| Đổi mật khẩu của mình        | ✔ | ✔ | ✔ | ✔ |

Server là nơi kiểm quyền cuối cùng; app chỉ ẩn/hiện nút cho đúng.

## 3. Chạy thử trên máy

1. Backend: `cd backend`, tạo `.env` trỏ vào PostgreSQL **trên máy mình** (không dùng DB của nhóm), rồi `npm run db:reset` và `npm start`. Kiểm tra `http://localhost:3000/health` có `"db": true`.
2. App: trong `admin-android/local.properties` đặt `debug.baseUrl=http://10.0.2.2:3000/` (emulator), Clean Project rồi Run.
3. Đăng nhập bằng một tài khoản ở mục 1.

`npm run db:reset` **xóa toàn bộ bảng** rồi tạo lại; chỉ chạy khi `.env` trỏ vào `localhost`.
DB đã có dữ liệu thì chạy file trong `backend/db/migrations/` thay vì `db:reset`.

## 4. Checklist kiểm thử

Làm theo thứ tự; mỗi dòng ghi Đạt / Không đạt và ghi chú. Trước khi bắt đầu, `npm run db:reset` để về dữ liệu mẫu.

### 4.1. Đăng nhập và phân quyền

| #  | Bước                                                    | Kết quả mong đợi                                            | Đạt? |
| -- | ------------------------------------------------------- | ----------------------------------------------------------- | ---- |
| 1  | Đăng nhập `0900000001` / `123456`                       | Vào app, màn Tổng quan, menu đủ mục, tên + "Chủ chuỗi"       |      |
| 2  | Đăng nhập `0900000011`                                  | Không có mục Khuyến mãi, Nhân viên, Chi nhánh               |      |
| 3  | Đăng nhập `0900000021` (Phục vụ)                        | Chỉ có Đơn hàng, Báo hết hàng, Đổi mật khẩu, Đăng xuất       |      |
| 4  | Đăng nhập `0900000022` (Pha chế)                        | Giống mục 3                                                 |      |
| 5  | Đăng nhập `0900000101` (khách)                          | Bị từ chối, ở lại màn đăng nhập                             |      |
| 6  | Nhập sai mật khẩu                                       | Thông báo lỗi, không vào app                                |      |
| 7  | Khóa một tài khoản ở màn Nhân viên rồi đăng nhập bằng nó | Báo "Tài khoản đã bị khóa"                                  |      |
| 8  | Đang đăng nhập, chủ chuỗi khóa tài khoản đó             | Thao tác tiếp theo bị từ chối vì tài khoản bị khóa (token cũ bị chặn ngay) |      |

### 4.2. Đơn hàng

| #  | Bước                                                           | Kết quả mong đợi                                              | Đạt? |
| -- | -------------------------------------------------------------- | ------------------------------------------------------------- | ---- |
| 9  | Tạo đơn từ app khách (hoặc API) cho CN1; mở Đơn hàng bằng Pha chế CN1 | Đơn hiện trong khoảng 8 giây (màn tự làm mới)           |      |
| 10 | Pha chế bấm "Bắt đầu pha"                                      | Đơn sang "Đang pha"; không có nút Hủy                         |      |
| 11 | Pha chế bấm "Hoàn tất"                                         | Đơn sang "Hoàn tất"                                           |      |
| 12 | Phục vụ CN1 mở đơn đang "Chờ pha"                              | Chỉ có nút Hủy đơn (không có "Bắt đầu pha")                   |      |
| 13 | Phục vụ hủy đơn, để trống lý do                                | Bắt buộc nhập lý do                                           |      |
| 14 | Phục vụ CN2 mở danh sách đơn                                   | Không thấy đơn của CN1                                        |      |
| 15 | Phục vụ/Pha chế xem tổng kết ở tab Hoàn tất                    | Có số đơn, **không** có doanh thu                             |      |
| 16 | Quản lý CN1 xem đơn hoàn tất                                   | Có doanh thu                                                  |      |

### 4.3. Báo hết hàng

| #  | Bước                                                    | Kết quả mong đợi                                              | Đạt? |
| -- | ------------------------------------------------------- | ------------------------------------------------------------- | ---- |
| 17 | Pha chế CN1: menu Báo hết hàng, bấm "Báo hết hàng" một món | Món có nhãn "Hết hàng", thông báo "Đã báo hết"             |      |
| 18 | Mở app khách / `GET /api/menu?chi_nhanh_id=1`           | Món đó hết hàng ở CN1, **vẫn còn** ở CN2                       |      |
| 19 | Bấm "Có hàng lại"                                       | Nhãn "Còn hàng"                                               |      |
| 20 | Chip "Đang hết hàng" và ô tìm kiếm                      | Lọc đúng                                                      |      |
| 21 | Quản lý CN1: Thực đơn → "Báo hết"                       | Giá món không đổi sau khi báo                                 |      |

### 4.4. Ca làm (Quản lý)

| #  | Bước                                          | Kết quả mong đợi                                        | Đạt? |
| -- | --------------------------------------------- | ------------------------------------------------------- | ---- |
| 22 | Quản lý CN1: Mở ca với tiền đầu ca            | Ca hiện "Đang mở"                                       |      |
| 23 | Mở ca lần hai khi đang có ca                  | Báo đang có ca chưa chốt                                |      |
| 24 | Chốt ca khi còn đơn chưa xong                 | Báo còn đơn chưa xong, liệt kê mã đơn                   |      |
| 25 | Hoàn tất hết đơn rồi chốt ca, nhập tiền thực tế | Hiện chênh lệch và biên bản ca                         |      |
| 26 | Chủ chuỗi vào Ca làm                          | Chỉ xem được, không có nút mở/chốt                      |      |

### 4.5. Nhân viên (Chủ chuỗi)

| #  | Bước                                                    | Kết quả mong đợi                                              | Đạt? |
| -- | ------------------------------------------------------- | ------------------------------------------------------------- | ---- |
| 27 | Thêm nhân viên vai trò Phục vụ, chọn chi nhánh          | Xuất hiện trong danh sách, nhãn "Phục vụ"                     |      |
| 28 | Thêm Pha chế/Quản lý/Phục vụ mà không có chi nhánh       | Không xảy ra: form luôn bắt chọn chi nhánh; server cũng chặn |      |
| 29 | Dùng chip lọc Phục vụ / Pha chế / Quản lý / Chủ chuỗi / Đã khóa | Lọc đúng                                              |      |
| 30 | Sửa nhân viên từ Phục vụ sang Pha chế                   | Giữ nguyên chi nhánh                                          |      |
| 31 | Sửa vai trò của chính mình                              | Báo không thể tự đổi vai trò                                  |      |
| 32 | Tự khóa tài khoản mình                                  | Báo không thể tự khóa                                         |      |
| 33 | Khóa chủ chuỗi cuối cùng / hạ quyền chủ chuỗi cuối cùng | Báo phải còn ít nhất một chủ chuỗi                            |      |
| 34 | Đặt lại mật khẩu một nhân viên                          | Hiện mật khẩu tạm đúng một lần, có nút sao chép               |      |
| 35 | Nhân viên đăng nhập bằng mật khẩu tạm rồi Đổi mật khẩu  | Đổi được; mật khẩu tạm không dùng được nữa                    |      |

### 4.6. Đổi mật khẩu

| #  | Bước                                          | Kết quả mong đợi                                   | Đạt? |
| -- | --------------------------------------------- | -------------------------------------------------- | ---- |
| 36 | Menu → Đổi mật khẩu, nhập sai mật khẩu hiện tại | "Mật khẩu hiện tại không đúng", **không** bị đăng xuất |      |
| 37 | Mật khẩu mới dưới 6 ký tự hoặc nhập lại không khớp | Báo lỗi ngay trên ô nhập                        |      |
| 38 | Đổi đúng                                      | "Đã đổi mật khẩu"; đăng xuất rồi đăng nhập bằng mật khẩu mới được |   |

### 4.7. Khuyến mãi, chi nhánh, bàn, báo cáo

| #  | Bước                                                    | Kết quả mong đợi                                              | Đạt? |
| -- | ------------------------------------------------------- | ------------------------------------------------------------- | ---- |
| 39 | Chủ chuỗi tạo mã giảm giá (phần trăm và số tiền)        | Thấy trong danh sách; áp được khi đặt đơn                     |      |
| 40 | Sửa/xóa mã đã được dùng                                 | Không xóa/đổi loại được; chỉ tắt                              |      |
| 41 | Chủ chuỗi sửa giờ mở/đóng chi nhánh                     | Lưu được; giờ đóng phải sau giờ mở                            |      |
| 42 | Tạm ngưng chi nhánh đang có ca mở                       | Bị chặn, báo chốt ca trước                                    |      |
| 43 | Quản lý thêm bàn, xem mã QR; xóa bàn đã có đơn          | Xóa bị chặn, gợi ý tắt bàn                                    |      |
| 44 | Báo cáo doanh thu theo ngày / tuần / chi nhánh, top món, giờ cao điểm | Số khớp với đơn Hoàn tất đã làm ở mục 4.2         |      |
| 45 | Chủ chuỗi chọn "Toàn chuỗi" ở Báo cáo                   | Có đủ chi nhánh lấy từ server (kể cả chi nhánh mới thêm)       |      |

### 4.8. Độ bền của app

| #  | Bước                                          | Kết quả mong đợi                                       | Đạt? |
| -- | --------------------------------------------- | ------------------------------------------------------ | ---- |
| 46 | Xoay màn hình ở từng màn                      | Không văng app, giữ bộ lọc                             |      |
| 47 | Tắt backend, thao tác bất kỳ                  | Thông báo mất kết nối và nút Thử lại, không văng app   |      |
| 48 | Bật lại backend, bấm Thử lại                  | Tải lại được                                           |      |
| 49 | Đưa app xuống nền lâu rồi mở lại              | Vẫn dùng được hoặc quay về đăng nhập, không văng app   |      |

## 5. Lỗi thường gặp

| Hiện tượng                                           | Cách xử lý                                                              |
| ---------------------------------------------------- | ----------------------------------------------------------------------- |
| `npm start` báo "Chua ket noi duoc CSDL"             | Chưa có `backend/.env` hoặc `DATABASE_URL` sai. Xem `.env.example`.      |
| App báo không kết nối được máy chủ                   | Backend chưa chạy, hoặc `debug.baseUrl` sai (emulator dùng `10.0.2.2`).  |
| Đăng nhập xong bị đá ra màn đăng nhập                | Token của server khác; đăng nhập lại.                                    |
| Tài khoản Phục vụ/Pha chế không tồn tại              | DB cũ: chạy `db:reset` (local) hoặc file migration trong `backend/db/migrations/`. |
| `npm run db:reset` lỡ chạy nhầm DB của nhóm          | Mất dữ liệu. Luôn kiểm tra `.env` trỏ `localhost` trước khi chạy.        |
