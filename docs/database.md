# Cơ sở dữ liệu hiện hành — PostgreSQL / Supabase

**Cập nhật 28/12/2026 · Baseline 8d56305.** Nguồn chuẩn: [schema.sql](../backend/db/schema.sql), [migration 23/12](../backend/db/migrations/20261223-voucher-scope-topping.sql) và [seed.sql](../backend/db/seed.sql). Tài liệu thiết kế trước đây lưu trong [lịch sử trước đồng bộ](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/8d5630551577511dba51f5b35744157c036792c4/docs/database.md); [hồ sơ tuần 9](week9/final.pdf), [tuần 11](week11/checkpoint-week11.pdf) giữ nguyên mốc 19 bảng/30 FK.

## 1. ERD và nhóm bảng

Schema cuối có **20 bảng, 32 khai báo FK** (FK composite tính là một ràng buộc), chia ba nhóm:

- Thực đơn (8): nhom_mon, mon, mon_chi_nhanh, nhom_tuy_chon, tuy_chon, mon_tuy_chon, topping, mon_topping.
- Vận hành/khuyến mãi (6): chi_nhanh, nguoi_dung, ban, ca_lam, ma_giam_gia, ma_giam_gia_chi_nhanh.
- Giao dịch/lịch sử (6): don_hang, chi_tiet_don, chi_tiet_don_tuy_chon, danh_gia, lich_su_diem, don_hang_log.

![ERD 20 bảng](week15/diagrams/erd-tong-quan.svg)

[Thực đơn](week15/diagrams/erd-thuc-don.svg) · [Vận hành](week15/diagrams/erd-van-hanh.svg) · [Giao dịch](week15/diagrams/erd-giao-dich.svg) · [PNG và nguồn](week15/diagrams/README.md).

PR19 thêm bảng liên kết phạm vi voucher, `ma_giam_gia_chi_nhanh`, với FK chi nhánh và FK composite liên kết voucher + chi nhánh mốc; thêm `phien_ban_cau_hinh` ở voucher và `so_luong_topping` ở snapshot tùy chọn. Voucher toàn chuỗi dùng chi_nhanh_id NULL; voucher tập chi nhánh dùng cấu hình liên kết/chi nhánh mốc. Các bản ghi voucher một CN cũ và topping một phần được giữ tương thích; số bảng cũ không bị thay tên.

## 2. Từ điển dữ liệu hiện hành

> Kiểu và khóa lấy từ schema.sql. PK là khóa chính; FK là khóa ngoại; dấu * là NOT NULL hoặc thuộc PK. Các ràng buộc chi tiết xem trực tiếp SQL.

### `chi_nhanh`

Thông tin và giờ hoạt động từng chi nhánh.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `ten` | `VARCHAR(100)` | * |
| `dia_chi` | `VARCHAR(255)` | * |
| `quan` | `VARCHAR(50)` | * |
| `sdt` | `VARCHAR(15)` | nullable |
| `gio_mo` | `TIME` | * |
| `gio_dong` | `TIME` | * |
| `dang_hoat_dong` | `BOOLEAN` | * |
| `tao_luc` | `TIMESTAMPTZ` | * |

- `CONSTRAINT ck_chi_nhanh_gio CHECK (gio_dong > gio_mo)`
- `CONSTRAINT ck_chi_nhanh_sdt CHECK (sdt IS NULL OR sdt ~ '^0[0-9]{9,10}$')`
- `CONSTRAINT uq_chi_nhanh_ten UNIQUE (ten)`

### `nguoi_dung`

Tài khoản, quyền, chi nhánh hiện hành và điểm.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `ho_ten` | `VARCHAR(100)` | * |
| `sdt` | `VARCHAR(15)` | * |
| `email` | `VARCHAR(120)` | nullable |
| `mat_khau_hash` | `VARCHAR(72)` | * |
| `vai_tro` | `VARCHAR(20)` | * |
| `chi_nhanh_id` | `BIGINT` | FK nullable |
| `diem_tich_luy` | `INTEGER` | * |
| `bi_khoa` | `BOOLEAN` | * |
| `tao_luc` | `TIMESTAMPTZ` | * |

- `CONSTRAINT ck_nguoi_dung_vai_tro CHECK (vai_tro IN ('CHU_CHUOI', 'QUAN_LY', 'KHACH'))`
- `CONSTRAINT ck_nguoi_dung_quan_ly_co_chi_nhanh CHECK (vai_tro <> 'QUAN_LY' OR chi_nhanh_id IS NOT NULL)`
- `CONSTRAINT ck_nguoi_dung_khong_gan_chi_nhanh CHECK (vai_tro NOT IN ('CHU_CHUOI', 'KHACH') OR chi_nhanh_id IS NULL)`
- `CONSTRAINT ck_nguoi_dung_sdt CHECK (sdt ~ '^0[0-9]{9,10}$')`
- `CONSTRAINT ck_nguoi_dung_diem CHECK (diem_tich_luy >= 0)`
- `CONSTRAINT uq_nguoi_dung_sdt UNIQUE (sdt)`
- `CONSTRAINT uq_nguoi_dung_email UNIQUE (email)`

### `nhom_mon`

Nhóm thực đơn.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `ten` | `VARCHAR(60)` | * |
| `thu_tu` | `SMALLINT` | * |
| `dang_hien` | `BOOLEAN` | * |

- `CONSTRAINT uq_nhom_mon_ten UNIQUE (ten)`

### `mon`

Món gốc, không mang giá bán chung.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `nhom_mon_id` | `BIGINT` | FK * |
| `ten` | `VARCHAR(120)` | * |
| `mo_ta` | `TEXT` | nullable |
| `anh_url` | `TEXT` | nullable |
| `dang_ban` | `BOOLEAN` | * |
| `tao_luc` | `TIMESTAMPTZ` | * |

- `CONSTRAINT ck_mon_anh_url CHECK (anh_url IS NULL OR anh_url ~* '^https?://')`
- `CONSTRAINT uq_mon_ten_trong_nhom UNIQUE (nhom_mon_id, ten)`

### `mon_chi_nhanh`

Giá và cờ hết hàng theo từng chi nhánh.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `mon_id` | `BIGINT` | PK/FK * |
| `chi_nhanh_id` | `BIGINT` | PK/FK * |
| `gia_co_ban` | `BIGINT` | * |
| `het_hang` | `BOOLEAN` | * |

- `CONSTRAINT ck_mcn_gia CHECK (gia_co_ban BETWEEN 0 AND 10000000)`

### `nhom_tuy_chon`

Nhóm size, đường, đá; bắt buộc/chọn nhiều.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `ten` | `VARCHAR(50)` | * |
| `bat_buoc` | `BOOLEAN` | * |
| `chon_nhieu` | `BOOLEAN` | * |
| `thu_tu` | `SMALLINT` | * |

- `CONSTRAINT uq_nhom_tuy_chon_ten UNIQUE (ten)`

### `tuy_chon`

Giá trị lựa chọn và phụ thu.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `nhom_tuy_chon_id` | `BIGINT` | FK * |
| `ten` | `VARCHAR(50)` | * |
| `phu_thu` | `BIGINT` | * |
| `mac_dinh` | `BOOLEAN` | * |
| `dang_dung` | `BOOLEAN` | * |

- `CONSTRAINT ck_tuy_chon_phu_thu CHECK (phu_thu BETWEEN 0 AND 1000000)`
- `CONSTRAINT uq_tuy_chon_ten_trong_nhom UNIQUE (nhom_tuy_chon_id, ten)`

### `mon_tuy_chon`

Liên kết món với nhóm tùy chọn.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `mon_id` | `BIGINT` | PK/FK * |
| `nhom_tuy_chon_id` | `BIGINT` | PK/FK * |


### `topping`

Danh mục topping và giá mỗi phần.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `ten` | `VARCHAR(60)` | * |
| `gia` | `BIGINT` | * |
| `dang_dung` | `BOOLEAN` | * |

- `CONSTRAINT uq_topping_ten UNIQUE (ten)`
- `CONSTRAINT ck_topping_gia CHECK (gia BETWEEN 0 AND 1000000)`

### `mon_topping`

Liên kết món với topping.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `mon_id` | `BIGINT` | PK/FK * |
| `topping_id` | `BIGINT` | PK/FK * |


### `ban`

Bàn và mã QR.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `chi_nhanh_id` | `BIGINT` | FK * |
| `ten_ban` | `VARCHAR(30)` | * |
| `ma_qr` | `VARCHAR(64)` | * |
| `dang_dung` | `BOOLEAN` | * |
| `tao_luc` | `TIMESTAMPTZ` | * |

- `CONSTRAINT uq_ban_ma_qr UNIQUE (ma_qr)`
- `CONSTRAINT uq_ban_ten_trong_chi_nhanh UNIQUE (chi_nhanh_id, ten_ban)`
- `CONSTRAINT ck_ban_ma_qr CHECK (char_length(ma_qr) >= 16)`

### `ca_lam`

Ca mở/chốt và đối soát theo chi nhánh/quản lý.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `chi_nhanh_id` | `BIGINT` | FK * |
| `nguoi_dung_id` | `BIGINT` | FK * |
| `tien_dau_ca` | `BIGINT` | * |
| `mo_luc` | `TIMESTAMPTZ` | * |
| `dong_luc` | `TIMESTAMPTZ` | nullable |
| `doanh_thu_ca` | `BIGINT` | nullable |
| `tien_mat_ky_vong` | `BIGINT` | nullable |
| `tien_mat_thuc_te` | `BIGINT` | nullable |
| `tien_ck_thuc_te` | `BIGINT` | nullable |
| `tien_chenh_lech` | `BIGINT` | nullable |
| `trang_thai` | `VARCHAR(10)` | * |
| `ghi_chu` | `TEXT` | nullable |

- `CONSTRAINT ck_ca_lam_trang_thai CHECK (trang_thai IN ('DANG_MO', 'DA_DONG'))`
- `CONSTRAINT ck_ca_lam_tien_dau_ca CHECK (tien_dau_ca >= 0)`
- `CONSTRAINT ck_ca_lam_thoi_gian CHECK (dong_luc IS NULL OR dong_luc >= mo_luc)`
- `CONSTRAINT ck_ca_lam_da_dong_co_thoi_diem CHECK (trang_thai = 'DANG_MO' OR dong_luc IS NOT NULL)`
- `CONSTRAINT ck_ca_lam_tien_thuc_te CHECK ((tien_mat_thuc_te IS NULL OR tien_mat_thuc_te >= 0) AND (tien_ck_thuc_te IS NULL OR tien_ck_thuc_te >= 0))`

### `ma_giam_gia`

Cấu hình voucher, mốc chi nhánh, phiên bản và lượt dùng.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `ma` | `VARCHAR(20)` | * |
| `loai_giam` | `VARCHAR(10)` | * |
| `gia_tri` | `BIGINT` | * |
| `don_toi_thieu` | `BIGINT` | * |
| `giam_toi_da` | `BIGINT` | nullable |
| `tu_luc` | `TIMESTAMPTZ` | * |
| `den_luc` | `TIMESTAMPTZ` | * |
| `so_luot_toi_da` | `INTEGER` | * |
| `da_dung` | `INTEGER` | * |
| `chi_nhanh_id` | `BIGINT` | FK nullable |
| `dang_bat` | `BOOLEAN` | * |
| `tao_luc` | `TIMESTAMPTZ` | * |
| `phien_ban_cau_hinh` | `BIGINT` | * |

- `CONSTRAINT ck_ma_giam_gia_loai CHECK (loai_giam IN ('PHAN_TRAM', 'SO_TIEN'))`
- `CONSTRAINT ck_ma_giam_gia_gia_tri CHECK (gia_tri > 0 AND (loai_giam <> 'PHAN_TRAM' OR gia_tri <= 100))`
- `CONSTRAINT ck_ma_giam_gia_thoi_gian CHECK (den_luc > tu_luc)`
- `CONSTRAINT ck_ma_giam_gia_luot CHECK (so_luot_toi_da > 0 AND da_dung >= 0 AND da_dung <= so_luot_toi_da)`
- `CONSTRAINT ck_ma_giam_gia_don_toi_thieu CHECK (don_toi_thieu >= 0)`
- `CONSTRAINT ck_ma_giam_gia_giam_toi_da CHECK (giam_toi_da IS NULL OR giam_toi_da > 0)`
- `CONSTRAINT uq_voucher_cn_moc UNIQUE (id, chi_nhanh_id)`
- `CONSTRAINT uq_ma_giam_gia_ma UNIQUE (ma)`

### `ma_giam_gia_chi_nhanh`

Chi nhánh bổ sung trong phạm vi voucher nhiều chi nhánh.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `ma_giam_gia_id` | `BIGINT` | PK/FK * |
| `chi_nhanh_moc_id` | `BIGINT` | FK * |
| `chi_nhanh_id` | `BIGINT` | PK/FK * |

- `CONSTRAINT ck_voucher_cn_bo_sung CHECK (chi_nhanh_id <> chi_nhanh_moc_id)`

### `don_hang`

Đơn, tổng tiền, trạng thái, UUID ý định và ca.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `ma_don` | `VARCHAR(20)` | * |
| `ma_client` | `UUID` | nullable |
| `chi_nhanh_id` | `BIGINT` | FK * |
| `ban_id` | `BIGINT` | FK * |
| `khach_id` | `BIGINT` | FK nullable |
| `ca_lam_id` | `BIGINT` | FK nullable |
| `ma_giam_gia_id` | `BIGINT` | FK nullable |
| `trang_thai` | `VARCHAR(10)` | * |
| `tong_tien_hang` | `BIGINT` | * |
| `tien_giam` | `BIGINT` | * |
| `thanh_tien` | `BIGINT` | * |
| `phuong_thuc_tt` | `VARCHAR(15)` | * |
| `ghi_chu` | `VARCHAR(255)` | nullable |
| `ly_do_huy` | `VARCHAR(255)` | nullable |
| `tao_luc` | `TIMESTAMPTZ` | * |
| `hoan_tat_luc` | `TIMESTAMPTZ` | nullable |
| `huy_luc` | `TIMESTAMPTZ` | nullable |

- `CONSTRAINT ck_don_hang_trang_thai CHECK (trang_thai IN ('CHO_PHA', 'DANG_PHA', 'HOAN_TAT', 'HUY'))`
- `CONSTRAINT ck_don_hang_phuong_thuc_tt CHECK (phuong_thuc_tt IN ('TIEN_MAT', 'CHUYEN_KHOAN'))`
- `CONSTRAINT ck_don_hang_tien CHECK (tong_tien_hang >= 0 AND tien_giam >= 0 AND thanh_tien = tong_tien_hang - tien_giam AND thanh_tien >= 0)`
- `CONSTRAINT ck_don_hang_hoan_tat CHECK (trang_thai <> 'HOAN_TAT' OR hoan_tat_luc IS NOT NULL)`
- `CONSTRAINT ck_don_hang_huy CHECK (trang_thai <> 'HUY' OR (huy_luc IS NOT NULL AND ly_do_huy IS NOT NULL))`
- `CONSTRAINT uq_don_hang_ma_don UNIQUE (ma_don)`
- `CONSTRAINT uq_don_hang_ma_client UNIQUE (ma_client)`

### `chi_tiet_don`

Snapshot tên món, giá, phụ thu và số lượng ly.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `don_hang_id` | `BIGINT` | FK * |
| `mon_id` | `BIGINT` | FK * |
| `ten_mon` | `VARCHAR(120)` | * |
| `don_gia` | `BIGINT` | * |
| `phu_thu` | `BIGINT` | * |
| `so_luong` | `SMALLINT` | * |
| `thanh_tien` | `BIGINT` | * |
| `ghi_chu` | `VARCHAR(255)` | nullable |

- `CONSTRAINT ck_chi_tiet_don_so_luong CHECK (so_luong BETWEEN 1 AND 99)`
- `CONSTRAINT ck_chi_tiet_don_gia CHECK (don_gia >= 0 AND phu_thu >= 0)`
- `CONSTRAINT ck_chi_tiet_don_thanh_tien CHECK (thanh_tien = (don_gia + phu_thu) * so_luong)`

### `chi_tiet_don_tuy_chon`

Snapshot tùy chọn/topping và số phần.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `chi_tiet_don_id` | `BIGINT` | FK * |
| `tuy_chon_id` | `BIGINT` | FK nullable |
| `topping_id` | `BIGINT` | FK nullable |
| `ten_snapshot` | `VARCHAR(60)` | * |
| `phu_thu_snapshot` | `BIGINT` | * |
| `so_luong_topping` | `SMALLINT` | * |

- `CONSTRAINT ck_ctdtc_xor CHECK ((tuy_chon_id IS NULL) <> (topping_id IS NULL))`
- `CONSTRAINT ck_ctdtc_phu_thu CHECK (phu_thu_snapshot >= 0)`
- `CONSTRAINT ck_ctdtc_so_luong_topping CHECK ( so_luong_topping BETWEEN 1 AND 5 AND (topping_id IS NOT NULL OR so_luong_topping = 1) )`

### `danh_gia`

Đánh giá món thuộc đơn của khách.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `don_hang_id` | `BIGINT` | FK * |
| `khach_id` | `BIGINT` | FK * |
| `mon_id` | `BIGINT` | FK * |
| `so_sao` | `SMALLINT` | * |
| `nhan_xet` | `VARCHAR(500)` | nullable |
| `tao_luc` | `TIMESTAMPTZ` | * |

- `CONSTRAINT ck_danh_gia_so_sao CHECK (so_sao BETWEEN 1 AND 5)`
- `CONSTRAINT uq_danh_gia_mot_lan UNIQUE (don_hang_id, mon_id)`

### `lich_su_diem`

Sổ cái biến động điểm.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `khach_id` | `BIGINT` | FK * |
| `don_hang_id` | `BIGINT` | FK nullable |
| `thay_doi` | `INTEGER` | * |
| `ly_do` | `VARCHAR(100)` | * |
| `tao_luc` | `TIMESTAMPTZ` | * |

- `CONSTRAINT ck_lsd_thay_doi CHECK (thay_doi <> 0)`

### `don_hang_log`

Dấu vết chuyển trạng thái đơn.

| Cột | Kiểu | Khóa / bắt buộc |
|---|---|---|
| `id` | `BIGSERIAL` | PK * |
| `don_hang_id` | `BIGINT` | FK * |
| `tu_trang_thai` | `VARCHAR(10)` | nullable |
| `den_trang_thai` | `VARCHAR(10)` | * |
| `nguoi_dung_id` | `BIGINT` | FK nullable |
| `ghi_chu` | `VARCHAR(255)` | nullable |
| `tao_luc` | `TIMESTAMPTZ` | * |

- `CONSTRAINT ck_log_trang_thai CHECK (den_trang_thai IN ('CHO_PHA', 'DANG_PHA', 'HOAN_TAT', 'HUY'))`

## 3. Danh sách 32 khóa ngoại

| Bảng/cột con | Bảng/cột cha | Xóa cha |
|---|---|---|
| `nguoi_dung(chi_nhanh_id)` | `chi_nhanh(id)` | RESTRICT/NO ACTION |
| `mon(nhom_mon_id)` | `nhom_mon(id)` | RESTRICT/NO ACTION |
| `mon_chi_nhanh(mon_id)` | `mon(id)` | CASCADE |
| `mon_chi_nhanh(chi_nhanh_id)` | `chi_nhanh(id)` | CASCADE |
| `tuy_chon(nhom_tuy_chon_id)` | `nhom_tuy_chon(id)` | CASCADE |
| `mon_tuy_chon(mon_id)` | `mon(id)` | CASCADE |
| `mon_tuy_chon(nhom_tuy_chon_id)` | `nhom_tuy_chon(id)` | CASCADE |
| `mon_topping(mon_id)` | `mon(id)` | CASCADE |
| `mon_topping(topping_id)` | `topping(id)` | CASCADE |
| `ban(chi_nhanh_id)` | `chi_nhanh(id)` | RESTRICT/NO ACTION |
| `ca_lam(chi_nhanh_id)` | `chi_nhanh(id)` | RESTRICT/NO ACTION |
| `ca_lam(nguoi_dung_id)` | `nguoi_dung(id)` | RESTRICT/NO ACTION |
| `ma_giam_gia(chi_nhanh_id)` | `chi_nhanh(id)` | CASCADE |
| `ma_giam_gia_chi_nhanh(chi_nhanh_id)` | `chi_nhanh(id)` | RESTRICT/NO ACTION |
| `ma_giam_gia_chi_nhanh(ma_giam_gia_id, chi_nhanh_moc_id)` | `ma_giam_gia(id, chi_nhanh_id)` | CASCADE |
| `don_hang(chi_nhanh_id)` | `chi_nhanh(id)` | RESTRICT/NO ACTION |
| `don_hang(ban_id)` | `ban(id)` | RESTRICT/NO ACTION |
| `don_hang(khach_id)` | `nguoi_dung(id)` | SET NULL |
| `don_hang(ca_lam_id)` | `ca_lam(id)` | SET NULL |
| `don_hang(ma_giam_gia_id)` | `ma_giam_gia(id)` | SET NULL |
| `chi_tiet_don(don_hang_id)` | `don_hang(id)` | CASCADE |
| `chi_tiet_don(mon_id)` | `mon(id)` | RESTRICT/NO ACTION |
| `chi_tiet_don_tuy_chon(chi_tiet_don_id)` | `chi_tiet_don(id)` | CASCADE |
| `chi_tiet_don_tuy_chon(tuy_chon_id)` | `tuy_chon(id)` | SET NULL |
| `chi_tiet_don_tuy_chon(topping_id)` | `topping(id)` | SET NULL |
| `danh_gia(don_hang_id)` | `don_hang(id)` | CASCADE |
| `danh_gia(khach_id)` | `nguoi_dung(id)` | CASCADE |
| `danh_gia(mon_id)` | `mon(id)` | CASCADE |
| `lich_su_diem(khach_id)` | `nguoi_dung(id)` | CASCADE |
| `lich_su_diem(don_hang_id)` | `don_hang(id)` | SET NULL |
| `don_hang_log(don_hang_id)` | `don_hang(id)` | CASCADE |
| `don_hang_log(nguoi_dung_id)` | `nguoi_dung(id)` | SET NULL |

## 4. Quy tắc toàn vẹn và nghiệp vụ

- Giá theo khóa (mon_id, chi_nhanh_id), không đặt giá gốc chung tại mon. Phụ thu tùy chọn/topping dùng chung; tiền nguyên đồng BIGINT.
- Chi tiết đơn giữ tên món, đơn giá, phụ thu, số lượng và snapshot lựa chọn. Topping: giá từng phần nhân số phần trước khi nhân số lượng món. Dữ liệu trước migration mặc định một phần.
- UUID ma_client duy nhất, replay phải khớp ý định/principal; khóa QR ngẫu nhiên 32 hex không dùng ID bàn.
- Lượt voucher, ca, đơn, các chi tiết và log thay đổi trong transaction có guard; khi quote dự kiến khác số tiền server tính lại, trả 409 trước khi ghi.
- Partial unique index giới hạn ca mở theo CN và người dùng; state machine kiểm điều kiện hợp lệ. Đơn HOAN_TAT cộng điểm thành viên cùng transaction.
- UNIQUE đánh giá theo đơn/món; DB giữ tham chiếu khách, đơn, món; kiểm quyền và trạng thái tại backend.
- Các index/unique/check và DELETE CASCADE/RESTRICT/SET NULL theo schema (không suy từ hình). Timestamps lưu TIMESTAMPTZ; báo cáo theo Asia/Ho_Chi_Minh. Mật khẩu lưu hash, không trả hash.

## 5. Migration và dữ liệu

Migration 20261223 dành cho DB đã có 19 bảng. Kiểm thử QA ghi nhận 5/5 schema mới, 4/4 migration, bảo toàn dữ liệu 19 bảng cũ. Không suy diễn đã thực hiện đầy đủ quy trình migration production chỉ từ log Render. Xem [handover BE01–06](week13/HANDOVER-FINAL-BACKEND-COMPLETION.md).

**Cảnh báo:** schema/seed có thao tác DROP/reset; chỉ sử dụng trên DB trống hoặc môi trường demo/QA được phép reset. Không chạy reset trên Supabase đang phục vụ. Sao lưu và kiểm staging trước migration.

Dữ liệu W11 ghi nhận 3 chi nhánh, 32 món, 30 bàn, 66 đơn trong 14 ngày (không phải thống kê live ngày 28/12). Xem [checkpoint](week11/checkpoint-week11.pdf) và [QA cuối](week15/QA-RELEASE.md).
