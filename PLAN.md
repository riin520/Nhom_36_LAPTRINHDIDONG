# Kế hoạch đồ án INT4211 — Quản lý chuỗi cà phê / trà sữa

Nhóm 4 người · mã nhóm: `<MA_NHOM>` · TP.HCM, 3–10 chi nhánh

---

## 0. Nguyên tắc chốt trước khi viết dòng code nào

1. **Hợp đồng trước, code sau.** Tuần 1 chỉ làm 3 file: `db/schema.sql`, `db/seed.sql`, `docs/api-contract.md`. Cả 4 người đọc chung 3 file này. Android và Flutter code song song được ngay khi có contract, không cần chờ backend xong.
2. **Tiền là số nguyên đồng (`BIGINT`).** Không dùng `float`/`double`/`numeric` có phần lẻ ở bất kỳ đâu — Java, Dart, JS, Postgres. Sai một chỗ là lệch 1đ khi chốt ca.
3. **Server là nguồn sự thật duy nhất về giá.** Client gửi *lựa chọn* (`mon_id`, `tuy_chon_id[]`, `topping_id[]`, `so_luong`, `ma_giam_gia`), **không bao giờ gửi giá**. Response trả về giá đã tính. Bất kỳ field giá nào client gửi lên đều bị bỏ qua (không phải validate rồi báo lỗi — bỏ qua, để request sửa giá vẫn tạo được đơn đúng giá).
4. **Không có tính năng nào ngoài đề.** Đề không yêu cầu web admin, không yêu cầu push notification, không yêu cầu upload ảnh từ app → dùng URL ảnh trong seed.

---

## 1. CSDL: 15 bảng (đề gợi ý 12, thêm 3 bảng bắt buộc phải có)

| # | Bảng | Ghi chú thiết kế |
|---|------|------------------|
| 1 | `chi_nhanh` | id, ten, dia_chi, quan, sdt, gio_mo, gio_dong, dang_hoat_dong |
| 2 | `nguoi_dung` | vai_tro `CHU_CHUOI/QUAN_LY/KHACH`, `chi_nhanh_id` NOT NULL khi QUAN_LY, mat_khau_hash (bcrypt), diem_tich_luy, bi_khoa |
| 3 | `nhom_mon` | ten, thu_tu, dang_hien |
| 4 | `mon` | nhom_mon_id FK, ten, mo_ta, anh_url, dang_ban |
| 5 | `mon_chi_nhanh` | PK(mon_id, chi_nhanh_id), `gia_co_ban`, `het_hang` — **giá theo chi nhánh nằm ở đây** |
| 6 | `nhom_tuy_chon` | Size / Mức đường / Mức đá. bat_buoc, chon_nhieu |
| 7 | `tuy_chon` | nhom_tuy_chon_id FK, ten, phu_thu, mac_dinh |
| 8 | `mon_tuy_chon` | (mon_id, nhom_tuy_chon_id) — món nào được chọn nhóm nào |
| 9 | `topping` | ten, gia |
| 10 | `mon_topping` | (mon_id, topping_id) — topping nào áp cho món nào |
| 11 | `ban` | chi_nhanh_id FK, ten_ban, `ma_qr` UNIQUE, dang_dung |
| 12 | `ca_lam` | chi_nhanh_id, nguoi_dung_id, mo_luc, dong_luc, tien_dau_ca, tien_mat_thuc_te, tien_ck_thuc_te, trang_thai |
| 13 | `don_hang` | chi_nhanh_id, ban_id, khach_id (nullable), **ca_lam_id** (nullable), trang_thai, tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, ma_giam_gia_id, tao_luc, hoan_tat_luc |
| 14 | `chi_tiet_don` | don_hang_id, mon_id FK, `ten_mon` + `don_gia` **snapshot**, so_luong, thanh_tien, `tuy_chon_snapshot JSONB` |
| 15 | `danh_gia` | don_hang_id, khach_id, mon_id, so_sao 1–5 (CHECK), nhan_xet |

Thêm 3 bảng so với đề: `mon_tuy_chon`, `mon_topping`, `danh_gia`.

**Vì sao `chi_tiet_don` dùng JSONB thay vì bảng nối:** đơn hàng là chứng từ bất biến — phải giữ đúng giá và topping tại thời điểm mua, kể cả sau này đổi giá menu. Snapshot JSON đúng về kế toán và bớt 2 bảng. Vẫn giữ `mon_id` FK để query top 10 món bán chạy.

**Vì sao `don_hang` có `ca_lam_id`:** không có nó thì không chốt ca được. Đây là chỗ 90% nhóm khác làm sai.

**Điểm tích luỹ:** tính trực tiếp trong `nguoi_dung.diem_tich_luy` (1 điểm / 10.000đ), không cần bảng lịch sử điểm. Đủ để demo.

---

## 2. Hợp đồng API (chốt ở tuần 1, ~32 endpoint)

```
POST   /api/auth/login                 {sdt, mat_khau} -> {token, vai_tro, chi_nhanh_id}
POST   /api/auth/register              (KHACH)

GET    /api/chi-nhanh                  (CHU_CHUOI)
GET    /api/chi-nhanh/:id/ban          (admin) | QR payload = {ban_id}  ← chỉ cần UUID, server tự suy chi nhánh

GET    /api/menu?chi_nhanh_id=         (public, không cần token)
GET    /api/nhom-mon                   | POST/PUT/DELETE (admin)
GET    /api/mon?chi_nhanh_id=          | POST/PUT/DELETE (admin)
PUT    /api/mon/:id/chi-nhanh/:cnid    {gia_co_ban, het_hang}

POST   /api/don-hang                   ← ĐIỂM NHẤN: server tự tính tiền
       {ban_id, mon:[{mon_id, tuy_chon_id:[], topping_id:[], so_luong}], ma_giam_gia?, phuong_thuc_tt}
GET    /api/don-hang/:id
GET    /api/don-hang?chi_nhanh_id=&trang_thai=     (admin)
PATCH  /api/don-hang/:id/trang-thai     {trang_thai} — server kiểm tra transition hợp lệ

GET    /api/ca-lam/hien-tai?chi_nhanh_id=  | POST /api/ca-lam/mo | POST /api/ca-lam/:id/chot
POST   /api/ma-giam-gia/kiem-tra        {ma, tam_tinh} -> {hop_le, so_tien_giam}

GET    /api/bao-cao/doanh-thu?tu=&den=&chi_nhanh_id=&theo=ngay|tuan
GET    /api/bao-cao/top-mon?tu=&den=&chi_nhanh_id=
GET    /api/bao-cao/gio-cao-diem?tu=&den=&chi_nhanh_id=

GET    /api/nguoi-dung                | POST /api/nguoi-dung | PATCH /api/nguoi-dung/:id/khoa
GET    /api/khach/toi/lich-su-don | GET /api/khach/toi/diem
POST   /api/danh-gia                   {don_hang_id, mon_id, so_sao, nhan_xet}
```

**Quy ước chung:** `Authorization: Bearer <jwt>`; lỗi luôn `{error: {code, message}}`; mọi mốc thời gian ISO-8601 UTC.

### 2.1. Engine tính tiền (viết 1 lần, dùng cho mọi endpoint)

```
for mỗi dòng món:
    giá_gốc  = mon_chi_nhanh.gia_co_ban            (thiếu dòng -> 400 MON_KHONG_BAN_TAI_CHI_NHANH)
    nếu het_hang -> 400 MON_HET_HANG
    phụ_thu  = SUM(tuy_chon.phu_thu where id in tuy_chon_id AND thuộc mon_tuy_chon của món)
    phụ_thu += SUM(topping.gia where id in topping_id AND thuộc mon_topping của món)
    dòng     = (giá_gốc + phụ_thu) * so_luong
tong_tien_hang = SUM(dòng)
tien_giam      = tính từ ma_giam_gia (kiểm tra hạn, lượt, đơn tối thiểu)  -> kẹp <= tong_tien_hang
thanh_tien     = tong_tien_hang - tien_giam
```

Kiểm tra bắt buộc: số lượng 1–99; không cho chọn 2 size cùng lúc; mọi id gửi lên phải thuộc đúng chi nhánh / đúng món.

### 2.2. State machine đơn hàng

```
CHO_PHA ──> DANG_PHA ──> HOAN_TAT
   │            │
   └────────────┴──────> HUY   (chỉ QUAN_LY/CHU_CHUOI; KHACH chỉ huỷ được khi còn CHO_PHA)
```
Server từ chối transition khác. `PATCH /trang-thai` là endpoint duy nhất đổi trạng thái.

### 2.3. Chốt ca

```
tiền mặt kỳ vọng = tien_dau_ca + SUM(thanh_tien của đơn TIEN_MAT, HOAN_TAT, ca_lam_id = ca này)
chênh lệch       = tien_mat_thuc_te - tiền mặt kỳ vọng
chuyển khoản     = SUM(thanh_tien của đơn CHUYEN_KHOAN, HOAN_TAT, ca này)   (đối chiếu riêng)
```

---

## 3. Chia việc 4 người

| Người | Vai trò | File/ thư mục sở hữu | Deliverable chính |
|-------|---------|----------------------|-------------------|
| **P1** | Backend core + DB | `be/src/db`, `be/src/routes/auth|menu|don-hang`, `db/schema.sql` | Schema, seed, JWT+bcrypt, engine tính tiền, state machine, bàn/QR |
| **P2** | Admin Android | `admin-android/` | Login theo vai trò, quản lý thực đơn + bật/tắt hết hàng, nhận đơn + âm báo, bàn/QR, mở–chốt ca |
| **P3** | Client Flutter | `client-flutter/` | Quét QR, menu, tuỳ chọn món, giỏ hàng, đặt đơn, theo dõi trạng thái, đăng ký/đăng nhập, điểm, đánh giá |
| **P4** | Backend nghiệp vụ + QA/Deploy | `be/src/routes/bao-cao|khuyen-mai|nhan-vien`, `docs/`, `postman/` | Báo cáo 3 loại, khuyến mãi, nhân viên, Postman collection, seed demo, deploy Render, viết báo cáo |

Luật chung: **không ai sửa file người khác.** Cần đổi contract → sửa `docs/api-contract.md` + báo cả nhóm trong 1 tin nhắn. Nhánh git `feat/<ten>-<viec>`, PR nhỏ, P4 review.

P1 và P4 cùng ở backend nhưng tách route theo file nên không conflict.

---

## 4. Tiến độ (giả định 8 tuần — co giãn theo lịch thật)

| Tuần | P1 | P2 | P3 | P4 | Mốc kiểm tra |
|------|----|----|----|----|--------------|
| 1 | schema + seed + `/health` chạy trên Supabase | dựng project Android, Retrofit skeleton, màn login | dựng project Flutter, gọi `/api/menu` bằng mock | `api-contract.md`, Postman skeleton, xin quyền Render | **Contract lock** |
| 2–3 | auth, menu CRUD, **engine tính tiền**, tạo đơn, state machine | login thật, quản lý thực đơn, danh sách đơn (polling) | QR → menu → tuỳ chọn → giỏ → đặt đơn | báo cáo doanh thu + top món | **Đơn end-to-end tính đúng tiền** (test sửa giá client) |
| 4–5 | bàn/QR, ca làm, chốt ca | bàn/QR, mở–chốt ca | theo dõi trạng thái đơn, đăng ký/đăng nhập, lịch sử đơn | khuyến mãi, nhân viên, báo cáo giờ cao điểm | **Demo luồng admin + khách** |
| 6 | API đánh giá, điểm tích luỹ, fix bug | âm báo đơn mới, phân quyền UI | đánh giá sau HOAN_TAT, xem điểm | seed demo 10 chi nhánh, deploy, Postman đầy đủ | **Feature freeze** |
| 7 | fix bug, index, kiểm tra SQL injection | fix bug, test trên máy thật | fix bug, test trên máy thật | E2E test, slide, báo cáo | **Release candidate** |
| 8 | dự phòng | dự phòng | dự phòng | nộp | Nộp |

Thứ tự bắt buộc: **engine tính tiền xong trước khi P2/P3 làm giỏ hàng**, vì cả hai app chỉ hiển thị số server trả về.

---

## 5. Quyết định "lười" có chủ ý (ghi vào báo cáo để ăn điểm thiết kế)

| Vấn đề | Cách làm | Khi nào cần nâng cấp |
|--------|----------|----------------------|
| Real-time | **Polling `GET /api/don-hang?chi_nhanh_id=&trang_thai=CHO_PHA` mỗi 3s** ở app admin; phát hiện đơn mới = so sánh mảng id với lần trước → báo âm thanh. Flutter cũng polling 5s cho màn theo dõi. | Nếu thầy yêu cầu WebSocket: thêm Socket.IO room `branch:<id>`, emit trong `PATCH /trang-thai`. Không đổi schema. |
| QR | Payload chỉ là UUID của `ban` (`{"b": "uuid"}`) hoặc plain text UUID. Server tra bàn → suy ra chi nhánh. Không ký, không mã hoá. | Nếu cần chống in QR giả: JWT ngắn hạn ký bằng secret server. |
| Giá topping / phụ thu size | Dùng chung toàn chuỗi (không có `topping_chi_nhanh`) | Khi có chi nhánh muốn giá khác → thêm bảng copy pattern `mon_chi_nhanh` |
| Ảnh món | URL trong seed, không upload | Khi cần upload → Supabase Storage |
| Điểm tích luỹ | Cột `diem_tich_luy`, cộng khi đơn HOAN_TAT | Khi cần lịch sử/hoàn điểm → bảng `lich_su_diem` |
| Thông báo | Âm thanh + badge trong app, không push notification | Đề không yêu cầu |
| Báo cáo | Query SQL trực tiếp, không cache, không bảng tổng hợp | Dữ liệu demo vài nghìn đơn nên không cần |

---

## 6. Bẫy kỹ thuật sẽ gặp (xử lý trước, đừng đợi đến tuần 7)

1. **Supabase + Render:** dùng **connection pooler** (cổng `6543`, chế độ transaction) cho `pg.Pool`, `ssl: {rejectUnauthorized: false}`. Cổng `5432` sẽ hết connection khi Render restart nhiều lần. Đặt `max: 5` trong Pool (Render free giới hạn).
2. **Render free ngủ sau 15 phút** → request đầu tiên chậm 30–50s. Trước buổi demo bật sẵn app 1 phút, hoặc cron ping `/health` mỗi 10 phút.
3. **Android emulator** gọi `http://10.0.2.2:3000`, máy thật gọi `http://<IP-LAN>:3000`. Đặt `BASE_URL` trong `build.gradle` (`buildConfigField`) — đừng hard-code trong code Java.
4. **Android cleartext HTTP** bị chặn từ API 28 → cần `usesCleartextTraffic` cho dev, và nhớ tắt khi trỏ Render (https).
5. **Flutter quét QR:** dùng `mobile_scanner` (không tự viết). Camera permission phải khai báo trong `AndroidManifest.xml` và `Info.plist`.
6. **Timezone:** lưu `timestamptz` UTC, báo cáo theo ngày phải `AT TIME ZONE 'Asia/Ho_Chi_Minh'`, nếu không doanh thu sẽ lệch múi giờ.
7. **JWT:** cùng secret ở Render env; phân quyền kiểm tra ở middleware theo `vai_tro`, **và** kiểm tra `chi_nhanh_id` của QUAN_LY so với `chi_nhanh_id` của tài nguyên — thiếu bước 2 là QUAN_LY chi nhánh A sửa được đơn chi nhánh B.
8. **bcrypt** dùng `bcryptjs` (thuần JS, không cần build native trên Render).

---

## 7. Bộ test tối thiểu phải có trước khi nộp

Viết bằng Postman (P4) + 1 script `be/test/pricing.test.js` chạy `node --test`:

- [ ] Sửa `gia` trong body request tạo đơn → `thanh_tien` không đổi
- [ ] Gửi `mon_id` của chi nhánh khác → 400
- [ ] Gửi `tuy_chon_id` không thuộc món → 400
- [ ] `so_luong = 0` / `-1` → 400
- [ ] Mã giảm giá hết hạn / hết lượt / dưới mức tối thiểu → 400
- [ ] Giảm giá lớn hơn tạm tính → `thanh_tien = 0`, không âm
- [ ] `CHO_PHA → HOAN_TAT` (nhảy cóc) → 400
- [ ] QUAN_LY chi nhánh A đọc đơn chi nhánh B → 403
- [ ] Chốt ca: đơn huỷ không tính vào tiền mặt kỳ vọng
- [ ] Đăng nhập sai 5 lần → vẫn trả 401 chung, không lộ "sai mật khẩu"

---

## 8. Việc cần làm ngay (tuần 1)

1. Thay `<MA_NHOM>` trong tên thư mục / báo cáo.
2. P1 + P4 viết `db/schema.sql` + `db/seed.sql` (3 chi nhánh, 5 nhóm món, 20 món, 2 tài khoản/chi nhánh, 1 mã giảm giá, 30 đơn rải 2 tuần để báo cáo có số).
3. Cả nhóm duyệt `docs/api-contract.md` trong 1 buổi họp → chốt, không đổi nữa nếu không cần.
4. P4 tạo Postman collection rỗng theo danh sách endpoint, P2/P3 import để code song song với mock JSON.
5. Dựng git repo + 4 nhánh, `main` chỉ merge PR.
