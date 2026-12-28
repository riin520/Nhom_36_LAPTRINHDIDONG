# AGENTS.md – INT4211 · Nhóm 36 · Đề 1: Quản lý chuỗi quán cà phê – trà sữa

Tệp này là ngữ cảnh dùng chung cho mọi phiên làm việc với AI. Đặt ở thư mục gốc repo. Mọi prompt đều bắt đầu bằng "Đọc AGENTS.md".
Nếu công cụ không tự đọc, dán nguyên nội dung vào đầu phiên. Khi có `backend/db/schema.sql`, schema.sql là nguồn sự thật về bảng; tệp này chỉ tóm tắt.

## 0. Baseline hiện hành — 28/12/2026

Sản phẩm đã chốt tại 8d56305 sau PR21. Thứ tự ưu tiên: đề/giới hạn môn học, quyết định nghiệp vụ được duyệt sau checkpoint, source thật tại baseline, tài liệu hiện hành. [Tổng hợp W8–15](docs/week15/FINAL.md) · [API 64 route](api.md) · [CSDL 20 bảng/32 FK](docs/database.md) · [Use Case](docs/use-case.md) · [Deploy](docs/DEPLOY.md) · [QA](docs/week15/QA-RELEASE.md). Không tự mở rộng scope hoặc sửa source khi nhiệm vụ chỉ là tài liệu.

Mục lịch sử bên dưới bảo toàn quy trình CC–KT và checkpoint MASTER; giá trị, thống kê và trạng thái tại thời điểm ghi không phải kết quả nghiệm thu mới. Những điểm PR17/19 bổ sung: voucher nhiều CN, quyền GET voucher A, số phần topping 1–5, quote dự kiến chỉ để đối chiếu, tạo món kèm giá và giá hàng loạt C; đổi/reset mật khẩu, sửa CN, tổng quan. Không thêm vai trò mới. Demo credential chờ PM xác nhận; không công bố mật khẩu.

## 1. Thứ tự ưu tiên khi các tài liệu mâu thuẫn
Đề INT4211 là giới hạn phạm vi. Thiết kế tuần 9 là baseline phân tích; quyết định mới và source thật quyết định hợp đồng triển khai hiện hành. Dùng mục 0 để truy vết.
Các điểm đã chốt khi tài liệu lệch nhau:
- Kết nối Supabase: **Connection pooler, Session mode, cổng 5432** (đề B.3). Không dùng cổng 6543, không dùng Direct connection.
- CSDL: **20 bảng** sau migration 23/12 (19 bảng ở tuần 9–13). Chi tiết đơn lưu bằng bảng `chi_tiet_don_tuy_chon`, có `lich_su_diem`, `don_hang_log`.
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
| Deploy | Render Web Service gói Free, Root Directory `backend`, Build `npm ci`, Start `node src/index.js` |
Biến môi trường: `DATABASE_URL`, `JWT_SECRET` (≥32 ký tự), `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `PORT`. Có `backend/.env.example`; **`.env` nằm trong `.gitignore` từ commit đầu tiên**.
`pg.Pool`: `ssl: { rejectUnauthorized: false }`, `max: 5`.

## 3. Quy tắc bất biến (vi phạm là mất điểm)
1. Mọi quyết định nghiệp vụ nằm ở backend. App chỉ gửi **lựa chọn** (`mon_id`, `tuy_chon_id[]`, `topping_id[]`, `so_luong`, `ma_giam_gia`) và hiển thị kết quả. Server không tin field giá tự đặt của Client; `bao_gia_du_kien` là ngoại lệ có hợp đồng chỉ dùng đối chiếu, không làm giá thanh toán; sai khác trả 409.
2. Tiền là số nguyên đồng. Cột `BIGINT`. Không dùng số thực ở bất kỳ lớp nào. Thư viện `pg` trả `BIGINT` dạng chuỗi: bắt buộc `types.setTypeParser(20, Number)` hoặc ép `Number()`.
3. Mọi truy vấn dùng tham số `$1, $2`. Không nối chuỗi SQL.
4. Phân quyền kiểm ở middleware theo `vai_tro` và đối chiếu chi nhánh của tài nguyên với phạm vi quản lý. Theo C14, phạm vi `GET /api/mon` và PATCH hết hàng lấy từ bản ghi `req.nguoiDung` mà middleware đọc trong DB. QUAN_LY chi nhánh A truy cập dữ liệu thuộc B nhận `403`. CHU_CHUOI qua mọi chi nhánh. Ẩn nút trên app không thay cho kiểm ở server.
5. Mật khẩu băm `bcryptjs`; không bao giờ trả `mat_khau_hash`. Đăng nhập sai luôn trả 401 chung (không lộ "sai mật khẩu" hay "sai số điện thoại").
6. Thời gian lưu `TIMESTAMPTZ` (UTC); báo cáo theo ngày dùng `AT TIME ZONE 'Asia/Ho_Chi_Minh'`.
7. Express 4 không tự bắt lỗi async: mọi handler bọc `asyncHandler`; lỗi nghiệp vụ ném `AppError(status, code, message)`; có `errorHandler` cuối cùng; lỗi ngoài dự kiến trả 500 `INTERNAL` và không lộ stack.
8. `schema.sql` + `seed.sql` chạy lại được từ đầu trên CSDL trống.
9. Tên app, package và TAG log chứa mã nhóm 36 (`N36`).
10. Không thêm tính năng ngoài đề; không có web admin, không push notification, không cổng thanh toán (chuyển khoản chỉ **ghi nhận thủ công**).

## 4. Mô hình dữ liệu (tóm tắt lịch sử 19 bảng; xem bản 20 bảng hiện hành ở mục 0)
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
Inventory đầy đủ hiện hành ở [api.md](api.md); bảng rút gọn lịch sử dưới đây không liệt kê hết 64 route.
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
| `POST /api/don-hang/tam-tinh` | P | `{ban_id, mon[], ma_giam_gia?}`, nhận `items` thay `mon`. Trả bàn, các dòng và tiền server, không ghi DB |
| `POST /api/ma-giam-gia/kiem-tra` | P | `{ma, ban_id, mon[]}`, nhận `items` thay `mon`. Trả 200 với `hop_le`, `so_tien_giam`, `thanh_tien` và `loi` nếu mã không áp dụng |
| `POST /api/don-hang` | Guest hoặc K | JSON object có `ban_id`, đúng một alias `mon`/`items`, `ma_client`, `ma_giam_gia?`, `phuong_thuc_tt?`, `ghi_chu?`. 201 tạo mới, 200 replay cùng ý định và principal, 409 `MA_CLIENT_XUNG_DOT` khi UUID đã dùng nhưng không xác minh được replay |
| `GET /api/don-hang/ma-client/:maClient` | P | chỉ đọc đơn guest bằng UUID theo C19 |
| `POST /api/don-hang/ma-client/:maClient/huy` | P | `{ly_do_huy}` cho đơn guest `CHO_PHA`. Đơn thành viên dùng ID và JWT |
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
| `GET/POST/PUT /api/ma-giam-gia`, `PATCH /api/ma-giam-gia/:id/bat-tat` | GET A, ghi C | quản lý khuyến mãi, phạm vi nhiều CN theo §20 |
| `GET /api/nguoi-dung`, `POST /api/nguoi-dung`, `PATCH /api/nguoi-dung/:id/khoa`, `PATCH /api/nguoi-dung/:id` | C | nhân viên: thêm/khoá/phân quyền; danh sách có `so_ca_da_lam` |

**Lịch sử quyền thực đơn.** Thiết kế ban đầu cho A ghi danh mục và cấu hình giá tại chi nhánh của quản lý. PM duyệt C14 ngày 12/12/2026, chuyển quyền ghi dữ liệu dùng chung và thiết lập giá sang chủ chuỗi, giới hạn năm GET quản trị ở A và tách thao tác hết hàng. `GET /api/menu` tiếp tục công khai. [Contract C14](docs/api-contract.md#12-api-quản-trị-thực-đơn-theo-c14)

## 7. Nghiệp vụ

**Lịch sử checkpoint FINAL SPRINT.** Giai đoạn 0 đạt 8/8, giai đoạn 1 đạt 6/6, giai đoạn 2 đạt 8/8 sau khi nghiệm thu 02.08 tại `3cf56de5733441090fdb0b345e724b501b860555`. 03.01–03.05 DONE, D01–D13 đã duyệt. Checkpoint chính thức **31/71 (43,66%)**, giai đoạn 3 **5/7**, giai đoạn 4 **4/6**. 03.06 BLOCKED, dời Final Gate sang giai đoạn 7 theo QA-DEBT-03.06. Fixture H01 đã phục hồi, phương án C đã kích hoạt. Đã dùng 2/2 repair. 03.07 pending. 04.01 đã được PM nghiệm thu. 04.02 đã được PM nghiệm thu. 04.03 đã được PM nghiệm thu. 04.04 đã được PM nghiệm thu. Gate A 04.05 khảo sát chỉ đọc và kết luận **CONDITIONAL**. Sau khi PM duyệt phương án B, 04.05-A.1 đã xác minh readiness trên PostgreSQL 15.20 QA riêng ở `127.0.0.1:55432 / nhom36_qa`. Baseline 5432 giữ nguyên 19/19 bảng, 66 đơn, 3 voucher và sequence 381. QA mới có baseline riêng 19 bảng, 66 đơn, 3 voucher và `seq_ma_don=1, is_called=false`. Guard kiểm danh tính cluster và quyền tester/observer. HBA IPv4 loopback/SCRAM cùng ledger đã qua probe. PM duyệt Gate B trong Round 1. Round 1 đã hoàn thành QA PostgreSQL local 50/50 mục acceptance, regression 910 PASS / 0 FAIL / 181 SKIP và bàn giao Backend HTTP/contract 04.06. E2E Android/Flutter ở giai đoạn 8. Checkpoint chờ BA/PO review và PM nghiệm thu. QA-DEBT-03.06 ở giai đoạn 7. Cluster QA 55432 đã dừng sau cleanup. [Evidence Round 1](docs/week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-12-runtime-qa-và-backend-handover) [Bằng chứng 04.05-A.1](docs/week13/evidence/W13-FINAL-04-order-status.md#0405-a1--postgresql-qa-độc-lập-và-readiness) [Readiness 04.05-A](docs/week13/evidence/W13-FINAL-04-order-status.md#0405-a--postgresql-readiness-và-kế-hoạch-runtime-qa) [Contract tính tiền và tạo đơn](docs/api-contract.md#14-api-tính-tiền-và-tạo-đơn--giai-đoạn-3) · [Evidence 03.06](docs/week13/evidence/W13-FINAL-03-pricing-orders.md#u-w13-final-0306--postgresql-integration-và-concurrency-qa) · [Evidence 04.01](docs/week13/evidence/W13-FINAL-03-pricing-orders.md#w13-final-0401--pre-change-evidence) · [Contract đơn hàng §15](docs/api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25) · [Evidence 04.02](docs/week13/evidence/W13-FINAL-04-order-status.md)

**Tổ chức và checkpoint tích hợp.** Từ giai đoạn 4, PM áp dụng hai lượt. Round 1 triển khai và tự kiểm thử toàn bộ phạm vi đã duyệt. Round 2 sửa lỗi phát hiện và xác minh cuối. Main remote `58b425127334fdcc03cd06b546e846441fa4a172` đã merge PR #11 nhân viên, chưa chứa giao thức mở ca và các thay đổi local giai đoạn 1–4. Giữ branch local và chờ quyết định release riêng. [Bàn giao 04.06](docs/week13/HANDOVER-ORDER-STATUS.md) · [PR #11](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/11)

**Chính sách PM từ giai đoạn 4.** Từ giai đoạn 4, PM đặt mục tiêu hoàn thiện **80% phạm vi tổng thể** phục vụ phát hành và bảo vệ. Dung sai tối đa **8% trong phạm vi mục tiêu** chỉ áp dụng cho vấn đề không nghiêm trọng đã có hồ sơ quản lý. Dung sai là mức trần, không phải chỉ tiêu tạo lỗi. Các yêu cầu bắt buộc của giảng viên giữ hiệu lực đầy đủ. Lỗi bảo mật, phân quyền, sai tiền, mất dữ liệu hoặc transaction không nguyên tử vẫn chặn phát hành. Giữ đúng trạng thái PASS, FAIL, BLOCKED và NOT RUN. Ưu tiên luồng nghiệp vụ chính, tối đa hai Round mỗi giai đoạn và chuyển QA debt theo phạm vi đã duyệt. [Quản trị tiến độ](PLAN.md#13-quản-trị-final-sprint-từ-giai-đoạn-4)

**Lịch sử Final Verification giai đoạn 4.** 04.05 Final Verification **PASS**, 04.06 Backend HTTP/contract **PASS**. Đề xuất PM nghiệm thu 04.05 và 04.06, đưa giai đoạn 4 lên **6/6** và FINAL SPRINT lên **33/71 (46,48%)**. Checkpoint chính thức hiện vẫn **31/71 (43,66%)**, giai đoạn 4 **4/6**, giai đoạn 3 **5/7**, P4 **20/24 (83,33%)**. Round 2 đạt 50/50 acceptance trên QA local và regression 910 PASS, 181 SKIP, 0 FAIL. PR #13 tiếp tục tạm ngưng. QA-DEBT-03.06 giữ giai đoạn 7 và E2E Android/Flutter giữ giai đoạn 8. [Evidence Round 2](docs/week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-22-final-verification-và-đóng-giai-đoạn-4) · [Sổ QA debt](PLAN.md#sổ-qa-debt-tích-lũy)


**Quy trình CC–KT.** Hai bộ luật bắt buộc cho P1–P4 trên mọi phần của đồ án. [Quy trình §12](#12-quy-trình-cckt) · [Contract §16](docs/api-contract.md#16-quản-trị-thay-đổi-theo-cckt)

**Double Verification Gate.** Chạy hai vòng độc lập, từng file một tiến trình với cùng source, test và cấu hình. SQL opt-in bật từng suite sau guard local và so snapshot 19 bảng trước/sau. Đối chiếu manifest SHA-256, danh tính, trạng thái và lý do SKIP từng test. Sửa ứng viên làm mất hiệu lực cặp verification. Dừng các suite ghi khi snapshot lệch hoặc khi chưa xác minh cleanup.

### 7.1 Tính tiền (một hàm thuần dùng cho `tam-tinh`, `kiem-tra`, `don-hang`)
Với mỗi dòng, món phải `dang_ban`, có dòng `mon_chi_nhanh` của chi nhánh suy từ `ban_id` và không `het_hang`. `so_luong` là số JSON nguyên 1–99, các ID là số JSON nguyên dương an toàn. `mon` và `items` chỉ dùng một alias. Ghi chú thiếu/null/rỗng sau trim thành null, tối đa 255 ký tự sau trim và không có NUL.
Tuỳ chọn phải `dang_dung` và thuộc nhóm gán cho món. `bat_buoc=true` yêu cầu ít nhất một, `chon_nhieu=false` giới hạn tối đa một. Topping phải `dang_dung` và thuộc `mon_topping` của món. Hai loại lựa chọn không nhận ID trùng trong cùng mảng của một dòng.
`phu_thu = Σ phu_thu tuỳ chọn + Σ (gia topping × số phần)`; `thanh_tien_dong = (gia_co_ban + phu_thu) × so_luong`; `tong_tien_hang = Σ dòng`.
### 7.2 Giảm giá
Kiểm: mã tồn tại, `dang_bat`, trong hạn, đúng chi nhánh (hoặc mã toàn chuỗi), `da_dung < so_luot_toi_da`, `tong_tien_hang ≥ don_toi_thieu`.
`PHAN_TRAM`: `min(floor(tong × gia_tri / 100), giam_toi_da nếu có)`; `SO_TIEN`: `gia_tri`.
`tien_giam = min(tong_tien_hang, floor(giam_tho / 1000) × 1000)`; `thanh_tien = tong_tien_hang − tien_giam ≥ 0`.
Lỗi: `MA_KHONG_TON_TAI`, `MA_TAT`, `MA_HET_HAN`, `MA_HET_LUOT`, `CHUA_DU_DIEU_KIEN`, `MA_KHONG_AP_DUNG` (đều 400).
Route kiểm mã công khai chuyển sáu lỗi mã ở trên thành kết quả 200 `hop_le=false` theo §9.7. Quote và create giữ 400. Mã được trim và giữ nguyên hoa/thường.
### 7.3 Tạo đơn (một transaction)
1. Chỉ guest không gửi Authorization hoặc KHACH xác thực được. Kiểm auth, JSON và chuẩn hóa UUID/payload trước lookup. Replay đồng nhất về principal, bàn/chi nhánh và ý định trả 200, kể cả khi điều kiện phục vụ đã đổi. UUID trùng nhưng khác ngữ cảnh/ý định hoặc thiếu căn cứ nhận 409 `MA_CLIENT_XUNG_DOT`.
2. Trong `READ COMMITTED`, nếu là đơn mới, kiểm bàn/chi nhánh và khóa ca `DANG_MO` bằng `FOR UPDATE`. Không có ca trả 409 `CHUA_MO_CA`, chi nhánh tạm nghỉ trả 409 `CHI_NHANH_TAM_NGHI`, bàn thiếu/tắt trả 400 `BAN_KHONG_HOP_LE`. Kiểm lại UUID sau bước khóa hoặc lỗi vận hành. Catch đúng unique UUID sau rollback cũng dùng cùng comparator.
3. Đọc giá thật từ DB và tính tiền cùng client. Món, giá, lựa chọn, phụ thu và tiền được tính bằng số nguyên chính xác. Tiền mặt mặc định khi request không gửi phương thức.
4. INSERT `don_hang` gắn ca, `chi_tiet_don`, `chi_tiet_don_tuy_chon` lưu snapshot và `don_hang_log`. Chỉ trả 201 sau COMMIT.
5. Giữ UPDATE có điều kiện theo ID voucher, đang bật, `now() BETWEEN tu_luc AND den_luc` và còn lượt. Create cũng dùng `now()` của PostgreSQL để kiểm hạn lúc đọc mã. Giá trị/trần/ngưỡng/phạm vi dùng cấu hình đã đọc nếu guard cuối đạt. UPDATE 0 dòng rollback với 400 `MA_HET_LUOT`.
### 7.4 Trạng thái đơn
`CHO_PHA → DANG_PHA → HOAN_TAT`; `CHO_PHA|DANG_PHA → HUY` (bắt buộc `ly_do_huy`). Bước khác → 400 `TRANSITION_KHONG_HOP_LE`; đơn đã `HOAN_TAT`/`HUY` → 409 `DON_DA_KET_THUC`.
Quyền: QUAN_LY/CHU_CHUOI đổi mọi bước hợp lệ (QUAN_LY chỉ đơn của chi nhánh mình, sai → 403). KHACH và khách vãng lai chỉ huỷ được đơn **của mình** khi còn `CHO_PHA`.
Mỗi lần đổi: `SELECT … FOR UPDATE` đơn, `UPDATE … WHERE trang_thai = <trạng thái cũ>`, ghi `don_hang_log`. `HOAN_TAT`: ghi `hoan_tat_luc`; nếu có `khach_id`: `diem = floor(thanh_tien/10000)`, cộng `diem_tich_luy`, ghi `lich_su_diem` (cùng transaction).
### 7.5 Ca làm
C15–C18 đã triển khai và giai đoạn 2 đã nghiệm thu đủ 8/8, gồm bốn endpoint, tranh chấp với quản trị nhân viên trên PostgreSQL local và commit 02.08. QA HTTP tranh chấp đơn hàng và chốt ca thuộc giai đoạn 3–4. [Contract ca làm](docs/api-contract.md#13-api-ca-làm-theo-c15c18) · [Evidence giai đoạn 2](docs/week13/evidence/W13-FINAL-02-shifts-employees.md#p-w13-final-0208--nghiệm-thu-và-đóng-gói-giai-đoạn-2)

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
Tài khoản demo do seed cung cấp. Mật khẩu theo dữ liệu seed của môi trường kiểm thử. Danh sách đăng nhập demo thực tế chờ PM xác nhận, không công khai mật khẩu.

## 10. Cấu trúc và quy ước
```
backend/  src/{index.js, app.js, db.js, middleware/{auth.js,errorHandler.js}, routes/, services/, utils/}  db/{schema.sql, seed.sql}  test/  .env.example
admin-android/  (package com.nhom36.cafeadmin)      client-flutter/  (package com.nhom36.cafeclient)
docs/{api-contract.md, api.md, DEPLOY.md, TEST-CASES.md, week9/}   postman/
```
Git: tài khoản GitHub riêng mỗi người, nhánh `feat/<ten>-<viec>`, PR nhỏ, `main` chỉ merge qua PR; thông điệp commit mô tả đúng việc đã làm (ví dụ `them API dat don co kiem tra mon het hang`), tối thiểu 15 commit có ý nghĩa mỗi người, rải đều. Không ai sửa file của người khác; cần đổi hợp đồng API thì sửa `docs/api-contract.md` và báo cả nhóm.

## 11. Cách một việc được coi là xong (Definition of Done)
Code chạy được; có lệnh chạy thử và kết quả mong đợi; test liên quan đạt (`node --test`, `flutter analyze`, build Android Studio); không để `.env`/khoá trong git; hợp đồng API không bị đổi âm thầm; đã nêu commit message gợi ý; người làm đọc hiểu và giải thích được từng đoạn.

## 12. Quy trình CC–KT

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

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 04.04 | Áp dụng 04.05-A | Áp dụng 04.05-A.1 | Áp dụng Round 1 | Áp dụng Round 2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. State machine P1 và oracle ID, tiền, điểm ở PATCH-A/N/D. | Áp dụng. GA-01/02 đối chiếu đúng đích và snapshot. PG19–PGF là acceptance dự kiến. | Áp dụng. Đối chiếu system identifier qua control file và SQL, kiểm baseline độc lập trên QA. | Áp dụng. Oracle SQL riêng kiểm DTO, log, điểm, chốt ca và 50 mục acceptance. | Áp dụng. Đối chiếu lại 50 mục acceptance, oracle độc lập và số liệu liên module. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Guard số, điểm nguyên tử, log và rollback ở PATCH-N/D/T. | Áp dụng. GA-02, GA-05/06 kiểm snapshot, exit guard, đóng phiên và không ghi. | Áp dụng. So snapshot 19/19 hai đầu trên cả hai cluster, xác minh các phiên trước khi dừng. | Áp dụng. Khóa worker, kiểm FK, rollback và so đủ 19 bảng trước và sau COMMIT cleanup. | Áp dụng. Kiểm 19 bảng, 48 cohort cleanup, sequence độc lập và rollback trên PostgreSQL. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Chặn so quyền bằng số bị làm tròn và che dữ liệu ngoài phạm vi ở PATCH-A03/A07/N06. | Áp dụng. Kết nối đúng loopback qua guard, không xuất credential, không dùng quyền ngoài cấp. | Áp dụng. ACL NTFS, IPv4 loopback, SCRAM, từ chối sai đích và lọc artifact. | Áp dụng. C19 kiểm 404 chung, guard ghim danh tính cluster và artifact loại credential/capability. | Áp dụng. Kiểm đúng đích, fail closed, quyền truy cập và giới hạn đưa capability vào artifact. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Quyền theo vai trò, chi nhánh hiện tại và chủ đơn ở PATCH-A. | Áp dụng. GA-03/05 đối chiếu ACL với quan hệ ledger. Chặn phiên ngoài phạm vi. | Áp dụng. Kiểm HBA thật, quyền hiệu lực từng bảng/sequence và ownership ledger hai role. | Áp dụng. Kiểm vai trò, chi nhánh hiện hành, hai role QA và quyền SELECT danh_gia duy nhất. | Áp dụng. Kiểm guest/member, quản lý theo chi nhánh, quyền QA và backlog đổi quyền trong request. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng đánh giá bảo toàn. DTO mutation giữ đúng sáu trường và không mở ra capability ở PATCH-N/D. | Áp dụng. Artifact chỉ chứa metadata cần thiết, count/hash và kế hoạch oracle DTO. | Áp dụng. Guard tách khỏi cấu hình app. Bằng chứng chỉ có metadata, count, hash và định nghĩa constraint. | Áp dụng. Đối chiếu DTO xác thực không có UUID, và phạm vi snapshot theo hợp đồng. | Áp dụng. Giữ DTO, snapshot và điều kiện dữ liệu có thể được công khai. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Giữ chuyển trạng thái, công thức điểm và lượt voucher ở PATCH-A/D/T08. | Áp dụng. PG19–PG25 và PG18X bám C18–C25, giữ quy tắc đã nghiệm thu. | Áp dụng ở mức đối chiếu phạm vi. Giữ C18–C25 và ma trận 50 mục. Readiness chứng minh điều kiện QA. | Áp dụng. PostgreSQL thật kiểm state machine, tiền sau giảm, điểm và giao thoa C18. | Áp dụng. Xác minh state machine, giá server, lượt voucher, điểm và giao thoa chốt ca. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Parser và Unicode/NUL dùng cùng quy ước public ở PATCH-P/V. | Áp dụng. Giữ format snapshot/manifest, guard và cách nhận diện phiên lịch sử. | Áp dụng. Giữ thuật toán snapshot lịch sử, baseline tách riêng và định danh PID cùng backend_start. | Áp dụng. Giữ manifest lịch sử, ma trận 50 mục và đối chiếu 1.040 định danh test cũ. | Áp dụng. Giữ 87 file bảo vệ, ma trận và định danh toàn bộ test qua hai Round. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Bảo toàn GET, C19 và các suite cũ qua Double Verification. | Áp dụng. Giữ source/adapter và tham chiếu acceptance liên module cùng ứng viên. | Áp dụng. Giữ nguyên adapter và test lịch sử. Adapter Gate B được đề xuất riêng sau phê duyệt. | Áp dụng. Bàn giao HTTP/contract P2/P3, giữ consumer và phân công hiện tại. | Áp dụng. Xác nhận HTTP/contract P2/P3 và giữ phạm vi E2E ở giai đoạn 8. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. INT4211 C.3 và UC-03/04 đối chiếu lỗi, quyền, transaction và điểm. | Áp dụng. Ma trận bám §13–16, UC-01/03/04 và evidence INT4211 đã đối chiếu. | Áp dụng. Giữ căn cứ INT4211 C.3, §13–16 và UC-01/03/04 cho acceptance nghiệp vụ. | Áp dụng. Đối chiếu C18–C25, INT4211 C.3, UC-01/03/04 và evidence QA. | Áp dụng. Duy trì yêu cầu bắt buộc của đề và đối chiếu C18–C25. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng đánh giá phạm vi cho từng hạng mục. Chỉ thay PATCH và adapter trực tiếp, giữ khóa hiện hành. | Áp dụng. Chỉ khảo sát đọc, chọn prerequisite nhỏ nhất và đưa lựa chọn môi trường cho PM. | Áp dụng. Chỉ cấp quyền thử nghiệm cần thiết trên cluster mới và dùng advisory lock có timeout. | Áp dụng. Chỉ thay adapter/test, quyền đọc QA, Postman và tài liệu theo phạm vi PM. | Áp dụng. Giới hạn sửa harness vào mốc sequence, giữ nguyên tải kiểm và quyền SQL. |

| Mã | Định nghĩa lịch sử | Áp dụng 04.04 | Áp dụng 04.05-A | Áp dụng 04.05-A.1 | Áp dụng Round 1 | Áp dụng Round 2 |
| --- | --- | --- | --- | --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Giữ state machine, giao thức transaction và quy tắc điểm, log, voucher của P1. | Áp dụng. Giữ nguyên phần P1, guard, test/support đã nghiệm thu và manifest 87. | Áp dụng. Giữ nguyên source P1, schema/seed, guard và harness lịch sử theo manifest 87 file. | Áp dụng. Kế thừa nguyên trạng production source, schema/seed và guard lịch sử 04.04. | Áp dụng. Kế thừa nguyên trạng source P1 và production candidate của Round 1. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Bổ sung HTTP mock, oracle, lỗi từng bước ghi và hồi quy cho phần kế thừa. | Áp dụng. Bổ sung khảo sát đọc, negative control và kế hoạch kiểm chứng trước runtime. | Áp dụng. Bổ sung guard, probe và minh chứng môi trường QA độc lập ngoài repo. | Áp dụng. Thêm Runtime QA, oracle, hồi quy và bằng chứng tương thích Backend. | Áp dụng. Cập nhật mốc preflight của harness và bổ sung bằng chứng xác nhận cuối. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Áp dụng. Sửa parser, chặn NUL, bảo vệ ID/tiền/biên INTEGER và kiểm kết quả UPDATE điểm. | Không phát sinh. | Không áp dụng. Phạm vi là điều kiện môi trường QA. | Không áp dụng. Lượt chạy không ghi nhận lỗi source sản phẩm cần sửa. | Không áp dụng. Thay mốc sequence thuộc harness QA. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh. | Không phát sinh. | Không áp dụng. Các chức năng đã đặc tả giữ nguyên phạm vi nghiệm thu trước đó. | Không áp dụng. Hành vi C18–C25 hiện hành đã được kiểm. | Không áp dụng. Hợp đồng nghiệp vụ giữ phạm vi đã duyệt. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Áp dụng. Đồng bộ giới hạn 255 Unicode code point theo quyết định C22. | Không phát sinh. | Không áp dụng. Kế hoạch acceptance nghiệp vụ giữ nguyên. | Không áp dụng. Phạm vi Round 1 tập trung kiểm thử và bàn giao. | Không áp dụng. Round 2 xác minh các hành vi hiện có. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh. | Không phát sinh. | Không áp dụng. Cluster, guard và probe là hạ tầng chuẩn bị QA. | Không áp dụng. Không có chức năng nghiệp vụ mới. | Không áp dụng. Round 2 không phát sinh chức năng nghiệp vụ mới. |

[Định nghĩa chính thức trong contract §16](docs/api-contract.md#16-quản-trị-thay-đổi-theo-cckt) · [Evidence 04.04](docs/week13/evidence/W13-FINAL-04-order-status.md#0404--patch-trạng-thái-log-điểm-và-chính-thức-hóa-cckt)

## 13. MASTER và checkpoint giai đoạn 5

**Lịch sử:** các mục 13 trở đi ghi theo từng mốc W13, không diễn giải thành trạng thái cuối ngày 28/12.

**Checkpoint chính thức 33/71 (46,48%)**. PM đã nghiệm thu 04.05 và 04.06, đóng giai đoạn 4 **6/6** và mở giai đoạn 5 Round 1/2. Giai đoạn 5 vẫn **0/8 chính thức**, giai đoạn 3 **5/7**, P4 theo phân công gốc **20/24 (83,33%)**. MASTER Rev2 đã được PM duyệt, hash `9d45c12af11392ab72e118a32502a9f1a8ff696333c7316c8204b8623aea48c1`. Rev3 lưu quyết định PM và trạng thái Round 1. Giữ nguyên 71 ID và 24 việc P4 gốc. AGENTS giữ quy tắc, contract giữ nghiệp vụ chi tiết, PLAN giữ lịch sử và checkpoint. Hai Round, mục tiêu 80% và dung sai tối đa 8% vẫn áp dụng theo chính sách PM.

Round 1 **PARTIAL — READY FOR ROUND 2**. Catalog và bàn/QR đạt kiểm thử Backend. R1-QA-03 phần actor đã xác minh, count/page vẫn OPEN/PARTIAL. Đọc lại quyền actor trong transaction ở các write thuộc đợt này. [MASTER Rev3](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV3.md) · [Tiến độ và backlog](PLAN.md#14-checkpoint-master-và-giai-đoạn-5) · [Evidence 05](docs/week13/evidence/W13-FINAL-05-menu-boards-qr.md)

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

## 14. Final Verification giai đoạn 5

**Final Verification · PARTIAL — chờ PM và BA/PO review.** Checkpoint chính thức **33/71 (46,48%)**, giai đoạn 05 **0/8 nghiệm thu**, giai đoạn 04 **6/6 CLOSED**, giai đoạn 03 **5/7**, P4 gốc **20/24 (83,33%)**.

PM mở Round 2 trên HEAD `2139195d94b5e717a9cc55c1bf10f81d29ed3ae3`. Count, page và chi tiết trang GET đơn dùng cùng snapshot trong transaction chỉ đọc riêng cho request. Giao thức khóa actor đã kiểm qua API khóa nhân viên thật. Ca điều chuyển qua hai endpoint còn BLOCKED vì thiếu quyền UPDATE cấp cột của tester QA trên chi_nhanh. Đích xử lý chờ PM quyết định. Quy tắc CC–KT và tiến độ chi tiết có trong evidence Round 2. [MASTER Rev4](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV4.md) · [Evidence Final Verification](docs/week13/evidence/W13-FINAL-05-final-verification.md) · [PLAN](PLAN.md#15-final-verification-giai-đoạn-5)

## 15. Giai đoạn 6 · Round 1/2

**Round 1 PARTIAL · chờ BA/PO review.** MASTER chính thức **40/71 (56,34%)**, giai đoạn 05 **7/8 đã kết thúc theo PM**, 05.08 giữ PARTIAL. Giai đoạn 06 **0/6 đã nghiệm thu**. P4 gốc **20/24 (83,33%)**.

PM nghiệm thu 05.01–05.07. 05.08 giữ PARTIAL, phần điều chuyển qua hai endpoint thật chuyển sang 07.02. Round 1 giai đoạn 06 kiểm đăng ký, lịch sử, điểm, đánh giá và guest legacy. PostgreSQL ghi đánh giá cần PM quyết định môi trường/quyền. PM yêu cầu một đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend sau khi hoàn thiện Backend và trước tích hợp main. Ghi trong kế hoạch hiện hành, giữ nguyên 71 ID. [MASTER Rev5](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV5.md) · [Evidence](docs/week13/evidence/W13-FINAL-06-customer-points-reviews.md) · [PLAN](PLAN.md#16-giai-đoạn-6--round-12)

## 16. Giai đoạn 6 · Final Verification

**Final Verification PARTIAL · chờ PM và BA/PO nghiệm thu.** Chính thức **40/71 (56,34%)**. Giai đoạn 05 **7/8**, 05.08 PARTIAL. Giai đoạn 06 **0/6 nghiệm thu**. P4 gốc **20/24 (83,33%)**.

Count và lịch sử điểm dùng cùng snapshot trong transaction chỉ đọc của request. QA ghi đánh giá còn BLOCKED ở ACL và duyệt guard riêng. R1-QA-04 OPEN, chuyển đợt tổng QA Backend. Giữ yêu cầu PM về đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend trước khi tích hợp main, giữ nguyên 71 ID. Round 2 là vòng cuối. Quyền và phạm vi QA còn lại chờ PM quyết định. [MASTER Rev6](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV6.md) · [Evidence](docs/week13/evidence/W13-FINAL-06-final-verification.md) · [PLAN](PLAN.md#17-giai-đoạn-6--final-verification)

## 17. Giai đoạn 7 · Tổng nghiệm thu Backend Round 1

**Round 1 PARTIAL · chờ BA/PO review.** MASTER chính thức **43/71 (60,56%)**, P4 gốc **20/24 (83,33%)**. PM nghiệm thu 06.01–06.03. Giai đoạn 06 kết thúc **3/6**, các debt 06.04–06.06 vẫn trước merge main. Giai đoạn 07 **0/8 chính thức**.

Chốt inventory 59 API. QA local trên 55432 lưu bằng chứng report, Newman và 4 ca chọn lọc. Khép 50 acceptance tạo đơn, tái chạy SQL lịch sử, điều chuyển, review và audit legacy trước cửa sổ release theo scope PM. Cổng tổng kiểm thử và nghiệm thu độc lập Backend nằm ngoài 71 ID và phải đạt trước 07.06. [MASTER Rev7](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV7.md) · [Evidence](docs/week13/evidence/W13-FINAL-07-backend-qa.md)

## 18. Giai đoạn 7 · Final Verification

PM đã cho phép thực hiện Round 2. Checkpoint chính thức **43/71 (60,56%)**, P4 gốc **20/24**, 07 **0/8**. 07.04 giữ PARTIAL/BLOCKED. Cổng tổng QA độc lập bắt buộc trước 07.06. Dùng đúng profile QA 55432, observer cho sequence và metadata, tester có ledger và cleanup 19 bảng. Các ACL bổ sung và môi trường DB trống cần quyết định PM riêng. [MASTER Rev8](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV8.md) · [Final Verification](docs/week13/evidence/W13-FINAL-07-final-verification.md) · [Cổng tổng QA](docs/week13/QA-BACKEND-RELEASE-GATE.md)


## Nghiệm thu từng phần · MASTER Rev9 (14/12/2026)

**49/71 (69,01%)**, P4 gốc **20/24 (83,33%)**, Release Gate **8/9**, B09.8 OPEN. PM yêu cầu nghiệm thu phần đủ điều kiện và commit local. DONE mới: 03.06, 05.08, 06.04–06.06, 07.01. 05/06 CLOSED, 03 còn 03.07. 07.02–05 chưa DONE; LPAD I01 là release blocker, còn metadata constraint/FK B08, quyết định admission/Newman write và hồ sơ QA. Không mở Round 3. 07.06–08 chưa được phép; không push/merge/deploy. [MASTER Rev9](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV9.md) · [Biên bản](docs/week13/evidence/W13-FINAL-07-partial-acceptance.md).


## Checkpoint Rev10 (14/12/2026) — local Backend QA

MASTER 54/71 (76,06%); P4 gốc 20/24; Release Gate 9/9 trong phạm vi local có bảo lưu. DONE thêm 03.07, 07.02–07.05. T01–T07 đã xử lý; xem [MASTER Rev10](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV10.md) và [biên bản](docs/week13/evidence/W13-FINAL-07-release-acceptance.md). Các mốc trước là lịch sử. 07.06–08 chưa được PM cấp phép; không push/merge/deploy, không mở Round 3. SQL/Node24 trước T01 là evidence lịch sử. Migration production và E2E chưa chạy.
