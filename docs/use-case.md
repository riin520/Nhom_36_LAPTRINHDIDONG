# Use Case hiện hành — Nhóm 36

**Cập nhật 28/12/2026 · Baseline 8d56305.** Bản [tuần 9](week9/final.pdf) và [tài liệu trước đồng bộ](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/8d5630551577511dba51f5b35744157c036792c4/docs/use-case.md) giữ nguyên thiết kế, quyết định C14 và các đặc tả theo checkpoint. Bản này phản ánh hệ thống sau PR #17–21.

## 1. Tác nhân

- Khách vãng lai: quét QR, gọi món không cần tài khoản, dùng UUID đơn để theo dõi/hủy đơn của mình.
- Khách thành viên (KHACH): thêm đăng ký/đăng nhập, lịch sử đơn, điểm, đánh giá đơn đã hoàn tất.
- Quản lý chi nhánh (QUAN_LY): điều hành chi nhánh hiện hành do DB xác định, không có quyền quản trị dữ liệu toàn chuỗi.
- Chủ chuỗi (CHU_CHUOI): quản trị toàn chuỗi, phân công quản lý. Không mở/chốt ca thay quản lý.

Ba vai trò trong DB, bốn tác nhân nghiệp vụ vì guest không lưu thành vai trò. Không có vai trò PHUC_VU/PHA_CHE trong bản cuối.

| Chức năng | Guest | Thành viên | Quản lý | Chủ chuỗi |
| --- | --- | --- | --- | --- |
| Quét QR, menu, tùy chọn/topping, đặt đơn, theo dõi | Có | Có | — | — |
| Hủy đơn của mình khi chờ pha | UUID | JWT | — | — |
| Lịch sử, điểm, đánh giá | — | Có | — | — |
| Đăng nhập | — | Có | Có | Có |
| Đổi mật khẩu cá nhân (Admin) | — | — | Có | Có |
| Đọc thực đơn quản trị | — | — | CN mình | Toàn chuỗi |
| Cấu hình danh mục, gán tùy chọn/topping, giá riêng/hàng loạt | — | — | — | Có |
| Báo hết hàng/mở bán lại | — | — | CN mình | Theo CN |
| Xem đơn, đổi trạng thái hợp lệ | — | — | CN mình | Toàn chuỗi |
| Quản lý bàn, QR và xuất ảnh | — | — | CN mình | Theo CN |
| Mở/chốt ca của mình | — | — | Có | — |
| Xem ca, tổng quan, báo cáo | — | — | CN mình | Toàn chuỗi |
| Xem voucher | — | — | Mã áp dụng CN mình | Toàn chuỗi |
| Tạo/sửa/bật tắt voucher | — | — | — | Có |
| Quản trị quản lý: tạo/sửa/khóa/reset mật khẩu | — | — | — | Có |
| Cập nhật chi nhánh | — | — | — | Có |

## 2. Sơ đồ Use Case

### Khách gọi món

![Use Case khách](week15/diagrams/usecase-khach.svg)

### Vận hành thực đơn, đơn và bàn

![Use Case vận hành](week15/diagrams/usecase-van-hanh.svg)

### Ca, báo cáo và quản trị chuỗi

![Use Case quản trị](week15/diagrams/usecase-quan-tri.svg)

[PNG, SVG và nguồn DOT](week15/diagrams/README.md).

## 3. Đặc tả use case trọng tâm

### UC-01. Đặt món bằng QR

Tác nhân: guest hoặc thành viên. Tiền điều kiện: bàn QR hợp lệ, chi nhánh hoạt động, có ca mở khi đặt; món có giá và đang bán. Luồng: quét QR (mã hex, không dùng id) → lấy menu đúng chi nhánh → chọn tùy chọn, topping 1–5 phần, số lượng → giỏ → gọi báo giá server, có thể áp mã → chọn tiền mặt/chuyển khoản → tạo đơn với UUID và báo giá dự kiến → nhận mã đơn, trạng thái CHO_PHA. Ngoại lệ: QR sai/bàn tắt, hết hàng, ca chưa mở, voucher sai, báo giá thay đổi (409: tính lại và xác nhận), UUID trùng khác ý định. Hậu điều kiện: đơn và snapshot, ca, log, lượt voucher ghi cùng transaction; không ghi đơn nếu thất bại.

### UC-02. Áp mã giảm giá (mở rộng UC-01)

Kiểm mã theo hiệu lực, lượt, tổng tối thiểu và phạm vi toàn chuỗi/tập CN; check trả kết quả không tiêu lượt. Khách có thể bỏ/đổi mã. Khi tạo đơn server kiểm lại và cập nhật lượt trong transaction; nếu không còn thỏa điều kiện, app báo lỗi và cho sửa giỏ.

### UC-03. Cập nhật trạng thái đơn và theo dõi

Admin lấy hàng đợi theo phạm vi, polling và âm báo theo thiết kế; quản lý/chủ chuỗi chuyển CHO_PHA → DANG_PHA → HOAN_TAT, hoặc HUY khi được phép kèm lý do. Khách đọc đơn, chỉ hủy của mình khi CHO_PHA. Đơn đã kết thúc không chuyển tiếp. Hoàn tất cộng điểm cho thành viên và ghi log trong transaction. App Client polling để theo dõi; âm báo, camera và các tình huống vòng đời cần bằng chứng thiết bị.

### UC-04. Mở và chốt ca

Quản lý mở ca của mình tại CN hiện hành với tiền đầu ca. Chỉ một ca đang mở mỗi CN và mỗi quản lý. Chốt ca khi không còn đơn đang xử lý; nhập tiền mặt và chuyển khoản thực tế, xem doanh thu và lệch tiền. Có thể chốt khi lệch tiền nhưng phải hiển thị cảnh báo. Chủ chuỗi xem, không mở/chốt thay.

### UC-05. Cấu hình giá món theo chi nhánh

Chủ chuỗi tạo món với nhóm, tên, mô tả, URL ảnh, phạm vi và giá riêng; có thể gửi một request tạo món kèm cấu hình giá. Sửa giá một CN hoặc nhiều CN, giá nguyên 0–10.000.000 đồng. Cập nhật hàng loạt giữ cờ hết hàng và cấu hình CN không chọn. Quản lý xem danh mục, báo hết/mở bán lại tại CN mình; không sửa giá. Xóa món đã có ràng buộc đơn có thể bị từ chối, dùng ngừng bán khi phù hợp.

### UC-06. Đánh giá món

Thành viên đăng nhập, đơn thuộc chính mình và HOAN_TAT. Chọn món trong đơn, 1–5 sao, nhận xét tùy chọn tối đa 500 ký tự. Mỗi món/đơn chỉ đánh giá một lần. Đánh giá hiển thị cùng thực đơn; không sửa/xóa đánh giá qua API.

### UC-07. Xem báo cáo

Chủ chuỗi chọn toàn chuỗi hoặc CN; quản lý chỉ CN mình. Chọn khoảng ngày phù hợp, xem doanh thu ngày/tuần, theo CN (chủ chuỗi), top 10 món và giờ cao điểm. Chỉ tính đơn HOAN_TAT, ngày theo Việt Nam. Dashboard tổng hợp ngày/tháng và trạng thái vận hành tách với báo cáo lịch sử.

## 4. Mở rộng trong phạm vi đề 1

Sau mốc W13, PR17 bổ sung đổi mật khẩu, reset quản lý, tổng quan, sửa chi nhánh và màn hết hàng; PR19 bổ sung phạm vi voucher, số phần topping, bảo vệ báo giá, cấu hình giá; PR20/21 hoàn thiện giao diện và hiển thị. [Lịch sử và giới hạn phạm vi](week15/FINAL.md#2-các-thay-đổi-sau-khi-chốt-thiết-kế).

Không có thanh toán online, đổi điểm, web admin hoặc vai trò mới trong bản chốt. Xem [API](../api.md), [hợp đồng](api-contract.md) và [QA](week15/QA-RELEASE.md) để phân biệt thiết kế hiện hành với mức độ đã nghiệm thu.
