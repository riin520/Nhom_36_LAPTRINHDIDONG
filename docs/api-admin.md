# API quản trị (app Admin) – Nhóm 36

> **Trạng thái:** đã cài đặt và kiểm thử trên Postgres cục bộ
> (91 test tự động + kịch bản gọi API thật, chạy với múi giờ UTC, Asia/Ho_Chi_Minh và America/Los_Angeles).
> **Chưa** kiểm thử trên Render/Supabase. Chỉ chuyển sang bảng "đã nghiệm thu" ở `api-contract.md`
> sau khi chạy lại trên server thật.

Quy ước chung xem [api-contract.md](api-contract.md) mục 2. Mọi endpoint dưới đây cần
`Authorization: Bearer <token>`. Lỗi luôn có dạng `{"error":{"code","message"}}`.

- **QUAN_LY**, **PHUC_VU**, **PHA_CHE** luôn bị ép về chi nhánh của mình. Gửi `chi_nhanh_id` của chi nhánh khác → `403 FORBIDDEN`.
- **PHUC_VU** và **PHA_CHE** (nhân viên quầy) chỉ dùng được `GET /api/chi-nhanh` (chỉ thấy chi nhánh mình), danh sách/chi tiết/đổi trạng thái **Đơn hàng** (mục 7). Mọi API còn lại (báo cáo, ca làm, mã giảm giá, thực đơn, bàn, nhân viên) → `403 FORBIDDEN`.
- **CHU_CHUOI** xem được mọi chi nhánh; với API cần một chi nhánh cụ thể thì phải gửi `chi_nhanh_id`.
- Ngày (`tu`, `den`, `tu_ngay`, `den_ngay`) có dạng `YYYY-MM-DD`, tính theo **giờ Việt Nam**, `den` tính hết ngày.
- Tiền là số nguyên VNĐ. Số tiền gửi lên phải là **số** JSON, không gửi chuỗi.

## 1. Báo cáo – `/api/bao-cao` (QUAN_LY, CHU_CHUOI)

| Method | Endpoint                                                   | Ghi chú                                                              |
| ------ | ---------------------------------------------------------- | -------------------------------------------------------------------- |
| GET    | `/doanh-thu?tu=&den=&theo=ngay\|tuan\|chi_nhanh&chi_nhanh_id=` | `theo=chi_nhanh` chỉ CHU_CHUOI. Trả `ngay`/`tuan` dạng `YYYY-MM-DD`. |
| GET    | `/top-mon?tu=&den=&chi_nhanh_id=`                          | Top 10 món theo số lượng.                                            |
| GET    | `/gio-cao-diem?tu=&den=&chi_nhanh_id=`                     | Số đơn theo giờ (0–23, giờ VN).                                      |
| GET    | `/tong-quan?chi_nhanh_id=`                                 | Số liệu hôm nay / hôm qua / tháng này, đơn đang xử lý, ca đang mở…   |

Thay đổi so với tuần 11: lọc ngày theo giờ Việt Nam (trước đây theo múi giờ của DB nên lệch khi DB không phải UTC+7),
từ chối ngày sai định dạng hoặc không tồn tại (`2026-02-31`), khoảng tối đa 366 ngày.

## 2. Ca làm – `/api/ca-lam`

| Method | Endpoint                                                          | Vai trò             |
| ------ | ----------------------------------------------------------------- | ------------------- |
| GET    | `/hien-tai?chi_nhanh_id=`                                         | QUAN_LY, CHU_CHUOI  |
| POST   | `/mo`  body `{tien_dau_ca, ghi_chu?}` → **201**                   | QUAN_LY             |
| PATCH  | `/:id/chot`  body `{tien_mat_thuc_te?, tien_ck_thuc_te?, ghi_chu?}` | QUAN_LY             |
| GET    | `/?chi_nhanh_id=&nguoi_dung_id=&trang_thai=&tu=&den=&limit=&offset=` | QUAN_LY, CHU_CHUOI  |

Phản hồi một ca: `id, chi_nhanh_id, chi_nhanh_ten, nguoi_dung_id, nhan_vien_ten, trang_thai, mo_luc, dong_luc,
ghi_chu, tien_dau_ca, doanh_thu_ca, so_don_hoan_tat, so_don_huy, so_don_dang_xu_ly, tong_tien_giam,
tien_mat_he_thong, tien_mat_ky_vong, tien_ck_ky_vong, tien_mat_thuc_te, tien_ck_thuc_te, tien_chenh_lech, chenh_lech_ck`.

- Ca **đang mở**: số liệu tạm tính từ đơn hàng; `tien_mat_thuc_te`, `tien_ck_thuc_te`, `tien_chenh_lech` là `null`.
- Quy tắc chốt ca (theo `use-case.md` UC-04): `tien_mat_ky_vong = tien_dau_ca + tổng đơn TIEN_MAT hoàn tất`;
  `tien_chenh_lech = tien_mat_thuc_te − tien_mat_ky_vong` (âm = thiếu tiền). Chuyển khoản chỉ đối chiếu:
  `chenh_lech_ck = tien_ck_thuc_te − tien_ck_ky_vong`. Không gửi số thực tế → coi như khớp kỳ vọng.
- Server tự tính số hệ thống, **không tin** số app gửi.
- Lỗi: `400 VALIDATION` (số âm/thập phân/chuỗi), `403` (ca của chi nhánh khác), `404`, `409 DA_CO_CA_MO`,
  `409 CA_DA_DONG`, `409 CON_DON_CHUA_KET_THUC` (kèm mảng `ma_don`), `409 CHI_NHANH_NGUNG_HOAT_DONG`.
- Mọi QUAN_LY của chi nhánh đều chốt được ca đang mở của chi nhánh đó (không chỉ người mở ca).

## 3. Mã giảm giá – `/api/ma-giam-gia`

| Method | Endpoint                         | Vai trò                                      |
| ------ | -------------------------------- | -------------------------------------------- |
| POST   | `/kiem-tra`                      | Công khai (khách dùng khi đặt món, giữ nguyên) |
| GET    | `/?trang_thai=&chi_nhanh_id=&q=` | QUAN_LY (mã toàn chuỗi + chi nhánh mình), CHU_CHUOI |
| GET    | `/:id`                           | như trên                                      |
| POST   | `/`                              | CHU_CHUOI → 201                              |
| PUT    | `/:id`                           | CHU_CHUOI (gửi đủ trường như lúc tạo)        |
| PATCH  | `/:id/bat-tat`  body `{dang_bat}` | CHU_CHUOI                                    |
| DELETE | `/:id` → 204                     | CHU_CHUOI                                    |

Body tạo/sửa: `{ma, loai_giam: PHAN_TRAM|SO_TIEN, gia_tri, don_toi_thieu?, giam_toi_da? (chỉ PHAN_TRAM),
tu_ngay, den_ngay, so_luot_toi_da, chi_nhanh_id? (null = toàn chuỗi), dang_bat?}`.
`ma` được chuyển thành chữ HOA (3–20 ký tự A–Z, 0–9, `-`, `_`). `den_luc` lưu là 23:59:59 của `den_ngay` (giờ VN).

Phản hồi thêm `tu_ngay`, `den_ngay`, `chi_nhanh_ten`, `trang_thai_hien_thi`
(`DANG_BAT | TAT | HET_HAN | HET_LUOT | CHUA_BAT_DAU`).
Lỗi: `409 MA_DA_TON_TAI`; `409 MA_DA_SU_DUNG` (đã có lượt dùng thì không xoá, không đổi mã/loại/giá trị – hãy tắt mã).

## 4. Nhân viên – `/api/nguoi-dung` (chỉ CHU_CHUOI)

| Method | Endpoint                          | Ghi chú                                               |
| ------ | --------------------------------- | ----------------------------------------------------- |
| GET    | `/?vai_tro=&chi_nhanh_id=&bi_khoa=&q=` | `vai_tro` là một trong CHU_CHUOI, QUAN_LY, PHUC_VU, PHA_CHE (không trả KHACH, không trả hash). Sắp xếp: CHU_CHUOI, QUAN_LY, PHUC_VU, PHA_CHE. |
| GET    | `/:id`                            |                                                       |
| POST   | `/`  body `{ho_ten, sdt, mat_khau, email?, vai_tro, chi_nhanh_id?}` | 201. QUAN_LY, PHUC_VU, PHA_CHE **bắt buộc** có `chi_nhanh_id`; CHU_CHUOI không được có. |
| PATCH  | `/:id`  body `{ho_ten?, email?, vai_tro?, chi_nhanh_id?}` |                              |
| PATCH  | `/:id/khoa`  body `{bi_khoa}`     | Token cũ của tài khoản bị khoá bị chặn ở mọi request. |
| POST   | `/:id/dat-lai-mat-khau`  body `{mat_khau?}` | Không gửi → server sinh `mat_khau_tam` (8 ký tự), trả đúng một lần. |

Lỗi: `409 SDT_DA_TON_TAI`, `409 EMAIL_DA_TON_TAI`, `409 NHAN_VIEN_DANG_CO_CA_MO`, `409 KHONG_THE_TU_KHOA`,
`409 KHONG_THE_TU_DOI_QUYEN`, `409 CHU_CHUOI_CUOI_CUNG` (luôn phải còn ít nhất một chủ chuỗi hoạt động).
Lưu ý: đặt lại mật khẩu **không** thu hồi JWT đã cấp (hết hạn sau 12 giờ); khoá tài khoản thì có hiệu lực ngay.

## 5. Chi nhánh – `/api/chi-nhanh`

| Method | Endpoint | Ghi chú |
| ------ | -------- | ------- |
| GET    | `/`      | QUAN_LY, PHUC_VU, PHA_CHE chỉ thấy chi nhánh mình, CHU_CHUOI thấy tất cả. `gio_mo/gio_dong` dạng `HH:MM`. |
| PUT    | `/:id`   | CHU_CHUOI. Body `{ten, dia_chi, quan, sdt?, gio_mo, gio_dong, dang_hoat_dong?}`. Không tạm ngưng được chi nhánh đang có ca mở (`409 CHI_NHANH_DANG_CO_CA_MO`). |

Chưa có API thêm chi nhánh mới (cần cấu hình giá món cho chi nhánh đó trước).

## 6. Bàn – `/api` (QUAN_LY, CHU_CHUOI; QUAN_LY chỉ chi nhánh mình)

| Method | Endpoint                    | Ghi chú |
| ------ | --------------------------- | ------- |
| GET    | `/chi-nhanh/:id/ban`        | |
| POST   | `/chi-nhanh/:id/ban`        | `{ten_ban, dang_dung?}` → 201, `409 BAN_DA_TON_TAI` nếu trùng tên. |
| PATCH  | `/ban/:id`                  | `{ten_ban?, dang_dung?}` – `dang_dung=false` là **tắt bàn** (khách không quét QR được). |
| POST   | `/ban/:id/doi-qr`           | Sinh mã QR mới, mã cũ hết hiệu lực. |
| DELETE | `/ban/:id` → 204            | Mới: `409 BAN_DA_CO_DON` nếu bàn đã từng có đơn (hãy tắt bàn). |

## 7. Đơn hàng (đã có từ trước, app Admin dùng)

`GET /api/don-hang` trả **object** `{don_hang:[…], tong, limit, offset}` (không phải mảng); thêm `?chi_tiet=1` để mỗi đơn kèm đủ `chi_tiet` (tuỳ chọn, topping, ghi chú món) – app Admin dùng để hiện đơn trên màn Đơn hàng, mặc định vẫn trả `mon` rút gọn;
`GET /api/don-hang/:id` trả chi tiết; `PATCH /api/don-hang/:id/trang-thai` body `{trang_thai, ly_do_huy?}`.

Trạng thái đơn: `CHO_PHA → DANG_PHA → HOAN_TAT`, hoặc `HUY` (bắt buộc `ly_do_huy`).

Quyền xem và đổi trạng thái đơn theo vai trò (chi nhánh khác → `403 FORBIDDEN`; luồng vẫn là `CHO_PHA → DANG_PHA → HOAN_TAT`, `CHO_PHA|DANG_PHA → HUY`):

| Vai trò   | Xem đơn                       | Được chuyển sang                          |
| --------- | ----------------------------- | ----------------------------------------- |
| CHU_CHUOI | mọi chi nhánh                 | `DANG_PHA`, `HOAN_TAT`, `HUY`             |
| QUAN_LY   | chi nhánh mình                | `DANG_PHA`, `HOAN_TAT`, `HUY`             |
| PHA_CHE   | chi nhánh mình                | `DANG_PHA`, `HOAN_TAT` (không được hủy)   |
| PHUC_VU   | chi nhánh mình                | `HOAN_TAT`, `HUY` (không được nhận pha)   |

Chuyển sang trạng thái vai trò không được phép → `403 FORBIDDEN`. `HUY` luôn cần `ly_do_huy`.

### Nâng cấp CSDL đã có dữ liệu

Thêm vai trò PHUC_VU, PHA_CHE cần sửa ràng buộc của bảng `nguoi_dung`. Với CSDL **mới** chạy `npm run db:reset` (xóa sạch dữ liệu, chỉ dùng trên máy local). Với CSDL **đã có dữ liệu** (ví dụ Supabase) chạy một lần, không mất dữ liệu:

```
cd backend
node scripts/run-sql.js db/migrations/2026-12-13-them-vai-tro-phuc-vu-pha-che.sql
```

Dữ liệu mẫu mới (mật khẩu `123456`): `0900000021` Phục vụ CN1, `0900000022` Pha chế CN1, `0900000023` Phục vụ CN2, `0900000024` Pha chế CN2.

## 8. Đổi mật khẩu – `POST /api/auth/doi-mat-khau` (mọi vai trò đã đăng nhập)

Body `{mat_khau_cu, mat_khau_moi}` → `200 {"da_doi": true}`. Mật khẩu mới 6–72 ký tự và phải khác mật khẩu cũ.
Lỗi: `400 VALIDATION`, `400 MAT_KHAU_CU_SAI` (cố ý trả 400 thay vì 401 để app không tự đăng xuất). Token đang dùng vẫn hợp lệ sau khi đổi.
Dùng cho nhân viên vừa được cấp mật khẩu tạm (mục 4: đặt lại mật khẩu).

## 9. Báo hết hàng – `PATCH /api/mon/:id/chi-nhanh/:cnid/het-hang`

Body `{het_hang: boolean}` → `200` bản ghi `mon_chi_nhanh` (giá giữ nguyên). Vai trò: CHU_CHUOI, QUAN_LY, PHUC_VU, PHA_CHE; ba vai trò sau chỉ được dùng cho chi nhánh của mình (khác → `403 FORBIDDEN`).
`404 NOT_FOUND` nếu món chưa có giá ở chi nhánh đó. Khác với `PUT /api/mon/:id/chi-nhanh/:cnid` (chỉ QUAN_LY, CHU_CHUOI) vì endpoint này **không** sửa được giá.

Ghi chú: `GET /api/mon?chi_nhanh_id=&nhom_mon_id=&dang_ban=&q=` đã sửa lỗi đánh số tham số SQL khi ghép `chi_nhanh_id` với các bộ lọc còn lại.

