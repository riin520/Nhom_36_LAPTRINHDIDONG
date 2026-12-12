# W13-FINAL-02 · Phân tích ca làm và giao thức với quản trị nhân viên

**02.01–02.07 · DONE. 02.08 · Chờ BA/PO review và người dùng nghiệm thu.** Mục A–O lưu lịch sử triển khai và QA. Mục P ghi bằng chứng đóng gói giai đoạn 2. Checkpoint chính thức giữ **21/71 (29,58%)**.

## A. Baseline và nguồn gốc

| Mốc | Revision | Phạm vi đã đối chiếu |
| --- | --- | --- |
| P1 | `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` | Bốn route ca, controller, khóa ca trong luồng tạo đơn, auth và dữ liệu mẫu |
| Tích hợp nhân viên P4 | `5123eae52e15778c75b96c41e723ad62046e7d1a` | Thêm router/controller nhân viên trong tập file đối chiếu. Ca làm, đơn hàng, auth, schema và seed giữ nguyên từ revision P1 |
| Baseline 02.01 | `192b93aafe80d684fe6a31189ec63be176dad4a1` | Nhánh `feat/p4-final-backend`. Lúc bắt đầu tree sạch, staged/unstaged/untracked đều trống. Các file ca làm và nhân viên nêu trên giữ nguyên từ `5123eae` |
| Android tham chiếu | main cục bộ `005b2b0` và head PR #10 `055cc188170ea3a0821a6076351cceaefc30d667` | Đọc hai revision. PR #10 bổ sung đọc lịch sử ca ở màn ca |

Đặc tả gốc của P1 quy định đúng người mở chốt ca, nhập cả hai khoản thực tế, chênh lệch tiền mặt và chỉ cộng đơn hoàn tất. Bảng API cũ trong AGENTS từng ghi quyền `A` cho cả mở và chốt, trong khi router P1 đã giới hạn hai thao tác ghi cho quản lý. C15 giữ quyền trong router và yêu cầu hoàn thiện kiểm tra quyền ở cấp bản ghi. [UC-04](../../use-case.md#uc-04-chốt-ca) · [Thiết kế bảng ca](../../database.md#212-ca_lam--mở-ca--chốt-ca) · [Nợ P1-01 và P1-02 tuần 12](../../week12/HANDOVER.md#p1-01--chốt-ca-đúng-số-tiền-và-chi-nhánh--ưu-tiên-1-tồn-tuần-12) · [Router ca P1](../../../backend/src/routes/caLam.js#L7) · [PR #10](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/10)

P1 đã triển khai `GET /api/ca-lam/hien-tai`, `POST /api/ca-lam/mo`, `PATCH /api/ca-lam/:id/chot` và `GET /api/ca-lam`. Kế thừa bảng `ca_lam`, quan hệ chi nhánh/người dùng/đơn, hai partial unique index, transaction chốt, `FOR UPDATE` trên dòng ca, kiểm đơn `CHO_PHA`/`DANG_PHA`, `CON_DON_CHUA_KET_THUC`, `CA_DA_DONG`, nguyên lý cộng đơn `HOAN_TAT`, cơ chế chặn trùng ca và middleware hiện hành. [Schema ca](../../../backend/db/schema.sql#L273) · [Hai index](../../../backend/db/schema.sql#L308) · [FK đơn–ca](../../../backend/db/schema.sql#L393) · [Transaction chốt](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L150) · [Auth](../../../backend/src/middleware/auth.js#L37)

P4 đã triển khai transaction `READ COMMITTED` phía nhân viên. `ghiCapNhat` khóa dòng quản lý bằng `FOR UPDATE`, rồi `kiemTraCaMo` đọc ca mở theo người trong câu truy vấn kế tiếp trước khi khóa hoặc điều chuyển. Khi điều chuyển, nhánh đích được kiểm tra với `FOR SHARE`, sau khóa người dùng. Thuật toán này cung cấp một đầu của C16. Evidence nhân viên chỉ chứng minh PATCH thật chạy với transaction SQL mô phỏng phía mở ca. Các ca đó chưa gọi POST mở ca thật. [Contract nhân viên 10.8](../../api-contract.md#108-giao-thức-đồng-thời-giữa-p4-và-p1) · [Controller nhân viên](../../../backend/src/controllers/employeeController.js#L139) · [Fixture cạnh tranh](../../../backend/test/employees.integration.test.js#L333) · [Evidence nhân viên](W13-P4-employee-api.md#15-ca-tích-hợp-đã-xác-nhận) · [Bàn giao P4](../HANDOVER-P4.md#việc-liên-module-và-backlog) · [Evidence giai đoạn 1](W13-FINAL-01-branches-rbac.md#backlog-và-trạng-thái-git)

## B. Phát hiện tĩnh CA-01–CA-10

Mọi dòng controller trong bảng có cùng hành vi ở `c3b4a2c`, `5123eae` và `192b93a`. Cột kiểm thử mô tả việc cần chạy sau triển khai.

| Mã | Hàm và nguồn | Hành vi baseline | Đặc tả gốc | Kế thừa | Thay đổi tối thiểu | KT | Kiểm thử dự kiến |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CA-01 | [`hienTai`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L78) | Chỉ lấy chi nhánh từ `req.nguoiDung`. Với chủ chuỗi có chi nhánh `null`, `Number(null)` thành 0. Query bị bỏ qua | API gốc có bộ lọc chi nhánh cho vai trò A | GET, lọc `DANG_MO` và 404 | Đọc query hợp lệ cho chủ chuỗi. Khóa phạm vi đọc của quản lý vào chi nhánh hiện tại | KT-04 | Chủ chuỗi chỉ định chi nhánh, thiếu/lặp ID, quản lý cùng/khác chi nhánh, ca tại chi nhánh tạm nghỉ |
| CA-02 | [`moCa`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L92) | INSERT trực tiếp qua pool theo dữ liệu auth, chưa khóa và đọc lại người quản lý | P1 kiểm vai trò/phạm vi và trùng ca. Xác nhận ngữ cảnh và giao thức chung là C16 mới | Route, HTTP 200, INSERT và mã trùng | Transaction `READ COMMITTED`, khóa người dùng, đọc lại và đối chiếu body, dùng cùng client khi ghi | KT-05 | Hai endpoint thật, quan sát chờ khóa. Mở ca commit/rollback trước PATCH và mỗi PATCH commit trước mở ca |
| CA-03 | [`moCa`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L101) | Ghi theo chi nhánh của người gọi. FK bảo vệ sự tồn tại, chưa kiểm `dang_hoat_dong` | Ràng buộc ca mở của P1 đã có. Chặn mở tại chi nhánh tạm nghỉ là C17 | FK và hai index | Kiểm trạng thái chi nhánh trước INSERT. Đề xuất khóa `FOR SHARE` sau người dùng | KT-05 | Chi nhánh hoạt động/tạm nghỉ. Nếu duyệt khóa chia sẻ, quan sát giao dịch cập nhật trạng thái chờ nhau |
| CA-04 | [`chScope`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L13) · [`chotCa`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L138) | So phạm vi từ người gọi với chính chi nhánh của người gọi. Sau khi lấy ca theo ID, xử lý trạng thái và đơn trước khi kiểm người mở hoặc chi nhánh của ca | UC-04 yêu cầu đúng ca của quản lý | Transaction, `FOR UPDATE`, cơ chế lỗi theo trạng thái | Kiểm quyền trên dòng ca trước mọi thông tin trạng thái, mã đơn hoặc ghi dữ liệu | KT-03 | Quản lý khác chi nhánh hoặc khác người mở cùng chi nhánh nhận 403 kể cả ca có đơn chờ hoặc đã đóng. Đối chiếu snapshot không đổi |
| CA-05 | [`chotCa` · tiền mặt](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L141) · [Ghi snapshot](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L190) | Tiền mặt thực tế tùy chọn. Giá trị lưu lấy từ tiền kỳ vọng dù client đã nhập | UC-04 lấy tiền đếm thực tế | Tổng tiền mặt kỳ vọng và câu UPDATE ca | Bắt buộc số nguyên không âm và lưu đúng số nhập | KT-03 | Giá trị thực nhập khác kỳ vọng, kiểm giá trị response và giá trị lưu |
| CA-06 | [`chotCa` · chuyển khoản và ghi chú](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L190) · [`moCa` · RETURNING](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L105) | Lưu tổng chuyển khoản từ đơn vào trường thực tế. UPDATE chốt chưa xử lý ghi chú. Mở đã lưu ghi chú nhưng RETURNING không chọn trường này | UC-04 cần số chuyển khoản thực nhập. API gốc có ghi chú chốt tùy chọn | Tổng chuyển khoản từ đơn và cột `ghi_chu` chung | Tách thực nhập và kỳ vọng. Trả đúng ghi chú đã lưu. Quy tắc cập nhật ghi chú chờ duyệt | KT-03 tiền, KT-04 ghi chú | Chuyển khoản thực nhập khác kỳ vọng. Sau duyệt, kiểm gửi/bỏ ghi chú và giá trị phản hồi |
| CA-07 | [`chotCa` · chênh lệch](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L190) | Gán tiền thực tế bằng tiền kỳ vọng nên phép trừ luôn ra 0 | UC-04 cho phép chênh lệch âm/dương | Công thức tiền mặt và cột có dấu | Tính bằng tiền thực nhập trừ tiền mặt kỳ vọng, vẫn cho chốt | KT-03 | Âm, dương, bằng 0. Ca đủ điều kiện đều đóng và lưu đúng số |
| CA-08 | [`CAU_HINH_SO_LIEU`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L37) · [`tomTatSoLieu`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L57) · [`moCa` · response](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L111) | Tiền từ đơn được trả như tiền thực tế, chênh lệch lấy tiền mặt trừ chuyển khoản. Response mở ca đặt tiền kỳ vọng bằng 0 và tiền mặt thực tế bằng tiền đầu ca. Chưa trả ba chỉ số UC-04 | UC-04 phân biệt dự kiến và thực nhập, cần số đơn hoàn tất, đơn hủy, tổng giảm. C18 bổ sung quy ước null và snapshot | Tổng tiền từ đơn `HOAN_TAT`, tách theo phương thức | Sửa số tạm tính. Tách `tien_ck_ky_vong`, giữ thực tế/chênh lệch null khi mở, trả tiền đầu ca vào kỳ vọng. Ba chỉ số chờ duyệt | KT-03 công thức, KT-04 chỉ số, KT-05 DTO C18 | Ca mới, ca mở có đủ phương thức, đơn hủy và pending bị loại, null khác số 0 |
| CA-09 | [`layLichSu` · SELECT](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L268) | Chỉ trả trường cơ bản, thiếu snapshot đối soát | P1 đã có lịch sử và schema snapshot. C18 quy định nguồn cho mỗi trạng thái | Route, trường cơ bản, điều kiện lọc và thứ tự | Ca đóng đọc snapshot, ca mở tạm tính. Chỉ suy chuyển khoản kỳ vọng từ snapshot đầy đủ và nhất quán | KT-04 dữ liệu còn thiếu, KT-05 cách trả C18 | Snapshot khác tổng đơn vẫn giữ nguyên. Ca cũ có null, snapshot thiếu/mâu thuẫn và ca mở |
| CA-10 | [`soNgie`, `chScope`, `laNgay`](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L5) · [`layLichSu` · filter](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L230) | Ép kiểu tiền/ID bằng `Number`, có thể nhận ID 0 hoặc unsafe. Ngày dùng `Date` có thể chuẩn hóa ngày sai. Query chi nhánh ngoài phạm vi của quản lý bị bỏ qua trong lịch sử. Cận cuối `<= ngày + 1` lấy cả mốc đầu ngày sau, chuyển đổi phụ thuộc phiên DB | P1 quy định số nguyên không âm, quyền theo chi nhánh và lịch sử có ngày. C18 định nghĩa biên ngày Việt Nam | Lọc theo `mo_luc`, tham số SQL, thứ tự và tối đa 200 | Parser cục bộ và validation chặt. Từ chối chi nhánh ngoài quyền. Cận `>= đầu tu` và `< đầu ngày sau den` theo Việt Nam | KT-03 validation/phạm vi, KT-05 biên ngày theo C18 | Body sai kiểu, ID lặp/0/âm/unsafe, ngày sai/nhuận/đảo, chính xác hai cận dưới timezone phiên khác Việt Nam |

## C. C15–C18 và phạm vi cần giữ

- **C15.** Chủ chuỗi đọc ca hiện tại theo chi nhánh được chỉ định, đọc lịch sử toàn chuỗi hoặc một chi nhánh. Quản lý đọc trong chi nhánh hiện tại, mở ở chi nhánh đó và chỉ chốt ca do mình mở tại đó. Khách không có quyền. Quản trị nhân viên vẫn thuộc chủ chuỗi, chặn khóa/điều chuyển khi có ca mở và bảo toàn lịch sử. Ca đóng không sửa và phạm vi này không có đóng cưỡng chế.
- **C16.** Body POST mang ngữ cảnh chi nhánh người quản lý xác nhận. Thẩm quyền dựa trên dòng `nguoi_dung` được đọc lại dưới khóa trong transaction. Sai ngữ cảnh trả 409 `CHI_NHANH_DA_THAY_DOI`. Ưu tiên giữ nguyên phía nhân viên đã triển khai.
- **C17.** Tiền đầu ca và hai khoản thực nhập là số JSON nguyên không âm. Chi nhánh tạm nghỉ chặn mở và vẫn cho chốt ca đủ điều kiện đang có. Giữ kiểm tra đơn chưa kết thúc, hai unique index và quy tắc đơn hoàn tất. Số tiền thực nhập được giữ khi chốt, chênh lệch có dấu và chỉ biểu thị chênh lệch tiền mặt.
- **C18.** Ca mở hiển thị số liệu tạm tính, thực tế/chênh lệch/đóng ca là `null`. Ca đóng dùng số đã lưu. Chuyển khoản kỳ vọng của ca đóng chỉ suy từ snapshot nhất quán. Seed có snapshot lịch sử được tạo theo dữ liệu mẫu. Giữ nguyên các giá trị này. [Contract mục 13](../../api-contract.md#13-api-ca-làm-theo-c15c18) · [Seed ca lịch sử](../../../backend/db/seed.sql#L493)

## D. Giao thức với nhân viên và luồng đơn

POST mở ca và PATCH nhân viên dùng cùng khóa `FOR UPDATE` trên dòng `nguoi_dung`. Mở ca giữ khóa từ trước lúc đọc lại quyền đến commit/rollback. Phía PATCH giữ khóa đến sau câu kiểm tra ca mở và cập nhật. Giữ thứ tự người dùng trước chi nhánh nếu áp dụng `FOR SHARE`. Unique index và FK vẫn giữ ràng buộc dữ liệu và khóa của chúng không thay cho giao thức này.

| Giao dịch đi trước | Kết quả cần chứng minh qua hai endpoint thật |
| --- | --- |
| POST mở ca commit trước PATCH khóa | PATCH chờ rồi trả `409 NHAN_VIEN_DANG_CO_CA_MO` |
| POST mở ca commit trước PATCH điều chuyển | PATCH chờ rồi trả `409 NHAN_VIEN_DANG_CO_CA_MO` |
| PATCH khóa commit trước POST mở ca | POST trả `403 TAI_KHOAN_BI_KHOA` khi đọc trạng thái mới |
| PATCH điều chuyển commit trước POST mở ca | POST gửi ngữ cảnh cũ trả `409 CHI_NHANH_DA_THAY_DOI`. Không có ca ở chi nhánh mới do request cũ |
| POST mở ca rollback trong khi PATCH chờ | PATCH khóa hoặc điều chuyển có thể thành công theo điều kiện hiện hành nếu không còn ca mở |

P1 đã khóa dòng `ca_lam` đang mở trong transaction tạo đơn trước khi đọc giá và ghi đơn. Chốt cũng khóa dòng ca, sau đó kiểm tra đơn chưa kết thúc rồi mới ghi snapshot. Luồng chuyển trạng thái đơn khóa dòng đơn riêng. Giữ nguyên cơ chế này, chuyển QA đầy đủ cho tranh chấp tạo đơn/chốt ca và hồi quy idempotency đơn sang giai đoạn 3. [Transaction tạo đơn](../../../backend/src/controllers/orderController.js#L183) · [Khóa dòng ca](../../../backend/src/controllers/orderController.js#L204) · [Đổi trạng thái đơn](../../../backend/src/controllers/orderController.js#L543) · [Transaction DB](../../../backend/src/db.js#L36)

## E. Ghi nhận đóng góp theo thành phần

- **KT-01** · Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm!
- **KT-02** · P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu.
- **KT-03** · P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử.
- **KT-04** · P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai.
- **KT-05** · P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết.
- **KT-06** · P4 phân tích, triển khai và nghiệm thu chức năng mới. Giai đoạn này chưa có chức năng độc lập thuộc nhóm này.

| Mã ghi nhận | Mã nhiệm vụ | Thành phần | Revision/source gốc | P1 đã làm | Lỗi hoặc phần còn thiếu | P4 dự kiến thực hiện | Phần giữ nguyên | Kiểm thử dự kiến | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KT-01 | 02.01 / 02.04 / 02.05 | Schema, seed và quan hệ ca | `c3b4a2c` · [schema](../../../backend/db/schema.sql#L273) | Bảng ca, FK, snapshot, hai partial unique index và dữ liệu mẫu | C16 cần thêm kiểm ở tầng nghiệp vụ | Dùng cấu trúc hiện có | Schema, seed, FK, index | Đối chiếu ràng buộc trong QA local | Kế thừa nguyên trạng |
| KT-01 | 02.01 / 02.05 | Transaction đóng ca, quyền vai trò và khóa dòng | `c3b4a2c` · [chốt ca](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L150) · [router](../../../backend/src/routes/caLam.js#L7) | Transaction, khóa ca, check pending/đã đóng, xác thực và quyền vai trò | Phần kiểm quyền bản ghi ghi ở dòng KT-03 | Tái sử dụng transaction/lỗi và quyền router | Cơ chế khóa ca, phần chống pending và đóng lặp, auth chung | Chốt với CA hết đơn, ca còn đơn, chốt lặp | Kế thừa các cấu phần |
| KT-02 | 02.07 | Xung đột ca mở trùng | `c3b4a2c` · [mở ca](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L101) · [hai index](../../../backend/db/schema.sql#L308) | Unique theo chi nhánh/người dùng, ánh xạ lỗi trùng | Cần bằng chứng QA với endpoint thật | Kiểm cơ chế hiện có trên PostgreSQL thật | Mã `DA_CO_CA_MO`, hai index | Hai POST đồng thời, một ca hợp lệ. Bằng chứng riêng cho mỗi index nếu API không thể cô lập cả hai | Dự kiến QA |
| KT-03 | 02.02 / 02.03 / 02.05 / 02.06 | Lỗi kiểm quyền, tiền thực nhập, công thức và validation | `c3b4a2c` · [controller](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L37) | Handler, phép tổng đơn hoàn tất, phép trừ kỳ vọng, bộ lọc và mã lỗi | CA-04–08 và CA-10 | Kiểm đúng người/chi nhánh, lưu tiền thực nhập, sửa công thức và kiểm input chặt | Bốn endpoint, phép tổng đơn hoàn tất, transaction chốt | HTTP scope/parser, Oracle SQL tiền, biên ID/ngày | Dự kiến sửa có giới hạn |
| KT-04 | 02.02 / 02.05 / 02.06 | Bộ lọc ca hiện tại cho chủ chuỗi, DTO lịch sử, ghi chú và ba chỉ số UC-04 | `c3b4a2c` · [ca hiện tại](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L78) · [lịch sử](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L223) · [UC-04](../../use-case.md#uc-04-chốt-ca) | Có GET ca, GET lịch sử và snapshot. Đặc tả ghi chú, số đơn và tổng giảm | CA-01, phần ghi chú CA-06, chỉ số CA-08, snapshot CA-09 | Hiện thực bộ lọc và trả phần dữ liệu đã có. Chỉ thêm ghi chú và chỉ số khi xác nhận chi tiết | Đường dẫn, quyền router, snapshot lịch sử | GET theo chi nhánh, DTO snapshot/null. Kiểm quy tắc note/chỉ số sau duyệt | Dự kiến, một phần chờ review |
| KT-05 | 02.03 / 02.04 | C16 ngữ cảnh và khóa dùng chung, C17 chi nhánh tạm nghỉ | P1 `c3b4a2c` · [mở ca](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L92), P4 `5123eae` · [khóa nhân viên](../../../backend/src/controllers/employeeController.js#L149) | Có mở ca, kiểm vai trò và chặn trùng. P4 đã làm transaction nhân viên | C16/C17 thêm điều kiện trên nền API hiện có | Bổ sung JSON ngữ cảnh, khóa và đọc lại tài khoản/chi nhánh khi mở ca | Endpoint, HTTP 200, index và luồng nhân viên đã có | HTTP cặp thật, cả hai thứ tự, rollback, chi nhánh tạm nghỉ | Dự kiến triển khai phía ca |
| KT-05 | 02.02 / 02.05 / 02.06 | C18 DTO tạm tính/snapshot và ngày Việt Nam | `c3b4a2c` · [tổng ca](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L37) · [lọc ngày](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L251) | Có tổng ca, lưu đối soát và lọc lịch sử | C18 bổ sung nghĩa `null`, số chuyển khoản kỳ vọng và biên lịch | Tách nguồn dữ liệu theo trạng thái, quy đổi ngày trong SQL và kiểm snapshot | Cột tiền, lọc theo `mo_luc`, thứ tự và giới hạn 200 | Đối chiếu snapshot cũ/mâu thuẫn, biên 00:00 Việt Nam | Dự kiến triển khai |

Ghi nhận theo cấu phần và revision. Tỷ lệ đóng góp tạm tính của P1 giữ nguyên. Mười mã CA là phát hiện, không phải nhiệm vụ bổ sung.

## F. Kế hoạch giai đoạn 2 và acceptance criteria

Các bước triển khai chỉ bắt đầu sau khi 02.01 được nghiệm thu. Nhóm file bảo vệ chung của 02.02–02.08 gồm schema, seed, auth, order controller, nghiệp vụ nhân viên đã nghiệm thu, Android, Flutter và C14. Nếu phân tích triển khai phát hiện phải sửa module nhân viên, trình BA/PO duyệt riêng trước khi đổi. Test mới dự kiến tách trong `backend/test`, dùng guard/adapter sẵn có.

| Nhiệm vụ | Kế thừa và file dự kiến | File/giới hạn riêng | Acceptance và test dự kiến | Phụ thuộc |
| --- | --- | --- | --- | --- |
| 02.01 · Phân tích và chốt contract | P1 bốn route, UC-04 và transaction, P4 giao thức nhân viên. Contract §13, AGENTS ca làm, UC-04 và evidence | Chỉ bốn tài liệu. §1–12 giữ nguyên | Đối chiếu revision và CA-01–10, ghi KT, đọc main/PR #10, kiểm link/JSON/diff. Chờ BA/PO review | Baseline `192b93a` và C15–C18 đã duyệt |
| 02.02 · API ca hiện tại | `hienTai` và phần tổng tạm trong `caLamController.js`. Thêm test GET | Giữ GET 404 khi không có ca, tập trung vào ca mở | Chủ chuỗi có/thiếu chi nhánh, quản lý cùng/khác chi nhánh, khách/thiếu token, ID sai/lặp, chi nhánh tạm nghỉ, số tạm tính và giá trị null | 02.01. Thống nhất DTO C18 với 02.06 |
| 02.03 · API mở ca và validation | `moCa`, `caLam.js` và test ghi route. Nếu duyệt parser cục bộ, chỉnh thứ tự mount riêng ca trong `app.js` | Giữ HTTP 200 và auth/role. Parser chung giữ cấu hình, regression C14 | Input hợp lệ và sai, trường dư, lỗi parser 400/413/415, chi nhánh tạm nghỉ, mã trùng, response ca mới và số tiền đầu ca | 02.01. Cần 02.04 mới nghiệm thu mở ca đồng thời |
| 02.04 · Giao thức khóa với nhân viên | Transaction helper hiện hành; thay truy vấn mở ca trong `caLamController.js`, bổ sung bộ test khóa | Giữ thứ tự khóa người trước chi nhánh, giữ controller nhân viên | Khóa người và đọc lại trong transaction, ngữ cảnh cũ trả 409, khóa tài khoản 403, rollback không sót ca. Hai POST kiểm chặn trùng | Trực tiếp cùng 02.03. Chứng minh hai endpoint thật trong 02.07 |
| 02.05 · Chốt ca và đối soát | `chotCa` và transaction khóa ca của P1, parser ở `caLam.js` nếu duyệt, test chốt | Giữ mã lỗi pending và `ma_don` bên ngoài `error`. Không mở rộng chốt cưỡng chế/sửa ca đóng | Quyền theo người mở và chi nhánh, ca tạm nghỉ chốt được, còn đơn/chốt lặp, tiền thực nhập và chênh lệch âm/dương/0, đơn hủy bị loại; SQL oracle xác minh snapshot | 02.01, quy tắc note/parser và cùng chuẩn validation 02.03. Tranh chấp với tạo đơn thuộc giai đoạn 3 |
| 02.06 · Lịch sử ca | `layLichSu`, truy vấn DTO số liệu và test lọc/snapshot | Giữ bộ lọc `mo_luc`, sort và 200 dòng, giữ dữ liệu lịch sử | 200 mảng rỗng; quyền chủ chuỗi/quản lý; filter trạng thái/ngày; biên trước/đúng mốc 00:00 Việt Nam; snapshot đủ/thiếu/không nhất quán, ca mở tạm tính | 02.02/02.05 để thống nhất DTO và số liệu |
| 02.07 · PostgreSQL integration, concurrency và regression | Bộ test ca riêng, dùng `testDatabase.js` và `integrationDatabase.js` | PostgreSQL local có guard và fixture cô lập. Giữ seed, auth, bộ regression đã có | QA HTTP thật C16 với khóa/điều chuyển, quan sát chờ khóa qua PID, cả hai thứ tự và rollback; SQL oracle và cleanup. Regression nhân viên, chi nhánh, C14 | 02.02–02.06; opt-in cho test SQL ghi dữ liệu local |
| 02.08 · Evidence, nghiệm thu và commit | Bổ sung evidence giai đoạn 2 bằng lượt thực thi, hoàn thiện tài liệu liên quan nếu review yêu cầu | Giữ evidence giai đoạn 1 và checkpoint 14/71 đến khi 02.01 được nghiệm thu. Commit cần ủy quyền ở bước tương ứng | Ghi phạm vi kế thừa/thay đổi, báo PASS/FAIL/SKIP đúng lượt, snapshot/diff sạch, review trước commit | 02.07 và BA/PO, người dùng nghiệm thu từng bước |

### QA PostgreSQL local dự kiến

1. Nạp adapter trước app trong tiến trình test riêng. Guard đọc cấu hình test local và xác minh phiên kết nối. Dùng fixture người dùng, chi nhánh, ca và đơn cần thiết. Chụp dữ liệu trước/sau, xóa đúng fixture theo quan hệ, kiểm không còn hàng fixture và các hàng seed giữ nguyên. Theo dõi giới hạn sequence và cleanup khi cưỡng chế dừng tiến trình. [Guard](../../../backend/test/support/testDatabase.js#L55) · [Adapter](../../../backend/test/support/integrationDatabase.js#L34) · [Cleanup nhân viên tham chiếu](../../../backend/test/support/employeeIntegration.js#L234)
2. Dùng hai yêu cầu HTTP thật trên phiên DB phân biệt. Tạo điểm chờ có kiểm soát trong fixture hoặc adapter test và dùng `pg_blocking_pids` cùng truy vấn/tên phiên để chứng minh request chờ đúng blocker. Giải phóng khi đã quan sát, chạy từng thứ tự với PATCH khóa và PATCH điều chuyển, rồi chạy mở ca rollback ở cả hai chế độ. Kiểm mã lỗi, người dùng, số ca và chi nhánh sau commit. Bổ sung trường hợp POST qua auth trước khi thay đổi để chứng minh kiểm tra sau khóa. Chạy GET retry riêng nếu cần kiểm chứng token cũ bị middleware từ chối sau khi khóa. [Cách quan sát chờ khóa hiện có](../../../backend/test/support/employeeIntegration.js#L209)
3. Với hai POST mở ca cùng chi nhánh, trên fixture phù hợp xác minh một kết quả 200 và một 409, chỉ tạo một ca. Dùng kiểm tra ràng buộc DB biệt lập nếu giao thức người dùng và chi nhánh hợp lệ khiến hai index không thể tách riêng qua HTTP. Dùng SQL đọc độc lập đối chiếu tổng tiền theo trạng thái/phương thức và snapshot. Dữ liệu lịch sử phải giữ đúng số đã lưu kể cả khi khác tổng đơn hiện tại.
4. Chạy regression HTTP mock của nhân viên, chi nhánh và C14. Khi được duyệt chạy các bộ PostgreSQL riêng trên local qua guard, giữ cô lập tiến trình và ghi rõ test nào opt-in hoặc skip. Lưu riêng kết quả QA ca làm và lượt hồi quy.

## G. Dependency tích hợp P2 và P3

| Thành phần | Hiện trạng từ source | Phần cần phối hợp sau khi contract được nghiệm thu |
| --- | --- | --- |
| Màn hình ca P2 | Main `005b2b0` còn placeholder. PR #10 nối danh sách bằng `shiftList(chiNhanhId, null)`. Màn hình cần ID dương, ưu tiên tham số fragment, sau đó chi nhánh tài khoản, rồi chi nhánh đã chọn. Lỗi hiện chỉ hiện HTTP status. [Main · ShiftFragment](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/005b2b0b6e2e119a82bd2b714d7be7cd1fe38a4d/admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/ShiftFragment.java#L18) · [PR #10 · ShiftFragment](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/055cc188170ea3a0821a6076351cceaefc30d667/admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/ShiftFragment.java#L40) · [PR #10 · MainActivity](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/055cc188170ea3a0821a6076351cceaefc30d667/admin-android/app/src/main/java/com/nhom36/cafeadmin/MainActivity.java#L145) | Chủ chuỗi cần chọn chi nhánh để xem ca hiện tại và có thể bỏ lọc để đọc lịch sử toàn chuỗi. Quản lý dùng chi nhánh hiện tại từ DB, app truyền đúng phạm vi hoặc bỏ query. PR chưa nối GET ca hiện tại, mở và chốt. |
| Retrofit và DTO P2 | Main và PR #10 cùng khai báo mở ca với query chi nhánh và `@Body long`. Khai báo chốt đang dùng `PUT /api/ca-lam/chot`, hai `@Body`, thiếu ID đường dẫn. DTO dùng `int`/`Integer`, chưa có đủ trường và đặt `ma_don_chua_ket_thuc` trong response thành công. [PR #10 · ApiService](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/055cc188170ea3a0821a6076351cceaefc30d667/admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java#L29) · [DTO baseline](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/CaLamResponse.java#L7) | Thêm GET ca hiện tại, DTO object cho POST mở và PATCH `/:id/chot`. Dùng số nguyên Java `long`/`Long` đủ miền và giữ `null` khi chưa đối soát. Đọc `ma_don` ở envelope lỗi 409. Hiển thị tiền kỳ vọng, thực nhập và snapshot theo trạng thái. |
| Token và chi nhánh P2 | Middleware đọc DB theo JWT `sub` ở mỗi request và trả `403 TAI_KHOAN_BI_KHOA`. TokenStore tách chi nhánh tài khoản và chi nhánh được chọn. ApiClient hiện xử lý 401 của request đã có token. [Auth](../../../backend/src/middleware/auth.js#L37) · [TokenStore](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/TokenStore.java#L24) · [ApiClient](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiClient.java#L65) | Gặp `TAI_KHOAN_BI_KHOA` thì xóa token, về login. `FORBIDDEN` hiển thị lỗi phân quyền. Với `CHI_NHANH_DA_THAY_DOI`, tải lại `GET /api/auth/toi` và danh sách chi nhánh theo phạm vi, hiển thị ngữ cảnh mới để quản lý xác nhận trước khi gửi. Token cũ chưa hết hạn có thể dùng lại sau khi mở khóa theo cơ chế hiện tại. |
| Đặt món P1 và P3 Flutter | Tạo đơn yêu cầu ca mở. Mã `CHUA_MO_CA` và `CHI_NHANH_TAM_NGHI` đã có trong luồng đặt món và được Flutter ánh xạ. [Quote service](../../../backend/src/services/quoteService.js#L24) · [Đơn hàng](../../../backend/src/controllers/orderController.js#L204) · [Flutter](../../../client-flutter/lib/utils/exceptions.dart#L39) | Giữ contract công khai và engine. Xác minh sau khi bật QA giai đoạn 3 rằng tạo đơn/chốt ca tuần tự hóa đúng và ứng dụng tiếp tục xử lý lỗi nghiệp vụ cũ. |

## H. Các chi tiết kỹ thuật chờ xác nhận

1. **Ghi chú.** Bỏ trường lúc chốt thì dự kiến giữ ghi chú cũ, gửi chuỗi thì cập nhật. Xác nhận cách xử lý chuỗi rỗng, khoảng trắng và `null` trên cùng cột `ca_lam.ghi_chu`.
2. **Snapshot cũ.** Xác nhận tiêu chí nhất quán khi suy chuyển khoản kỳ vọng, trường hợp aggregate vượt số nguyên an toàn và cách hiển thị dữ liệu thiếu. Phương án mục 13 giữ giá trị gốc và chỉ suy khi đủ căn cứ.
3. **Ba chỉ số UC-04.** Xác nhận tên đề xuất `so_don_hoan_tat`, `so_don_huy`, `tong_tien_giam`, việc chỉ cộng giảm giá của đơn hoàn tất và phạm vi DTO ca hiện tại. Các trường này chưa có snapshot riêng trong schema.
4. **Parser, khóa và lỗi biên.** Xác nhận cách mount riêng hai route ghi để đạt ưu tiên auth/role trước parser chung và dùng 400/413/415. Xác nhận `FOR SHARE` khi mở ca và mã cho chi nhánh thiếu. Chốt cách đọc lại quyền quản lý trong transaction chốt khi auth có thể đã đọc trước một thay đổi đồng thời. Nếu cần khóa cả người và ca, giữ thứ tự khóa người trước ca. [Quyết định đã duyệt tại mục 13.8](../../api-contract.md#138-quyết-định-kỹ-thuật-đã-duyệt)

## I. Trạng thái 02.01

BA/PO đã review bốn tài liệu, người dùng đã nghiệm thu 02.01 và duyệt các chi tiết kỹ thuật ở mục 13.8. 02.01 kết thúc ở **15/71 (21,13%)** với giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **1/8**. Tiến độ P4 theo phân công ban đầu **20/24 (83,33%)**. Kết quả 02.01 là đối chiếu tĩnh.

## J. 02.02 · GET ca hiện tại

### Baseline và quyết định

Nhánh `feat/p4-final-backend`, HEAD `192b93aafe80d684fe6a31189ec63be176dad4a1`, index trống. Working tree lúc bắt đầu có bốn tài liệu tích lũy của 02.01. Controller và router ca khớp revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` cả tại baseline tích hợp nhân viên `5123eae52e15778c75b96c41e723ad62046e7d1a` và HEAD. Đây là SHA-256 trên nội dung tệp trước 02.02.

| File | SHA-256 ban đầu |
| --- | --- |
| `AGENTS.MD` | `c42967c40a3c295d7a9765987f11c9be7e0c8861b1db338825e97a46fa1a070a` |
| `docs/api-contract.md` | `92f9f2b48da334e16e6529f3c7205c5f2cf7e9022120f582f321cc37504b5c1b` |
| `docs/use-case.md` | `f0f751d8739e422db8d988fd8a6d4abd1f393f6be6590d5bb8298cffa3b2ef8f` |
| Evidence này | `1f21e6671d2e97c6850b2c7f2d854a21ced4fa9b467d4408b0a85ffed9f371c9` |
| `backend/src/controllers/caLamController.js` | `74068daf79a3fb82c16cf6c434abedf1e9ff017f14928a133763db8a69bb222e` |

Năm quyết định đã chốt gồm chuẩn hóa ghi chú, bảo toàn snapshot và miền số nguyên an toàn, ba chỉ số UC-04 chỉ trong GET ca hiện tại, parser cục bộ và thứ tự khóa người dùng rồi chi nhánh khi mở ca, đọc lại và khóa người dùng trước ca khi chốt. Use Case ghi quyền chủ chuỗi trực tiếp ở các chức năng chung. Quan hệ kế thừa còn lại là Khách hàng kế thừa Khách vãng lai. Chỉ GET ca hiện tại đã triển khai trong lượt này. [Quyết định mục 13.8](../../api-contract.md#138-quyết-định-kỹ-thuật-đã-duyệt) · [Use Case C15](../../use-case.md#1-tác-nhân-và-quan-hệ)

### Tái hiện HTTP trước và sau sửa

Cùng một kịch bản Express HTTP loopback, cùng fixture và ghi tham số truy vấn business. Fixture có ca mở tại CN1, tiền đầu ca 500.000 đồng, đơn hoàn tất tiền mặt 300.000 đồng và chuyển khoản 200.000 đồng. Các số này thuộc fixture.

| Phát hiện | Request | Trước sửa | Sau sửa |
| --- | --- | --- | --- |
| CA-01 | Chủ chuỗi gửi `chi_nhanh_id=1` | `404 NOT_FOUND`, SQL nhận `[0]` | `200`, SQL nhận `[1]`, DTO 17 trường |
| CA-10 | Quản lý CN1 gửi `chi_nhanh_id=2` | `200`, SQL nhận `[1]` | `403 FORBIDDEN`, 0 truy vấn ca |
| CA-08 | Quản lý CN1 bỏ query | `200`, SQL nhận `[1]`. DTO 13 trường. Tiền mặt thực tế 300.000, CK thực tế 200.000, chênh lệch 100.000 | `200`, SQL nhận `[1]`. DTO 17 trường. Tiền thực tế và chênh lệch đều `null`, chuyển khoản kỳ vọng 200.000 |

### Source và ghi nhận KT

Giữ route P1, auth và quyền A, truy vấn ca `DANG_MO` theo chi nhánh, phép nhóm đơn theo `ca_lam_id`, lọc `HOAN_TAT`, tách phương thức, object thành công và `404`. GET dùng resolver riêng cho phạm vi request/DB và mapper riêng. `SUM(BIGINT)` trả `NUMERIC`, `COUNT` trả `BIGINT`. Phép cộng tiền mặt kỳ vọng nằm trong SQL. Cast các giá trị tiền và số đếm thành text trước khi driver đọc để kiểm miền an toàn, rồi serialize số nguyên JSON. `tomTatSoLieu` và các hàm mở, chốt, lịch sử giữ nguyên. [GET P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L78) · [SQL và kiểm miền hiện tại](../../../backend/src/controllers/caLamController.js#L37) · [HTTP mock](../../../backend/test/shifts.test.js)

| Mã | Source P1 | Phần P4 thực hiện ở 02.02 | Evidence và trạng thái |
| --- | --- | --- | --- |
| KT-01 | Schema, route GET/quyền A, auth, nguyên lý tổng đơn hoàn tất | Kế thừa nguyên trạng các cơ chế này | Diff controller giới hạn ở truy vấn, helper và handler GET |
| KT-02 | Trả object/404, chỉ đọc ca mở trong chi nhánh | Thêm QA cho các hành vi đã có | HTTP mock kiểm phạm vi, trạng thái và 404 |
| KT-03 | Phạm vi quản lý, phép tổng theo phương thức trong `hienTai` | Chặn vượt phạm vi và ID sai. Trả số tạm tính với đúng nghĩa tiền thực tế/chênh lệch | CA-08, CA-10 tái hiện trước/sau |
| KT-04 | GET theo chi nhánh trong đặc tả và ba chỉ số UC-04 | Hiện thực lọc theo chi nhánh cho chủ chuỗi và bổ sung số đơn hoàn tất, đơn hủy, tổng giảm | CA-01 tái hiện trước/sau và DTO khớp 17 trường |
| KT-05 | Cấu trúc số liệu GET P1 | Thêm chuyển khoản kỳ vọng theo C18 và kiểm miền số nguyên an toàn | HTTP mock kiểm giá trị sát biên và trả `500 INTERNAL` khi vượt biên |
| KT-06 | — | — | Lượt này hoàn thiện GET đã có |

Tỷ lệ đóng góp tạm tính của P1 giữ **70%**. Evidence của giai đoạn 1 giữ nguyên.

### Kết quả HTTP mock và regression

Node `v24.11.1`. Hai file JavaScript mới/sửa đạt `node --check`. Chạy riêng `node --test --test-isolation=none backend/test/shifts.test.js` đạt **44 PASS, 0 FAIL, 0 SKIP**. Nhóm test gồm 6 auth, 12 phạm vi, 13 query, 3 ca mở và 10 số liệu. Các ca bị chặn kiểm số truy vấn ca bằng 0. Các ca thành công kiểm tham số chi nhánh, `DANG_MO`, nối đúng khóa ca, điều kiện `FILTER`, cast text, DTO và số nguyên an toàn.

Chạy mỗi file test bằng tiến trình riêng với `node --test --test-isolation=none --test-reporter=tap <test-file>`. Các cờ `N36_BRANCH_SQL_TEST`, `N36_EMPLOYEE_SQL_TEST`, `N36_PRODUCT_SQL_TEST`, `N36_REPORT_SQL_TEST`, `N36_VOUCHER_SQL_TEST` được đặt `0` trong tiến trình chạy.

| File | PASS | FAIL | SKIP |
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
| `products.integration.test.js` | 0 | 0 | 12 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `reports.test.js` | 5 | 0 | 6 |
| `shifts.test.js` | 44 | 0 | 0 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **Tổng 16 file** | **249** | **0** | **50** |

15 file cũ vẫn đạt **205 PASS, 0 FAIL, 50 SKIP**. Tổng regression tính suite ca làm một lần. DB mock xác minh hành vi HTTP và cấu trúc câu SQL được gửi. Việc thực thi aggregate, kiểm tra trên PostgreSQL thật và concurrency thuộc 02.07.

**Trạng thái 02.02** · Hoàn thành triển khai và kiểm thử theo phạm vi, chờ review. Checkpoint chính thức **15/71 (21,13%)**. Sau nghiệm thu dự kiến **16/71 (22,54%)**.

## K. 02.03 · POST mở ca và validation

### Nghiệm thu 02.02 và baseline 02.03

BA/PO đã review sáu file và người dùng đã nghiệm thu 02.02, đưa checkpoint chính thức lên **16/71 (22,54%)**. Giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **2/8**. Tiến độ P4 theo phân công ban đầu **20/24 (83,33%)**. 02.03 bắt đầu ở nhánh `feat/p4-final-backend`, HEAD `192b93aafe80d684fe6a31189ec63be176dad4a1`, index trống và có đúng sáu đường dẫn tích lũy. Hàm `moCa` ban đầu khớp revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` và baseline nhân viên P4 `5123eae52e15778c75b96c41e723ad62046e7d1a`. [Mở ca tại revision P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L92) · [Khóa nhân viên tại baseline P4](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/5123eae52e15778c75b96c41e723ad62046e7d1a/backend/src/controllers/employeeController.js#L149)

| File tích lũy trước 02.03 | SHA-256 ban đầu |
| --- | --- |
| `AGENTS.MD` | `a827629e7666731ccefd6813e806769defce68ff899ebe98309667f909a1e73e` |
| `backend/src/controllers/caLamController.js` | `9764bbcc93d5a2ea5f2becde5e73502a08104e7624d43e09de898b0861238130` |
| `docs/api-contract.md` | `a336717f9282fce50f12fd388b8a8874ac6d1f9ff571b6e0d844b1b3aa63d96c` |
| `docs/use-case.md` | `9818d3689f9c2a2f0592e81de5e37f7d1814991b0439adb9b550a68c3b353ce1` |
| `backend/test/shifts.test.js` | `927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3` |
| Evidence này | `8253250ec30d0b699b97853fdebc2251578e710f400f32991c5fdd1b8cc54ba2` |

SHA-256 đầu lượt của `app.js` là `b2841a2d594c94a15c6af2c6199373d6b21aa15fbc037ef15a881e754899e886`, của `routes/caLam.js` là `3ebc4324816d3a2484d0745fe9589ae4a8d309ea2436858c78c11609d4e9595b`. Đối chiếu thực hiện trên nội dung tệp.

### Tái hiện HTTP trước và sau sửa · 02.03

Cùng một kịch bản HTTP loopback, transaction helper thật với pool/client mock. Quản lý fixture ID 7, CN1 và tiền đầu ca minh họa 500.000 đồng. Ở cả năm request hợp lệ theo validator cũ, P1 chỉ thực hiện auth và INSERT trực tiếp với tham số `[1,7,500000,"note fixture"]`. Controller cũ bỏ trường ghi chú trong RETURNING. Mock phản ánh projection này, nên response thực tế có 12 trường.

| Ca | Trước | Sau |
| --- | --- | --- |
| CA-10 · Tiền gửi dạng chuỗi | `200`, ép thành số và INSERT | `400 VALIDATION`, chỉ auth |
| C16 / CA-02 · Body gửi CN2, tài khoản vẫn ở CN1 | `200`, INSERT tại CN1 | `409 CHI_NHANH_DA_THAY_DOI` sau khóa người, rollback, 0 INSERT |
| CA-06 và CA-08 · Ca mới có ghi chú | `200`, ghi chú đã ghi nhưng không có trong JSON. Tiền mặt kỳ vọng 0, thực tế 500.000 | `200` sau COMMIT, đủ 14 trường. Ghi chú `note fixture`, tiền mặt kỳ vọng 500.000, thực tế `null` |
| C17 / CA-03 · Chi nhánh tạm nghỉ trong fixture | `200`, chỉ auth và INSERT | Khóa người rồi khóa chi nhánh, `409 CHI_NHANH_TAM_NGHI`, rollback, 0 INSERT |
| C16 / CA-02 · Tài khoản bị khóa sau auth trong fixture | `200`, chỉ auth và INSERT | `403 TAI_KHOAN_BI_KHOA` sau khóa người, rollback, 0 INSERT |
| JSON lỗi cú pháp, thiếu token | `500 INTERNAL`, 0 truy vấn auth, logger lỗi được gọi 1 lần | `401 UNAUTHORIZED`, 0 truy vấn và 0 lượt gọi logger lỗi |
| JSON lỗi cú pháp, quản lý hợp lệ | `500 INTERNAL`, 0 truy vấn auth, logger lỗi được gọi 1 lần | `400 VALIDATION` sau auth, 0 giao dịch và 0 lượt gọi logger lỗi |

### Validation, transaction và phạm vi kế thừa

Route P1 giữ nguyên method, URL, role middleware và HTTP 200. Riêng POST được mount trước parser chung. Cấu hình parser chung, GET hiện tại, PATCH chốt và GET lịch sử giữ cách xử lý cũ. Chuỗi POST là JWT, vai trò QUAN_LY, parser cục bộ, rồi controller. Parser chuẩn hóa 400/413/415. Route chỉ đưa lỗi an toàn vào error handler chung. Validation áp whitelist, kiểm số nguyên JSON an toàn, giữ nguyên nguyên lý trim ghi chú của P1 và lưu SQL NULL khi bỏ hoặc rỗng. NUL trả 400 vì kiểu TEXT của PostgreSQL không biểu diễn ký tự này. [Mount](../../../backend/src/app.js#L13) · [Route và parser](../../../backend/src/routes/caLam.js#L9) · [Kiểu TEXT PostgreSQL 15](https://www.postgresql.org/docs/15/datatype-character.html)

Một client thực hiện `BEGIN → SET TRANSACTION ISOLATION LEVEL READ COMMITTED → nguoi_dung FOR UPDATE → chi_nhanh FOR SHARE → INSERT ca_lam → COMMIT → release`. Phạm vi lấy từ tài khoản đọc dưới khóa, đối chiếu với body, sau đó kiểm chi nhánh. Giữ INSERT tham số hóa với `now()` và `DANG_MO`. Hai index của P1 bảo vệ trùng ca. Chỉ `23505` kèm tên đúng index mới ánh xạ `DA_CO_CA_MO`. Dữ liệu `RETURNING` gồm ghi chú và ép các BIGINT cần kiểm thành text. DTO được kiểm trước COMMIT, response thành công gửi sau khi helper hoàn thành. Helper rollback và release khi lỗi. Backend thực hiện một lần yêu cầu mở, kể cả khi COMMIT báo lỗi. [Controller](../../../backend/src/controllers/caLamController.js#L163) · [Transaction helper](../../../backend/src/db.js#L36) · [Hai index P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/db/schema.sql#L308)

### Ghi nhận KT theo thành phần

| Mã | Revision và công việc P1 | Phần giữ nguyên | Phần P4 thực hiện ở 02.03 | Evidence và trạng thái |
| --- | --- | --- | --- | --- |
| KT-01 | `c3b4a2c` · [Router mở](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/routes/caLam.js#L8), [INSERT](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L101) | Method, URL, JWT và QUAN_LY, schema/index, đầu ca, INSERT, giờ server, `DANG_MO`, 200 | Tận dụng các phần này khi tách đúng route POST trước parser chung | Diff và kiểm chuỗi gọi, chờ nghiệm thu 02.03 |
| KT-02 | `c3b4a2c` · [Ánh xạ ca trùng](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L123) | Ý nghĩa lỗi trùng ca, quyền và trạng thái thành công | Thêm QA cho hai index, auth/RBAC, 200 và trạng thái ca | HTTP mock PASS, PostgreSQL thật chờ 02.07 |
| KT-03 | `c3b4a2c` · [Validation và response](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L92) | Tiền nguyên không âm, cấu trúc INSERT và mã trùng ca | Kiểm số đúng kiểu, sửa tiền mặt kỳ vọng và tiền thực nhập giả. Phân biệt đúng lỗi unique với SQLSTATE/constraint chính xác | Before/after CA-08, CA-10 và test rollback, chờ nghiệm thu |
| KT-04 | `c3b4a2c` · [INSERT và RETURNING](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L105) | Ghi chú mở ca tùy chọn, dùng giá trị đã chuẩn hóa | Trả ghi chú đã lưu trong DTO chung theo contract ca, qua `RETURNING` | CA-06 trước/sau và test trả giá trị DB, chờ nghiệm thu |
| KT-05 | `c3b4a2c` · [Mở ca P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L92) | Route, INSERT và nguyên lý mở ca; phía khóa nhân viên thuộc P4 baseline | Ngữ cảnh C16, khóa và đọc lại tài khoản, kiểm chi nhánh C17, trường chuyển khoản kỳ vọng/nullable C18, parser cục bộ | HTTP mock PASS. 02.04 review giao thức, 02.07 kiểm đồng thời thật |
| KT-06 | — | — | — | Lượt này hoàn thiện POST mở ca hiện có |

Tỷ lệ đóng góp tạm tính P1 giữ **70%**. Công việc module nhân viên giữ ghi nhận tại baseline P4.

### HTTP mock và regression · 02.03

Bốn file JavaScript mới/sửa đạt `node --check`. Suite riêng `backend/test/shifts-open.test.js` đạt **82 PASS, 0 FAIL, 0 SKIP**. Nhóm kiểm thử gồm 7 auth/RBAC, 40 validation, 7 parser, 6 DTO và request hợp lệ, 8 đọc lại tài khoản, 3 phạm vi/chi nhánh, 11 rollback/commit. Mỗi ca transaction kiểm thứ tự, đúng một client, câu SQL và tham số. Pool/client mock nhận lệnh thực do `db.js` gửi. Một ca giữ COMMIT chờ, xác nhận HTTP chưa kết thúc. Một ca làm COMMIT báo lỗi, xác nhận rollback và release. Hai lỗi transport được kiểm qua mapping nội bộ. [Suite mở ca](../../../backend/test/shifts-open.test.js)

Regression với Node `v24.11.1` chạy từng file bằng `node --test --test-isolation=none --test-reporter=tap <test-file>`. Cả năm cờ SQL đã tắt và không phát hiện cờ opt-in SQL khác trong các suite.

| File | PASS | FAIL | SKIP |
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
| `products.integration.test.js` | 0 | 0 | 12 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `reports.test.js` | 5 | 0 | 6 |
| `shifts.test.js` | 44 | 0 | 0 |
| `shifts-open.test.js` | 82 | 0 | 0 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **Tổng 17 file** | **331** | **0** | **50** |

Baseline 16 file giữ **249 PASS**. Các kết quả regression tính mỗi test một lần, gồm cả 44 ca GET giữ nguyên test và assertion.

### Phụ thuộc và trạng thái 02.03

P2 cần gửi chi nhánh đã xác nhận trong JSON, đọc DTO 14 trường với các giá trị chưa đối soát là `null` và xử lý `409 CHI_NHANH_DA_THAY_DOI` bằng tải lại ngữ cảnh rồi xin người quản lý xác nhận. Công việc Android thuộc bước bàn giao sau. Chuỗi gọi transaction và lỗi mô phỏng đã có bằng chứng mock. Trạng thái khóa thật, tranh chấp với PATCH nhân viên, kết quả COMMIT/ROLLBACK và hành vi DB khi mất kết nối tại COMMIT còn cần QA PostgreSQL. Review giao thức liên module thuộc 02.04. QA đồng thời qua hai endpoint thật thuộc 02.07.

**Trạng thái 02.03** · Hoàn thành triển khai và kiểm thử theo phạm vi, chờ review. Checkpoint chính thức **16/71 (22,54%)**, dự kiến **17/71 (23,94%)** sau nghiệm thu.

## L. 02.04 · Kiểm chứng giao thức C16

### Baseline và nghiệm thu 02.03

BA/PO đã review tám file 02.03, gồm thứ tự mount trong `app.js`, và người dùng đã nghiệm thu 02.03. Checkpoint chính thức **17/71 (23,94%)**. Giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **3/8**. P4 theo phân công ban đầu **20/24 (83,33%)**. Nhánh `feat/p4-final-backend`, HEAD `192b93aafe80d684fe6a31189ec63be176dad4a1`, index trống và đúng chín đường dẫn tích lũy. So sánh Git xác nhận module nhân viên và DB helper khớp baseline `5123eae52e15778c75b96c41e723ad62046e7d1a`. P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` đã có POST mở ca và INSERT trực tiếp. Giao thức phía mở ca được bổ sung ở 02.03. [Mở ca gốc của P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L92) · [Khóa nhân viên tại baseline P4](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/5123eae52e15778c75b96c41e723ad62046e7d1a/backend/src/controllers/employeeController.js#L149)

| Đường dẫn tích lũy đầu 02.04 | SHA-256 đầu lượt |
| --- | --- |
| `AGENTS.MD` | `844603bfd921c24149a254b93162f2c570ed1bba144d903d15d944e1a6f9ea92` |
| `backend/src/app.js` | `19ef93ba71726a34fc33bb3cc1097f8ff52b4cb93e802200d353a7f97d30757b` |
| `backend/src/controllers/caLamController.js` | `d724fcaef2bcf6da5f32a33a5dd62dd171be5108936b0a170384c05073de1f47` |
| `backend/src/routes/caLam.js` | `57a617322aeeece4e96e222120260d669cb2f7de802d011d4a4db89ae2b75f36` |
| `docs/api-contract.md` | `5bd248ad5f7484a15037f284af0262b1f56720fee4c6f9c035b2ab19a40ba58c` |
| `docs/use-case.md` | `c04ac77e3b43a333c4c0274e43f08b38ec21fe3d8508f97f8ad97e33b2867a0b` |
| `backend/test/shifts.test.js` | `927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3` |
| `backend/test/shifts-open.test.js` | `17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e` |
| Evidence này | `44f28458bedf129c8e3c6c4a339ef524fe5cb46c322392dd48324ed4275a730b` |

| Source và test nhân viên, DB helper | SHA-256 đầu lượt |
| --- | --- |
| `backend/src/controllers/employeeController.js` | `dd3d7f892bfe7f7459fd711b569bb4c226461ea2064a7eaf486281ed500b2fce` |
| `backend/src/routes/employees.js` | `9d525e8a2c27bf8d192ee4f4afcf59a220706f907e573e4938c9368e4aaf8bd6` |
| `backend/src/db.js` | `c243ac2ac24abfa74aa75080e6cebd544a5b7582297c79214592ecdb4a83c4f2` |
| `backend/test/employees.test.js` | `bd4c31de1771cb7b1dca762c32d9a5dc1c53f31417b95124af985ad0ab8fd15d` |
| `backend/test/employees.integration.test.js` | `32bcbec86b3495e8fcfb1b181e0de2ec034869eb3d083b504f12d98afb7d1404` |

### Kiểm chứng source và thứ tự mount

| Nhóm | Kết quả đối chiếu trực tiếp |
| --- | --- |
| Auth và router mở ca | `docNguoiDungTuToken` xác minh JWT rồi đọc `nguoi_dung` theo `sub`, từ chối tài khoản thiếu hoặc bị khóa. `routeMoCa` mount trước `express.json()` chung, chỉ đăng ký một POST. Thứ tự là `xacThuc → choPhep('QUAN_LY') → express.json() → asyncHandler(moCa)`. Router GET hiện tại, PATCH chốt và GET lịch sử vẫn mount sau parser chung. Nhân viên và C14 giữ thứ tự mount đầu 02.04. [Auth](../../../backend/src/middleware/auth.js#L37) · [app.js](../../../backend/src/app.js#L9) · [Router ca](../../../backend/src/routes/caLam.js#L26) |
| Validation và transaction mở ca | `docDuLieuMoCa` kiểm body, ID, tiền và ghi chú trước `trongGiaoDich`. Helper lấy một client, BEGIN, chờ callback, rồi COMMIT hoặc ROLLBACK và release. `moCa` đặt READ COMMITTED trước câu nghiệp vụ. Từ đó mọi truy vấn mở ca đều gọi client của callback. [Validation và transaction](../../../backend/src/controllers/caLamController.js#L141) · [DB helper](../../../backend/src/db.js#L36) |
| Khóa và đọc lại khi mở ca | `SELECT id, vai_tro, bi_khoa, chi_nhanh_id FROM nguoi_dung WHERE id = $1 FOR UPDATE` nhận `[req.nguoiDung.id]`. Dòng trả về là nguồn dữ liệu quyết định sau khóa. Từ chối thiếu tài khoản, đã khóa, sai vai trò hoặc chi nhánh không hợp lệ. So sánh body với chi nhánh vừa đọc, chặn ngữ cảnh cũ trước khóa chi nhánh hoặc ghi ca. [Khóa người dùng](../../../backend/src/controllers/caLamController.js#L168) |
| Chi nhánh, ghi và response mở ca | `SELECT id, dang_hoat_dong FROM chi_nhanh WHERE id = $1 FOR SHARE` nhận chi nhánh từ dòng quản lý đã khóa. Thiếu hoặc tạm nghỉ thì dừng. INSERT dùng `[chiNhanhHienTai, quanLy.id, tienDauCa, ghiChu]`, giữ `now()` và `DANG_MO`. Kiểm giá trị DTO từ RETURNING trong callback, `res.json(dto)` sau khi helper trả. [Khóa chi nhánh và INSERT](../../../backend/src/controllers/caLamController.js#L185) · [DTO và response](../../../backend/src/controllers/caLamController.js#L212) |
| Quyền và validation nhân viên | Cả hai PATCH dùng `xacThuc` và `choPhep('CHU_CHUOI')` trước parser. `docId` kiểm ID đường dẫn dương, chữ số và miền số nguyên an toàn. `capNhat` whitelist hồ sơ và chi nhánh, `datKhoa` chỉ nhận `bi_khoa` boolean. Cả hai gọi `res.json(await ghiCapNhat(...))`. [Router nhân viên](../../../backend/src/routes/employees.js#L27) · [ID](../../../backend/src/controllers/employeeController.js#L56) · [Hai handler](../../../backend/src/controllers/employeeController.js#L178) |
| Khóa và đọc lại nhân viên | `ghiCapNhat` đặt READ COMMITTED rồi `SELECT vai_tro, bi_khoa, chi_nhanh_id FROM nguoi_dung WHERE id = $1 AND vai_tro = $2 FOR UPDATE` với `[id, 'QUAN_LY']`. Tính điều chuyển từ chi nhánh của dòng trả về. Nếu đặt `bi_khoa=true` hoặc điều chuyển thực sự, `kiemTraCaMo` dùng câu SELECT riêng với `[id]` và điều kiện `nguoi_dung_id = $1 AND trang_thai = 'DANG_MO'`. Có ca mở thì ném 409 trước mọi UPDATE. [Câu kiểm ca](../../../backend/src/controllers/employeeController.js#L139) · [Transaction PATCH](../../../backend/src/controllers/employeeController.js#L149) |
| Điều chuyển, trạng thái và lịch sử | Chỉ khi điều chuyển thật mới gọi `khoaChiNhanhHoatDong`, lấy `FOR SHARE` đích bằng cùng client rồi UPDATE người dùng. Giữ quyền sửa hồ sơ khi có ca mở, gửi lại chi nhánh hiện tại, và mở khóa. UPDATE giới hạn cột cho phép, lịch sử ca chỉ được đọc. DTO đếm `DA_DONG` theo người dùng trên mọi chi nhánh, giữ số ca sau điều chuyển. [Khóa chi nhánh đích](../../../backend/src/controllers/employeeController.js#L83) · [UPDATE và đọc DTO](../../../backend/src/controllers/employeeController.js#L160) · [Phép đếm ca](../../../backend/src/controllers/employeeController.js#L8) |

### Đối chiếu ba endpoint và sáu tình huống C16

| Thuộc tính | POST mở ca | PATCH khóa | PATCH điều chuyển |
| --- | --- | --- | --- |
| Helper và isolation | `trongGiaoDich`, READ COMMITTED trước SELECT | Cùng helper, READ COMMITTED trước SELECT | Cùng helper, READ COMMITTED trước SELECT |
| Bảng, dòng và khóa | `nguoi_dung` của người gọi, `FOR UPDATE` | `nguoi_dung` của quản lý mục tiêu, `FOR UPDATE` | Dòng quản lý mục tiêu, `FOR UPDATE` |
| Dữ liệu đọc dưới khóa | ID, vai trò, `bi_khoa`, chi nhánh | Vai trò, `bi_khoa`, chi nhánh | Cùng ba trường. So sánh chi nhánh hiện tại với đích |
| Điều kiện tiếp theo | Tài khoản quản lý chưa bị khóa và đúng ngữ cảnh | SET true thì SELECT ca mở theo người. SET false bỏ bước này | Điều chuyển thực sự thì SELECT ca mở theo người |
| Khóa chi nhánh | `FOR SHARE` chi nhánh xác nhận, kiểm hoạt động | Không khóa chi nhánh | `FOR SHARE` đích sau kiểm ca, kiểm hoạt động |
| Ghi dữ liệu | INSERT ca sau mọi kiểm tra, dựng DTO từ RETURNING | UPDATE cờ khóa, đọc DTO nhân viên | UPDATE vùng chi nhánh và trường hồ sơ được gửi, đọc DTO nhân viên |
| Commit/rollback | Helper giữ client và khóa đến COMMIT/ROLLBACK. HTTP sau khi helper hoàn tất | Cùng cơ chế | Cùng cơ chế |
| Mã nghiệp vụ | `401 UNAUTHORIZED` khi thiếu tài khoản, `403 TAI_KHOAN_BI_KHOA`/`FORBIDDEN`, `409 CHI_NHANH_DA_THAY_DOI`, `404 NOT_FOUND`, `409 CHI_NHANH_TAM_NGHI`/`DA_CO_CA_MO` | `404 NOT_FOUND` nếu mục tiêu thiếu/ngoài vai trò, `409 NHAN_VIEN_DANG_CO_CA_MO` khi đặt khóa. Validation `400` | `404 NOT_FOUND` nếu mục tiêu thiếu/ngoài vai trò, `409 NHAN_VIEN_DANG_CO_CA_MO`, `404 CHI_NHANH_KHONG_TON_TAI` hoặc `409 CHI_NHANH_TAM_NGHI` ở đích. Giữ mã xung đột SĐT/email khi sửa kèm hồ sơ |

Hai yêu cầu cùng nhắm một quản lý phải chờ nhau ở `FOR UPDATE`. Ở READ COMMITTED, câu khóa có thể trả phiên bản người dùng mới sau khi giao dịch giữ khóa commit. Câu SELECT ca mở chạy **sau khi đã lấy được khóa** có snapshot riêng mới và có thể thấy ca vừa commit. Nếu SELECT kiểm ca dùng snapshot trước lúc chờ, ca mới có thể bị bỏ sót. Đây là lý do giữ câu kiểm ca riêng. [PostgreSQL 15 · READ COMMITTED](https://www.postgresql.org/docs/15/transaction-iso.html#XACT-READ-COMMITTED) · [PostgreSQL 15 · Khóa dòng](https://www.postgresql.org/docs/15/explicit-locking.html#LOCKING-ROWS)

Trong phạm vi này, cả hai luồng cần khóa chi nhánh đều lấy khóa người dùng trước. `FOR SHARE` giữ trạng thái chi nhánh ổn định tới lúc giao dịch kết thúc và tương thích với `FOR SHARE` khác. FK bảo vệ quan hệ ca–người dùng–chi nhánh. Hai partial unique index P1 bảo vệ mỗi chi nhánh và mỗi người tối đa một ca `DANG_MO`. Các ràng buộc này bổ sung cho kiểm tra tài khoản và ngữ cảnh dưới khóa, kể cả khi hai POST cùng đến. Kết luận về thứ tự giới hạn ở ba endpoint đã rà, chưa bao phủ deadlock của các luồng tạo đơn và chốt ca. [Khóa chi nhánh và bảng tương thích](https://www.postgresql.org/docs/15/explicit-locking.html#LOCKING-ROWS) · [FK và các index](../../../backend/db/schema.sql#L288) · [PostgreSQL 15 · Kiểm tính duy nhất](https://www.postgresql.org/docs/15/index-unique-checks.html)

| Thứ tự dự kiến từ source | Hành vi sau khi giao dịch giữ khóa hoàn tất |
| --- | --- |
| POST commit trước PATCH khóa | PATCH lấy lại quyền thực thi, SELECT thấy ca mới và trả `409 NHAN_VIEN_DANG_CO_CA_MO`. `bi_khoa` giữ nguyên. |
| POST commit trước PATCH điều chuyển | PATCH thấy ca mới và trả cùng 409, ca và tài khoản giữ chi nhánh gốc. |
| PATCH khóa commit trước POST đã qua auth | POST đọc lại dòng mới, trả `403 TAI_KHOAN_BI_KHOA` trước INSERT. Khóa từ trước auth cũng trả 403 nhưng chưa đi vào transaction của POST. |
| PATCH điều chuyển commit trước POST | POST đọc chi nhánh mới, body còn ID cũ nên trả `409 CHI_NHANH_DA_THAY_DOI`. Cả chi nhánh cũ và mới đều không có ca do yêu cầu này. |
| POST rollback trước PATCH khóa | PATCH lấy khóa, không thấy ca vừa rollback. Nếu thỏa điều kiện quản trị thì trả 200 và đặt `bi_khoa=true`. |
| POST rollback trước PATCH điều chuyển | PATCH lấy khóa, không thấy ca vừa rollback. Nếu đích hợp lệ thì trả 200, chỉ đổi chi nhánh nhân viên và giữ lịch sử. |

Sáu hàng trên là kết luận từ source và ngữ nghĩa PostgreSQL. Lượt 02.04 kiểm tra HTTP mock và đọc evidence cũ, các ca ghép hai endpoint thật vẫn chờ 02.07.

### Coverage audit 02.04

| Acceptance criterion | Test hoặc source đã có | Assertion đã kiểm | Loại bằng chứng | Kết quả | Phần còn thiếu |
| --- | --- | --- | --- | --- | --- |
| POST mount trước parser chung, auth/role trước JSON và validation trước transaction | [Mount](../../../backend/src/app.js#L9) · [Shifts-open auth, validation, parser](../../../backend/test/shifts-open.test.js#L173) | Thiếu/sai/hết hạn token, vai trò ngoài quyền hoặc khóa bị chặn kể cả JSON hỏng. Input lỗi không ghi event connect/INSERT. Kiểm 400/413/415 và lỗi transport ở mapping nội bộ | Tĩnh, HTTP mock | PASS 02.04 | Mapping transport kiểm nội bộ. Client mất kết nối có thể không nhận HTTP |
| Một client, READ COMMITTED, khóa người rồi chi nhánh, tham số từ tài khoản đã xác minh, DTO trước COMMIT | [Shifts-open assertions](../../../backend/test/shifts-open.test.js#L146) · [Cases ca mới](../../../backend/test/shifts-open.test.js#L241) | So thứ tự đầy đủ, mỗi event dùng đúng client, ID người dùng/chi nhánh đúng. SQL chứa `FOR UPDATE`/`FOR SHARE`, INSERT parameterized, JSON đúng 14 trường | HTTP mock qua transaction helper thật | PASS 02.04 | Chờ khóa dòng và snapshot thật |
| POST đọc lại khi khóa/điều chuyển thắng, body không tự đổi theo chi nhánh mới | [Shifts-open đọc lại](../../../backend/test/shifts-open.test.js#L265) · [Mã lỗi sau khóa](../../../backend/test/shifts-open.test.js#L278) | Đổi fixture auth/locked row. Trạng thái khóa trả 403, ngữ cảnh cũ trả 409, query/claim cũ không thay thế body và dòng vừa khóa. Kiểm không INSERT ở nhánh lỗi | HTTP mock | PASS 02.04 | C16-03, C16-04 cần tranh chấp thật với POST đã vượt auth |
| Trùng đúng hai tên index, rollback/release, COMMIT lỗi và giữ COMMIT chờ | [Shifts-open rollback và commit](../../../backend/test/shifts-open.test.js#L313) | Hai lỗi `23505` hợp lệ trả 409, tên khác hoặc sai SQLSTATE trả 500. Giữ COMMIT xác nhận HTTP chưa kết thúc. Mock tiêm lỗi khóa người dùng, INSERT, DTO và COMMIT để kiểm ROLLBACK/release | HTTP mock qua transaction helper thật | PASS 02.04 | C16-05–08 cần trạng thái DB thật. COMMIT báo lỗi ở kết nối thật có thể mang kết quả chưa rõ |
| Hai PATCH có quyền chủ chuỗi, validate ID và đọc đúng trình tự khóa | [Employees mock SQL](../../../backend/test/employees.test.js#L80) · [RBAC và ID](../../../backend/test/employees.test.js#L402) | So SQL khóa theo `[id, 'QUAN_LY']`, READ COMMITTED trước khóa. Ca mở kiểm theo ID bằng câu riêng sau khóa. Auth/ID lỗi không chạy nghiệp vụ ngoài phạm vi | HTTP mock ở ranh giới `trongGiaoDich` | PASS 02.04 | Mock PATCH mô phỏng commit/rollback, runtime hai endpoint thuộc 02.07 |
| Khóa hoặc điều chuyển khi có ca mở, điều chuyển đích tạm nghỉ, rollback trường gửi kèm | [Employees PATCH](../../../backend/test/employees.test.js#L499) · [PATCH khóa/mở](../../../backend/test/employees.test.js#L572) | Ca mở ở chi nhánh khác vẫn chặn. Thiếu/đích tạm nghỉ rollback cả tên. Assert event sau khóa và kiểm dữ liệu giữ nguyên khi lỗi. Lỗi đọc DTO cũng rollback UPDATE | HTTP mock | PASS 02.04 | C16-01/02 cần POST thật giữ khóa |
| Sửa hồ sơ, gửi lại chi nhánh hiện tại, mở khóa và đếm lịch sử | [Employees sửa và điều chuyển](../../../backend/test/employees.test.js#L452) · [PATCH khóa/mở](../../../backend/test/employees.test.js#L548) · [Evidence nhân viên ca 1 và 4–7](W13-P4-employee-api.md#15-ca-tích-hợp-đã-xác-nhận) | Hồ sơ vẫn cập nhật khi có ca mở. Gửi lại chi nhánh hiện tại bỏ kiểm điều chuyển. Mở khóa giữ nguyên ca, hai ca đóng xuyên chi nhánh vẫn đếm 2. Oracle độc lập ở lượt cũ | HTTP mock hiện tại và HTTP/PostgreSQL lịch sử | PASS mock. PostgreSQL theo evidence cũ | Không chạy lại PostgreSQL trong 02.04 |
| GET ca hiện tại giữ phạm vi DB và DTO | [Shifts GET phạm vi](../../../backend/test/shifts.test.js#L151) · [DTO](../../../backend/test/shifts.test.js#L227) | JWT cũ dùng chi nhánh DB, ID ngoài quyền bị chặn, đúng 17 trường và truy vấn `DANG_MO` theo chi nhánh | HTTP mock | 44 PASS 02.04 | GET này không thực hiện thao tác C16 |
| W13-P4-04 ca 11–13 chứng minh PATCH chờ phía SQL mô phỏng | [Loop integration](../../../backend/test/employees.integration.test.js#L333) · [Evidence lịch sử](W13-P4-employee-api.md#15-ca-tích-hợp-đã-xác-nhận) | Ca 11 khóa chờ SQL INSERT ca commit → 409. Ca 12 điều chuyển chờ SQL INSERT ca commit → 409. Ca 13 điều chuyển chờ SQL INSERT ca rollback → 200. Đã kiểm phiên chờ và dữ liệu trong lượt cũ | HTTP PATCH thật + PostgreSQL với SQL fixture mô phỏng mở ca | PASS lịch sử. SKIP toàn bộ suite SQL trong 02.04 | Chưa gọi POST mở ca, chưa có ca khóa chờ rollback hoặc hai thứ tự PATCH thắng ở nhóm này |
| W13-P4-04 ca 10, 14–15 chứng minh các khóa khác | [Cặp PATCH và ca FOR SHARE](../../../backend/test/employees.integration.test.js#L309) · [Evidence lịch sử](W13-P4-employee-api.md#15-ca-tích-hợp-đã-xác-nhận) | Ca 10 là hai PATCH hồ sơ đồng thời. Ca 14–15 dùng POST **tạo nhân viên** và UPDATE SQL trạng thái chi nhánh để quan sát `FOR SHARE` | HTTP/PostgreSQL thật lịch sử với đối thủ SQL hỗ trợ | PASS lịch sử | Không dùng làm bằng chứng cho POST mở ca |
| Hai endpoint HTTP thật tranh chấp và hai POST cạnh tranh ca mở | Ma trận C16-01–08 dưới đây | Dự kiến kiểm PID/phiên chờ, trạng thái đã commit, DB oracle và cleanup | HTTP thật + PostgreSQL thật dự kiến | Chưa chạy | Toàn bộ acceptance runtime ở 02.07 |

Coverage trên đủ cho hành vi kiểm được bằng mock. Một suite mock bổ sung sẽ lặp asserts tại hai controller hoặc tự mô phỏng thứ tự chờ khóa. Khoảng trống còn lại là thứ tự thật của phiên PostgreSQL, snapshot của câu truy vấn tiếp theo và unique index tại lúc INSERT. Giữ nguyên các suite đã nghiệm thu.

### Ma trận concurrency PostgreSQL 02.07

Các ca dưới đây là kế hoạch, chưa thực thi. Fixture có hai chi nhánh hoạt động A/B, quản lý mục tiêu tại A, chủ chuỗi fixture, mỗi ca có marker khác nhau, có lịch sử đóng cần so sánh ở các ca điều chuyển. Khởi đầu không có ca mở cho các quản lý/chi nhánh mà kịch bản sẽ tranh chấp.

| Mã | Điểm giữ request thứ nhất và điểm chờ của request thứ hai | Kết quả HTTP và oracle SQL sau hai giao dịch |
| --- | --- | --- |
| C16-01 | POST INSERT xong, giữ trước COMMIT. PATCH khóa chờ `FOR UPDATE` cùng quản lý | POST 200. PATCH 409 `NHAN_VIEN_DANG_CO_CA_MO`. Có đúng một ca mở ở A, cờ khóa giữ nguyên. |
| C16-02 | POST INSERT xong, giữ trước COMMIT. PATCH điều chuyển sang B chờ cùng dòng | POST 200. PATCH cùng 409. Quản lý và ca mới đều ở A, lịch sử giữ nguyên. |
| C16-03 | PATCH khóa UPDATE xong nhưng chưa commit. Cho POST auth thật đọc bản ghi chưa khóa; POST chờ tại `FOR UPDATE` | PATCH 200. POST 403 `TAI_KHOAN_BI_KHOA` sau đọc lại. Quản lý bị khóa, không có INSERT ca. |
| C16-04 | PATCH điều chuyển UPDATE sang B nhưng chưa commit. POST body A đã auth thật với chi nhánh A; POST chờ tại `FOR UPDATE` | PATCH 200. POST 409 `CHI_NHANH_DA_THAY_DOI`. Quản lý ở B. Không còn ca từ request cũ ở A hoặc B, lịch sử giữ nguyên. |
| C16-05 | POST INSERT thật xong, giữ trước COMMIT. Chứng minh PATCH khóa chờ đúng POST, sau đó ném lỗi fixture trước COMMIT | POST trả 500 từ luồng lỗi thật. PATCH 200, tài khoản bị khóa. ROLLBACK và 0 dòng ca mới theo marker/ID. |
| C16-06 | POST INSERT thật xong, giữ trước COMMIT. Chứng minh PATCH điều chuyển chờ đúng POST, sau đó ném lỗi fixture trước COMMIT | POST trả 500 từ luồng lỗi thật. PATCH 200 và chuyển sang B. 0 ca mới, lịch sử đóng giữ nguyên. |
| C16-07 | Hai POST cùng quản lý tại A. POST 1 đã INSERT trước COMMIT, POST 2 chờ khóa người dùng | Một 200, một 409 `DA_CO_CA_MO`. Đúng một ca `DANG_MO` theo người và theo chi nhánh. Chấp nhận tên một trong hai index đã duyệt. |
| C16-08 | Hai quản lý khác nhau tại A. POST 1 giữ sau INSERT. POST 2 lấy được khóa dòng người khác và `FOR SHARE` tại A rồi chờ tại INSERT | Một 200, một 409 `DA_CO_CA_MO`. Đúng một ca `DANG_MO` tại A và đúng người thắng. Nếu ghi nhận lỗi gốc, kiểm tên index theo chi nhánh. |

**Điều phối.** Khởi động app thật qua adapter chỉ dành cho test, cài trước khi import app và dùng HTTP loopback. Dùng hai client giao dịch, lấy PID trên cùng client trước BEGIN hoặc sau SET READ COMMITTED. Dùng cổng chờ trong test harness để giữ request thứ nhất tại bước đã chọn. Qua client quan sát riêng, lọc đúng database, PID thứ hai, câu đang chạy và `wait_event_type='Lock'`. Chỉ mở cổng chờ khi `pg_blocking_pids(PID_chờ)` chứa PID blocker dự kiến. Với C16-03/04, ghi nhận auth SELECT của POST đã đọc dòng fixture cũ và request đã tới câu khóa trước khi cho PATCH commit. Giới hạn thời gian chờ và không dùng khoảng ngủ cố định hoặc thứ tự `Promise.all` để suy ra bên thắng. [Guard](../../../backend/test/support/testDatabase.js#L55) · [Adapter](../../../backend/test/support/integrationDatabase.js#L34) · [Mẫu quan sát phiên chờ](../../../backend/test/support/employeeIntegration.js#L209)

**Rollback và ràng buộc.** Ở C16-05/06 test harness chờ INSERT thực hiện xong rồi gây lỗi có chủ đích trong callback trước COMMIT. Quan sát lệnh rollback và dùng SQL đọc độc lập kiểm lại, để HTTP tự trả từ code dự án. Mất kết nối trong khi COMMIT chạy là trường hợp kết quả chưa xác định, cần đối chiếu dữ liệu bằng phiên mới và không tự retry. C16-08 cô lập cạnh tranh theo chi nhánh. Nếu cần kiểm riêng index theo người, dùng SQL fixture local có guard, hai chi nhánh khác nhau và cùng một ID người dùng fixture, thử hai ca `DANG_MO` trong transaction kiểm ràng buộc rồi rollback. Ghi nhận SQLSTATE `23505` và tên index theo người. Đây là SQL hỗ trợ kiểm schema, vì API chỉ cho mở ca theo chi nhánh hiện tại. [Hai index ca P1](../../../backend/db/schema.sql#L308) · [Kiểm tính duy nhất của PostgreSQL 15](https://www.postgresql.org/docs/15/index-unique-checks.html)

**An toàn và cleanup.** Chỉ PostgreSQL 15 local `127.0.0.1:5432`, DB `nhom36_test`, user `nhom36_tester`, SSL false, lấy cấu hình từ `backend/.env.test.local` qua guard và xác minh cả phiên, không fallback. Dùng marker và sổ ID fixture. Chụp snapshot trước/sau bằng truy vấn chỉ đọc, sắp theo ID, so số dòng và SHA-256 trên `nguoi_dung`, `chi_nhanh`, `ca_lam`, `don_hang` và `ma_giam_gia`. Trong `finally` luôn giải phóng cổng chờ, chờ các request/transaction kết thúc trong thời hạn hữu hạn, đóng client và xóa đúng fixture theo ID/marker, xóa ca trước tài khoản và chi nhánh. Nếu HTTP bị ngắt, dò cả marker cùng người dùng/chi nhánh fixture để nhận diện ca đã commit nhưng chưa nhận ID. Xác nhận 0 fixture còn lại và seed khớp snapshot. Sequence không nằm trong snapshot. Các UPDATE chi nhánh hỗ trợ test nếu có chỉ tác động fixture. [Snapshot và cleanup tham chiếu](../../../backend/test/support/employeeIntegration.js#L234) · [Giới hạn evidence nhân viên](W13-P4-employee-api.md#snapshot-và-cleanup)

### Regression và ghi nhận đóng góp 02.04

Node `v24.11.1`. `node --check` đạt cho 15 file JavaScript liên quan. Hai lượt riêng với `node --test --test-isolation=none --test-reporter=tap` đạt **82 PASS** cho mở ca và **33 PASS** cho nhân viên, cả hai có **0 FAIL, 0 SKIP**. Regression chạy mỗi file bằng tiến trình riêng với cùng lệnh. Năm cờ SQL branch, employee, product, report và voucher đặt `0`; đã rà source test và chỉ thấy năm cờ này.

| File | PASS | FAIL | SKIP |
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
| `products.integration.test.js` | 0 | 0 | 12 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `reports.test.js` | 5 | 0 | 6 |
| `shifts.test.js` | 44 | 0 | 0 |
| `shifts-open.test.js` | 82 | 0 | 0 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **Tổng 17 file** | **331** | **0** | **50** |

Tổng unique theo lần regression khớp baseline 331 PASS. Hai lượt chạy riêng đã nằm trong tổng này.

| Mã | Revision và thành phần | Công việc đã có và phần giữ nguyên | Việc 02.04 thực hiện | Evidence và trạng thái |
| --- | --- | --- | --- | --- |
| KT-01 | `c3b4a2c` · [API và INSERT của P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L92) · [FK và unique index](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/db/schema.sql#L288) | API mở ca, schema, FK, hai index P1. Giữ code production tại baseline 02.04 | Đối chiếu nguồn gốc, thứ tự khóa và phạm vi bảo vệ của từng ràng buộc | Đối chiếu tĩnh và SHA-256, chờ BA/PO review 02.04 |
| KT-02 | `5123eae` · [PATCH và khóa nhân viên P4](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/5123eae52e15778c75b96c41e723ad62046e7d1a/backend/src/controllers/employeeController.js#L149) · [POST hiện tại, đã triển khai 02.03](../../../backend/src/controllers/caLamController.js#L165) | Hai PATCH đã khóa dòng người dùng tại baseline P4. Transaction POST thuộc phần đóng góp 02.03. Giữ byte các controller, router, helper và suite test | Rà assertion, chạy lại mock/regression, lập ma trận PostgreSQL cho tám ca C16, ghi rõ mức bằng chứng cũ và hiện tại | 331 PASS và ma trận QA chưa chạy. Chờ nghiệm thu 02.04 |

Tỷ lệ đóng góp tạm tính P1 giữ **70%**. 02.04 không phát sinh sửa lỗi production hay phát triển API mới.

**Trạng thái 02.04** · PASS đối chiếu source và mock trong phạm vi ba endpoint. Diff lượt này chỉ gồm bốn tài liệu. Chờ BA/PO review và người dùng nghiệm thu. Checkpoint chính thức **17/71 (23,94%)**, dự kiến **18/71 (25,35%)** sau nghiệm thu. PostgreSQL concurrency vẫn là điều kiện nghiệm thu của 02.07.

## M. 02.05 · Chốt ca và đối soát tiền

### Baseline và nghiệm thu 02.04

BA/PO đã review bốn tài liệu và người dùng đã nghiệm thu 02.04. Checkpoint hiện tại **18/71 (25,35%)**, giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **4/8**. Tiến độ P4 theo phân công **20/24 (83,33%)**. Nhánh `feat/p4-final-backend`, HEAD `192b93aafe80d684fe6a31189ec63be176dad4a1`, index trống. Đầu lượt đúng chín đường dẫn tích lũy. `chotCa` ban đầu khớp revision P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` và baseline nhân viên P4 `5123eae52e15778c75b96c41e723ad62046e7d1a`. [Chốt ca gốc tại P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L138) · [Khóa nhân viên tại baseline P4](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/5123eae52e15778c75b96c41e723ad62046e7d1a/backend/src/controllers/employeeController.js#L149)

| Đường dẫn tích lũy đầu 02.05 | SHA-256 đầu lượt |
| --- | --- |
| `AGENTS.MD` | `63d5a631f13894a006a00cdaf6877c3e99bf6b79ab23cefcd8ce663c0e993560` |
| `backend/src/app.js` | `19ef93ba71726a34fc33bb3cc1097f8ff52b4cb93e802200d353a7f97d30757b` |
| `backend/src/controllers/caLamController.js` | `d724fcaef2bcf6da5f32a33a5dd62dd171be5108936b0a170384c05073de1f47` |
| `backend/src/routes/caLam.js` | `57a617322aeeece4e96e222120260d669cb2f7de802d011d4a4db89ae2b75f36` |
| `docs/api-contract.md` | `b01efee6924e048bb9d890bdcffefb2a9be05c58d2cb94a8c2f21afa73e5f117` |
| `docs/use-case.md` | `cedfe4d2d290e10eee3175cf5b8e9de25e94999b64f316ae77bdf796121366a4` |
| `backend/test/shifts.test.js` | `927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3` |
| `backend/test/shifts-open.test.js` | `17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e` |
| Evidence này | `3fae8c0072ff5fc9569089fe475bc4baaf6ae8e85f3b44f8eed04a6478b3b98e` |

Đối chiếu cuối lượt cho thấy 62 file được bảo vệ giữ nguyên SHA-256, gồm `app.js`, hai suite ca trước đó và các file sau.

| File được bảo vệ | SHA-256 đầu và cuối lượt |
| --- | --- |
| `backend/src/controllers/employeeController.js` | `dd3d7f892bfe7f7459fd711b569bb4c226461ea2064a7eaf486281ed500b2fce` |
| `backend/src/routes/employees.js` | `9d525e8a2c27bf8d192ee4f4afcf59a220706f907e573e4938c9368e4aaf8bd6` |
| `backend/src/controllers/orderController.js` | `ec95592da4cb973dc7a87f4777552e8cb44b71ee77f481c142d5ea425933683d` |
| `backend/src/services/orderState.js` | `bbc8b16fe546699ce1020504b8f3901e8912010de63bcedd96160be6d5e45bed` |
| `backend/src/db.js` | `c243ac2ac24abfa74aa75080e6cebd544a5b7582297c79214592ecdb4a83c4f2` |
| `backend/src/middleware/auth.js` | `598e517ba57faa44cccbea23425904a9927e31688036a7830b763947d54141b8` |
| `backend/src/middleware/errorHandler.js` | `28f6d7a2cebc56cb527bf51b18a331965f65d60102e054a505c20e08e6b30ec9` |
| `backend/db/schema.sql` | `6576924f84738c7a4aa1016b5244d1f34f10b52a2f571f24050d5c5d5e1959ab` |
| `backend/db/seed.sql` | `865a07a156d29ffe8f5024cab1320e06592be6a07e2093dc7427baa5eec670b6` |
| `backend/test/employees.test.js` | `bd4c31de1771cb7b1dca762c32d9a5dc1c53f31417b95124af985ad0ab8fd15d` |
| `backend/test/employees.integration.test.js` | `32bcbec86b3495e8fcfb1b181e0de2ec034869eb3d083b504f12d98afb7d1404` |

### Tái hiện HTTP trước và sau sửa · 02.05

Cùng kịch bản HTTP loopback, transaction helper thật với pool/client mock. Fixture quản lý 7, ca 21, tiền đầu ca 500.000 đồng, đơn hoàn tất tiền mặt 300.000 đồng và chuyển khoản 200.000 đồng. Body hợp lệ gửi thực nhập 780.000 đồng và 190.000 đồng cùng ghi chú mẫu. Biến thể ngoài quyền thay đổi người mở, chi nhánh hoặc cả hai.

| Phát hiện | Trước sửa | Sau sửa |
| --- | --- | --- |
| CA-04 · Ca chi nhánh khác hoặc ca cùng chi nhánh do người khác mở | Cả hai trả 200, chạy `caLock → pending → sum → UPDATE` | Cả hai trả `403 FORBIDDEN` sau khóa người dùng và ca, không truy vấn đơn hoặc UPDATE |
| CA-04 · Ca ngoài quyền có đơn còn chờ | `409 CON_DON_CHUA_KET_THUC` và lộ `ma_don=["DON-FIXTURE-01"]` | `403 FORBIDDEN` và envelope chỉ có `error`. Không phát sinh truy vấn pending |
| CA-10 · Thiếu tiền chuyển khoản hoặc gửi tiền mặt dạng chuỗi | Cả hai trả 200 và ghi snapshot | Cả hai trả `400 VALIDATION` sau auth, không mở transaction |
| CA-05, CA-06, CA-07 · Tiền thực nhập và ghi chú khác snapshot kỳ vọng | 200, 13 trường, mặt thực tế 800.000, CK thực tế 200.000, chênh lệch 0. Ghi chú cũ `note-cu-fixture` | 200, 14 trường, mặt thực tế 780.000, CK thực tế 190.000, chênh lệch −20.000. Ghi chú `note-moi-fixture` sau trim |
| Parser · JSON lỗi, thiếu token | `500 INTERNAL` trước auth, logger được gọi một lần | `401 UNAUTHORIZED`, không truy vấn hay gọi logger lỗi |
| Parser · JSON lỗi, tài khoản quản lý hợp lệ | `500 INTERNAL` trước auth, logger được gọi một lần | `400 VALIDATION` sau auth, không mở transaction hay gọi logger lỗi |

Tham số UPDATE trước là `["500000",800000,200000,800000,0,21]`. Sau là `[500000,800000,190000,780000,-20000,21,true,"note-moi-fixture"]`. Thứ tự lần lượt là doanh thu, tiền mặt kỳ vọng, CK thực nhập, mặt thực nhập, chênh lệch, ID ca và hai tham số ghi chú. Đây là dữ liệu fixture đã quan sát qua mock. [Source chốt hiện tại](../../../backend/src/controllers/caLamController.js#L256) · [Suite HTTP](../../../backend/test/shifts-close.test.js)

### Parser, quyền, snapshot và DTO

- PATCH dùng lại `routeMoCa`, tên export lịch sử của router ghi mount trước parser chung. Chốt và mở đều chạy auth, vai trò, parser JSON cục bộ rồi handler. Mapping `400/413/415 VALIDATION` dùng chung và giữ đối tượng AppError mang `ma_don`. `app.js` giữ nguyên vì mount sẵn. GET hiện tại và GET lịch sử giữ vị trí sau parser chung. [Thứ tự mount](../../../backend/src/app.js#L9) · [Hai route ghi](../../../backend/src/routes/caLam.js#L26)
- Chỉ nhận ID ca dương an toàn dạng chữ số và hai khoản thực nhập nguyên JSON không âm. Ghi chú bỏ qua thì giữ, chuỗi trim rỗng xóa thành SQL NULL, kiểu sai hoặc NUL trả 400. Cặp tham số boolean và text trong `CASE` phân biệt bỏ trường với xóa ghi chú. [Validation](../../../backend/src/controllers/caLamController.js#L217)
- Trong `READ COMMITTED`, khóa và đọc lại `nguoi_dung FOR UPDATE` trước khi khóa `ca_lam FOR UPDATE`. Kiểm cả ID người mở và chi nhánh hiện tại trước trạng thái, pending, tổng tiền và UPDATE. Giữ `404 NOT_FOUND`, `409 CA_DA_DONG` và `409 CON_DON_CHUA_KET_THUC`. `ma_don` nằm ngoài `error`, có thứ tự theo mã đơn, chỉ từ ca đã kiểm quyền. Ca ở chi nhánh tạm nghỉ vẫn chốt được khi đủ điều kiện. [Transaction chốt](../../../backend/src/controllers/caLamController.js#L256)
- Giữ nguyên nguyên lý P1 là cộng `thanh_tien` sau giảm giá của đơn `HOAN_TAT` theo `ca_lam_id` và tách phương thức. Dùng phép tổng hợp có FILTER và cast text. Tiền mặt kỳ vọng là tiền đầu ca cộng tiền mặt từ đơn, dùng BigInt để kiểm tổng trước khi ghi. Hai khoản thực nhập lấy từ body. Hiệu của hai số nguyên an toàn không âm là chênh lệch có dấu. Giữ điều kiện UPDATE theo ID và `DANG_MO`, ghi thời điểm đóng và snapshot. [Tổng hợp và UPDATE](../../../backend/src/controllers/caLamController.js#L307)
- DTO 14 trường lấy từ RETURNING, riêng `tien_ck_ky_vong` lấy từ tổng chuyển khoản đã kiểm khớp snapshot. Kiểm tiền, ID, ghi chú, thời điểm, trạng thái và tính nhất quán trước COMMIT. Số tiền/aggregate vượt miền, DTO thiếu hoặc sai trả `500 INTERNAL` và rollback. Chỉ gửi 200 sau COMMIT. Mapper cũ chỉ còn được chốt sử dụng ở đầu lượt, nên đã bỏ sau khi PATCH dựng DTO từ snapshot. [DTO và kiểm snapshot](../../../backend/src/controllers/caLamController.js#L343) · [DB helper](../../../backend/src/db.js#L36)

### Ghi nhận KT theo thành phần

| Mã | Gốc và phần kế thừa | Việc thực hiện ở 02.05 | Evidence và trạng thái |
| --- | --- | --- | --- |
| KT-01 | `c3b4a2c`, PATCH `QUAN_LY`, schema, transaction, khóa dòng ca, kiểm pending, chặn chốt lặp, tổng đơn hoàn tất và UPDATE snapshot theo ID | Dùng lại các phần nghiệp vụ P1 trong cùng handler. Giữ envelope pending và HTTP 200 sau transaction | [Khóa, pending và UPDATE gốc](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L150), chờ nghiệm thu 02.05 |
| KT-02 | `c3b4a2c`, mã pending/chốt lặp và nguyên lý chỉ cộng đơn hoàn tất | Thêm test CHO_PHA, DANG_PHA, cả hai, ca đã đóng, đơn hủy và ca khác, UPDATE rowCount 0 | [Suite chốt ca](../../../backend/test/shifts-close.test.js), HTTP mock PASS |
| KT-03 | `c3b4a2c`, hàm chốt có tiền thực nhập và phạm vi quản lý theo đặc tả | Sửa CA-04, CA-05, phần CK của CA-06, CA-07 và ép kiểu của CA-10. Kiểm quyền trước truy vấn đơn, lưu đúng số gửi và hiệu có dấu | [Chốt ca gốc](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L138), before/after mục M |
| KT-04 | `c3b4a2c`, đã đặc tả ghi chú chốt, UPDATE gốc chưa dùng trường này | Giữ ghi chú cũ khi bỏ, trim khi gửi, xóa thành SQL NULL khi gửi chuỗi rỗng, trả giá trị DB | [Đặc tả thuộc revision P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/AGENTS.MD#L94) · [P1-01](../../week12/HANDOVER.md#p1-01--chốt-ca-đúng-số-tiền-và-chi-nhánh--ưu-tiên-1-tồn-tuần-12), mock PASS |
| KT-05 | `c3b4a2c`, khóa ca P1. `5123eae`, giao thức khóa nhân viên. 02.03, parser mở ca | Thêm khóa người dùng và đọc lại trước khóa ca, áp parser cục bộ lên PATCH, DTO C18 và kiểm số nguyên an toàn trong chốt | [Khóa nhân viên P4](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/5123eae52e15778c75b96c41e723ad62046e7d1a/backend/src/controllers/employeeController.js#L149) · [Hai route ghi](../../../backend/src/routes/caLam.js#L26), chờ QA PostgreSQL |

Tỷ lệ đóng góp tạm tính P1 giữ **70%**. Ghi nhận 02.05 giới hạn ở hoàn thiện PATCH đã có. Công việc mở ca và quản trị nhân viên giữ ghi nhận tại các bước trước.

### HTTP mock và regression · 02.05

Node `v24.11.1`. Syntax check đạt cho controller, router, `app.js` và suite mới. Chạy riêng `node --test --test-isolation=none --test-reporter=tap backend/test/shifts-close.test.js` đạt **112 PASS, 0 FAIL, 0 SKIP**. Mô hình Express loopback dùng transaction helper production và chỉ thay pool/client. Kiểm thứ tự câu SQL, client và tham số, scope trước trạng thái/pending, đúng 14 trường, tiền thực nhập và ghi chú đã lưu. Suite cũng kiểm tổng tiền mặt kỳ vọng đúng/vượt MAX_SAFE_INTEGER, chênh lệch âm sát biên, RETURNING lỗi sau UPDATE, lỗi COMMIT và giữ COMMIT để chứng minh chưa gửi HTTP.

| Nhóm suite PATCH | PASS |
| --- | ---: |
| Auth/role trước parser | 7 |
| Validation URL/body | 47 |
| Parser HTTP | 6 |
| Đọc lại người dùng dưới khóa và phạm vi | 16 |
| Trạng thái và pending | 5 |
| Đối soát và DTO | 7 |
| Biên số nguyên an toàn | 9 |
| Rollback DTO, lỗi truy vấn và COMMIT | 15 |
| **Tổng** | **112** |

Regression mỗi file một tiến trình theo cùng lệnh. Năm cờ `N36_BRANCH_SQL_TEST`, `N36_EMPLOYEE_SQL_TEST`, `N36_PRODUCT_SQL_TEST`, `N36_REPORT_SQL_TEST` và `N36_VOUCHER_SQL_TEST` đặt `0`. Rà source test xác nhận đây là năm cờ SQL opt-in.

| File | PASS | FAIL | SKIP |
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
| `products.integration.test.js` | 0 | 0 | 12 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `reports.test.js` | 5 | 0 | 6 |
| `shifts.test.js` | 44 | 0 | 0 |
| `shifts-close.test.js` | 112 | 0 | 0 |
| `shifts-open.test.js` | 82 | 0 | 0 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **Tổng 18 file** | **443** | **0** | **50** |

17 suite cũ giữ **331 PASS**. Tổng chỉ tính suite chốt ca một lần. Mapping nội bộ lỗi transport ở suite mở ca vẫn chạy với cùng hàm chuẩn hóa được PATCH sử dụng. Mock chứng minh lệnh SQL gửi đi, phép tính, DTO và hành vi của helper với client giả lập. Chưa kiểm thực thi aggregate/constraint, khóa, rollback và tranh chấp trên PostgreSQL thật. Khi mất kết nối ở COMMIT, kết quả có thể chưa xác định. Handler không retry tự động.

### Dependency nhân viên, đơn hàng và Android

- **Quản trị nhân viên.** Nếu chốt commit trước khi PATCH kiểm ca mở thì PATCH có thể khóa/điều chuyển sau khi lấy khóa người dùng. Nếu PATCH lấy khóa trước và thấy ca còn mở, PATCH trả `409 NHAN_VIEN_DANG_CO_CA_MO`. Chốt rollback giữ ca mở để PATCH tiếp tục bị chặn. Kiểm dưới khóa bắt được thay đổi tài khoản sau auth, như fixture quản lý chuyển chi nhánh. Đây là phân tích thứ tự dự kiến; QA runtime liên module thuộc 02.07. [Khóa nhân viên](../../../backend/src/controllers/employeeController.js#L149)
- **Tạo đơn và cập nhật trạng thái.** P1 khóa dòng ca trước khi tạo đơn, giữ tới COMMIT. Chốt dùng cùng khóa trước khi kiểm pending. Nếu tạo đơn thắng và commit đơn pending, chốt sẽ thấy đơn khi kiểm. Nếu chốt thắng, luồng tạo đơn chờ khóa rồi kiểm điều kiện ca mở lại. Mã trả về và idempotency quanh ca đóng cần QA giai đoạn 3. Cập nhật trạng thái đơn khóa dòng đơn, có điều kiện trạng thái cũ, cộng điểm và ghi log trong transaction. State machine chặn chuyển từ `HOAN_TAT`/`HUY` về pending. Số liệu chốt dựa trên tính bất biến này của trạng thái terminal và việc đơn mới đi qua khóa ca. Nếu một đơn pending đang kết thúc đồng thời, chốt có thể còn thấy phiên bản pending đã commit trước đó và trả 409; QA giai đoạn 3 cần kiểm lượt thử lại sau khi đơn kết thúc. [Tạo đơn và khóa ca](../../../backend/src/controllers/orderController.js#L199) · [Đổi trạng thái đơn](../../../backend/src/controllers/orderController.js#L543) · [State machine](../../../backend/src/services/orderState.js#L5) · [P1-02](../../week12/HANDOVER.md#p1-02--khép-kín-transaction-tạo-đơn-và-trạng-thái--ưu-tiên-2-tồn-tuần-12)
- **Android P2.** Retrofit dùng PATCH `/api/ca-lam/:id/chot` với một JSON body, hai khoản thực nhập bắt buộc và ghi chú tùy chọn. Dùng `long`/`Long` để giữ miền giá trị. Đọc DTO 14 trường, hiển thị kỳ vọng, thực nhập và chênh lệch do backend trả. Lỗi pending đọc `ma_don` ngoài `error`. Chủ chuỗi chỉ có quyền xem ca và lịch sử. Việc nối Android thuộc bước bàn giao sau. [Hợp đồng PATCH](../../api-contract.md#134-patch-chốt-ca-theo-c17)

### Bổ sung QA 02.07 · snapshot 19 bảng

BA/PO yêu cầu snapshot **toàn bộ 19 bảng** trước khi tạo fixture và sau cleanup. Phạm vi này thay cho nhóm năm bảng nêu trong kế hoạch cũ ở mục L. So số dòng và SHA-256 trên dữ liệu sắp xếp ổn định theo khóa chính, gồm đầy đủ các phần của khóa ghép. Dùng biểu diễn giữ chính xác số nguyên và thời gian, lưu số dòng/hash, không lưu nội dung thô hoặc thông tin xác thực vào evidence. Giữ guard local, cleanup theo marker và ID fixture theo thứ tự FK. Xác nhận fixture còn 0 và dữ liệu seed khớp snapshot. Sequence nằm ngoài snapshot và không reset. 02.05 chỉ bổ sung kế hoạch, chưa chạy SQL. [Mô hình 19 bảng](../../../AGENTS.MD#4-mô-hình-dữ-liệu-tóm-tắt-19-bảng) · [Ma trận đồng thời](#ma-trận-concurrency-postgresql-0207)

**Trạng thái 02.05** · PASS HTTP mock và regression. Chờ BA/PO review và người dùng nghiệm thu. Checkpoint chính thức **18/71 (25,35%)**, dự kiến **19/71 (26,76%)** sau nghiệm thu. GET lịch sử thuộc 02.06, PostgreSQL QA ca làm thuộc 02.07.

## N. 02.06 · Lịch sử ca theo C15–C18

### Baseline và nghiệm thu 02.05

BA/PO đã review bảy file và người dùng đã nghiệm thu 02.05. Checkpoint chính thức **19/71 (26,76%)**, giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **5/8**. P4 theo phân công ban đầu **20/24 (83,33%)**. Nhánh `feat/p4-final-backend`, HEAD `192b93aafe80d684fe6a31189ec63be176dad4a1`, index trống, đúng mười đường dẫn tích lũy. Đã đối chiếu `layLichSu` đầu lượt với P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` và baseline nhân viên `5123eae52e15778c75b96c41e723ad62046e7d1a`. [Handler lịch sử P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L223) · [Khóa nhân viên tại baseline P4](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/5123eae52e15778c75b96c41e723ad62046e7d1a/backend/src/controllers/employeeController.js#L149)

| Đường dẫn tích lũy đầu 02.06 | SHA-256 đầu lượt |
| --- | --- |
| `AGENTS.MD` | `a7d5736ab67cf1eb9f690d02f047fe934e9d8efe1911e79f58741bde8a2c3e10` |
| `backend/src/app.js` | `19ef93ba71726a34fc33bb3cc1097f8ff52b4cb93e802200d353a7f97d30757b` |
| `backend/src/controllers/caLamController.js` | `3f3af01e8af1a0a2160fa2f0dd95fc4c05f9299b3926e8c7e764bbe81149772d` |
| `backend/src/routes/caLam.js` | `c6ec2d5302d5edf4cb145591eb35b8a2eb6b23c4361877e2501b428846b995cb` |
| `docs/api-contract.md` | `6491286b390948cb82c106a58deaff910d040d6dffb626f261591ef55139b490` |
| `docs/use-case.md` | `76d2aa2d347c29175083a68b73a54e268a43c4f9289f7ad6fe5d49e6dde99b4c` |
| `backend/test/shifts.test.js` | `927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3` |
| `backend/test/shifts-open.test.js` | `17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e` |
| `backend/test/shifts-close.test.js` | `24d0f6d4d7fab3138bf3b51847133fed4420105cf9380f2149a05ec593b3434f` |
| Evidence này | `dfd7888e8f86603c86a9bff89e0bf0a9a545f6c578fa473056c53f90d3c66300` |

### Tái hiện HTTP trước và sau sửa · 02.06

Dùng cùng kịch bản Express loopback với DB mock và ca đóng fixture ở CN1, CN2. Các ID và số tiền trong bảng là dữ liệu fixture. Mock ghi lại câu SQL và tham số, phần kiểm ngày chỉ chứng minh SQL được dựng và validation HTTP.

| Phát hiện | Trước sửa | Sau sửa |
| --- | --- | --- |
| CA-10 · Quản lý CN1 gửi ID CN2 | `200`, SQL nhận `[1]`, trả ca CN1 | `403 FORBIDDEN`, 0 truy vấn lịch sử |
| CA-10 · Quản lý có chi nhánh `null` | `200 []`, SQL nhận `[0]` | `403 FORBIDDEN`, 0 truy vấn lịch sử |
| CA-10 · Chủ chuỗi gửi ID `0` hoặc `2e0` | `200`, SQL lần lượt nhận `[0]` và `[2]` | Cả hai `400 VALIDATION` trước SQL. ID chữ đã trả 400 từ trước và vẫn trả 400 |
| CA-10 · `chi_nhanh_id=` hoặc `tu=&den=` | `200`, SQL không có tham số lọc tương ứng | `400 VALIDATION` trước SQL |
| CA-10 · `tu=2026-02-30` | Mock ghi nhận `200` và tham số `["2026-02-30"]` được chuyển vào `$1::date` | `400 VALIDATION`, ngày sai bị chặn trước SQL |
| CA-10 · Hai cận `2026-12-12` | SQL tạo `mo_luc >= $1::date` và `mo_luc <= ($2::date + 1)` | SQL dùng `>=` đầu ngày và `<` đầu ngày liền sau, chuyển cả hai cận bằng `AT TIME ZONE 'Asia/Ho_Chi_Minh'` |
| CA-09 · Lịch sử ca đóng | `200`, mảng có tám trường cơ bản, thiếu snapshot | `200`, 14 trường. Fixture trả doanh thu 500.000, CK kỳ vọng 200.000, CK thực nhập 190.000 |

### Phạm vi truy cập, truy vấn và snapshot

- Route P1 giữ quyền `CHU_CHUOI`/`QUAN_LY` và trả mảng trực tiếp. Chủ chuỗi có thể bỏ chi nhánh, hoặc đọc chi nhánh chỉ định kể cả tạm nghỉ. Quản lý phải có chi nhánh hiện tại hợp lệ từ DB và xem được mọi ca của chi nhánh đó. Giữ validation ID nghiêm từ GET ca hiện tại. `trang_thai` chỉ nhận tên chính xác. Ngày lịch kiểm round-trip UTC để xác minh ngày có thật, từ chối năm 0000 và các query rỗng/lặp/array/object. Chuyển đổi ngày người dùng chọn sang mốc thực hiện ở PostgreSQL theo giờ Việt Nam. Khoảng nhiều năm hợp lệ, giới hạn chỉ là 200 dòng. [Router ca](../../../backend/src/routes/caLam.js#L31) · [Validator lịch sử](../../../backend/src/controllers/caLamController.js#L343) · [Validation ngày báo cáo tham chiếu](../../../backend/src/controllers/reportController.js#L8)
- Một câu SELECT dùng CTE lọc chi nhánh, trạng thái và `mo_luc`, chọn tối đa 200 ca theo `mo_luc DESC, id DESC`. LATERAL aggregate trả một dòng theo từng ca mở đã chọn. Cả điều kiện trong aggregate lẫn JOIN giới hạn nhánh tính đơn vào ca `DANG_MO`. Dùng `thanh_tien` của `HOAN_TAT` đúng ca và tách phương thức. Ca mở thiếu đơn hoàn tất có doanh thu/CK kỳ vọng bằng 0, mặt kỳ vọng bằng tiền đầu ca. Tiền thực nhập, chênh lệch và thời điểm đóng là `null`. Điều kiện SQL cố định, dữ liệu lọc qua tham số. [SQL lịch sử](../../../backend/src/controllers/caLamController.js#L398)
- Ca đóng trả nguyên snapshot, gồm chênh lệch đã lưu dù khác phép trừ hiện tại. Không tính lại từ đơn hoặc đổi `null` thành 0. Chỉ suy CK kỳ vọng khi đủ doanh thu, mặt kỳ vọng và tiền đầu ca, với phần mặt từ đơn nằm từ 0 đến doanh thu. Nếu thiếu hoặc không nhất quán, CK kỳ vọng là `null`. Kiểm ID dương và miền an toàn từ text. Một giá trị số ngoài miền làm cả request trả `500 INTERNAL`. DTO có đúng 14 trường, không có ba chỉ số UC-04 và không tác động dữ liệu. [Mapper và phép suy](../../../backend/src/controllers/caLamController.js#L354) · [Snapshot của seed](../../../backend/db/seed.sql#L492) · [Quy tắc khôi phục đầy đủ ở mục 13.8](../../api-contract.md#138-quyết-định-kỹ-thuật-đã-duyệt)
- `soNgie`, `chScope`, `kiemTraBang` và `laNgay` là helper nội bộ chỉ dùng ở handler lịch sử cũ. Đã bỏ helper không còn caller sau thay validation; giữ nguyên ba handler còn lại, query ca hiện tại và các helper đang dùng. App, router và DB parser giữ nguyên hash. [Controller](../../../backend/src/controllers/caLamController.js)

### Ghi nhận KT · 02.06

| Mã | Revision và phần P1/P4 đã có | Phần thực hiện ở 02.06 | Evidence và trạng thái |
| --- | --- | --- | --- |
| KT-01 | `c3b4a2c` · GET lịch sử, auth/router, tám trường cơ bản, filter theo `mo_luc`, SQL tham số, sort và giới hạn 200. Schema chứa snapshot | Kế thừa endpoint và các hành vi trên | [Handler lịch sử P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L223) · [Schema P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/db/schema.sql#L273), chờ review |
| KT-02 | `c3b4a2c` · phạm vi chủ chuỗi, mảng trực tiếp, thứ tự và giới hạn | Bổ sung assertion trên route HTTP, filter, trạng thái rỗng, đọc một câu và LIMIT trước tổng hợp | [Suite lịch sử](../../../backend/test/shifts-history.test.js), HTTP mock PASS |
| KT-03 | `c3b4a2c` · phạm vi quản lý và điều kiện ngày cũ | Sửa kiểm chi nhánh tài khoản/query, validation ID/ngày và cận trên lấy thừa ngày liền sau | [CA-10 tại source P1](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L230) và before/after mục N |
| KT-04 | `c3b4a2c` · đã có lịch sử, UC-04 yêu cầu số liệu đối soát, schema lưu snapshot. SELECT lịch sử chỉ có tám trường | Đưa các giá trị đối soát đã lưu vào lịch sử, giữ nguyên giá trị gốc | [UC-04](../../use-case.md#uc-04-chốt-ca) · [SELECT gốc](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/blob/c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8/backend/src/controllers/caLamController.js#L268), CA-09 trước/sau |
| KT-05 | C18 áp trên lịch sử P1. 02.02 và 02.05 đã định nghĩa số liệu ca mở, DTO chốt và helper kiểm miền | Áp nguồn số liệu theo trạng thái, giữ nullable, suy CK từ ba trường snapshot khi nhất quán, lọc ngày Việt Nam và kiểm ID/tiền an toàn cho lịch sử | [Contract lịch sử](../../api-contract.md#135-get-lịch-sử-ca-theo-c18) · [Mapper](../../../backend/src/controllers/caLamController.js#L370), chờ PostgreSQL QA |

Tỷ lệ đóng góp tạm tính P1 giữ **70%**. 02.06 hoàn thiện endpoint P1 đã có. Công sức triển khai số liệu ca hiện tại/chốt ca và helper đã ghi nhận ở các lượt trước.

### HTTP mock và regression · 02.06

Node `v24.11.1`. `node --check` đạt cho controller và suite mới. Chạy riêng `node --test --test-isolation=none --test-reporter=tap backend/test/shifts-history.test.js` đạt **102 PASS, 0 FAIL, 0 SKIP**. Phần mock ghi SQL, tham số, số lần gọi và fixture trước/sau. Kiểm một câu đọc, không có transaction hoặc lệnh ghi, đúng 14 trường, giữ snapshot, lỗi 500 của cả mảng khi dữ liệu sai, và chuyển `Date` từ driver thành ISO-8601 UTC.

| Nhóm suite GET lịch sử | PASS |
| --- | ---: |
| Auth/RBAC | 6 |
| Phạm vi chi nhánh | 14 |
| Validation ID và trạng thái | 18 |
| Validation ngày và bốn biên giờ Việt Nam trong fixture | 19 |
| Kết hợp filter, thứ tự tham số, sort/LIMIT | 11 |
| DTO và số liệu ca mở | 6 |
| Snapshot ca đóng và nullable | 11 |
| Miền số nguyên an toàn | 17 |
| **Tổng** | **102** |

Regression dùng cùng lệnh với từng file trong tiến trình riêng. Tắt `N36_BRANCH_SQL_TEST`, `N36_EMPLOYEE_SQL_TEST`, `N36_PRODUCT_SQL_TEST`, `N36_REPORT_SQL_TEST` và `N36_VOUCHER_SQL_TEST`. Rà source test xác nhận đây là năm cờ SQL opt-in.

| File | PASS | FAIL | SKIP |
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
| `products.integration.test.js` | 0 | 0 | 12 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `reports.test.js` | 5 | 0 | 6 |
| `shifts.test.js` | 44 | 0 | 0 |
| `shifts-close.test.js` | 112 | 0 | 0 |
| `shifts-history.test.js` | 102 | 0 | 0 |
| `shifts-open.test.js` | 82 | 0 | 0 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **Tổng 19 file** | **545** | **0** | **50** |

Baseline 18 file giữ **443 PASS**. Tổng regression tính suite lịch sử một lần.

### Dependency Android và acceptance PostgreSQL 02.07

- **P2 Android.** Retrofit giữ GET `/api/ca-lam` với `chi_nhanh_id`, `trang_thai`, `tu`, `den` tùy chọn. Chủ chuỗi có thể bỏ chi nhánh để xem toàn chuỗi, quản lý đọc chi nhánh hiện tại. Gửi ngày lịch `YYYY-MM-DD`. DTO có 14 trường, dùng kiểu Java đủ miền cho ID, `long` cho tiền bắt buộc và `Long` cho tiền nullable. Giữ `null` khi deserialize, hiển thị nguồn số liệu theo trạng thái, dùng snapshot Backend đã trả và hiển thị trạng thái danh sách rỗng. API trả tối đa 200 ca, UI cần diễn đạt đúng giới hạn tải. [Contract GET lịch sử](../../api-contract.md#135-get-lịch-sử-ca-theo-c18)
- **Oracle PostgreSQL.** Dùng guard/adapter local và fixture biệt lập. Đối chiếu độc lập kết quả lọc chi nhánh/trạng thái, số liệu ca mở với đơn thật, ca đóng khác tổng đơn, snapshot thiếu hoặc không nhất quán, giá trị sát/vượt miền số nguyên. Kiểm hai ca cùng `mo_luc` bằng thứ tự ID, và tập hơn 200 ca sau filter. Đối chiếu tổng và snapshot bằng truy vấn độc lập theo ID/marker fixture, giữ nguyên snapshot ca đóng.
- **Ngày và phiên DB.** Với `tu=den=2026-12-12`, xác minh loại `2026-12-11T16:59:59.999Z`, lấy `2026-12-11T17:00:00.000Z` và `2026-12-12T16:59:59.999Z`, loại `2026-12-12T17:00:00.000Z`. Chạy ít nhất một lượt với timezone khác Việt Nam trên chính phiên thực thi SQL lịch sử, ví dụ `UTC`, rồi đối chiếu SQL oracle theo bốn mốc UTC. Fixture của mock chỉ kiểm cấu trúc câu SQL và DTO.
- **Tính chỉ đọc và cleanup.** Giữ ma trận C16-01–08, guard local, marker/ID fixture, cleanup theo thứ tự FK, snapshot trước/sau **19 bảng** theo số dòng và SHA-256 ổn định, không reset sequence. Kiểm thêm snapshot sau khi đã tạo fixture và trước khi cleanup để xác nhận riêng GET lịch sử không thay đổi fixture. 02.06 chỉ chuẩn bị kịch bản. [Ma trận C16](#ma-trận-concurrency-postgresql-0207) · [Quy tắc snapshot 19 bảng](#bổ-sung-qa-0207--snapshot-19-bảng)

Module nhân viên, auth/errorHandler, `db.js`, `orderController`, schema/seed, router, `app.js` và ba suite ca làm cũ giữ nguyên SHA-256. Đối chiếu ba handler GET hiện tại, mở và chốt với nội dung trước 02.06. [Hash đầu 02.06](#baseline-và-nghiệm-thu-0205) · [Hash các file bảo vệ ở baseline 02.05](#baseline-và-nghiệm-thu-0204)

**Trạng thái 02.06** · DONE sau BA/PO review và người dùng nghiệm thu. Checkpoint chính thức **20/71 (28,17%)**. Kết quả PostgreSQL và đồng thời ở mục O.

## O. 02.07 · PostgreSQL integration, concurrency và regression

**02.07 đã PASS, BA/PO đã review và người dùng đã nghiệm thu.** 02.06 đã DONE. Checkpoint sau nghiệm thu 02.07 là **21/71 (29,58%)**, giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **7/8**. Tiến độ P4 theo phân công ban đầu giữ **20/24 (83,33%)**.

### Baseline và phạm vi bảo vệ

Nhánh `feat/p4-final-backend`, HEAD `192b93aafe80d684fe6a31189ec63be176dad4a1`. Index trống. Baseline P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8`, baseline nhân viên P4 `5123eae52e15778c75b96c41e723ad62046e7d1a`. Working tree đầu lượt có đúng 11 đường dẫn trong bảng. Baseline regression có 19 file, 545 PASS, 0 FAIL, 50 SKIP.

| Đường dẫn đầu lượt | SHA-256 |
| --- | --- |
| `AGENTS.MD` | `eb14433127ef2dc083b23c0be231cc6e8eb9eabfc2eccd87d069c0552f8878cc` |
| `backend/src/app.js` | `19ef93ba71726a34fc33bb3cc1097f8ff52b4cb93e802200d353a7f97d30757b` |
| `backend/src/controllers/caLamController.js` | `3d06638d373b861395818339dfb43cf9d7da572ff3db96af7b0155c1d94c3b63` |
| `backend/src/routes/caLam.js` | `c6ec2d5302d5edf4cb145591eb35b8a2eb6b23c4361877e2501b428846b995cb` |
| `backend/test/shifts.test.js` | `927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3` |
| `backend/test/shifts-close.test.js` | `24d0f6d4d7fab3138bf3b51847133fed4420105cf9380f2149a05ec593b3434f` |
| `backend/test/shifts-history.test.js` | `59ae856209e44382aa25ad52202d5420ca9dc0a5efa1f6d92b3094481ad90607` |
| `backend/test/shifts-open.test.js` | `17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e` |
| `docs/api-contract.md` | `122d0dfc0def0768ce6ce884d344cd5aaa43e00fde7df4ae730dd9e8c6da507b` |
| `docs/use-case.md` | `2cdc605b69df430247124157756edfedec6b8f11aec85f3287e5b98cb2977160` |
| `docs/week13/evidence/W13-FINAL-02-shifts-employees.md` | `89cf39f3a7551a4f53552e282287261bab12f96ecb2612cc89777f9feda20aa8` |

`backend/src`, các test/support đã nghiệm thu và `backend/db` được đối chiếu theo SHA-256 đầu và cuối lượt. Prefix mục 1–12 của contract dài 45.582 byte, SHA-256 `dac5d72956771fe9b67c8643e03ee76cf388159fc59183be6aadab523a36b473`. Bổ sung [suite HTTP PostgreSQL](../../../backend/test/shifts.integration.test.js) và [hỗ trợ fixture và quan sát khóa](../../../backend/test/support/shiftIntegration.js). Cập nhật trạng thái tại [AGENTS.MD](../../../AGENTS.MD), [contract mục 13](../../api-contract.md#13-api-ca-làm-theo-c15c18), [UC-04](../../use-case.md#uc-04-chốt-ca) và evidence này.

### Guard, fixture và oracle

PostgreSQL **15.20** tại `127.0.0.1:5432`, database `nhom36_test`, current user và session user đều là `nhom36_tester`. SSL tắt, tài khoản không có quyền superuser. Kiểm catalog đủ 19 bảng nghiệp vụ, hai partial unique index hợp lệ và không có phiên DB test khác tại preflight. Mọi client HTTP, fixture, oracle, observer và cleanup dùng guard đã nghiệm thu với `.env.test.local`. HTTP chạy app Express thật trên loopback cổng động, giới hạn đường dẫn và fixture, JWT ký riêng trong tiến trình. Wrapper chỉ quan sát hoặc dừng sau SQL thực thi, áp dụng UTC cho các truy vấn đọc qua adapter và có thể ném lỗi thử nghiệm trước COMMIT. [Guard](../../../backend/test/support/testDatabase.js) · [Adapter đã nghiệm thu](../../../backend/test/support/integrationDatabase.js) · [Wrapper theo request](../../../backend/test/support/shiftIntegration.js#L111)

Tài khoản, chi nhánh, bàn và đơn fixture có mã nhận diện theo lượt. Cleanup xác minh ID cùng marker, tìm cả ca đã commit khi HTTP thiếu response, xóa đơn rồi bàn, ca, người dùng và chi nhánh theo FK. Thử nghiệm ở biên số giữ tiền và ID dưới dạng text hoặc BigInt. Hai nhóm fixture có số tiền không thể biểu diễn được dọn trước GET lịch sử toàn chuỗi. Oracle lấy từng đơn từ PostgreSQL và tính độc lập bằng BigInt, so từng bản ghi ca sau commit. Oracle lịch sử đọc danh sách ứng viên, áp dụng cận UTC, lọc, sắp theo thời điểm mở và ID, rồi lấy 200 ID bằng JavaScript. [Oracle và ma trận ca](../../../backend/test/shifts.integration.test.js#L92)

### GET hiện tại và POST mở ca

| Ca | Kiểm chứng thực tế | Kết quả |
| --- | --- | --- |
| GET hiện tại · quyền và phạm vi | Thiếu/sai JWT 401, KHACH 403, tài khoản khóa 403, chủ chuỗi thiếu chi nhánh 400, quản lý đúng/sai chi nhánh 200/403, không có ca 404, chi nhánh tạm nghỉ vẫn đọc được ca | PASS |
| GET hiện tại · đếm và tổng | Đúng 17 trường. Tiền đầu ca 500.000 đồng, doanh thu sau giảm 500.000 đồng, tiền mặt kỳ vọng 800.000 đồng, chuyển khoản kỳ vọng 200.000 đồng. Hai đơn hoàn tất, một đơn hủy, tổng giảm 30.000 đồng. Đơn pending và đơn ca khác được lọc đúng. Snapshot trước/sau GET trùng | PASS |
| GET hiện tại · token cũ và vượt biên | Token cũ dùng chi nhánh hiện tại trong DB sau điều chuyển. Tổng trên PostgreSQL là 9.007.199.254.740.992, HTTP 500 `INTERNAL` | PASS |
| POST · quyền và dữ liệu sai | CHU_CHUOI/KHACH 403, tài khoản bị khóa 403, xác nhận sai chi nhánh 409, chi nhánh tạm nghỉ 409, payload sai 400. Snapshot giữ nguyên | PASS |
| POST · 14 trường và bản ghi | Tiền đầu ca 0 và MAX_SAFE_INTEGER, ghi chú trim, thiếu hoặc toàn dấu cách thành null. Đúng người, chi nhánh, trạng thái và timestamp do DB ghi. Các cột snapshot chưa nhập vẫn null | PASS |

### C16 · Tám kịch bản HTTP đồng thời

Hai bên là API thật. Mỗi PID giữ và chờ đến từ client giao dịch. Observer riêng xác nhận câu SQL đang chờ, `wait_event_type = 'Lock'`, `wait_event = 'transactionid'` và `pg_blocking_pids(waiter)` chứa PID giữ khóa dưới đây. Chỉ nhả cổng sau khi quan sát. Cột HTTP và giao dịch lần lượt theo thứ tự POST / PATCH, hoặc POST đầu / POST thứ hai.

| Mã | PID giữ → chờ | Câu chờ | HTTP | Giao dịch | Số ca mở | Oracle sau giao dịch |
| --- | --- | --- | --- | --- | ---: | --- |
| C16-01 | 18812 → 3192 | `nguoi_dung FOR UPDATE` | 200 / 409 `NHAN_VIEN_DANG_CO_CA_MO` | COMMIT / ROLLBACK | 1 | POST thắng PATCH khóa, tài khoản giữ nguyên |
| C16-02 | 8660 → 11568 | `nguoi_dung FOR UPDATE` | 200 / 409 `NHAN_VIEN_DANG_CO_CA_MO` | COMMIT / ROLLBACK | 1 | POST thắng PATCH điều chuyển, hồ sơ giữ nguyên |
| C16-03 | 20924 → 14352 | `nguoi_dung FOR UPDATE` | 403 / 200 `TAI_KHOAN_BI_KHOA` | ROLLBACK / COMMIT | 0 | PATCH khóa thắng, auth đã đọc tài khoản chưa khóa |
| C16-04 | 1332 → 18756 | `nguoi_dung FOR UPDATE` | 409 / 200 `CHI_NHANH_DA_THAY_DOI` | ROLLBACK / COMMIT | 0 | PATCH điều chuyển thắng, auth đã đọc chi nhánh cũ |
| C16-05 | 5776 → 10060 | `nguoi_dung FOR UPDATE` | 500 / 200 `INTERNAL` | ROLLBACK / COMMIT | 0 | POST rollback sau INSERT, PATCH khóa thành công |
| C16-06 | 17288 → 2128 | `nguoi_dung FOR UPDATE` | 500 / 200 `INTERNAL` | ROLLBACK / COMMIT | 0 | POST rollback sau INSERT, PATCH điều chuyển thành công |
| C16-07 | 20568 → 13380 | `nguoi_dung FOR UPDATE` | 200 / 409 `DA_CO_CA_MO` | COMMIT / ROLLBACK | 1 | Hai POST cùng quản lý, chỉ người thắng có ca |
| C16-08 | 1664 → 15040 | `INSERT ca_lam` | 200 / 409 `DA_CO_CA_MO` | COMMIT / ROLLBACK | 1 | Hai POST khác quản lý, ca thuộc người thắng |

Ở C16-03 và C16-04, truy vấn auth của POST đọc phiên bản đã commit cũ gồm `bi_khoa=false` và chi nhánh A (ID fixture lần lượt 124 và 126). POST đến `FOR UPDATE`, đợi PATCH rồi áp dụng dữ liệu mới. Lịch sử ca đóng giữ nguyên ở C16-01–06. Các trường hợp rollback sau INSERT ném lỗi kiểm thử trong callback sau khi INSERT đã thành công. PostgreSQL thực hiện rollback và phiên khác không thấy ca mới.

### C17 và hai partial unique index

| Kiểm chứng | Câu chờ / kết quả kỹ thuật | Oracle |
| --- | --- | --- |
| C17-01 · UPDATE chi nhánh fixture giữ khóa trước POST | 9744 → 17536, `chi_nhanh FOR SHARE`. UPDATE COMMIT, POST 409 `CHI_NHANH_TAM_NGHI` | 0 ca mới |
| C17-02 · POST giữ khóa trước UPDATE chi nhánh fixture | 2004 → 8412, `UPDATE chi_nhanh`. POST 200 và COMMIT, UPDATE hoàn tất sau đó | Một ca mới và chi nhánh đã tạm nghỉ |
| `ux_ca_lam_mo_theo_chi_nhanh` | Catalog xác nhận unique `chi_nhanh_id`, partial `DANG_MO`. C16-08 chờ đúng INSERT, nhận SQLSTATE `23505` với tên index này và HTTP 409 `DA_CO_CA_MO` | Ca thuộc quản lý có POST thắng |
| `ux_ca_lam_mo_theo_nguoi_dung` | Catalog xác nhận unique `nguoi_dung_id`, partial `DANG_MO`. SQL trực tiếp dùng cùng quản lý tại hai chi nhánh fixture, nhận `23505` đúng tên index | Rollback cả transaction, tạo được hai ca `DA_DONG` cùng người |

Hai ca C17 dùng một endpoint HTTP và một câu UPDATE fixture làm đối thủ. C16-07 xác minh tuần tự hóa theo người dùng và chỉ một ca mở. Ca SQL cô lập dùng hai chi nhánh để phân biệt hai ràng buộc.

### PATCH chốt và tương thích nhân viên

| Ca | Kết quả thực tế |
| --- | --- |
| Quyền và trạng thái | Quản lý ngoài chi nhánh hoặc khác người mở cùng chi nhánh, chủ chuỗi và KHACH nhận 403. Thiếu ca 404, ca đã đóng trong quyền 409, ngoài quyền không lộ mã đơn. Ca ở chi nhánh tạm nghỉ chốt được. Snapshot nhóm request bị từ chối khớp trước/sau |
| Đơn chưa kết thúc | `CHO_PHA`, `DANG_PHA` và cả hai trả 409 `CON_DON_CHUA_KET_THUC`, đúng `ma_don` ở cấp ngoài `error`. Đơn pending ca khác không cản chốt |
| Đối soát | Response 14 trường và snapshot khớp oracle. Doanh thu 500.000, mặt kỳ vọng 800.000, CK kỳ vọng 200.000, mặt thực nhập 780.000, CK thực nhập 190.000, chênh lệch −20.000 đồng. Ca chỉ mặt, chỉ CK, không đơn hoàn tất, chênh lệch dương và 0 đều đạt |
| Ghi chú và biên | Bỏ trường giữ nguyên, sửa có trim, toàn dấu cách thành SQL NULL. Giá trị sát biên và chênh lệch âm sát biên đạt. Tiền đầu ca hoặc aggregate làm DTO vượt biên trả 500, không commit snapshot |
| Hai PATCH cùng ca | 17740 → 20352 tại `nguoi_dung FOR UPDATE`. Lần thắng HTTP 200, lần còn lại 409 `CA_DA_DONG`. Snapshot giữ tiền mặt 42, CK 21, chênh lệch −18 và ghi chú từ lần thắng |

Ma trận sau dùng hai endpoint HTTP thật. Theo dõi cùng kiểu khóa `transactionid` tại `nguoi_dung FOR UPDATE`. Kết quả HTTP và giao dịch theo thứ tự chốt / nhân viên.

| Ca | PID giữ → chờ | HTTP | Giao dịch | Trạng thái ca sau lượt |
| --- | --- | --- | --- | --- |
| `CLOSE-LOCK-CLOSE` | 10472 → 20808 | 200 / 200 | COMMIT / COMMIT | `DA_DONG` |
| `CLOSE-LOCK-STAFF` | 11740 → 15572 | 200 / 409 `NHAN_VIEN_DANG_CO_CA_MO` | COMMIT / ROLLBACK | `DA_DONG` |
| `CLOSE-LOCK-ROLLBACK` | 18524 → 11664 | 500 / 409 `NHAN_VIEN_DANG_CO_CA_MO` | ROLLBACK / ROLLBACK | `DANG_MO`, snapshot và ghi chú giữ nguyên |
| `CLOSE-MOVE-CLOSE` | 20104 → 2376 | 200 / 200 | COMMIT / COMMIT | `DA_DONG` |
| `CLOSE-MOVE-STAFF` | 11108 → 5220 | 200 / 409 `NHAN_VIEN_DANG_CO_CA_MO` | COMMIT / ROLLBACK | `DA_DONG` |
| `CLOSE-MOVE-ROLLBACK` | 19240 → 6228 | 500 / 409 `NHAN_VIEN_DANG_CO_CA_MO` | ROLLBACK / ROLLBACK | `DANG_MO`, snapshot và ghi chú giữ nguyên |

Khi chốt commit trước, khóa hoặc điều chuyển được phép và snapshot đóng giữ nguyên, kể cả chi nhánh lịch sử. Khi PATCH nhân viên lấy khóa trước và thấy ca mở, PATCH rollback rồi chốt thành công. Khi chốt rollback sau UPDATE, PATCH thấy lại ca mở và bị chặn. Hồi quy nhân viên qua HTTP xác minh sửa hồ sơ và gửi lại chi nhánh hiện tại khi đang có ca, mở khóa và đếm ba ca đóng qua hai chi nhánh. Suite nhân viên cũ vẫn có ba ca phối hợp SQL mô phỏng mở ca của P1, ghi riêng với các cặp endpoint thật ở đây. [Evidence nhân viên](W13-P4-employee-api.md#15-ca-tích-hợp-đã-xác-nhận)

### GET lịch sử

- Chủ chuỗi xem toàn chuỗi và lọc chi nhánh. ID dương không tồn tại trả `[]`. Quản lý xem ca của người khác cùng chi nhánh và dùng phạm vi mới sau điều chuyển. Chặn query khác chi nhánh. Chi nhánh tạm nghỉ và bộ lọc trạng thái vẫn hoạt động.
- DTO có đúng 14 trường. Ca mở chỉ tính đơn hoàn tất cùng ca. Ca đóng có số đơn hoàn tất hiện tại 999 đồng nhưng trả doanh thu snapshot 250 đồng. Giữ chênh lệch đã lưu 444 đồng và các trường nullable. Khi thiếu doanh thu, thiếu mặt kỳ vọng hoặc dữ liệu không nhất quán, chỉ CK kỳ vọng là null. Khi suy ra 0 thì trả 0.
- Client thực thi SELECT lịch sử dùng `TimeZone=UTC`, xác nhận bằng `current_setting('TimeZone')` trên chính client. Với `tu=den=2026-12-12`, bốn mốc UTC lần lượt là `2026-12-11T16:59:59.999Z` bị loại, `2026-12-11T17:00:00.000Z` được lấy, `2026-12-12T16:59:59.999Z` được lấy và `2026-12-12T17:00:00.000Z` bị loại. Dữ liệu có `dong_luc` ngày khác. Ca chỉ có một đầu lọc, ngày nhuận, ngày không tồn tại và khoảng đảo đều đạt.
- Truy vấn có 205 ca phù hợp, thêm ca sai chi nhánh hoặc trạng thái. Trả đúng 200 ID theo oracle, thứ tự giảm dần theo `mo_luc, id`, kể cả lúc trùng timestamp. Tập ít hơn 200 trả đủ.
- ID và chênh lệch sát biên giữ chính xác. ID, tiền đầu ca, snapshot hoặc aggregate vượt biên làm cả request trả 500. Snapshot trước/sau các nhóm GET khớp, gồm ca mở, ca đóng, đơn, người dùng và các bảng liên quan.

### Regression và số test

Lệnh cho mỗi file trong tiến trình riêng là `node --test --test-isolation=none --test-reporter=tap backend/test/<file>.test.js`. Cả sáu cờ SQL đặt `0` khi chạy mặc định. Mỗi lượt SQL chỉ bật cờ của suite tương ứng. `node --check` đạt trên hai file mới, `app.js`, controller/router ca làm và nhân viên, `orderController.js`, `db.js`, auth/errorHandler và guard/adapter kiểm thử.

**A. Regression mặc định**

| File | PASS | FAIL | SKIP |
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
| `products.integration.test.js` | 0 | 0 | 12 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `reports.test.js` | 5 | 0 | 6 |
| `shifts.integration.test.js` | 0 | 0 | 31 |
| `shifts.test.js` | 44 | 0 | 0 |
| `shifts-close.test.js` | 112 | 0 | 0 |
| `shifts-history.test.js` | 102 | 0 | 0 |
| `shifts-open.test.js` | 82 | 0 | 0 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **20 file** | **545** | **0** | **81** |

Suite ca làm đăng ký 31 ca opt-out ở lượt mặc định. Adapter và app chỉ được nạp khi `N36_SHIFT_SQL_TEST=1`.

**B. PostgreSQL ca làm**

| Lượt / nhóm | PASS | FAIL | SKIP | Phạm vi |
| --- | ---: | ---: | ---: | --- |
| Lượt đầu `W13CA-afaf98206a` | 25 | 6 | 0 | Một assertion history toàn chuỗi bị lỗi 500 do fixture vượt biên của ca trước. Năm ca tiếp theo bị chặn trước khi thực hiện, runner tính là FAIL. Cleanup trùng cả 19 bảng |
| Lượt cuối · GET hiện tại | 2 | 0 | 0 | Quyền, oracle, token cũ và vượt miền |
| Lượt cuối · POST mở ca | 1 | 0 | 0 | Quyền, ngữ cảnh, validation và bản ghi |
| Lượt cuối · C16 | 8 | 0 | 0 | Hai HTTP thật |
| Lượt cuối · unique/C17 | 3 | 0 | 0 | Index người dùng độc lập và hai chiều khóa chi nhánh |
| Lượt cuối · chốt ca | 5 | 0 | 0 | Quyền, pending, tiền và chốt đồng thời |
| Lượt cuối · chốt với nhân viên | 6 | 0 | 0 | Commit và rollback ở cả khóa/điều chuyển |
| Lượt cuối · lịch sử | 5 | 0 | 0 | Nullable, timezone, quyền, sort/LIMIT, biên BIGINT và chỉ đọc |
| Lượt cuối · hồi quy nhân viên trong suite ca | 1 | 0 | 0 | Sửa hồ sơ, mở khóa, điều chuyển, đếm ca |
| **Lượt cuối `W13CA-991e910e07`** | **31** | **0** | **0** | Cleanup và snapshot PASS |

Cô lập lỗi lượt đầu bằng cleanup dùng ID ca, chi nhánh và người dùng fixture sau các ca vượt biên. Giữ nguyên assertion toàn chuỗi, chạy lại trọn 31 ca. Từ lúc phát hiện lỗi đến khi xác minh snapshot khớp, các suite SQL khác chưa chạy.

**C. PostgreSQL regression liên module**

| File | Cờ duy nhất bật | PASS | FAIL | SKIP | SHA-256 và số dòng |
| --- | --- | ---: | ---: | ---: | --- |
| `branches.integration.test.js` | `N36_BRANCH_SQL_TEST` | 6 | 0 | 0 | 19/19 khớp |
| `employees.integration.test.js` | `N36_EMPLOYEE_SQL_TEST` | 15 | 0 | 0 | 19/19 khớp |
| `products.integration.test.js` | `N36_PRODUCT_SQL_TEST` | 12 | 0 | 0 | 19/19 khớp |
| **Tổng** | | **33** | **0** | **0** | **19/19 khớp sau toàn bộ lượt SQL** |

Đã chạy PASS **609 test riêng biệt** trong 02.07, từ 545 mặc định, 31 SQL ca làm và 33 SQL liên module. Trong 81 lượt SKIP mặc định, 64 được chạy opt-in ở các lượt riêng. Sáu test SQL báo cáo và 11 test SQL voucher chưa chạy lại trong 02.07.

### Snapshot 19 bảng và cleanup

So số dòng và SHA-256 từ các transaction `REPEATABLE READ READ ONLY` với timezone UTC, sắp biểu diễn `to_jsonb` text theo collation `C`. Bảng dưới dùng lượt cuối của suite ca. Snapshot trước và sau từng suite hồi quy SQL, kể cả snapshot cuối toàn bộ lượt SQL, đều trùng cùng baseline.

| Bảng | Số dòng trước | Số dòng sau | SHA-256 trước | SHA-256 sau | Kết quả |
| --- | ---: | ---: | --- | --- | --- |
| `chi_nhanh` | 3 | 3 | `a497e02ac81dad66a7b0d3425208015d71460ca182183d50b2247d844e7e7ff2` | `a497e02ac81dad66a7b0d3425208015d71460ca182183d50b2247d844e7e7ff2` | PASS |
| `nguoi_dung` | 6 | 6 | `03296f264551123ecb53025fa147a7edbf954078d5300cd39de016e44ffe1439` | `03296f264551123ecb53025fa147a7edbf954078d5300cd39de016e44ffe1439` | PASS |
| `ban` | 30 | 30 | `e5ad10aa0f8e62bae9e2a9e9119cd9c449eeafe61c82b544ae57bcc747424a4c` | `e5ad10aa0f8e62bae9e2a9e9119cd9c449eeafe61c82b544ae57bcc747424a4c` | PASS |
| `ca_lam` | 45 | 45 | `4c2345437e85e0fa74901d4f53d0e71e8c811d2759827da6499b23ea2612cb4b` | `4c2345437e85e0fa74901d4f53d0e71e8c811d2759827da6499b23ea2612cb4b` | PASS |
| `ma_giam_gia` | 3 | 3 | `b8becd0ce71ec5fc13a97ee9919b1504d52bd459f1658fd4f44fa38e7d82e470` | `b8becd0ce71ec5fc13a97ee9919b1504d52bd459f1658fd4f44fa38e7d82e470` | PASS |
| `nhom_mon` | 5 | 5 | `4b7b5138862e6449cf60ab8b546c08011e69324bfb609b743e78450b938e1908` | `4b7b5138862e6449cf60ab8b546c08011e69324bfb609b743e78450b938e1908` | PASS |
| `mon` | 32 | 32 | `c44dc35b135bd2a50fbd4ca943852b5fe2a15c98d7f41392184230e2e91f44ff` | `c44dc35b135bd2a50fbd4ca943852b5fe2a15c98d7f41392184230e2e91f44ff` | PASS |
| `mon_chi_nhanh` | 87 | 87 | `121a9f3ced57b854c39b2c2b68c597b142a0b716bcfcdf9b32f6ae9072e111ce` | `121a9f3ced57b854c39b2c2b68c597b142a0b716bcfcdf9b32f6ae9072e111ce` | PASS |
| `nhom_tuy_chon` | 3 | 3 | `42356a1ce545f2eb5c7ee3bdcbe820105a206c273d0c63fcddc9b7accb037700` | `42356a1ce545f2eb5c7ee3bdcbe820105a206c273d0c63fcddc9b7accb037700` | PASS |
| `tuy_chon` | 9 | 9 | `050b639f2cbcbadf8f79e85aebf6e0617fe15c13da36282ef803c126231c87be` | `050b639f2cbcbadf8f79e85aebf6e0617fe15c13da36282ef803c126231c87be` | PASS |
| `mon_tuy_chon` | 75 | 75 | `cbe8a3d76f7d057883a207662f526ee0135bdf2281ba070d7cd12bdef2b3e2d4` | `cbe8a3d76f7d057883a207662f526ee0135bdf2281ba070d7cd12bdef2b3e2d4` | PASS |
| `topping` | 5 | 5 | `d7113daa9f401429bb61e313aab87366bd53f19bb02bf9a02efa788b8a29265d` | `d7113daa9f401429bb61e313aab87366bd53f19bb02bf9a02efa788b8a29265d` | PASS |
| `mon_topping` | 76 | 76 | `925d8201e5034fb57611cda61a178b8e9d7beb3c8d8bfb930979319484ab75ae` | `925d8201e5034fb57611cda61a178b8e9d7beb3c8d8bfb930979319484ab75ae` | PASS |
| `don_hang` | 66 | 66 | `1e9a3c4b28cb66c8a27eb5ad9e311cb838140da1aaa9e35c464e771cf7b64b63` | `1e9a3c4b28cb66c8a27eb5ad9e311cb838140da1aaa9e35c464e771cf7b64b63` | PASS |
| `chi_tiet_don` | 136 | 136 | `aef497c0a7ee3ff0845c8c2a8ecacef1f2ab5c23d2e1cb11eb4c9dcbc4ca2f4d` | `aef497c0a7ee3ff0845c8c2a8ecacef1f2ab5c23d2e1cb11eb4c9dcbc4ca2f4d` | PASS |
| `chi_tiet_don_tuy_chon` | 405 | 405 | `4cd4891e6c81684e9f90bf0e58cb61aa55d712ad0a62111e6e81f4e9bb192deb` | `4cd4891e6c81684e9f90bf0e58cb61aa55d712ad0a62111e6e81f4e9bb192deb` | PASS |
| `danh_gia` | 0 | 0 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | PASS |
| `lich_su_diem` | 26 | 26 | `a5bde70cd93091f92385e5eb298b47ab20ffe7fd0cbfaebeafa37325fe68660e` | `a5bde70cd93091f92385e5eb298b47ab20ffe7fd0cbfaebeafa37325fe68660e` | PASS |
| `don_hang_log` | 190 | 190 | `b70d81c8e3fab39c3ae7cd5291664f6e78d72acf3d0ac4bc871ee429246aa697` | `b70d81c8e3fab39c3ae7cd5291664f6e78d72acf3d0ac4bc871ee429246aa697` | PASS |

Sau cleanup có 0 chi nhánh, 0 người dùng, 0 bàn, 0 ca và 0 đơn fixture của lượt ca làm, cùng 0 phiên PostgreSQL khác tại thời điểm kiểm tra. Ba mã seed, 66 đơn và 45 ca ban đầu giữ nguyên. Các suite regression cũng báo 0 fixture trong phạm vi tương ứng. Sequence có thể tiến khi tạo fixture hoặc rollback; không reset và không dùng sequence để so snapshot bảng.

Nếu tiến trình bị cưỡng chế dừng, PM có thể dùng marker trong `SHIFT_GUARD` qua guard local để đọc và đối chiếu ID chi nhánh, người dùng, rồi lần theo FK tới bàn, ca và đơn. Sau khi xác nhận quyền sở hữu của từng ID, cleanup theo đúng thứ tự ở support và chụp lại cả 19 bảng. Chưa diễn tập force-kill hoặc mất kết nối đúng lúc COMMIT nên không suy diễn kết quả giao dịch trong các tình huống đó.

### Đóng góp và giới hạn

| Mã | Phần kế thừa và kiểm chứng trong 02.07 |
| --- | --- |
| KT-01 | Kế thừa schema, FK, hai partial unique index, transaction và luồng ca của P1 tại `c3b4a2c`. Qua đối chiếu tĩnh, tạo đơn khóa ca `DANG_MO` và trạng thái terminal bị chặn chuyển tiếp |
| KT-02 | P4 bổ sung bộ test, SQL oracle, cổng chờ, quan sát blocker/waiter, rollback, snapshot và regression trên code đã nghiệm thu |
| KT-03 | Xác nhận runtime cho các lỗi đã xử lý ở 02.02–02.06, gồm quyền bản ghi, aggregate, snapshot và số tiền nhập |
| KT-04 | Xác nhận số liệu UC-04 và lịch sử trả đủ trường hợp đồng đã triển khai |
| KT-05 | Xác nhận giao thức khóa, C15–C18 và kiểm thử liên module giữa ca làm với nhân viên |
| KT-06 | Không phát sinh chức năng nghiệp vụ độc lập trong lượt QA |

Tỷ lệ tạm tính đóng góp P1 giữ **70%**. Contribution 02.07 tính phần QA mới và giữ riêng đóng góp Backend nhân viên ở revision `5123eae`. Dependency tạo đơn đã đối chiếu tĩnh, QA HTTP đầy đủ cho tranh chấp tạo đơn/chốt ca, đổi trạng thái và idempotency thuộc giai đoạn 3–4. Phạm vi quan sát khóa giới hạn ở các thứ tự đã thử. Lỗi đánh số luồng ngoại lệ UC-04 để 02.08. [Khóa ca lúc tạo đơn](../../../backend/src/controllers/orderController.js#L204) · [Kiểm trạng thái đơn terminal](../../../backend/src/controllers/orderController.js#L410)

**Trạng thái 02.07** · DONE sau BA/PO review và người dùng nghiệm thu. Checkpoint **21/71 (29,58%)**. Diff lượt 02.07 gồm hai file test/support mới và bốn tài liệu. Lượt 02.07 không stage, commit hoặc deploy.

## P. W13-FINAL-02.08 · Nghiệm thu và đóng gói giai đoạn 2

BA/PO đã review sáu file 02.07 và kết luận PASS. Người dùng đã nghiệm thu 02.07 và cho phép tạo một commit local cho giai đoạn 2 sau khi qua các bước kiểm tra. Checkpoint chính thức **21/71 (29,58%)**, giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **7/8**. Các giai đoạn 3–9 chưa triển khai. Tiến độ P4 theo phân công ban đầu giữ **20/24 (83,33%)**. Sau review và nghiệm thu 02.08, mốc dự kiến là **22/71 (30,99%)**, giai đoạn 2 **8/8**.

| Nhiệm vụ | Trạng thái | Nội dung đã đối chiếu |
| --- | --- | --- |
| 02.01 · Phân tích và contract | DONE | Chốt C15–C18, đối chiếu P1/P4 và CA-01–CA-10. [Mục A–I](#a-baseline-và-nguồn-gốc) |
| 02.02 · GET ca hiện tại | DONE | Phạm vi chi nhánh, 17 trường và chỉ số UC-04. [Mục J](#j-0202--get-ca-hiện-tại) |
| 02.03 · POST mở ca | DONE | Ngữ cảnh chi nhánh, parser cục bộ và thứ tự khóa. [Mục K](#k-0203--post-mở-ca-và-validation) |
| 02.04 · Giao thức với nhân viên | DONE | Nguồn và thứ tự khóa dùng chung, acceptance C16. [Mục L](#l-0204--kiểm-chứng-giao-thức-c16) |
| 02.05 · PATCH chốt ca | DONE | Quyền bản ghi, số tiền thực nhập, snapshot và chênh lệch. [Mục M](#m-0205--chốt-ca-và-đối-soát-tiền) |
| 02.06 · GET lịch sử | DONE | Phạm vi, biên ngày, số liệu ca mở và snapshot đóng. [Mục N](#n-0206--lịch-sử-ca-theo-c15c18) |
| 02.07 · PostgreSQL integration | DONE | QA runtime ca làm, tranh chấp, hồi quy SQL và đối chiếu 19 bảng. [Mục O](#o-0207--postgresql-integration-concurrency-và-regression) |
| 02.08 · Evidence và commit local | Chờ BA/PO review và người dùng nghiệm thu | Đóng gói, chỉnh tài liệu, final regression mặc định và kiểm tra tính toàn vẹn. |

### Acceptance bốn API

| Endpoint | Hành vi đã nghiệm thu | HTTP mock | Bằng chứng PostgreSQL 02.07 |
| --- | --- | ---: | --- |
| `GET /api/ca-lam/hien-tai` | Chủ chuỗi chỉ định chi nhánh. Quản lý theo chi nhánh hiện tại trong DB, yêu cầu ngoài phạm vi nhận 403. Khách bị từ chối. Chi nhánh tạm nghỉ vẫn đọc được ca mở, thiếu ca trả 404. DTO 17 trường, doanh thu và tiền kỳ vọng từ đơn hoàn tất, thực nhập/chênh lệch/thời điểm đóng là `null`. Ba chỉ số UC-04 đúng ca. | 44 | Quyền, token cũ, số liệu, chỉ đọc và aggregate vượt miền. [Mục O · GET và POST](#get-hiện-tại-và-post-mở-ca) |
| `POST /api/ca-lam/mo` | Chỉ QUAN_LY. JSON mang chi nhánh xác nhận và số nguyên không âm an toàn. Auth/role trước parser cục bộ. `READ COMMITTED`, khóa và đọc lại người dùng trước khi khóa chi nhánh. Ngữ cảnh cũ trả 409 `CHI_NHANH_DA_THAY_DOI`; chi nhánh tạm nghỉ bị chặn. Hai index giữ nguyên, trùng ca trả 409 `DA_CO_CA_MO`. Ghi chú đúng quy tắc, DTO 14 trường, HTTP 200 sau COMMIT. | 82 | Kiểm bản ghi, C16, C17 và hai index. [Mục O · C16](#c16--tám-kịch-bản-http-đồng-thời) · [C17 và index](#c17-và-hai-partial-unique-index) |
| `PATCH /api/ca-lam/:id/chot` | Chỉ QUAN_LY đúng người mở và chi nhánh hiện tại. Hai khoản thực nhập bắt buộc, parser cục bộ sau auth/role. Khóa người trước ca, kiểm quyền trước trạng thái và pending. Chặn `CHO_PHA`/`DANG_PHA` với `ma_don` ngoài `error`, chặn chốt lặp. Chi nhánh tạm nghỉ chốt được. Lưu đúng hai khoản thực nhập, chênh lệch có dấu, ghi chú và snapshot. DTO 14 trường, rollback sạch, HTTP 200 sau COMMIT. | 112 | Oracle đối soát, rollback sau UPDATE, hai PATCH chốt tranh chấp và sáu ca chốt với nhân viên. [Mục O · PATCH](#patch-chốt-và-tương-thích-nhân-viên) |
| `GET /api/ca-lam` | Chủ chuỗi toàn chuỗi hoặc một chi nhánh, quản lý chỉ chi nhánh hiện tại. Lọc chi nhánh, trạng thái và ngày. Dùng `mo_luc` theo giờ Việt Nam, gồm cận đầu và loại cận cuối. Ca mở tạm tính, ca đóng giữ snapshot và `null`. Chỉ suy CK kỳ vọng khi dữ liệu nhất quán. Số bắt buộc ngoài miền trả 500. Sort `mo_luc DESC, id DESC`, tối đa 200, rỗng trả 200 với `[]`. DTO 14 trường, chỉ đọc. | 102 | Chính phiên truy vấn lịch sử dùng UTC. Biên ngày, 200/205 ca và snapshot trước/sau GET đạt. [Mục O · Lịch sử](#get-lịch-sử) |

### C15–C18 đã nghiệm thu

| Quyết định | Nội dung xác nhận | Nguồn chứng minh |
| --- | --- | --- |
| C15 · Phân quyền | Chủ chuỗi đọc ca hiện tại/lịch sử. Quản lý đọc trong phạm vi và chỉ quản lý mở/chốt. Chốt đúng người mở trong chi nhánh hiện tại. Phạm vi API không có đóng cưỡng chế hay sửa ca đóng. | Đối chiếu middleware, controller và contract. HTTP mock và quyền trên DB thật. [Contract](../../api-contract.md#131-c15--phân-quyền) · [QA chốt](#patch-chốt-và-tương-thích-nhân-viên) |
| C16 · Khóa dùng chung | Luồng ca và PATCH nhân viên cùng khóa dòng `nguoi_dung` trong transaction. Ngữ cảnh cũ hoặc tài khoản vừa khóa được phát hiện ở lần đọc lại dưới khóa. | Đối chiếu source ở 02.04, HTTP mock, tám kịch bản HTTP/PostgreSQL thật với PID blocker/waiter ở 02.07. [Source và mock](#l-0204--kiểm-chứng-giao-thức-c16) · [PID và oracle](#c16--tám-kịch-bản-http-đồng-thời) |
| C17 · Mở và chốt | Tạm nghỉ chặn mở nhưng cho chốt hợp lệ. Đúng tiền thực nhập và chênh lệch có dấu. Chặn pending và chốt lặp. Hai index mở ca được kiểm riêng, hai chiều tranh chấp chi nhánh đã chạy. | HTTP mock và SQL thật. Hai chiều khóa chi nhánh dùng một endpoint và đối thủ UPDATE fixture. [Index và khóa chi nhánh](#c17-và-hai-partial-unique-index) · [Đối soát chốt](#patch-chốt-và-tương-thích-nhân-viên) |
| C18 · Đối soát và DTO | Ca mở dùng số liệu tạm tính, ca đóng dùng snapshot. Doanh thu chỉ gồm đơn hoàn tất; tiền đầu ca đi vào mặt kỳ vọng. Giữ `null`, chỉ suy CK kỳ vọng khi đủ căn cứ, kiểm miền số an toàn và biên ngày Việt Nam. GET hiện tại 17 trường, ba endpoint còn lại 14 trường. | Contract, HTTP mock và oracle độc lập; snapshot lịch sử và dữ liệu seed giữ nguyên. [Quy tắc DTO](../../api-contract.md#138-quyết-định-kỹ-thuật-đã-duyệt) · [QA lịch sử](#get-lịch-sử) |

| Mã C16 | Trình tự đã quan sát | HTTP sau khi nhả khóa |
| --- | --- | --- |
| C16-01 | Mở commit trước khóa nhân viên | POST 200, PATCH 409 `NHAN_VIEN_DANG_CO_CA_MO` |
| C16-02 | Mở commit trước điều chuyển | POST 200, PATCH 409 `NHAN_VIEN_DANG_CO_CA_MO` |
| C16-03 | Khóa nhân viên commit trước mở | PATCH 200, POST 403 `TAI_KHOAN_BI_KHOA` |
| C16-04 | Điều chuyển commit trước mở | PATCH 200, POST 409 `CHI_NHANH_DA_THAY_DOI` |
| C16-05 | Mở rollback khi PATCH khóa đang chờ | POST 500, PATCH 200 |
| C16-06 | Mở rollback khi PATCH điều chuyển đang chờ | POST 500, PATCH 200 |
| C16-07 | Hai POST cùng quản lý | Một 200, một 409 `DA_CO_CA_MO` |
| C16-08 | Hai POST khác quản lý cùng chi nhánh | Một 200, một 409 `DA_CO_CA_MO` |

C16-03/04 ghi được auth đọc dữ liệu đã commit cũ rồi POST chờ đúng khóa. C16-05/06 kiểm lỗi tiêm sau INSERT và rollback trước COMMIT. Sáu ca chốt song song với khóa/điều chuyển nằm trong ma trận riêng ở mục O, gồm chốt thắng, PATCH nhân viên lấy khóa trước và chốt rollback. Kết luận đồng thời chỉ áp dụng cho các thứ tự đã thực thi. [PID C16](#c16--tám-kịch-bản-http-đồng-thời) · [Ma trận chốt–nhân viên](#patch-chốt-và-tương-thích-nhân-viên)

### CA-01–CA-10 · Đối chiếu phát hiện và nghiệm thu

Nguồn gốc cột source là revision P1 `c3b4a2c`. Mục B giữ nguyên định nghĩa phát hiện và liên kết đến từng dòng source. Các mã CA dùng để truy vết, không thêm vào mẫu số 71 nhiệm vụ.

| Mã | Source gốc | Hành vi trước | Thay đổi thực tế và nhiệm vụ | Before/after đã ghi | PostgreSQL đã nghiệm thu | KT / trạng thái |
| --- | --- | --- | --- | --- | --- | --- |
| CA-01 | `caLamController.hienTai`, L78 | Chủ chuỗi gửi ID hợp lệ nhưng SQL nhận chi nhánh 0, GET trả 404 | 02.02 đọc ID chủ chuỗi và giới hạn quyền quản lý theo chi nhánh DB | 404 → 200 và tham số đúng. [Mục J](#tái-hiện-http-trước-và-sau-sửa) | Quyền và lọc ca hiện tại trên DB thật. [Mục O](#get-hiện-tại-và-post-mở-ca) | KT-04 · DONE |
| CA-02 | `caLamController.moCa`, L92 | INSERT theo dữ liệu auth, chưa khóa và kiểm lại người dùng | 02.03–02.04 thêm xác nhận chi nhánh và giao thức C16 | Body lệch ngữ cảnh và khóa sau auth chuyển từ 200 sang 409/403. [Mục K](#tái-hiện-http-trước-và-sau-sửa--0203) | Tám ca HTTP thật, gồm auth cũ và rollback. [Mục O](#c16--tám-kịch-bản-http-đồng-thời) | KT-05 · DONE theo C16 |
| CA-03 | `caLamController.moCa`, L101 | FK bảo vệ tồn tại, luồng mở chưa kiểm tạm nghỉ | 02.03 thêm đọc trạng thái và `FOR SHARE` dưới C17, giữ FK/index | Fixture tạm nghỉ 200 → 409, không INSERT. [Mục K](#tái-hiện-http-trước-và-sau-sửa--0203) | Hai chiều khóa chi nhánh. [Mục O](#c17-và-hai-partial-unique-index) | KT-05 · DONE theo C17 |
| CA-04 | `chScope`, L13 và `chotCa`, L138 | Kiểm sai phạm vi, tiết lộ trạng thái/pending của ca ngoài quyền | 02.05 kiểm người mở và chi nhánh trước các bước nghiệp vụ | Ca ngoài quyền 200/409 → 403, không lộ `ma_don`. [Mục M](#tái-hiện-http-trước-và-sau-sửa--0205) | HTTP thật xác minh quyền và snapshot không đổi. [Mục O](#patch-chốt-và-tương-thích-nhân-viên) | KT-03 · DONE |
| CA-05 | `chotCa`, L141/L190 | Mặt thực nhập tùy chọn và bị thay bằng tiền kỳ vọng | 02.05 bắt buộc số nguyên và lưu đúng đầu vào | Lưu 800.000 → 780.000 đồng theo fixture nhập. [Mục M](#tái-hiện-http-trước-và-sau-sửa--0205) | Oracle và snapshot sau commit. [Mục O](#patch-chốt-và-tương-thích-nhân-viên) | KT-03 · DONE |
| CA-06 | `moCa`, L105 và `chotCa`, L190 | Mở ca thiếu ghi chú trong JSON, chốt giữ ghi chú cũ và lưu CK kỳ vọng vào CK thực nhập | 02.03 trả ghi chú đã lưu, 02.05 xử lý ghi chú và tách CK kỳ vọng/thực nhập | Mở trả note đã ghi, chốt lưu 190.000 đồng cùng note mới theo fixture. [Mở](#tái-hiện-http-trước-và-sau-sửa--0203) · [Chốt](#tái-hiện-http-trước-và-sau-sửa--0205) | Đối chiếu ghi chú, tiền thực nhập và rollback. [Mục O](#patch-chốt-và-tương-thích-nhân-viên) | KT-03 tiền, KT-04 ghi chú · DONE |
| CA-07 | `chotCa`, L190 | Mặt thực tế bị gán bằng kỳ vọng nên chênh lệch luôn 0 | 02.05 lấy thực nhập trừ kỳ vọng, bảo toàn dấu | 0 → −20.000 đồng theo fixture. [Mục M](#tái-hiện-http-trước-và-sau-sửa--0205) | Âm/dương/0 và snapshot đã lưu. [Mục O](#patch-chốt-và-tương-thích-nhân-viên) | KT-03 · DONE |
| CA-08 | `CAU_HINH_SO_LIEU`, L37, `tomTatSoLieu`, L57 và `moCa`, L111 | Tiền đơn vào cột thực tế, chênh lệch sai, ca mới lấy tiền đầu ca làm thực tế, thiếu ba chỉ số | 02.02 sửa tạm tính và thêm UC-04; 02.03 sửa DTO ca mới theo C18 | Hiện tại 13 → 17 trường, thực nhập/chênh lệch `null`; ca mới mặt kỳ vọng bằng đầu ca. [Mục J](#tái-hiện-http-trước-và-sau-sửa) · [Mục K](#tái-hiện-http-trước-và-sau-sửa--0203) | Oracle số liệu ca hiện tại và bản ghi mở. [Mục O](#get-hiện-tại-và-post-mở-ca) | KT-03 công thức, KT-04 chỉ số, KT-05 DTO C18 · DONE |
| CA-09 | `layLichSu`, L268 | Lịch sử chỉ có trường cơ bản, thiếu snapshot đối soát | 02.06 trả số liệu tạm tính hoặc snapshot theo trạng thái, chỉ suy CK kỳ vọng đủ căn cứ | 8 → 14 trường và số snapshot giữ nguyên. [Mục N](#tái-hiện-http-trước-và-sau-sửa--0206) | Nullable, snapshot thiếu/mâu thuẫn và read-only. [Mục O](#get-lịch-sử) | KT-04 dữ liệu, KT-05 C18 · DONE |
| CA-10 | `soNgie`, `chScope`, `laNgay`, L5 và `layLichSu`, L230 | Ép kiểu lỏng, bỏ qua query sai quyền/ngày và lấy cả cận đầu ngày sau | 02.02/03/05/06 siết input và phạm vi, parser sau quyền, thêm cận ngày Việt Nam được duyệt | Sai quyền → 403, tiền/ID/ngày sai → 400, SQL đổi sang cận cuối loại trừ. [Mục J](#tái-hiện-http-trước-và-sau-sửa) · [Mục K](#tái-hiện-http-trước-và-sau-sửa--0203) · [Mục M](#tái-hiện-http-trước-và-sau-sửa--0205) · [Mục N](#tái-hiện-http-trước-và-sau-sửa--0206) | Biên ngày trên UTC, BIGINT và lỗi validation trong các ca đã chạy. [Mục O](#get-lịch-sử) | KT-03 quyền/validation, KT-05 cận C18 · DONE |

CA-02/03 xác nhận yêu cầu bổ sung đã được duyệt ở C16/C17. Với CA-08/09/10, phần hoàn thiện DTO, nullable và cận ngày theo C18 được ghi riêng với lỗi baseline. [Định nghĩa CA](#b-phát-hiện-tĩnh-ca-01ca-10)

### Ghi nhận đóng góp P1/P4

Giữ sáu định nghĩa KT tại mục E. Baseline nhân viên P4 `5123eae` đã có phần khóa của PATCH nhân viên. Giai đoạn 2 ghi phần triển khai phía ca và QA hai đầu, giữ tỷ lệ đóng góp tạm tính P1 **70%**. 02.08 chỉ tổng hợp và đóng gói. [Định nghĩa KT](#e-ghi-nhận-đóng-góp-theo-thành-phần) · [Nghiệm thu nhân viên](W13-P4-employee-api.md)

| Mã | Revision và cấu phần gốc | Phần P1 đã làm và phần bảo toàn | Lỗi hoặc yêu cầu, phần P4 thực hiện | Bằng chứng / trạng thái |
| --- | --- | --- | --- | --- |
| KT-01 | `c3b4a2c` · `caLam.js`, `caLamController`, `schema.sql`, `db.js` | Bốn endpoint gốc, schema/seed, FK, hai partial unique index, quyền vai trò và cơ chế transaction/khóa ca. Giữ các URL/method và cấu phần nền. | Kế thừa nguyên trạng schema, seed, helper transaction, FK/index và auth. Các thay đổi trong handler được ghi ở KT-03–05. | Diff revision và catalog PostgreSQL đạt. [Nguồn gốc](#a-baseline-và-nguồn-gốc) |
| KT-02 | `c3b4a2c` · `moCa`, `chotCa`, ràng buộc `ca_lam` | Ánh xạ ca trùng, chặn pending, chốt lặp, rollback transaction và các cơ chế nguyên trạng. | P4 bổ sung HTTP mock và SQL thật để chứng minh chúng chạy đúng trước tranh chấp, kiểm dữ liệu sau commit/rollback và cleanup. | Index, pending, chốt lặp, snapshot 19 bảng đạt. [QA 02.07](#o-0207--postgresql-integration-concurrency-và-regression) |
| KT-03 | `c3b4a2c` · resolver phạm vi, `tomTatSoLieu`, `chotCa` và validator | Giữ phép tổng đơn hoàn tất, công thức chênh lệch và transaction chốt. | Sửa quyền theo bản ghi, công thức/ánh xạ DTO, lưu đúng tiền thực nhập và validation chặt ở đầu vào. | CA-04–08 và CA-10, phần sửa lỗi. HTTP mock trước/sau và oracle đạt. |
| KT-04 | `c3b4a2c` · `hienTai`, `moCa`, `chotCa`, `layLichSu` và UC-04 | P1 đã có route, cột ghi chú và snapshot, đặc tả bộ lọc và chỉ số. | Hoàn thiện bộ lọc ca hiện tại của chủ chuỗi, ba chỉ số UC-04, ghi chú và dữ liệu đối soát lịch sử còn thiếu. | CA-01/06/08/09 tương ứng, mock và PostgreSQL đạt. |
| KT-05 | `c3b4a2c` · route và controller ca; `5123eae` · `employeeController.ghiCapNhat` | Bảo toàn phía nhân viên P4, quyền vai trò P1, FK/index và thân transaction hiện có. | P4 thêm xác nhận ngữ cảnh, khóa và đọc lại quyền, parser cục bộ, kiểm số nguyên an toàn, quy tắc snapshot và biên ngày theo C15–C18. | C16/C17, chốt–nhân viên, UTC và miền số đạt. [C15–C18](#c15c18-đã-nghiệm-thu) |
| KT-06 | Không phát sinh trong giai đoạn 2 | Các endpoint thuộc phạm vi kế thừa | Không có chức năng nghiệp vụ mới độc lập | Không tính thêm |

Bảng này phân tách phần nền P1, phần P4 triển khai ở 02.02–02.06, một lượt QA ở 02.07 và một lượt đóng gói ở 02.08. Công việc nhân viên ở `5123eae` không được ghi nhận lại thành triển khai mới.

### Baseline SHA-256 và phạm vi gói

Nhánh `feat/p4-final-backend`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Index đầu 02.08 trống. Gói tích lũy có sáu file tracked thay đổi và bảy file mới. Các mốc đối chiếu là P1 `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` và nhân viên P4 `5123eae52e15778c75b96c41e723ad62046e7d1a`. Bảng dưới là đúng 13 file được phép đưa vào commit, gồm chín file JavaScript đã nghiệm thu và bốn tài liệu đổi trong lượt đóng gói.

| File | SHA-256 đầu 02.08 | Xử lý trong 02.08 |
| --- | --- | --- |
| `AGENTS.MD` | `795ac8c205e571fd86e85493aba079ba0a79a5dd25db795e3e587743beb12998` | Cập nhật tài liệu 02.08 |
| `backend/src/app.js` | `19ef93ba71726a34fc33bb3cc1097f8ff52b4cb93e802200d353a7f97d30757b` | Khớp, bảo toàn tới commit |
| `backend/src/controllers/caLamController.js` | `3d06638d373b861395818339dfb43cf9d7da572ff3db96af7b0155c1d94c3b63` | Khớp, bảo toàn tới commit |
| `backend/src/routes/caLam.js` | `c6ec2d5302d5edf4cb145591eb35b8a2eb6b23c4361877e2501b428846b995cb` | Khớp, bảo toàn tới commit |
| `backend/test/shifts.test.js` | `927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3` | Khớp, bảo toàn tới commit |
| `backend/test/shifts-open.test.js` | `17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e` | Khớp, bảo toàn tới commit |
| `backend/test/shifts-close.test.js` | `24d0f6d4d7fab3138bf3b51847133fed4420105cf9380f2149a05ec593b3434f` | Khớp, bảo toàn tới commit |
| `backend/test/shifts-history.test.js` | `59ae856209e44382aa25ad52202d5420ca9dc0a5efa1f6d92b3094481ad90607` | Khớp, bảo toàn tới commit |
| `backend/test/shifts.integration.test.js` | `f4ba0b83362ad89674794e61e94b777fe7979a26dbcdc0540f1e3821a3a90918` | Khớp, bảo toàn tới commit |
| `backend/test/support/shiftIntegration.js` | `4ab7e79609823046ff557977383de8f0d2a8b510b5de79b86db1e3c55acf5297` | Khớp, bảo toàn tới commit |
| `docs/api-contract.md` | `7b8cec8e008cd3da50c8e0e3607e1eb721b279b46876df3446898ae3585c72e0` | Cập nhật tài liệu 02.08 |
| `docs/use-case.md` | `a569c0c2120e539839fcc3062803d1f0b819fea7dc944e0f16521462f446f60b` | Cập nhật tài liệu 02.08 |
| `docs/week13/evidence/W13-FINAL-02-shifts-employees.md` | `c546a0e1fe5f2616be1baadc29834161288cabe36b8355f555af94535a79f700` | Cập nhật tài liệu 02.08 |

Giữ 45.582 byte đầu của contract cho mục 1–12, SHA-256 `dac5d72956771fe9b67c8643e03ee76cf388159fc59183be6aadab523a36b473`. Mục 13 chỉ cập nhật trạng thái và liên kết. UC-04 đổi thứ tự ngoại lệ thành 3a, 4a, 4b và 4c, tách mô tả snapshot lịch sử. Lịch sử A–O giữ nguyên ngoài trạng thái nghiệm thu cần cập nhật. Đối chiếu hash file ngoài phạm vi cùng source và test đã duyệt, gồm hai app, schema/seed, guard/adapter, cấu hình và evidence giai đoạn 1. [UC-04](../../use-case.md#uc-04-chốt-ca) · [Contract mục 13](../../api-contract.md#13-api-ca-làm-theo-c15c18)

### Final regression 02.08

`node --check` đạt trên chín file thuộc gói.

| File | Syntax |
| --- | --- |
| `backend/src/app.js` | PASS |
| `backend/src/controllers/caLamController.js` | PASS |
| `backend/src/routes/caLam.js` | PASS |
| `backend/test/shifts.test.js` | PASS |
| `backend/test/shifts-open.test.js` | PASS |
| `backend/test/shifts-close.test.js` | PASS |
| `backend/test/shifts-history.test.js` | PASS |
| `backend/test/shifts.integration.test.js` | PASS |
| `backend/test/support/shiftIntegration.js` | PASS |

Chạy `node --test --test-isolation=none --test-reporter=tap <test-file>` trên từng file trong tiến trình riêng. Đặt `N36_SHIFT_SQL_TEST`, `N36_BRANCH_SQL_TEST`, `N36_EMPLOYEE_SQL_TEST`, `N36_PRODUCT_SQL_TEST`, `N36_REPORT_SQL_TEST` và `N36_VOUCHER_SQL_TEST` về `0`. Không còn cờ opt-in SQL nào bật trong các tiến trình chạy hồi quy.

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
| `products.integration.test.js` | 0 | 0 | 12 |
| `products-rbac.test.js` | 31 | 0 | 0 |
| `reports.test.js` | 5 | 0 | 6 |
| `shifts.integration.test.js` | 0 | 0 | 31 |
| `shifts.test.js` | 44 | 0 | 0 |
| `shifts-close.test.js` | 112 | 0 | 0 |
| `shifts-history.test.js` | 102 | 0 | 0 |
| `shifts-open.test.js` | 82 | 0 | 0 |
| `testDatabase.test.js` | 22 | 0 | 0 |
| `vouchers.integration.test.js` | 0 | 0 | 11 |
| `vouchers.test.js` | 22 | 0 | 0 |
| **20 file** | **545** | **0** | **81** |

Lượt 02.08 thực thi 626 ca theo runner, gồm 545 PASS và 81 SKIP. 02.07 đã nghiệm thu **64 PASS PostgreSQL** qua các lượt riêng, gồm 31 ca làm, 6 chi nhánh, 15 nhân viên và 12 C14. Tổng checkpoint là **609 test riêng biệt đã được kiểm chứng**. 340 ca mock ca làm nằm trong 545 PASS. Chưa rerun 17 ca SQL báo cáo/voucher. 02.08 không kết nối PostgreSQL, Supabase hoặc Render. Snapshot 19 bảng và 0 fixture là kết quả 02.07. [Các lượt SQL và regression 02.07](#regression-và-số-test) · [Snapshot lịch sử](#snapshot-19-bảng-và-cleanup)

Lượt 02.07 đầu tiên vẫn ghi **25 PASS và 6 FAIL theo runner**. Một assertion history toàn chuỗi gặp fixture ngoài miền số còn sót từ ca trước, năm ca sau bị chặn. Cleanup khớp 19 bảng. Đã cô lập fixture, giữ nguyên assertion và production, rồi chạy lại đạt **31 PASS, 0 FAIL, 0 SKIP**. [Bảng hai lượt 02.07](#regression-và-số-test)

### Cleanup, force-kill và COMMIT không xác định

`finish()` đặt `stopped`, giải phóng cổng chờ, đợi request/transaction trong giới hạn 18 giây và đóng HTTP listener trong giới hạn 2 giây. Sau đó support mới xóa fixture theo marker và ID, rồi chụp lại 19 bảng. Nếu một trong hai bước đợi hoặc đóng listener timeout, hàm có thể ném lỗi trước khi xóa fixture và chụp snapshot cuối. Đợt đó phải coi trạng thái DB và cleanup là chưa xác minh. Dừng các suite ghi. Giữ baseline và marker để phục hồi, tránh retry toàn suite, reset DB hay terminate phiên chưa xác minh quyền sở hữu. [Teardown](../../../backend/test/support/shiftIntegration.js#L322)

1. Dừng HTTP test harness.
2. Xác minh database PostgreSQL local bằng guard đã nghiệm thu.
3. Kiểm tra các phiên PostgreSQL còn hoạt động.
4. Xác định transaction liên quan và marker riêng của lượt lỗi.
5. Chờ phiên fixture kết thúc hoặc xử lý theo quyền người dùng đã duyệt sau khi xác minh quyền sở hữu.
6. Đọc danh sách fixture theo marker.
7. Đối chiếu chính xác ID và quan hệ FK.
8. Xóa riêng fixture đã xác minh theo thứ tự an toàn. Với suite ca làm, dọn đơn rồi bàn, ca, người dùng và chi nhánh.
9. Xác minh còn 0 fixture và đối chiếu trạng thái các phiên liên quan.
10. So số dòng và SHA-256 của cả 19 bảng với baseline trước lượt lỗi. Báo **BLOCKED** nếu baseline không đủ tin cậy hoặc dữ liệu không khớp.

02.07 chứng minh rollback do lỗi tiêm **sau INSERT/UPDATE và trước COMMIT**. Mất kết nối trong lúc COMMIT có thể khiến kết quả giao dịch chưa xác định, kể cả khi HTTP báo lỗi. Phải đọc lại DB qua một phiên mới trước khi quyết định retry hay cleanup. Chưa diễn tập force-kill hoặc ngắt kết nối đúng COMMIT, nên ghi nhận đây là giới hạn bằng chứng. [Rollback mở ca](#c16--tám-kịch-bản-http-đồng-thời) · [Rollback chốt ca](#patch-chốt-và-tương-thích-nhân-viên)

### Dependency giai đoạn 3–9 và tích hợp P2/P3

| Giai đoạn | Phần chuyển tiếp |
| --- | --- |
| 3 · Tính tiền và tạo đơn | Pricing server-side và bỏ qua giá client gửi. Validation giỏ, tùy chọn, topping, giảm giá. Tạo đơn/snapshot trong transaction, `ma_client` và payload/ngữ cảnh khi retry, gồm retry sau khi ca đóng. Kiểm tranh chấp tạo đơn–chốt ca, lượt khuyến mãi cuối và rollback toàn bộ đơn/chi tiết. Dùng khóa dòng ca P1 làm nền để đối chiếu. |
| 4 · Trạng thái và theo dõi đơn | Phân quyền đọc/đổi trạng thái, theo dõi và hủy bằng UUID capability, trạng thái terminal, cộng điểm một lần, transaction và log, phụ thuộc đơn pending/terminal khi chốt. |
| 5 · Danh mục, thực đơn, bàn/QR | Giữ backlog validation CRUD, PUT thiếu trường có thể ghi null, placeholder INSERT gán tùy chọn/topping, transaction xóa–thêm liên kết, thực đơn công khai, bàn/QR và phạm vi ngoài C14. [Evidence giai đoạn 1](W13-FINAL-01-branches-rbac.md#backlog-và-trạng-thái-git) |
| 6 | Chưa triển khai. Gói này không bổ sung đầu việc giai đoạn 6. |
| 7 · Nghiệm thu Backend | Tổng regression, opt-in SQL đầy đủ gồm 17 ca báo cáo/voucher, đồng bộ Postman và tài liệu, kiểm tra bảo mật/cấu hình, tích hợp và deploy lên hạ tầng chính thức P4. |
| 8 · Bàn giao P2/P3 | Chốt cùng BASE_URL, revision Backend và contract, xác nhận tích hợp app trước bàn giao. Giữ dependency Android bên dưới. |
| 7–9 · Sao lưu và hồ sơ cuối dự án | Sao lưu Git và branch/commit cần giữ, dự phòng private do P4 quản lý nếu được phép, bản local có kiểm soát, bảo quản bản sao schema/dữ liệu Supabase và cấu hình Render, tách secret. Kiểm quyền repo và bảo vệ main nếu có quyền. Thống nhất hạ tầng, cập nhật file đăng ký đồ án của giảng viên, tổng hợp báo cáo/evidence. |

Android P2 cần GET ca hiện tại theo C15, POST mở bằng JSON object với ngữ cảnh chi nhánh, PATCH `/api/ca-lam/:id/chot` với hai khoản thực nhập, ghi chú theo contract, DTO 14/17 trường dùng Java `long`/`Long`, giữ nullable. Đọc `ma_don` ngoài `error`, xử lý đúng 409 ngữ cảnh cũ, giữ snapshot lịch sử, giới hạn mở/chốt cho quản lý, gửi ngày YYYY-MM-DD. P3 tiếp tục đối chiếu luồng đặt món khi ca đóng hoặc chi nhánh tạm nghỉ trong QA giai đoạn 3–4. [Dependency app đã rà](#g-dependency-tích-hợp-p2-và-p3) · [Contract app dùng khi tích hợp](../../api-contract.md#13-api-ca-làm-theo-c15c18)

Khi nghiệm thu cuối, P2 và P3 dùng Render do P4 quản lý và Supabase P4 qua Backend. BASE_URL Render tham chiếu hiện tại là `https://nhom-36-laptrinhdidong-backend-api.onrender.com`. Các app dùng cùng revision và contract, giữ chuỗi kết nối PostgreSQL và service key ở phía server. Revision của gói này đã QA local và chưa deploy Render. 02.08 chỉ ghi dependency và backlog.

**Trạng thái 02.08** · Đóng gói giai đoạn 2 theo parent và 13 file đã nêu, chờ BA/PO review commit và người dùng nghiệm thu. Checkpoint chính thức vẫn **21/71 (29,58%)**, giai đoạn 2 **7/8**.
