# W13-FINAL-01 · Evidence nội bộ danh sách chi nhánh và phân quyền C14

Nhánh `feat/p4-final-backend`, baseline `5123eae`. Revision Backend P1 dùng để đối chiếu là `c3b4a2c` (PR #7). Quyền thực đơn C14 theo quyết định điều chỉnh nghiệp vụ ngày 12/12/2026. Hồ sơ này giữ nguyên điểm đóng góp tạm tính 70% của P1.

## A. API danh sách chi nhánh đã nghiệm thu

P1 đã đặc tả `GET /api/chi-nhanh` trong AGENTS, định nghĩa schema và cung cấp cơ chế xác thực/phân quyền. Baseline có route bàn theo chi nhánh, chưa có route danh sách chi nhánh. P4 bổ sung controller, router, mount, contract mục 11 và test. CN-SQL-06 là kiểm thử hồi quy route bàn của P1. [Đặc tả](../../../AGENTS.MD) · [Contract mục 11](../../api-contract.md#11-api-danh-sách-chi-nhánh) · [Controller chi nhánh](../../../backend/src/controllers/branchController.js) · [Router chi nhánh](../../../backend/src/routes/branches.js) · [Router bàn](../../../backend/src/routes/boards.js)

| Lượt đã thực hiện | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| HTTP mock chi nhánh | 14 | 0 | 0 |
| PostgreSQL local chi nhánh | 6 | 0 | 0 |
| Hồi quy khi tắt các cờ SQL | 174 | 0 | 38 |

Đợt QA chi nhánh có **180 ca duy nhất đạt**, gồm 174 ca hồi quy đã bao gồm 14 ca mock, cộng 6 ca PostgreSQL chi nhánh. Các suite PostgreSQL nhân viên, khuyến mãi và báo cáo không chạy lại trong đợt đó. PostgreSQL local xác nhận oracle 5 chi nhánh trong lúc có fixture và oracle 10 bàn ở CN-SQL-06. [HTTP mock](../../../backend/test/branches.test.js) · [PostgreSQL integration](../../../backend/test/branches.integration.test.js)

| Bảng | Trước | Sau | So sánh SHA-256 |
| --- | ---: | ---: | --- |
| `chi_nhanh` | 3 | 3 | Trùng |
| `nguoi_dung` | 6 | 6 | Trùng |
| `ban` | 30 | 30 | Trùng |
| `ca_lam` | 45 | 45 | Trùng |
| `don_hang` | 66 | 66 | Trùng |
| `ma_giam_gia` | 3 | 3 | Trùng |
| **Tổng** | **153** | **153** | **Cả sáu bảng giữ nguyên** |

Sau cleanup còn 0 fixture người dùng và 0 fixture chi nhánh. Đợt QA chi nhánh chưa merge hoặc deploy. Lượt triển khai C14 01.03/01.04 không chạy lại SQL; lượt 01.05 chạy riêng PostgreSQL C14 và chi nhánh. Bốn file chi nhánh và test giữ hash cũ. `app.js` giữ mount chi nhánh và thêm một dòng mount riêng cho parser PUT/PATCH cấu hình món. Nội dung contract đến hết mục 11 giữ nguyên.

## B. C14 · Triển khai và HTTP mock ở 01.03/01.04

Các ô **PENDING** bên dưới phản ánh trạng thái trước 01.05. Kết quả chạy PostgreSQL sau đó nằm trong [phần C](#postgresql-local). Trạng thái nghiệm thu hiện tại nằm trong [phần D](#d-w13-final-0106--nghiệm-thu-và-đóng-gói-giai-đoạn-1).

Tại revision P1 và baseline, `products.js` dùng A cho phần lớn route ghi và chỉ xác thực ở năm GET quản trị. Hai DELETE đã dùng C. `monGet` chưa ép phạm vi chi nhánh cho quản lý và có thể trùng `$1` giữa JOIN và bộ lọc. PUT giá dùng `het_hang ?? false` rồi ghi đè cờ khi cập nhật. Quyết định chủ chuỗi độc quyền ghi dữ liệu dùng chung và giá thuộc C14. [Router sản phẩm](../../../backend/src/routes/products.js) · [Controller sản phẩm](../../../backend/src/controllers/productController.js) · [Contract mục 12](../../api-contract.md#12-api-quản-trị-thực-đơn-theo-c14)

| Mã ghi nhận | Mã nhiệm vụ | Thành phần hoặc chức năng | Source và revision gốc | Nội dung P1 đã thực hiện | Nội dung còn thiếu hoặc lỗi phát hiện | Nội dung P4 thực hiện | File thay đổi | Kiểm thử và kết quả | Trạng thái nghiệm thu |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KT-01 · Kế thừa nguyên trạng | 01.03 / 01.04 | Schema, DB helper, middleware, menu công khai và các hàm CRUD dùng chung | `c3b4a2c`, schema, DB, auth, menu và các hàm CRUD ngoài phạm vi sửa | Schema món/chi nhánh, xác thực, quyền, menu công khai, CRUD nền | Các thay đổi C14 nằm ở quyền route và ba luồng GET món, PUT giá, PATCH hết hàng | Giữ nguyên các tệp nền và hàm CRUD dùng chung. Hai khai báo DELETE vẫn dùng C. **Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm!** | Các tệp nền giữ nguyên. Phần quyền router ghi riêng ở KT-05 | C14-01 xác nhận quyền. C14-04 xác nhận menu công khai. Diff đối chiếu các thành phần giữ nguyên | Giữ nguyên. Mock hồi quy đạt |
| KT-02 · Kế thừa và nghiệm thu | 01.02 | GET bàn theo chi nhánh | `c3b4a2c`, route/controller bàn | API danh sách bàn và phân quyền theo chi nhánh | Cần xác nhận router chi nhánh mới không chặn route bàn | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | `branches.integration.test.js` từ đợt QA chi nhánh | CN-SQL-06 đạt. Oracle 10 bàn, mảng rỗng và 403 khác chi nhánh | Đã nghiệm thu PostgreSQL local ở 01.02 |
| KT-03 · Kế thừa và sửa lỗi | 01.03 | Truy vấn GET món | `c3b4a2c`, `productController.js`, `monGet` | LEFT JOIN danh mục và giá chi nhánh, lọc nhóm/trạng thái/tên | Lỗi triển khai placeholder `$1` dùng trùng. Thiếu kiểm phạm vi chi nhánh. `dang_ban` có thể bị lấy từ body GET | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. Đặt tham số chi nhánh trước bộ lọc, dùng bản ghi DB cho phạm vi quản lý và chỉ đọc `dang_ban` từ query | `productController.js`, `products-rbac.test.js` | C14-05 đến C14-13 đạt trong mock | **PENDING** PostgreSQL 01.05 |
| KT-03 · Kế thừa và sửa lỗi | 01.04 | UPSERT giá và xử lý body cấu hình | `c3b4a2c`, `monPutChiNhanh` và parser toàn app | UPSERT theo món/chi nhánh | Bỏ `het_hang` vẫn ghi đè cờ cũ. Ca body `null` ban đầu gặp `500` từ parser toàn app | Dùng giá trị cờ hiện có ngay trong UPSERT khi trường vắng mặt, ánh xạ FK thiếu sang 404. Thêm parser riêng cho hai route cấu hình để body sai cú pháp hoặc kiểu gốc, gồm `null`, trả `400 VALIDATION` | `productController.js`, `products.js`, `app.js`, `products-rbac.test.js` | C14-14 đến C14-20 và C14-23 đạt trong mock sau khi sửa parser cục bộ | **PENDING** PostgreSQL, bao gồm cạnh tranh PUT/PATCH |
| KT-04 · Hoàn thiện phần còn thiếu | 01.01 / 01.02 | GET danh sách chi nhánh | Đặc tả P1 trong `AGENTS.MD`, `c3b4a2c` | Đặc tả quyền, schema và auth nền | Chưa mount endpoint danh sách | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | `branchController.js`, `branches.js`, `app.js`, mục 11, hai file test chi nhánh | 14 HTTP mock và 6 PostgreSQL đạt ở đợt chi nhánh | Đã nghiệm thu PostgreSQL local ở 01.02 |
| KT-05 · Kế thừa và phát triển | 01.03 / 01.04 | Điều chỉnh quyền đọc, ghi danh mục và giá theo C14 | `c3b4a2c`, nhóm A/C trong `products.js` | A và C, middleware, route danh mục và giá | Quyền cũ khác quyết định C14 được duyệt ngày 12/12/2026 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. Năm GET dùng A. Các thao tác ghi danh mục và PUT giá dùng C. Ghi lại quyết định mới và lịch sử quyền | `products.js`, `AGENTS.MD`, `use-case.md`, mục 12, `products-rbac.test.js` | C14-01 đến C14-04 và C14-17 đạt trong mock | **PENDING** PostgreSQL 01.05 |
| KT-06 · Phát triển mới | 01.04 | PATCH hết hàng | `c3b4a2c`, schema `mon_chi_nhanh` và cơ chế xác thực P1 | Có cờ hết hàng và PUT gộp với giá | Thiếu endpoint độc lập theo C14 | P4 phân tích, triển khai và nghiệm thu chức năng mới. Lượt này đã kiểm thử HTTP mock cho PATCH cờ trên cấu hình có sẵn, nghiệm thu PostgreSQL còn chờ | `productController.js`, `products.js`, mục 12, `products-rbac.test.js` | C14-07, C14-08, C14-19 và C14-21 đến C14-24 đạt trong mock | **PENDING** PostgreSQL 01.05 |

Bộ C14 đạt **24 PASS, 0 FAIL, 0 SKIP** trong lượt cuối. Lượt đầu 22 PASS và 2 FAIL do parser toàn app xử lý body `null` trước controller. Hồi quy 14 file, mỗi file một tiến trình và mọi cờ SQL tắt, đạt **198 PASS, 0 FAIL, 38 SKIP**. 38 ca skip gồm 6 chi nhánh, 15 nhân viên, 11 khuyến mãi và 6 báo cáo. Lượt này không kết nối PostgreSQL hoặc dịch vụ ngoài. [Bộ HTTP mock C14](../../../backend/test/products-rbac.test.js)

### Phụ thuộc và backlog

- Android hiện gọi PUT giá với `het_hang=false` trong luồng lưu món. P2 cần bỏ cờ đó khi chỉ sửa giá, kiểm tra lỗi ở request lưu giá, nối PATCH boolean riêng cho quản lý và hạn chế thao tác ghi danh mục theo vai trò. GET quản trị cần xử lý ba trường cấu hình nullable khi món chưa được gán. [Retrofit](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java#L74) · [Luồng lưu món](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/MenuFragment.java#L522)
- Backlog giai đoạn 5 ghi nhận PUT sửa món hoặc nhóm món không gửi đủ trường có thể ghi `null` vào cột bắt buộc. Hai hàm gán tùy chọn/topping có INSERT dựng sai placeholder và xóa liên kết cũ trước khi thêm mà không có transaction. C14-01 chỉ kiểm quyền trên thao tác gán rỗng. Các điểm này và validation CRUD ngoài phạm vi chưa sửa. [Sửa nhóm món](../../../backend/src/controllers/productController.js#L86) · [Sửa món](../../../backend/src/controllers/productController.js#L213) · [Gán tùy chọn](../../../backend/src/controllers/productController.js#L296) · [Gán topping](../../../backend/src/controllers/productController.js#L332)
- 01.05 cần xác minh truy vấn, FK, cập nhật đồng thời và tính nguyên tử trên PostgreSQL local. HTTP mock chỉ xác nhận phạm vi, luồng xử lý và SQL được gửi.

## C. W13-FINAL-01.05 · Parser và PostgreSQL QA

Đối chiếu revision P1 `c3b4a2c` và baseline trước C14 `5123eae`. Nhánh `feat/p4-final-backend` có đúng 12 đường dẫn thay đổi đã ghi nhận trước 01.05. Việc bổ sung parser trong 01.05 thuộc phần triển khai C14 của P4.

| Mã ghi nhận | Phần việc 01.05 | Kết quả và nguồn |
| --- | --- | --- |
| KT-01 · Kế thừa nguyên trạng | Schema và FK, auth/error handler chung, DB helper, menu công khai và source bàn/QR. **Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm!** | Diff với `c3b4a2c` của các thành phần này không có thay đổi. |
| KT-02 · Kế thừa và nghiệm thu | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | HTTP PostgreSQL xác nhận menu công khai ở C14-SQL-09 và API bàn P1 ở CN-SQL-06. |
| KT-03 · Kế thừa và sửa lỗi | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. 01.05 bổ sung bằng chứng PostgreSQL cho placeholder, phạm vi GET và PUT giữ cờ. | C14-SQL-01, 02, 06, 10–12 đạt. `monGet` và `monPutChiNhanh` giữ nguyên từ 01.03/01.04. |
| KT-04 · Hoàn thiện phần còn thiếu | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Chạy lại 6/6 ca PostgreSQL chi nhánh. Bốn file Backend/test chi nhánh giữ hash cũ. |
| KT-05 · Kế thừa và phát triển | **P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết.** Xác nhận quyền đọc/ghi theo quyết định điều chỉnh nghiệp vụ ngày 12/12/2026. Hoàn thiện xử lý lỗi parser C14 của P4. | C14-SQL-04, 05 và C14-25–31 đạt. Không quy phần thiếu trong parser C14 thành lỗi P1. |
| KT-06 · Phát triển mới | P4 phân tích, triển khai và nghiệm thu chức năng mới. Lượt này xác minh PATCH hết hàng và tranh chấp với PUT. | C14-SQL-03, 08, 10–12 đạt trên PostgreSQL. Bằng chứng kỹ thuật chờ BA/PO review và người dùng nghiệm thu. |

[Parser và route C14](../../../backend/src/routes/products.js#L15) · [Controller C14](../../../backend/src/controllers/productController.js#L144) · [Mục 12.5](../../api-contract.md#125-lỗi)

### Parser trước và sau

Lượt tái hiện trước sửa gửi 5 kiểu body trên mỗi route với Express và DB mock. JSON sai cú pháp và `text/plain` trả 400 `VALIDATION`. Body quá lớn, charset không hỗ trợ và content encoding không hỗ trợ đều trả 500 `INTERNAL` trên cả hai route. Có 6 lần logger chung được gọi, không có truy vấn nghiệp vụ. Lượt tái hiện chỉ ghi status, code và số lần gọi logger.

Sau sửa, các lỗi parser được chuyển thành AppError với nội dung cố định ở hai route cấu hình trước khi chuyển tới error handler chung. Auth và kiểm quyền vai trò chạy trước parser. Với PATCH, phạm vi chi nhánh được kiểm tiếp trong controller.

| Parser hoặc trường hợp | Kết quả |
| --- | --- |
| `entity.parse.failed` | 400 `VALIDATION` trên cả hai route HTTP. |
| `request.aborted`, `request.size.invalid` | Mapping nội bộ 400 `VALIDATION` trong C14-31. Ca này không xác nhận client nhận response sau khi transport đã ngắt. |
| `entity.too.large` | 413 `VALIDATION` trên cả hai route HTTP. |
| `charset.unsupported`, `encoding.unsupported` | 415 `VALIDATION` trên cả hai route HTTP. |
| Body rỗng, `null`, array, `text/plain`, hoặc không có body và không có Content-Type | 400 `VALIDATION`. |
| Thiếu token hoặc sai quyền khi gửi malformed/oversized | 401 `UNAUTHORIZED` hoặc 403 `FORBIDDEN` trước parser. |
| Quản lý PATCH khác chi nhánh | Body hợp lệ trả 403 `FORBIDDEN`. JSON sai cú pháp trả 400 `VALIDATION` trước khi vào controller. |

C14-25–31 kiểm tra envelope, logger và truy vấn nghiệp vụ. Tổng **31/31 HTTP/mock tests đạt**, gồm 24 ca cũ và 7 ca mới, trong đó C14-31 kiểm mapping nội bộ. [Mock](../../../backend/test/products-rbac.test.js)

### PostgreSQL local

Guard đọc `backend/.env.test.local` và xác minh PostgreSQL 15.20 trên `127.0.0.1:5432`, database `nhom36_test`, current user và session user `nhom36_tester`, non-superuser và SSL tắt. Adapter cài trước app. Suite dùng HTTP loopback port động và JWT riêng. Chủ chuỗi seed chỉ dùng làm danh tính cho JWT QA. Fixture dùng marker ngẫu nhiên `W13C14-`. Chi nhánh BIGINT vượt miền an toàn cho JavaScript dùng để kiểm fail-closed trong khi vẫn tuân thủ FK của schema. [Guard](../../../backend/test/support/testDatabase.js) · [Adapter](../../../backend/test/support/integrationDatabase.js) · [Fixture và observer](../../../backend/test/support/productIntegration.js)

| Ca | Lượt xác nhận cuối |
| --- | --- |
| C14-SQL-01 | PASS. Chủ chuỗi xem toàn chuỗi hoặc theo chi nhánh. Quản lý mặc định/phạm vi tường minh đúng DB. ID sai, lặp và ngữ cảnh không an toàn bị chặn. |
| C14-SQL-02 | PASS. Kết hợp chi nhánh, nhóm, `dang_ban`, tên. SQL chạy đúng khi đồng thời có JOIN và bộ lọc. Món chỉ có giá B trả ba trường `null` ở A. |
| C14-SQL-03 | PASS. Sau SQL điều chuyển fixture, JWT cũ đọc và PATCH chi nhánh mới. GET/PATCH chi nhánh cũ bị chặn. |
| C14-SQL-04 | PASS. Năm GET dành cho chủ chuỗi và quản lý. Khách bị chặn. Token thiếu/sai/hết hạn, tài khoản thiếu và tài khoản bị khóa trả đúng mã. |
| C14-SQL-05 | PASS. 14 route ghi bị chặn với cả hai vai trò, tổng 28 request. Snapshot 8 bảng danh mục trước/sau trùng. |
| C14-SQL-06 | PASS. PUT tạo mới mặc định hoặc với cờ tường minh, giữ cờ true/false khi bỏ trường, giá biên 0 và 10.000.000, chi nhánh tạm nghỉ. Mỗi cặp có đúng một dòng. |
| C14-SQL-07 | PASS. Hai FK có tên theo schema, thiếu món hoặc chi nhánh đều 404 đúng thông báo. Quyền và validation không làm đổi dữ liệu. |
| C14-SQL-08 | PASS. PATCH đúng vai trò/phạm vi, true/false và lặp, giữ giá, sai payload bị chặn, thiếu dòng trả 404 và không INSERT. |
| C14-SQL-09 | PASS. Menu không token khớp giá/cờ theo mỗi chi nhánh. Món hết hàng vẫn xuất hiện, món ngừng bán hoặc chưa có cấu hình bị loại. Hai route chi nhánh/bàn vẫn đi đúng handler. |
| C14-SQL-10 | PASS. PUT ghi trước PATCH, có chờ khóa thật và response trung gian. |
| C14-SQL-11 | PASS. PATCH ghi trước PUT, có chờ khóa thật và PUT giữ cờ mới nhất. |
| C14-SQL-12 | PASS. PUT chỉ đổi giá sau PATCH tuần tự giữ cờ mới nhất. |

Oracle GET đọc riêng bảng món và cấu hình trong transaction chỉ đọc rồi ghép, lọc và sắp xếp bằng JavaScript. Oracle menu lấy món đang bán có cấu hình thật của chi nhánh. Kết quả PUT/PATCH đối chiếu bằng SELECT riêng. Điều chuyển trong C14-SQL-03 dùng SQL fixture, nên bằng chứng đó chỉ xác nhận middleware tải lại chi nhánh cho request sau điều chuyển. [Suite C14](../../../backend/test/products.integration.test.js)

### Bằng chứng khóa và thứ tự ghi

Mỗi ca khởi đầu với đúng một dòng `30.000/false`. SQL fixture giữ `FOR UPDATE` trên dòng đó. Hai request nghiệp vụ đi qua HTTP thật và dùng hai session khác session gate. `pg_stat_activity` và `pg_blocking_pids()` ghi nhận hai bước chờ trước khi gate commit.

| Ca | Chuỗi chờ ghi nhận | Response theo thứ tự ghi đã xác minh | DB cuối |
| --- | --- | --- | --- |
| C14-SQL-10 | PATCH PID 10248 chờ PUT PID 13772, PUT chờ gate PID 18940 | PUT 200 `35.000/false`, PATCH 200 `35.000/true` | 1 dòng `35.000/true` |
| C14-SQL-11 | PUT PID 4856 chờ PATCH PID 18396, PATCH chờ gate PID 17472 | PATCH 200 `30.000/true`, PUT 200 `35.000/true` | 1 dòng `35.000/true` |

Ca tuần tự C14-SQL-12 cũng trả `35.000/true`. Các ca này chỉ kiểm cạnh tranh giá/cờ hết hàng trên cấu hình món. Luồng điều chuyển đồng thời, khóa tài khoản và mở ca không thuộc bằng chứng concurrency này.

### Snapshot, cleanup và lượt chạy

Cả 19 bảng có snapshot trùng SHA-256 trước/sau, canonical theo biểu diễn JSONB với collation C. Số dòng **1.202 trước và sau**. Không còn fixture ở cả bảy bảng chứa marker. Cleanup giới hạn theo marker, xóa bảng con trước cha và dựa trên FK cascade cho các liên kết fixture. Phiên chờ, HTTP listener và client được giải phóng trước khi dọn. Sequence có thể tăng dù dữ liệu đã dọn và không được reset. Hook dọn dữ liệu cần tiến trình chạy tới bước kết thúc.

| Bảng | Trước → sau | Bảng | Trước → sau |
| --- | ---: | --- | ---: |
| `chi_nhanh` | 3 → 3 | `nguoi_dung` | 6 → 6 |
| `ban` | 30 → 30 | `ca_lam` | 45 → 45 |
| `don_hang` | 66 → 66 | `ma_giam_gia` | 3 → 3 |
| `nhom_mon` | 5 → 5 | `mon` | 32 → 32 |
| `mon_chi_nhanh` | 87 → 87 | `nhom_tuy_chon` | 3 → 3 |
| `tuy_chon` | 9 → 9 | `mon_tuy_chon` | 75 → 75 |
| `topping` | 5 → 5 | `mon_topping` | 76 → 76 |
| `chi_tiet_don` | 136 → 136 | `chi_tiet_don_tuy_chon` | 405 → 405 |
| `danh_gia` | 0 → 0 | `lich_su_diem` | 26 → 26 |
| `don_hang_log` | 190 → 190 | | |

| Lượt thực thi 01.05 | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| C14 mock riêng | 31 | 0 | 0 |
| PostgreSQL C14, chỉ bật `N36_PRODUCT_SQL_TEST` | 12 | 0 | 0 |
| PostgreSQL chi nhánh chạy lại riêng, chỉ bật `N36_BRANCH_SQL_TEST` | 6 | 0 | 0 |
| Hồi quy mặc định 15 file, tắt cả năm cờ SQL | 205 | 0 | 50 |

Tổng hợp 01.05 có **223 ca duy nhất PASS**, không cộng lại mock đã nằm trong hồi quy. 32 ca SQL báo cáo, voucher và nhân viên chưa chạy lại ở 01.05. Chuỗi lệnh chạy từ `backend` gồm `node --check <file>`, `node --test --test-isolation=none test/products-rbac.test.js`, `node --test --test-isolation=none test/products.integration.test.js` và `node --test --test-isolation=none test/branches.integration.test.js` với cờ tương ứng. Hồi quy gọi `node --test --test-isolation=none $file.FullName` riêng cho từng file `*.test.js`.

Backlog CRUD/assignment ở phần B giữ nguyên. 01.05 chưa nghiệm thu toàn bộ tác vụ ghi danh mục của chủ chuỗi. Khi kết thúc lượt QA 01.05, kết quả còn chờ BA/PO review và người dùng nghiệm thu, checkpoint lúc đó là **10/71**. Xem phần D cho quyết định duyệt sau QA.

## D. W13-FINAL-01.06 · Nghiệm thu và đóng gói giai đoạn 1

Ngày 12/12/2026, BA/PO đã review sáu file mới hoặc sửa của 01.05. Người dùng đã duyệt 01.03, 01.04 và 01.05. 01.01 và 01.02 đã được nghiệm thu trước đó. Checkpoint chính thức lúc đóng gói là **13/71 (18,31%)**. Giai đoạn 0 đạt **8/8**, giai đoạn 1 đã nghiệm thu **5/6**, giai đoạn 2–9 chưa triển khai. Tiến độ P4 theo phân công ban đầu giữ **20/24 (83,33%)**.

| Nhiệm vụ | Trạng thái | Đối chiếu source, contract và QA |
| --- | --- | --- |
| 01.01 | DONE — đã nghiệm thu | GET danh sách chi nhánh trả mảng trực tiếp, gồm chi nhánh đang hoạt động và tạm nghỉ trong phạm vi đã cấp. Chủ chuỗi xem toàn bộ, quản lý theo chi nhánh middleware đọc từ DB, khách bị từ chối. |
| 01.02 | DONE — đã nghiệm thu | 14 HTTP mock và 6 PostgreSQL PASS trong đợt chi nhánh; CN-SQL-06 kiểm thử hồi quy API bàn của P1. |
| 01.03 | DONE — duyệt 12/12/2026 | Năm GET quản trị thuộc A. Mười bốn route ghi danh mục thuộc C, trong đó hai DELETE đã dùng C từ revision P1. GET món giữ ba trường cấu hình nullable và chỉ dùng giá trong phạm vi. Menu công khai và QR giữ quyền hiện hành. |
| 01.04 | DONE — duyệt 12/12/2026 | Chủ chuỗi dùng PUT giá, gồm chi nhánh tạm nghỉ. UPSERT giữ cờ nếu bỏ trường khi cập nhật, mặc định false khi tạo mới và ánh xạ FK thiếu. PATCH chỉ đổi boolean trên dòng hiện có, giữ giá và trả đúng bốn trường. |
| 01.05 | DONE — duyệt 12/12/2026 | Parser cục bộ chạy sau xác thực và quyền vai trò; phạm vi PATCH kiểm trong controller. Đã nghiệm thu mapping 400/413/415, 31 mock, 12 PostgreSQL C14 và 6 PostgreSQL chi nhánh chạy lại. Hai thứ tự ghi có bằng chứng chờ khóa và response trung gian ở phần C. |
| 01.06 | Chờ BA/PO review kết quả đóng gói và commit | Đối chiếu source, contract, evidence và chạy final regression. Sau khi được duyệt, checkpoint dự kiến là 14/71 (19,72%). |

Đối chiếu với revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` và baseline giai đoạn 1 `5123eae52e15778c75b96c41e723ad62046e7d1a`. Mục 11–12, AGENTS và use case thống nhất về quyền C14. Quyền được kiểm ở Backend. Hết hàng, ngừng bán và chưa có cấu hình giá là ba trạng thái riêng. KT-01–KT-06 ở phần B/C phân biệt source nền của P1, QA trên source kế thừa, các sửa lỗi, API danh sách chi nhánh, điều chỉnh C14 và PATCH hết hàng mới. Hardening parser thuộc triển khai của P4. Điểm đóng góp tạm tính 70% của P1 giữ nguyên. [Contract chi nhánh](../../api-contract.md#11-api-danh-sách-chi-nhánh) · [Contract C14](../../api-contract.md#12-api-quản-trị-thực-đơn-theo-c14) · [Use case](../../use-case.md)

### Final regression 01.06

Kiểm tra `node --check` đạt trên cả 10 file JavaScript của giai đoạn. Từ `backend`, chạy `node --test --test-isolation=none <test-file>` một tiến trình cho mỗi file. Đặt cả năm cờ `N36_REPORT_SQL_TEST`, `N36_VOUCHER_SQL_TEST`, `N36_EMPLOYEE_SQL_TEST`, `N36_BRANCH_SQL_TEST` và `N36_PRODUCT_SQL_TEST` bằng `0`.

| Suite | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| `auth.test.js` | 8 | 0 | 0 |
| `branches.integration.test.js` | 0 | 0 | 6 |
| `branches.test.js` | 14 | 0 | 0 |
| `core.test.js` | 9 | 0 | 0 |
| `employees.integration.test.js` | 0 | 0 | 15 |
| `employees.test.js` | 33 | 0 | 0 |
| `integrationDatabase.test.js` | 8 | 0 | 0 |
| `orderState.test.js` | 17 | 0 | 0 |
| `pricing.test.js` | 36 | 0 | 0 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `products.integration.test.js` | 0 | 0 | 12 |
| `reports.test.js` | 5 | 0 | 6 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **Tổng 01.06** | **205** | **0** | **50** |

205 là số ca riêng biệt của lượt 01.06. 223 ca PASS thuộc kết quả tổng hợp đã nghiệm thu của 01.05, gồm 205 hồi quy, 12 PostgreSQL C14 và 6 PostgreSQL chi nhánh. Không rerun SQL ở 01.06. Kết quả 19 bảng, 1.202 dòng, SHA-256 trùng và 0 fixture thuộc 01.05. Sequence được giữ theo trạng thái sau lượt SQL đó. 32 ca SQL báo cáo, voucher và nhân viên vẫn chưa chạy lại trong hai lượt. Lỗi transport chỉ được kiểm mapping nội bộ, vì client có thể không nhận response khi kết nối đã ngắt.

### Backlog và trạng thái Git

- **Giai đoạn 2.** Giữ giao thức khóa dòng `nguoi_dung` giữa mở ca và quản trị nhân viên. Đọc lại trạng thái khóa, vai trò và chi nhánh sau khi lấy khóa. Cần chốt cách nhận biết ngữ cảnh chi nhánh cũ rồi kiểm concurrency qua cả hai endpoint thật. Nghiệp vụ mở/chốt ca còn chờ nghiệm thu toàn diện.
- **Giai đoạn 5.** Giữ backlog validation CRUD, nguy cơ ghi `null` khi PUT món/nhóm món thiếu trường, placeholder INSERT gán tùy chọn/topping và transaction xóa–thêm liên kết. Nghiệm thu toàn diện CRUD chủ chuỗi và các vấn đề bàn/QR ngoài giai đoạn 1 vẫn chờ.
- **Tích hợp app và Postman.** Android cần dùng GET chi nhánh thật, áp dụng ma trận C14, bỏ `het_hang` khi chỉ sửa giá, gọi PATCH hết hàng, xử lý ba trường nullable, ẩn thao tác ghi danh mục với quản lý và chỉ đưa về login với mã `TAI_KHOAN_BI_KHOA` trong nhóm lỗi 403. Postman còn cần đồng bộ route chi nhánh và C14. Lượt này chỉ ghi nhận phụ thuộc, chưa bàn giao P2/P3 chính thức.

Trước commit, nhánh `feat/p4-final-backend` tại baseline `5123eae` có đúng 14 đường dẫn tích lũy, gồm sáu file tracked đã sửa và tám file mới. Index lúc bắt đầu lượt trống. Chỉ evidence này được chỉnh trong 01.06. SHA-256 của 13 file còn lại khớp snapshot đầu lượt, gồm toàn bộ source/test. Mục 1–11 của API contract giữ nguyên. Gói commit local gồm đúng 14 file của giai đoạn 1.
