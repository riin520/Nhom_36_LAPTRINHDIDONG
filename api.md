# Danh mục API hiện hành — 64 method/path

**INT4211 · Nhóm 36 · 28/12/2026 · Baseline 8d56305.**
API REST trên https://nhom-36-laptrinhdidong-backend-api.onrender.com.
Đếm các route thực sự được mount ở [app.js](backend/src/app.js), không đếm alias body/query hoặc mount middleware lặp. Từ 59 route tại Rev10 lên 64 sau PR17/19. [Inventory và coverage lịch sử W13](docs/week13/BACKEND-API-INVENTORY.md) · [hợp đồng chi tiết](docs/api-contract.md).

Quyền: **P** công khai, **O** guest hoặc KHACH nếu JWT hợp lệ, **T** tài khoản đã đăng nhập, **C** chủ chuỗi, **M** quản lý trong scope DB, **A** chủ chuỗi hoặc quản lý đúng chi nhánh, **K** thành viên chỉ tài nguyên của mình. JWT dùng Authorization: Bearer token. HTTP 401/403 và 500 có thể áp dụng chung ngoài các mã liệt kê. Lỗi dạng error.code và error.message. Kiểm tra code/status thay vì so chuỗi thông báo.

| Method/path | Quyền | Request chính | Response thành công | HTTP chính | Source |
| --- | --- | --- | --- | --- | --- |
| `POST /api/ma-giam-gia/kiem-tra` | P | ma, ban_id, mon hoặc items | hop_le, so_tien_giam, thanh_tien, loi? | 200 kể cả mã không áp dụng, 400/409 lỗi giỏ/bàn | [vouchers.js:11](backend/src/routes/vouchers.js#L11) |
| `GET /api/ma-giam-gia` | A | — | VoucherAdmin[]; phạm vi TOAN_CHUOI/CHI_NHANH, chi_nhanh_ids; quản lý lọc CN | 200 | [vouchers.js:23](backend/src/routes/vouchers.js#L23) |
| `POST /api/ma-giam-gia` | C | ma, loai_giam, gia_tri, hạn hiệu lực, lượt, ngưỡng, chi nhánh, cờ; pham_vi, chi_nhanh_ids nếu chọn tập CN | VoucherAdmin | 201, 400, 409 | [vouchers.js:24](backend/src/routes/vouchers.js#L24) |
| `PUT /api/ma-giam-gia/:id` | C | id, cấu hình voucher chỉnh sửa; ma bất biến; pham_vi, chi_nhanh_ids nếu chọn tập CN | VoucherAdmin | 200, 400, 404, 409 | [vouchers.js:25](backend/src/routes/vouchers.js#L25) |
| `PATCH /api/ma-giam-gia/:id/bat-tat` | C | id, dang_bat | VoucherAdmin | 200, 400, 404 | [vouchers.js:26](backend/src/routes/vouchers.js#L26) |
| `GET /api/nguoi-dung` | C | — | Danh sách DTO quản lý, so_ca_da_lam | 200 | [employees.js:27](backend/src/routes/employees.js#L27) |
| `POST /api/nguoi-dung` | C | ho_ten, sdt, email?, mat_khau, chi_nhanh_id | DTO quản lý | 201, 400, 404, 409 | [employees.js:28](backend/src/routes/employees.js#L28) |
| `PATCH /api/nguoi-dung/:id` | C | id, một trong ho_ten, sdt, email, chi_nhanh_id | DTO quản lý | 200, 400, 404, 409 | [employees.js:29](backend/src/routes/employees.js#L29) |
| `PATCH /api/nguoi-dung/:id/khoa` | C | id, bi_khoa | DTO quản lý | 200, 400, 404, 409 | [employees.js:30](backend/src/routes/employees.js#L30) |
| `PUT /api/mon/:id/chi-nhanh/:cnid` | C | id, cnid, gia_co_ban, het_hang? | Cấu hình gia_co_ban/het_hang theo món và CN | 200, 400, 404 | [products.js:39](backend/src/routes/products.js#L39) |
| `PATCH /api/mon/:id/chi-nhanh/:cnid/het-hang` | A | id, cnid, het_hang | Cấu hình giá/tồn hiện hành | 200, 400, 404 | [products.js:40](backend/src/routes/products.js#L40) |
| `GET /api/nhom-mon` | A | — | Nhóm món[] | 200 | [products.js:42](backend/src/routes/products.js#L42) |
| `POST /api/nhom-mon` | C | ten, thu_tu?, dang_hien? | Nhóm món | 201, 400, 409 | [products.js:43](backend/src/routes/products.js#L43) |
| `PUT /api/nhom-mon/:id` | C | id, các trường nhóm cần cập nhật | Nhóm món | 200, 400, 404, 409 | [products.js:44](backend/src/routes/products.js#L44) |
| `DELETE /api/nhom-mon/:id` | C | id | deleted, id | 200, 400, 404, 409 | [products.js:45](backend/src/routes/products.js#L45) |
| `GET /api/mon` | A | chi_nhanh_id?, nhom_mon_id?, dang_ban?, q? | Món[] có CN/giá/cờ nếu cấu hình | 200, 400 | [products.js:48](backend/src/routes/products.js#L48) |
| `POST /api/mon` | C | nhom_mon_id, ten, mo_ta?, anh_url?, dang_ban?, cau_hinh_gia? | Món gốc và giá nếu yêu cầu | 201, 400, 404, 409 | [products.js:49](backend/src/routes/products.js#L49) |
| `PUT /api/mon/:id` | C | id, các trường món cần cập nhật | Món gốc | 200, 400, 404, 409 | [products.js:50](backend/src/routes/products.js#L50) |
| `PUT /api/mon/:id/tuy-chon` | C | id, nhom_tuy_chon_ids | inserted, deleted | 200, 400, 404 | [products.js:51](backend/src/routes/products.js#L51) |
| `PUT /api/mon/:id/topping` | C | id, topping_ids | inserted, deleted | 200, 400, 404 | [products.js:52](backend/src/routes/products.js#L52) |
| `DELETE /api/mon/:id` | C | id | deleted, id | 200, 400, 404, 409 | [products.js:53](backend/src/routes/products.js#L53) |
| `GET /api/nhom-tuy-chon` | A | — | Nhóm tùy chọn[] | 200 | [products.js:56](backend/src/routes/products.js#L56) |
| `POST /api/nhom-tuy-chon` | C | ten, bat_buoc?, chon_nhieu?, thu_tu? | Nhóm tùy chọn | 201, 400, 409 | [products.js:57](backend/src/routes/products.js#L57) |
| `PUT /api/nhom-tuy-chon/:id` | C | id, các trường nhóm tùy chọn | Nhóm tùy chọn | 200, 400, 404, 409 | [products.js:58](backend/src/routes/products.js#L58) |
| `GET /api/tuy-chon` | A | nhom_tuy_chon_id? | Tùy chọn[] | 200, 400 | [products.js:60](backend/src/routes/products.js#L60) |
| `POST /api/tuy-chon` | C | nhom_tuy_chon_id, ten, phu_thu?, mac_dinh?, dang_dung? | Tùy chọn | 201, 400, 404, 409 | [products.js:61](backend/src/routes/products.js#L61) |
| `PUT /api/tuy-chon/:id` | C | id, các trường tùy chọn | Tùy chọn | 200, 400, 404, 409 | [products.js:62](backend/src/routes/products.js#L62) |
| `GET /api/topping` | A | — | Topping[] | 200 | [products.js:64](backend/src/routes/products.js#L64) |
| `POST /api/topping` | C | ten, gia, dang_dung? | Topping | 201, 400, 409 | [products.js:65](backend/src/routes/products.js#L65) |
| `PUT /api/topping/:id` | C | id, các trường topping | Topping | 200, 400, 404, 409 | [products.js:66](backend/src/routes/products.js#L66) |
| `GET /api/chi-nhanh/:id/ban` | A | id chi nhánh | Bàn[] | 200, 400 | [boards.js:8](backend/src/routes/boards.js#L8) |
| `GET /api/ban/:maQr` | P | maQr 32 hex | Bàn, dữ liệu chi nhánh, co_ca_mo | 200, 400 | [boards.js:9](backend/src/routes/boards.js#L9) |
| `POST /api/chi-nhanh/:id/ban` | A | id chi nhánh, ten_ban, dang_dung? | Bàn và ma_qr | 201, 400, 404, 409 | [boards.js:10](backend/src/routes/boards.js#L10) |
| `PATCH /api/ban/:id` | A | id, ten_ban?, dang_dung? | Bàn và ma_qr | 200, 400, 404, 409 | [boards.js:11](backend/src/routes/boards.js#L11) |
| `POST /api/ban/:id/doi-qr` | A | id | Bàn và ma_qr mới | 200, 400, 404 | [boards.js:12](backend/src/routes/boards.js#L12) |
| `POST /api/don-hang/tam-tinh` | P | ban_id, mon hoặc items, ma_giam_gia? | Các dòng, tổng tiền và bao_gia_du_kien | 200, 400, 409 | [orders.js:12](backend/src/routes/orders.js#L12) |
| `POST /api/don-hang` | O | ban_id, mon, ma_client, ma_giam_gia?, phuong_thuc_tt?, ghi_chu?, bao_gia_du_kien?; topping theo số phần | Sáu trường tóm tắt tạo đơn/replay | 201 mới, 200 replay, 400, 401, 403, 409 | [orders.js:28](backend/src/routes/orders.js#L28) |
| `POST /api/don-hang/ma-client/:maClient/huy` | P | UUID guest, ly_do_huy | Sáu trường tóm tắt đơn | 200, 400, 404, 409 | [orders.js:32](backend/src/routes/orders.js#L32) |
| `PATCH /api/don-hang/:id/trang-thai` | A/K | id, trang_thai, ly_do_huy? | Sáu trường tóm tắt đơn | 200, 400, 404, 409 | [orders.js:42](backend/src/routes/orders.js#L42) |
| `GET /health` | P | — | status, db | 200, 503 | [health.js:6](backend/src/routes/health.js#L6) |
| `POST /api/auth/dang-ky` | P | ho_ten, sdt, mat_khau, email? | DTO KHACH, không trả hash | 201, 400, 409 | [auth.js:7](backend/src/routes/auth.js#L7) |
| `POST /api/auth/dang-nhap` | P | sdt, mat_khau | token, vai_tro, chi_nhanh_id, ho_ten | 200, 401, 403 khóa | [auth.js:8](backend/src/routes/auth.js#L8) |
| `GET /api/auth/toi` | T | Bearer | DTO tài khoản hiện hành | 200 | [auth.js:9](backend/src/routes/auth.js#L9) |
| `GET /api/menu` | P | chi_nhanh_id | chi_nhanh, nhom chứa món, giá, đánh giá, tùy chọn/topping | 200, 400, 404 | [menu.js:6](backend/src/routes/menu.js#L6) |
| `GET /api/don-hang/ma-client/:maClient` | P | UUID guest | Đơn guest và chi_tiet snapshot | 200, 400, 404 | [orders.js:31](backend/src/routes/orders.js#L31) |
| `GET /api/don-hang` | A | chi_nhanh_id?, trang_thai?, tu?, den?, limit?, offset? | don_hang, tong, limit, offset | 200, 400 | [orders.js:34](backend/src/routes/orders.js#L34) |
| `GET /api/don-hang/:id` | A/K | id | Đơn và chi_tiet snapshot | 200, 400, 404 | [orders.js:41](backend/src/routes/orders.js#L41) |
| `POST /api/ca-lam/mo` | M | chi_nhanh_id, tien_dau_ca, ghi_chu? | Ca mở và số liệu khởi tạo | 201, 400, 404, 409 | [caLam.js:26](backend/src/routes/caLam.js#L26) |
| `PATCH /api/ca-lam/:id/chot` | M | id, tien_mat_thuc_te, tien_ck_thuc_te, ghi_chu? | Ca đóng và số liệu đối soát | 200, 400, 404, 409 | [caLam.js:28](backend/src/routes/caLam.js#L28) |
| `GET /api/ca-lam/hien-tai` | A | chi_nhanh_id; quản lý mặc định CN hiện hành | Ca đang mở và số liệu tạm | 200, 400, 404 | [caLam.js:31](backend/src/routes/caLam.js#L31) |
| `GET /api/ca-lam` | A | chi_nhanh_id?, tu?, den?, trang_thai? | Ca[] và số liệu tạm/snapshot | 200, 400 | [caLam.js:32](backend/src/routes/caLam.js#L32) |
| `GET /api/chi-nhanh` | A | — | Chi nhánh[] theo phạm vi | 200 | [branches.js:8](backend/src/routes/branches.js#L8) |
| `POST /api/danh-gia` | K | don_hang_id, mon_id, so_sao, nhan_xet? | id, don_hang_id, mon_id, so_sao, nhan_xet | 201, 400, 404, 409 | [guest.js:7](backend/src/routes/guest.js#L7) |
| `GET /api/khach/toi/lich-su-don` | K | Bearer | don_hang[] tối đa 50 | 200 | [guest.js:8](backend/src/routes/guest.js#L8) |
| `GET /api/khach/toi/diem` | K | Bearer | id, diem_tich_luy, lich_su_diem[] tối đa 50 | 200, 404 | [guest.js:9](backend/src/routes/guest.js#L9) |
| `GET /api/mon/:id/danh-gia` | P | id món | id, diem_tb, so_luot_danh_gia | 200, 400, 404 | [guest.js:10](backend/src/routes/guest.js#L10) |
| `GET /api/bao-cao/doanh-thu` | A | tu, den, chi_nhanh_id?, theo?; theo chi nhánh chỉ C | Mảng ngay/tuan/CN, so_don, doanh_thu, gia_tri_tb | 200, 400 | [reports.js:9](backend/src/routes/reports.js#L9) |
| `GET /api/bao-cao/top-mon` | A | tu, den, chi_nhanh_id? | Mảng mon_id, ten_mon, so_luong_ban, doanh_thu | 200, 400 | [reports.js:10](backend/src/routes/reports.js#L10) |
| `GET /api/bao-cao/gio-cao-diem` | A | tu, den, chi_nhanh_id? | Mảng gio, so_don | 200, 400 | [reports.js:11](backend/src/routes/reports.js#L11) |
| `POST /api/nguoi-dung/:id/dat-lai-mat-khau` | C | id, mat_khau? | id, da_dat_lai và mat_khau_tam khi tự sinh | 200, 400, 403, 404, 409 | [employees.js](backend/src/routes/employees.js) |
| `POST /api/auth/doi-mat-khau` | T | mat_khau_cu, mat_khau_moi | da_doi | 200, 400, 401, 403, 409 | [auth.js](backend/src/routes/auth.js) |
| `PUT /api/chi-nhanh/:id` | C | id, ten, dia_chi, quan, gio_mo, gio_dong, sdt?, dang_hoat_dong? | Chi nhánh | 200, 400, 403, 404, 409 | [branches.js](backend/src/routes/branches.js) |
| `GET /api/bao-cao/tong-quan` | A | chi_nhanh_id? | Chỉ số Tổng quan gồm số mã đang áp dụng | 200, 400, 403 | [reports.js](backend/src/routes/reports.js) |
| `PUT /api/mon/:id/gia-chi-nhanh` | C | Phạm vi, giá mặc định và ngoại lệ | mon_id, gia_chi_nhanh | 200, 400, 403, 404 | [products.js](backend/src/routes/products.js) |

## Các hợp đồng sau Rev10

- Phạm vi voucher, topping theo số phần, báo giá dự kiến và cấu hình giá nguyên: [§20](docs/api-contract.md#20-final-backend-completion--be-01-đến-be-06).
- Đổi/reset mật khẩu, cập nhật CN, tổng quan: [§21](docs/api-contract.md#21-bổ-sung-pr17--hợp-đồng-cuối).
- Giá server là nguồn chuẩn; không nhận giá Client làm giá trị thanh toán. Khi quote dự kiến khác giá tính lại, 409 và app xác nhận lại.
- Mẫu request: [Postman](postman_collection.json); các collection theo lượt trong [postman/](postman/). Không phải mọi route đều đã chạy live tại cùng một thời điểm. Xem [QA](docs/week15/QA-RELEASE.md).

Bản api.md trước đồng bộ: [lịch sử](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/8d5630551577511dba51f5b35744157c036792c4/api.md).
