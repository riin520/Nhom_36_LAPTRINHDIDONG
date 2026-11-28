# Đề tài: Hệ thống quản lý bãi giữ xe thông minh

**Môn:** INT4211 — Lập trình trên các thiết bị di động · **Nhóm:** `<MA_NHOM>` · **4 thành viên**
**Phạm vi:** chuỗi 3–10 bãi giữ xe tại TP.HCM
**Tài liệu này gộp đủ 4 phần:** use case → CSDL → nghiệp vụ transaction → phân công & kế hoạch.

---

## 0. Tóm tắt

| Hạng mục | Nội dung |
|----------|----------|
| App Admin | Android (Java + XML), Retrofit — dành cho quản lý bãi: sơ đồ chỗ trống, xe vào/ra, thu phí, mở ca – chốt ca, bảng giá, vé tháng, báo cáo |
| App Client | Flutter (Dart) — dành cho tài xế: tìm bãi còn chỗ, xem giá, đặt chỗ trước, quét QR vào/ra, thanh toán, vé tháng, lịch sử, đánh giá |
| Backend | Node.js 20 + Express 4, JWT + bcrypt, SQL thuần với `pg`, deploy Render |
| CSDL | PostgreSQL trên Supabase — **14 bảng, 32 khoá ngoại** |
| Vai trò | `CHU_BAI` (mọi bãi), `QUAN_LY` (một bãi), `KHACH` (tài xế) |

**Điểm nhấn kỹ thuật (quan trọng nhất khi bảo vệ):**
> **Phí gửi xe do server tính, dùng đồng hồ của server.** Client chỉ gửi *hành động* (vào / ra / đặt chỗ), không bao giờ gửi *thời gian* hay *số tiền*. Sửa giờ trên điện thoại hoặc sửa `phi_gui` trong request **không** làm thay đổi số tiền phải trả. Mọi request có field `gio_ra`, `phut_do`, `phi_gui` đều bị bỏ qua và tính lại từ `now()`.

**Vì sao gọi là "thông minh":** QR tự phục vụ ở cổng và ô đỗ, chỗ trống cập nhật theo thời gian thực, đặt chỗ trước giữ ô 15 phút, tính phí tự động theo khung giờ và loại xe, vé tháng nhận diện theo biển số. **Không** dùng camera nhận diện biển số hay cảm biến IoT — xem mục 7.

---

## 1. Tác nhân và use case

### 1.1. Tác nhân

| Tác nhân | Mô tả | Quyền |
|----------|-------|-------|
| **Khách vãng lai** | Tài xế chưa đăng nhập | Tìm bãi, xem chỗ trống, xem bảng giá, xem đánh giá |
| **Khách** | Tài xế đã đăng ký | *Kế thừa Khách vãng lai* + đặt chỗ, vào/ra bằng QR, thanh toán, vé tháng, lịch sử, đánh giá |
| **Quản lý bãi** | Nhân viên/quản lý trực một bãi | Toàn bộ nghiệp vụ **trong bãi mình**: ô đỗ, xe vào/ra, thu phí, ca trực, báo cáo bãi, duyệt vé tháng |
| **Chủ bãi** | Chủ chuỗi bãi | *Kế thừa Quản lý bãi* + mọi bãi, bảng giá toàn chuỗi, khuyến mãi, nhân viên, so sánh báo cáo |
| **Hệ thống (server)** | Tác nhân phụ | Tính phí, tự đóng phiên quá hạn, cộng doanh thu ca |

Kế thừa: `Khách ──▷ Khách vãng lai`, `Chủ bãi ──▷ Quản lý bãi`.

### 1.2. Sơ đồ use case (PlantUML)

```plantuml
@startuml
left to right direction
skinparam shadowing false
skinparam packageStyle rectangle
skinparam nodesep 20
skinparam ranksep 38
skinparam usecase {
  BackgroundColor #F4F7FB
  BorderColor #3D6BA6
  FontSize 12
}

actor "Khách vãng lai" as Guest
actor "Khách (tài xế)" as Cust
actor "Quản lý bãi" as Mgr
actor "Chủ bãi" as Owner
actor "Hệ thống\n(server)" as Sys

Cust --|> Guest
Owner --|> Mgr

package "Xác thực" {
  usecase "Đăng nhập" as UC_Login
  usecase "Đăng ký tài xế" as UC_Register
  usecase "Đăng xuất" as UC_Logout
}

package "Bãi đỗ & chỗ trống" {
  usecase "Tìm bãi & xem chỗ trống" as UC_TimBai
  usecase "Xem chi tiết bãi & bảng giá" as UC_ChiTietBai
  usecase "Cấu hình bãi / khu vực / ô đỗ" as UC_QLOBai
  usecase "Xem sơ đồ chỗ trống realtime" as UC_SoDo
  usecase "Khoá / mở ô đỗ" as UC_KhoaO
}

package "Xe vào - ra" {
  usecase "Xe vào bãi (check-in)" as UC_CheckIn
  usecase "Xe ra & tính phí (check-out)" as UC_CheckOut
  usecase "Tính phí gửi xe (server)" as UC_TinhPhi
  usecase "Kiểm tra vé tháng" as UC_KiemTraVe
  usecase "Quét QR tự phục vụ" as UC_QuetQR
  usecase "Mở barie thủ công" as UC_MoBarie
  usecase "Xem phiên gửi đang hoạt động" as UC_PhienHienTai
}

package "Đặt chỗ trước" {
  usecase "Đặt chỗ trước" as UC_DatCho
  usecase "Giữ ô đỗ 15 phút" as UC_GiuO
  usecase "Huỷ đặt chỗ" as UC_HuyDatCho
  usecase "Xác nhận khách đến" as UC_XacNhanDen
}

package "Thanh toán" {
  usecase "Thanh toán phí gửi xe" as UC_ThanhToan
  usecase "Xem hoá đơn & lịch sử" as UC_HoaDon
  usecase "Đối soát thanh toán ca" as UC_DoiSoat
}

package "Vé tháng" {
  usecase "Đăng ký vé tháng" as UC_DangKyVe
  usecase "Gia hạn vé tháng" as UC_GiaHanVe
  usecase "Duyệt / kích hoạt vé" as UC_DuyetVe
}

package "Ca trực" {
  usecase "Mở ca" as UC_MoCa
  usecase "Chốt ca" as UC_ChotCa
  usecase "Đối chiếu tiền mặt\n& chuyển khoản" as UC_DoiChieu
  usecase "Xem lịch sử ca" as UC_LichSuCa
}

package "Báo cáo" {
  usecase "Doanh thu ngày / tuần / bãi" as UC_BCDoanhThu
  usecase "Tỉ lệ lấp đầy theo giờ" as UC_BCLapDay
  usecase "Khung giờ cao điểm" as UC_BCGioCaoDiem
  usecase "Doanh thu theo loại xe" as UC_BCLoaiXe
}

package "Khuyến mãi" {
  usecase "Quản lý mã giảm giá" as UC_QLKhuyenMai
  usecase "Áp mã giảm giá" as UC_ApMa
}

package "Nhân viên" {
  usecase "Quản lý nhân viên" as UC_QLNhanVien
  usecase "Phân quyền" as UC_PhanQuyen
  usecase "Xem số ca đã trực" as UC_SoCa
}

package "Đánh giá" {
  usecase "Đánh giá bãi" as UC_DanhGia
  usecase "Xem đánh giá" as UC_XemDanhGia
}

Guest --> UC_TimBai
Guest --> UC_Login
Guest --> UC_Register

Cust --> UC_Logout
Cust --> UC_DatCho
Cust --> UC_QuetQR
Cust --> UC_PhienHienTai
Cust --> UC_ThanhToan
Cust --> UC_HoaDon
Cust --> UC_DangKyVe
Cust --> UC_DanhGia

Mgr --> UC_QLOBai
Mgr --> UC_SoDo
Mgr --> UC_KhoaO
Mgr --> UC_CheckIn
Mgr --> UC_CheckOut
Mgr --> UC_MoBarie
Mgr --> UC_XacNhanDen
Mgr --> UC_DoiSoat
Mgr --> UC_DuyetVe
Mgr --> UC_MoCa
Mgr --> UC_ChotCa
Mgr --> UC_LichSuCa
Mgr --> UC_BCDoanhThu
Mgr --> UC_BCLapDay
Mgr --> UC_BCGioCaoDiem
Mgr --> UC_BCLoaiXe

Owner --> UC_QLKhuyenMai
Owner --> UC_QLNhanVien
Owner --> UC_SoCa

Sys --> UC_TinhPhi
Sys --> UC_GiuO
Sys --> UC_KiemTraVe

UC_CheckIn ..> UC_KiemTraVe : <<include>>
UC_CheckOut ..> UC_TinhPhi : <<include>>
UC_CheckOut ..> UC_KiemTraVe : <<include>>
UC_CheckOut ..> UC_ThanhToan : <<include>>
UC_QuetQR ..> UC_CheckIn : <<extend>>
UC_QuetQR ..> UC_CheckOut : <<extend>>
UC_MoBarie .> UC_CheckIn : <<extend>>
UC_MoBarie .> UC_CheckOut : <<extend>>
UC_ChiTietBai .> UC_TimBai : <<extend>>
UC_XemDanhGia .> UC_ChiTietBai : <<extend>>
UC_SoDo ..> UC_PhienHienTai : <<include>>
UC_DatCho ..> UC_GiuO : <<include>>
UC_HuyDatCho .> UC_DatCho : <<extend>>
UC_XacNhanDen ..> UC_CheckIn : <<include>>
UC_GiaHanVe .> UC_DangKyVe : <<extend>>
UC_ApMa .> UC_ThanhToan : <<extend>>
UC_ChotCa ..> UC_DoiChieu : <<include>>
UC_QLNhanVien ..> UC_PhanQuyen : <<include>>

@enduml
```

### 1.3. Danh sách use case theo module

| Module | Use case | Tác nhân | Quan hệ |
|--------|----------|----------|---------|
| **Xác thực** | Đăng nhập / Đăng ký | Khách vãng lai | — |
| | Đăng xuất | Khách, Quản lý bãi* | — |
| **Bãi đỗ** | Tìm bãi & xem chỗ trống | Khách vãng lai* | bị extend bởi Xem chi tiết |
| | Xem chi tiết bãi & bảng giá | Khách vãng lai* | `extend` Tìm bãi |
| | Cấu hình bãi / khu vực / ô đỗ | Quản lý bãi* | — |
| | Xem sơ đồ chỗ trống realtime | Quản lý bãi* | `include` Xem phiên hiện tại |
| | Khoá / mở ô đỗ | Quản lý bãi* | — |
| **Xe vào – ra** | Xe vào bãi (check-in) | Quản lý bãi*, Khách | `include` Kiểm tra vé tháng |
| | Xe ra & tính phí | Quản lý bãi*, Khách | `include` Tính phí, Kiểm tra vé, Thanh toán |
| | Tính phí gửi xe | Hệ thống | được include |
| | Quét QR tự phục vụ | Khách | `extend` Check-in / Check-out |
| | Mở barie thủ công | Quản lý bãi* | `extend` Check-in / Check-out |
| | Xem phiên gửi đang hoạt động | Khách | — |
| **Đặt chỗ** | Đặt chỗ trước | Khách | `include` Giữ ô 15 phút |
| | Huỷ đặt chỗ | Khách | `extend` Đặt chỗ |
| | Xác nhận khách đến | Quản lý bãi* | `include` Check-in |
| **Thanh toán** | Thanh toán phí gửi xe | Khách, Quản lý bãi* | bị extend bởi Áp mã |
| | Xem hoá đơn & lịch sử | Khách | — |
| | Đối soát thanh toán ca | Quản lý bãi* | — |
| **Vé tháng** | Đăng ký vé tháng | Khách | bị extend bởi Gia hạn |
| | Gia hạn vé tháng | Khách | `extend` Đăng ký |
| | Duyệt / kích hoạt vé | Quản lý bãi* | — |
| **Ca trực** | Mở ca | Quản lý bãi* | — |
| | Chốt ca | Quản lý bãi* | `include` Đối chiếu tiền |
| **Báo cáo** | Doanh thu / Tỉ lệ lấp đầy / Giờ cao điểm / Theo loại xe | Quản lý bãi* | — |
| **Khuyến mãi** | Quản lý mã giảm giá | Chủ bãi | — |
| | Áp mã giảm giá | Khách | `extend` Thanh toán |
| **Nhân viên** | Quản lý nhân viên | Chủ bãi | `include` Phân quyền |
| **Đánh giá** | Đánh giá bãi | Khách | — |
| | Xem đánh giá | Khách vãng lai* | `extend` Xem chi tiết bãi |

`*` = tác nhân kế thừa cũng thực hiện được.

---

## 2. Đặc tả 6 use case chính

### UC-01 · Xe vào bãi (check-in)

| | |
|---|---|
| **Tác nhân** | Quản lý bãi (tại cổng), Khách (tự phục vụ qua QR) |
| **Trước** | Bãi đang hoạt động, có ca đang trực, còn ô trống đúng loại xe |
| **Kết quả** | `phien_do` trạng thái `DANG_DO`, ô đỗ chuyển `DANG_DO`, ghi 1 dòng `su_kien_barie` |

**Luồng chính**
1. Xe đến cổng. Nhân viên quét mã QR ô đỗ (hoặc quét QR cổng rồi chọn ô), hoặc khách tự quét QR tại ô.
2. App gửi `POST /api/phien-do {bai_do_id, vi_tri_do_id, bien_so, loai_xe_id, khach_id?, dat_cho_id?}`.
3. Server kiểm tra: bãi đang hoạt động, có ca `DANG_TRUC`, ô thuộc bãi và trạng thái `TRONG`.
4. Server kiểm tra vé tháng theo `(bai_do_id, bien_so)` — chỉ để đánh dấu `mien_phi`, chưa tính tiền.
5. Server giữ ô bằng `UPDATE vi_tri_do SET trang_thai='DANG_DO' WHERE id=$1 AND trang_thai='TRONG' RETURNING id`.
6. Server tạo `phien_do` với **`gio_vao = now()` của server**, gắn `ca_vao_id`, `bang_gia_id` đang hiệu lực.
7. Trả `ma_phien` về app; nhân viên bấm mở barie, app ghi `su_kien_barie` (hướng vào).

**Ngoại lệ**
- 3a. Không còn ca trực → `409 CHUA_MO_CA`.
- 3b. Ô đã có xe (2 nhân viên bấm cùng lúc) → bước 5 trả 0 dòng → `409 O_DA_CO_XE`, không tạo phiên trùng.
- 3c. Biển số đã có phiên `DANG_DO` ở bãi này → `409 XE_DANG_TRONG_BAI` (chống ghi trùng lượt vào).
- 6a. Request có gửi `gio_vao` → **bỏ qua**, luôn dùng `now()`.

### UC-02 · Xe ra & tính phí (check-out)

| | |
|---|---|
| **Tác nhân** | Quản lý bãi, Khách (tự thanh toán trên app) |
| **Trước** | Có `phien_do` trạng thái `DANG_DO` |
| **Kết quả** | Phí do server tính, `thanh_toan` ghi nhận, ô trả về `TRONG`, phiên `DA_RA` |

**Luồng chính**
1. Khách quét QR cổng ra, hoặc nhân viên nhập/quét `ma_phien`.
2. App gọi `POST /api/phien-do/:id/check-out`.
3. Server khóa phiên (`SELECT ... FOR UPDATE`), lấy `gio_vao` **trong DB**.
4. Server kiểm tra vé tháng còn hiệu lực → nếu có, phí = 0.
5. Server tính phí theo bảng giá đã gắn với phiên (xem công thức mục 4.3).
6. Server trả về `{phut_do, phi_gui, thanh_tien}` để app hiển thị. Khách chọn phương thức và bấm xác nhận.
7. Server tạo `thanh_toan` (`DA_THANH_TOAN` nếu tiền mặt, `CHO_THANH_TOAN` nếu chuyển khoản), ghi `gio_ra = now()`, `phien_do.trang_thai='DA_RA'`, ô về `TRONG`, ghi `su_kien_barie` hướng ra.
8. Doanh thu ca được cộng dồn khi chốt ca (không cộng trực tiếp vào `ca_truc`).

**Ngoại lệ**
- 3a. Phiên đã `DA_RA` → `409 PHIEN_DA_KET_THUC`.
- 5a. Không tìm thấy bảng giá hiệu lực → `500 BANG_GIA_KHONG_CO`, không cho ra (tránh thất thu).
- 7a. Mất mạng sau khi bấm xác nhận → app gửi lại với cùng `ma_client`; UNIQUE trên `thanh_toan.ma_client` trả lại giao dịch cũ, không thu tiền 2 lần.
- 2a. Request có gửi `gio_ra`, `phut_do`, `phi_gui` → **bỏ qua hoàn toàn**.

### UC-03 · Đặt chỗ trước

| | |
|---|---|
| **Tác nhân** | Khách |
| **Trước** | Đã đăng nhập, bãi còn ô trống đúng loại xe |
| **Kết quả** | `dat_cho` trạng thái `DA_XAC_NHAN`, ô bị **giữ 15 phút** |

1. Khách chọn bãi, loại xe, thời gian dự kiến đến (trong vòng 2 giờ tới).
2. Server tìm ô trống phù hợp, kiểm tra sức chứa còn lại.
3. Server tạo `dat_cho` với `het_han_luc = now() + interval '15 minutes'`, sinh `ma_dat` 8 ký tự.
4. Trả `ma_dat` + QR để khách quét khi đến.
5. Khách đến trong 15 phút → nhân viên bấm "Xác nhận khách đến" → chuyển thành `phien_do` (`include` check-in), `dat_cho.trang_thai='DA_SU_DUNG'`.

**Ngoại lệ**
- 3a. Không còn ô trống → `409 HET_CHO`.
- 5a. Quá `het_han_luc` → job của server chuyển `HET_HAN`, ô được nhả; khách đến muộn phải xếp hàng như khách thường.
- 2a. Khách đã có 1 đặt chỗ chưa dùng → `409 DA_CO_DAT_CHO` (mỗi khách 1 lượt, chống giữ ô ảo).

### UC-04 · Chốt ca trực

| | |
|---|---|
| **Tác nhân** | Quản lý bãi |
| **Trước** | Bãi có đúng **một** ca `DANG_TRUC` của người này; không còn phiên `DANG_DO` chưa thu tiền |
| **Kết quả** | Ca `DA_DONG`, lưu doanh thu + chênh lệch, **không sửa được nữa** |

1. Mở màn chốt ca, gọi `GET /api/ca-truc/hien-tai`.
2. Server tính từ DB:

```
doanh_thu_ca     = SUM(so_tien) thanh_toan DA_THANH_TOAN trong ca
tien_mat_ky_vong = tien_dau_ca + SUM(so_tien) thanh_toan TIEN_MAT trong ca
chuyen_khoan     = SUM(so_tien) thanh_toan CHUYEN_KHOAN trong ca
```
3. Nhân viên nhập **tiền mặt thực tế trong két** + **chuyển khoản thực tế**.
4. Server tính `tien_chenh_lech = tien_mat_thuc_te - tien_mat_ky_vong`, lưu ca, `trang_thai='DA_DONG'`, `dong_luc=now()`.
5. App hiện biên bản chốt ca để in/chụp ảnh.

**Ngoại lệ**
- 1a. Còn xe `DANG_DO` trong bãi → `409 CON_XE_CHUA_RA` kèm danh sách biển số (bắt buộc xử lý trước, nếu không doanh thu ca bị thiếu).
- 2a. Thanh toán chuyển khoản `CHO_THANH_TOAN` chưa xác nhận → cảnh báo, không tính vào doanh thu ca.
- 4a. Chênh lệch ≠ 0 vẫn chốt nhưng hiện cảnh báo đỏ.
- Ca đã đóng → mọi request sửa bị từ chối `409 CA_DA_DONG`.

### UC-05 · Cấu hình bảng giá theo bãi & loại xe

| | |
|---|---|
| **Tác nhân** | Chủ bãi (mọi bãi), Quản lý bãi (bãi mình — chỉ xem) |
| **Trước** | Đã đăng nhập |
| **Kết quả** | `bang_gia` mới có hiệu lực từ thời điểm `ap_dung_tu`; phiên đang gửi **giữ giá cũ** |

1. Chọn bãi → loại xe → "Thêm bảng giá".
2. Nhập: phút miễn phí, giá giờ đầu, giá mỗi giờ tiếp, giá trần theo ngày, thời điểm áp dụng.
3. App gọi `POST /api/bang-gia`.
4. Server kiểm tra quyền (QUAN_LY chỉ xem, CHU_BAI mới được tạo/sửa), kiểm tra số nguyên ≥ 0 và `gia_gio_dau ≤ gia_moi_gio × 24`.
5. Server đóng bảng giá cũ (`ap_dung_den = now()`), chèn bảng giá mới.
6. Phiên đã tạo trước đó vẫn giữ `bang_gia_id` cũ → ra chuồng vẫn tính theo giá lúc vào.

**Ngoại lệ**
- 5a. Đóng bảng giá cũ làm `ap_dung_den < ap_dung_tu` → `400`.
- 5b. Hai bảng giá chồng lấn cùng lúc cho một `(bãi, loại xe)` → chặn bằng `EXCLUDE` constraint / kiểm tra trong transaction.

### UC-06 · Đăng ký vé tháng

| | |
|---|---|
| **Tác nhân** | Khách |
| **Trước** | Đã đăng nhập, đã có ít nhất 1 phiên gửi đã hoàn tất tại bãi |
| **Kết quả** | `ve_thang` trạng thái `CHO_DUYET`; sau khi quản lý duyệt → `DANG_HIEU_LUC` |

1. Khách chọn bãi + loại xe, nhập biển số, chọn số tháng (1 / 3 / 6).
2. Server tính giá vé = `gia_thang` của bảng giá × số tháng, trả về để hiển thị.
3. Khách xác nhận → server tạo `ve_thang` `CHO_DUYET` + `thanh_toan` (`ve_thang_id`).
4. Quản lý mở app, duyệt → `DANG_HIEU_LUC`, `tu_ngay = now()`, `den_ngay = now() + N months`.
5. Từ lúc này, mọi phiên có biển số + bãi trùng vé đều được `mien_phi = TRUE` khi check-out.

**Ngoại lệ**
- 3a. Biển số đã có vé `DANG_HIEU_LUC` tại bãi → `409 DA_CO_VE`.
- 4a. Quản lý từ chối → `DA_HUY`, tạo hoàn tiền **thủ công** (không có cổng thanh toán thật).
- Vé hết hạn giữa phiên → tính phí theo giá thường cho **toàn bộ** phiên (quy ước đơn giản, ghi trong báo cáo).

---

## 3. Thiết kế CSDL

### 3.1. ERD (Mermaid)

```mermaid
erDiagram
    BAI_DO ||--o{ NGUOI_DUNG : "nhân viên thuộc"
    BAI_DO ||--o{ KHU_VUC : "có"
    BAI_DO ||--o{ BANG_GIA : "niêm yết"
    BAI_DO ||--o{ PHIEN_DO : "phát sinh"
    BAI_DO ||--o{ VE_THANG : "bán"
    BAI_DO ||--o{ KHUYEN_MAI : "áp dụng"
    BAI_DO ||--o{ DANH_GIA : "được đánh giá"
    BAI_DO ||--o{ SU_KIEN_BARIE : "ghi nhận"
    BAI_DO ||--o{ CA_TRUC : "mở ca"

    KHU_VUC ||--o{ VI_TRI_DO : "gồm"
    LOAI_XE ||--o{ KHU_VUC : "phục vụ"
    LOAI_XE ||--o{ BANG_GIA : "định giá"
    LOAI_XE ||--o{ PHIEN_DO : "phân loại"
    LOAI_XE ||--o{ VE_THANG : "áp dụng"

    VI_TRI_DO ||--o{ PHIEN_DO : "chứa xe"
    VI_TRI_DO ||--o{ DAT_CHO : "được giữ"

    NGUOI_DUNG ||--o{ PHIEN_DO : "khách gửi"
    NGUOI_DUNG ||--o{ DAT_CHO : "đặt"
    NGUOI_DUNG ||--o{ VE_THANG : "sở hữu"
    NGUOI_DUNG ||--o{ DANH_GIA : "viết"
    NGUOI_DUNG ||--o{ CA_TRUC : "trực"
    NGUOI_DUNG ||--o{ SU_KIEN_BARIE : "thao tác"

    PHIEN_DO ||--o{ THANH_TOAN : "thu tiền"
    VE_THANG ||--o{ THANH_TOAN : "thu tiền"
    CA_TRUC ||--o{ THANH_TOAN : "ghi nhận"
    PHIEN_DO ||--o{ DANH_GIA : "sinh ra"
    PHIEN_DO ||--o{ SU_KIEN_BARIE : "gắn với"
    BANG_GIA ||--o{ PHIEN_DO : "áp giá"

    BAI_DO {
        bigint id PK
        varchar ten UK
        varchar dia_chi
        varchar quan
        numeric vi_do
        numeric kinh_do
        time gio_mo
        time gio_dong
        boolean dang_hoat_dong
    }

    NGUOI_DUNG {
        bigint id PK
        varchar ho_ten
        varchar sdt UK
        varchar email UK
        varchar mat_khau_hash
        varchar vai_tro "CHU_BAI / QUAN_LY / KHACH"
        bigint bai_do_id FK
        boolean bi_khoa
        timestamptz tao_luc
    }

    LOAI_XE {
        bigint id PK
        varchar ten UK
        varchar ky_hieu
    }

    KHU_VUC {
        bigint id PK
        bigint bai_do_id FK
        bigint loai_xe_id FK
        varchar ten
        smallint tang
        smallint suc_chua
        boolean dang_hoat_dong
    }

    VI_TRI_DO {
        bigint id PK
        bigint khu_vuc_id FK
        varchar ma_o UK
        varchar ma_qr UK
        varchar trang_thai "TRONG / DANG_DO / KHOA"
        timestamptz tao_luc
    }

    BANG_GIA {
        bigint id PK
        bigint bai_do_id FK
        bigint loai_xe_id FK
        varchar ten
        smallint phut_mien_phi
        bigint gia_gio_dau
        bigint gia_moi_gio
        bigint gia_theo_ngay
        bigint gia_thang
        timestamptz ap_dung_tu
        timestamptz ap_dung_den
        boolean dang_bat
    }

    PHIEN_DO {
        bigint id PK
        varchar ma_phien UK
        bigint bai_do_id FK
        bigint vi_tri_do_id FK
        bigint loai_xe_id FK
        bigint bang_gia_id FK
        bigint khach_id FK
        varchar bien_so
        timestamptz gio_vao
        timestamptz gio_ra
        bigint phut_do
        bigint phi_gui
        bigint tien_giam
        bigint thanh_tien
        boolean mien_phi
        varchar trang_thai "DANG_DO / DA_RA / HUY"
        bigint ca_vao_id FK
        bigint ca_ra_id FK
        uuid ma_client UK
    }

    DAT_CHO {
        bigint id PK
        varchar ma_dat UK
        bigint khach_id FK
        bigint bai_do_id FK
        bigint loai_xe_id FK
        bigint vi_tri_do_id FK
        varchar bien_so
        timestamptz thoi_gian_den
        timestamptz het_han_luc
        varchar trang_thai
    }

    VE_THANG {
        bigint id PK
        bigint khach_id FK
        bigint bai_do_id FK
        bigint loai_xe_id FK
        varchar bien_so
        date tu_ngay
        date den_ngay
        bigint gia
        varchar trang_thai
    }

    THANH_TOAN {
        bigint id PK
        varchar ma_giao_dich UK
        bigint phien_do_id FK
        bigint ve_thang_id FK
        bigint ca_truc_id FK
        bigint so_tien
        varchar phuong_thuc "TIEN_MAT / CHUYEN_KHOAN / VI_DIEN_TU"
        varchar trang_thai
        uuid ma_client UK
        timestamptz tao_luc
    }

    CA_TRUC {
        bigint id PK
        bigint bai_do_id FK
        bigint nguoi_dung_id FK
        bigint tien_dau_ca
        timestamptz mo_luc
        timestamptz dong_luc
        bigint doanh_thu_ca
        bigint tien_mat_ky_vong
        bigint tien_mat_thuc_te
        bigint tien_ck_thuc_te
        bigint tien_chenh_lech
        varchar trang_thai "DANG_TRUC / DA_DONG"
    }

    KHUYEN_MAI {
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
        bigint bai_do_id FK
        boolean dang_bat
    }

    DANH_GIA {
        bigint id PK
        bigint phien_do_id FK
        bigint khach_id FK
        bigint bai_do_id FK
        smallint so_sao
        varchar nhan_xet
        timestamptz tao_luc
    }

    SU_KIEN_BARIE {
        bigint id PK
        bigint bai_do_id FK
        bigint phien_do_id FK
        bigint nguoi_dung_id FK
        boolean huong_vao
        varchar hinh_thuc
        boolean ket_qua
        varchar ghi_chu
        timestamptz tao_luc
    }
```

### 3.2. Mô tả bảng

| # | Bảng | Vai trò | Ràng buộc đáng chú ý |
|---|------|---------|----------------------|
| 1 | `bai_do` | 3–10 bãi trong chuỗi | `ten` UNIQUE, `gio_dong > gio_mo` |
| 2 | `nguoi_dung` | 3 vai trò | `vai_tro IN (CHU_BAI, QUAN_LY, KHACH)`; `QUAN_LY` **bắt buộc** có `bai_do_id`, `CHU_BAI`/`KHACH` **bắt buộc** NULL; `mat_khau_hash` là bcrypt |
| 3 | `loai_xe` | Xe đạp / xe máy / ô tô | `ten` UNIQUE |
| 4 | `khu_vuc` | Tầng / khu trong bãi | FK bãi + loại xe; `suc_chua > 0` |
| 5 | `vi_tri_do` | Ô đỗ cụ thể | `ma_qr` UNIQUE, sinh bằng `gen_random_bytes(16)`; `trang_thai IN (TRONG, DANG_DO, KHOA)` |
| 6 | `bang_gia` | Giá theo bãi + loại xe + thời kỳ | `gia_gio_dau <= gia_moi_gio * 24`; không chồng lấn thời gian |
| 7 | `ca_truc` | Mở ca / chốt ca | mỗi bãi **1 ca mở** (partial unique index); `tien_chenh_lech` cho phép âm |
| 8 | `phien_do` | **Phiên gửi xe** | `thanh_tien = phi_gui - tien_giam`; `gio_ra >= gio_vao`; `ma_client` UNIQUE |
| 9 | `dat_cho` | Giữ ô trước | `het_han_luc > thoi_gian_den`; mỗi khách tối đa 1 đặt chỗ chưa dùng |
| 10 | `ve_thang` | Vé tháng theo biển số | `den_ngay > tu_ngay`; UNIQUE `(bai_do_id, bien_so)` khi `DANG_HIEU_LUC` |
| 11 | `thanh_toan` | Giao dịch thu tiền | đúng **một** trong `phien_do_id` / `ve_thang_id`; `so_tien >= 0` |
| 12 | `khuyen_mai` | Mã giảm giá | `da_dung <= so_luot_toi_da`; % ≤ 100 |
| 13 | `danh_gia` | 1–5 sao | UNIQUE `phien_do_id` — mỗi lượt gửi 1 đánh giá |
| 14 | `su_kien_barie` | Nhật ký mở cổng | `hinh_thuc IN (QR, THE_TU_DONG, THU_CONG, BIEN_SO)` |

**Quy ước tiền:** mọi cột tiền là `BIGINT`, đơn vị **đồng**. Toạ độ bãi dùng `NUMERIC(10,6)`.

### 3.3. DDL

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. BÃI ĐỖ
CREATE TABLE bai_do (
    id             BIGSERIAL    PRIMARY KEY,
    ten            VARCHAR(100) NOT NULL UNIQUE,
    dia_chi        VARCHAR(255) NOT NULL,
    quan           VARCHAR(50)  NOT NULL,
    sdt            VARCHAR(15),
    vi_do          NUMERIC(10,6),
    kinh_do        NUMERIC(10,6),
    gio_mo         TIME         NOT NULL DEFAULT '06:00',
    gio_dong       TIME         NOT NULL DEFAULT '23:00',
    dang_hoat_dong BOOLEAN      NOT NULL DEFAULT TRUE,
    tao_luc        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_bai_do_gio CHECK (gio_dong > gio_mo)
);

-- 2. NGƯỜI DÙNG
CREATE TABLE nguoi_dung (
    id            BIGSERIAL    PRIMARY KEY,
    ho_ten        VARCHAR(100) NOT NULL,
    sdt           VARCHAR(15)  NOT NULL UNIQUE,
    email         VARCHAR(120) UNIQUE,
    mat_khau_hash VARCHAR(72)  NOT NULL,
    vai_tro       VARCHAR(20)  NOT NULL,
    bai_do_id     BIGINT REFERENCES bai_do(id) ON DELETE RESTRICT,
    bi_khoa       BOOLEAN      NOT NULL DEFAULT FALSE,
    tao_luc       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_nd_vai_tro CHECK (vai_tro IN ('CHU_BAI','QUAN_LY','KHACH')),
    CONSTRAINT ck_nd_quan_ly_co_bai CHECK (vai_tro <> 'QUAN_LY' OR bai_do_id IS NOT NULL),
    CONSTRAINT ck_nd_khac_khong_bai CHECK (vai_tro NOT IN ('CHU_BAI','KHACH') OR bai_do_id IS NULL),
    CONSTRAINT ck_nd_sdt CHECK (sdt ~ '^0[0-9]{9,10}$')
);
CREATE INDEX idx_nd_bai_do ON nguoi_dung (bai_do_id);

-- 3. LOẠI XE
CREATE TABLE loai_xe (
    id      BIGSERIAL   PRIMARY KEY,
    ten     VARCHAR(40) NOT NULL UNIQUE,
    ky_hieu VARCHAR(10)
);

-- 4. KHU VỰC
CREATE TABLE khu_vuc (
    id             BIGSERIAL   PRIMARY KEY,
    bai_do_id      BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE CASCADE,
    loai_xe_id     BIGINT      NOT NULL REFERENCES loai_xe(id) ON DELETE RESTRICT,
    ten            VARCHAR(50) NOT NULL,
    tang           SMALLINT    NOT NULL DEFAULT 1,
    suc_chua       SMALLINT    NOT NULL,
    dang_hoat_dong BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_khu_vuc UNIQUE (bai_do_id, ten),
    CONSTRAINT ck_khu_vuc_suc_chua CHECK (suc_chua > 0)
);
CREATE INDEX idx_khu_vuc_bai_do ON khu_vuc (bai_do_id);

-- 5. VỊ TRÍ ĐỖ (Ô ĐỖ)
CREATE TABLE vi_tri_do (
    id          BIGSERIAL   PRIMARY KEY,
    khu_vuc_id  BIGINT      NOT NULL REFERENCES khu_vuc(id) ON DELETE CASCADE,
    ma_o        VARCHAR(20) NOT NULL,
    ma_qr       VARCHAR(64) NOT NULL UNIQUE
                DEFAULT encode(gen_random_bytes(16), 'hex'),
    trang_thai  VARCHAR(10) NOT NULL DEFAULT 'TRONG',
    tao_luc     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_vi_tri_do UNIQUE (khu_vuc_id, ma_o),
    CONSTRAINT ck_vi_tri_do_trang_thai
        CHECK (trang_thai IN ('TRONG','DANG_DO','KHOA')),
    CONSTRAINT ck_vi_tri_do_qr CHECK (char_length(ma_qr) >= 16)
);
CREATE INDEX idx_vi_tri_do_khu_vuc ON vi_tri_do (khu_vuc_id, trang_thai);

-- 6. BẢNG GIÁ
CREATE TABLE bang_gia (
    id            BIGSERIAL   PRIMARY KEY,
    bai_do_id     BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE CASCADE,
    loai_xe_id    BIGINT      NOT NULL REFERENCES loai_xe(id) ON DELETE RESTRICT,
    ten           VARCHAR(80) NOT NULL,
    phut_mien_phi SMALLINT    NOT NULL DEFAULT 15,
    gia_gio_dau   BIGINT      NOT NULL,
    gia_moi_gio   BIGINT      NOT NULL,
    gia_theo_ngay BIGINT      NOT NULL,
    gia_thang     BIGINT      NOT NULL DEFAULT 0,
    ap_dung_tu    TIMESTAMPTZ NOT NULL DEFAULT now(),
    ap_dung_den   TIMESTAMPTZ,
    dang_bat      BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_bang_gia_tien CHECK (
        phut_mien_phi >= 0 AND gia_gio_dau >= 0 AND gia_moi_gio >= 0
        AND gia_theo_ngay >= 0 AND gia_thang >= 0
        AND gia_gio_dau <= gia_moi_gio * 24),
    CONSTRAINT ck_bang_gia_thoi_gian
        CHECK (ap_dung_den IS NULL OR ap_dung_den > ap_dung_tu)
);
CREATE INDEX idx_bang_gia_bai_do ON bang_gia (bai_do_id, loai_xe_id, ap_dung_tu DESC);

-- 7. CA TRỰC
CREATE TABLE ca_truc (
    id               BIGSERIAL   PRIMARY KEY,
    bai_do_id        BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE RESTRICT,
    nguoi_dung_id    BIGINT      NOT NULL REFERENCES nguoi_dung(id) ON DELETE RESTRICT,
    tien_dau_ca      BIGINT      NOT NULL DEFAULT 0,
    mo_luc           TIMESTAMPTZ NOT NULL DEFAULT now(),
    dong_luc         TIMESTAMPTZ,
    doanh_thu_ca     BIGINT,
    tien_mat_ky_vong BIGINT,
    tien_mat_thuc_te BIGINT,
    tien_ck_thuc_te  BIGINT,
    tien_chenh_lech  BIGINT,
    trang_thai       VARCHAR(10) NOT NULL DEFAULT 'DANG_TRUC',
    ghi_chu          TEXT,
    CONSTRAINT ck_ca_truc_tt CHECK (trang_thai IN ('DANG_TRUC','DA_DONG')),
    CONSTRAINT ck_ca_truc_tien CHECK (tien_dau_ca >= 0
        AND (tien_mat_thuc_te IS NULL OR tien_mat_thuc_te >= 0)
        AND (tien_ck_thuc_te  IS NULL OR tien_ck_thuc_te  >= 0)),
    CONSTRAINT ck_ca_truc_thoi_gian CHECK (dong_luc IS NULL OR dong_luc >= mo_luc)
);
CREATE UNIQUE INDEX ux_ca_truc_mo ON ca_truc (bai_do_id) WHERE trang_thai = 'DANG_TRUC';
CREATE INDEX idx_ca_truc_bai ON ca_truc (bai_do_id, mo_luc DESC);

-- 8. PHIÊN GỬI XE  ← bảng trung tâm
CREATE SEQUENCE seq_ma_phien START 1;
CREATE TABLE phien_do (
    id           BIGSERIAL   PRIMARY KEY,
    ma_phien     VARCHAR(20) NOT NULL UNIQUE
                 DEFAULT ('P' || to_char(now(),'YYMMDD')
                          || lpad(nextval('seq_ma_phien')::text, 4, '0')),
    ma_client    UUID        UNIQUE,
    bai_do_id    BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE RESTRICT,
    vi_tri_do_id BIGINT      NOT NULL REFERENCES vi_tri_do(id) ON DELETE RESTRICT,
    loai_xe_id   BIGINT      NOT NULL REFERENCES loai_xe(id) ON DELETE RESTRICT,
    bang_gia_id  BIGINT      NOT NULL REFERENCES bang_gia(id) ON DELETE RESTRICT,
    khach_id     BIGINT      REFERENCES nguoi_dung(id) ON DELETE SET NULL,
    bien_so      VARCHAR(15) NOT NULL,
    gio_vao      TIMESTAMPTZ NOT NULL DEFAULT now(),
    gio_ra       TIMESTAMPTZ,
    phut_do      BIGINT,
    phi_gui      BIGINT,
    tien_giam    BIGINT      NOT NULL DEFAULT 0,
    thanh_tien   BIGINT,
    mien_phi     BOOLEAN     NOT NULL DEFAULT FALSE,
    trang_thai   VARCHAR(10) NOT NULL DEFAULT 'DANG_DO',
    ca_vao_id    BIGINT      REFERENCES ca_truc(id) ON DELETE SET NULL,
    ca_ra_id     BIGINT      REFERENCES ca_truc(id) ON DELETE SET NULL,
    ghi_chu      VARCHAR(255),
    CONSTRAINT ck_phien_trang_thai CHECK (trang_thai IN ('DANG_DO','DA_RA','HUY')),
    CONSTRAINT ck_phien_thoi_gian CHECK (gio_ra IS NULL OR gio_ra >= gio_vao),
    CONSTRAINT ck_phien_tien CHECK (
        (phi_gui IS NULL OR phi_gui >= 0) AND tien_giam >= 0
        AND (thanh_tien IS NULL
             OR (thanh_tien = COALESCE(phi_gui,0) - tien_giam AND thanh_tien >= 0))),
    CONSTRAINT ck_phien_da_ra CHECK (trang_thai <> 'DA_RA' OR gio_ra IS NOT NULL),
    CONSTRAINT ck_phien_bien_so CHECK (char_length(bien_so) BETWEEN 5 AND 15)
);
CREATE INDEX idx_phien_do_bai_trang_thai ON phien_do (bai_do_id, trang_thai, gio_vao DESC);
CREATE INDEX idx_phien_do_khach ON phien_do (khach_id, gio_vao DESC) WHERE khach_id IS NOT NULL;
CREATE INDEX idx_phien_do_ca_vao ON phien_do (ca_vao_id) WHERE ca_vao_id IS NOT NULL;
CREATE INDEX idx_phien_do_ca_ra  ON phien_do (ca_ra_id)  WHERE ca_ra_id  IS NOT NULL;
-- mỗi biển số chỉ có 1 phiên đang gửi trong 1 bãi
CREATE UNIQUE INDEX ux_phien_dang_do
    ON phien_do (bai_do_id, bien_so) WHERE trang_thai = 'DANG_DO';

-- 9. ĐẶT CHỖ TRƯỚC
CREATE TABLE dat_cho (
    id            BIGSERIAL   PRIMARY KEY,
    ma_dat        VARCHAR(12) NOT NULL UNIQUE,
    khach_id      BIGINT      NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
    bai_do_id     BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE CASCADE,
    loai_xe_id    BIGINT      NOT NULL REFERENCES loai_xe(id) ON DELETE RESTRICT,
    vi_tri_do_id  BIGINT      REFERENCES vi_tri_do(id) ON DELETE SET NULL,
    bien_so       VARCHAR(15) NOT NULL,
    thoi_gian_den TIMESTAMPTZ NOT NULL,
    het_han_luc   TIMESTAMPTZ NOT NULL,
    trang_thai    VARCHAR(15) NOT NULL DEFAULT 'DA_XAC_NHAN',
    tao_luc       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_dat_cho_trang_thai
        CHECK (trang_thai IN ('DA_XAC_NHAN','DA_SU_DUNG','HET_HAN','DA_HUY')),
    CONSTRAINT ck_dat_cho_han CHECK (het_han_luc > thoi_gian_den)
);
CREATE INDEX idx_dat_cho_khach ON dat_cho (khach_id, trang_thai);
CREATE INDEX idx_dat_cho_bai   ON dat_cho (bai_do_id, trang_thai, thoi_gian_den);

-- 10. VÉ THÁNG
CREATE TABLE ve_thang (
    id         BIGSERIAL   PRIMARY KEY,
    khach_id   BIGINT      NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
    bai_do_id  BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE CASCADE,
    loai_xe_id BIGINT      NOT NULL REFERENCES loai_xe(id) ON DELETE RESTRICT,
    bien_so    VARCHAR(15) NOT NULL,
    tu_ngay    DATE        NOT NULL,
    den_ngay   DATE        NOT NULL,
    gia        BIGINT      NOT NULL,
    trang_thai VARCHAR(15) NOT NULL DEFAULT 'CHO_DUYET',
    tao_luc    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_ve_thang_ngay CHECK (den_ngay > tu_ngay),
    CONSTRAINT ck_ve_thang_gia  CHECK (gia >= 0),
    CONSTRAINT ck_ve_thang_tt
        CHECK (trang_thai IN ('CHO_DUYET','DANG_HIEU_LUC','HET_HAN','DA_HUY'))
);
CREATE UNIQUE INDEX ux_ve_thang_hieu_luc
    ON ve_thang (bai_do_id, bien_so) WHERE trang_thai = 'DANG_HIEU_LUC';

-- 11. THANH TOÁN
CREATE SEQUENCE seq_ma_giao_dich START 1;
CREATE TABLE thanh_toan (
    id             BIGSERIAL   PRIMARY KEY,
    ma_giao_dich   VARCHAR(20) NOT NULL UNIQUE
                   DEFAULT ('TT' || to_char(now(),'YYMMDD')
                            || lpad(nextval('seq_ma_giao_dich')::text, 4, '0')),
    ma_client      UUID        UNIQUE,
    phien_do_id    BIGINT      REFERENCES phien_do(id) ON DELETE RESTRICT,
    ve_thang_id    BIGINT      REFERENCES ve_thang(id) ON DELETE RESTRICT,
    ca_truc_id     BIGINT      NOT NULL REFERENCES ca_truc(id) ON DELETE RESTRICT,
    so_tien        BIGINT      NOT NULL,
    phuong_thuc    VARCHAR(15) NOT NULL,
    trang_thai     VARCHAR(15) NOT NULL DEFAULT 'DA_THANH_TOAN',
    tao_luc        TIMESTAMPTZ NOT NULL DEFAULT now(),
    xac_nhan_luc   TIMESTAMPTZ,
    CONSTRAINT ck_tt_mot_nguon
        CHECK ((phien_do_id IS NULL) <> (ve_thang_id IS NULL)),
    CONSTRAINT ck_tt_phuong_thuc
        CHECK (phuong_thuc IN ('TIEN_MAT','CHUYEN_KHOAN','VI_DIEN_TU')),
    CONSTRAINT ck_tt_trang_thai
        CHECK (trang_thai IN ('CHO_THANH_TOAN','DA_THANH_TOAN','DA_HUY')),
    CONSTRAINT ck_tt_so_tien CHECK (so_tien >= 0)
);
CREATE INDEX idx_tt_ca_truc ON thanh_toan (ca_truc_id, tao_luc);
CREATE INDEX idx_tt_phien   ON thanh_toan (phien_do_id) WHERE phien_do_id IS NOT NULL;

-- 12. KHUYẾN MÃI
CREATE TABLE khuyen_mai (
    id             BIGSERIAL   PRIMARY KEY,
    ma             VARCHAR(20) NOT NULL UNIQUE,
    loai_giam      VARCHAR(10) NOT NULL,
    gia_tri        BIGINT      NOT NULL,
    don_toi_thieu  BIGINT      NOT NULL DEFAULT 0,
    giam_toi_da    BIGINT,
    tu_luc         TIMESTAMPTZ NOT NULL,
    den_luc        TIMESTAMPTZ NOT NULL,
    so_luot_toi_da INTEGER     NOT NULL,
    da_dung        INTEGER     NOT NULL DEFAULT 0,
    bai_do_id      BIGINT      REFERENCES bai_do(id) ON DELETE CASCADE,
    dang_bat       BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT ck_km_loai CHECK (loai_giam IN ('PHAN_TRAM','SO_TIEN')),
    CONSTRAINT ck_km_gia_tri
        CHECK (gia_tri > 0 AND (loai_giam <> 'PHAN_TRAM' OR gia_tri <= 100)),
    CONSTRAINT ck_km_thoi_gian CHECK (den_luc > tu_luc),
    CONSTRAINT ck_km_luot CHECK (so_luot_toi_da > 0 AND da_dung BETWEEN 0 AND so_luot_toi_da)
);

-- 13. ĐÁNH GIÁ
CREATE TABLE danh_gia (
    id          BIGSERIAL   PRIMARY KEY,
    phien_do_id BIGINT      NOT NULL UNIQUE REFERENCES phien_do(id) ON DELETE CASCADE,
    khach_id    BIGINT      NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
    bai_do_id   BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE CASCADE,
    so_sao      SMALLINT    NOT NULL,
    nhan_xet    VARCHAR(500),
    tao_luc     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_danh_gia_sao CHECK (so_sao BETWEEN 1 AND 5)
);
CREATE INDEX idx_danh_gia_bai ON danh_gia (bai_do_id);

-- 14. NHẬT KÝ BARIE
CREATE TABLE su_kien_barie (
    id            BIGSERIAL   PRIMARY KEY,
    bai_do_id     BIGINT      NOT NULL REFERENCES bai_do(id) ON DELETE CASCADE,
    phien_do_id   BIGINT      REFERENCES phien_do(id) ON DELETE SET NULL,
    nguoi_dung_id BIGINT      REFERENCES nguoi_dung(id) ON DELETE SET NULL,
    huong_vao     BOOLEAN     NOT NULL,
    hinh_thuc     VARCHAR(15) NOT NULL,
    ket_qua       BOOLEAN     NOT NULL DEFAULT TRUE,
    ghi_chu       VARCHAR(255),
    tao_luc       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_sk_hinh_thuc
        CHECK (hinh_thuc IN ('QR','THE_TU_DONG','THU_CONG','BIEN_SO'))
);
CREATE INDEX idx_sk_barie_bai ON su_kien_barie (bai_do_id, tao_luc DESC);
```

### 3.4. Index cho truy vấn nóng

| Index | Truy vấn phục vụ |
|-------|------------------|
| `idx_phien_do_bai_trang_thai` | App admin poll danh sách xe đang gửi mỗi 3 giây |
| `ux_phien_dang_do` (partial) | Chặn 1 biển số có 2 phiên đang gửi |
| `idx_vi_tri_do_khu_vuc` | Vẽ sơ đồ ô trống theo khu vực |
| `ux_ca_truc_mo` (partial) | Mỗi bãi chỉ 1 ca mở |
| `idx_bang_gia_bai_do` | Tìm bảng giá đang hiệu lực lúc xe vào |
| `idx_tt_ca_truc` | Chốt ca: cộng tiền theo ca |
| `idx_dat_cho_bai` | Duyệt đặt chỗ sắp hết hạn |
| `ux_ve_thang_hieu_luc` | Tra vé tháng theo biển số lúc ra |

---

## 4. Nghiệp vụ dùng transaction

### 4.1. Bối cảnh

Một lượt **xe ra** phải làm 5 việc trong cùng một transaction: khoá phiên → tính phí từ dữ liệu trong DB → ghi thanh toán → đóng phiên + giải phóng ô → ghi nhật ký barie. Nếu tách rời, có thể xảy ra: thu tiền nhưng ô vẫn `DANG_DO` (bãi báo hết chỗ dù còn trống), hoặc đóng phiên mà không có giao dịch (thất thu).

### 4.2. Mã giả thực thi (Node.js + `pg`)

```js
// POST /api/phien-do/:id/check-out
const client = await pool.connect();
try {
  await client.query('BEGIN');

  // (1) Khoá phiên — chặn 2 nhân viên bấm check-out cùng lúc
  const { rows: [phien] } = await client.query(
    `SELECT id, bai_do_id, vi_tri_do_id, bang_gia_id, khach_id, bien_so,
            gio_vao, trang_thai
       FROM phien_do WHERE id = $1 FOR UPDATE`, [phienId]);
  if (!phien) throw new AppError(404, 'KHONG_TIM_THAY_PHIEN');
  if (phien.trang_thai !== 'DANG_DO') throw new AppError(409, 'PHIEN_DA_KET_THUC');

  // (2) Giờ ra lấy từ SERVER, không lấy từ client
  const { rows: [{ now: gioRa }] } = await client.query('SELECT now() AS now');

  // (3) Đọc bảng giá đã gắn với phiên lúc vào (không phải bảng giá hiện tại)
  const { rows: [gia] } = await client.query(
    `SELECT phut_mien_phi, gia_gio_dau, gia_moi_gio, gia_theo_ngay
       FROM bang_gia WHERE id = $1`, [phien.bang_gia_id]);

  // (4) Kiểm tra vé tháng còn hiệu lực
  const { rowCount: coVe } = await client.query(
    `SELECT 1 FROM ve_thang
      WHERE bai_do_id = $1 AND bien_so = $2
        AND trang_thai = 'DANG_HIEU_LUC'
        AND CURRENT_DATE BETWEEN tu_ngay AND den_ngay`,
    [phien.bai_do_id, phien.bien_so]);

  // (5) Tính phí — hàm thuần, có unit test riêng
  const { phutDo, phiGui, thanhTien } =
      tinhPhi(gia, phien.gio_vao, gioRa, coVe > 0);

  // (6) Ghi thanh toán (idempotent nhờ UNIQUE ma_client)
  const { rows: [tt] } = await client.query(
    `INSERT INTO thanh_toan
       (ma_client, phien_do_id, ca_truc_id, so_tien, phuong_thuc, trang_thai)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (ma_client) DO NOTHING
     RETURNING id, so_tien`,
    [maClient, phien.id, caTrucId, thanhTien, phuongThuc,
     phuongThuc === 'TIEN_MAT' ? 'DA_THANH_TOAN' : 'CHO_THANH_TOAN']);
  if (!tt) {                    // request lặp lại — trả kết quả cũ
    await client.query('ROLLBACK');
    return layKetQuaCu(maClient);
  }

  // (7) Đóng phiên
  await client.query(
    `UPDATE phien_do
        SET gio_ra = $2, phut_do = $3, phi_gui = $4, thanh_tien = $5,
            mien_phi = $6, trang_thai = 'DA_RA', ca_ra_id = $7
      WHERE id = $1`,
    [phien.id, gioRa, phutDo, phiGui, thanhTien, coVe > 0, caTrucId]);

  // (8) Giải phóng ô đỗ
  await client.query(
    `UPDATE vi_tri_do SET trang_thai = 'TRONG'
      WHERE id = $1 AND trang_thai = 'DANG_DO'`, [phien.vi_tri_do_id]);

  // (9) Ghi nhật ký mở barie
  await client.query(
    `INSERT INTO su_kien_barie
       (bai_do_id, phien_do_id, nguoi_dung_id, huong_vao, hinh_thuc)
     VALUES ($1,$2,$3,FALSE,'QR')`,
    [phien.bai_do_id, phien.id, nguoiDungId]);

  await client.query('COMMIT');
  return { phutDo, phiGui, thanhTien, maGiaoDich: tt.id };
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}
```

### 4.3. Công thức tính phí (server, hàm thuần)

```
phut_do = ceil((gio_ra - gio_vao) / 60 giây)        -- giờ lấy từ DB

if (có vé tháng hiệu lực)      -> phi_gui = 0
else if (phut_do <= phut_mien_phi) -> phi_gui = 0
else:
    phut_tinh = phut_do - phut_mien_phi
    phi = gia_gio_dau
    if (phut_tinh > 60)
        phi += ceil((phut_tinh - 60) / 60) * gia_moi_gio
    phi = min(phi, gia_theo_ngay * ceil(phut_tinh / 1440))   -- trần theo ngày
thanh_tien = max(phi - tien_giam, 0)
làm tròn lên bội số 1.000đ
```

Ví dụ: xe máy, giá giờ đầu 5.000đ, mỗi giờ tiếp 3.000đ, trần ngày 40.000đ, miễn phí 15 phút.
Gửi 2 giờ 10 phút → `phut_do = 130`, `phut_tinh = 115` → `5.000 + ceil(55/60)*3.000 = 8.000đ`.

Kiểm thử bắt buộc: gửi 14 phút → 0đ; 15 phút → 0đ; 16 phút → 5.000đ; 61 phút → 5.000đ; 62 phút → 8.000đ; 25 giờ → trần ngày × 2.

---

## 5. Phân công nhóm 4 người

| Mã | Họ và tên | Vai trò chính | Tỷ lệ |
|----|-----------|---------------|:-----:|
| SV1 | `<TÊN>` | Backend API + bảo mật + deploy Render | **25%** |
| SV2 | `<TÊN>` | CSDL + engine tính phí + transaction | **27%** |
| SV3 | `<TÊN>` | App Admin Android (nhân viên/quản lý bãi) | **26%** |
| SV4 | `<TÊN>` | App Client Flutter (tài xế) | **22%** |

### 5.1. Phân công theo module

| # | Module | Chính | Hỗ trợ | KL |
|---|--------|:-----:|:------:|:--:|
| 1 | Phân tích yêu cầu, use case, `api.md` | SV2 | SV1 | 7% |
| 2 | CSDL: 14 bảng, 32 FK, index, seed | SV2 | SV1 | 8% |
| 3 | Backend: auth, JWT, bcrypt, phân quyền theo bãi | SV1 | SV2 | 10% |
| 4 | Backend: **engine tính phí**, transaction vào/ra, đặt chỗ, khuyến mãi | SV2 | SV1 | 12% |
| 5 | Backend: ca trực, vé tháng, 4 báo cáo | SV1 | SV2 | 10% |
| 6 | Deploy Render, bảo mật, README, `api.md` final | SV1 | SV3, SV4 | 5% |
| 7 | App Admin Android | SV3 | SV1 | 22% |
| 8 | App Client Flutter | SV4 | SV1 | 22% |
| 9 | Kiểm thử liên thông, seed demo, video, báo cáo | SV3 | Cả nhóm | 4% |
| | **TỔNG** | | | **100%** |

### 5.2. Kế hoạch tuần 8 → 15

| Tuần | SV1 | SV2 | SV3 | SV4 | Mốc |
|:----:|-----|-----|-----|-----|-----|
| **8** | Repo, `.gitignore` (.env) commit đầu, Express skeleton, `/health`, README khung | `schema.sql` 14 bảng, `seed.sql` 3 bãi + 120 ô đỗ + 3 loại xe | Dựng project Java + Retrofit, màn Đăng nhập | Dựng project Flutter, theme, màn Tìm bãi (mock) | — |
| **9** | `api.md` 30 endpoint, middleware JWT + phân quyền bãi | Chốt ERD, index, bảng giá mẫu; rà CHECK | Đăng nhập API thật, lưu JWT, màn Sơ đồ chỗ trống | Quét QR, màn chi tiết bãi + bảng giá | **CHỐT PHÂN TÍCH** |
| **10** | API auth, API bãi/chỗ trống public, format lỗi chuẩn | **Hàm `tinhPhi` + 12 unit test**, transaction check-in | Màn check-in (quét QR ô), màn check-out | Đặt chỗ trước, màn phiên gửi hiện tại | — |
| **11** | **Deploy Render**, CORS, env, Postman 3 API production | API check-out + thanh toán, API mở ca | Danh sách xe đang gửi + polling 3s, chi tiết phiên | Thanh toán phí + hoá đơn, lịch sử | **Deploy + ≥3 API + ≥2 màn hình/app** |
| **12** | API bảng giá, ô đỗ, QR, vé tháng | Chốt ca + chênh lệch, báo cáo doanh thu | Chốt ca, bảng giá, sơ đồ ô đỗ realtime | Vé tháng, gia hạn, xem điểm đỗ | — |
| **13** | API khuyến mãi + nhân viên, fix tích hợp | Báo cáo lấp đầy + giờ cao điểm, API đánh giá | Báo cáo biểu đồ, duyệt vé tháng, quản lý nhân viên | Đánh giá bãi, áp mã giảm giá | **2 app gọi API thật, demo luồng chính** |
| **14** | Hardening, rate limit, README + api.md final | Seed 60 phiên/2 tuần, tài khoản test, test transaction | Hoàn thiện UI, test máy thật, quay video Admin | Hoàn thiện UI, test máy thật, quay video Client | Báo cáo nháp + video |
| **15** | Tổng duyệt, demo backend, dự phòng Render | Kịch bản demo + bảng số liệu | App Admin + QR in sẵn | App Client trên máy demo | **BẢO VỆ** |

### 5.3. 15 commit mỗi người

**SV1**
| # | T | Commit |
|---|---|--------|
|1|8|`chore(repo): khởi tạo be/ và .gitignore cho .env`|
|2|8|`feat(health): GET /health kiểm tra kết nối Supabase`|
|3|9|`docs(api): đặc tả 30 endpoint và mã lỗi`|
|4|9|`feat(auth): middleware JWT và phân quyền theo bãi`|
|5|10|`feat(auth): API đăng nhập/đăng ký với bcrypt`|
|6|10|`feat(bai-do): API danh sách bãi kèm số ô trống`|
|7|10|`refactor(error): chuẩn hoá {error:{code,message}}`|
|8|11|`chore(deploy): Render + pool Supabase 6543 ssl`|
|9|11|`feat(o-do): CRUD khu vực, ô đỗ và mã QR`|
|10|12|`feat(bang-gia): API bảng giá theo bãi và loại xe`|
|11|12|`feat(ve-thang): API đăng ký, duyệt, gia hạn vé tháng`|
|12|13|`feat(khuyen-mai): CRUD mã giảm giá và kiểm tra lượt`|
|13|13|`feat(nhan-vien): thêm, khoá nhân viên, phân quyền`|
|14|14|`fix(security): rate limit đăng nhập, chặn QUAN_LY đọc bãi khác`|
|15|14|`docs(readme): hướng dẫn cài đặt, biến môi trường, api.md final`|

**SV2**
| # | T | Commit |
|---|---|--------|
|1|8|`feat(db): schema 14 bảng, 32 khoá ngoại`|
|2|8|`feat(db): seed 3 bãi, 120 ô đỗ, 3 loại xe, bảng giá mẫu`|
|3|9|`feat(db): index truy vấn phiên gửi và partial unique ca mở`|
|4|9|`fix(db): siết ràng buộc vai_tro/bai_do sau buổi chốt phân tích`|
|5|10|`feat(pricing): hàm tinhPhi thuần và 12 unit test`|
|6|10|`feat(phien-do): transaction check-in giữ ô nguyên tử`|
|7|10|`feat(pricing): tính trần theo ngày và miễn phí 15 phút`|
|8|11|`feat(phien-do): transaction check-out, thanh toán, giải phóng ô`|
|9|11|`feat(ca-truc): API mở ca và ràng buộc 1 ca/bãi`|
|10|12|`feat(ca-truc): chốt ca và tính chênh lệch tiền mặt`|
|11|12|`feat(bao-cao): doanh thu ngày/tuần/bãi`|
|12|13|`feat(bao-cao): tỉ lệ lấp đầy theo giờ và giờ cao điểm`|
|13|13|`feat(dat-cho): job huỷ đặt chỗ quá hạn 15 phút`|
|14|14|`chore(seed): 60 phiên gửi trong 2 tuần và tài khoản test`|
|15|14|`test(api): Postman 12 case tính phí và chống sửa giờ`|

**SV3**
| # | T | Commit |
|---|---|--------|
|1|8|`chore(admin): dựng project Java, Retrofit, cấu trúc package`|
|2|8|`feat(login): màn đăng nhập XML và validate`|
|3|9|`feat(login): gọi API thật, lưu JWT SharedPreferences`|
|4|9|`feat(so-do): lưới ô đỗ theo màu trạng thái`|
|5|10|`feat(check-in): quét QR ô đỗ, nhập biển số`|
|6|10|`feat(check-out): tìm phiên, hiển thị phí server trả về`|
|7|11|`feat(don-hang): danh sách xe đang gửi, polling 3 giây`|
|8|11|`feat(phien): chi tiết phiên, nút mở barie`|
|9|12|`feat(ca-truc): màn mở ca, chốt ca, hiển thị chênh lệch`|
|10|12|`feat(bang-gia): xem và sửa bảng giá theo loại xe`|
|11|13|`feat(bao-cao): doanh thu và tỉ lệ lấp đầy dạng biểu đồ`|
|12|13|`feat(ve-thang): danh sách, duyệt, từ chối vé tháng`|
|13|14|`feat(nhan-vien): danh sách, thêm, khoá nhân viên`|
|14|14|`fix(ui): xử lý mất mạng, empty state, loading`|
|15|14|`chore(demo): cài app máy thật và quay video phần Admin`|

**SV4**
| # | T | Commit |
|---|---|--------|
|1|8|`chore(client): dựng project Flutter, theme, cấu trúc`|
|2|8|`feat(bai-do): màn tìm bãi với dữ liệu mock`|
|3|9|`feat(qr): quét QR bằng mobile_scanner`|
|4|9|`feat(bai-do): chi tiết bãi, bảng giá, số ô trống realtime`|
|5|10|`feat(dat-cho): form đặt chỗ và mã giữ ô 15 phút`|
|6|10|`feat(phien): màn phiên gửi đang hoạt động + đếm giờ`|
|7|11|`feat(thanh-toan): thanh toán phí, hiển thị số tiền server trả`|
|8|11|`feat(hoa-don): hoá đơn và lịch sử gửi xe`|
|9|12|`feat(auth): đăng ký, đăng nhập, lưu token`|
|10|12|`feat(ve-thang): đăng ký, gia hạn, trạng thái vé`|
|11|13|`feat(khuyen-mai): nhập mã giảm giá khi thanh toán`|
|12|13|`feat(danh-gia): đánh giá 1-5 sao sau khi ra bãi`|
|13|13|`feat(thong-bao): nhắc giờ đặt chỗ sắp hết hạn`|
|14|14|`fix(ui): responsive, xử lý lỗi mạng, skeleton`|
|15|14|`chore(demo): build APK và quay video phần Client`|

### 5.4. Phần việc chung

| Hạng mục | Chính | Hỗ trợ | Hạn |
|----------|-------|--------|:---:|
| Ch.1 Giới thiệu, phạm vi không làm | SV1 | SV2 | T10 |
| Ch.2 Phân tích yêu cầu (use case) | SV4 | SV2 | T9 |
| Ch.3 Thiết kế CSDL | SV2 | SV1 | T10 |
| Ch.4 Backend + tính phí + transaction | SV1 | SV2 | T12 |
| Ch.5 App Admin Android | SV3 | SV1 | T13 |
| Ch.6 App Client Flutter | SV4 | SV1 | T13 |
| Ch.7 Kiểm thử và đánh giá | SV2 | Cả nhóm | T14 |
| Ch.8 Kết luận, hướng phát triển | SV3 | Cả nhóm | T14 |
| `api.md`, `README.md` | SV1 | SV2 | T14 |
| Video demo | SV3 dựng, mỗi người quay phần mình | SV2 kịch bản | T14 |
| Tài khoản test (3 vai trò × 3 bãi) | SV2 | SV1 | T11 |
| Slide bảo vệ | SV3 | Cả nhóm | T15 |

**Kịch bản video:** ① khách tìm bãi còn 42/60 chỗ → đặt chỗ → nhận mã ② nhân viên xác nhận khách đến, quét QR ô → xe vào ③ khách xem phiên đang gửi, đồng hồ chạy ④ ra: app hiện phí **do server tính** ⑤ mở Postman sửa `gio_ra` lùi 3 tiếng → **phí không đổi** ⑥ nhân viên chốt ca → doanh thu, tiền mặt, chuyển khoản, chênh lệch.

### 5.5. Quy ước làm việc

- Mỗi người **tài khoản GitHub riêng**, `git config` đúng tên/email; `main` bảo vệ, merge qua PR + 1 reviewer.
- Nhánh: `feat/sv3-admin-checkin`, `fix/sv2-tinh-phi-tran-ngay`, `db/sv2-index-phien-do`, `docs/sv1-api-contract`.
- `.env` vào `.gitignore` **ngay commit đầu**; chỉ commit `.env.example`. Không commit `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_SERVICE_KEY`, `.apk`, `build/`.
- Commit: `<loại>(<phạm vi>): <việc đã làm>`, `loại ∈ feat|fix|db|refactor|docs|test|chore`. Cấm `update`, `fix bug`, `aaa`.
- Mỗi tuần ≥ 2 commit/người. Kiểm tra: `git shortlog -sn` và `git log --author=... --date=short`.

---

## 6. Mốc kiểm tra

| Tuần | Điều kiện đạt |
|:----:|---------------|
| 9 | `use-case.md`, `database.md`, `api.md` được cả nhóm đọc và chốt; schema chạy được trên Supabase |
| 11 | Backend trên Render, 3 API thật (`auth/login`, `bai-do`, `phien-do`), mỗi app ≥ 2 màn hình gọi API thật |
| 13 | Demo: quét QR → vào bãi → ra bãi → thanh toán → admin thấy doanh thu; **phí không đổi khi sửa giờ trên client** |
| 15 | Báo cáo in, video 5–7 phút, 2 app cài sẵn trên máy demo, dữ liệu demo có số liệu báo cáo |

---

## 7. Phạm vi KHÔNG làm (dán vào mục Giới thiệu)

Hệ thống quản lý việc gửi xe tại **một chuỗi 3–10 bãi** và không bao gồm: điều khiển barie hay camera thật (thao tác mở cổng chỉ được **ghi nhận trong app**, nhân viên vẫn bấm nút vật lý tại cổng); nhận diện biển số bằng camera/AI (biển số do nhân viên nhập hoặc khách khai báo, không có OCR); cảm biến IoT phát hiện xe trong ô (trạng thái ô do nghiệp vụ check-in/check-out quyết định); tích hợp cổng thanh toán hay ví điện tử thật (chuyển khoản được **ghi nhận thủ công** và đối soát khi chốt ca, hệ thống không xác nhận được tiền đã vào tài khoản); hoàn tiền trực tuyến; đặt chỗ qua web; gửi xe qua đêm nhiều ngày có quy tắc riêng (chỉ áp giá trần theo ngày); quản lý hợp đồng thuê bao cho doanh nghiệp; bãi nhiều tầng có điều hướng phương tiện; chế độ offline; đa ngôn ngữ; ứng dụng iOS (Flutter build được nhưng **chỉ kiểm thử Android**); và nền tảng SaaS nhiều chuỗi dùng chung.
