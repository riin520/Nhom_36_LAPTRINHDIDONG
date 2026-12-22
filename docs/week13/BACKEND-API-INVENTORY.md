# Backend API inventory · W13-FINAL-07 Round 1/2

Ứng viên Final Backend Completion có **64 cặp method/path**. Inventory lịch sử tại giai đoạn 07 khớp **59 cặp method/path** trong các router thực sự mount từ app Express của ứng viên. Middleware giá, ca và đơn có nhiều mount theo thứ tự parser, đã đếm từng route một lần. Method liệt kê là các route khai báo tường minh. [App](../../backend/src/app.js) · [Hợp đồng chi tiết](../api-contract.md)

**Quyền.** P công khai. T bắt buộc JWT của tài khoản hiện hành. C chỉ CHU_CHUOI. M chỉ QUAN_LY trong scope DB. A là CHU_CHUOI hoặc QUAN_LY trong scope DB. K là KHACH. A/K giới hạn tài nguyên theo chủ đơn và trạng thái. O là guest hoặc KHACH với JWT hợp lệ nếu có gửi. Route có JWT dùng 401 thiếu/sai token và 403 sai quyền hoặc tài khoản khóa. Các mã ứng dụng chung và lỗi 500 xem hợp đồng.

**Coverage.** N01–18 là request đã chạy trong Newman 6.2.3 từ collection chính. REPORT-SQL là đúng sáu ca PostgreSQL qua CTE. F7-PG01–04 là ca QA chọn lọc trên ứng viên. Tên test file là coverage hồi quy. “04 PG”, “05 PG”, “06 PG” và “SQL lịch sử” là bằng chứng kế thừa theo ứng viên/lượt riêng. Các mã này không gộp thành kết quả runtime của lượt 07.

| Method/path | Auth | Request chính | Response thành công | HTTP chính | Coverage | Source |
| --- | --- | --- | --- | --- | --- | --- |
| `POST /api/ma-giam-gia/kiem-tra` | P | ma, ban_id, mon hoặc items | hop_le, so_tien_giam, thanh_tien, loi? | 200 kể cả mã không áp dụng, 400/409 lỗi giỏ/bàn | N18, giá và tạo đơn §14 | [vouchers.js:11](../../backend/src/routes/vouchers.js#L11) |
| `GET /api/ma-giam-gia` | A | — | VoucherAdmin[] theo chi nhánh thực của quản lý | 200 | N16–17, vouchers.test | [vouchers.js:23](../../backend/src/routes/vouchers.js#L23) |
| `POST /api/ma-giam-gia` | C | ma, loai_giam, gia_tri, hạn hiệu lực, lượt, ngưỡng, chi nhánh, cờ | VoucherAdmin | 201, 400, 409 | vouchers.test, SQL11 lịch sử | [vouchers.js:24](../../backend/src/routes/vouchers.js#L24) |
| `PUT /api/ma-giam-gia/:id` | C | id, cấu hình voucher chỉnh sửa; ma bất biến | VoucherAdmin | 200, 400, 404, 409 | vouchers.test, SQL11 lịch sử | [vouchers.js:25](../../backend/src/routes/vouchers.js#L25) |
| `PATCH /api/ma-giam-gia/:id/bat-tat` | C | id, dang_bat | VoucherAdmin | 200, 400, 404 | vouchers.test, SQL11 lịch sử | [vouchers.js:26](../../backend/src/routes/vouchers.js#L26) |
| `GET /api/nguoi-dung` | C | — | Danh sách DTO quản lý, so_ca_da_lam | 200 | employees.test, SQL15 lịch sử | [employees.js:27](../../backend/src/routes/employees.js#L27) |
| `POST /api/nguoi-dung` | C | ho_ten, sdt, email?, mat_khau, chi_nhanh_id | DTO quản lý | 201, 400, 404, 409 | employees.test, SQL15 lịch sử | [employees.js:28](../../backend/src/routes/employees.js#L28) |
| `PATCH /api/nguoi-dung/:id` | C | id, một trong ho_ten, sdt, email, chi_nhanh_id | DTO quản lý | 200, 400, 404, 409 | employees.test; 05.08 điều chuyển thật BLOCKED | [employees.js:29](../../backend/src/routes/employees.js#L29) |
| `PATCH /api/nguoi-dung/:id/khoa` | C | id, bi_khoa | DTO quản lý | 200, 400, 404, 409 | employees.test, 05 R2 khóa thật | [employees.js:30](../../backend/src/routes/employees.js#L30) |
| `PUT /api/mon/:id/chi-nhanh/:cnid` | C | id, cnid, gia_co_ban, het_hang? | Cấu hình gia_co_ban/het_hang theo món và CN | 200, 400, 404 | products-rbac.test, 05 PG | [products.js:39](../../backend/src/routes/products.js#L39) |
| `PATCH /api/mon/:id/chi-nhanh/:cnid/het-hang` | A | id, cnid, het_hang | Cấu hình giá/tồn hiện hành | 200, 400, 404 | products-rbac.test, 05 PG | [products.js:40](../../backend/src/routes/products.js#L40) |
| `GET /api/nhom-mon` | A | — | Nhóm món[] | 200 | products-rbac.test, catalog QA | [products.js:42](../../backend/src/routes/products.js#L42) |
| `POST /api/nhom-mon` | C | ten, thu_tu?, dang_hien? | Nhóm món | 201, 400, 409 | 05 catalog QA | [products.js:43](../../backend/src/routes/products.js#L43) |
| `PUT /api/nhom-mon/:id` | C | id, các trường nhóm cần cập nhật | Nhóm món | 200, 400, 404, 409 | products-rbac.test, 05 catalog QA | [products.js:44](../../backend/src/routes/products.js#L44) |
| `DELETE /api/nhom-mon/:id` | C | id | deleted, id | 200, 400, 404, 409 | 05 catalog QA, FK | [products.js:45](../../backend/src/routes/products.js#L45) |
| `GET /api/mon` | A | chi_nhanh_id?, nhom_mon_id?, dang_ban?, q? | Món[] có CN/giá/cờ nếu cấu hình | 200, 400 | products-rbac.test, 05 catalog QA | [products.js:48](../../backend/src/routes/products.js#L48) |
| `POST /api/mon` | C | nhom_mon_id, ten, mo_ta?, anh_url?, dang_ban?, cau_hinh_gia? | Món gốc và giá nếu yêu cầu | 201, 400, 404, 409 | 05 catalog QA | [products.js:49](../../backend/src/routes/products.js#L49) |
| `PUT /api/mon/:id` | C | id, các trường món cần cập nhật | Món gốc | 200, 400, 404, 409 | 05 catalog QA | [products.js:50](../../backend/src/routes/products.js#L50) |
| `PUT /api/mon/:id/tuy-chon` | C | id, nhom_tuy_chon_ids | inserted, deleted | 200, 400, 404 | 05 catalog PG assignment | [products.js:51](../../backend/src/routes/products.js#L51) |
| `PUT /api/mon/:id/topping` | C | id, topping_ids | inserted, deleted | 200, 400, 404 | 05 catalog PG assignment | [products.js:52](../../backend/src/routes/products.js#L52) |
| `DELETE /api/mon/:id` | C | id | deleted, id | 200, 400, 404, 409 | 05 catalog QA, FK | [products.js:53](../../backend/src/routes/products.js#L53) |
| `GET /api/nhom-tuy-chon` | A | — | Nhóm tùy chọn[] | 200 | products-rbac.test, SQL12 lịch sử | [products.js:56](../../backend/src/routes/products.js#L56) |
| `POST /api/nhom-tuy-chon` | C | ten, bat_buoc?, chon_nhieu?, thu_tu? | Nhóm tùy chọn | 201, 400, 409 | 05 catalog QA, SQL12 lịch sử | [products.js:57](../../backend/src/routes/products.js#L57) |
| `PUT /api/nhom-tuy-chon/:id` | C | id, các trường nhóm tùy chọn | Nhóm tùy chọn | 200, 400, 404, 409 | 05 catalog QA | [products.js:58](../../backend/src/routes/products.js#L58) |
| `GET /api/tuy-chon` | A | nhom_tuy_chon_id? | Tùy chọn[] | 200, 400 | products-rbac.test, SQL12 lịch sử | [products.js:60](../../backend/src/routes/products.js#L60) |
| `POST /api/tuy-chon` | C | nhom_tuy_chon_id, ten, phu_thu?, mac_dinh?, dang_dung? | Tùy chọn | 201, 400, 404, 409 | 05 catalog QA | [products.js:61](../../backend/src/routes/products.js#L61) |
| `PUT /api/tuy-chon/:id` | C | id, các trường tùy chọn | Tùy chọn | 200, 400, 404, 409 | 05 catalog QA | [products.js:62](../../backend/src/routes/products.js#L62) |
| `GET /api/topping` | A | — | Topping[] | 200 | products-rbac.test, SQL12 lịch sử | [products.js:64](../../backend/src/routes/products.js#L64) |
| `POST /api/topping` | C | ten, gia, dang_dung? | Topping | 201, 400, 409 | 05 catalog QA | [products.js:65](../../backend/src/routes/products.js#L65) |
| `PUT /api/topping/:id` | C | id, các trường topping | Topping | 200, 400, 404, 409 | 05 catalog QA | [products.js:66](../../backend/src/routes/products.js#L66) |
| `GET /api/chi-nhanh/:id/ban` | A | id chi nhánh | Bàn[] | 200, 400 | 05 catalog QA | [boards.js:8](../../backend/src/routes/boards.js#L8) |
| `GET /api/ban/:maQr` | P | maQr 32 hex | Bàn, dữ liệu chi nhánh, co_ca_mo | 200, 400 | N04, 05 catalog QA | [boards.js:9](../../backend/src/routes/boards.js#L9) |
| `POST /api/chi-nhanh/:id/ban` | A | id chi nhánh, ten_ban, dang_dung? | Bàn và ma_qr | 201, 400, 404, 409 | 05 catalog QA race | [boards.js:10](../../backend/src/routes/boards.js#L10) |
| `PATCH /api/ban/:id` | A | id, ten_ban?, dang_dung? | Bàn và ma_qr | 200, 400, 404, 409 | 05 catalog QA, 05 R2 khóa | [boards.js:11](../../backend/src/routes/boards.js#L11) |
| `POST /api/ban/:id/doi-qr` | A | id | Bàn và ma_qr mới | 200, 400, 404 | 05 catalog QA | [boards.js:12](../../backend/src/routes/boards.js#L12) |
| `POST /api/don-hang/tam-tinh` | P | ban_id, mon hoặc items, ma_giam_gia? | Các dòng, tổng tiền và bao_gia_du_kien | 200, 400, 409 | order-quote.test, F7-PG01 | [orders.js:12](../../backend/src/routes/orders.js#L12) |
| `POST /api/don-hang` | O | ban_id, mon, ma_client, ma_giam_gia?, phuong_thuc_tt?, ghi_chu?, bao_gia_du_kien? | Sáu trường tóm tắt tạo đơn/replay | 201 mới, 200 replay, 400, 401, 403, 409 | order-create/transaction.test, F7-PG01–03; 50 acceptance chưa tái chạy | [orders.js:28](../../backend/src/routes/orders.js#L28) |
| `POST /api/don-hang/ma-client/:maClient/huy` | P | UUID guest, ly_do_huy | Sáu trường tóm tắt đơn | 200, 400, 404, 409 | order-public.test, 04 PG; R1-QA-04 OPEN | [orders.js:32](../../backend/src/routes/orders.js#L32) |
| `PATCH /api/don-hang/:id/trang-thai` | A/K | id, trang_thai, ly_do_huy? | Sáu trường tóm tắt đơn | 200, 400, 404, 409 | order-status.test, 04 PG, 05 R2, 06 PG | [orders.js:42](../../backend/src/routes/orders.js#L42) |
| `GET /health` | P | — | status, db | 200, 503 | N01, core.test | [health.js:6](../../backend/src/routes/health.js#L6) |
| `POST /api/auth/dang-ky` | P | ho_ten, sdt, mat_khau, email? | DTO KHACH, không trả hash | 201, 400, 409 | customer.test, 06 PG | [auth.js:7](../../backend/src/routes/auth.js#L7) |
| `POST /api/auth/dang-nhap` | P | sdt, mat_khau | token, vai_tro, chi_nhanh_id, ho_ten | 200, 401, 403 khóa | N02/05, auth.test, 06 PG | [auth.js:8](../../backend/src/routes/auth.js#L8) |
| `GET /api/auth/toi` | T | Bearer | DTO tài khoản hiện hành | 200 | auth.test, 06 PG | [auth.js:9](../../backend/src/routes/auth.js#L9) |
| `GET /api/menu` | P | chi_nhanh_id | chi_nhanh, nhom chứa món, giá, đánh giá, tùy chọn/topping | 200, 400, 404 | N03, 05 catalog PG | [menu.js:6](../../backend/src/routes/menu.js#L6) |
| `GET /api/don-hang/ma-client/:maClient` | P | UUID guest | Đơn guest và chi_tiet snapshot | 200, 400, 404 | order-public.test, 04 PG; R1-QA-04 OPEN | [orders.js:31](../../backend/src/routes/orders.js#L31) |
| `GET /api/don-hang` | A | chi_nhanh_id?, trang_thai?, tu?, den?, limit?, offset? | don_hang, tong, limit, offset | 200, 400 | order-read.test, 05 R2 snapshot | [orders.js:34](../../backend/src/routes/orders.js#L34) |
| `GET /api/don-hang/:id` | A/K | id | Đơn và chi_tiet snapshot | 200, 400, 404 | order-read.test, 04/06 PG | [orders.js:41](../../backend/src/routes/orders.js#L41) |
| `POST /api/ca-lam/mo` | M | chi_nhanh_id, tien_dau_ca, ghi_chu? | Ca mở và số liệu khởi tạo | 201, 400, 404, 409 | shifts-open.test; SQL31 lịch sử | [caLam.js:26](../../backend/src/routes/caLam.js#L26) |
| `PATCH /api/ca-lam/:id/chot` | M | id, tien_mat_thuc_te, tien_ck_thuc_te, ghi_chu? | Ca đóng và số liệu đối soát | 200, 400, 404, 409 | shifts-close.test, 04 PG; SQL31 lịch sử | [caLam.js:28](../../backend/src/routes/caLam.js#L28) |
| `GET /api/ca-lam/hien-tai` | A | chi_nhanh_id; quản lý mặc định CN hiện hành | Ca đang mở và số liệu tạm | 200, 400, 404 | shifts.test, F7-PG04 | [caLam.js:31](../../backend/src/routes/caLam.js#L31) |
| `GET /api/ca-lam` | A | chi_nhanh_id?, tu?, den?, trang_thai? | Ca[] và số liệu tạm/snapshot | 200, 400 | shifts-history.test, SQL31 lịch sử | [caLam.js:32](../../backend/src/routes/caLam.js#L32) |
| `GET /api/chi-nhanh` | A | — | Chi nhánh[] theo phạm vi | 200 | branches.test, F7-PG04, SQL6 lịch sử | [branches.js:8](../../backend/src/routes/branches.js#L8) |
| `POST /api/danh-gia` | K | don_hang_id, mon_id, so_sao, nhan_xet? | id, don_hang_id, mon_id, so_sao, nhan_xet | 201, 400, 404, 409 | customer.test, F7-PG04 ca từ chối; ghi thật BLOCKED | [guest.js:7](../../backend/src/routes/guest.js#L7) |
| `GET /api/khach/toi/lich-su-don` | K | Bearer | don_hang[] tối đa 50 | 200 | 06 PG | [guest.js:8](../../backend/src/routes/guest.js#L8) |
| `GET /api/khach/toi/diem` | K | Bearer | id, diem_tich_luy, lich_su_diem[] tối đa 50 | 200, 404 | 06 R2 snapshot, F7-PG04 | [guest.js:9](../../backend/src/routes/guest.js#L9) |
| `GET /api/mon/:id/danh-gia` | P | id món | id, diem_tb, so_luot_danh_gia | 200, 400, 404 | customer.test, 06 PG mốc 0 | [guest.js:10](../../backend/src/routes/guest.js#L10) |
| `GET /api/bao-cao/doanh-thu` | A | tu, den, chi_nhanh_id?, theo?; theo chi nhánh chỉ C | Mảng ngay/tuan/CN, so_don, doanh_thu, gia_tri_tb | 200, 400 | N06–13, REPORT-SQL | [reports.js:9](../../backend/src/routes/reports.js#L9) |
| `GET /api/bao-cao/top-mon` | A | tu, den, chi_nhanh_id? | Mảng mon_id, ten_mon, so_luong_ban, doanh_thu | 200, 400 | N14, REPORT-SQL | [reports.js:10](../../backend/src/routes/reports.js#L10) |
| `GET /api/bao-cao/gio-cao-diem` | A | tu, den, chi_nhanh_id? | Mảng gio, so_don | 200, 400 | N15, REPORT-SQL | [reports.js:11](../../backend/src/routes/reports.js#L11) |
| `POST /api/nguoi-dung/:id/dat-lai-mat-khau` | C | id, mat_khau? | id, da_dat_lai và mat_khau_tam khi tự sinh | 200, 400, 403, 404, 409 | Baseline PR17 | [employees.js](../../backend/src/routes/employees.js) |
| `POST /api/auth/doi-mat-khau` | T | mat_khau_cu, mat_khau_moi | da_doi | 200, 400, 401, 403, 409 | Baseline PR17 | [auth.js](../../backend/src/routes/auth.js) |
| `PUT /api/chi-nhanh/:id` | C | id và trường chi nhánh cần đổi | Chi nhánh | 200, 400, 403, 404, 409 | Baseline PR17 | [branches.js](../../backend/src/routes/branches.js) |
| `GET /api/bao-cao/tong-quan` | A | chi_nhanh_id? | Chỉ số Tổng quan gồm số mã đang áp dụng | 200, 400, 403 | PR17 và BE-01 | [reports.js](../../backend/src/routes/reports.js) |
| `PUT /api/mon/:id/gia-chi-nhanh` | C | Phạm vi, giá mặc định và ngoại lệ | mon_id, gia_chi_nhanh | 200, 400, 403, 404 | BE-04 | [products.js](../../backend/src/routes/products.js) |

## Bắt buộc theo đề, khoản hỗ trợ và phần chưa xác minh

| Phân loại | Hiện trạng | Bằng chứng hoặc đích |
| --- | --- | --- |
| Bắt buộc Backend C.3 | REST, middleware JWT, RBAC phía server, bcrypt, truy vấn tham số, FK, transaction, schema/seed, health và tài liệu | 59 route, HTTP QA 401/403, SQL oracle, Newman. Dựng lại schema/seed trên DB trống còn BLOCKED. |
| Bắt buộc Đề 1 | Quản trị menu/giá/tùy chọn, bàn/QR, ca, khuyến mãi, nhân viên, báo cáo. Khách dùng QR/menu, quote/create, tracking/hủy, lịch sử/điểm và đánh giá | Có route tương ứng. Các ca review ghi thật, điều chuyển, gate tạo đơn và provenance còn ở sổ debt. |
| Điểm nhấn Đề 1 | Server giữ giá thật khi client gửi trường giá, chốt trạng thái và tiền theo transaction | F7-PG01 đối chiếu SQL 72.600 tổng trước giảm, 10.000 giảm và 62.600 đồng thực trả. |
| Dữ liệu demo | 3 chi nhánh, 32 món, 10 bàn mỗi chi nhánh và 66 đơn trong 14 ngày lịch Việt Nam | SQL observer 55432. |
| API hỗ trợ theo hợp đồng | Profile, lịch sử ca, CRUD voucher, phân trang và alias tương thích của request giỏ | Theo route đang mount và contract. Tên file router ban.js hoặc thuc-don.js không tạo API bổ sung. |
| Chưa tích hợp hoặc chưa xác minh | Camera/xuất QR, màn app, polling và âm báo trên thiết bị. Health HTTPS từ máy khác và smoke cloud | Thuộc 08 hoặc 07.08. |
| Ngoài phạm vi | DELETE khách/bàn, đổi điểm, thanh toán online hoặc web admin | Chưa triển khai và không đưa vào inventory công bố. |

Nguồn đối chiếu môn học. [Đề INT4211, C.3 và Đề 1](../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Final Verification Round 1](evidence/W13-FINAL-07-backend-qa.md)


## Rev10 — coverage evidence bổ sung

B09 inventory 59/59 route duy nhất, khớp baseline và matrix, 59 tham chiếu coverage/contract. B05 kiểm điều chuyển và scope thực qua endpoint, B06 kiểm POST review và race 201/409, GET/menu khớp oracle. B07 chốt provenance có bảo lưu, không phải một lượt chạy thêm endpoint guest. Newman đọc 18 request/51 assertion/9 route, write NOT RUN. T07 Node20 parity 34/34, 920 PASS, 200 SKIP; SQL/Node24 trước T01 là lịch sử. Không suy ra 100% code coverage. [Biên bản Rev10](evidence/W13-FINAL-07-release-acceptance.md).
