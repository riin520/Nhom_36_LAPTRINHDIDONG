# Thiết kế CSDL — Hệ thống quản lý chuỗi cà phê / trà sữa

Nhóm `36` · PostgreSQL 15 trên Supabase · **20 bảng trong ứng viên Final Backend Completion**

- Schema chạy được: `backend/db/schema.sql`
- Mọi cột tiền: `BIGINT`, đơn vị **đồng** (không dùng float).
- Mọi mốc thời gian: `TIMESTAMPTZ`, lưu UTC.
- Trạng thái dùng `CHECK` (không dùng ENUM) để thêm giá trị không cần `ALTER TYPE`.

---

## 1. ERD (Mermaid)

```mermaid
erDiagram
    CHI_NHANH ||--o{ NGUOI_DUNG : "nhân viên thuộc"
    CHI_NHANH ||--o{ BAN : "sở hữu"
    CHI_NHANH ||--o{ CA_LAM : "mở ca"
    CHI_NHANH ||--o{ DON_HANG : "phát sinh"
    CHI_NHANH ||--o{ MON_CHI_NHANH : "bán món"
    CHI_NHANH ||--o{ MA_GIAM_GIA : "mã riêng chi nhánh"

    NHOM_MON ||--o{ MON : "chứa"

    MON ||--o{ MON_CHI_NHANH : "định giá theo chi nhánh"
    MON ||--o{ MON_TUY_CHON : "được chọn"
    MON ||--o{ MON_TOPPING : "được thêm"
    MON ||--o{ CHI_TIET_DON : "xuất hiện trong"
    MON ||--o{ DANH_GIA : "được đánh giá"

    NHOM_TUY_CHON ||--o{ TUY_CHON : "gồm"
    NHOM_TUY_CHON ||--o{ MON_TUY_CHON : "áp cho món"

    TOPPING ||--o{ MON_TOPPING : "áp cho món"

    NGUOI_DUNG ||--o{ CA_LAM : "trực ca"
    NGUOI_DUNG ||--o{ DON_HANG : "khách đặt"
    NGUOI_DUNG ||--o{ DANH_GIA : "viết"
    NGUOI_DUNG ||--o{ LICH_SU_DIEM : "biến động điểm"
    NGUOI_DUNG ||--o{ DON_HANG_LOG : "thao tác"

    BAN ||--o{ DON_HANG : "tại bàn"
    CA_LAM ||--o{ DON_HANG : "thuộc ca"
    MA_GIAM_GIA ||--o{ DON_HANG : "áp dụng"

    DON_HANG ||--o{ CHI_TIET_DON : "gồm"
    DON_HANG ||--o{ DANH_GIA : "sinh ra"
    DON_HANG ||--o{ LICH_SU_DIEM : "cộng điểm"
    DON_HANG ||--o{ DON_HANG_LOG : "ghi vết"

    CHI_TIET_DON ||--o{ CHI_TIET_DON_TUY_CHON : "snapshot lựa chọn"
    TUY_CHON ||--o{ CHI_TIET_DON_TUY_CHON : "được chọn"
    TOPPING ||--o{ CHI_TIET_DON_TUY_CHON : "được thêm"

    CHI_NHANH {
        bigint id PK
        varchar ten UK
        varchar dia_chi
        varchar quan
        varchar sdt
        time gio_mo
        time gio_dong
        boolean dang_hoat_dong
        timestamptz tao_luc
    }

    NGUOI_DUNG {
        bigint id PK
        varchar ho_ten
        varchar sdt UK
        varchar email UK
        varchar mat_khau_hash
        varchar vai_tro "CHU_CHUOI / QUAN_LY / KHACH"
        bigint chi_nhanh_id FK
        integer diem_tich_luy
        boolean bi_khoa
        timestamptz tao_luc
    }

    NHOM_MON {
        bigint id PK
        varchar ten UK
        smallint thu_tu
        boolean dang_hien
    }

    MON {
        bigint id PK
        bigint nhom_mon_id FK
        varchar ten
        text mo_ta
        text anh_url
        boolean dang_ban
        timestamptz tao_luc
    }

    MON_CHI_NHANH {
        bigint mon_id PK_FK
        bigint chi_nhanh_id PK_FK
        bigint gia_co_ban
        boolean het_hang
    }

    NHOM_TUY_CHON {
        bigint id PK
        varchar ten UK
        boolean bat_buoc
        boolean chon_nhieu
        smallint thu_tu
    }

    TUY_CHON {
        bigint id PK
        bigint nhom_tuy_chon_id FK
        varchar ten
        bigint phu_thu
        boolean mac_dinh
        boolean dang_dung
    }

    MON_TUY_CHON {
        bigint mon_id PK_FK
        bigint nhom_tuy_chon_id PK_FK
    }

    TOPPING {
        bigint id PK
        varchar ten UK
        bigint gia
        boolean dang_dung
    }

    MON_TOPPING {
        bigint mon_id PK_FK
        bigint topping_id PK_FK
    }

    BAN {
        bigint id PK
        bigint chi_nhanh_id FK
        varchar ten_ban
        varchar ma_qr UK
        boolean dang_dung
        timestamptz tao_luc
    }

    CA_LAM {
        bigint id PK
        bigint chi_nhanh_id FK
        bigint nguoi_dung_id FK
        bigint tien_dau_ca
        timestamptz mo_luc
        timestamptz dong_luc
        bigint doanh_thu_ca
        bigint tien_mat_ky_vong
        bigint tien_mat_thuc_te
        bigint tien_ck_thuc_te
        bigint tien_chenh_lech
        varchar trang_thai "DANG_MO / DA_DONG"
        text ghi_chu
    }

    MA_GIAM_GIA {
        bigint id PK
        varchar ma UK
        varchar loai_giam "PHAN_TRAM / SO_TIEN"
        bigint gia_tri
        bigint don_toi_thieu
        bigint giam_toi_da
        timestamptz tu_luc
        timestamptz den_luc
        integer so_luot_toi_da
        integer da_dung
        bigint chi_nhanh_id FK
        boolean dang_bat
        timestamptz tao_luc
    }

    DON_HANG {
        bigint id PK
        varchar ma_don UK
        uuid ma_client UK
        bigint chi_nhanh_id FK
        bigint ban_id FK
        bigint khach_id FK
        bigint ca_lam_id FK
        bigint ma_giam_gia_id FK
        varchar trang_thai "CHO_PHA / DANG_PHA / HOAN_TAT / HUY"
        bigint tong_tien_hang
        bigint tien_giam
        bigint thanh_tien
        varchar phuong_thuc_tt
        varchar ghi_chu
        varchar ly_do_huy
        timestamptz tao_luc
        timestamptz hoan_tat_luc
        timestamptz huy_luc
    }

    CHI_TIET_DON {
        bigint id PK
        bigint don_hang_id FK
        bigint mon_id FK
        varchar ten_mon "snapshot"
        bigint don_gia "snapshot"
        bigint phu_thu
        smallint so_luong
        bigint thanh_tien
        varchar ghi_chu
    }

    CHI_TIET_DON_TUY_CHON {
        bigint id PK
        bigint chi_tiet_don_id FK
        bigint tuy_chon_id FK
        bigint topping_id FK
        varchar ten_snapshot
        bigint phu_thu_snapshot
    }

    DANH_GIA {
        bigint id PK
        bigint don_hang_id FK
        bigint khach_id FK
        bigint mon_id FK
        smallint so_sao
        varchar nhan_xet
        timestamptz tao_luc
    }

    LICH_SU_DIEM {
        bigint id PK
        bigint khach_id FK
        bigint don_hang_id FK
        integer thay_doi
        varchar ly_do
        timestamptz tao_luc
    }

    DON_HANG_LOG {
        bigint id PK
        bigint don_hang_id FK
        varchar tu_trang_thai
        varchar den_trang_thai
        bigint nguoi_dung_id FK
        varchar ghi_chu
        timestamptz tao_luc
    }
```

---

## 2. Mô tả từng bảng

### 2.1. `chi_nhanh` — 1 dòng / cửa hàng

| Cột               | Kiểu         | Ràng buộc                           |
| ----------------- | ------------ | ----------------------------------- |
| id                | BIGSERIAL    | PK                                  |
| ten               | VARCHAR(100) | NOT NULL, UNIQUE                    |
| dia_chi           | VARCHAR(255) | NOT NULL                            |
| quan              | VARCHAR(50)  | NOT NULL (Quận 1, Thủ Đức…)         |
| sdt               | VARCHAR(15)  | CHECK `^0[0-9]{9,10}$`              |
| gio_mo / gio_dong | TIME         | NOT NULL, CHECK `gio_dong > gio_mo` |
| dang_hoat_dong    | BOOLEAN      | NOT NULL, default TRUE              |
| tao_luc           | TIMESTAMPTZ  | NOT NULL                            |

`dang_hoat_dong = FALSE` → chi nhánh tạm đóng, app khách báo "chi nhánh tạm nghỉ", không cho đặt đơn.

### 2.2. `nguoi_dung` — 3 vai trò

| Cột           | Kiểu         | Ràng buộc                                          |
| ------------- | ------------ | -------------------------------------------------- |
| id            | BIGSERIAL    | PK                                                 |
| ho_ten        | VARCHAR(100) | NOT NULL                                           |
| sdt           | VARCHAR(15)  | NOT NULL, UNIQUE (tên đăng nhập)                   |
| email         | VARCHAR(120) | UNIQUE, nullable                                   |
| mat_khau_hash | VARCHAR(72)  | NOT NULL — **bcrypt, không lưu mật khẩu thô**      |
| vai_tro       | VARCHAR(20)  | NOT NULL, CHECK IN (`CHU_CHUOI`,`QUAN_LY`,`KHACH`) |
| chi_nhanh_id  | BIGINT       | FK → chi_nhanh, nullable                           |
| diem_tich_luy | INTEGER      | NOT NULL default 0, CHECK ≥ 0                      |
| bi_khoa       | BOOLEAN      | NOT NULL default FALSE (khoá tài khoản)            |
| tao_luc       | TIMESTAMPTZ  | NOT NULL                                           |

Ràng buộc chéo quan trọng:

- `CHECK (vai_tro <> 'QUAN_LY' OR chi_nhanh_id IS NOT NULL)` — quản lý ca **bắt buộc** gắn chi nhánh.
- `CHECK (vai_tro NOT IN ('CHU_CHUOI','KHACH') OR chi_nhanh_id IS NULL)` — chủ chuỗi và khách không gắn chi nhánh.

Đây là ràng buộc ở tầng CSDL, không chỉ ở code: dù backend có bug cũng không tạo được QUAN_LY "không thuộc chi nhánh nào".

### 2.3. `nhom_mon` — nhóm thực đơn

`id` PK · `ten` UNIQUE · `thu_tu` SMALLINT (thứ tự hiển thị) · `dang_hien` BOOLEAN (ẩn cả nhóm khỏi app khách).

### 2.4. `mon` — món gốc toàn chuỗi

| Cột         | Kiểu         | Ràng buộc                                                   |
| ----------- | ------------ | ----------------------------------------------------------- |
| id          | BIGSERIAL    | PK                                                          |
| nhom_mon_id | BIGINT       | NOT NULL, FK → nhom_mon ON DELETE RESTRICT                  |
| ten         | VARCHAR(120) | NOT NULL, UNIQUE trong nhóm                                 |
| mo_ta       | TEXT         |                                                             |
| anh_url     | TEXT         | CHECK bắt đầu bằng `http(s)://` — **chỉ URL, không base64** |
| dang_ban    | BOOLEAN      | NOT NULL default TRUE (ngừng bán toàn chuỗi)                |

Giá **không** nằm ở đây. Món không có giá toàn chuỗi vì mỗi chi nhánh bán giá khác nhau.

### 2.5. `mon_chi_nhanh` — giá & hết hàng theo chi nhánh

| Cột          | Kiểu    | Ràng buộc                            |
| ------------ | ------- | ------------------------------------ |
| mon_id       | BIGINT  | PK, FK → mon ON DELETE CASCADE       |
| chi_nhanh_id | BIGINT  | PK, FK → chi_nhanh ON DELETE CASCADE |
| gia_co_ban   | BIGINT  | NOT NULL, CHECK `0..10.000.000`      |
| het_hang     | BOOLEAN | NOT NULL default FALSE               |

Khoá chính ghép `(mon_id, chi_nhanh_id)`. **Không có dòng = chi nhánh không bán món đó** (tự động ẩn khỏi thực đơn). Đây là bảng quyết định giá thật của đơn hàng.

### 2.6. `nhom_tuy_chon` / 2.7. `tuy_chon`

`nhom_tuy_chon`: `id` PK, `ten` UNIQUE (Size / Mức đường / Mức đá), `bat_buoc` BOOLEAN, `chon_nhieu` BOOLEAN, `thu_tu`.

- `chon_nhieu = FALSE` + `bat_buoc = TRUE` → khách **phải chọn đúng 1** (mỗi món chỉ 1 size). Server kiểm tra bằng bảng `mon_tuy_chon`.
- `chon_nhieu = TRUE` → cho chọn nhiều (ví dụ "Mức đá" nếu muốn cho phép).

`tuy_chon`: `id` PK · `nhom_tuy_chon_id` FK ON DELETE CASCADE · `ten` · `phu_thu` BIGINT CHECK 0..1.000.000 (size L +6.000đ, đường/đá = 0) · `mac_dinh` BOOLEAN · `dang_dung` BOOLEAN. UNIQUE `(nhom_tuy_chon_id, ten)`.

### 2.8. `mon_tuy_chon` — món ↔ nhóm tuỳ chọn

PK `(mon_id, nhom_tuy_chon_id)`, cả hai FK ON DELETE CASCADE. Ví dụ bánh mì không gán nhóm "Mức đá" → app khách không hiện lựa chọn đó.

### 2.9. `topping` / 2.10. `mon_topping`

`topping`: `id` PK · `ten` UNIQUE · `gia` BIGINT CHECK 0..1.000.000 · `dang_dung`.
`mon_topping`: PK `(mon_id, topping_id)`, FK CASCADE. Server chỉ chấp nhận topping có trong bảng này cho món tương ứng — chặn client gửi topping lạ.

### 2.11. `ban` — bàn & mã QR

| Cột          | Kiểu        | Ràng buộc                                                          |
| ------------ | ----------- | ------------------------------------------------------------------ |
| id           | BIGSERIAL   | PK                                                                 |
| chi_nhanh_id | BIGINT      | NOT NULL, FK → chi_nhanh RESTRICT                                  |
| ten_ban      | VARCHAR(30) | NOT NULL, UNIQUE trong chi nhánh                                   |
| ma_qr        | VARCHAR(64) | NOT NULL, **UNIQUE**, default `encode(gen_random_bytes(16),'hex')` |
| dang_dung    | BOOLEAN     | NOT NULL default TRUE                                              |

`ma_qr` = 16 byte ngẫu nhiên do `pgcrypto` sinh → 32 ký tự hex, **không đoán được, không tuần tự**. Mất QR thì update `ma_qr` = default, QR cũ chết ngay.

### 2.12. `ca_lam` — mở ca / chốt ca

| Cột              | Kiểu        | Ràng buộc                      |
| ---------------- | ----------- | ------------------------------ |
| id               | BIGSERIAL   | PK                             |
| chi_nhanh_id     | BIGINT      | NOT NULL, FK RESTRICT          |
| nguoi_dung_id    | BIGINT      | NOT NULL, FK RESTRICT          |
| tien_dau_ca      | BIGINT      | NOT NULL default 0, CHECK ≥ 0  |
| mo_luc           | TIMESTAMPTZ | NOT NULL default now()         |
| dong_luc         | TIMESTAMPTZ | nullable, CHECK ≥ mo_luc       |
| doanh_thu_ca     | BIGINT      | snapshot lúc chốt              |
| tien_mat_ky_vong | BIGINT      | snapshot lúc chốt              |
| tien_mat_thuc_te | BIGINT      | CHECK ≥ 0                      |
| tien_ck_thuc_te  | BIGINT      | CHECK ≥ 0                      |
| tien_chenh_lech  | BIGINT      | **cho phép âm** (thiếu tiền)   |
| trang_thai       | VARCHAR(10) | CHECK IN (`DANG_MO`,`DA_DONG`) |
| ghi_chu          | TEXT        |                                |

Ràng buộc mạnh:

- `CHECK (trang_thai = 'DANG_MO' OR dong_luc IS NOT NULL)` — ca đã đóng phải có giờ đóng.
- `UNIQUE INDEX ... (chi_nhanh_id) WHERE trang_thai = 'DANG_MO'` — **mỗi chi nhánh chỉ 1 ca mở**, chặn ở tầng DB, không phụ thuộc code.
- `UNIQUE INDEX ... (nguoi_dung_id) WHERE trang_thai = 'DANG_MO'` — một nhân viên không mở 2 ca.

### 2.13. `ma_giam_gia`

| Cột              | Kiểu        | Ràng buộc                                                |
| ---------------- | ----------- | -------------------------------------------------------- |
| id               | BIGSERIAL   | PK                                                       |
| ma               | VARCHAR(20) | NOT NULL, UNIQUE                                         |
| loai_giam        | VARCHAR(10) | CHECK IN (`PHAN_TRAM`,`SO_TIEN`)                         |
| gia_tri          | BIGINT      | CHECK > 0; nếu PHAN_TRAM thì ≤ 100                       |
| don_toi_thieu    | BIGINT      | NOT NULL default 0, CHECK ≥ 0                            |
| giam_toi_da      | BIGINT      | nullable, chỉ dùng cho PHAN_TRAM                         |
| tu_luc / den_luc | TIMESTAMPTZ | NOT NULL, CHECK `den_luc > tu_luc`                       |
| so_luot_toi_da   | INTEGER     | NOT NULL, CHECK > 0                                      |
| da_dung          | INTEGER     | NOT NULL default 0, CHECK `0 ≤ da_dung ≤ so_luot_toi_da` |
| chi_nhanh_id     | BIGINT      | FK, **NULL = toàn chuỗi**                                |
| dang_bat         | BOOLEAN     | NOT NULL default TRUE                                    |

`CHECK (da_dung <= so_luot_toi_da)` là chốt chặn cuối: kể cả khi code sai, không thể vượt lượt.

### 2.14. `don_hang`

| Cột                              | Kiểu         | Ràng buộc                                         |
| -------------------------------- | ------------ | ------------------------------------------------- |
| id                               | BIGSERIAL    | PK                                                |
| ma_don                           | VARCHAR(20)  | NOT NULL UNIQUE, default `HD` + ngày + số thứ tự  |
| ma_client                        | UUID         | UNIQUE — chống tạo đơn trùng khi mất mạng         |
| chi_nhanh_id                     | BIGINT       | NOT NULL, FK RESTRICT                             |
| ban_id                           | BIGINT       | NOT NULL, FK RESTRICT                             |
| khach_id                         | BIGINT       | FK → nguoi_dung, **NULL = khách vãng lai**        |
| ca_lam_id                        | BIGINT       | FK → ca_lam (ca đang mở lúc tạo đơn)              |
| ma_giam_gia_id                   | BIGINT       | FK, nullable                                      |
| trang_thai                       | VARCHAR(10)  | NOT NULL default `CHO_PHA`, CHECK IN 4 trạng thái |
| tong_tien_hang                   | BIGINT       | NOT NULL, CHECK ≥ 0                               |
| tien_giam                        | BIGINT       | NOT NULL default 0, CHECK ≥ 0                     |
| thanh_tien                       | BIGINT       | NOT NULL                                          |
| phuong_thuc_tt                   | VARCHAR(15)  | CHECK IN (`TIEN_MAT`,`CHUYEN_KHOAN`)              |
| ly_do_huy                        | VARCHAR(255) | bắt buộc khi HUY                                  |
| tao_luc / hoan_tat_luc / huy_luc | TIMESTAMPTZ  |                                                   |

Bất biến kế toán ở tầng DB:

```sql
CHECK (thanh_tien = tong_tien_hang - tien_giam AND thanh_tien >= 0)
CHECK (trang_thai <> 'HOAN_TAT' OR hoan_tat_luc IS NOT NULL)
CHECK (trang_thai <> 'HUY' OR (huy_luc IS NOT NULL AND ly_do_huy IS NOT NULL))
```

Không có cột giá nào do client gửi — backend tính rồi ghi.

### 2.15. `chi_tiet_don` — snapshot

| Cột         | Kiểu         | Ràng buộc                                      |
| ----------- | ------------ | ---------------------------------------------- |
| id          | BIGSERIAL    | PK                                             |
| don_hang_id | BIGINT       | NOT NULL, FK ON DELETE CASCADE                 |
| mon_id      | BIGINT       | NOT NULL, FK RESTRICT                          |
| ten_mon     | VARCHAR(120) | NOT NULL — **snapshot**                        |
| don_gia     | BIGINT       | NOT NULL — **snapshot giá gốc lúc đặt**        |
| phu_thu     | BIGINT       | NOT NULL default 0 — tổng phụ thu **1 đơn vị** |
| so_luong    | SMALLINT     | CHECK 1..99                                    |
| thanh_tien  | BIGINT       | CHECK `= (don_gia + phu_thu) * so_luong`       |

Vì có `ten_mon` + `don_gia` riêng, sửa giá menu hôm nay **không** làm đổi hoá đơn hôm qua. Vẫn giữ `mon_id` FK để thống kê top món.

### 2.16. `chi_tiet_don_tuy_chon`

| Cột              | Kiểu        | Ràng buộc                                  |
| ---------------- | ----------- | ------------------------------------------ |
| id               | BIGSERIAL   | PK                                         |
| chi_tiet_don_id  | BIGINT      | NOT NULL, FK ON DELETE CASCADE             |
| tuy_chon_id      | BIGINT      | FK → tuy_chon ON DELETE SET NULL, nullable |
| topping_id       | BIGINT      | FK → topping ON DELETE SET NULL, nullable  |
| ten_snapshot     | VARCHAR(60) | NOT NULL                                   |
| phu_thu_snapshot | BIGINT      | NOT NULL default 0, CHECK ≥ 0              |

- `CHECK ((tuy_chon_id IS NULL) <> (topping_id IS NULL))` — mỗi dòng thuộc **đúng một** loại (XOR). Một bảng phục vụ cả size/đường/đá và topping, tránh 2 bảng gần giống nhau.
- UNIQUE có điều kiện: mỗi dòng món chỉ chọn 1 lần mỗi tuỳ chọn / mỗi topping → chặn "2 size" ở tầng DB.
- `ON DELETE SET NULL` + snapshot: xoá topping khỏi menu vẫn giữ được tên/giá trong đơn cũ.

### 2.17. `danh_gia`

`id` PK · `don_hang_id` FK CASCADE · `khach_id` FK CASCADE · `mon_id` FK CASCADE · `so_sao` SMALLINT CHECK 1..5 · `nhan_xet` VARCHAR(500) · `tao_luc`.
`UNIQUE (don_hang_id, mon_id)` — một món trong một đơn chỉ đánh giá 1 lần.

### 2.18. `lich_su_diem` — sổ cái điểm

`id` PK · `khach_id` FK CASCADE · `don_hang_id` FK SET NULL · `thay_doi` INTEGER CHECK ≠ 0 · `ly_do` · `tao_luc`.
`nguoi_dung.diem_tich_luy` là số dư; bảng này là lịch sử để đối soát khi khách thắc mắc.

### 2.19. `don_hang_log` — vết trạng thái

`id` PK · `don_hang_id` FK CASCADE · `tu_trang_thai` VARCHAR(10) · `den_trang_thai` NOT NULL CHECK · `nguoi_dung_id` FK SET NULL · `ghi_chu` · `tao_luc`.
Dùng để tính thời gian pha trung bình và truy vết "ai huỷ đơn".

---

## 3. Index và lý do

| Index                                                                            | Phục vụ truy vấn                                         |
| -------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `idx_don_hang_chi_nhanh_tt (chi_nhanh_id, trang_thai, tao_luc DESC)`             | App admin poll đơn `CHO_PHA` mỗi 3s — nóng nhất hệ thống |
| `idx_don_hang_hoan_tat (chi_nhanh_id, hoan_tat_luc) WHERE trang_thai='HOAN_TAT'` | Báo cáo doanh thu theo ngày/tuần                         |
| `idx_don_hang_tao_luc`                                                           | Lọc theo khoảng thời gian                                |
| `idx_don_hang_khach`                                                             | Lịch sử đơn của khách                                    |
| `idx_don_hang_ca_lam`                                                            | Chốt ca: cộng tiền theo ca                               |
| `idx_chi_tiet_don_mon`                                                           | Top 10 món bán chạy                                      |
| `idx_chi_tiet_don_don_hang`                                                      | Lấy chi tiết 1 đơn                                       |
| `ux_ca_lam_mo_theo_chi_nhanh` (partial unique)                                   | Chặn 2 ca mở cùng chi nhánh                              |
| `idx_nguoi_dung_chi_nhanh` / `vai_tro`                                           | Danh sách nhân viên theo chi nhánh                       |
| `idx_mon_chi_nhanh_chi_nhanh`                                                    | Load thực đơn 1 chi nhánh                                |
| `idx_danh_gia_mon`                                                               | Điểm trung bình món                                      |
| `idx_lich_su_diem_khach`                                                         | Lịch sử điểm                                             |

Không index cột `trang_thai` đơn lẻ vì độ chọn lọc thấp — luôn đi kèm `chi_nhanh_id`.

---

## 4. Nghiệp vụ dùng transaction: **Tạo đơn hàng**

Một request `POST /api/don-hang` phải làm 4 việc "được ăn cả, ngã về không": tạo `don_hang`, tạo `chi_tiet_don`, tạo `chi_tiet_don_tuy_chon`, và trừ 1 lượt mã giảm giá. Thiếu transaction thì có thể ra đơn mà không trừ lượt (dùng mã vô hạn) hoặc trừ lượt mà không có đơn (mất lượt của khách).

```js
// be/src/services/donHang.js
const client = await pool.connect();
try {
  await client.query("BEGIN");

  // (1) Khoá ca đang mở của chi nhánh.
  //     FOR UPDATE ngăn việc chốt ca chen giữa lúc đang tạo đơn.
  const {
    rows: [ca],
  } = await client.query(
    `SELECT id FROM ca_lam
      WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO'
      FOR UPDATE`,
    [chiNhanhId],
  );
  if (!ca) throw new AppError(409, "CHUA_MO_CA");

  // (2) Đọc GIÁ THẬT từ DB. Bỏ qua hoàn toàn mọi field giá client gửi lên.
  const monIds = items.map((i) => i.mon_id);
  const { rows: dsMon } = await client.query(
    `SELECT m.id, m.ten, m.dang_ban, mc.gia_co_ban, mc.het_hang
       FROM mon m
       JOIN mon_chi_nhanh mc
         ON mc.mon_id = m.id AND mc.chi_nhanh_id = $1
      WHERE m.id = ANY($2::bigint[])`,
    [chiNhanhId, monIds],
  );

  // (3) Kiểm tra + tính tiền (hàm thuần, không đụng DB)
  const { tongTienHang, dongMon } = tinhTien(dsMon, items); // ném 400 nếu món hết hàng / không bán

  // (4) Tính giảm giá — cũng từ DB
  let tienGiam = 0;
  if (maGiamGiaId) {
    tienGiam = await tinhGiamGia(client, maGiamGiaId, tongTienHang);
  }

  // (5) Tạo đơn
  const {
    rows: [don],
  } = await client.query(
    `INSERT INTO don_hang
       (ma_client, chi_nhanh_id, ban_id, khach_id, ca_lam_id, ma_giam_gia_id,
        tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, ghi_chu)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     RETURNING id, ma_don, thanh_tien`,
    [
      maClient,
      chiNhanhId,
      banId,
      khachId,
      ca.id,
      maGiamGiaId,
      tongTienHang,
      tienGiam,
      tongTienHang - tienGiam,
      phuongThucTt,
      ghiChu,
    ],
  );

  // (6) Chi tiết đơn + snapshot tuỳ chọn
  for (const d of dongMon) {
    const {
      rows: [ct],
    } = await client.query(
      `INSERT INTO chi_tiet_don
         (don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien, ghi_chu)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [
        don.id,
        d.mon_id,
        d.ten_mon,
        d.don_gia,
        d.phu_thu,
        d.so_luong,
        d.thanh_tien,
        d.ghi_chu,
      ],
    );
    for (const tc of d.tuy_chon) {
      await client.query(
        `INSERT INTO chi_tiet_don_tuy_chon
           (chi_tiet_don_id, tuy_chon_id, topping_id, ten_snapshot, phu_thu_snapshot)
         VALUES ($1,$2,$3,$4,$5)`,
        [ct.id, tc.tuy_chon_id, tc.topping_id, tc.ten, tc.phu_thu],
      );
    }
  }

  // (7) Trừ lượt mã — UPDATE có điều kiện, an toàn khi 2 khách tranh lượt cuối
  if (maGiamGiaId) {
    const upd = await client.query(
      `UPDATE ma_giam_gia
          SET da_dung = da_dung + 1
        WHERE id = $1
          AND dang_bat
          AND now() BETWEEN tu_luc AND den_luc
          AND da_dung < so_luot_toi_da
        RETURNING id`,
      [maGiamGiaId],
    );
    if (upd.rowCount === 0) throw new AppError(400, "MA_HET_LUOT");
  }

  await client.query("COMMIT");
  return don;
} catch (err) {
  await client.query("ROLLBACK"); // huỷ toàn bộ: không đơn, không trừ lượt
  throw err;
} finally {
  client.release();
}
```

**Điểm cần nói khi bảo vệ:**

- `rowCount === 0` ở bước 7 xảy ra khi một request khác vừa dùng lượt cuối → `ROLLBACK` xoá luôn đơn vừa insert ở bước 5. Không có chuyện "đơn tạo rồi mà mã không trừ".
- `FOR UPDATE` ở bước 1 chặn race condition với "chốt ca": ca không thể bị đóng trong lúc đơn đang được ghi vào ca đó.
- Giá đọc lại từ DB **bên trong** transaction — kể cả khi admin đang sửa giá ở tab khác.

**Transaction thứ hai (ngắn) — hoàn tất đơn + cộng điểm:**

```sql
BEGIN;
UPDATE don_hang
   SET trang_thai = 'HOAN_TAT', hoan_tat_luc = now()
 WHERE id = $1 AND trang_thai = 'DANG_PHA'
RETURNING id, thanh_tien, khach_id;        -- 0 dòng => transition sai, ROLLBACK

-- chỉ chạy nếu đơn có khách
UPDATE nguoi_dung SET diem_tich_luy = diem_tich_luy + $diem WHERE id = $khach;
INSERT INTO lich_su_diem (khach_id, don_hang_id, thay_doi, ly_do)
VALUES ($khach, $1, $diem, 'Hoàn tất đơn ' || $ma_don);

INSERT INTO don_hang_log (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id)
VALUES ($1, 'DANG_PHA', 'HOAN_TAT', $quanLyId);
COMMIT;
```

---

## Cập nhật checkpoint tuần 11 – 29/11/2026

Thiết kế CSDL được kế thừa từ hồ sơ phân tích tuần 9.

Kết quả đối chiếu và kiểm tra:

- Schema hiện hành: 19 bảng.
- Số dòng khai báo khóa ngoại REFERENCES: 30.
- Danh sách bảng khớp với thiết kế tuần 9.
- CSDL Supabase kết nối backend thành công.
- Dữ liệu demo: 3 chi nhánh, 32 món, 30 bàn, 66 đơn hàng.
- Backend trên Render kết nối CSDL thành công.

Tệp schema và seed hiện hành:

- `backend/db/schema.sql`
- `backend/db/seed.sql`

Chưa thay đổi cấu trúc CSDL tại checkpoint tuần 11.

Việc đối chiếu chi tiết từng ràng buộc và kiểm thử
transaction sẽ tiếp tục trong các mốc tiếp theo.


## Final Backend Completion · Migration sau Rev10

[Migration 23/12](../backend/db/migrations/20261223-voucher-scope-topping.sql) thêm phần mở rộng phạm vi voucher và snapshot số lượng topping trong một transaction. Các mô tả 19 bảng phía trên là mốc lịch sử.

- `ma_giam_gia.chi_nhanh_id` vẫn là chi nhánh mốc. Giá trị `NULL` là toàn chuỗi. Các chi nhánh thêm nằm ở `ma_giam_gia_chi_nhanh`. Khóa ngoại kép gắn từng dòng với mã và mốc hợp lệ. PK chặn trùng và CHECK chặn lặp mốc. FK chi nhánh chặn tham chiếu không tồn tại.
- `phien_ban_cau_hinh` khởi tạo 0. API tăng phiên bản khi sửa cấu hình hoặc đổi cờ. Tạo đơn chỉ tăng `da_dung` trên cùng phiên bản, giữ một bộ đếm toàn bộ phạm vi.
- `chi_tiet_don_tuy_chon.so_luong_topping` mặc định 1, CHECK giới hạn 1–5 và yêu cầu tùy chọn thường giữ 1. `phu_thu_snapshot` lưu giá mỗi phần hoặc mỗi tùy chọn.
- Đơn, giá, snapshot, voucher và bộ đếm cũ giữ nguyên. Không chạy seed trên CSDL đã có. Chạy migration trước khi đưa Backend mới vào phục vụ.
