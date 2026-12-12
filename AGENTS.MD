# AGENTS.md – INT4211 · Nhóm 36 · Đề 1: Quản lý chuỗi quán cà phê – trà sữa

Tệp này là ngữ cảnh dùng chung cho mọi phiên làm việc với AI. Đặt ở thư mục gốc repo. Mọi prompt đều bắt đầu bằng "Đọc AGENTS.md".
Nếu công cụ không tự đọc, dán nguyên nội dung vào đầu phiên. Khi có `backend/db/schema.sql`, schema.sql là nguồn sự thật về bảng; tệp này chỉ tóm tắt.

## 1. Thứ tự ưu tiên khi các tài liệu mâu thuẫn
1. File đề (INT4211, phần A–F + Đề 1 + Phụ lục)  →  2. final.docx (chốt phân tích tuần 9)  →  3. phan-cong.md  →  4. PLAN.md.
Các điểm đã chốt khi tài liệu lệch nhau:
- Kết nối Supabase: **Connection pooler, Session mode, cổng 5432** (đề B.3). Không dùng cổng 6543, không dùng Direct connection.
- CSDL: **19 bảng** (như final.docx), không phải 15 bảng của PLAN.md. Chi tiết đơn lưu bằng bảng `chi_tiet_don_tuy_chon`, có `lich_su_diem`, `don_hang_log`.
- Mã QR của bàn là `ban.ma_qr` (32 ký tự hex ngẫu nhiên). `ban.id` là số nguyên, **không** đưa vào QR.
- Điểm tích luỹ: `floor(thanh_tien / 10000)` điểm, ghi `lich_su_diem`.
- Đăng nhập bằng **số điện thoại** (`nguoi_dung.sdt` UNIQUE NOT NULL); email có thể trống.
- Lịch: tuần 8→15 (không phải tuần 1→8 của PLAN.md). Mốc: tuần 9 chốt phân tích, tuần 11 giữa kỳ (1,0 điểm, không nộp bù), tuần 13 bản chạy được, tuần 15 bảo vệ.
- Dữ liệu mẫu theo đề: tối thiểu 3 chi nhánh, 30 món, 10 bàn mỗi chi nhánh, 60 đơn rải trong 14 ngày.
- Lỗi trả về: `{ "error": { "code": "MA_LOI", "message": "..." } }`.

## 2. Stack bắt buộc
| Lớp | Công nghệ |
| --- | --- |
| App Admin | Android Java + XML, minSdk 24, Retrofit 2.11 + Gson + logging-interceptor, MPAndroidChart, ZXing core (sinh QR) |
| App Client | Flutter 3.35+ / Dart 3; gói `http`, `shared_preferences`, `mobile_scanner`, `provider`, `uuid`, `intl` |
| Backend | Node.js 20 + Express 4, `pg` (SQL thuần), `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`; test bằng `node --test` |
| CSDL | PostgreSQL 15 trên Supabase (gói Free); ảnh dùng Supabase Storage hoặc URL, **không** base64 |
| Deploy | Render Web Service gói Free, Root Directory `backend`, Build `npm install`, Start `node src/index.js` |
Biến môi trường: `DATABASE_URL`, `JWT_SECRET` (≥32 ký tự), `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `PORT`. Có `backend/.env.example`; **`.env` nằm trong `.gitignore` từ commit đầu tiên**.
`pg.Pool`: `ssl: { rejectUnauthorized: false }`, `max: 5`.

## 3. Quy tắc bất biến (vi phạm là mất điểm)
1. Mọi quyết định nghiệp vụ nằm ở backend. App chỉ gửi **lựa chọn** (`mon_id`, `tuy_chon_id[]`, `topping_id[]`, `so_luong`, `ma_giam_gia`) và hiển thị kết quả. App **không bao giờ gửi giá**; server **bỏ qua mọi field giá** (`gia`, `don_gia`, `thanh_tien`, `tong_tien`…) nếu client gửi, không báo lỗi.
2. Tiền là số nguyên đồng. Cột `BIGINT`. Không dùng số thực ở bất kỳ lớp nào. Thư viện `pg` trả `BIGINT` dạng chuỗi: bắt buộc `types.setTypeParser(20, Number)` hoặc ép `Number()`.
3. Mọi truy vấn dùng tham số `$1, $2`. Không nối chuỗi SQL.
4. Phân quyền kiểm ở middleware theo `vai_tro` và đối chiếu chi nhánh của tài nguyên với phạm vi quản lý. Theo C14, phạm vi `GET /api/mon` và PATCH hết hàng lấy từ bản ghi `req.nguoiDung` mà middleware đọc trong DB. QUAN_LY chi nhánh A truy cập dữ liệu thuộc B nhận `403`. CHU_CHUOI qua mọi chi nhánh. Ẩn nút trên app không thay cho kiểm ở server.
5. Mật khẩu băm `bcryptjs`; không bao giờ trả `mat_khau_hash`. Đăng nhập sai luôn trả 401 chung (không lộ "sai mật khẩu" hay "sai số điện thoại").
6. Thời gian lưu `TIMESTAMPTZ` (UTC); báo cáo theo ngày dùng `AT TIME ZONE 'Asia/Ho_Chi_Minh'`.
7. Express 4 không tự bắt lỗi async: mọi handler bọc `asyncHandler`; lỗi nghiệp vụ ném `AppError(status, code, message)`; có `errorHandler` cuối cùng; lỗi ngoài dự kiến trả 500 `INTERNAL` và không lộ stack.
8. `schema.sql` + `seed.sql` chạy lại được từ đầu trên CSDL trống.
9. Tên app, package và TAG log chứa mã nhóm 36 (`N36`).
10. Không thêm tính năng ngoài đề; không có web admin, không push notification, không cổng thanh toán (chuyển khoản chỉ **ghi nhận thủ công**).

## 4. Mô hình dữ liệu (tóm tắt 19 bảng)
Vận hành: `chi_nhanh`, `nguoi_dung`, `ban`, `ca_lam`, `ma_giam_gia`. Thực đơn: `nhom_mon`, `mon`, `mon_chi_nhanh`, `nhom_tuy_chon`, `tuy_chon`, `mon_tuy_chon`, `topping`, `mon_topping`. Giao dịch: `don_hang`, `chi_tiet_don`, `chi_tiet_don_tuy_chon`, `danh_gia`, `lich_su_diem`, `don_hang_log`.
- `chi_nhanh(id, ten UNIQUE, dia_chi, quan, sdt CHECK ^0[0-9]{9,10}$, gio_mo, gio_dong CHECK >, dang_hoat_dong, tao_luc)`.
- `nguoi_dung(id, ho_ten, sdt UNIQUE NOT NULL, email UNIQUE null, mat_khau_hash, vai_tro CHECK IN (CHU_CHUOI,QUAN_LY,KHACH), chi_nhanh_id FK null, diem_tich_luy>=0, bi_khoa, tao_luc)`; CHECK QUAN_LY ⇒ chi_nhanh_id NOT NULL; CHU_CHUOI/KHACH ⇒ chi_nhanh_id NULL.
- `nhom_mon(id, ten UNIQUE, thu_tu, dang_hien)`; `mon(id, nhom_mon_id FK RESTRICT, ten UNIQUE trong nhóm, mo_ta, anh_url CHECK http(s)://, dang_ban)`. Món **không có giá gốc**.
- `mon_chi_nhanh(PK mon_id+chi_nhanh_id, gia_co_ban CHECK 0..10.000.000, het_hang)`. Không có dòng ⇒ chi nhánh không bán món đó.
- `nhom_tuy_chon(id, ten UNIQUE, bat_buoc, chon_nhieu, thu_tu)` (Size / Mức đường / Mức đá); `tuy_chon(id, nhom_tuy_chon_id, ten, phu_thu 0..1.000.000, mac_dinh, dang_dung, UNIQUE(nhom,ten))`; `mon_tuy_chon(PK mon_id+nhom_tuy_chon_id)`.
- `topping(id, ten UNIQUE, gia 0..1.000.000, dang_dung)`; `mon_topping(PK mon_id+topping_id)`. Phụ thu tuỳ chọn và giá topping dùng chung toàn chuỗi.
- `ban(id, chi_nhanh_id, ten_ban UNIQUE trong chi nhánh, ma_qr VARCHAR(64) UNIQUE default encode(gen_random_bytes(16),'hex'), dang_dung)`.
- `ca_lam(id, chi_nhanh_id, nguoi_dung_id, tien_dau_ca>=0, mo_luc, dong_luc, doanh_thu_ca, tien_mat_ky_vong, tien_mat_thuc_te>=0, tien_ck_thuc_te>=0, tien_chenh_lech (được âm), trang_thai CHECK IN (DANG_MO,DA_DONG), ghi_chu)`; CHECK DA_DONG ⇒ dong_luc NOT NULL; **partial unique index**: mỗi chi nhánh chỉ 1 ca DANG_MO; mỗi người chỉ 1 ca DANG_MO.
- `ma_giam_gia(id, ma UNIQUE, loai_giam CHECK IN (PHAN_TRAM,SO_TIEN), gia_tri>0 (PHAN_TRAM ≤100), don_toi_thieu>=0, giam_toi_da null, tu_luc, den_luc CHECK >, so_luot_toi_da>0, da_dung CHECK 0..so_luot_toi_da, chi_nhanh_id null = toàn chuỗi, dang_bat)`.
- `don_hang(id, ma_don UNIQUE, ma_client UUID UNIQUE, chi_nhanh_id, ban_id, khach_id null = khách vãng lai, ca_lam_id, ma_giam_gia_id null, trang_thai CHECK IN (CHO_PHA,DANG_PHA,HOAN_TAT,HUY) default CHO_PHA, tong_tien_hang>=0, tien_giam>=0, thanh_tien, phuong_thuc_tt CHECK IN (TIEN_MAT,CHUYEN_KHOAN), ghi_chu, ly_do_huy, tao_luc, hoan_tat_luc, huy_luc)`; CHECK `thanh_tien = tong_tien_hang - tien_giam AND thanh_tien >= 0`; HOAN_TAT ⇒ hoan_tat_luc; HUY ⇒ huy_luc + ly_do_huy.
- `chi_tiet_don(id, don_hang_id CASCADE, mon_id, ten_mon snapshot, don_gia snapshot, phu_thu (1 đơn vị), so_luong 1..99, thanh_tien CHECK = (don_gia+phu_thu)*so_luong, ghi_chu)`.
- `chi_tiet_don_tuy_chon(id, chi_tiet_don_id CASCADE, tuy_chon_id null SET NULL, topping_id null SET NULL, ten_snapshot, phu_thu_snapshot)`; CHECK đúng một trong tuy_chon_id / topping_id khác NULL; UNIQUE có điều kiện chặn chọn trùng.
- `danh_gia(id, don_hang_id, khach_id, mon_id, so_sao 1..5, nhan_xet ≤500, tao_luc, UNIQUE(don_hang_id, mon_id))`; `lich_su_diem(id, khach_id, don_hang_id SET NULL, thay_doi ≠ 0, ly_do, tao_luc)`; `don_hang_log(id, don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id SET NULL, ghi_chu, tao_luc)`.
- Index chính: `don_hang(chi_nhanh_id, trang_thai, tao_luc DESC)`; `don_hang(chi_nhanh_id, hoan_tat_luc) WHERE trang_thai='HOAN_TAT'`; `don_hang(khach_id)`; `don_hang(ca_lam_id)`; `chi_tiet_don(mon_id)`; `chi_tiet_don(don_hang_id)`; `mon_chi_nhanh(chi_nhanh_id)`; `danh_gia(mon_id)`; `lich_su_diem(khach_id)`.

## 5. Quy ước API
- Tiền tố `/api` (trừ `GET /health`). JSON snake_case. Thời gian ISO-8601 UTC. Header `Authorization: Bearer <jwt>`.
- JWT payload `{ sub: nguoi_dung.id, vai_tro, chi_nhanh_id }`, hết hạn sau 12 giờ. Tài khoản `bi_khoa=true` không đăng nhập được (403 `TAI_KHOAN_BI_KHOA`) và token cũ bị chặn ở middleware (kiểm `bi_khoa` mỗi request).
- Mã trạng thái: 200, 201, 400 (dữ liệu sai), 401 (thiếu/sai token), 403 (sai vai trò hoặc sai chi nhánh), 404, 409 (xung đột trạng thái), 500.
- Vai trò viết tắt: **A** = QUAN_LY + CHU_CHUOI (QUAN_LY bị ép vào chi nhánh của mình); **C** = chỉ CHU_CHUOI; **K** = KHACH; **P** = công khai; **O** = đăng nhập tuỳ chọn.

## 6. Hợp đồng API
| Phương thức + đường dẫn | Ai | Nội dung |
| --- | --- | --- |
| `GET /health` | P | `{status:"ok", db:true}` |
| `POST /api/auth/dang-ky` | P | `{ho_ten, sdt, mat_khau, email?}` → 201; 409 `SDT_DA_TON_TAI` |
| `POST /api/auth/dang-nhap` | P | `{sdt, mat_khau}` → `{token, vai_tro, chi_nhanh_id, ho_ten}`; 401 `SAI_THONG_TIN`; 403 `TAI_KHOAN_BI_KHOA` |
| `GET /api/auth/toi` | đã đăng nhập | thông tin người dùng hiện tại |
| `GET /api/ban/:maQr` | P | bàn + chi nhánh (`dang_hoat_dong`, `co_ca_mo`) + thực đơn đang bán; 400 `BAN_KHONG_HOP_LE` |
| `GET /api/menu?chi_nhanh_id=` | P | thực đơn chi nhánh: nhóm (đang hiện) → món (có dòng `mon_chi_nhanh`, `dang_ban`), kèm `gia`, `het_hang`, `anh_url`, `mo_ta`, `diem_tb`, `so_danh_gia`, nhóm tuỳ chọn + tuỳ chọn, topping |
| `GET /api/mon?chi_nhanh_id=&nhom_mon_id=&dang_ban=&q=` | A | danh sách quản trị, tìm theo tên. QUAN_LY dùng chi nhánh hiện tại đọc từ DB theo C14 |
| `GET /api/mon/:id/danh-gia` | P | đánh giá và điểm trung bình |
| `GET /api/chi-nhanh` | A | QUAN_LY chỉ thấy chi nhánh mình |
| `POST /api/don-hang/tam-tinh` | P | `{ban_id, mon[], ma_giam_gia?}` → các dòng, `tong_tien_hang`, `tien_giam`, `thanh_tien` (không ghi DB) |
| `POST /api/ma-giam-gia/kiem-tra` | P | `{ma, ban_id, mon[]}` → `{hop_le, so_tien_giam, thanh_tien}` |
| `POST /api/don-hang` | O | `{ban_id, mon:[{mon_id,tuy_chon_id[],topping_id[],so_luong,ghi_chu?}], ma_giam_gia?, phuong_thuc_tt, ma_client, ghi_chu?}` → 201 `{id, ma_don, trang_thai, tong_tien_hang, tien_giam, thanh_tien}`; trùng `ma_client` → 200 trả đơn cũ |
| `GET /api/don-hang/ma-client/:maClient` | P | khách vãng lai theo dõi đơn bằng UUID không đoán được |
| `POST /api/don-hang/ma-client/:maClient/huy` | P | `{ly_do_huy}`; chỉ khi `CHO_PHA` |
| `GET /api/don-hang/:id` | A, K (đơn của mình) | chi tiết đơn |
| `GET /api/don-hang?chi_nhanh_id=&trang_thai=&tu=&den=` | A | hàng đợi đơn cho app Admin (QUAN_LY bị ép chi nhánh mình) |
| `PATCH /api/don-hang/:id/trang-thai` | A, K (chỉ huỷ đơn của mình khi `CHO_PHA`) | `{trang_thai, ly_do_huy?}` |
| `GET /api/khach/toi/lich-su-don`, `GET /api/khach/toi/diem` | K | lịch sử đơn, số điểm + lịch sử điểm |
| `POST /api/danh-gia` | K | `{don_hang_id, mon_id, so_sao, nhan_xet?}` |
| `GET/POST /api/nhom-mon`, `PUT/DELETE /api/nhom-mon/:id` | GET A, ghi C | nhóm món |
| `GET/POST /api/mon`, `PUT/DELETE /api/mon/:id` | GET A, ghi C | món gốc. DELETE bị RESTRICT khi đã có đơn thì trả 409, nên dùng `dang_ban=false` |
| `PUT /api/mon/:id/chi-nhanh/:cnid` | C | UPSERT giá. `het_hang` tùy chọn, khi bỏ qua giữ cờ dòng cũ hoặc mặc định `false` cho dòng mới |
| `PATCH /api/mon/:id/chi-nhanh/:cnid/het-hang` | A | `{het_hang}` trên dòng có sẵn. QUAN_LY chỉ chi nhánh hiện tại đọc từ DB |
| `GET/POST/PUT /api/nhom-tuy-chon`, `/api/tuy-chon`, `/api/topping`; `PUT /api/mon/:id/tuy-chon`, `PUT /api/mon/:id/topping` | GET A, ghi C | quản lý tuỳ chọn, topping và gán cho món |
| `GET /api/chi-nhanh/:id/ban`, `POST /api/chi-nhanh/:id/ban`, `PATCH /api/ban/:id`, `POST /api/ban/:id/doi-qr` | A | quản lý bàn và QR; trả `ma_qr` |
| `GET /api/ca-lam/hien-tai?chi_nhanh_id=` | A | Chủ chuỗi phải chỉ định chi nhánh, quản lý chỉ đọc chi nhánh hiện tại. Trả ca mở và ba chỉ số UC-04 |
| `POST /api/ca-lam/mo` | QUAN_LY | `{chi_nhanh_id, tien_dau_ca, ghi_chu?}`. Server đối chiếu ngữ cảnh chi nhánh với tài khoản hiện tại dưới khóa DB |
| `PATCH /api/ca-lam/:id/chot` | QUAN_LY | `{tien_mat_thuc_te, tien_ck_thuc_te, ghi_chu?}`. Chỉ chốt ca do chính mình mở tại chi nhánh hiện tại |
| `GET /api/ca-lam?chi_nhanh_id=&trang_thai=&tu=&den=` | A | Chủ chuỗi xem toàn chuỗi hoặc lọc chi nhánh, quản lý đọc các ca tại chi nhánh hiện tại. Trả tối đa 200 ca, lọc ngày Việt Nam theo thời điểm mở |
| `GET /api/bao-cao/doanh-thu?tu=&den=&chi_nhanh_id=&theo=ngay\|tuan\|chi_nhanh` | A (`theo=chi_nhanh` chỉ C) | số liệu biểu đồ |
| `GET /api/bao-cao/top-mon`, `GET /api/bao-cao/gio-cao-diem` | A | cùng tham số `tu, den, chi_nhanh_id` |
| `GET/POST/PUT /api/ma-giam-gia`, `PATCH /api/ma-giam-gia/:id/bat-tat` | C | quản lý khuyến mãi |
| `GET /api/nguoi-dung`, `POST /api/nguoi-dung`, `PATCH /api/nguoi-dung/:id/khoa`, `PATCH /api/nguoi-dung/:id` | C | nhân viên: thêm/khoá/phân quyền; danh sách có `so_ca_da_lam` |

**Lịch sử quyền thực đơn.** Thiết kế ban đầu cho A ghi danh mục và cấu hình giá tại chi nhánh của quản lý. PM duyệt C14 ngày 12/12/2026, chuyển quyền ghi dữ liệu dùng chung và thiết lập giá sang chủ chuỗi, giới hạn năm GET quản trị ở A và tách thao tác hết hàng. `GET /api/menu` tiếp tục công khai. [Contract C14](docs/api-contract.md#12-api-quản-trị-thực-đơn-theo-c14)

## 7. Nghiệp vụ
### 7.1 Tính tiền (một hàm thuần dùng cho `tam-tinh`, `kiem-tra`, `don-hang`)
Với mỗi dòng: món phải `dang_ban`, có dòng `mon_chi_nhanh` của chi nhánh (suy từ `ban_id`), không `het_hang`. `so_luong` nguyên 1..99.
Tuỳ chọn: mọi `tuy_chon_id` phải `dang_dung` và thuộc nhóm đã gán cho món (`mon_tuy_chon`); mỗi nhóm `chon_nhieu=false` chỉ được chọn tối đa 1; nhóm `bat_buoc` phải có đúng 1. Topping phải `dang_dung` và thuộc `mon_topping` của món.
`phu_thu = Σ phu_thu tuỳ chọn + Σ gia topping`; `thanh_tien_dong = (gia_co_ban + phu_thu) × so_luong`; `tong_tien_hang = Σ dòng`.
### 7.2 Giảm giá
Kiểm: mã tồn tại, `dang_bat`, trong hạn, đúng chi nhánh (hoặc mã toàn chuỗi), `da_dung < so_luot_toi_da`, `tong_tien_hang ≥ don_toi_thieu`.
`PHAN_TRAM`: `min(floor(tong × gia_tri / 100), giam_toi_da nếu có)`; `SO_TIEN`: `gia_tri`.
`tien_giam = min(tong_tien_hang, floor(giam_tho / 1000) × 1000)`; `thanh_tien = tong_tien_hang − tien_giam ≥ 0`.
Lỗi: `MA_KHONG_TON_TAI`, `MA_TAT`, `MA_HET_HAN`, `MA_HET_LUOT`, `CHUA_DU_DIEU_KIEN`, `MA_KHONG_AP_DUNG` (đều 400).
### 7.3 Tạo đơn (một transaction)
1. `SELECT … FROM ca_lam WHERE chi_nhanh_id=$1 AND trang_thai='DANG_MO' FOR UPDATE`; không có ca → 409 `CHUA_MO_CA`. Chi nhánh `dang_hoat_dong=false` → 409 `CHI_NHANH_TAM_NGHI`. Bàn `dang_dung=false` → 400 `BAN_KHONG_HOP_LE`.
2. Trùng `ma_client` → trả đơn cũ (200).
3. Đọc giá thật từ DB trong transaction; tính tiền (7.1) và giảm giá (7.2).
4. INSERT `don_hang` (gắn `ca_lam_id`), `chi_tiet_don`, `chi_tiet_don_tuy_chon` (snapshot tên + phụ thu), `don_hang_log`.
5. `UPDATE ma_giam_gia SET da_dung=da_dung+1 WHERE id=$1 AND dang_bat AND now() BETWEEN tu_luc AND den_luc AND da_dung < so_luot_toi_da RETURNING id`; 0 dòng → ROLLBACK, 400 `MA_HET_LUOT`.
### 7.4 Trạng thái đơn
`CHO_PHA → DANG_PHA → HOAN_TAT`; `CHO_PHA|DANG_PHA → HUY` (bắt buộc `ly_do_huy`). Bước khác → 400 `TRANSITION_KHONG_HOP_LE`; đơn đã `HOAN_TAT`/`HUY` → 409 `DON_DA_KET_THUC`.
Quyền: QUAN_LY/CHU_CHUOI đổi mọi bước hợp lệ (QUAN_LY chỉ đơn của chi nhánh mình, sai → 403). KHACH và khách vãng lai chỉ huỷ được đơn **của mình** khi còn `CHO_PHA`.
Mỗi lần đổi: `SELECT … FOR UPDATE` đơn, `UPDATE … WHERE trang_thai = <trạng thái cũ>`, ghi `don_hang_log`. `HOAN_TAT`: ghi `hoan_tat_luc`; nếu có `khach_id`: `diem = floor(thanh_tien/10000)`, cộng `diem_tich_luy`, ghi `lich_su_diem` (cùng transaction).
### 7.5 Ca làm
C15–C18 đã triển khai. 02.01–02.07 đã nghiệm thu, gồm bốn endpoint và tranh chấp với quản trị nhân viên trên PostgreSQL local. 02.08 đóng gói giai đoạn 2, chờ BA/PO review và người dùng nghiệm thu. Checkpoint chính thức giữ 21/71 (29,58%), giai đoạn 2 đạt 7/8. QA HTTP tranh chấp đơn hàng và chốt ca thuộc giai đoạn 3–4. [Contract ca làm](docs/api-contract.md#13-api-ca-làm-theo-c15c18) · [Evidence giai đoạn 2](docs/week13/evidence/W13-FINAL-02-shifts-employees.md#p-w13-final-0208--nghiệm-thu-và-đóng-gói-giai-đoạn-2)

- Mở ca dùng transaction `READ COMMITTED` và khóa dòng `nguoi_dung` như API nhân viên. Server đọc lại vai trò, trạng thái khóa và chi nhánh. Ngữ cảnh chi nhánh cũ trả 409 `CHI_NHANH_DA_THAY_DOI`. Chi nhánh tạm nghỉ chặn mở ca với 409 `CHI_NHANH_TAM_NGHI`. Hai partial unique index giới hạn một ca mở cho từng chi nhánh và từng nhân viên, trùng trả 409 `DA_CO_CA_MO`.
- Chốt ca dùng `READ COMMITTED`, khóa và đọc lại dòng người dùng trước khi khóa dòng ca. Quản lý chỉ chốt ca do mình mở tại chi nhánh hiện tại, kể cả chi nhánh đang tạm nghỉ. Đơn `CHO_PHA` hoặc `DANG_PHA` chặn chốt với 409 `CON_DON_CHUA_KET_THUC` kèm `ma_don` ngoài `error`. Ca đã đóng trả 409 `CA_DA_DONG`. Tiền đầu ca và hai khoản thực nhập là số JSON nguyên an toàn không âm.
- Doanh thu là tổng `thanh_tien` của đơn `HOAN_TAT` trong ca. Tiền mặt kỳ vọng cộng tiền đầu ca và tổng đơn tiền mặt hoàn tất. Chuyển khoản kỳ vọng là tổng đơn chuyển khoản hoàn tất. Tiền mặt và chuyển khoản thực tế lấy từ người dùng. `tien_chenh_lech = tien_mat_thuc_te − tien_mat_ky_vong`. Chênh lệch khác 0 vẫn được chốt, app hiển thị cảnh báo đỏ.
- GET ca hiện tại trả số tạm tính, số đơn hoàn tất, số đơn hủy và tổng giảm giá của đơn hoàn tất cùng ca. Lịch sử trả DTO 14 trường, lọc ngày Việt Nam theo `mo_luc` với cận cuối loại trừ đầu ngày liền sau `den`. Ca mở trả số tạm tính và `null` cho tiền thực nhập, chênh lệch và thời điểm đóng. Ca đóng đọc snapshot và giữ `null` ở trường thiếu. Số bắt buộc vượt miền an toàn trả 500 `INTERNAL`.
### 7.6 Đánh giá
Đơn thuộc khách, `HOAN_TAT`, món có trong đơn, chưa đánh giá món đó trong đơn đó (409 `DA_DANH_GIA`), `so_sao` 1..5, `nhan_xet ≤ 500`. Không sửa/xoá đánh giá.
### 7.7 Báo cáo
Chỉ tính đơn `HOAN_TAT`. Kiểm `tu ≤ den`, khoảng ≤ 366 ngày (400). QUAN_LY luôn bị ép chi nhánh của mình, truyền chi nhánh khác → 403. Không có đơn → trả mảng rỗng. Doanh thu theo ngày trả `{ngay, so_don, doanh_thu, gia_tri_tb}`; top món: tối đa 10; giờ cao điểm: `gio` 0..23 và `so_don` (theo giờ Việt Nam).
### 7.8 Mã lỗi thường dùng
`UNAUTHORIZED`(401), `FORBIDDEN`(403), `VALIDATION`(400), `NOT_FOUND`(404), `BAN_KHONG_HOP_LE`, `CHUA_MO_CA`, `CHI_NHANH_TAM_NGHI`, `MON_KHONG_BAN_TAI_CN`, `MON_HET_HANG`, `TUY_CHON_KHONG_HOP_LE`, `TOPPING_KHONG_HOP_LE`, `SO_LUONG_KHONG_HOP_LE`, `GIA_KHONG_HOP_LE`, `TRANSITION_KHONG_HOP_LE`, `DON_DA_KET_THUC`, `CON_DON_CHUA_KET_THUC`, `CA_DA_DONG`, `DON_CHUA_HOAN_TAT`, `DA_DANH_GIA`, `SDT_DA_TON_TAI`, `SAI_THONG_TIN`, `TAI_KHOAN_BI_KHOA`.

## 8. Yêu cầu bắt buộc theo đề
**App Admin (C.1, ≥ 6 màn hình):** (1) đăng nhập, lưu token, tự đăng xuất khi hết hạn/401; (2) ≥ 2 vai trò thấy chức năng khác nhau; (3) ≥ 2 danh sách RecyclerView + Adapter + ViewHolder; (4) Fragment hoặc nhiều Activity, điều hướng rõ; (5) form kiểm tra hợp lệ, báo lỗi đúng ô; (6) hộp thoại xác nhận trước mọi thao tác xoá + Toast/Snackbar; (7) ≥ 1 màn báo cáo có biểu đồ (MPAndroidChart); (8) 3 trạng thái đang tải / thành công / lỗi mạng; (9) không mất dữ liệu form khi xoay màn hình; (10) tên app + TAG log chứa mã nhóm. Retrofit: `BASE_URL` có dấu `/` cuối, timeout 90 giây, có quyền INTERNET, release dùng https.
**App Client (C.2, ≥ 6 màn hình):** (1) đăng ký/đăng nhập, token bằng `shared_preferences`; (2) Navigator nhiều màn hình, có trả kết quả về màn trước; (3) ≥ 2 `ListView.builder` tải từ API; (4) Form + validator; (5) Scaffold + Drawer hoặc NavigationBar; (6) hộp thoại xác nhận + SnackBar Hoàn tác khi xoá; (7) 3 trạng thái (CircularProgressIndicator / dữ liệu / lỗi có "Thử lại"); (8) ảnh URL có `loadingBuilder` + `errorBuilder`; (9) kiểm `mounted` sau mỗi `await`; (10) `flutter analyze` không lỗi. Giải mã tiếng Việt bằng `utf8.decode(res.bodyBytes)`; gán `Future` trong `initState`, không gọi API trong `build()`.
**Backend (C.3):** REST nhất quán; đúng 200/201/400/401/403/404/409/500; middleware JWT; phân quyền phía server; bcrypt; tham số `$n`; ≥ 8 bảng có khoá ngoại; ≥ 1 transaction; `schema.sql` + `seed.sql`; `api.md` hoặc Postman; `GET /health`.
**Chức năng Admin theo đề 1:** đăng nhập theo vai trò (chủ chuỗi / quản lý ca); quản lý thực đơn (nhóm món, món, size, topping, giá theo chi nhánh, bật/tắt hết hàng); nhận đơn gần thời gian thực có âm báo (polling 3 giây); quản lý bàn + QR (sinh, in/xuất ảnh); mở–chốt ca; báo cáo (doanh thu ngày/tuần/chi nhánh, top 10 món, giờ cao điểm – biểu đồ cột); khuyến mãi (theo %, theo số tiền, hạn dùng, số lượt tối đa); nhân viên (thêm/khoá, phân quyền, số ca).
**Chức năng Client theo đề 1:** quét QR mở đúng chi nhánh + số bàn (không cần đăng nhập); duyệt theo nhóm, tìm món, ảnh + mô tả; tuỳ chọn size/đường/đá/topping, giá tự cập nhật (lấy từ server); giỏ hàng, mã giảm giá, tiền mặt/chuyển khoản; theo dõi đơn gần thời gian thực (polling 5 giây); đăng ký/đăng nhập tích điểm; lịch sử đơn + điểm; đánh giá 1–5 sao + nhận xét sau khi hoàn tất.
**Điểm nhấn kỹ thuật (chấm kỹ nhất):** luồng đơn gần thời gian thực giữa hai app và **tính tiền ở máy chủ**; phải chứng minh được sửa giá trên điện thoại không làm đổi số tiền thật của đơn (demo bằng Postman: thêm `"gia": 1` và `"thanh_tien": 1` vào body → tiền thật không đổi).

## 9. Dữ liệu mẫu và tài khoản thử nghiệm
3 chi nhánh (địa chỉ thật ở TP.HCM), 5 nhóm món, ≥ 30 món (một số món không bán ở một chi nhánh, giá khác nhau giữa chi nhánh, vài món `het_hang`), 3 nhóm tuỳ chọn (Size, Mức đường, Mức đá), ≥ 5 topping, 10 bàn mỗi chi nhánh, 3 mã giảm giá (1 theo %, 1 theo số tiền, 1 đã hết hạn), 60–70 đơn rải 14 ngày (phần lớn `HOAN_TAT`, vài `HUY`) gắn vào các ca đã đóng, mỗi chi nhánh 1 ca đang mở hôm nay.
Tài khoản (mật khẩu `123456`, băm bằng `crypt('123456', gen_salt('bf', 10))` của pgcrypto): chủ chuỗi `0900000001`; quản lý ca `0900000011`, `0900000012`, `0900000013` (chi nhánh 1, 2, 3); khách `0900000101`, `0900000102`.

## 10. Cấu trúc và quy ước
```
backend/  src/{index.js, app.js, db.js, middleware/{auth.js,errorHandler.js}, routes/, services/, utils/}  db/{schema.sql, seed.sql}  test/  .env.example
admin-android/  (package com.nhom36.cafeadmin)      client-flutter/  (package com.nhom36.cafeclient)
docs/{api-contract.md, api.md, DEPLOY.md, TEST-CASES.md, week9/}   postman/
```
Git: tài khoản GitHub riêng mỗi người, nhánh `feat/<ten>-<viec>`, PR nhỏ, `main` chỉ merge qua PR; thông điệp commit mô tả đúng việc đã làm (ví dụ `them API dat don co kiem tra mon het hang`), tối thiểu 15 commit có ý nghĩa mỗi người, rải đều. Không ai sửa file của người khác; cần đổi hợp đồng API thì sửa `docs/api-contract.md` và báo cả nhóm.

## 11. Cách một việc được coi là xong (Definition of Done)
Code chạy được; có lệnh chạy thử và kết quả mong đợi; test liên quan đạt (`node --test`, `flutter analyze`, build Android Studio); không để `.env`/khoá trong git; hợp đồng API không bị đổi âm thầm; đã nêu commit message gợi ý; người làm đọc hiểu và giải thích được từng đoạn.
