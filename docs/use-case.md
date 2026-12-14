# Sơ đồ Use Case — Hệ thống quản lý chuỗi cà phê / trà sữa

Nhóm `36` · INT4211

---

## 1. Tác nhân và quan hệ

| Tác nhân              | Mô tả                                    | Quyền hạn                                                                                              |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Khách vãng lai**    | Người quét QR tại bàn, chưa có tài khoản | Xem thực đơn, chọn món, đặt đơn, theo dõi đơn, áp mã giảm giá                                          |
| **Khách hàng**        | Khách đã đăng ký/đăng nhập               | _Kế thừa toàn bộ_ Khách vãng lai + tích điểm, lịch sử đơn, đánh giá                                    |
| **Quản lý ca**        | Nhân viên quản lý một chi nhánh          | Xem thực đơn quản trị, cập nhật hết hàng, quản lý đơn, bàn/QR, xem ca và báo cáo tại chi nhánh hiện tại. Mở ca tại chi nhánh hiện tại và chốt ca do mình mở |
| **Chủ chuỗi**         | Chủ hệ thống 3–10 chi nhánh              | Quản trị thực đơn, giá, hết hàng, đơn, bàn/QR, khuyến mãi, nhân viên và báo cáo toàn chuỗi. Xem ca hiện tại theo chi nhánh và xem lịch sử ca |
| **Hệ thống (server)** | Tác nhân phụ, không phải người           | Tính tiền, cộng điểm — người dùng không gọi trực tiếp, chỉ gián tiếp qua use case khác                 |

Khách hàng kế thừa chức năng của Khách vãng lai (`Khách hàng ──▷ Khách vãng lai`). C15 quy định trực tiếp quyền của Chủ chuỗi và Quản lý ca trên từng use case. Mở ca và chốt ca thuộc Quản lý ca. Cả hai vai trò có quyền xem ca theo phạm vi quy định. Theo C19, khi theo dõi và hủy đơn thành viên, KHACH dùng ID và JWT. UUID public chỉ áp dụng cho đơn guest. [Contract C15](api-contract.md#131-c15--phân-quyền)

PM duyệt C14 ngày 12/12/2026. Thiết kế ban đầu cho quản lý ghi danh mục và cấu hình giá tại chi nhánh mình. Từ C14, chủ chuỗi quản trị dữ liệu thực đơn dùng chung và thiết lập giá. Chủ chuỗi và quản lý được đọc API quản trị, còn thao tác ghi của quản lý trong module thực đơn giới hạn ở cờ hết hàng tại chi nhánh hiện tại. [Contract C14](api-contract.md#12-api-quản-trị-thực-đơn-theo-c14)

---

## 2. Sơ đồ PlantUML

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
skinparam actor {
  BackgroundColor #FFFFFF
  BorderColor #3D6BA6
}

actor "Khách vãng lai\n(chưa đăng nhập)" as Guest
actor "Khách hàng\n(đã đăng nhập)" as Cust
actor "Quản lý ca" as Mgr
actor "Chủ chuỗi" as Owner
actor "Hệ thống\n(server)" as Sys

Cust --|> Guest

' ================= XÁC THỰC =================
package "Xác thực" {
  usecase "Đăng nhập" as UC_DangNhap
  usecase "Đăng ký tài khoản" as UC_DangKy
  usecase "Đăng xuất" as UC_DangXuat
}

' ================= THỰC ĐƠN =================
package "Thực đơn" {
  usecase "Xem thực đơn" as UC_XemThucDon
  usecase "Tìm / lọc món" as UC_TimMon
  usecase "Xem danh mục quản trị" as UC_DanhMucAdmin
  usecase "Quản lý nhóm món" as UC_QLNhomMon
  usecase "Quản lý món" as UC_QLMon
  usecase "Quản lý tuỳ chọn\n& topping" as UC_QLTuyChon
  usecase "Cấu hình giá theo\nchi nhánh" as UC_GiaChiNhanh
  usecase "Bật/tắt hết hàng" as UC_HetHang
}

' ================= ĐƠN HÀNG =================
package "Đơn hàng" {
  usecase "Đặt món bằng QR" as UC_DatMon
  usecase "Tính tiền đơn\n(server)" as UC_TinhTien
  usecase "Theo dõi trạng thái đơn" as UC_TheoDoi
  usecase "Nhận đơn mới\n(âm báo)" as UC_NhanDon
  usecase "Cập nhật trạng thái đơn" as UC_CapNhatTT
  usecase "Huỷ đơn" as UC_HuyDon
  usecase "Xem lịch sử đơn" as UC_LichSuDon
}

' ================= BÀN & QR =================
package "Bàn & QR" {
  usecase "Quét mã QR bàn" as UC_QuetQR
  usecase "Quản lý bàn" as UC_QLBan
  usecase "Xuất / in mã QR" as UC_InQR
}

' ================= CA LÀM =================
package "Ca làm" {
  usecase "Xem ca hiện tại" as UC_CaHienTai
  usecase "Mở ca" as UC_MoCa
  usecase "Chốt ca" as UC_ChotCa
  usecase "Đối chiếu tiền mặt\n& chuyển khoản" as UC_DoiChieu
  usecase "Xem lịch sử ca" as UC_LichSuCa
}

' ================= BÁO CÁO =================
package "Báo cáo" {
  usecase "Xem doanh thu\nngày / tuần / chi nhánh" as UC_BCDoanhThu
  usecase "Xem top 10 món\nbán chạy" as UC_BCTopMon
  usecase "Xem giờ cao điểm" as UC_BCGioCaoDiem
}

' ================= KHUYẾN MÃI =================
package "Khuyến mãi" {
  usecase "Quản lý mã giảm giá" as UC_QLMaGiamGia
  usecase "Áp mã giảm giá" as UC_ApMaGiamGia
}

' ================= NHÂN VIÊN =================
package "Nhân viên" {
  usecase "Quản lý nhân viên" as UC_QLNhanVien
  usecase "Phân quyền" as UC_PhanQuyen
  usecase "Xem số ca đã làm" as UC_SoCa
}

' ================= ĐÁNH GIÁ & TÍCH ĐIỂM =================
package "Đánh giá" {
  usecase "Đánh giá món" as UC_DanhGia
  usecase "Xem đánh giá món" as UC_XemDanhGia
}

package "Tích điểm" {
  usecase "Xem điểm tích luỹ" as UC_XemDiem
  usecase "Cộng điểm tự động" as UC_CongDiem
}

' ================= ACTOR -> USECASE =================
Guest --> UC_XemThucDon
Guest --> UC_DatMon
Guest --> UC_TheoDoi
Guest --> UC_DangNhap
Guest --> UC_DangKy

Cust --> UC_DangXuat
Cust --> UC_LichSuDon
Cust --> UC_DanhGia
Cust --> UC_XemDiem

Mgr --> UC_DangNhap
Mgr --> UC_DangXuat
Mgr --> UC_DanhMucAdmin
Mgr --> UC_HetHang
Mgr --> UC_NhanDon
Mgr --> UC_CapNhatTT
Mgr --> UC_QLBan
Mgr --> UC_CaHienTai
Mgr --> UC_MoCa
Mgr --> UC_ChotCa
Mgr --> UC_LichSuCa
Mgr --> UC_BCDoanhThu
Mgr --> UC_BCTopMon
Mgr --> UC_BCGioCaoDiem

Owner --> UC_DangNhap
Owner --> UC_DangXuat
Owner --> UC_DanhMucAdmin
Owner --> UC_HetHang
Owner --> UC_NhanDon
Owner --> UC_CapNhatTT
Owner --> UC_HuyDon
Owner --> UC_QLBan
Owner --> UC_InQR
Owner --> UC_CaHienTai
Owner --> UC_LichSuCa
Owner --> UC_BCDoanhThu
Owner --> UC_BCTopMon
Owner --> UC_BCGioCaoDiem
Owner --> UC_QLNhomMon
Owner --> UC_QLMon
Owner --> UC_QLTuyChon
Owner --> UC_GiaChiNhanh
Owner --> UC_QLMaGiamGia
Owner --> UC_QLNhanVien
Owner --> UC_SoCa

Sys --> UC_TinhTien
Sys --> UC_CongDiem

' ================= INCLUDE / EXTEND =================
UC_DatMon ..> UC_QuetQR : <<include>>
UC_DatMon ..> UC_TinhTien : <<include>>
UC_TimMon .> UC_XemThucDon : <<extend>>
UC_XemDanhGia .> UC_XemThucDon : <<extend>>
UC_ApMaGiamGia .> UC_DatMon : <<extend>>
UC_HuyDon .> UC_TheoDoi : <<extend>>
UC_HuyDon .> UC_CapNhatTT : <<extend>>
UC_NhanDon ..> UC_CapNhatTT : <<include>>
UC_CapNhatTT ..> UC_CongDiem : <<include>>
UC_ChotCa ..> UC_DoiChieu : <<include>>
UC_QLBan ..> UC_InQR : <<include>>
UC_QLNhanVien ..> UC_PhanQuyen : <<include>>

@enduml
```

> Nếu plantuml.com báo lỗi bố cục, xoá dòng `left to right direction` để Graphviz tự xếp dọc — hình sẽ cao hơn nhưng vẫn đúng.

---

## 3. Danh sách use case theo module

| Module         | Use case                          | Tác nhân                     | Quan hệ                                         |
| -------------- | --------------------------------- | ---------------------------- | ----------------------------------------------- |
| **Xác thực**   | Đăng nhập                         | Khách vãng lai\*, Quản lý ca, Chủ chuỗi | —                                    |
|                | Đăng ký tài khoản                 | Khách vãng lai               | —                                               |
|                | Đăng xuất                         | Khách hàng, Quản lý ca, Chủ chuỗi | —                                           |
| **Thực đơn**   | Xem thực đơn                      | Khách vãng lai\*             | bị extend bởi Tìm món, Xem đánh giá             |
|                | Tìm / lọc món                     | Khách vãng lai\*             | extend Xem thực đơn                             |
|                | Xem danh mục quản trị             | Quản lý ca, Chủ chuỗi       | Giá chỉ thuộc chi nhánh hiện tại với quản lý   |
|                | Quản lý nhóm món                  | Chủ chuỗi                    | —                                               |
|                | Quản lý món                       | Chủ chuỗi                    | —                                               |
|                | Quản lý tuỳ chọn & topping        | Chủ chuỗi                    | —                                               |
|                | Cấu hình giá theo chi nhánh       | Chủ chuỗi                    | —                                               |
|                | Bật/tắt hết hàng                  | Quản lý ca, Chủ chuỗi       | —                                               |
| **Đơn hàng**   | Đặt món bằng QR                   | Khách vãng lai\*             | include Quét QR, Tính tiền; bị extend bởi Áp mã |
|                | Tính tiền đơn                     | Hệ thống                     | được include                                    |
|                | Theo dõi trạng thái đơn           | Khách vãng lai\*             | bị extend bởi Huỷ đơn                           |
|                | Nhận đơn mới (âm báo)             | Quản lý ca, Chủ chuỗi       | include Cập nhật trạng thái                     |
|                | Cập nhật trạng thái đơn           | Quản lý ca, Chủ chuỗi       | include Cộng điểm                               |
|                | Huỷ đơn                           | Khách vãng lai\*, Quản lý ca, Chủ chuỗi | extend Theo dõi / Cập nhật trạng thái |
|                | Xem lịch sử đơn                   | Khách hàng                   | —                                               |
| **Bàn & QR**   | Quét mã QR bàn                    | Khách vãng lai\*             | được include bởi Đặt món                        |
|                | Quản lý bàn                       | Quản lý ca, Chủ chuỗi       | include Xuất/in QR                              |
|                | Xuất / in mã QR                   | Quản lý ca, Chủ chuỗi       | được include                                    |
| **Ca làm**     | Xem ca hiện tại                   | Quản lý ca, Chủ chuỗi       | Chủ chuỗi chỉ định chi nhánh, quản lý đọc chi nhánh hiện tại |
|                | Mở ca                             | Quản lý ca                  | Tại chi nhánh hiện tại                          |
|                | Chốt ca                           | Quản lý ca                  | Ca do mình mở tại chi nhánh hiện tại. Include Đối chiếu tiền |
|                | Đối chiếu tiền mặt & chuyển khoản | Quản lý ca                  | Được include khi chốt ca                        |
|                | Xem lịch sử ca                    | Quản lý ca, Chủ chuỗi       | Chủ chuỗi xem toàn chuỗi hoặc một chi nhánh     |
| **Báo cáo**    | Xem doanh thu ngày/tuần/chi nhánh | Quản lý ca, Chủ chuỗi       | Chỉ chủ chuỗi được nhóm theo chi nhánh          |
|                | Xem top 10 món bán chạy           | Quản lý ca, Chủ chuỗi       | —                                               |
|                | Xem giờ cao điểm                  | Quản lý ca, Chủ chuỗi       | —                                               |
| **Khuyến mãi** | Quản lý mã giảm giá               | Chủ chuỗi                    | —                                               |
|                | Áp mã giảm giá                    | Khách vãng lai\*             | extend Đặt món                                  |
| **Nhân viên**  | Quản lý nhân viên                 | Chủ chuỗi                    | include Phân quyền                              |
|                | Phân quyền                        | Chủ chuỗi                    | được include                                    |
|                | Xem số ca đã làm                  | Chủ chuỗi                    | —                                               |
| **Đánh giá**   | Đánh giá món                      | Khách hàng                   | —                                               |
|                | Xem đánh giá món                  | Khách vãng lai\*             | extend Xem thực đơn                             |
| **Tích điểm**  | Xem điểm tích luỹ                 | Khách hàng                   | —                                               |
|                | Cộng điểm tự động                 | Hệ thống                     | được include bởi Cập nhật trạng thái            |

`*` đánh dấu quyền của Khách vãng lai mà Khách hàng kế thừa. Quyền của Chủ chuỗi và Quản lý ca được ghi trực tiếp trong từng dòng.

---

## 4. Đặc tả 7 use case quan trọng

### UC-01. Đặt món bằng QR

|                     |                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| **Tác nhân**        | Khách vãng lai (chính), Khách hàng                                                                |
| **Điều kiện trước** | Bàn đang ở trạng thái sử dụng; chi nhánh đang hoạt động và **đang có ca mở**                      |
| **Kết quả**         | Đơn hàng `CHO_PHA` được tạo trong DB, tổng tiền do **server** tính, khách nhận mã đơn để theo dõi |

**Luồng chính**

1. Khách quét mã QR tại bàn. App gửi nội dung QR (UUID bàn) lên server.
2. Server tra bàn → suy ra chi nhánh, kiểm tra bàn đang dùng và chi nhánh có ca mở.
3. Server trả thực đơn của đúng chi nhánh: nhóm món, món, giá riêng của chi nhánh, cờ hết hàng, tuỳ chọn và topping áp dụng cho từng món.
4. Khách chọn món → chọn size / mức đường / mức đá / topping, số lượng. App gửi lên **lựa chọn**, tuyệt đối không gửi giá: `{ban_id, mon:[{mon_id, tuy_chon_id[], topping_id[], so_luong}], phuong_thuc_tt, ma_client}`.
5. Server kiểm tra đúng một alias `mon` hoặc `items`, dòng món là object, ID JSON nguyên dương an toàn và số lượng 1–99. Món phải bán tại chi nhánh và chưa hết hàng. Lựa chọn phải thuộc đúng món, đang dùng và không trùng trong từng loại. Nhóm bắt buộc có ít nhất một lựa chọn, nhóm chọn đơn có tối đa một.
6. Server tính tiền (UC-02 nếu có mã giảm giá), trả về tổng để app hiển thị.
7. Khách bấm xác nhận.
8. Khách vãng lai không gửi Authorization, KHACH xác thực đặt bằng tài khoản của mình. Với đơn mới, server khóa ca mở, tính lại tiền, lưu đơn và snapshot trong transaction. Sau COMMIT trả 201 cùng mã đơn và số tiền server đã lưu.
9. App chuyển sang màn theo dõi trạng thái, tự cập nhật mỗi 5 giây.

**Luồng thay thế / ngoại lệ**

- 2a. QR không hợp lệ hoặc bàn bị khoá → `400 BAN_KHONG_HOP_LE`, app yêu cầu quét lại.
- 2b. Chi nhánh chưa mở ca → `409 CHUA_MO_CA`, app báo "quán chưa mở ca, vui lòng gọi nhân viên". Đơn không được tạo để không làm lệch số liệu chốt ca.
- 5a. Món hết hàng / ngừng bán tại chi nhánh → `400`, app đánh dấu đỏ đúng dòng món, khách bỏ hoặc thay món.
- 5b. `tuy_chon_id` không thuộc món (client bị sửa) → `400 TUY_CHON_KHONG_HOP_LE`.
- 7a. Mất mạng khi xác nhận → app giữ cùng `ma_client`, payload và principal. Replay đúng ý định trả 200 với đơn đã lưu, kể cả khi ca đã đóng, bàn tắt hoặc giá/voucher đổi. UUID khác ngữ cảnh, khác ý định hoặc thiếu căn cứ trả 409 `MA_CLIENT_XUNG_DOT`.
- 8a. Request có kèm field `gia` / `thanh_tien` → server **bỏ qua hoàn toàn**, dùng giá trong DB. Đây là yêu cầu bắt buộc của đề.

**Validation và replay.** Chỉ guest hoặc KHACH được tạo đơn. JWT quản trị nhận 403 ở route create, header đã gửi mà sai định dạng nhận 401. Giá client không tham gia snapshot hoặc so khớp replay. [Contract giai đoạn 3](api-contract.md#14-api-tính-tiền-và-tạo-đơn--giai-đoạn-3)

### UC-02. Áp mã giảm giá (extend UC-01)

|                     |                                                                          |
| ------------------- | ------------------------------------------------------------------------ |
| **Tác nhân**        | Khách vãng lai, Khách hàng                                               |
| **Điều kiện trước** | Giỏ có ≥ 1 món; mã tồn tại và đang bật                                   |
| **Kết quả**         | `tien_giam` và `thanh_tien` được server tính và lưu; lượt dùng mã tăng 1 |

**Luồng chính**

1. Khách nhập mã ở màn giỏ hàng. App gửi `{ma, ban_id, mon}` hoặc dùng `items` thay `mon`, giữ chữ hoa/thường của mã.
2. Server kiểm tra: mã tồn tại, đang bật, trong hạn, đúng chi nhánh (nếu mã giới hạn chi nhánh), còn lượt, tạm tính ≥ đơn tối thiểu.
3. Server tính giảm:
   - `PHAN_TRAM`: lấy phần nguyên của `tạm_tính × giá_trị / 100`, áp trần nếu có.
   - `SO_TIEN`: dùng giá trị cố định.
   - Làm tròn phần giảm xuống bội số 1.000 đồng rồi kẹp theo tổng hàng.
4. Server trả `{hop_le, so_tien_giam, thanh_tien}`. App chỉ hiển thị, không tự tính.
5. Khi tạo đơn mới, server tính lại và cập nhật lượt trong cùng transaction. Kiểm hạn lần đầu và cuối đều dùng mốc bắt đầu transaction PostgreSQL. Guard cuối kiểm mã đang bật, trong hạn và còn lượt.

**Luồng thay thế / ngoại lệ**

- 2a. Mã không áp dụng được ở API kiểm mã trả 200 với `hop_le=false` và `loi`. Quote hoặc create dùng mã không hợp lệ trả 400 với mã nghiệp vụ tương ứng.
- 3a. Số tiền giảm lớn hơn tạm tính → kẹp bằng tạm tính, `thanh_tien = 0`, **không bao giờ âm**.
- 5a. Hai khách cùng dùng lượt cuối: câu `UPDATE` có điều kiện trả 0 dòng → rollback, trả `400 MA_HET_LUOT` cho người đến sau.

**Tương thích voucher.** Quote và kiểm mã không giữ lượt. UPDATE cuối không cập nhật dòng nào thì rollback đơn và trả `400 MA_HET_LUOT`. Replay hợp lệ không tăng lượt lần nữa. [Contract voucher đã nghiệm thu](api-contract.md#97-tương-thích-với-kiểm-tra-mã-và-đơn-hàng) · [Contract giai đoạn 3](api-contract.md#14-api-tính-tiền-và-tạo-đơn--giai-đoạn-3)

**QA UC-01 và UC-02.** Vòng 1 PostgreSQL local đã kiểm giá server, tạo đơn, replay cùng UUID, tranh lượt voucher và rollback. Fixture DQ-01, H07 và H01 đã được phục hồi. Final Gate 03.06 BLOCKED và dời sang giai đoạn 7 theo QA-DEBT-03.06. 04.01 đã được PM nghiệm thu. 04.02 đã được PM nghiệm thu. 04.03 đã được PM nghiệm thu. 04.04 đã được PM nghiệm thu. Gate A 04.05 khảo sát chỉ đọc và kết luận **CONDITIONAL**. Sau khi PM duyệt phương án B, 04.05-A.1 đã xác minh readiness trên PostgreSQL 15.20 QA riêng ở `127.0.0.1:55432 / nhom36_qa`. Baseline 5432 giữ nguyên 19/19 bảng, 66 đơn, 3 voucher và sequence 381. QA mới có baseline riêng 19 bảng, 66 đơn, 3 voucher và `seq_ma_don=1, is_called=false`. Guard kiểm danh tính cluster và quyền tester/observer. HBA IPv4 loopback/SCRAM cùng ledger đã qua probe. PM duyệt Gate B trong Round 1. Round 1 đã hoàn thành QA PostgreSQL local 50/50 mục acceptance, regression 910 PASS / 0 FAIL / 181 SKIP và bàn giao Backend HTTP/contract 04.06. E2E Android/Flutter ở giai đoạn 8. Checkpoint chờ BA/PO review và PM nghiệm thu. QA-DEBT-03.06 ở giai đoạn 7. Cluster QA 55432 đã dừng sau cleanup. [Evidence Round 1](week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-12-runtime-qa-và-backend-handover) [Bằng chứng 04.05-A.1](week13/evidence/W13-FINAL-04-order-status.md#0405-a1--postgresql-qa-độc-lập-và-readiness) [Readiness 04.05-A](week13/evidence/W13-FINAL-04-order-status.md#0405-a--postgresql-readiness-và-kế-hoạch-runtime-qa) [Evidence 03.06](week13/evidence/W13-FINAL-03-pricing-orders.md#u-w13-final-0306--postgresql-integration-và-concurrency-qa) · [Evidence 04.01](week13/evidence/W13-FINAL-03-pricing-orders.md#w13-final-0401--pre-change-evidence) · [Contract đơn hàng §15](api-contract.md#15-api-đơn-hàng-theo-dõi-và-trạng-thái-theo-c19c25) · [Evidence 04.02](week13/evidence/W13-FINAL-04-order-status.md)

### UC-03. Cập nhật trạng thái đơn (kèm âm báo đơn mới)

|                     |                                                                                   |
| ------------------- | --------------------------------------------------------------------------------- |
| **Tác nhân** | CHU_CHUOI (toàn chuỗi), QUAN_LY (chi nhánh hiện tại từ DB), KHACH (hủy đơn mình khi còn CHO_PHA) |
| **Điều kiện trước** | Đơn tồn tại. Tài khoản xác thực có quyền theo chi nhánh hoặc quyền sở hữu. |
| **Kết quả**         | Trạng thái đơn và thời điểm hoàn tất được ghi; khách thấy cập nhật trong ≤ 5 giây |

**Luồng chính**

1. App admin gọi `GET /api/don-hang?chi_nhanh_id=&trang_thai=CHO_PHA` mỗi 3 giây.
2. App so sánh danh sách id với lần trước; có id mới → phát âm báo + tăng badge.
3. Chủ chuỗi hoặc quản lý có quyền bấm "Bắt đầu pha" → `PATCH /api/don-hang/:id/trang-thai {trang_thai: DANG_PHA}`.
4. Server kiểm tra transition hợp lệ (`CHO_PHA → DANG_PHA`) và quyền trên đơn, ghi trạng thái cùng log.
5. Pha xong → `HOAN_TAT`: server ghi `hoan_tat_luc`, cộng điểm cho thành viên theo phần nguyên của thành tiền sau giảm chia 10.000 đồng. Trạng thái, số dư, lịch sử điểm và log cùng transaction.
6. App cập nhật trạng thái sau khi poll. Guest dùng UUID, thành viên dùng ID và JWT hợp lệ. Khi mất phiên đăng nhập, thành viên khôi phục xác thực và giữ dữ liệu đơn cùng ý định đặt.

**Luồng thay thế / ngoại lệ**

- 4a. Nhảy cóc `CHO_PHA → HOAN_TAT` → `400 TRANSITION_KHONG_HOP_LE`.
- 4b. Đơn đã `HOAN_TAT` hoặc `HUY` → `409 DON_DA_KET_THUC`.
- 4c. Quản lý chi nhánh A thao tác đơn chi nhánh B → `403`.
- 3a. Staff có quyền hủy đơn từ `CHO_PHA` hoặc `DANG_PHA`. KHACH chỉ hủy đơn mình khi `CHO_PHA`. Lý do trim, còn nội dung, tối đa 255 Unicode code point và không chứa NUL. Hủy giữ tiền, lượt voucher và điểm.
- Âm báo: nếu app bị đóng/ngủ, đơn vẫn còn trong DB — mở lại app sẽ thấy ngay, không mất đơn.

**C19/C22.** Guest hủy qua UUID khi `CHO_PHA`. Thành viên hủy qua PATCH theo ID và JWT. PATCH kiểm JWT trước parser. Checkpoint 31/71 (43,66%), giai đoạn 4 đạt 4/6. PM đã nghiệm thu 04.04. Gate B sẽ kiểm PostgreSQL thật cho UC-03/04 khi đủ điều kiện. [Hợp đồng PATCH](api-contract.md#155-patch-trạng-thái-hủy-và-điểm) · [Hai bảng CC–KT](#7-áp-dụng-cckt-cho-use-case) · [Evidence 04.04](week13/evidence/W13-FINAL-04-order-status.md#0404--patch-trạng-thái-log-điểm-và-chính-thức-hóa-cckt)

**QA Round 1 cho UC-03 và UC-04.** HTTP/contract PASS với guest UUID, member ID/JWT, phân quyền chi nhánh, refresh sau 409, snapshot tiền, điểm, audit log và chốt ca. Polling dùng định danh đơn ổn định. E2E polling, âm báo và UI P2/P3 ở giai đoạn 8. [Bàn giao P2/P3](week13/HANDOVER-ORDER-STATUS.md) · [Evidence Round 1](week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-12-runtime-qa-và-backend-handover)

### UC-04. Chốt ca

|                     |                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| **Tác nhân**        | Quản lý ca                                                                                           |
| **Điều kiện trước** | Người quản lý đã mở ca tại chi nhánh hiện tại và ca không còn đơn `CHO_PHA`/`DANG_PHA`               |
| **Kết quả**         | `ca_lam` chuyển `DA_DONG`, lưu tiền thực tế và chênh lệch, **không sửa được nữa**                    |

**Luồng chính**

1. Quản lý mở màn chốt ca. App gọi `GET /api/ca-lam/hien-tai` để lấy số liệu tạm tính của chi nhánh hiện tại. Tiền thực tế, chênh lệch và thời điểm đóng là `null` khi ca còn mở.
2. Server tính từ đơn `HOAN_TAT` thuộc ca. `doanh_thu_ca` là tổng `thanh_tien`, `tien_mat_ky_vong` là tiền đầu ca cộng tổng tiền mặt, `tien_ck_ky_vong` là tổng chuyển khoản. GET ca hiện tại cũng trả `so_don_hoan_tat` và `so_don_huy` của cùng ca, cùng `tong_tien_giam` của các đơn hoàn tất.
3. Quản lý nhập **tiền mặt thực tế trong két** và **tiền chuyển khoản thực tế**. App gửi cả hai số nguyên không âm trong `PATCH /api/ca-lam/:id/chot`.
4. Trong transaction, server khóa và đọc lại dòng người dùng trước khi khóa dòng ca. Sau khi kiểm đúng người mở và chi nhánh, server kiểm đơn chưa kết thúc, tính `tien_chenh_lech = tien_mat_thuc_te − tien_mat_ky_vong` và lưu hai khoản thực nhập cùng snapshot. Ca chuyển `DA_DONG` và ghi thời điểm đóng. App chỉ nhận kết quả thành công sau COMMIT.
5. App hiển thị biên bản chốt ca (doanh thu, tiền mặt, chuyển khoản, chênh lệch) để đối chiếu.

**Luồng thay thế / ngoại lệ**

- 3a. Thiếu tiền thực nhập, số âm, sai kiểu hoặc ngoài miền số nguyên an toàn → `400 VALIDATION`.
- 4a. Còn đơn chưa kết thúc → `409 CON_DON_CHUA_KET_THUC` kèm mảng `ma_don` ở cấp ngoài `error`. Xử lý đơn trước khi chốt.
- 4b. Ca của người khác hoặc ngoài chi nhánh hiện tại → `403 FORBIDDEN` trước khi xét trạng thái ca hoặc trả danh sách đơn. Ca đã đóng trong phạm vi quyền → `409 CA_DA_DONG`.
- 4c. Chênh lệch khác 0 vẫn cho chốt nhưng app hiển thị cảnh báo đỏ và ghi vào biên bản để chủ chuỗi đối chiếu.
- Đơn huỷ **không** được cộng vào tiền mặt kỳ vọng (điều kiện `trang_thai = 'HOAN_TAT'`).

**Quyết định ngày 12/12/2026.** C15 giữ quyền quản lý mở/chốt, cho chủ chuỗi đọc ca và lịch sử. C16 xác nhận chi nhánh trong body mở ca, đối chiếu dưới khóa dòng người dùng dùng chung với nghiệp vụ nhân viên. C17 chặn mở ca ở chi nhánh tạm nghỉ và cho chốt ca đang tồn tại. C18 tách số liệu tạm tính của ca mở khỏi snapshot của ca đóng. Lịch sử đọc snapshot đã lưu và giữ `null` cho dữ liệu thiếu.

02.01–02.07 đã nghiệm thu. Bốn API đã triển khai và kiểm thử trên Backend local với PostgreSQL local. 02.08 đóng gói giai đoạn 2, chờ review. QA HTTP tạo đơn và chốt ca thuộc giai đoạn 3–4. [Contract ca làm](api-contract.md#13-api-ca-làm-theo-c15c18) · [Evidence giai đoạn 2](week13/evidence/W13-FINAL-02-shifts-employees.md#p-w13-final-0208--nghiệm-thu-và-đóng-gói-giai-đoạn-2)

### UC-05. Cấu hình giá món theo chi nhánh

|                     |                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------- |
| **Tác nhân**        | Chủ chuỗi                                                                       |
| **Điều kiện trước** | Đã đăng nhập, món và chi nhánh tồn tại                                              |
| **Kết quả**         | Dòng `mon_chi_nhanh` được tạo/cập nhật; đơn tạo sau dùng giá mới, đơn cũ giữ nguyên |

**Luồng chính**

1. Chủ chuỗi chọn chi nhánh, nhóm món và món.
2. Nhập giá bán tại chi nhánh và chọn có gửi cờ hết hàng hay không.
3. App gọi `PUT /api/mon/:id/chi-nhanh/:cnid` với `gia_co_ban` và tùy chọn `het_hang`.
4. Server chỉ cho phép `CHU_CHUOI`, kể cả khi thiết lập cho chi nhánh tạm nghỉ.
5. Server kiểm tra giá là số nguyên JSON trong khoảng `0–10.000.000`.
6. Server UPSERT vào `mon_chi_nhanh`. Nếu bỏ cờ `het_hang`, mặc định `false` với dòng mới và giữ cờ với dòng hiện có.
7. App hiển thị lại danh sách; app khách lấy giá mới ở lần gọi thực đơn kế tiếp.

**Luồng thay thế / ngoại lệ**

- 4a. Quản lý hoặc khách gọi PUT → `403 FORBIDDEN`.
- 5a. Giá sai kiểu hoặc có phần lẻ → `400 VALIDATION`. Số nguyên ngoài khoảng → `400 GIA_KHONG_HOP_LE`.
- 6a. Món chưa có dòng ở chi nhánh này → tạo mới; món **không có** dòng `mon_chi_nhanh` sẽ **không hiện** trong thực đơn của chi nhánh đó (đây là cách "không bán món này ở chi nhánh này").
- Chủ chuỗi hoặc quản lý dùng `PATCH /api/mon/:id/chi-nhanh/:cnid/het-hang` với đúng boolean `het_hang`. Quản lý lấy phạm vi theo chi nhánh hiện tại trong DB. PATCH chỉ đổi cờ trên dòng đã có. Bật hết hàng chặn đặt mới và món vẫn hiện trong thực đơn.

### UC-06. Đánh giá món

|                     |                                                          |
| ------------------- | -------------------------------------------------------- |
| **Tác nhân**        | Khách hàng                                               |
| **Điều kiện trước** | Đã đăng nhập; có đơn chứa món đó ở trạng thái `HOAN_TAT` |
| **Kết quả**         | Đánh giá được lưu; điểm trung bình của món thay đổi      |

**Luồng chính**

1. Khách mở lịch sử đơn → chọn đơn đã hoàn tất.
2. Chọn món cần đánh giá, chọn 1–5 sao, nhập nhận xét (≤ 500 ký tự).
3. App gọi `POST /api/danh-gia {don_hang_id, mon_id, so_sao, nhan_xet}`.
4. Server kiểm tra: đơn thuộc đúng khách, trạng thái `HOAN_TAT`, món có trong đơn, chưa đánh giá món này trong đơn này.
5. Server lưu `danh_gia` và trả 201 với dữ liệu đánh giá đã lưu. App tải lại GET đánh giá món hoặc thực đơn để lấy điểm trung bình và số lượt mới.
6. Thực đơn của chi nhánh hiển thị ⭐ trung bình cạnh tên món.

**Luồng thay thế / ngoại lệ**

- 4a. Đơn chưa hoàn tất → `400 DON_CHUA_HOAN_TAT`.
- 4b. Đánh giá trùng (UNIQUE `don_hang_id + mon_id`) → `409 DA_DANH_GIA`.
- 4c. `so_sao` ngoài 1–5 → `400`; nhận xét quá dài → `400`.
- 4d. Đơn của người khác → `403`.
- Không cho sửa/xoá đánh giá trong phạm vi đồ án (ghi rõ ở mục phạm vi).

### UC-07. Xem báo cáo doanh thu

|                     |                                                          |
| ------------------- | -------------------------------------------------------- |
| **Tác nhân**        | Quản lý ca (chi nhánh mình), Chủ chuỗi (mọi chi nhánh)   |
| **Điều kiện trước** | Đã đăng nhập                                             |
| **Kết quả**         | Bảng + biểu đồ doanh thu read-only, tính trực tiếp từ DB |

**Luồng chính**

1. Người dùng chọn khoảng thời gian, chi nhánh (Chủ chuỗi) và cách nhóm: ngày / tuần.
2. App gọi `GET /api/bao-cao/doanh-thu?tu=&den=&chi_nhanh_id=&theo=ngay`.
3. Server kiểm tra quyền theo chi nhánh, kiểm tra `tu ≤ den` và khoảng ≤ 366 ngày.
4. Server query đơn `HOAN_TAT`, nhóm theo `date_trunc('day', hoan_tat_luc AT TIME ZONE 'Asia/Ho_Chi_Minh')`, trả doanh thu, số đơn, giá trị đơn trung bình.
5. App vẽ biểu đồ cột + bảng tổng.
6. Cùng bộ lọc, người dùng chuyển sang tab "Top 10 món" / "Giờ cao điểm" (use case riêng, cùng tham số).

**Luồng thay thế / ngoại lệ**

- 3a. `tu > den` hoặc khoảng quá 366 ngày → `400`.
- 3b. Quản lý ca truyền `chi_nhanh_id` của chi nhánh khác → `403` (server tự gán chi nhánh của họ).
- 4a. Không có đơn nào → trả mảng rỗng; app hiện "Chưa có dữ liệu trong khoảng này", không báo lỗi.
- 4b. Đơn huỷ và đơn chưa hoàn tất **không** được tính vào doanh thu.
- Báo cáo không lưu cache/bảng tổng hợp — dữ liệu đồ án nhỏ, query trực tiếp luôn đúng.

---

## 5. Phạm vi KHÔNG làm (dán vào mục Giới thiệu của báo cáo)

Hệ thống tập trung vào nghiệp vụ bán hàng tại quầy của một chuỗi 3–10 chi nhánh và **không** bao gồm: website quản trị (toàn bộ thao tác quản lý chỉ có trên app Android); tích hợp cổng thanh toán hoặc API ngân hàng (chuyển khoản chỉ được **ghi nhận thủ công** và đối chiếu khi chốt ca, hệ thống không xác nhận được tiền đã vào tài khoản hay chưa); giao hàng tận nơi, đặt mang đi và đặt trước; quản lý kho nguyên liệu, định lượng công thức và nhà cung cấp; in hoá đơn bằng máy in nhiệt; thông báo đẩy (push notification) — đơn mới chỉ báo bằng âm thanh và badge **trong app** đang mở; chế độ offline (app yêu cầu có mạng); upload ảnh món từ app (ảnh dùng URL có sẵn); đa ngôn ngữ, đa tiền tệ; phân tích dự báo bằng AI; nhật ký thao tác chi tiết (audit log), sửa/xoá đánh giá, hoàn tiền trực tuyến và chương trình khách hàng thân thiết nhiều hạng. Ứng dụng Flutter về lý thuyết build được cho iOS nhưng đồ án **chỉ kiểm thử trên Android**; hệ thống cũng chỉ phục vụ **một chuỗi** duy nhất, không phải nền tảng SaaS cho nhiều chuỗi thuê chung.

---

## 6. Ghi chú bổ sung cho schema

Ba chi tiết phát sinh từ sơ đồ use case, cần thêm vào `db/schema.sql`:

- `ca_lam.tien_chenh_lech BIGINT` và `ca_lam.trang_thai` (`DANG_MO` / `DA_DONG`) — phục vụ UC-04.
- `don_hang.ma_client UUID UNIQUE` — chống tạo đơn trùng khi mất mạng (UC-01, luồng 7a).
- `danh_gia` có `UNIQUE (don_hang_id, mon_id)` — chặn đánh giá trùng (UC-06).

---

## Cập nhật checkpoint tuần 11 – 29/11/2026

Giữ nguyên phạm vi và đặc tả Use Case đã xác định
trong hồ sơ phân tích tuần 9.

### Kết quả kiểm thử thực tế

App Admin Android:

- Đăng nhập bằng tài khoản quản lý: PASS.
- Hiển thị thông tin người dùng và vai trò: PASS.
- Hiển thị thực đơn từ backend: PASS.

App Client Flutter:

- Hiển thị thực đơn, hình ảnh và giá món: PASS.
- Nhập mã QR bàn thủ công: PASS.
- Xác thực bàn và chi nhánh qua backend: PASS.

### Đính chính kỹ thuật

Mã QR bàn sử dụng chuỗi hex 32 ký tự,
không phải định dạng UUID có dấu gạch ngang.

### Phạm vi chưa nghiệm thu

- Quét QR bằng camera.
- Luồng tạo đơn hàng hoàn chỉnh.
- Quản lý và chuyển trạng thái đơn hàng.
- Quản lý thực đơn, bàn và ca làm.
- Báo cáo, khuyến mãi và nhân viên.
- Lịch sử đơn hàng, đánh giá và tích điểm.

Các nghiệp vụ trên vẫn thuộc phạm vi đề tài
và sẽ tiếp tục được hoàn thiện, kiểm thử
trong các mốc tuần 12–15.

Kết quả kiểm thử tuần 11 không đồng nghĩa
toàn bộ Use Case đã hoàn thành.

## 7. Áp dụng CC–KT cho use-case

Các quy tắc CC–KT ở contract §16 áp dụng cho phân tích, tiếp nhận, thay đổi và nghiệm thu của P1–P4 trên Backend, Android, Flutter và tài liệu. Dùng CC để xác lập căn cứ, bằng chứng và phạm vi trình PM. Dùng KT để ghi nhận bản chất công việc sau khi có kiểm chứng. Giữ định nghĩa lịch sử và ghi rõ mã không phát sinh. [Quy trình đầy đủ trong AGENTS](../AGENTS.MD#12-quy-trình-cckt) · [Định nghĩa chính thức §16](api-contract.md#16-quản-trị-thay-đổi-theo-cckt) · [Bảng đối chiếu 04.04](week13/evidence/W13-FINAL-04-order-status.md#0404--patch-trạng-thái-log-điểm-và-chính-thức-hóa-cckt)

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng 04.04 | Áp dụng 04.05-A | Áp dụng 04.05-A.1 | Áp dụng Round 1 |
| --- | --- | --- | --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. State machine P1 và oracle ID, tiền, điểm ở PATCH-A/N/D. | Áp dụng. GA-01/02 đối chiếu đúng đích và snapshot. PG19–PGF là acceptance dự kiến. | Áp dụng. Đối chiếu system identifier qua control file và SQL, kiểm baseline độc lập trên QA. | Áp dụng. Oracle SQL riêng kiểm DTO, log, điểm, chốt ca và 50 mục acceptance. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Guard số, điểm nguyên tử, log và rollback ở PATCH-N/D/T. | Áp dụng. GA-02, GA-05/06 kiểm snapshot, exit guard, đóng phiên và không ghi. | Áp dụng. So snapshot 19/19 hai đầu trên cả hai cluster, xác minh các phiên trước khi dừng. | Áp dụng. Khóa worker, kiểm FK, rollback và so đủ 19 bảng trước và sau COMMIT cleanup. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Chặn so quyền bằng số bị làm tròn và che dữ liệu ngoài phạm vi ở PATCH-A03/A07/N06. | Áp dụng. Kết nối đúng loopback qua guard, không xuất credential, không dùng quyền ngoài cấp. | Áp dụng. ACL NTFS, IPv4 loopback, SCRAM, từ chối sai đích và lọc artifact. | Áp dụng. C19 kiểm 404 chung, guard ghim danh tính cluster và artifact loại credential/capability. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Quyền theo vai trò, chi nhánh hiện tại và chủ đơn ở PATCH-A. | Áp dụng. GA-03/05 đối chiếu ACL với quan hệ ledger. Chặn phiên ngoài phạm vi. | Áp dụng. Kiểm HBA thật, quyền hiệu lực từng bảng/sequence và ownership ledger hai role. | Áp dụng. Kiểm vai trò, chi nhánh hiện hành, hai role QA và quyền SELECT danh_gia duy nhất. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng đánh giá bảo toàn. DTO mutation giữ đúng sáu trường và không mở ra capability ở PATCH-N/D. | Áp dụng. Artifact chỉ chứa metadata cần thiết, count/hash và kế hoạch oracle DTO. | Áp dụng. Guard tách khỏi cấu hình app. Bằng chứng chỉ có metadata, count, hash và định nghĩa constraint. | Áp dụng. Đối chiếu DTO xác thực không có UUID, và phạm vi snapshot theo hợp đồng. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Giữ chuyển trạng thái, công thức điểm và lượt voucher ở PATCH-A/D/T08. | Áp dụng. PG19–PG25 và PG18X bám C18–C25, giữ quy tắc đã nghiệm thu. | Áp dụng ở mức đối chiếu phạm vi. Giữ C18–C25 và ma trận 50 mục. Readiness chứng minh điều kiện QA. | Áp dụng. PostgreSQL thật kiểm state machine, tiền sau giảm, điểm và giao thoa C18. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Parser và Unicode/NUL dùng cùng quy ước public ở PATCH-P/V. | Áp dụng. Giữ format snapshot/manifest, guard và cách nhận diện phiên lịch sử. | Áp dụng. Giữ thuật toán snapshot lịch sử, baseline tách riêng và định danh PID cùng backend_start. | Áp dụng. Giữ manifest lịch sử, ma trận 50 mục và đối chiếu 1.040 định danh test cũ. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Bảo toàn GET, C19 và các suite cũ qua Double Verification. | Áp dụng. Giữ source/adapter và tham chiếu acceptance liên module cùng ứng viên. | Áp dụng. Giữ nguyên adapter và test lịch sử. Adapter Gate B được đề xuất riêng sau phê duyệt. | Áp dụng. Bàn giao HTTP/contract P2/P3, giữ consumer và phân công hiện tại. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. INT4211 C.3 và UC-03/04 đối chiếu lỗi, quyền, transaction và điểm. | Áp dụng. Ma trận bám §13–16, UC-01/03/04 và evidence INT4211 đã đối chiếu. | Áp dụng. Giữ căn cứ INT4211 C.3, §13–16 và UC-01/03/04 cho acceptance nghiệp vụ. | Áp dụng. Đối chiếu C18–C25, INT4211 C.3, UC-01/03/04 và evidence QA. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng đánh giá phạm vi cho từng hạng mục. Chỉ thay PATCH và adapter trực tiếp, giữ khóa hiện hành. | Áp dụng. Chỉ khảo sát đọc, chọn prerequisite nhỏ nhất và đưa lựa chọn môi trường cho PM. | Áp dụng. Chỉ cấp quyền thử nghiệm cần thiết trên cluster mới và dùng advisory lock có timeout. | Áp dụng. Chỉ thay adapter/test, quyền đọc QA, Postman và tài liệu theo phạm vi PM. |

| Mã | Định nghĩa lịch sử | Áp dụng 04.04 | Áp dụng 04.05-A | Áp dụng 04.05-A.1 | Áp dụng Round 1 |
| --- | --- | --- | --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Giữ state machine, giao thức transaction và quy tắc điểm, log, voucher của P1. | Áp dụng. Giữ nguyên phần P1, guard, test/support đã nghiệm thu và manifest 87. | Áp dụng. Giữ nguyên source P1, schema/seed, guard và harness lịch sử theo manifest 87 file. | Áp dụng. Kế thừa nguyên trạng production source, schema/seed và guard lịch sử 04.04. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Bổ sung HTTP mock, oracle, lỗi từng bước ghi và hồi quy cho phần kế thừa. | Áp dụng. Bổ sung khảo sát đọc, negative control và kế hoạch kiểm chứng trước runtime. | Áp dụng. Bổ sung guard, probe và minh chứng môi trường QA độc lập ngoài repo. | Áp dụng. Thêm Runtime QA, oracle, hồi quy và bằng chứng tương thích Backend. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Áp dụng. Sửa parser, chặn NUL, bảo vệ ID/tiền/biên INTEGER và kiểm kết quả UPDATE điểm. | Không phát sinh. | Không áp dụng. Phạm vi là điều kiện môi trường QA. | Không áp dụng. Lượt chạy không ghi nhận lỗi source sản phẩm cần sửa. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không phát sinh. | Không phát sinh. | Không áp dụng. Các chức năng đã đặc tả giữ nguyên phạm vi nghiệm thu trước đó. | Không áp dụng. Hành vi C18–C25 hiện hành đã được kiểm. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Áp dụng. Đồng bộ giới hạn 255 Unicode code point theo quyết định C22. | Không phát sinh. | Không áp dụng. Kế hoạch acceptance nghiệp vụ giữ nguyên. | Không áp dụng. Phạm vi Round 1 tập trung kiểm thử và bàn giao. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không phát sinh. | Không phát sinh. | Không áp dụng. Cluster, guard và probe là hạ tầng chuẩn bị QA. | Không áp dụng. Không có chức năng nghiệp vụ mới. |

## 8. Giai đoạn 5 · Thực đơn, bàn và QR

05 Round 1 xác minh hai nhánh public và admin. UC-01 dùng QR hex32 để tra đúng bàn/CN rồi lấy menu. Giá 0, hết hàng, ngừng bán và chưa cấu hình có ý nghĩa riêng. Quote lấy giá server. Create kiểm bàn/CN/ca và giữ idempotency. UC-03 sử dụng quyền actor hiện hành khi ghi trạng thái, kể cả khi scope đổi trong lúc request đang xử lý. UC-05 giữ C14, owner thiết lập giá và manager chỉ đổi cờ trong CN hiện hành. Gán tùy chọn/topping thay toàn bộ liên kết nguyên tử, đồng thời giữ snapshot đơn hàng lịch sử.

Backend QA gồm 10 ca PostgreSQL và bộ hồi quy mặc định 30 file. Thiết bị, camera và xuất ảnh thuộc 08.07. Postman độc lập thuộc 07.03. [Contract §17](api-contract.md#17-thực-đơn-bàn-và-qr--giai-đoạn-5-round-1) · [Evidence Round 1](week13/evidence/W13-FINAL-05-menu-boards-qr.md)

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
