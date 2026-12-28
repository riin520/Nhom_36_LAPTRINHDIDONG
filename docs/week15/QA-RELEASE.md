# QA, nghiệm thu và đóng gói cuối kỳ

**Tổng hợp 28/12/2026 · Baseline sản phẩm 8d5630551577511dba51f5b35744157c036792c4.**

## 1. Kết quả theo thời điểm và đối tượng

| Mốc | Đối tượng / môi trường | Kết quả ghi nhận | Bảo lưu |
| --- | --- | --- | --- |
| 29/11 — W11 | Backend, Postman, Render từ iPhone 5G, emulator | 70/70 backend; 4 request, 10 assertion Newman; ảnh hai app | Không phải bộ cuối. [Hồ sơ](../week11/evidence/) |
| 14/12 — W13 Rev10 | Backend Node20, PostgreSQL QA độc lập | 920 PASS, 0 FAIL, 200 SKIP; parity 34/34; gate 9/9 cục bộ có bảo lưu, MASTER 54/71 | Node24 và SQL trước T01 là lịch sử; không quy đổi thành coverage. [Chứng cứ](../week13/evidence/W13-FINAL-07-release-acceptance.md) |
| 23/12 — PR #19 | Ứng viên Backend BE01–06 | 929 PASS, 0 FAIL, 202 SKIP; schema mới 5/5, migration 4/4, bảo toàn 19 bảng dữ liệu cũ trong QA | 200 opt-in lịch sử và 2 ca QA riêng; không khẳng định đã kiểm migration production trực tiếp. [Bàn giao](../week13/HANDOVER-FINAL-BACKEND-COMPLETION.md) |
| 27/12 — PR #20 | Flutter, commit 9ab5f39 | 9/9 test, gồm đơn giá 40.000 đ/thành tiền 80.000 đ; analyze 34 info, 0 warning, 0 error; debug build đạt | Analyze mặc định trả 1 do info; lock baseline giữ nguyên. [PR](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/20) |
| 27/12 — PR #21 | Android Admin 8217247, bf98fa2, 0394765 | 32 PASS/0 FAIL/0 SKIP; build Debug, unit test, lint, Release đạt ở các lượt hoàn thiện; lint cuối 0 lỗi, 173 cảnh báo; menu card debug build đạt | Số liệu handover ứng viên; thiết bị NOT RUN trong báo cáo dev, PM xem emulator sau đó. [PR](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/21) |
| 27/12 — PM | Emulator hai app | RT09–14 6/6 theo checklist PM; xem trực tiếp đơn có topping, phạm vi voucher quản lý, thực đơn và card cuối; tiền hiển thị đã sửa ở PR20 | Không ghi nhận RT15/16 hay tất cả ca xoay/mất mạng/camera/QR export là PASS; 429 xuất hiện và phục hồi sau khi chờ |
| 27/12 — release | Worktree detached sạch từ main, Java 17, Flutter 3.47.5 | Admin assembleRelease thành công, Flutter build APK release thành công; hai APK ký v2/v3 và verify đạt | pub get thay 2 dependency transitive liên quan test; lock được restore, không commit thay đổi; không nói đã chạy lại mọi unit test trên main |
| 27/12 — cloud | Render main, Node 20.20.2, npm ci | Checkout đúng 8d56305, build successful, API chạy cổng 10000, kết nối CSDL thành công, service live 19:18:54 ICT | Log do PM cung cấp; không phải đợt kiểm thử cloud mới ở ngày tổng hợp |

## 2. Checklist nghiệp vụ phục vụ báo cáo/demo

Đây là ma trận chọn lọc để tái hiện và truy vết, không phải 28 ca vừa chạy. “Có bằng chứng” chỉ ở môi trường/phiên tương ứng trong mục 1. Các thao tác ghi dùng dữ liệu demo, không chạy thử trên tài khoản/dữ liệu thật ngoài phạm vi được phép.

| ID | Thao tác | Kỳ vọng | Bằng chứng/trạng thái |
| --- | --- | --- | --- |
| B01 | GET /health | 200, DB true; 503 nếu DB lỗi | W11 cloud, QA backend |
| B02 | Login sai / token hết hạn / tài khoản khóa | 401/403 đúng, không lộ hash | Backend QA |
| B03 | Quản lý truy cập tài nguyên CN khác | 403 hoặc kết quả lọc đúng scope | Backend QA, C14 |
| B04 | Chủ chuỗi tạo/sửa danh mục; quản lý chỉ đọc | Quyền theo C14 | Backend QA |
| B05 | Cấu hình giá riêng và hàng loạt, giá 0 hợp lệ | Giá nguyên; giữ cờ hết hàng và CN không chọn | BE04, Admin ứng viên |
| B06 | Tắt/bật bán tại CN | Thực đơn đúng trạng thái CN | PM RT13 |
| B07 | Quét QR hợp lệ / bàn tắt hoặc QR cũ | Đúng bàn; bàn tắt bị từ chối, không ghi đơn | PM RT09; test bàn tắt ghi nhận thông báo |
| B08 | Chọn size/đường/đá/topping 1–5 | Tính số phần, validate đúng | BE02, PM RT10 |
| B09 | Thiếu tùy chọn bắt buộc, topping sai | 400; không tạo đơn | Backend QA |
| B10 | Thêm giá giả vào request Postman | Server bỏ qua giá giả, tiền tính từ DB | W13 QA; tái hiện trong demo |
| B11 | Voucher hợp lệ/sai/hết hạn/tắt | Đúng tiền, thông báo; check không tiêu lượt | Backend QA, PM RT10/11/14 |
| B12 | Voucher nhiều CN, quản lý CN khác | Chỉ xem đúng CN; chủ chuỗi quản trị | BE01, PM xem voucher |
| B13 | Giá/voucher đổi giữa quote/create | 409 BAO_GIA_DA_THAY_DOI; báo lại, không ghi | BE03, integration test |
| B14 | Gửi lại cùng UUID cùng ý định | 200 replay, không trùng đơn | Backend QA |
| B15 | UUID khác ý định hoặc principal | 409, không lộ đơn | Backend QA; provenance legacy bảo lưu |
| B16 | Đặt guest, Admin thấy topping/snapshot | Món, số phần, tiền khớp | PM RT10, xem trực tiếp |
| B17 | Thành viên đặt, chuyển trạng thái đến hoàn tất | CHO_PHA → DANG_PHA → HOAN_TAT | PM RT11 |
| B18 | Hủy đơn guest/thành viên | Chỉ hủy đơn mình khi CHO_PHA | Backend QA |
| B19 | Tích điểm, lịch sử, đánh giá sau hoàn tất | floor(thanh_tien/10000), một review/món/đơn | PM RT12; Rev10 B06 |
| B20 | Mở hai ca đồng thời/chốt ca khi còn đơn | 409; một ca mở/CN, đúng phạm vi | W13 QA |
| B21 | Chốt ca với số tiền thực nhập | Doanh thu chỉ đơn hoàn tất; lệch tiền có cảnh báo | W13 QA |
| B22 | Doanh thu/top món/giờ cao điểm | Tổng tiền, khoảng thời gian và scope chính xác | W12/W13 QA |
| B23 | Tạo/khóa/điều chuyển quản lý, đổi/reset mật khẩu | Không leo quyền; điều chuyển theo điều kiện ca | W13 Rev10, PR17 source; smoke thiết bị chưa đủ |
| B24 | Mở/đóng popup voucher, đổi/bỏ áp, chuyển tab | Không crash, giá cập nhật | PM RT14 |
| B25 | Danh mục, giỏ, theo dõi: định dạng tiền | 40.000 đ, 80.000 đ; không đổi giá trị | PR20 test |
| B26 | Card thực đơn, menu ba chấm, quyền thao tác | Gán/sửa/giá/xóa cho chủ chuỗi; báo hết tại màn riêng | PM xem card cuối; test menu trên máy thật chưa đủ |
| B27 | Âm báo, camera/QR export, bàn phím, xoay, mạng lỗi | Phản hồi/giữ draft, thử lại phù hợp | Cần bằng chứng thiết bị thật/ca cụ thể |
| B28 | Cài APK release và gọi API HTTPS | Cả hai ứng dụng khởi động, login/menu/health | Verify chữ ký đạt; PM cần lưu bằng chứng cài/chạy bản release |

## 3. Hai APK release

Vị trí đóng gói trên máy PM: thư mục riêng N36_RELEASE_PACKAGE. Các APK không được đưa vào repo tài liệu này; gửi/nộp đúng file đã ký.

| Tệp | SHA-256 |
| --- | --- |
| N36-Admin-release.apk | `b105329be55831f67de08c5b6518795d6bf4e2360ed85213c20212b8378254e5` |
| N36-Client-release.apk | `7ec71a225b9ac87f25635ee11bd414691d8d5de219631ff87002ce80f883f5a1` |

Cả hai: một signer, RSA 2048, APK Signature Scheme v2/v3 true, v1 false; chứng thư CN=Nhom 36, OU=INT4211. SHA-256 certificate digest `5d22736aa5e12b2e4faa2e47350035522602f32df7d90040a92a46de1b17ab2d`. Không lưu keystore, mật khẩu hay khóa riêng trên Git. [Hướng dẫn build và ký](../DEPLOY.md).

## 4. Bằng chứng cần chụp bổ sung cho báo cáo

- Ảnh mới từ hai ứng dụng đã ký: Admin tổng quan/đơn/chi tiết topping, thực đơn/card và popup, bàn/QR, ca, báo cáo, voucher/phân quyền; Client QR, menu, tùy chọn, giỏ/voucher, theo dõi, tài khoản/lịch sử/điểm/đánh giá.
- Ảnh màn Render deploy 8d56305, log live/health; ảnh verify chữ ký APK hoặc đoạn log thật.
- [Insights → Contributors](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/graphs/contributors) và kiểm danh tính/commit có ý nghĩa của từng thành viên. Không dùng tỷ lệ phân công thay tỷ lệ commit, không tạo biểu đồ giả.
- Video thật 5–8 phút có thuyết minh; ký bảng đóng góp; xác nhận tài khoản demo được phép chia sẻ; PDF báo cáo cuối theo yêu cầu.

Ảnh W11 giữ nguyên để minh họa tiến trình. Sơ đồ [ở đây](diagrams/README.md) là bản thiết kế hiện hành, không thay cho ảnh chụp thiết bị.
