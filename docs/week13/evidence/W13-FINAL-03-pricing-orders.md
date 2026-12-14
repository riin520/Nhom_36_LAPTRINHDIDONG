# W13-FINAL-03 · Tính tiền và tạo đơn

## A. Baseline và trạng thái nghiệm thu giai đoạn 2

**03.01 đã được BA/PO review và người dùng nghiệm thu. D01–D13 đã duyệt.** Người dùng đã nghiệm thu 02.08 tại `3cf56de5733441090fdb0b345e724b501b860555` trên nhánh `feat/p4-final-backend`. Parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Gói giai đoạn 2 có đúng 13 file, working tree và index đầu lượt sạch. Checkpoint lúc bắt đầu 03.01 **22/71 (30,99%)**, giai đoạn 0 **8/8**, giai đoạn 1 **6/6**, giai đoạn 2 **8/8**, giai đoạn 3 **0/7**, giai đoạn 4–9 chưa triển khai. P4 theo phân công ban đầu **20/24 (83,33%)**. Checkpoint sau nghiệm thu 03.01 là **23/71 (32,39%)**, giai đoạn 3 **1/7**. [Evidence giai đoạn 2](W13-FINAL-02-shifts-employees.md#p-w13-final-0208--nghiệm-thu-và-đóng-gói-giai-đoạn-2)

| File đầu lượt | SHA-256 |
| --- | --- |
| `AGENTS.MD` | `37c91edb4764471d56ec9bb87054deb93b5ab84291867fca3134d9a46e8d7d74` |
| `docs/api-contract.md` | `761d7e622ddac976fcc3b6d55a42693de6545472de80d8f71b462287be87cf1e` |
| `docs/use-case.md` | `1faf88467626c4a7b9f46f69a6ce5cb8cde1a19197ca1940acb7ca56d6901bc1` |
| `docs/week13/evidence/W13-FINAL-02-shifts-employees.md` | `398097fa509e0dc5c2966238615c8f5a8d4b678ad15108b7b0f4dd74b4ec46d2` |

Baseline giai đoạn 2 có **609 test riêng biệt PASS** qua 545 ca mặc định và 64 ca PostgreSQL chạy opt-in ở 02.07 (31 ca làm, 6 chi nhánh, 15 nhân viên, 12 C14). Snapshot **19/19** và **0 fixture** thuộc lượt 02.07, còn 17 SQL voucher/report chưa rerun tại checkpoint này.

## B. Đặc tả và nguồn gốc P1/P4

Đề INT4211, phần C.3 và Đề 1 yêu cầu giá, phụ thu và giảm giá tính trên server, thử thay giá trên client và kiểm kết quả thực của đơn. Hồ sơ tuần 9 `final.docx` mô tả UC-01, UC-02, CSDL nhóm tùy chọn và transaction. UC-01 yêu cầu retry cùng `ma_client` sau mất mạng. UC-02 mô tả voucher lượt cuối và làm tròn. Đặc tả cũ UC-02 ghi body giản lược `{ma, ban_id}` và 400 khi mã không hợp lệ. Hợp đồng công khai §9.7 đã nghiệm thu quy định gửi cả giỏ và trả `200 hop_le=false` cho sáu lỗi nghiệp vụ mã. Create vẫn có 400 khi mã không hợp lệ. UC-03 và UC-04 là dependency về đơn pending và đối soát. [Đề INT4211](../../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Hồ sơ tuần 9](../../../final.docx) · [Phân công](../../../phan-cong.md) · [Use case](../../use-case.md#4-đặc-tả-7-use-case-quan-trọng) · [CSDL và transaction](../../database.md) · [Contract voucher](../../api-contract.md#97-tương-thích-với-kiểm-tra-mã-và-đơn-hàng) · [P1-02](../../week12/HANDOVER.md#p1-02--khép-kín-transaction-tạo-đơn-và-trạng-thái--ưu-tiên-2-tồn-tuần-12)

Đã đối chiếu `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` → `5123eae52e15778c75b96c41e723ad62046e7d1a` → `192b93aafe80d684fe6a31189ec63be176dad4a1` → `3cf56de5733441090fdb0b345e724b501b860555` bằng Git local. Pricing, pricingService, quoteService, orderController, routes/orders, public voucher controller, schema/seed, db/auth/errorHandler và `pricing.test.js` giữ nguyên giữa P1 và HEAD.

| Thành phần | Revision gốc và phần P1 | P4 trước 03.01 và xử lý dự kiến |
| --- | --- | --- |
| Engine và đọc giá | `c3b4a2c` · `pricing.js` đọc bảng cấu hình theo chi nhánh, hàm thuần tính tiền/giảm, `pricingService.js` điều phối | Giữ công thức, tách validation/miền số cục bộ. C14 ở `192b93a` thay quyền ghi danh mục/giá/hết hàng, giá vẫn cùng bảng. [Đọc giá](../../../backend/src/services/pricing.js#L23) · [Service](../../../backend/src/services/pricingService.js#L13) · [C14](W13-FINAL-01-branches-rbac.md) |
| Quote và kiểm voucher | `c3b4a2c` · `tamTinh`, `tinhBaoGia`, và `kiemTra`. Check dùng cùng engine giảm | `5123eae` đã có quản trị voucher, mount và regression tương thích §9.7. Controller public không đổi. Giữ DTO và luật voucher. [Quote service](../../../backend/src/services/quoteService.js#L32) · [Public check](../../../backend/src/controllers/voucherController.js#L24) · [Evidence voucher](../../week12/evidence/W12-P4-voucher-api.md) |
| Transaction, mã đơn và snapshot | `c3b4a2c` · `taoDon` dùng helper chung, `ma_don` DB default, UUID unique, detail/option/topping/log, thanh toán hai loại | Giữ nền giao dịch và snapshot. Cần sửa reply UUID, siết input và chứng minh rollback/constraint. Cảnh báo mã đơn riêng ở mục F. [Tạo đơn](../../../backend/src/controllers/orderController.js#L183) · [Schema](../../../backend/db/schema.sql#L363) |
| Ca và voucher cuối | `c3b4a2c` · khóa ca mở, UPDATE có điều kiện lượt voucher | `5123eae` thêm khóa quản trị voucher/nhân viên. `3cf56de` hoàn thiện C15–C18, chốt khóa người rồi ca. Phase 3 cần kiểm hai đầu tạo/chốt và cạnh tranh voucher. [Khóa voucher admin](../../../backend/src/controllers/voucherAdminController.js#L118) · [Chốt ca](../../../backend/src/controllers/caLamController.js#L224) · [Evidence nhân viên](W13-P4-employee-api.md) |
| Auth tùy chọn, thanh toán và state | `c3b4a2c` · route create dùng optional auth, gắn KHACH và lưu hai enum. State machine và điểm nằm ở luồng khác | Giữ auth toàn cục và state machine. C18 đã dùng `phuong_thuc_tt` của đơn HOAN_TAT, các quyết định auth của riêng create cần duyệt. [Auth](../../../backend/src/middleware/auth.js#L75) · [State](../../../backend/src/services/orderState.js) |
| Test pricing và dependency | `c3b4a2c` · 36 pricing, 17 orderState | P4 có HTTP mock voucher/C14/ca và SQL opt-in từng module. Phase 3 có thể dùng guard/adapter và kỹ thuật observer đã nghiệm thu. [Pricing tests](../../../backend/test/pricing.test.js) · [Guard](../../../backend/test/support/testDatabase.js) · [Adapter](../../../backend/test/support/integrationDatabase.js) |

Không tìm thấy lịch chia chính thức 03.02–03.07 trong các tài liệu Markdown của repo. Mục K sử dụng phương án chia bảy nhiệm vụ trong yêu cầu 03.01, chờ BA/PO xác nhận. Hồ sơ phân công tham chiếu bản gốc ở root và trang chỉ mục trong docs. [Chỉ mục phân công](../../phan-cong.md)

Luồng QR công khai tra `ma_qr` và trả ID bàn, chi nhánh, cờ bàn, cờ chi nhánh và `co_ca_mo`. App lấy thực đơn ở API riêng. Menu lọc nhóm hiển thị và món đang bán có cấu hình tại chi nhánh, kèm tùy chọn/topping đang dùng. Giá menu dùng để hiển thị, giá tạo đơn luôn được đọc lại qua engine. PUT giá và PATCH hết hàng C14 là nguồn có thể thay đổi dữ liệu giữa quote và create. CRUD danh mục và bàn/QR được chuyển giai đoạn 5. [Tra bàn QR](../../../backend/src/controllers/productBoardController.js#L93) · [Menu chi nhánh](../../../backend/src/controllers/menuController.js#L9) · [PUT giá/PATCH hết hàng](../../../backend/src/controllers/productController.js#L249)

## C. Phát hiện F01–F14

Nguồn P1 của các hàm dưới đây là `c3b4a2c`, trừ phần bảo toàn voucher/C14/ca P4 được chỉ rõ. “Mock” là bằng chứng HTTP cô lập mới ở mục M. “Tĩnh” dựa trên source và schema. Kịch bản PostgreSQL của giai đoạn này là acceptance dự kiến. F01–F14 là mã audit Backend đã có.

| Mã / trạng thái | Hành vi hiện tại và căn cứ | Test hoặc mức chứng minh | Hướng xử lý và acceptance | Bước / KT |
| --- | --- | --- | --- | --- |
| F01 · KEEP | Đọc giá `mon_chi_nhanh` theo chi nhánh từ bàn, áp phụ thu DB theo AGENTS §7.1. [Pricing](../../../backend/src/services/pricing.js#L23) · [Bàn](../../../backend/src/services/quoteService.js#L7) | Hai giá chi nhánh, size, topping và số lượng, service mock loader | Giữ lookup và công thức. Cùng món ở hai chi nhánh, giá 0 hợp lệ, oracle từ DB thật | 03.02/06 · KT-01/02 |
| F02 · KEEP | Món thiếu/ngừng bán/thiếu giá tại chi nhánh trả `MON_KHONG_BAN_TAI_CN`, hết hàng riêng `MON_HET_HANG`. [Engine](../../../backend/src/services/pricing.js#L130) | Bốn unit, C14 đã nghiệm thu cờ hết hàng riêng từng chi nhánh | Giữ hai mã. Kiểm trước/sau hết hàng và cấu hình chi nhánh qua quote/create, phân biệt nhóm ẩn của menu với điều kiện bán đã đặc tả | 03.02/06 · KT-01/02 |
| F03 · PARTIAL | 1–99, option/topping phải đang dùng và được gán. Trùng bị từ chối. Ép kiểu, non-array thành rỗng và nhóm bắt buộc luôn đúng một. [Engine](../../../backend/src/services/pricing.js#L123) | Unit số lượng, gán/ngừng dùng, lựa chọn trùng/thiếu. Unit bổ sung ngoài repo tái hiện nhóm bắt buộc + nhiều | Siết kiểu, giữ chặn trùng, chốt luật bốn tổ hợp. Cùng món khác lựa chọn phải giữ từng dòng | 03.02 · KT-03/05 |
| F04 · KEEP | Chỉ đọc trường lựa chọn. Tổng root, tiền gửi từng dòng đều bị bỏ qua. Snapshot đi từ pricing DTO. [Công thức](../../../backend/src/services/pricing.js#L180) · [Snapshot](../../../backend/src/controllers/orderController.js#L264) | Unit giá giả và HTTP mock quote 29.000 đồng ở cả hai request | Tạo hai đơn với hai UUID, cùng dữ liệu server, một có tám field giá giả ở hai cấp. So tiền và snapshot bằng oracle PostgreSQL | 03.02/03/06 · KT-01/02 |
| F05 · PARTIAL | Quote đọc bàn/chi nhánh và giá, cả ba API chia engine. Quote thiếu kiểm ca, create kiểm ca. Không giữ giá giữa hai lần. [Quote](../../../backend/src/controllers/orderController.js#L146) | HTTP mock đã ghi DTO quote, P3 PR #12 chỉ đọc các tổng | Giữ quote read-only và DTO. Đổi giá giữa quote/create, assert response create và snapshot đúng đã ghi, app hiện số cuối | 03.03/06 · KT-01/04 |
| F06 · KEEP | Check công khai theo §9.7, giữ mã trim/case-sensitive, trả 200 `hop_le` và lỗi mã. Không tăng lượt. [Controller](../../../backend/src/controllers/voucherController.js#L24) | Unit giảm giá và HTTP mock voucher công khai sau bật mã | Giữ nguyên envelope, 6 nhánh lỗi voucher và lỗi bàn/giỏ ở ngoài `loi`. Thử hoa/thường và trước/sau da_dung | 03.03/06 · KT-01/02 |
| F07 · PARTIAL | Tạo đơn có một transaction, giữ khóa ca và ghi trước COMMIT. Ca được khóa sau đọc bàn, isolation dùng mặc định. [Transaction](../../../backend/src/controllers/orderController.js#L200) | Source P1, QA ca mục O kiểm mở/chốt/nhân viên. Chưa chạy hai API tạo/chốt | Bảo toàn helper. Chốt thứ tự, prove hai HTTP thật ở bốn thứ tự, trạng thái ban đầu và thời điểm phản hồi | 03.04/05/06 · KT-01/02/05 |
| F08 · KEEP | Header, giá/tên/phụ thu/lựa chọn, ghi chú và log được lưu theo snapshot. Lịch sử được đọc từ dòng DB. [INSERT](../../../backend/src/controllers/orderController.js#L242) · [Schema](../../../backend/db/schema.sql#L431) | Source và ràng buộc. QA voucher chỉ bảo toàn tiền đơn lịch sử sẵn có | Sau tạo, đổi tên/giá/phụ thu fixture, kiểm lại mọi snapshot. Tách kiểm fixture với CRUD giai đoạn 5 | 03.04/06 · KT-01/02 |
| F09 · PARTIAL | UPDATE nguyên tử chặn hết lượt và rollback nếu 0 dòng, độc lập unique UUID. [UPDATE voucher](../../../backend/src/controllers/orderController.js#L307) | Voucher SQL cũ kiểm PUT với SQL tăng lượt, chưa có hai POST thật | Hai chi nhánh, UUID khác, một voucher toàn chuỗi còn một lượt. Quan sát khóa voucher, một 201, một 400, bộ đếm +1 và dữ liệu thua sạch | 03.05/06 · KT-02 |
| F10 · BUG / DECISION | UUID unique chặn trùng, lookup sau bàn/ca và replay theo UUID trần, cả nhánh catch unique. [Lookup](../../../backend/src/controllers/orderController.js#L216) · [Catch](../../../backend/src/controllers/orderController.js#L326) | Mock chứng minh 200 cho đơn cũ khác bàn/khách và 409 khi không có ca trước lookup. Tĩnh cho nhánh concurrent | Chốt intent/context, 200/201, lỗi xung đột và fallback lịch sử. QA theo ma trận G | 03.04/06 · KT-03/05 |
| F11 · PARTIAL | Lỗi trong callback khiến helper thử ROLLBACK và release. Mất kết nối lúc COMMIT có thể khiến kết quả chưa xác định. [Helper](../../../backend/src/db.js#L36) | Source, fault-injection ca làm ở giai đoạn 2 chỉ áp dụng ca làm | Tiêm sau từng INSERT/UPDATE, xác minh 0 đơn/detail/log và bộ đếm không đổi, retry chỉ sau khi biết kết quả | 03.05/06 · KT-02 |
| F12 · KEEP | Lưu `TIEN_MAT`/`CHUYEN_KHOAN`. C18 cộng HOAN_TAT theo phương thức. Baseline mặc định `TIEN_MAT` cho mọi giá trị falsy. [Create](../../../backend/src/controllers/orderController.js#L188) · [Đối soát](../../../backend/src/controllers/caLamController.js#L275) | 02.07 đã kiểm tiền chốt, chưa chạy create tích hợp | Giữ hai enum, chốt tương thích default chỉ khi thiếu. Ô thử gửi hai kiểu và đối chiếu số liệu ca khi đơn hoàn tất | 03.04/06 · KT-01/02 |
| F13 · BUG | `items.map` đọc dòng null trước validate, scalar/non-array qua fallback, lỗi parser thường bị handler chung đổi 500. [Map giỏ](../../../backend/src/services/pricingService.js#L13) · [Handler](../../../backend/src/middleware/errorHandler.js#L12) | Mock xác nhận dòng null và JSON hỏng ra 500. Boolean ID, mảng ID, chuỗi lượng, topping scalar đi qua | Validate cấu trúc và chuẩn hóa parser trong module. Bao phủ null/array, alias, kiểu, NUL/255 và envelope 4xx | 03.02/03/04 · KT-03 |
| F14 · DECISION | Khoảng hiệu lực và đếm được kiểm ở UPDATE theo cờ, `now()` và lượt. Các tham số thương mại dùng bản đọc. [§9.7](../../api-contract.md#97-tương-thích-với-kiểm-tra-mã-và-đơn-hàng) · [UPDATE](../../../backend/src/controllers/orderController.js#L307) | Tĩnh và evidence PUT vs SQL tăng lượt. Chưa có cuộc đua create vs admin HTTP | Giữ nghĩa §9.7, chốt cách hiểu đồng hồ và phạm vi đổi đồng thời. Kiểm tắt, hạn, giới hạn, giá/trần/ngưỡng và phạm vi riêng từng ca | 03.05/06 · KT-02/05 |

## D. Engine tính tiền và validation

`docDuLieuMon` đọc ba tập cấu hình có tham số SQL. LEFT JOIN giá theo chi nhánh cho phép phân biệt món ngừng bán hoặc thiếu hàng cấu hình. Giá 0 khác giá null. Sau khi kiểm lựa chọn, `phu_thu = Σ phụ thu tùy chọn + Σ giá topping` mỗi đơn vị. Thành tiền dòng = `(gia_co_ban + phu_thu) × so_luong`. Tổng hàng bằng tổng các dòng. Thành tiền bằng tổng hàng trừ tiền giảm. Phần trăm chia lấy phần nguyên, có trần rồi làm tròn xuống bội 1.000 và kẹp theo tổng hàng. Cố định theo giá trị cấu hình, cùng quy tắc làm tròn và kẹp. Các trường `gia`, `don_gia`, `gia_co_ban`, `phu_thu`, `thanh_tien`, `tong_tien`, `tong_tien_hang`, `tien_giam` ở hai cấp không vào phép tính hay snapshot. [Engine](../../../backend/src/services/pricing.js#L180) · [Snapshot](../../../backend/src/controllers/orderController.js#L242)

Driver parse OID 20 và 1700 thành Number, nên kiểm sau parse không khôi phục được BIGINT đã làm tròn. Cột giá/cộng thêm có trần theo DB, nhưng tổng nhiều phép cộng và `tong * gia_tri` có thể vượt miền kể cả khi tổng đầu vào an toàn. Unit cô lập xác nhận với tổng `9007199254740909`, giảm 22%, code hiện trả `1981583836043000` thay vì oracle BigInt `1981583836042000`. Đây là ca hàm thuần, chưa đo được giỏ thực có độ lớn đó. Đề xuất cast text cho ID/giá/voucher/tổng cần dùng ở SQL của module, số nguyên BigInt cho nhân/cộng/giảm, validate dữ liệu và giới hạn trước serialize/ghi. Input ID/số lượng ngoài miền là lỗi 4xx. Dữ liệu DB hoặc tổng output không biểu diễn an toàn đề xuất `500 INTERNAL`, không sửa parser dùng chung. [Parser DB](../../../backend/src/db.js#L5) · [Giảm giá](../../../backend/src/services/pricing.js#L218)

| Field / ca | Baseline | Acceptance đề xuất |
| --- | --- | --- |
| Body / JSON | `req.body || {}`, parser strict mặc định Express. JSON sai cú pháp qua handler 500. Create dùng parser chung trước optional auth, check dùng parser route | Object JSON, chuẩn hóa 400/413/415 cục bộ, ràng thứ tự parser/auth của riêng create theo D12 |
| `ban_id`, `mon_id` | `Number` nhận một số chuỗi, true, mảng đơn và unsafe. ID 0/âm/phân số bị helper loại. `mon_id` vô lý có thể rơi vào lỗi món hoặc SQL tùy kiểu | Số JSON nguyên dương an toàn, reject 0/âm/phân số/chuỗi/boolean/null/unsafe trước SQL. Sau khi hợp lệ, kiểm bàn/món qua DB |
| `mon` / `items` | `mon` là mảng thì thắng cả khi rỗng, còn lại thử `items`. Giỏ rỗng lỗi 400. Dòng null ném TypeError trong service, mảng/scalar cũng không được xác minh là object | Một alias hợp lệ, reject cả hai và dòng null/array/scalar. Giữ alias dùng riêng. Không đặt trần số dòng mới. Dùng giới hạn body hiện có và kiểm aggregate |
| `so_luong` | 1–99 qua Number, có ép kiểu | 1–99 số JSON nguyên, mã `SO_LUONG_KHONG_HOP_LE` |
| `tuy_chon_id[]`, `topping_id[]` | Non-array coi rỗng, phần tử ép Number. Trùng sau ép kiểu bị từ chối. Chỉ ID đang dùng và được gán mới tính phí | Missing → [], nếu gửi phải mảng phẳng ID dương an toàn. Reject trùng từng loại với lỗi hiện có. Món lặp giữa hai dòng, kể cả giống hoàn toàn, vẫn là hai dòng theo thứ tự gửi |
| `ghi_chu` dòng/đơn | Trim chuỗi, giá trị khác chuỗi và rỗng thành null. Quote có thể echo chuỗi dài/NUL. Create ghi VARCHAR(255), thiếu validation cục bộ và có thể ra 500 | Cho phép thiếu hoặc null theo DTO/client, trim, giới hạn 255 ký tự PostgreSQL và chặn NUL. Lỗi 400 sớm. Không đổi note khi trả đơn cũ |
| `ma_giam_gia` / `ma` | Service coi undefined/null/chuỗi rỗng là bỏ, giá trị khác ép String rồi trim. Chuỗi toàn dấu cách thành lookup mã rỗng. Check yêu cầu chuỗi trim khác rỗng | Quote/create chỉ chuỗi hoặc bỏ/null, trim, rỗng là không dùng. Check giữ bắt buộc chuỗi theo §9.7, không uppercase |
| `ma_client` / `phuong_thuc_tt` | UUID kiểm regex và normalize. Mặc định `TIEN_MAT` kể cả null, false, 0, chuỗi rỗng | Giữ UUID tương thích, input enum đúng nếu gửi, mặc định chỉ khi thiếu. [Validator create](../../../backend/src/controllers/orderController.js#L183) |

| `bat_buoc` | `chon_nhieu` | P1 / AGENTS §7.1 | Đề xuất chờ duyệt |
| --- | --- | --- | --- |
| false | false | 0 hoặc 1 | Giữ |
| true | false | Đúng 1 | Giữ |
| false | true | 0 hoặc nhiều | Giữ |
| true | true | Đúng 1 trong engine và AGENTS, schema không loại tổ hợp | Ít nhất 1. Hồ sơ tuần 9 nêu đúng 1 cho bắt buộc + chọn đơn và cho nhiều khi `chon_nhieu=true`. PR #12 dùng checkbox và kiểm tập không rỗng, đồng hướng với đề xuất |

36 test hiện tại không có tổ hợp bắt buộc + nhiều. Ca thiếu nhóm và chọn hai size thuộc nhóm chọn đơn nên giữ. Thêm đủ bốn tổ hợp, lựa chọn trùng option và topping, coerced ID, giá 0 và ba mức tiền sát biên. Phương án chuẩn hóa trùng bằng set sẽ đổi payload âm thầm và có thể che lỗi client. Ưu tiên từ chối như engine hiện tại, schema cũng chặn trùng per-line. [Nhóm tùy chọn và ràng buộc](../../../backend/db/schema.sql#L171) · [Unit cũ](../../../backend/test/pricing.test.js#L154)

## E. Quote và voucher

Bảng request/response đầy đủ và JSON mẫu nằm ở §14. Quote trả chi nhánh/bàn, các dòng được tính với tên, giá cơ bản, phụ thu một đơn vị, số lượng, thành tiền, ghi chú, hai mảng lựa chọn, ba tổng và voucher nullable. Điều kiện bàn tồn tại/dùng và chi nhánh hoạt động kiểm bởi `docBan`, thiếu bàn 400 `BAN_KHONG_HOP_LE`, tạm nghỉ 409 `CHI_NHANH_TAM_NGHI`. Quote/check không tra ca, read-only qua pool, mỗi query có thể đọc snapshot khác, không giữ lượt. Create hiện kiểm ca và định giá lại bằng client transaction. Khi giá/catalog thay đổi giữa các câu đọc, không có khóa chung cho cả catalog, acceptance cần chỉ rõ khả năng quan sát mức giá mới và giao diện hiển thị kết quả create. [Quote và DTO](../../../backend/src/controllers/orderController.js#L146) · [Dự thảo API](../../api-contract.md#14-api-tính-tiền-và-tạo-đơn--dự-thảo-giai-đoạn-3)

Check voucher trim giữ case, đọc giỏ trước, sau đó đọc voucher riêng và áp sáu lỗi theo thứ tự tồn tại, cờ, hạn, phạm vi, lượt, đơn tối thiểu. Mốc JS bao gồm hai đầu. 200 hợp lệ có ba trường, 200 không hợp lệ thêm `loi:{code,message}`, trả `so_tien_giam=0` và tổng trước giảm. Quote/create trả 400 với cùng lỗi nếu đã yêu cầu áp mã. §9.7 bảo toàn phần trăm/cố định, trần chỉ phần trăm, làm tròn rồi kẹp. Cancel hiện không hoàn lượt. Quyết định thay đổi thuộc phạm vi riêng. [Public check](../../../backend/src/controllers/voucherController.js#L36) · [Điều kiện và phép giảm](../../../backend/src/services/pricing.js#L218)

## F. Tạo đơn, snapshot và auth

Baseline qua parser chung, optional auth đọc user qua pool khi có Bearer nhận diện được, controller parse UUID **trước** các lỗi `ban_id`/giỏ/phương thức, rồi mới mở transaction. Bên trong cùng client: tra bàn và chi nhánh → kiểm trạng thái → khóa ca mở `FOR UPDATE` → truy vấn UUID → đọc món/cấu hình và voucher → tính tiền → xác định KHACH/ghi chú → INSERT header, chi tiết và snapshot theo từng dòng → log → cập nhật lượt → COMMIT → 201/200. `BEGIN` kế thừa isolation phiên, không có SET trong create. Bên ngoài transaction, catch đúng `23505 uq_don_hang_ma_client` đọc qua pool sau rollback để trả đơn cũ. Không nhầm unique `uq_don_hang_ma_don` với replay. Owner/admin cấu hình voucher mà tạo đơn không cần nhánh JWT theo baseline. [Router](../../../backend/src/routes/orders.js#L20) · [Controller](../../../backend/src/controllers/orderController.js#L183) · [Helper](../../../backend/src/db.js#L36)

| Bảng | DB ghi từ baseline |
| --- | --- |
| `don_hang` | Chi nhánh từ bàn, ID bàn, ca đang khóa, khách từ auth hoặc null, FK voucher hoặc null, trạng thái `CHO_PHA`, tổng, giảm, cuối, enum, ghi chú, UUID. `ma_don` DB default theo ngày Việt Nam và `seq_ma_don`. |
| `chi_tiet_don` | Một dòng cho mỗi item, `mon_id`, tên DB, giá cơ bản, tổng phụ thu **một đơn vị**, số lượng, tiền dòng và ghi chú. |
| `chi_tiet_don_tuy_chon` | Một bản ghi cho mỗi lựa chọn gồm một FK option/topping, tên và giá snapshot. |
| `don_hang_log` | Từ trạng thái null sang `CHO_PHA`, người dùng là KHACH hoặc null theo header. |
| `ma_giam_gia` | Chỉ tăng `da_dung` khi sử dụng voucher trong create cùng transaction. Tiền đã tính nằm trong header, dữ liệu cấu hình voucher có thể đổi sau đó. |

Kiểm snapshot bằng cách tạo đơn fixture, đọc lại, đổi tên và giá món/phụ thu fixture, đối chiếu toàn bộ dữ liệu cũ. Bổ sung snapshot lưu số lượng có cùng món khác lựa chọn, thêm ghi chú và cả hai phương thức. CK chỉ ghi nhận thủ công để đối soát, kết quả hoàn tất đi vào C18. Cảnh báo tĩnh mã đơn thuộc F07. `lpad(nextval(...)::text,4,'0')` thu gọn chuỗi sequence dài hơn 4 chữ số, có thể trùng mã cùng ngày và gặp `uq_don_hang_ma_don`. Chưa kiểm PostgreSQL, không chỉnh sequence/schema trong 03.01. Nếu cần, đề xuất kiểm tại fixture độc lập và xin duyệt định dạng giữ tiền tố/ngày, tăng chiều dài phần đuôi an toàn trong `VARCHAR(20)`. [Mã đơn và unique](../../../backend/db/schema.sql#L363) · [Mapping 23505](../../../backend/src/middleware/errorHandler.js#L4)

| Người gọi | Baseline create | Đề xuất chờ duyệt |
| --- | --- | --- |
| Không token | Tạo khách vãng lai, `khach_id=null` | Giữ guest, replay cùng intent guest |
| KHACH có JWT hợp lệ | Tạo với `khach_id=req.nguoiDung.id` từ DB | Giữ và ràng replay vào đúng khách |
| QUAN_LY có JWT hợp lệ | Tạo như khách vãng lai, không ép chi nhánh theo tài khoản | Ưu tiên 403 riêng route create vì UC-01 chỉ có khách. Cân nhắc giữ guest nếu có client nội bộ phụ thuộc |
| CHU_CHUOI có JWT hợp lệ | Như QUAN_LY | Cùng quyết định trên |
| JWT hết hạn hoặc sai | Bearer nhận diện được → 401 | Giữ 401 và không đổi ngữ cảnh |
| User không tồn tại | 401 | Giữ |
| User bị khóa | 403 `TAI_KHOAN_BI_KHOA` | Giữ |
| Header sai scheme, sai prefix hoặc Bearer rỗng | `layToken` trả null → khách vãng lai | Phân biệt vắng header với header sai tại create nếu duyệt, trả 401 cho loại thứ hai |

Client gửi `khach_id` không có tác dụng. Lookup UUID trần hiện xảy ra trước bước gắn khách và không kiểm chủ đơn và bàn. HTTP 200 chỉ trả tóm tắt nhưng có thể lộ dữ liệu đơn khác khi biết UUID. Giai đoạn 4 sẽ xét độc lập capability theo dõi/hủy. [Auth](../../../backend/src/middleware/auth.js#L7) · [Create](../../../backend/src/controllers/orderController.js#L216)

## G. Idempotency

Schema dùng `don_hang.ma_client UUID` nullable cho dữ liệu cũ, unique tên `uq_don_hang_ma_client`. Create bắt buộc chuỗi theo regex UUID hex có dấu gạch ngang, trim/lowercase, không bắt buộc v4/variant và không chặn nil. UUID v4 của PR #12 tương thích. Nội dung runtime future log chỉ ghi case ID/PID/status và tổng kiểm, bỏ raw UUID capability, JWT và payload khách. [UUID và DTO](../../../backend/src/controllers/orderController.js#L10) · [Constraint](../../../backend/db/schema.sql#L411)

Đề xuất kiểm auth và dạng payload đủ canonical trước lookup, rồi đối chiếu ngữ cảnh khách và ý định. Lookup trước điều kiện vận hành chỉ áp dụng cho create mới. Trong transaction vẫn giữ unique và kiểm lại sau khóa ca nếu key có thể vừa commit. Cả nhánh lookup sớm, lookup sau khóa và catch unique dùng cùng comparator. Replay hợp lệ trả **200**, tóm tắt tiền/mã đã lưu và trạng thái hiện tại, **0 đơn mới / 0 lượt thêm**. Xung đột đề xuất **409 `MA_CLIENT_XUNG_DOT`**, thông báo chung, **0 / 0**, response chỉ error envelope. Tên lỗi và policy cho bản ghi cũ chờ duyệt. Create mới **201**, **1 đơn / 0 hoặc 1 lượt** theo có voucher, trả sáu trường như hiện tại. User lỗi auth nhận 401/403 trước lookup.

| Tình huống | Baseline | Đề xuất, kết quả và căn cứ | Dữ liệu / tác động app |
| --- | --- | --- | --- |
| UUID mới, request hợp lệ | 201 khi điều kiện và COMMIT đạt | 201, 1 / 0 hoặc 1, tóm tắt mới | UC-01, schema đủ, app giữ UUID trước gửi |
| UUID cũ, cùng payload/ngữ cảnh | 200 nếu bàn/ca còn hợp lệ | 200 replay, 0 / 0, tóm tắt cũ | UC-01 7a, cần chứng minh intent từ snapshot hoặc footprint |
| Cũ, khác bàn | Có thể 200 theo UUID nếu bàn mới qua kiểm | 409, 0 / 0, error chung | So `ban_id`. App đổi bàn là ý định mới |
| Cũ, khác chi nhánh suy từ bàn | Tương tự. Không kiểm chi nhánh đơn cũ | 409, 0 / 0 | So snapshot `chi_nhanh_id` và bàn, không đọc theo trạng thái hoạt động |
| Cũ, khác món hay số lượng | 200 dù chưa tính lại/kiểm dòng | 409, 0 / 0 | So chi tiết, mỗi dòng giữ số lượng. App sinh UUID mới cho giỏ sửa |
| Cũ, khác tùy chọn/topping | 200 nếu giỏ có mảng khác rỗng | 409, 0 / 0 | So các ID đã snapshot, giữ nhóm option và topping tách biệt |
| Cũ, khác ghi chú | 200 | 409 nếu giá trị sau trim khác, 0 / 0 | So ghi chú dòng/root. Bỏ trường, null, rỗng sau trim tương đương nếu duyệt |
| Cũ, khác voucher | 200 | 409, 0 / 0 | So mã đã trim giữ case. Voucher ID null do xóa phải xét legacy |
| Cũ, khác enum thanh toán | 200 nếu enum mới vẫn hợp lệ | 409, 0 / 0 | Header snapshot có enum. App giữ cùng enum khi retry |
| Cũ, KHACH khác | Có thể 200 với tóm tắt khách cũ | 409, 0 / 0, không DTO | Dựa vào khách trong DB. User hợp lệ không tự được quyền đọc đơn khác |
| Guest → đăng nhập | Có thể 200 đơn guest | 409, 0 / 0, giữ đơn cũ không gắn khách | Chính sách binding cần duyệt. App giữ ngữ cảnh khi xử lý đơn chưa rõ |
| Đăng nhập → guest | Có thể 200 đơn có khách | 409, 0 / 0, không DTO | Không hạ ngữ cảnh nếu JWT hết hạn, giữ intent gốc để xác minh |
| Cùng intent, ca đã đóng | Dừng 409 `CHUA_MO_CA` nếu không có ca mở | 200, 0 / 0 nếu đã commit và xác minh đủ | Không kiểm ca mở cho replay. Nếu key chưa tồn tại thì giữ lỗi create |
| Cùng intent, bàn vô hiệu | Dừng 400 `BAN_KHONG_HOP_LE` trước lookup | 200, 0 / 0 nếu đủ bằng chứng | Bàn FK RESTRICT, có ID snapshot. Vô hiệu hóa chỉ cản đơn mới |
| Món hết hàng/đổi giá | Nếu bàn/ca đạt, 200 không tái định giá | 200 đúng replay, 0 / 0 | So lựa chọn, dùng giá snapshot cũ. Không buộc quote lại để tìm kết quả |
| Voucher hết hạn/hết lượt | Nếu qua bàn/ca, 200 không tăng lượt | 200 đúng replay, 0 / 0 | Voucher tại thời điểm đặt và config hiện tại tách nhau |
| Đơn chuyển trạng thái | 200 và trạng thái hiện tại nếu qua bàn/ca | Giữ trạng thái hiện tại khi trả 200, 0 / 0 | Đủ từ header. App điều hướng theo đơn đã lưu |
| Hai POST cùng key/cùng intent | Cùng ca được tuần tự hóa qua khóa ca. Unique là chốt bảo vệ khi các request không cùng khóa ca | Một 201, một 200, tổng 1 / tối đa 1 | Kiểm index và comparator. Client chặn bấm đôi nhưng server vẫn giữ tính đúng |
| Hai POST cùng key/khác intent | Có thể 200 sai ngữ cảnh, hoặc lỗi vận hành/giá trước khi đụng unique | Một commit hợp lệ, request còn lại 409 nếu xác định key đã dùng. Tổng 1 / tối đa 1 | Cần kiểm cả lookup lẫn catch, gồm hai ca khác nhau và loser hợp lệ để tới unique |
| Request đầu rollback, request sau retry | Nếu chưa có hàng và điều kiện còn đạt thì request sau 201 | 201 khi xác nhận chưa commit và điều kiện tạo còn đạt | Key free sau rollback, chỉ có dữ liệu/voucher của lượt thành công |
| Mất response sau COMMIT | Retry tùy thuộc bàn/ca, có thể bị chặn trước lookup | Đọc lại qua phiên mới. Nếu đã commit và cùng intent, 200, 0 / 0. Nếu xác minh chưa commit mới xem xét tạo. Chưa thấy hàng khi phiên cũ còn đang xử lý vẫn là kết quả chưa xác định | Giữ UUID, payload, auth context qua restart đến khi biết kết quả. Không lấy lỗi vận chuyển làm bằng chứng rollback |

**Khả năng canonicalization.** Normalize UUID và voucher theo contract, chuẩn hóa note/payment/default, lấy tập ID option và topping riêng, sort từng tập sau khi kiểm trùng. Gợi ý biểu diễn từng dòng bằng tuple ý định, giữ bội số dòng giống nhau. Nếu thứ tự chỉ để hiển thị, sort tuple để so multiset nhưng giữ thứ tự snapshot trả về. Thay thứ tự mảng JSON không mặc định là ý định khác. Chia/gộp hai dòng khác số lượng giữ khác intent cho đến khi BA/PO duyệt. Bỏ field tiền/ngoài hợp đồng và giá catalog. Định danh bàn/chi nhánh, principal và voucher cùng enum là phần canonical.

Với schema hiện tại, `chi_tiet_don.id` giữ được thứ tự insert của từng đơn trong code hiện tại, còn schema không có cột vị trí rõ ràng. Snapshot ID, lượng, ghi chú và option/topping đủ cho nhiều đơn. FK món RESTRICT. FK option/topping khai báo SET NULL, nhưng `ck_ctdtc_xor` đòi đúng một FK có giá trị, nên xóa lựa chọn đã được tham chiếu hiện có thể bị CHECK từ chối. Không giả định đã có dòng cả hai null. `khach_id` và `ma_giam_gia_id` có thể SET NULL nếu bản ghi bị xóa theo schema. Admin voucher P4 giữ mã bất biến, không có API xóa, nhưng các hàng lịch sử, seed, dữ liệu ngoài API và ngữ cảnh admin-as-guest không có cam kết tái dựng tuyệt đối. Không so theo catalog hiện tại, tên snapshot hoặc số tiền để suy ID đã mất. [FK đơn và lựa chọn](../../../backend/db/schema.sql#L387) · [XOR và index](../../../backend/db/schema.sql#L463)

Ưu tiên thẩm định **so từ snapshot, fail closed khi thiếu căn cứ** cho dữ liệu hiện tại vì ít thay đổi. Hạn chế là khách có thể nhận 409 với replay hợp lệ của dữ liệu cũ không còn đủ thông tin, cần cách phục hồi có kiểm soát. **Footprint phiên bản hóa** lưu canonical hash cùng insert cho đơn mới cho phép so ổn định nếu catalog thay đổi. Phải duyệt migration và phân loại legacy, lưu thêm thông tin principal nếu cần chứng minh quyền khi FK null. Hash chỉ phục vụ so sánh, không thay xác thực. **Bảng idempotency riêng** thêm lifecycle/đồng bộ transaction và chi phí vận hành, chưa có căn cứ cần dùng. Không backfill giả dữ liệu đã mất và chưa thêm cột/bảng trong 03.01.

## H. Transaction, concurrency và rollback

**Tạo đơn và chốt ca.** P1 create đọc bàn/chi nhánh rồi khóa ca `DANG_MO` theo chi nhánh. Chốt đang dùng `READ COMMITTED`, khóa người mở rồi ca theo ID, kiểm quyền, trạng thái và pending trước aggregate/UPDATE. Create giữ khóa tới COMMIT/ROLLBACK, không khóa người dùng như chốt. Với `READ COMMITTED`, kỳ vọng dưới đây phụ thuộc thứ tự khóa PostgreSQL và việc kiểm lại điều kiện ca sau chờ. Đề xuất đặt isolation rõ trong riêng create nếu được duyệt, bảo toàn helper và chốt ca. Việc đọc bàn/chi nhánh là SELECT thường, nên thay đổi tạm nghỉ/vô hiệu giữa các bước có thể dùng kết quả đã đọc. BA/PO cần chốt giới hạn này trước khi thêm bất kỳ recheck hoặc khóa hẹp nào. [Khóa tạo đơn](../../../backend/src/controllers/orderController.js#L204) · [Khóa chốt](../../../backend/src/controllers/caLamController.js#L224) · [Pending](../../../backend/src/controllers/caLamController.js#L258)

| Thắng khóa ca | Kết quả dự kiến cho hai HTTP request và DB |
| --- | --- |
| Create COMMIT | Chốt chờ đúng dòng ca, sau commit thấy đúng mã đơn `CHO_PHA`, trả 409 `CON_DON_CHUA_KET_THUC` với `ma_don` ngoài `error`, giữ ca mở |
| Chốt COMMIT | Create mới chờ rồi không được ghi vào ca đóng. Nếu không còn ca phù hợp, 409 `CHUA_MO_CA`. Replay hợp lệ của đơn đã commit có thể trả 200 theo quyết định D08 |
| Create ROLLBACK | Chốt được tiếp tục, nếu không còn pending thì đóng thành công. Đơn, chi tiết, lựa chọn, log và lượt voucher của create thua không tồn tại |
| Chốt ROLLBACK | Ca vẫn mở, create có thể 201 nếu đủ điều kiện, tiền và ghi chú/snapshot chốt không đổi |

**Voucher lượt cuối.** Dùng hai đơn UUID khác nhau, hai ca ở hai chi nhánh fixture và voucher toàn chuỗi còn đúng một lượt. Giữ sau UPDATE thành công nhưng chưa COMMIT, đối thủ phải chờ tại hàng voucher hoặc bước FK thực tế mà test quan sát được. Sau khi nhả, kết quả cần là một 201 và một 400 `MA_HET_LUOT`, đúng +1 lượt và giao dịch thua không để đơn/detail/log. Thử thêm lượt thua được tiến khi bên giữ rollback. Chọn điểm gate làm rõ khóa ca, FK và khóa cập nhật voucher riêng biệt. Chỉ kết luận chờ UPDATE voucher nếu observer ghi nhận đúng câu UPDATE. [Điều kiện tăng lượt](../../../backend/src/controllers/orderController.js#L307) · [FK voucher](../../../backend/db/schema.sql#L395) · [Baseline QA voucher](../../week12/evidence/W12-P4-voucher-api.md)

| Admin thay đổi sau đọc cấu hình, trước guard cuối | Điều kiện baseline và ca cần kiểm |
| --- | --- |
| Tắt mã | UPDATE kiểm lại `dang_bat`, nếu thấy tắt thì 0 dòng và lỗi chung cho guard cuối `MA_HET_LUOT`. Mã `MA_TAT` thuộc bước đọc sớm. |
| Đổi bắt đầu/kết thúc | UPDATE kiểm `now()` trong khoảng mới. `now()` là thời gian đầu transaction PostgreSQL, trong khi engine dùng `new Date()` ở lúc tính. Nếu nghiệp vụ muốn hạn tại lúc consume thực tế, hai đồng hồ có thể lệch theo thời gian chờ. Chốt một ngữ nghĩa trước khi đổi SQL hay mã lỗi. |
| Sửa giới hạn lượt | PUT khóa hàng, đọc `da_dung`, chặn giới hạn nhỏ hơn đã dùng. UPDATE create vẫn kiểm `da_dung < so_luot_toi_da` trên hàng có thể cập nhật. Cần hai HTTP thật và oracle lần tăng cuối. Khi cần admin cập nhật sau lúc create đọc nhưng trước insert/FK, đặt gate ngay sau SELECT mã để tạo đúng thứ tự. |
| Đổi giá trị/trần/ngưỡng | UPDATE cuối không tính lại giá trị, trần, loại hay ngưỡng. Cấu hình đọc trước còn có thể dùng theo §9.7 khi thỏa guard. Tiền lịch sử giữ nguyên. |
| Đổi phạm vi chi nhánh | Phạm vi chỉ được kiểm khi tính. UPDATE cuối không có `chi_nhanh_id`. Nếu muốn phạm vi mới có hiệu lực tức thì tại guard cuối thì đây là thêm quy tắc cần duyệt với P4, §9.7 giữ đến khi có quyết định. |

§9.7 cho phép sử dụng cấu hình đã đọc, guard cuối có bốn điều kiện gồm ID, bật, thời gian và lượt. Điều kiện thời gian dựa vào mốc transaction và mã lỗi cuối gộp nhiều nguyên nhân là giới hạn quan sát tĩnh. Chưa có bằng chứng một endpoint ghi sai do vận hành đồng thời trong giai đoạn này. Test hiện có chỉ chứng minh PUT admin chờ câu SQL tăng lượt. Không mở rộng sang khóa toàn danh mục, SERIALIZABLE hoặc đổi contract §9.7 tự động. [PUT và PATCH voucher](../../../backend/src/controllers/voucherAdminController.js#L118) · [§9.7](../../api-contract.md#97-tương-thích-với-kiểm-tra-mã-và-đơn-hàng)

**Phương pháp.** Dùng hai endpoint HTTP thật, hai phiên qua guard/adapter PostgreSQL local và observer độc lập. Gate tại câu SQL đã chạy nhưng chưa COMMIT, ghi PID blocker/waiter, kiểm `wait_event_type='Lock'`, `pg_blocking_pids` và câu SQL đang chờ. Đối chiếu oracle độc lập sau khi hai transaction xong. Kỹ thuật 02.07 áp dụng lại, chỉ coi các thứ tự kiểm được là có bằng chứng. [Observer mẫu](../../../backend/test/support/shiftIntegration.js#L213) · [Evidence khóa ca giai đoạn 2](W13-FINAL-02-shifts-employees.md#c16--tám-kịch-bản-http-đồng-thời)

**Fault-injection.** Tiêm lỗi sau INSERT header, chi tiết, snapshot tùy chọn/topping, log, UPDATE lượt và ngay trước COMMIT. Sau mỗi ca, phiên khác kiểm 0 đơn/chi tiết/snapshot/log của intent lỗi và lượt voucher đúng baseline, ca không thay đổi. Sau rollback đã xác nhận, retry đúng UUID tạo đúng một đơn nếu còn điều kiện. Mất kết nối trong COMMIT có thể chưa xác định kết quả. Tra bằng phiên mới theo quyền/ngữ cảnh trước quyết định retry hoặc cleanup. Snapshot 19 bảng, marker/ID và cleanup thứ tự FK theo guard. Nếu bị timeout khi dừng harness hoặc thiếu baseline tin cậy, đánh dấu BLOCKED và dừng các suite ghi tiếp. Sequence có thể tiến qua rollback. [Giới hạn cleanup 02.08](W13-FINAL-02-shifts-employees.md#cleanup-force-kill-và-commit-không-xác-định)

## I. Dependency P2/P3

Đã đọc object Git local của main `005b2b0b6e2e119a82bd2b714d7be7cd1fe38a4d`, PR #10 `055cc188170ea3a0821a6076351cceaefc30d667` và PR #12 `37dfc50ab59017bacf3ca4dd2a34156cfbfd504e`. Các số dòng PR tra bằng `git show <rev>:<path>`.

| Consumer | Đã đọc trực tiếp | Acceptance đề xuất để phối hợp |
| --- | --- | --- |
| Flutter main | `client-flutter/lib/models/cart_model.dart:134–171` đặt đơn còn placeholder, có reset giỏ. Đường theo dõi có đọc UUID đã lưu. `client-flutter/lib/screens/item_options_screen.dart:1–35` chưa có logic required/multiple tại main | Dùng PR #12 để đối chiếu luồng thật và giữ phạm vi P3 riêng |
| Quote · PR #12 | `cart_model.dart:61–69, 91–131` gửi `mon` lựa chọn, đọc ba tổng từ server và so phiên bản giỏ. Không consume `chi_tiet` trong đoạn này. `cart_screen.dart:411–420` vẫn render tiền dòng từ item cục bộ và coi giá/tổng dòng ≤0 là chưa có giá | Map dòng theo thứ tự/mã dòng hợp đồng nếu cần, giá 0 hợp lệ, không dùng tiền cục bộ làm giá quyết định. Khi đổi bàn, invalidate quote và đánh dấu ngữ cảnh nếu giỏ còn giữ. Tránh response cũ áp cho bàn mới |
| Required/multiple · PR #12 | `item_options_screen.dart:36–48,109–146` dùng Set, nhóm nhiều chọn nhiều. Required chỉ kiểm không rỗng. Default do DB và UI lựa chọn vào request | Kiểm bốn tổ hợp với backend, giữ lựa chọn có phí từ server, tránh nhân đôi option/topping |
| Voucher · PR #12 | `cart_model.dart:155–171,182–206` uppercase mã sau trim, đọc `loi` và tổng. Backend phân biệt hoa/thường | Bảo toàn case mã người nhập, thử mã hỗn hợp chữ, giữ response §9.7 và lỗi bàn/giỏ theo status |
| Retry · PR #12 | `cart_model.dart:27–33,363–374,381–453` UUID v4 trong bộ nhớ, chặn đặt đồng thời, khi gửi dựng payload từ giỏ hiện tại. Giữ UUID nếu request lỗi trừ thao tác reset giỏ, có thể sửa giỏ rồi retry cùng key. Thành công đính UUID vào map rồi xóa giỏ. `cart_screen.dart:680–703` mới lưu theo dõi sau await và mounted. `auth_state.dart:122` lưu UUID theo dõi. Không thấy persist pending intent tại đường này | Persist UUID, payload chuẩn và ngữ cảnh trước gửi, xử lý response đến muộn theo intent/bàn, lưu theo dõi trước khi xóa. Khôi phục sau restart và khi đổi auth. Không tái dùng UUID cho giỏ đã sửa. Mạng lỗi chưa kết luận chưa có đơn |
| Token/lỗi · PR #12 | `api_service.dart:62,83–98` gắn Bearer khi có, xử lý 401 token và chấp nhận cả 200/201. Cart screen hiển thị lỗi chung ở `cart_screen.dart:705–712` | Phân biệt bàn/tạm nghỉ/ca/món/voucher, hỗ trợ đúng 409 xung đột hoặc 401 mà vẫn giữ intent. Hiện giá create đã ghi hoặc đơn đang theo dõi |
| Android P2 · PR #10 | `admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java:17` đọc đơn; `ui/OrderFragment.java:151–174` cộng/hiển thị tiền bằng long tại đoạn tổng hợp | Đơn mới thuộc đúng chi nhánh và `CHO_PHA`, đọc snapshot tên/giá, giảm và phương thức đúng kiểu. Pending chặn chốt qua 409 kèm `ma_don`. Polling, chi tiết, âm báo, chuyển trạng thái thuộc giai đoạn 4 |

Phần tích hợp chỉ ghi nhận dependency. Quote/create phải nhất quán về cấu trúc lựa chọn và tiền server. Đổi giá giữa quote và create cần thống nhất cách UI xác nhận hoặc hiển thị số cuối. P2/P3 dùng cùng Backend revision và contract khi bàn giao giai đoạn 8. Gói 03.01 không sửa app.

## J. Các quyết định cần duyệt

Các mã D chỉ dùng cho review, chưa phải quyết định C đã phê duyệt. §14 ghi phương án ưu tiên. Ràng buộc server quyết định tiền và bỏ qua giá client đã có trong đề.

| Mã / vấn đề | Source và đặc tả | Lựa chọn và đánh đổi | Ưu tiên, client/schema, acceptance | Trạng thái |
| --- | --- | --- | --- | --- |
| D01 · Required/multiple | Engine/AGENTS đòi đúng một cho required. Hồ sơ tuần 9 và PR #12 cho chọn nhiều theo cờ | Giữ đúng một tương thích dữ liệu đang chạy nhưng cản checkbox. Điều kiện độc lập phù hợp hai cờ | Ít nhất một nếu required, tối đa một nếu !multiple. Không đổi schema. Kiểm bốn tổ hợp với Flutter | Chờ duyệt |
| D02 · ID trùng | Engine và hai index chặn theo dòng | Từ chối rõ lỗi hoặc dedup âm thầm làm đổi ý định | Giữ từ chối, test trùng option/topping và nhiều dòng cùng món. Không đổi schema. Set Flutter tiếp tục tương thích | Chờ xác nhận |
| D03 · Kiểu, alias và ghi chú | Number và mon ưu tiên, body malformed có thể 500, SQL note 255 | Giữ ép kiểu và precedence tương thích caller cũ. Kiểu nghiêm ngặt và chỉ một alias tránh mơ hồ | Giữ hai alias khi dùng riêng, reject gửi cả hai hoặc sai dạng, số JSON an toàn, note trim/null/255/NUL. Không schema. Audit P3 gửi số/`mon` và test 4xx | Chờ duyệt |
| D04 · Giá giả và field ngoài hợp đồng | AGENTS §3.1, P1 chỉ trích trường lựa chọn | Project lựa chọn cho phép gửi dư. Whitelist cứng dễ vô tình từ chối giá giả | Trích lựa chọn, bỏ tám field giá mọi kiểu và dư trong phạm vi tương thích, không ảnh hưởng client/schema. So quote và 2 create + snapshot | Chờ duyệt cách thực thi |
| D05 · DTO quote/create và giá đổi | `tamTinh` trả chi tiết, create trả 6 trường, §9.7 ổn định | Giữ DTO ít rủi ro. Thêm quote token hoặc bắt xác nhận giá sẽ đổi contract | Giữ DTO, báo giá tức thời, create tính lại, client đọc số cuối. Không schema. Kiểm giá đổi và snapshot | Chờ duyệt |
| D06 · Auth | Optional auth, admin hiện thành guest. UC-01 chỉ mô tả khách | Giữ tương thích caller admin hoặc cấm admin ở create. Header malformed có thể coi vắng hoặc 401 | Ưu tiên khách vãng lai và KHACH, admin 403 nếu không có dependency, trả 401 với header sai đã gửi ở create. Không đổi auth chung/schema. Test cả ma trận | Chờ duyệt |
| D07 · UUID, intent và ngữ cảnh | P1 UUID regex, unique, UC-01 7a | Giữ hình thức UUID hiện hành hoặc siết v4 cho đơn mới. Chỉ dùng key ít code nhưng có thể trả sai đơn | Giữ hình thức hiện tại trước khi thống nhất migration, compare intent/owner/bàn ở mọi nhánh replay. P3 v4 với cùng payload, test cả same/diff key và legacy | Chờ duyệt |
| D08 · Retry sau thay đổi vận hành | Lookup sau bàn/ca, UC-01 dự kiến đọc lại đơn cũ | Giữ thứ tự hiện tại dẫn đến 409 dù đã commit. Lookup sớm an toàn khi có kiểm intent | Auth + validate dạng rồi lookup trước giới hạn bàn/ca mới, không repricing. P3 replay đúng ngữ cảnh. Không schema nếu snapshot đủ. Test ca đóng, bàn tắt, giá/mã đổi | Chờ duyệt |
| D09 · Xung đột UUID | Baseline trả 200 theo key ở cả hai nhánh | 409 chung cho mismatch hoặc tách quyền sang 403. Lỗi chi tiết có thể lộ dữ liệu | Ưu tiên 409 `MA_CLIENT_XUNG_DOT` chung, không trả trường đơn. Ứng dụng giữ dữ liệu pending, không tự phát key mới khi chưa rõ kết quả. Test không lộ DTO | Chờ duyệt mã/quyền |
| D10 · Canonicalization/legacy | Header/detail snapshot, nullable FK, XOR, mã admin bất biến | So snapshot ít thay đổi, khó với dữ liệu thiếu. Fingerprint cần migration và không thể backfill chắc chắn cho legacy. Bảng riêng tăng chi phí duy trì | Ưu tiên snapshot + fail closed cho replay không chứng minh được. Quyết định thứ tự dòng, số bội và cách phục hồi legacy. Test đổi catalog, reorder và mất liên kết hợp lệ | Chờ duyệt |
| D11 · Số an toàn | Parser Number toàn cục và schema BIGINT. Thử hàm thuần có sai làm tròn | Number + check từng phép khó đảm bảo trung gian, BigInt từ SQL text chính xác hơn | BigInt cục bộ và giữ JSON number nếu an toàn. Input loại 4xx, dữ liệu/output sai miền 500, không schema/parser chung. Test zero, safe/over và 22% sát mốc | Chờ duyệt |
| D12 · Khóa và đồng hồ | Ca `FOR UPDATE`, isolation mặc định của create và guard voucher `now()` theo §9.7 | Giữ cơ chế và chứng minh trên PostgreSQL. Nếu cần, pin READ COMMITTED riêng create. Dùng mốc consume nếu nghiệp vụ chọn, recheck hẹp trạng thái bàn/chi nhánh nếu phải tức thì | Ưu tiên giữ thứ tự P1/C18, so oracle cuối và kiểm lock thật. Tách quyết định đồng hồ, scope voucher, parser 400/413/415 và mã lỗi cuối. Client giữ các lỗi đã có khi chưa duyệt thay đổi | Chờ duyệt |
| D13 · Thanh toán và mã đơn | Create mặc định falsy là mặt. Mã đơn từ sequence với LPAD 4 | Giữ mọi falsy hoặc chỉ default khi thiếu. Nếu lỗi mã đơn được xác nhận, chọn định dạng tương thích hoặc đổi default sau migration duyệt | Giữ 2 enum, default chỉ khi không gửi, làm rõ client Android/P3. Kiểm mã đơn lớn ở fixture tách biệt trước đề xuất schema | Chờ duyệt phạm vi |

## K. Kế hoạch 03.01–03.07

Phương án dưới đây chờ BA/PO duyệt. Các file test/support ở cột dự kiến là ứng viên, sẽ chốt phạm vi trước khi triển khai.

| Bước / phát hiện | File dự kiến | Phần giữ và việc cần làm | Acceptance, test và phụ thuộc |
| --- | --- | --- | --- |
| 03.01 · F01–F14 | AGENTS, contract §14, note UC-01/02, evidence này | Giữ baseline, đọc đề/source/revision, đề xuất và thu kết quả mock | Bảng nguồn, quyết định và hồi quy mặc định. Chờ phê duyệt trước 03.02 |
| 03.02 · F01–04, F13 | `pricing.js`, `pricingService.js`, validator dùng chung nếu cần, `pricing.test.js` hoặc suite pricing chuyên biệt | Giữ DB-first, công thức, mã lỗi và giá 0. Đổi validate/miền số sau duyệt | Unit bốn tổ hợp, kiểu/negatives/unsafe, tính nguyên, giá giả và query mock theo chi nhánh. D01–04/D11 |
| 03.03 · F04–06, F13 | `quoteService.js`, handlers/route riêng quote và kiểm mã, test HTTP | Giữ công khai, DTO, §9.7, auth/admin voucher. Nối validator, read-only, lỗi parser cục bộ | HTTP hai kết quả voucher, mã hoa/thường, DTO, không ghi, quote giá giả. Sau 03.02 |
| 03.04 · F07/08/10/12/13 | `orderController.js`, route create, test HTTP/transaction mock | Giữ header, detail, log, hai enum, helper. Thêm replay/context, validation, kiểm phân quyền route theo duyệt | 201/200/409, catch đúng constraint, snapshot, auth và payload khác. Sau D06–D10/D13 |
| 03.05 · F07/09/11/14 | Phần create trong `orderController.js`, test protocol/rollback | Giữ khóa ca P1 và chốt C18, guard voucher §9.7. Siết protocol tại create nếu duyệt | Mô hình thứ tự khóa, lỗi sau các bước ghi và COMMIT chưa rõ. Sau 03.04 và quyết định D12 |
| 03.06 · F01–F14 theo phạm vi | Suite orders integration và support nếu cần. Tái sử dụng guard/adapter | Local only, regression ca/voucher/C14 theo dependency, snapshot 19 bảng, cleanup marker/ID | SQL oracle, 4 ca tạo/chốt, last voucher, admin thay đổi, UUID và fault-injection. Chạy riêng opt-in khi được cho phép |
| 03.07 · nghiệm thu | Evidence và docs, commit theo ủy quyền | Đóng gói đúng phạm vi, đối chiếu KT và regression | Integrity source được bảo vệ, kết quả cuối và chờ BA/PO review commit |

Các bước bảo vệ ca làm/nhân viên, C14, API admin voucher, báo cáo, auth/helper chung, schema/seed, app, deploy và Postman cho đến khi scope cụ thể được duyệt. Theo dõi/hủy/cập nhật trạng thái và điểm chuyển giai đoạn 4–6. 03.01 không triển khai 03.02–03.07.

## L. Ghi nhận KT

| Mã | Định nghĩa đã duyệt | Nguồn và phần giữ | P4 03.01 / phần dự kiến |
| --- | --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | P1 `c3b4a2c` · truy vấn giá chi nhánh, hai enum, engine, snapshot, hook transaction, ca khóa và unique | Đối chiếu và giữ cơ chế đúng. QA sẽ xác minh giá/constraint/snapshot |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | P1 · `pricing.test.js`, state, điều kiện lượt, khóa ca, rollback | 03.01 chạy baseline và mock cô lập. 03.06 dự kiến oracle, last voucher và hai HTTP thật |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | P1 · quote/create/parser và idempotency sau guard, money Number | 03.01 chỉ xác lập F10/F13 và sai số hàm thuần. Sau duyệt mới sửa, acceptance 4xx, replay đúng, output chính xác |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | UC-01 7a và DTO quote/create đã có, khôi phục sau ca đóng còn thiếu | Đề xuất hoàn thiện replay cùng intent hậu COMMIT và tương thích app, chưa triển khai |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | `5123eae` voucher/nhân viên, `192b93a` C14 và `3cf56de` chốt C18 đã nghiệm thu | 03.01 đề xuất comparator/context, chuẩn parser và giao thức giao thoa. Chỉ thực hiện sau duyệt và kiểm hai đầu. Không tính lại các module đã nghiệm thu |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Ba API đã tồn tại ở P1 | 03.01 không phát sinh API mới độc lập thuộc KT-06 |

Tỷ lệ tạm tính P1 giữ **70%**. 03.01 ghi phân tích/evidence, phần dự kiến không được tính là triển khai. Bảo toàn ghi nhận báo cáo, voucher, nhân viên, C14 và ca làm ở các mốc trước.

## M. QA baseline

Chạy từ root `node --test --test-isolation=none --test-reporter=tap backend/test/<file>.test.js`, mỗi file một tiến trình, cả sáu cờ `N36_{SHIFT,BRANCH,EMPLOYEE,PRODUCT,REPORT,VOUCHER}_SQL_TEST=0`. Kiểm các cờ SQL trong source và môi trường tiến trình.

| Lượt 03.01 | PASS | FAIL | SKIP |
| --- | ---: | ---: | ---: |
| `pricing.test.js` trong regression | 36 | 0 | 0 |
| `orderState.test.js` trong regression | 17 | 0 | 0 |
| Final regression mặc định, 20 file | **545** | **0** | **81** |

Trong 36 ca pricing có 21 unit công thức dòng, guard món/số lượng/lựa chọn và giá giả, 13 unit giảm giá/điều kiện/làm tròn và 2 ca service loader dùng query mock cho map và mảng rỗng. Không có HTTP create hoặc transaction PostgreSQL. 17 orderState là unit transition, quyền và tính điểm. Auth/core kiểm middleware và nền route. Voucher có HTTP mock tương thích public check và các suite SQL opt-in cũ. Products/C14 có HTTP mock và SQL riêng. Bốn suite shifts là HTTP mock, shifts integration 02.07 mới dùng PostgreSQL thật cho ca/nhân viên. [Pricing](../../../backend/test/pricing.test.js) · [State tests](../../../backend/test/orderState.test.js) · [Vouchers mock](../../../backend/test/vouchers.test.js#L382) · [Ca PostgreSQL](W13-FINAL-02-shifts-employees.md#regression-và-số-test)

Khảo sát HTTP loopback với app thật và DB thay bằng mock trong bộ nhớ, chạy từ stdin. Quote với tám giá giả ở cả hai cấp vẫn 29.000 đồng. Dòng null và JSON malformed quote/check trả 500, cấu trúc ép kiểu qua quote nhận 200. Create mock có row UUID đã tồn tại khác bàn/khách vẫn trả 200. Khi mock trả không có ca, route nhận `409 CHUA_MO_CA` trước lookup. Hàm thuần kiểm required + multiple và sai số phần trăm ở mục D. Không gọi hệ thống ngoài, không có file test mới. Các kết quả PostgreSQL 02.07 là bằng chứng lịch sử. Last voucher, idempotency đồng thời, rollback/snapshot thực của create và khóa với chốt ca chưa chạy.

## N. Integrity và trạng thái 03.01

Gói 03.01 gồm ba tài liệu được phép sửa và evidence này. Bảo toàn source/test, schema/seed, dependency, Android/Flutter, guard/adapter, cấu hình deploy, Postman và evidence đã nghiệm thu so với SHA-256 đầu lượt. Prefix contract §1–13 giữ nguyên toàn bộ 67.676 byte. Chỉ thêm ghi chú tại UC-01/02, UC-04 giữ nguyên. Quyết định tạm ở mục J chờ BA/PO và người dùng duyệt. Đề xuất thông điệp cho lượt commit tài liệu sau nghiệm thu là `docs(p4): draft pricing and order contract for W13`.

**Kết luận 03.01.** Hoàn thành phân tích và đã nghiệm thu, D01–D13 được duyệt với giới hạn nêu ở 03.02–03.05. Checkpoint chính thức **23/71 (32,39%)**, giai đoạn 3 **1/7**. Lượt phân tích 03.01 không stage, commit, deploy hoặc chạy PostgreSQL.

## O. 03.02 · Engine pricing và validation

Baseline 03.01 tại `3cf56de`. D01–D04 và D11 đã được duyệt. Giữ engine P1, giá theo chi nhánh, cấu trúc lựa chọn, lỗi món hết hàng, thứ tự áp trần → làm tròn → kẹp và chặn ID trùng. Sửa điều kiện nhóm bắt buộc thành kiểm thiếu lựa chọn. Đọc BIGINT dạng text trong loader, tính BigInt cục bộ rồi chuyển JSON number trong miền an toàn. Validator kiểm object, một alias, ID/số lượng, ghi chú và bỏ toàn bộ trường giá/ngữ cảnh do client khai báo. Ca 22% đã khớp oracle từ đầu vào `9007199254740909`, giảm `1981583836042000`. Liên quan F01–F04, F13 và KT-01–03/05. [Pricing](../../../backend/src/services/pricing.js) · [Validator](../../../backend/src/utils/orderInput.js)

`node --check` đạt cả bốn file trong bước. Mỗi suite chạy tiến trình riêng, sáu cờ SQL bằng 0. Pricing cũ 36 PASS, pricing/validation mới 12 PASS, voucher mock 22 PASS, không FAIL/SKIP. Không sửa expectation cũ. Unit kiểm cả bốn tổ hợp, giá 0, giá giả, nhiều dòng, trùng lựa chọn và giới hạn, chưa dùng HTTP create hoặc PostgreSQL thật.

```text
MANIFEST 09ca455b768cbf503e9fd9904f40a3f2da0a7117006e5ef180284ba46e7655ae 69
0673b9e4551bd482bf4d78eec92df3fcaa6c0093d554994eb8f4ee3af139de50 backend/src/services/pricing.js
1250d5d6809291b27d066454b71aad21486e0fd851318ea8435bbc40f51a7fa7 backend/src/services/pricingService.js
01c2ae052b98530e2d4fb8afd1ecf6c550022e9d94231ffd92f774877933a2b0 backend/src/utils/orderInput.js
8bb8f7c3b0183ca140e9c6d8ff0305befc03966b165ebb74ac3ed5bc455b901d backend/test/order-pricing.test.js
```

## P. 03.03 · Quote và kiểm tra voucher

Baseline là manifest cuối 03.02. Áp D03–D05 tại hai endpoint công khai. Quote giữ DTO, kiểm mã giữ §9.7, trim giữ hoa/thường, sáu lỗi mã vẫn trả 200 với `loi`. Lỗi bàn/giỏ giữ envelope và status. Parser chuẩn hóa 400/413/415 tại đúng route; mount quote trước parser chung, giữ phần đọc/trạng thái/hủy đơn và bốn route voucher quản trị. `quoteService` giữ engine chung, chuyển ID bàn/chi nhánh từ text đã kiểm. Không tra ca, giữ lượt hoặc ghi DB. Liên quan F04–F06, F13, KT-01–03. [Quote](../../../backend/src/controllers/orderController.js#L146) · [Kiểm mã](../../../backend/src/controllers/voucherController.js)

Kết quả theo suite gồm pricing 36, order-pricing 12, vouchers 22, order-quote HTTP mock 13, core 9, products-rbac 31 và shifts-open 82 PASS, không FAIL/SKIP. Syntax đạt chín file. Suite mới đối chiếu thật cấu trúc DTO và oracle 72.000 đồng, thêm giá giả giữ kết quả, kiểm giá 0, sáu lỗi mã, JSON lỗi, 413/415 và mọi query đều SELECT ngoài transaction. Validator của 03.02 chỉ bổ sung parser HTTP cục bộ, 12 unit được kiểm lại.

```text
MANIFEST 5d4007ddd839375d87ddb6c2ee691054271f9be4aa166483cbbaf57622742332 71
6b7c4f8e7402fd66fb5d35bc0ca2e2fd4497a5c942c5801f84eebd620a350273 backend/src/app.js
8085dc871311df18f8e7f3b2e715862c2bfa862423c133db14a1e2a2226db3c0 backend/src/controllers/orderController.js
d17018790ac6620642c04d3539d96bf2336db2c5041a0a60bfcd3db2c2bc1f08 backend/src/controllers/voucherController.js
b02bba62830dc5758ea198be3de9d9870b40664765f7a988b4ed6881595e20ff backend/src/routes/orders.js
8603cdc7c93b412809b48c3db2072d132ab1abfc4d2241ae1cee4ea64027d62f backend/src/routes/vouchers.js
c9a26a16788516edf737f505d941a2ba659c1a4998eb5c8fec0e758cf801dd39 backend/src/services/quoteService.js
36942e1e92f37a2df6302c2b419d1fc9c2f883565ced9ced94737b23d77688f4 backend/src/utils/orderInput.js
87a8132021a17efe7fba19f0f969e21cab304189b260f280fb65fdb7f177ca4a backend/test/order-quote.test.js
c4f7a8fe8392ee9bb9cbe91a74866d981eaedb37744eff1ebbe55410b7b7725f backend/test/support/orderHttpMock.js
```

## Q. 03.04 · Tạo đơn, snapshot và idempotency

Baseline là manifest cuối 03.03. Sửa đúng handler và route POST create theo D03–D10/D13. Guard header và quyền chạy trước parser ở riêng POST create, chỉ guest và KHACH. Chuẩn hóa UUID và payload, payment mặc định khi thiếu, principal từ auth. Giữ UUID/unique, transaction, header/detail/option/topping/log và sáu trường response của P1. DTO tiền/ID kiểm trước COMMIT. Mọi điểm đọc lại dùng một comparator so principal, bàn/chi nhánh, voucher, payment, ghi chú và đa tập dòng với hai tập lựa chọn riêng. Nếu thấy mất dữ liệu snapshot thì 409 chung. Giữ nguyên giới hạn FK SET NULL ở mục G. Liên quan F07/F08/F10/F12/F13, KT-01–05. [Create](../../../backend/src/controllers/orderController.js) · [Comparator](../../../backend/src/services/orderReplay.js) · [HTTP mock](../../../backend/test/order-create.test.js)

Trước sửa, lookup sau bàn/ca nên retry sau đóng ca có thể 409 và UUID trùng có thể trả tóm tắt khác ngữ cảnh. Sau sửa, lookup trước điều kiện vận hành và kiểm lại sau khóa ca, lỗi vận hành và unique UUID đã rollback. Cùng intent 200 với trạng thái/tổng đã lưu, intent khác 409 chỉ có error envelope. Test G01–G21 bao gồm hủy nhận HTTP tại cổng COMMIT giả lập và replay sau khi mock lưu đơn. Các race dùng gate theo thứ tự truy vấn, chưa mô phỏng của PostgreSQL bằng lock thật. QA 40 create, pricing 36, order-pricing 12, order-quote 13, vouchers 22, auth 8, state 17 và core 9 PASS. Syntax đạt năm file. Support của 03.03 mở rộng transaction mock, 13 ca quote đã chạy lại. Test cũ nguyên trạng.

```text
MANIFEST 1cb7db5acaa4ad252c65db45852bcef450250025a880499f694c08a212fc4537 73
ba72d10e0a855a317292597b5f725651b91f6274483b371c2e3c86d9981982ed backend/src/controllers/orderController.js
1aa4a0a2a02f8a05f457c1f6ed2476697139b790cb41b7fdc79b039fa4d664c7 backend/src/routes/orders.js
24228dda0007a2c75fa90cc365e4a20143c583d8d39d6802f0086d3d0dfb5afc backend/src/services/orderReplay.js
fb32e4688157496059ce8dd12df53af862bef0ca5618d39299b3555903cc7257 backend/test/order-create.test.js
601d5744cdc38c33fb35f6b01ae65775f77cd2361ec499c31fda3c1855323b9c backend/test/support/orderHttpMock.js
```

## R. 03.05 · Transaction, khóa và rollback

Baseline là manifest cuối 03.04. Create đặt `READ COMMITTED` trước truy vấn nghiệp vụ đầu tiên, giữ helper P1, khóa ca `FOR UPDATE`, snapshot và UPDATE voucher có điều kiện. Đọc voucher create yêu cầu PostgreSQL so `now() BETWEEN tu_luc AND den_luc` trong SELECT và nhận boolean, dùng cùng mốc transaction với UPDATE. Không qua JS Date ở hai cận create, giữ được độ phân giải của phép so TIMESTAMPTZ tại DB. Mốc khởi đầu đã qua kiểm có thể hoàn tất sau giờ hết hạn. Giá trị/trần/ngưỡng/phạm vi dùng cấu hình đọc ban đầu, cờ/thời hạn/lượt được kiểm cuối. Giữ 400 `MA_HET_LUOT` khi UPDATE trả 0 dòng. Quote/check giữ đồng hồ báo giá như trước. Liên quan D12, F07/F09/F11/F14 và KT-01/02/05. [Pricing service](../../../backend/src/services/pricingService.js) · [Transaction HTTP mock](../../../backend/test/order-transaction.test.js)

Test dùng app và transaction helper thật với client PostgreSQL mock. Cổng Promise điều phối hai HTTP request. Đạt bảy điểm fault, release và retry UUID sau rollback, kiểm không trả 201 khi COMMIT còn chờ. Ca lỗi trước COMMIT là mock từ chối lệnh trước khi áp dụng, helper tiếp tục gửi ROLLBACK. Thử cả bốn thứ tự create/chốt, điều kiện cuối voucher, lượt cuối và biên microsecond mô phỏng. Chưa quan sát row lock, PID hoặc kết quả PostgreSQL thật.

Lượt kiểm chéo đầu của 03.05 ghi 15 transaction PASS, create 39 PASS và 1 FAIL ở fixture đảo thứ tự. Wrapper đọc topping trong test đã bỏ rơi đối số phiên mock, dẫn đến predicate thời gian mock sai. Đã chuyển đúng đối số, giữ assertion. Chạy lại đạt transaction 15, create 40, quote 13, order-pricing 12, pricing 36, voucher 22, shifts-close 112, auth 8 và orderState 17 PASS, không FAIL/SKIP. Syntax đạt sáu file. Đây là lỗi fixture trước Double Verification Gate, không phải một lần sửa trong gate.

```text
MANIFEST 23ee35d7a4a3dccf3a8f103e1791c3db040d4b9524dd9610a756f04dc82cd361 74
bad10593b833b3bc289786c92ac1325e5dbe09840e6810c27275624f498eae7d backend/src/controllers/orderController.js
ded6c05f24561e186e1a1f1f1fff1a269e6f23540d30c720de3c3a7c1d68054f backend/src/services/pricing.js
6c1fdee14a642ad9878481491a033f5b0277d8d0a3f3f8d16cccf595788cbfb1 backend/src/services/pricingService.js
00a006df6a4b8323dd5426a97909aa9a39c272f0fd6e28693e761ecd778c82c2 backend/test/order-create.test.js
fe43ee37fbf20f57179e13f0b76ac7494476d2bee92793df6a4f730222de110a backend/test/order-transaction.test.js
36e6c48912eeaf3e36233ab0a5e2fb61bd641f986eb45168090cc7f7038f041b backend/test/support/orderHttpMock.js
```

## S. Double Verification Gate

**PASS.** Ứng viên duy nhất trên `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, Node `v24.11.1`, npm `11.6.2`, timezone `Asia/Saigon`. Cả sáu cờ `N36_{SHIFT,BRANCH,EMPLOYEE,PRODUCT,REPORT,VOUCHER}_SQL_TEST` đều bằng `0` ở mỗi vòng và không còn cờ SQL khác bật. Mỗi suite chạy một tiến trình mới theo thứ tự file, bằng `node --test --test-isolation=none --test-reporter=tap backend/test/<file>.test.js`. Syntax đạt trên các file mới/sửa và các file liên quan đã liệt kê trong manifest. Hai vòng chạy lần lượt, cùng lệnh và không chia sẻ listener, fixture hoặc require cache.

| Mốc | Manifest SHA-256 | File | Kết quả |
| --- | --- | ---: | --- |
| Trước vòng 1 | `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` | 81 | Ứng viên |
| Sau vòng 1, trước vòng 2 | Cùng SHA-256 | 81 | Khớp từng dòng file/hash |
| Sau vòng 2 | Cùng SHA-256 | 81 | Khớp từng dòng file/hash |

| File | PASS V1 | PASS V2 | FAIL V1 | FAIL V2 | SKIP V1 | SKIP V2 | Exit V1/V2 | Đối chiếu |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `auth.test.js` | 8 | 8 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `branches.integration.test.js` | 0 | 0 | 0 | 0 | 6 | 6 | 0/0 | Khớp |
| `branches.test.js` | 14 | 14 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `core.test.js` | 9 | 9 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `employees.integration.test.js` | 0 | 0 | 0 | 0 | 15 | 15 | 0/0 | Khớp |
| `employees.test.js` | 33 | 33 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `integrationDatabase.test.js` | 8 | 8 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `order-create.test.js` | 40 | 40 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `order-pricing.test.js` | 12 | 12 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `order-quote.test.js` | 13 | 13 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `orderState.test.js` | 17 | 17 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `order-transaction.test.js` | 15 | 15 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `pricing.test.js` | 36 | 36 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `products.integration.test.js` | 0 | 0 | 0 | 0 | 12 | 12 | 0/0 | Khớp |
| `products-rbac.test.js` | 31 | 31 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `reports.test.js` | 5 | 5 | 0 | 0 | 6 | 6 | 0/0 | Khớp |
| `shifts.integration.test.js` | 0 | 0 | 0 | 0 | 31 | 31 | 0/0 | Khớp |
| `shifts.test.js` | 44 | 44 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `shifts-close.test.js` | 112 | 112 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `shifts-history.test.js` | 102 | 102 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `shifts-open.test.js` | 82 | 82 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `testDatabase.test.js` | 22 | 22 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| `vouchers.integration.test.js` | 0 | 0 | 0 | 0 | 11 | 11 | 0/0 | Khớp |
| `vouchers.test.js` | 22 | 22 | 0 | 0 | 0 | 0 | 0/0 | Khớp |
| **Tổng** | **625** | **625** | **0** | **0** | **81** | **81** | **0/0 mọi file** | **PASS** |

So **706 danh tính test** theo file, tên đầy đủ khi có suite lồng và thứ tự trong file. Tập case, trạng thái, lý do SKIP trong TAP, phiên bản runtime và cờ khớp. Cả hai vòng có 0 cancelled và 0 todo. Tổng duration của các file theo TAP lần lượt **15,356 giây** và **15,821 giây**. 545 baseline PASS giữ nguyên, thêm **80** PASS gồm pricing/validation 12, quote 13, create 40 và transaction 15. Kết quả là **625 test riêng biệt PASS**, không cộng hai lượt. 81 SQL opt-out giữ nguyên. 64 SQL PASS của 02.07 là lịch sử trước thay đổi này. Không có lỗi hoặc sửa ứng viên sau khi bắt đầu gate, **0/2 lượt sửa**, không có cặp kiểm thử bị mất hiệu lực. Lỗi fixture trước gate ở mục R được giữ trong evidence.

<details>
<summary>Manifest ứng viên, 81 file</summary>

```text
MANIFEST a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866 81
a18081ffee4dd9accb4e4f97c2bd8875d384a467a0a7ee3e701fcb17f7715bf8 .gitignore
e1e057065e6c53635395ec10507a6ca6c23dc470b15c16375a3c0951c775a12f admin-android/.gitignore
16d6d881dd88c3c7bc754202757b0c40ad0812ecbc37d01087dc7cb125a81b02 backend/.env.example
e979865273d929b648616fbba4c65bf01484c476ffa28e5782fe6e957ad29007 backend/.gitignore
6576924f84738c7a4aa1016b5244d1f34f10b52a2f571f24050d5c5d5e1959ab backend/db/schema.sql
865a07a156d29ffe8f5024cab1320e06592be6a07e2093dc7427baa5eec670b6 backend/db/seed.sql
ea17e4784f3c1421b3bbb148986f5993db6cc2a2a08c0f1dbb71f99ee7d9f78c backend/package.json
8e2a003b7cd0de0a66422fcd1fdbdee4207bf2d1e8e765bc513922ca1f2d79d3 backend/package-lock.json
6b7c4f8e7402fd66fb5d35bc0ca2e2fd4497a5c942c5801f84eebd620a350273 backend/src/app.js
5d147927e37039dc5efd080ef88ce1e945cf80a13fb74dd29e75f1648e58275c backend/src/controllers/authController.js
5faa4a18eac59f2938ec751cc53fe89277c2e8f487fd7f865f7555d3b7621fd7 backend/src/controllers/branchController.js
3d06638d373b861395818339dfb43cf9d7da572ff3db96af7b0155c1d94c3b63 backend/src/controllers/caLamController.js
dd3d7f892bfe7f7459fd711b569bb4c226461ea2064a7eaf486281ed500b2fce backend/src/controllers/employeeController.js
e87c961ced229273324f362407e96c143c03ae5bdfbbe6e471d9ba6c8a995558 backend/src/controllers/healthController.js
270e0bb377a83c17419edf83638ba54600402a8c7218b7cd94763e3a57e5d1ad backend/src/controllers/menuController.js
bad10593b833b3bc289786c92ac1325e5dbe09840e6810c27275624f498eae7d backend/src/controllers/orderController.js
b1138ef0c0dfc8ab7a36a4960bb850bd09318e68cf574bb1f338687e9ca8cb00 backend/src/controllers/productBoardController.js
783d3987eaa34178583a67edc0e013dad361e3a73cb86cd0366a31d9e52bde9c backend/src/controllers/productController.js
9cde2b267caf71de7e8ecb581a0eb8d3aea316301551d3bfe947d3a4af2f6b59 backend/src/controllers/reportController.js
285e07e4f3cdca751c2049bdc8b05c1eff7399cb0a429345f40e030dd6a1a0e2 backend/src/controllers/reviewController.js
85dcf365b3001be9fff358e75a54c3e5ce2ef7231be7a4441b7bfbef700da74c backend/src/controllers/voucherAdminController.js
d17018790ac6620642c04d3539d96bf2336db2c5041a0a60bfcd3db2c2bc1f08 backend/src/controllers/voucherController.js
c243ac2ac24abfa74aa75080e6cebd544a5b7582297c79214592ecdb4a83c4f2 backend/src/db.js
e832be5d4af26d336761fdf7c3fe3aafb0fe38ba246b289829c04baeee9ac489 backend/src/index.js
598e517ba57faa44cccbea23425904a9927e31688036a7830b763947d54141b8 backend/src/middleware/auth.js
28f6d7a2cebc56cb527bf51b18a331965f65d60102e054a505c20e08e6b30ec9 backend/src/middleware/errorHandler.js
6f9c0f01258b496f62a81e7c0e8248e0dfcf0af556552cfa92003cbf1fa6539c backend/src/routes/auth.js
e0c1c5677cf390ea92b1e4cfa07c8022a3df4b8eccad26fff8fca2a541901147 backend/src/routes/ban.js
3eec117cc8a79d7fcf0b34387022ccb5d1c870dec4eb90ecfa3862e9b783dda3 backend/src/routes/boards.js
2eb4c5bfc3b0d53ca5553f9189ccd4f64f242ba81987d6e50463d1dc9229cb35 backend/src/routes/branches.js
c6ec2d5302d5edf4cb145591eb35b8a2eb6b23c4361877e2501b428846b995cb backend/src/routes/caLam.js
9d525e8a2c27bf8d192ee4f4afcf59a220706f907e573e4938c9368e4aaf8bd6 backend/src/routes/employees.js
0ec75763b2f80ef28a0a6da042427260454580d6dd7dbcb0fe0fbee95acfacff backend/src/routes/guest.js
66df560d1fe9251cb48a409561d5dcd4470406bee8c4db5a56d27d009e5eb831 backend/src/routes/health.js
30d4e3b4507f32d0527324d20c80928d91c02f4eee9eb8c4fedf308708b01c05 backend/src/routes/menu.js
1aa4a0a2a02f8a05f457c1f6ed2476697139b790cb41b7fdc79b039fa4d664c7 backend/src/routes/orders.js
26c86fd4721e5e00b43c1ff9a5e4f64bffb8724cf7529280d1bc0563a3312de6 backend/src/routes/products.js
d89dbb6c9efcc434120081ca6843fefbd4c1ebe2db0776a9d1ffd32d12a811d6 backend/src/routes/reports.js
d358c69bc0002fcbfeb04a525bbc547086b6a9ab49a5ece2d4a8a62a46e47a0d backend/src/routes/thuc-don.js
8603cdc7c93b412809b48c3db2072d132ab1abfc4d2241ae1cee4ea64027d62f backend/src/routes/vouchers.js
24228dda0007a2c75fa90cc365e4a20143c583d8d39d6802f0086d3d0dfb5afc backend/src/services/orderReplay.js
bbc8b16fe546699ce1020504b8f3901e8912010de63bcedd96160be6d5e45bed backend/src/services/orderState.js
ded6c05f24561e186e1a1f1f1fff1a269e6f23540d30c720de3c3a7c1d68054f backend/src/services/pricing.js
6c1fdee14a642ad9878481491a033f5b0277d8d0a3f3f8d16cccf595788cbfb1 backend/src/services/pricingService.js
c9a26a16788516edf737f505d941a2ba659c1a4998eb5c8fec0e758cf801dd39 backend/src/services/quoteService.js
b846779995d498815cee030487876f361c9e121146586abd5d8f4810ba518a9f backend/src/utils/AppError.js
e0ae3c1760175312e633c173a7f8e65b171d4b0c3a781d24b7e36ab275caa9cd backend/src/utils/asyncHandler.js
36942e1e92f37a2df6302c2b419d1fc9c2f883565ced9ced94737b23d77688f4 backend/src/utils/orderInput.js
1b2c147ec8fd224825f5def24637227e068c4cc8635ca2165ed3504a5e582acd backend/test/auth.test.js
c3faa8cd926fd622f327b3300adf1d049a01f3112d2d06fec045667115f7db53 backend/test/branches.integration.test.js
4421547e16af5210941bf299b998f61bc788e6e5b38a6d640a48d529b83d2d1a backend/test/branches.test.js
b0f01c40ec87dec4d429a7584384aee3940a2c774ee1723b444bd4dac027952b backend/test/core.test.js
32bcbec86b3495e8fcfb1b181e0de2ec034869eb3d083b504f12d98afb7d1404 backend/test/employees.integration.test.js
bd4c31de1771cb7b1dca762c32d9a5dc1c53f31417b95124af985ad0ab8fd15d backend/test/employees.test.js
fa60ac1226d32d5eebd34e87541089e3429a178b04a9911ddabb282154c14bb8 backend/test/integrationDatabase.test.js
00a006df6a4b8323dd5426a97909aa9a39c272f0fd6e28693e761ecd778c82c2 backend/test/order-create.test.js
8bb8f7c3b0183ca140e9c6d8ff0305befc03966b165ebb74ac3ed5bc455b901d backend/test/order-pricing.test.js
87a8132021a17efe7fba19f0f969e21cab304189b260f280fb65fdb7f177ca4a backend/test/order-quote.test.js
e6be3d95dc2e9bf6cd9887ed7413da664ec48273296a973845bd671c3bd09e9c backend/test/orderState.test.js
fe43ee37fbf20f57179e13f0b76ac7494476d2bee92793df6a4f730222de110a backend/test/order-transaction.test.js
43ba925e5328051ec1225a32765c5c0aa1e0a0857c0e732453b51d414cbc261e backend/test/pricing.test.js
f3acf787dc1f10ea801a8d11bb775612ded5914869f59ec6176feec43cb94ccc backend/test/products.integration.test.js
9ae48fd81d7e2b286a4edf15455e70df2451803e8eb327969c2e28862e10abb9 backend/test/products-rbac.test.js
62468a834b238e4766e6e065f58b3556e3ac1d4e7b305fcbbbc534e1af7e0441 backend/test/reports.test.js
f4ba0b83362ad89674794e61e94b777fe7979a26dbcdc0540f1e3821a3a90918 backend/test/shifts.integration.test.js
927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3 backend/test/shifts.test.js
24d0f6d4d7fab3138bf3b51847133fed4420105cf9380f2149a05ec593b3434f backend/test/shifts-close.test.js
59ae856209e44382aa25ad52202d5420ca9dc0a5efa1f6d92b3094481ad90607 backend/test/shifts-history.test.js
17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e backend/test/shifts-open.test.js
90c1c73f6e769f35fe2d97640ae36e845cf99183dabf2cb463358aa037270640 backend/test/support/employeeIntegration.js
b6898448e6f1f7afeb1ecc8c3ffabe1444905c2ca3cfe12de60f29354733ca64 backend/test/support/integrationDatabase.js
36e6c48912eeaf3e36233ab0a5e2fb61bd641f986eb45168090cc7f7038f041b backend/test/support/orderHttpMock.js
beab18115b8e8746cb03328a53dbdd3ac895852a86a93148a9481ab7122f69d6 backend/test/support/productIntegration.js
4ab7e79609823046ff557977383de8f0d2a8b510b5de79b86db1e3c55acf5297 backend/test/support/shiftIntegration.js
c209c667328d8f7406ce406a2a5dbcc6fdfbc5897302effae68ca6d38507d5f4 backend/test/support/testDatabase.js
75fea15399f51b9d0201c050881fed9df69765d983ad04825d1d549ff696e46e backend/test/testDatabase.test.js
b80f354aa1eb290607757526f04e4ab669c8b6ec85f955050c69c2fcf492b1e2 backend/test/vouchers.integration.test.js
67ece92d82f23ac9b1fe8e5f6419cd4d9cf7630d22150699b467fc5c1f285c61 backend/test/vouchers.test.js
0581d23086f7283dc97d2d5bde4f60724f8115f67baa76949596790ab9800dd7 client-flutter/.gitignore
c9af75dbc2c8aa867476a09426c80b178c4aeed8b9393ae48503eedfa3273d71 client-flutter/android/.gitignore
f872e8cfaf6ffea1b57bf6b0718216ae4928000ffe211596cc84415a3855cb8b render.yaml
```

</details>

<details>
<summary>Đối chiếu 706 test case, trạng thái vòng 1/vòng 2</summary>

Tất cả SKIP là opt-out của các suite SQL đã nêu. Khi TAP có lý do riêng, ghi ở cuối dòng. Thứ tự nhận diện trong mỗi file đứng trước trạng thái.

```text
auth.test.js 001 PASS/PASS GET /api/auth/toi thieu token -> 401 UNAUTHORIZED
auth.test.js 002 PASS/PASS GET /api/auth/toi token sai -> 401 UNAUTHORIZED
auth.test.js 003 PASS/PASS KHACH goi API chi danh cho quan ly -> 403 FORBIDDEN
auth.test.js 004 PASS/PASS GET /api/auth/toi khong tra mat_khau_hash
auth.test.js 005 PASS/PASS dang-ky thieu ho_ten -> 400
auth.test.js 006 PASS/PASS dang-ky sdt sai dinh dang -> 400
auth.test.js 007 PASS/PASS dang-ky mat khau ngan -> 400
auth.test.js 008 PASS/PASS dang-nhap thieu mat khau -> 401 SAI_THONG_TIN
branches.integration.test.js 001 SKIP/SKIP CN-SQL-01 · Chủ chuỗi và oracle SQL độc lập [SKIP: Chỉ chạy khi N36_BRANCH_SQL_TEST=1]
branches.integration.test.js 002 SKIP/SKIP CN-SQL-02 · Quản lý A chỉ thấy A, kể cả khi query chi nhánh B hoặc trạng thái [SKIP: Chỉ chạy khi N36_BRANCH_SQL_TEST=1]
branches.integration.test.js 003 SKIP/SKIP CN-SQL-03 · JWT cũ chỉ thấy B sau khi điều chuyển fixture bằng SQL [SKIP: Chỉ chạy khi N36_BRANCH_SQL_TEST=1]
branches.integration.test.js 004 SKIP/SKIP CN-SQL-04 · Chi nhánh tạm nghỉ, giờ thập phân và SĐT nullable [SKIP: Chỉ chạy khi N36_BRANCH_SQL_TEST=1]
branches.integration.test.js 005 SKIP/SKIP CN-SQL-05 · RBAC, JWT cũ sau khóa và tài khoản không tồn tại [SKIP: Chỉ chạy khi N36_BRANCH_SQL_TEST=1]
branches.integration.test.js 006 SKIP/SKIP CN-SQL-06 · Route bàn cũ khớp SQL, trả rỗng và giữ quyền theo chi nhánh [SKIP: Chỉ chạy khi N36_BRANCH_SQL_TEST=1]
branches.test.js 001 PASS/PASS CN-01 · Chủ chuỗi xem toàn bộ chi nhánh
branches.test.js 002 PASS/PASS CN-02 · Quản lý chỉ thấy chi nhánh hiện tại
branches.test.js 003 PASS/PASS CN-03 · Query chi nhánh khác không thay đổi phạm vi của quản lý
branches.test.js 004 PASS/PASS CN-04 · JWT gán chi nhánh cũ vẫn dùng chi nhánh hiện tại từ DB
branches.test.js 005 PASS/PASS CN-05 · Khách nhận 403 FORBIDDEN
branches.test.js 006 PASS/PASS CN-06 · Thiếu token nhận 401 UNAUTHORIZED
branches.test.js 007 PASS/PASS CN-07 · Token sai nhận 401 UNAUTHORIZED
branches.test.js 008 PASS/PASS CN-08 · Token hết hạn nhận 401 UNAUTHORIZED
branches.test.js 009 PASS/PASS CN-09 · Tài khoản bị khóa nhận 403 TAI_KHOAN_BI_KHOA
branches.test.js 010 PASS/PASS CN-10 · Chi nhánh tạm nghỉ vẫn được trả trong đúng phạm vi
branches.test.js 011 PASS/PASS CN-11 · Response chỉ có tám trường, đúng kiểu và ID tăng dần
branches.test.js 012 PASS/PASS CN-12 · Danh sách rỗng trả 200 với mảng trực tiếp
branches.test.js 013 PASS/PASS CN-13 · Lỗi database trả 500 INTERNAL với envelope an toàn
branches.test.js 014 PASS/PASS CN-14 · Quản lý thiếu ngữ cảnh chi nhánh hợp lệ bị từ chối trước truy vấn
core.test.js 001 PASS/PASS AppError giu status, code, message
core.test.js 002 PASS/PASS asyncHandler chuyen loi bi reject sang next
core.test.js 003 PASS/PASS errorHandler tra dung dinh dang {error:{code,message}}
core.test.js 004 PASS/PASS errorHandler map loi PostgreSQL
core.test.js 005 PASS/PASS errorHandler khong lo stack voi loi la
core.test.js 006 PASS/PASS kiemTraChiNhanh: QUAN_LY bi chan khi khac chi nhanh
core.test.js 007 PASS/PASS kiemTraChiNhanh: CHU_CHUOI di qua moi chi nhanh
core.test.js 008 PASS/PASS lamTronNghin lam tron xuong boi so 1.000d
core.test.js 009 PASS/PASS kyToken dung payload {sub, vai_tro, chi_nhanh_id} va han 12 gio
employees.integration.test.js 001 SKIP/SKIP GET / danh sách khớp oracle SQL độc lập, ca đóng xuyên chi nhánh và ca mở bị loại [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 002 SKIP/SKIP POST / lưu giá trị server, bcrypt 10, đăng nhập fixture, email null và phân biệt hoa thường [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 003 SKIP/SKIP POST / trùng SĐT-email trên toàn bảng và lỗi chi nhánh không tạo tài khoản [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 004 SKIP/SKIP PATCH hồ sơ / từng trường, email null, điều chuyển và giữ nguyên hash, vai trò, lịch sử [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 005 SKIP/SKIP PATCH hồ sơ / ca mở ở chi nhánh cũ, chi nhánh hiện tại tạm nghỉ và rollback lỗi chi nhánh [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 006 SKIP/SKIP PATCH hồ sơ / lỗi unique rollback nhiều trường và hai PATCH từ chối ID ngoài phạm vi [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 007 SKIP/SKIP PATCH khóa/mở / đăng nhập, JWT cũ, trạng thái lặp, tài khoản khác và ca mở [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 008 SKIP/SKIP POST đồng thời / SDT duy nhất trả đúng một 201 và một 409 [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 009 SKIP/SKIP POST đồng thời / EMAIL duy nhất trả đúng một 201 và một 409 [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 010 SKIP/SKIP PATCH đồng thời / quan sát hai phiên chờ khóa và giữ cả hai trường [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 011 SKIP/SKIP Giao thức P1 mô phỏng / PATCH khóa chờ ca commit [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 012 SKIP/SKIP Giao thức P1 mô phỏng / PATCH điều chuyển chờ ca commit [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 013 SKIP/SKIP Giao thức P1 mô phỏng / PATCH điều chuyển chờ ca rollback [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 014 SKIP/SKIP FOR SHARE / chi nhánh commit tạm nghỉ trước, POST chờ rồi từ chối [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.integration.test.js 015 SKIP/SKIP FOR SHARE / POST giữ khóa trước, UPDATE trạng thái chờ POST commit [SKIP: Chỉ chạy khi N36_EMPLOYEE_SQL_TEST=1]
employees.test.js 001 PASS/PASS GET chỉ trả quản lý theo ID giảm dần, cả tài khoản bị khóa và chi nhánh tạm nghỉ
employees.test.js 002 PASS/PASS GET không có quản lý trả trực tiếp mảng rỗng
employees.test.js 003 PASS/PASS GET và POST từ chối token thiếu, sai, hết hạn hoặc không còn tài khoản
employees.test.js 004 PASS/PASS GET và POST từ chối quản lý, khách và chủ chuỗi bị khóa
employees.test.js 005 PASS/PASS POST trả 201 với đúng 10 trường, băm cost 10 và giữ nguyên nội dung mật khẩu
employees.test.js 006 PASS/PASS POST lưu email null, trim email hợp lệ và giữ cách viết hoa/thường
employees.test.js 007 PASS/PASS POST nhận Unicode ở giới hạn độ dài tên và giới hạn 72 byte mật khẩu
employees.test.js 008 PASS/PASS POST từ chối body thiếu, không phải object hoặc thiếu trường bắt buộc
employees.test.js 009 PASS/PASS POST từ chối kiểu hoặc giá trị không hợp lệ của ho_ten
employees.test.js 010 PASS/PASS POST từ chối kiểu hoặc giá trị không hợp lệ của sdt
employees.test.js 011 PASS/PASS POST từ chối kiểu hoặc giá trị không hợp lệ của email
employees.test.js 012 PASS/PASS POST từ chối kiểu hoặc giá trị không hợp lệ của mat_khau
employees.test.js 013 PASS/PASS POST từ chối kiểu hoặc giá trị không hợp lệ của chi_nhanh_id
employees.test.js 014 PASS/PASS POST từ chối trường ngoài whitelist
employees.test.js 015 PASS/PASS POST ánh xạ unique constraint SĐT của khách và email của chủ chuỗi
employees.test.js 016 PASS/PASS POST phân biệt chi nhánh không tồn tại với chi nhánh tạm nghỉ, không INSERT
employees.test.js 017 PASS/PASS POST kiểm tra token và quyền trước khi đọc JSON sai cú pháp
employees.test.js 018 PASS/PASS POST chuẩn hóa lỗi body quá lớn, charset và encoding không được hỗ trợ
employees.test.js 019 PASS/PASS POST giữ raw body, mật khẩu, token và lỗi ghi gốc ngoài response và logger
employees.test.js 020 PASS/PASS Cả hai PATCH kiểm tra JWT và quyền trước khi parse JSON sai cú pháp
employees.test.js 021 PASS/PASS Cả hai PATCH trả 400 cho ID sai định dạng hoặc vượt safe integer
employees.test.js 022 PASS/PASS Cả hai PATCH trả 404 cho ID không tồn tại hoặc thuộc vai trò ngoài phạm vi
employees.test.js 023 PASS/PASS PATCH cập nhật từ chối body sai kiểu, rỗng, trường không được phép và giá trị sai
employees.test.js 024 PASS/PASS PATCH cập nhật từng trường giữ các trường còn lại và cho sửa hồ sơ khi đang mở ca
employees.test.js 025 PASS/PASS PATCH nhiều trường và điều chuyển giữ nguyên lịch sử ca xuyên chi nhánh
employees.test.js 026 PASS/PASS PATCH gửi lại chi nhánh hiện tại không kiểm tra điều chuyển dù tạm nghỉ hoặc có ca mở
employees.test.js 027 PASS/PASS PATCH điều chuyển đến chi nhánh thiếu hoặc tạm nghỉ rollback cả tên được gửi kèm
employees.test.js 028 PASS/PASS PATCH từ chối điều chuyển khi nhân viên có ca mở ở chi nhánh khác
employees.test.js 029 PASS/PASS PATCH ánh xạ unique constraint và rollback toàn bộ cập nhật
employees.test.js 030 PASS/PASS PATCH rollback cả UPDATE khi truy vấn response thất bại
employees.test.js 031 PASS/PASS PATCH khóa/mở từ chối body sai hoặc giá trị không phải boolean JSON
employees.test.js 032 PASS/PASS PATCH khóa/mở nhận trạng thái tường minh, gửi lặp không đảo cờ và JWT cũ hoạt động lại sau mở
employees.test.js 033 PASS/PASS PATCH từ chối khóa khi có ca mở kể cả nếu đã khóa, nhưng cho mở khóa
integrationDatabase.test.js 001 PASS/PASS Adapter thay module db trước khi import và giữ parser số
integrationDatabase.test.js 002 PASS/PASS Adapter từ chối cài khi db đã nằm trong cache
integrationDatabase.test.js 003 PASS/PASS pool.query và truyVan lấy client riêng qua guard và đóng cả hai
integrationDatabase.test.js 004 PASS/PASS Giao dịch BEGIN và COMMIT trên cùng client đã xác minh
integrationDatabase.test.js 005 PASS/PASS Giao dịch lỗi ROLLBACK trên cùng client rồi đóng và ném lại lỗi
integrationDatabase.test.js 006 PASS/PASS Giao dịch COMMIT lỗi vẫn thử ROLLBACK và đóng client
integrationDatabase.test.js 007 PASS/PASS Truy vấn lỗi vẫn đóng client
integrationDatabase.test.js 008 PASS/PASS Guard từ chối thì adapter không chạy callback hoặc fallback
order-create.test.js 001 PASS/PASS 03.04 G01 fresh UUID returns 201 and ignores price fields in each persisted snapshot
order-create.test.js 002 PASS/PASS 03.04 G02 same intent, normalized notes and UUID
order-create.test.js 003 PASS/PASS 03.04 G03 different board
order-create.test.js 004 PASS/PASS 03.04 G04 different branch binding
order-create.test.js 005 PASS/PASS 03.04 G05 different item or quantity
order-create.test.js 006 PASS/PASS 03.04 G06 different option and topping
order-create.test.js 007 PASS/PASS 03.04 G07 different note
order-create.test.js 008 PASS/PASS 03.04 G08 different voucher case
order-create.test.js 009 PASS/PASS 03.04 G09 different payment
order-create.test.js 010 PASS/PASS 03.04 G10 different authenticated customer
order-create.test.js 011 PASS/PASS 03.04 G11 guest to authenticated customer
order-create.test.js 012 PASS/PASS 03.04 G12 customer to guest
order-create.test.js 013 PASS/PASS 03.04 G13 closed shift
order-create.test.js 014 PASS/PASS 03.04 G14 disabled board and inactive branch
order-create.test.js 015 PASS/PASS 03.04 G15 sold-out item and changed price
order-create.test.js 016 PASS/PASS 03.04 G16 disabled expired and depleted voucher
order-create.test.js 017 PASS/PASS 03.04 G17 latest order status
order-create.test.js 018 PASS/PASS 03.04 comparator accepts reordered rows and selections but preserves duplicate row counts
order-create.test.js 019 PASS/PASS 03.04 comparator checks item, option, topping and root note independently
order-create.test.js 020 PASS/PASS 03.04 missing legacy snapshot or a lost voucher link fails closed
order-create.test.js 021 PASS/PASS 03.04 G18 same UUID while waiting for shift
order-create.test.js 022 PASS/PASS 03.04 G19 same UUID different intent while waiting for shift
order-create.test.js 023 PASS/PASS 03.04 G18 UUID constraint winner on post-rollback lookup
order-create.test.js 024 PASS/PASS 03.04 G19 UUID constraint winner with mismatched intent
order-create.test.js 025 PASS/PASS 03.04 G18 winner visible when the locked shift is no longer open
order-create.test.js 026 PASS/PASS 03.04 G20 replay after a confirmed rollback creates exactly one order
order-create.test.js 027 PASS/PASS 03.04 G21 lost HTTP response with stored commit replays the original UUID
order-create.test.js 028 PASS/PASS 03.04 missing current shift with no matching UUID retains operational error
order-create.test.js 029 PASS/PASS 03.04 non-UUID unique constraint is not routed through replay fallback
order-create.test.js 030 PASS/PASS 03.04 customer identity comes from JWT and transfer enum is stored
order-create.test.js 031 PASS/PASS 03.04 auth rejects manager before UUID lookup
order-create.test.js 032 PASS/PASS 03.04 auth rejects owner before UUID lookup
order-create.test.js 033 PASS/PASS 03.04 auth rejects locked customer before UUID lookup
order-create.test.js 034 PASS/PASS 03.04 auth rejects missing customer before UUID lookup
order-create.test.js 035 PASS/PASS 03.04 auth rejects expired JWT before UUID lookup
order-create.test.js 036 PASS/PASS 03.04 auth rejects wrong JWT before UUID lookup
order-create.test.js 037 PASS/PASS 03.04 auth rejects wrong Authorization scheme before UUID lookup
order-create.test.js 038 PASS/PASS 03.04 auth rejects empty Authorization before UUID lookup
order-create.test.js 039 PASS/PASS 03.04 auth rejects empty Bearer before UUID lookup
order-create.test.js 040 PASS/PASS 03.04 create validates malformed input before UUID lookup
order-pricing.test.js 001 PASS/PASS 03.02 required=false, multiple=false
order-pricing.test.js 002 PASS/PASS 03.02 required=true, multiple=false
order-pricing.test.js 003 PASS/PASS 03.02 required=false, multiple=true
order-pricing.test.js 004 PASS/PASS 03.02 required=true, multiple=true
order-pricing.test.js 005 PASS/PASS 03.02 accepts one alias, projects choices and ignores false prices at both levels
order-pricing.test.js 006 PASS/PASS 03.02 rejects malformed root, empty cart, malformed rows and simultaneous aliases
order-pricing.test.js 007 PASS/PASS 03.02 IDs and quantities require JSON safe integers
order-pricing.test.js 008 PASS/PASS 03.02 option and topping arrays reject coercion, nesting and repeats
order-pricing.test.js 009 PASS/PASS 03.02 note is trimmed and counted in PostgreSQL characters
order-pricing.test.js 010 PASS/PASS 03.02 price zero and multiple lines of the same item preserve quantity and options
order-pricing.test.js 011 PASS/PASS 03.02 discounts preserve exact integer math, cap, rounding and clamp order
order-pricing.test.js 012 PASS/PASS 03.02 rejects unsafe price text, line multiplication and cart addition
order-quote.test.js 001 PASS/PASS 03.03 quote DTO and price oracle, ignores prices and accepts public request
order-quote.test.js 002 PASS/PASS 03.03 free item is valid and a blank optional voucher creates no lookup
order-quote.test.js 003 PASS/PASS 03.03 voucher check eligible, public and read-only
order-quote.test.js 004 PASS/PASS 03.03 voucher check missing or different case, public and read-only
order-quote.test.js 005 PASS/PASS 03.03 voucher check disabled, public and read-only
order-quote.test.js 006 PASS/PASS 03.03 voucher check expired, public and read-only
order-quote.test.js 007 PASS/PASS 03.03 voucher check depleted, public and read-only
order-quote.test.js 008 PASS/PASS 03.03 voucher check under minimum, public and read-only
order-quote.test.js 009 PASS/PASS 03.03 voucher check wrong branch, public and read-only
order-quote.test.js 010 PASS/PASS 03.03 /api/don-hang/tam-tinh preserves business errors for invalid board and cart
order-quote.test.js 011 PASS/PASS 03.03 /api/don-hang/tam-tinh local parser returns 400, 413 and 415 without DB queries
order-quote.test.js 012 PASS/PASS 03.03 /api/ma-giam-gia/kiem-tra preserves business errors for invalid board and cart
order-quote.test.js 013 PASS/PASS 03.03 /api/ma-giam-gia/kiem-tra local parser returns 400, 413 and 415 without DB queries
orderState.test.js 001 PASS/PASS QL cung chi nhanh: CHO_PHA -> DANG_PHA hop le
orderState.test.js 002 PASS/PASS QL cung chi nhanh: DANG_PHA -> HOAN_TAT hop le
orderState.test.js 003 PASS/PASS nhay coc CHO_PHA -> HOAN_TAT: 400 TRANSITION_KHONG_HOP_LE
orderState.test.js 004 PASS/PASS DANG_PHA -> DANG_PHA: 400 TRANSITION_KHONG_HOP_LE
orderState.test.js 005 PASS/PASS don da HOAN_TAT: 409 DON_DA_KET_THUC
orderState.test.js 006 PASS/PASS don da HUY: 409 DON_DA_KET_THUC
orderState.test.js 007 PASS/PASS QUAN_LY chi nhanh khac: 403 FORBIDDEN
orderState.test.js 008 PASS/PASS CHU_CHUOI thao tac moi chi nhanh
orderState.test.js 009 PASS/PASS KHACH huy don cua minh khi CHO_PHA: hop le
orderState.test.js 010 PASS/PASS KHACH huy don cua minh khi DANG_PHA: 403 FORBIDDEN
orderState.test.js 011 PASS/PASS KHACH huy don cua nguoi khac: 403 FORBIDDEN
orderState.test.js 012 PASS/PASS KHACH tu chuyen sang DANG_PHA: 403 FORBIDDEN
orderState.test.js 013 PASS/PASS KHACH huy don da HOAN_TAT: 409 DON_DA_KET_THUC
orderState.test.js 014 PASS/PASS HUY thieu ly do: 400 VALIDATION
orderState.test.js 015 PASS/PASS diem = floor(thanh_tien/10000): 47.000 -> 4, 105.000 -> 10
orderState.test.js 016 PASS/PASS don khach vang lai khong cong diem
orderState.test.js 017 PASS/PASS vai tro la: 403 FORBIDDEN
order-transaction.test.js 001 PASS/PASS 03.05 rollback after header
order-transaction.test.js 002 PASS/PASS 03.05 rollback after item
order-transaction.test.js 003 PASS/PASS 03.05 rollback after option snapshot
order-transaction.test.js 004 PASS/PASS 03.05 rollback after topping snapshot
order-transaction.test.js 005 PASS/PASS 03.05 rollback after log
order-transaction.test.js 006 PASS/PASS 03.05 rollback after voucher increment
order-transaction.test.js 007 PASS/PASS 03.05 rollback after before commit
order-transaction.test.js 008 PASS/PASS 03.05 does not send 201 while the transaction helper is still committing
order-transaction.test.js 009 PASS/PASS 03.05 uses the transaction clock in both voucher checks, including a microsecond boundary
order-transaction.test.js 010 PASS/PASS 03.05 allows earlier voucher configuration and keeps conditional last guard
order-transaction.test.js 011 PASS/PASS 03.05 conditional last voucher use leaves a single order and increment in the mock
order-transaction.test.js 012 PASS/PASS 03.05 create and close mock, create commit first
order-transaction.test.js 013 PASS/PASS 03.05 create and close mock, close commit first
order-transaction.test.js 014 PASS/PASS 03.05 create and close mock, create rollback first
order-transaction.test.js 015 PASS/PASS 03.05 create and close mock, close rollback first
pricing.test.js 001 PASS/PASS gia goc dung theo chi nhanh (29.000d)
pricing.test.js 002 PASS/PASS gia goc khac nhau giua chi nhanh (31.000d)
pricing.test.js 003 PASS/PASS phu thu size L +6.000d
pricing.test.js 004 PASS/PASS topping cong dung gia: 1 topping / 2 topping
pricing.test.js 005 PASS/PASS size L + 2 topping + so luong 2
pricing.test.js 006 PASS/PASS so luong 0 -> SO_LUONG_KHONG_HOP_LE
pricing.test.js 007 PASS/PASS so luong -1 -> SO_LUONG_KHONG_HOP_LE
pricing.test.js 008 PASS/PASS so luong 100 -> SO_LUONG_KHONG_HOP_LE
pricing.test.js 009 PASS/PASS so luong 1.5 -> SO_LUONG_KHONG_HOP_LE
pricing.test.js 010 PASS/PASS mon het hang -> MON_HET_HANG
pricing.test.js 011 PASS/PASS mon khong ban tai chi nhanh (gia null) -> MON_KHONG_BAN_TAI_CN
pricing.test.js 012 PASS/PASS mon dang_ban=false -> MON_KHONG_BAN_TAI_CN
pricing.test.js 013 PASS/PASS mon khong co trong dsMon -> MON_KHONG_BAN_TAI_CN
pricing.test.js 014 PASS/PASS tuy chon khong thuoc mon -> TUY_CHON_KHONG_HOP_LE
pricing.test.js 015 PASS/PASS tuy chon da ngung dung -> TUY_CHON_KHONG_HOP_LE
pricing.test.js 016 PASS/PASS hai size cung luc -> TUY_CHON_KHONG_HOP_LE
pricing.test.js 017 PASS/PASS thieu nhom bat buoc (khong chon size) -> TUY_CHON_KHONG_HOP_LE
pricing.test.js 018 PASS/PASS tuy chon bi trung -> TUY_CHON_KHONG_HOP_LE
pricing.test.js 019 PASS/PASS topping la -> TOPPING_KHONG_HOP_LE
pricing.test.js 020 PASS/PASS topping da ngung dung -> TOPPING_KHONG_HOP_LE
pricing.test.js 021 PASS/PASS bo qua moi field gia do client gui len
pricing.test.js 022 PASS/PASS khong dung ma -> giam 0, thanh tien = tam tinh
pricing.test.js 023 PASS/PASS ma phan tram co giam_toi_da: 10% cua 200.000 bi kep 15.000
pricing.test.js 024 PASS/PASS ma phan tram lam tron xuong boi 1.000d: 15% cua 50.000 = 7.500 -> 7.000
pricing.test.js 025 PASS/PASS ma so tien lon hon tam tinh -> thanh_tien = 0, khong am
pricing.test.js 026 PASS/PASS ma so tien le 12.500 lam tron xuong 12.000
pricing.test.js 027 PASS/PASS ma het han -> MA_HET_HAN
pricing.test.js 028 PASS/PASS ma chua den han -> MA_HET_HAN
pricing.test.js 029 PASS/PASS ma da tat -> MA_TAT
pricing.test.js 030 PASS/PASS ma het luot -> MA_HET_LUOT
pricing.test.js 031 PASS/PASS don duoi muc toi thieu -> CHUA_DU_DIEU_KIEN
pricing.test.js 032 PASS/PASS ma cua chi nhanh khac -> MA_KHONG_AP_DUNG
pricing.test.js 033 PASS/PASS ma gan dung chi nhanh -> ap dung binh thuong
pricing.test.js 034 PASS/PASS lamTronNghin lam tron xuong
pricing.test.js 035 PASS/PASS docDuLieuMon: map row DB, gom nhom tuy chon, ep Number
pricing.test.js 036 PASS/PASS docDuLieuMon: danh sach mon rong -> khong goi DB
products.integration.test.js 001 SKIP/SKIP C14-SQL-01 · GET chủ chuỗi toàn chuỗi/chỉ định, quản lý tự giới hạn và query sai [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 002 SKIP/SKIP C14-SQL-02 · Bộ lọc kết hợp, chỉ tìm tên và LEFT JOIN không lấy giá chi nhánh khác [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 003 SKIP/SKIP C14-SQL-03 · JWT cũ sau điều chuyển SQL fixture dùng chi nhánh mới [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 004 SKIP/SKIP C14-SQL-04 · Năm GET quản trị, quyền vai trò và trạng thái token [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 005 SKIP/SKIP C14-SQL-05 · Quản lý và khách bị chặn cả 14 route ghi, snapshot danh mục giữ nguyên [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 006 SKIP/SKIP C14-SQL-06 · PUT tạo/cập nhật giá, biên, mặc định và cờ tường minh trên PostgreSQL [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 007 SKIP/SKIP C14-SQL-07 · PUT FK thật, giới hạn quyền và validation không làm đổi dữ liệu [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 008 SKIP/SKIP C14-SQL-08 · PATCH quyền, idempotent, payload sai, không tạo dòng và không sửa giá [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 009 SKIP/SKIP C14-SQL-09 · Menu công khai đúng giá/cờ và mount không ảnh hưởng API chi nhánh/bàn [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 010 SKIP/SKIP C14-SQL-10 · Khóa thật PUT ghi trước PATCH [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 011 SKIP/SKIP C14-SQL-11 · Khóa thật PATCH ghi trước PUT [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products.integration.test.js 012 SKIP/SKIP C14-SQL-12 · PUT tuần tự sau PATCH giữ cờ mới nhất [SKIP: Chỉ chạy khi N36_PRODUCT_SQL_TEST=1]
products-rbac.test.js 001 PASS/PASS C14-01 · 14 route ghi dữ liệu dùng chung, gồm hai DELETE, chỉ cho chủ chuỗi
products-rbac.test.js 002 PASS/PASS C14-02 · Năm GET quản trị chỉ cho chủ chuỗi và quản lý
products-rbac.test.js 003 PASS/PASS C14-03 · GET/PUT/PATCH từ chối token thiếu, sai hoặc tài khoản khóa trước truy vấn
products-rbac.test.js 004 PASS/PASS C14-04 · GET menu công khai vẫn trả giá theo chi nhánh và chỉ món được thiết lập
products-rbac.test.js 005 PASS/PASS C14-05 · GET quản lý bỏ tham số hoặc gửi đúng chi nhánh đều dùng phạm vi DB
products-rbac.test.js 006 PASS/PASS C14-06 · GET quản lý gửi chi nhánh khác nhận 403 trước SQL
products-rbac.test.js 007 PASS/PASS C14-07 · GET và PATCH dùng chi nhánh mới trong DB dù token mang chi nhánh cũ
products-rbac.test.js 008 PASS/PASS C14-08 · GET và PATCH fail-closed khi quản lý thiếu ngữ cảnh chi nhánh hợp lệ
products-rbac.test.js 009 PASS/PASS C14-09 · Chủ chuỗi giữ danh sách toàn chuỗi và có thể chọn một chi nhánh
products-rbac.test.js 010 PASS/PASS C14-10 · GET dùng đúng placeholder với tất cả bộ lọc và chỉ tìm theo tên
products-rbac.test.js 011 PASS/PASS C14-11 · GET lấy dang_ban từ query dù body gửi giá trị khác
products-rbac.test.js 012 PASS/PASS C14-12 · GET giữ món chưa cấu hình và không mượn giá chi nhánh khác
products-rbac.test.js 013 PASS/PASS C14-13 · GET từ chối ID chi nhánh sai hoặc truyền lặp
products-rbac.test.js 014 PASS/PASS C14-14 · Chủ chuỗi tạo cấu hình giá, cả tại chi nhánh tạm nghỉ
products-rbac.test.js 015 PASS/PASS C14-15 · PUT chỉ sửa giá giữ cờ hiện có bằng một UPSERT
products-rbac.test.js 016 PASS/PASS C14-16 · PUT có thể chủ động sửa giá và cờ false hoặc true
products-rbac.test.js 017 PASS/PASS C14-17 · Quản lý và khách bị chặn PUT ở mọi chi nhánh
products-rbac.test.js 018 PASS/PASS C14-18 · PUT ánh xạ FK món hoặc chi nhánh thiếu thành 404
products-rbac.test.js 019 PASS/PASS C14-19 · PUT và PATCH từ chối ID món hoặc chi nhánh sai
products-rbac.test.js 020 PASS/PASS C14-20 · PUT kiểm kiểu body, giá và cờ tùy chọn
products-rbac.test.js 021 PASS/PASS C14-21 · Quản lý PATCH đúng chi nhánh, false và gửi lặp đều giữ nguyên giá
products-rbac.test.js 022 PASS/PASS C14-22 · PATCH cho chủ chuỗi ở cả hai chi nhánh, chặn quản lý khác chi nhánh và khách
products-rbac.test.js 023 PASS/PASS C14-23 · PATCH chỉ chấp nhận boolean và từ chối cả giá cũ gửi kèm
products-rbac.test.js 024 PASS/PASS C14-24 · PATCH dòng không tồn tại trả 404 và không tạo cấu hình
products-rbac.test.js 025 PASS/PASS C14-25 · JSON sai cú pháp trên cả PUT và PATCH, không lộ dữ liệu thô
products-rbac.test.js 026 PASS/PASS C14-26 · Body vượt giới hạn parser trên cả PUT và PATCH, không lộ dữ liệu thô
products-rbac.test.js 027 PASS/PASS C14-27 · Charset không hỗ trợ trên cả PUT và PATCH, không lộ dữ liệu thô
products-rbac.test.js 028 PASS/PASS C14-28 · Content-Encoding không hỗ trợ trên cả PUT và PATCH, không lộ dữ liệu thô
products-rbac.test.js 029 PASS/PASS C14-29 · Body rỗng, null, không phải object hoặc không phải JSON trả 400
products-rbac.test.js 030 PASS/PASS C14-30 · Auth và vai trò ưu tiên trước parser trên cả PUT và PATCH
products-rbac.test.js 031 PASS/PASS C14-31 · Mapping nội bộ lỗi transport và sanitize lỗi parser ngoài dự kiến
reports.test.js 001 PASS/PASS Ngày hợp lệ và ngày nhuận đi qua validation trên cả ba API
reports.test.js 002 PASS/PASS Ngày thiếu, sai định dạng, không tồn tại hoặc truyền lặp trả 400
reports.test.js 003 PASS/PASS Khoảng đảo và chênh 367 ngày trả 400, chênh đúng 366 ngày hợp lệ
reports.test.js 004 PASS/PASS ID rỗng, 0, số âm, số lẻ, sai định dạng, tràn BIGINT hoặc truyền lặp trả 400
reports.test.js 005 PASS/PASS Chủ chuỗi được lọc theo ID BIGINT chính xác, quản lý luôn bị giới hạn vào chi nhánh mình
reports.test.js 006 SKIP/SKIP Doanh thu ngày lấy đúng hai mốc nửa đêm và làm tròn trung bình [SKIP: Đặt N36_REPORT_SQL_TEST=1]
reports.test.js 007 SKIP/SKIP Doanh thu tuần đổi nhóm ở nửa đêm Chủ nhật sang thứ Hai [SKIP: Đặt N36_REPORT_SQL_TEST=1]
reports.test.js 008 SKIP/SKIP Doanh thu chi nhánh lọc đúng và chỉ trả chi nhánh có đơn hoàn tất [SKIP: Đặt N36_REPORT_SQL_TEST=1]
reports.test.js 009 SKIP/SKIP Cả ba API trả mảng rỗng khi khoảng ngày không có đơn hoàn tất [SKIP: Đặt N36_REPORT_SQL_TEST=1]
reports.test.js 010 SKIP/SKIP Top món gộp tên cũ và mới, giữ snapshot gần nhất và xếp đồng hạng theo ID [SKIP: Đặt N36_REPORT_SQL_TEST=1]
reports.test.js 011 SKIP/SKIP Giờ cao điểm nhóm theo giờ Việt Nam và tổng số đơn khớp doanh thu [SKIP: Đặt N36_REPORT_SQL_TEST=1]
shifts.integration.test.js 001 SKIP/SKIP PostgreSQL ca làm › CURRENT quyền, tổng theo ca, số liệu UC-04 và GET chỉ đọc
shifts.integration.test.js 002 SKIP/SKIP PostgreSQL ca làm › CURRENT token cũ và aggregate ngoài miền an toàn
shifts.integration.test.js 003 SKIP/SKIP PostgreSQL ca làm › OPEN quyền, ngữ cảnh, dữ liệu sai, MAX_SAFE_INTEGER và bản ghi thực tế
shifts.integration.test.js 004 SKIP/SKIP PostgreSQL ca làm › C16-01 lock open
shifts.integration.test.js 005 SKIP/SKIP PostgreSQL ca làm › C16-02 move open
shifts.integration.test.js 006 SKIP/SKIP PostgreSQL ca làm › C16-03 lock staff
shifts.integration.test.js 007 SKIP/SKIP PostgreSQL ca làm › C16-04 move staff
shifts.integration.test.js 008 SKIP/SKIP PostgreSQL ca làm › C16-05 lock rollback
shifts.integration.test.js 009 SKIP/SKIP PostgreSQL ca làm › C16-06 move rollback
shifts.integration.test.js 010 SKIP/SKIP PostgreSQL ca làm › C16-07 hai POST mở ca cạnh tranh
shifts.integration.test.js 011 SKIP/SKIP PostgreSQL ca làm › C16-08 hai POST mở ca cạnh tranh
shifts.integration.test.js 012 SKIP/SKIP PostgreSQL ca làm › INDEX người dùng cô lập theo hai chi nhánh, cho phép nhiều ca đóng
shifts.integration.test.js 013 SKIP/SKIP PostgreSQL ca làm › C17-01 UPDATE tạm nghỉ giữ khóa trước POST
shifts.integration.test.js 014 SKIP/SKIP PostgreSQL ca làm › C17-02 POST giữ khóa chia sẻ trước UPDATE tạm nghỉ
shifts.integration.test.js 015 SKIP/SKIP PostgreSQL ca làm › CLOSE quyền và không lộ đơn pending hoặc trạng thái ca ngoài quyền
shifts.integration.test.js 016 SKIP/SKIP PostgreSQL ca làm › CLOSE pending CHO_PHA, DANG_PHA, cả hai và cách ly theo ca
shifts.integration.test.js 017 SKIP/SKIP PostgreSQL ca làm › CLOSE oracle số tiền sau giảm, chênh lệch âm/dương/0 và ghi chú
shifts.integration.test.js 018 SKIP/SKIP PostgreSQL ca làm › CLOSE tiền đúng biên, aggregate và snapshot ngoài miền không commit
shifts.integration.test.js 019 SKIP/SKIP PostgreSQL ca làm › CLOSE hai PATCH cùng ca, snapshot chỉ chứa lần chốt thắng
shifts.integration.test.js 020 SKIP/SKIP PostgreSQL ca làm › CLOSE-LOCK-CLOSE hai PATCH chốt ca và nhân viên
shifts.integration.test.js 021 SKIP/SKIP PostgreSQL ca làm › CLOSE-LOCK-STAFF hai PATCH chốt ca và nhân viên
shifts.integration.test.js 022 SKIP/SKIP PostgreSQL ca làm › CLOSE-LOCK-ROLLBACK hai PATCH chốt ca và nhân viên
shifts.integration.test.js 023 SKIP/SKIP PostgreSQL ca làm › CLOSE-MOVE-CLOSE hai PATCH chốt ca và nhân viên
shifts.integration.test.js 024 SKIP/SKIP PostgreSQL ca làm › CLOSE-MOVE-STAFF hai PATCH chốt ca và nhân viên
shifts.integration.test.js 025 SKIP/SKIP PostgreSQL ca làm › CLOSE-MOVE-ROLLBACK hai PATCH chốt ca và nhân viên
shifts.integration.test.js 026 SKIP/SKIP PostgreSQL ca làm › HISTORY quyền, điều chuyển, snapshot ca đóng và tạm tính ca mở chỉ đọc
shifts.integration.test.js 027 SKIP/SKIP PostgreSQL ca làm › HISTORY snapshot nullable, không nhất quán, lưu nguyên chênh lệch và số 0
shifts.integration.test.js 028 SKIP/SKIP PostgreSQL ca làm › HISTORY biên ngày Việt Nam, session SQL UTC, lọc mo_luc và ngày lịch
shifts.integration.test.js 029 SKIP/SKIP PostgreSQL ca làm › HISTORY lọc trước LIMIT 200, thứ tự và ID không trùng
shifts.integration.test.js 030 SKIP/SKIP PostgreSQL ca làm › HISTORY BIGINT sát biên, quá biên gây 500 cho toàn bộ tập
shifts.integration.test.js 031 SKIP/SKIP PostgreSQL ca làm › EMPLOYEE hồi quy sửa hồ sơ, gửi lại chi nhánh, mở khóa và đếm ca đóng xuyên chi nhánh
shifts.test.js 001 PASS/PASS Auth · thiếu token
shifts.test.js 002 PASS/PASS Auth · token sai
shifts.test.js 003 PASS/PASS Auth · token hết hạn
shifts.test.js 004 PASS/PASS Auth · tài khoản không tồn tại
shifts.test.js 005 PASS/PASS Auth · tài khoản bị khóa
shifts.test.js 006 PASS/PASS Auth · vai trò KHACH
shifts.test.js 007 PASS/PASS Phạm vi · Chủ chuỗi xem chi nhánh chỉ định
shifts.test.js 008 PASS/PASS Phạm vi · Chủ chuỗi thiếu ID chi nhánh
shifts.test.js 009 PASS/PASS Phạm vi · Quản lý bỏ query thì dùng chi nhánh DB
shifts.test.js 010 PASS/PASS Phạm vi · Quản lý gửi đúng chi nhánh
shifts.test.js 011 PASS/PASS Phạm vi · Quản lý gửi ID hợp lệ của chi nhánh khác
shifts.test.js 012 PASS/PASS Phạm vi · JWT cũ vẫn dùng chi nhánh DB và từ chối ID cũ
shifts.test.js 013 PASS/PASS Phạm vi · Ngữ cảnh quản lý không hợp lệ: null (object)
shifts.test.js 014 PASS/PASS Phạm vi · Ngữ cảnh quản lý không hợp lệ: 0 (number)
shifts.test.js 015 PASS/PASS Phạm vi · Ngữ cảnh quản lý không hợp lệ: -1 (number)
shifts.test.js 016 PASS/PASS Phạm vi · Ngữ cảnh quản lý không hợp lệ: 9007199254740992 (number)
shifts.test.js 017 PASS/PASS Phạm vi · Ngữ cảnh quản lý không hợp lệ: 1 (string)
shifts.test.js 018 PASS/PASS Phạm vi · Ngữ cảnh quản lý không hợp lệ: undefined (undefined)
shifts.test.js 019 PASS/PASS Query · 0
shifts.test.js 020 PASS/PASS Query · số âm
shifts.test.js 021 PASS/PASS Query · số thập phân
shifts.test.js 022 PASS/PASS Query · ký pháp số mũ
shifts.test.js 023 PASS/PASS Query · chuỗi chữ
shifts.test.js 024 PASS/PASS Query · chuỗi rỗng
shifts.test.js 025 PASS/PASS Query · whitespace
shifts.test.js 026 PASS/PASS Query · xuống dòng
shifts.test.js 027 PASS/PASS Query · dấu dương
shifts.test.js 028 PASS/PASS Query · vượt safe integer
shifts.test.js 029 PASS/PASS Query · tham số lặp
shifts.test.js 030 PASS/PASS Query · dạng array
shifts.test.js 031 PASS/PASS Query · dạng object
shifts.test.js 032 PASS/PASS Ca mở · Chi nhánh tạm nghỉ vẫn đọc được
shifts.test.js 033 PASS/PASS Ca mở · Chỉ có ca đã đóng thì giữ 404
shifts.test.js 034 PASS/PASS Ca mở · ID an toàn lớn nhất không có ca vẫn là 404
shifts.test.js 035 PASS/PASS Số liệu · Đúng 17 trường, tách tiền kỳ vọng và chỉ tổng hợp đúng ca
shifts.test.js 036 PASS/PASS Số liệu · Ca chưa có đơn trả 0 và tiền mặt kỳ vọng bằng tiền đầu ca
shifts.test.js 037 PASS/PASS Số liệu · Tổng tiền mặt kỳ vọng bằng MAX_SAFE_INTEGER vẫn chính xác
shifts.test.js 038 PASS/PASS Số liệu · Tổng tiền mặt kỳ vọng vượt biên dù từng số hạng an toàn
shifts.test.js 039 PASS/PASS Số liệu · tien_dau_ca vượt miền an toàn trả 500
shifts.test.js 040 PASS/PASS Số liệu · doanh_thu_ca vượt miền an toàn trả 500
shifts.test.js 041 PASS/PASS Số liệu · tien_ck_ky_vong vượt miền an toàn trả 500
shifts.test.js 042 PASS/PASS Số liệu · tong_tien_giam vượt miền an toàn trả 500
shifts.test.js 043 PASS/PASS Số liệu · so_don_hoan_tat vượt miền an toàn trả 500
shifts.test.js 044 PASS/PASS Số liệu · so_don_huy vượt miền an toàn trả 500
shifts-close.test.js 001 PASS/PASS Auth trước parser · thiếu token
shifts-close.test.js 002 PASS/PASS Auth trước parser · token sai
shifts-close.test.js 003 PASS/PASS Auth trước parser · token hết hạn
shifts-close.test.js 004 PASS/PASS Auth trước parser · tài khoản không tồn tại
shifts-close.test.js 005 PASS/PASS Auth trước parser · tài khoản bị khóa
shifts-close.test.js 006 PASS/PASS Auth trước parser · KHACH
shifts-close.test.js 007 PASS/PASS Auth trước parser · CHU_CHUOI
shifts-close.test.js 008 PASS/PASS Validation · ID không hợp lệ 0
shifts-close.test.js 009 PASS/PASS Validation · ID không hợp lệ -1
shifts-close.test.js 010 PASS/PASS Validation · ID không hợp lệ 1.5
shifts-close.test.js 011 PASS/PASS Validation · ID không hợp lệ 1e1
shifts-close.test.js 012 PASS/PASS Validation · ID không hợp lệ abc
shifts-close.test.js 013 PASS/PASS Validation · ID không hợp lệ %20%32%31
shifts-close.test.js 014 PASS/PASS Validation · ID không hợp lệ 21%0A
shifts-close.test.js 015 PASS/PASS Validation · ID không hợp lệ %2B21
shifts-close.test.js 016 PASS/PASS Validation · ID không hợp lệ 9007199254740992
shifts-close.test.js 017 PASS/PASS Validation · rỗng
shifts-close.test.js 018 PASS/PASS Validation · null
shifts-close.test.js 019 PASS/PASS Validation · array
shifts-close.test.js 020 PASS/PASS Validation · primitive
shifts-close.test.js 021 PASS/PASS Validation · object rỗng
shifts-close.test.js 022 PASS/PASS Validation · thiếu tiền mặt
shifts-close.test.js 023 PASS/PASS Validation · thiếu tiền chuyển khoản
shifts-close.test.js 024 PASS/PASS Validation · tiền chỉ nằm trong query
shifts-close.test.js 025 PASS/PASS Validation · tien_mat_thuc_te = -1
shifts-close.test.js 026 PASS/PASS Validation · tien_mat_thuc_te = 1.5
shifts-close.test.js 027 PASS/PASS Validation · tien_mat_thuc_te = "10"
shifts-close.test.js 028 PASS/PASS Validation · tien_mat_thuc_te = true
shifts-close.test.js 029 PASS/PASS Validation · tien_mat_thuc_te = null
shifts-close.test.js 030 PASS/PASS Validation · tien_mat_thuc_te = [0]
shifts-close.test.js 031 PASS/PASS Validation · tien_mat_thuc_te = {}
shifts-close.test.js 032 PASS/PASS Validation · tien_mat_thuc_te = 9007199254740992
shifts-close.test.js 033 PASS/PASS Validation · tien_ck_thuc_te = -1
shifts-close.test.js 034 PASS/PASS Validation · tien_ck_thuc_te = 1.5
shifts-close.test.js 035 PASS/PASS Validation · tien_ck_thuc_te = "10"
shifts-close.test.js 036 PASS/PASS Validation · tien_ck_thuc_te = true
shifts-close.test.js 037 PASS/PASS Validation · tien_ck_thuc_te = null
shifts-close.test.js 038 PASS/PASS Validation · tien_ck_thuc_te = [0]
shifts-close.test.js 039 PASS/PASS Validation · tien_ck_thuc_te = {}
shifts-close.test.js 040 PASS/PASS Validation · tien_ck_thuc_te = 9007199254740992
shifts-close.test.js 041 PASS/PASS Validation · trường ngoài whitelist chi_nhanh_id
shifts-close.test.js 042 PASS/PASS Validation · trường ngoài whitelist nguoi_dung_id
shifts-close.test.js 043 PASS/PASS Validation · trường ngoài whitelist id
shifts-close.test.js 044 PASS/PASS Validation · trường ngoài whitelist trang_thai
shifts-close.test.js 045 PASS/PASS Validation · trường ngoài whitelist tien_dau_ca
shifts-close.test.js 046 PASS/PASS Validation · trường ngoài whitelist doanh_thu_ca
shifts-close.test.js 047 PASS/PASS Validation · trường ngoài whitelist tien_mat_ky_vong
shifts-close.test.js 048 PASS/PASS Validation · trường ngoài whitelist tien_ck_ky_vong
shifts-close.test.js 049 PASS/PASS Validation · trường ngoài whitelist tien_chenh_lech
shifts-close.test.js 050 PASS/PASS Validation · trường ngoài whitelist mo_luc
shifts-close.test.js 051 PASS/PASS Validation · trường ngoài whitelist dong_luc
shifts-close.test.js 052 PASS/PASS Validation · ghi chú null
shifts-close.test.js 053 PASS/PASS Validation · ghi chú sai kiểu
shifts-close.test.js 054 PASS/PASS Validation · ghi chú có NUL
shifts-close.test.js 055 PASS/PASS Parser · JSON malformed
shifts-close.test.js 056 PASS/PASS Parser · quá lớn
shifts-close.test.js 057 PASS/PASS Parser · charset không hỗ trợ
shifts-close.test.js 058 PASS/PASS Parser · encoding không hỗ trợ
shifts-close.test.js 059 PASS/PASS Parser · thiếu Content-Type
shifts-close.test.js 060 PASS/PASS Parser · Content-Type text/plain
shifts-close.test.js 061 PASS/PASS Đọc lại tài khoản dưới khóa · biến mất
shifts-close.test.js 062 PASS/PASS Đọc lại tài khoản dưới khóa · bị khóa
shifts-close.test.js 063 PASS/PASS Đọc lại tài khoản dưới khóa · đổi vai trò
shifts-close.test.js 064 PASS/PASS Đọc lại tài khoản dưới khóa · chi nhánh null
shifts-close.test.js 065 PASS/PASS Đọc lại tài khoản dưới khóa · chi nhánh 0
shifts-close.test.js 066 PASS/PASS Đọc lại tài khoản dưới khóa · chi nhánh -1
shifts-close.test.js 067 PASS/PASS Đọc lại tài khoản dưới khóa · chi nhánh 9007199254740992
shifts-close.test.js 068 PASS/PASS Phạm vi · Điều chuyển sau auth làm ca chi nhánh cũ nằm ngoài quyền
shifts-close.test.js 069 PASS/PASS Phạm vi · JWT cũ được đánh giá bằng dòng DB mới đã khóa
shifts-close.test.js 070 PASS/PASS Phạm vi · khác chi nhánh
shifts-close.test.js 071 PASS/PASS Phạm vi · cùng chi nhánh, khác người mở
shifts-close.test.js 072 PASS/PASS Phạm vi · cùng người mở, khác chi nhánh
shifts-close.test.js 073 PASS/PASS Phạm vi · ca đã đóng ngoài quyền
shifts-close.test.js 074 PASS/PASS Phạm vi · ca ngoài quyền có đơn chờ
shifts-close.test.js 075 PASS/PASS Phạm vi · Ca không tồn tại, ID lớn nhất vẫn qua validation
shifts-close.test.js 076 PASS/PASS Phạm vi · Ca tại chi nhánh tạm nghỉ vẫn chốt được
shifts-close.test.js 077 PASS/PASS Trạng thái · Chốt lặp trả 409 và giữ nguyên snapshot
shifts-close.test.js 078 PASS/PASS Pending · CHO_PHA
shifts-close.test.js 079 PASS/PASS Pending · DANG_PHA
shifts-close.test.js 080 PASS/PASS Pending · cả hai theo thứ tự mã đơn
shifts-close.test.js 081 PASS/PASS Trạng thái · UPDATE 0 dòng vẫn trả CA_DA_DONG
shifts-close.test.js 082 PASS/PASS Đối soát · Ví dụ acceptance, đúng 14 trường và ghi chú trim
shifts-close.test.js 083 PASS/PASS Đối soát · Chênh lệch dương và bỏ ghi chú giữ giá trị cũ
shifts-close.test.js 084 PASS/PASS Đối soát · Chênh lệch 0, ghi chú chỉ whitespace thì lưu NULL
shifts-close.test.js 085 PASS/PASS Đối soát · Chỉ có đơn tiền mặt và tiền đầu ca bằng 0
shifts-close.test.js 086 PASS/PASS Đối soát · Chỉ có đơn chuyển khoản và tiền mặt kỳ vọng bằng tiền đầu ca
shifts-close.test.js 087 PASS/PASS Đối soát · không có đơn, hai khoản thực nhập bằng 0
shifts-close.test.js 088 PASS/PASS Đối soát · chỉ có đơn hủy, hai khoản thực nhập bằng 0
shifts-close.test.js 089 PASS/PASS Số nguyên · Hai khoản thực nhập cùng MAX_SAFE_INTEGER
shifts-close.test.js 090 PASS/PASS Số nguyên · Tiền mặt kỳ vọng MAX_SAFE_INTEGER và chênh lệch âm sát biên
shifts-close.test.js 091 PASS/PASS Số nguyên · Tiền mặt kỳ vọng vượt miền dù từng thành phần hợp lệ
shifts-close.test.js 092 PASS/PASS Số nguyên · Tiền đầu ca đã lưu vượt miền
shifts-close.test.js 093 PASS/PASS Số nguyên · Tổng không hợp lệ doanh_thu_ca = 9007199254740993
shifts-close.test.js 094 PASS/PASS Số nguyên · Tổng không hợp lệ tien_ck = 9007199254740993
shifts-close.test.js 095 PASS/PASS Số nguyên · Tổng không hợp lệ tien_mat = 9007199254740993
shifts-close.test.js 096 PASS/PASS Số nguyên · Tổng không hợp lệ tien_mat = 200000.5
shifts-close.test.js 097 PASS/PASS Số nguyên · Tổng không hợp lệ doanh_thu_ca = 500001
shifts-close.test.js 098 PASS/PASS Rollback DTO · thiếu dòng
shifts-close.test.js 099 PASS/PASS Rollback DTO · số tiền vượt miền
shifts-close.test.js 100 PASS/PASS Rollback DTO · chênh lệch âm vượt miền
shifts-close.test.js 101 PASS/PASS Rollback DTO · snapshot bất nhất
shifts-close.test.js 102 PASS/PASS Rollback DTO · trả sai người mở
shifts-close.test.js 103 PASS/PASS Rollback DTO · thời điểm đóng lỗi
shifts-close.test.js 104 PASS/PASS Rollback DTO · thời điểm mở bị đổi
shifts-close.test.js 105 PASS/PASS Rollback DTO · không có ghi chú đã lưu
shifts-close.test.js 106 PASS/PASS Rollback · Lỗi ở userLock
shifts-close.test.js 107 PASS/PASS Rollback · Lỗi ở shiftLock
shifts-close.test.js 108 PASS/PASS Rollback · Lỗi ở pending
shifts-close.test.js 109 PASS/PASS Rollback · Lỗi ở sum
shifts-close.test.js 110 PASS/PASS Rollback · Lỗi ở UPDATE
shifts-close.test.js 111 PASS/PASS Rollback · Lỗi ở COMMIT
shifts-close.test.js 112 PASS/PASS Commit · Không gửi response khi COMMIT còn chờ
shifts-history.test.js 001 PASS/PASS Auth · thiếu token
shifts-history.test.js 002 PASS/PASS Auth · token sai
shifts-history.test.js 003 PASS/PASS Auth · token hết hạn
shifts-history.test.js 004 PASS/PASS Auth · tài khoản không tồn tại
shifts-history.test.js 005 PASS/PASS Auth · tài khoản bị khóa
shifts-history.test.js 006 PASS/PASS Auth · KHACH
shifts-history.test.js 007 PASS/PASS Phạm vi · chủ chuỗi đọc toàn chuỗi
shifts-history.test.js 008 PASS/PASS Phạm vi · chủ chuỗi lọc CN1
shifts-history.test.js 009 PASS/PASS Phạm vi · chủ chuỗi lọc CN2 đang tạm nghỉ
shifts-history.test.js 010 PASS/PASS Phạm vi · chủ chuỗi lọc chi nhánh không có ca
shifts-history.test.js 011 PASS/PASS Phạm vi · chủ chuỗi lọc ID hợp lệ không tồn tại
shifts-history.test.js 012 PASS/PASS Phạm vi · Quản lý đọc cả ca của người khác trong chi nhánh
shifts-history.test.js 013 PASS/PASS Phạm vi · Quản lý gửi đúng chi nhánh
shifts-history.test.js 014 PASS/PASS Phạm vi · Quản lý gửi ID chi nhánh khác
shifts-history.test.js 015 PASS/PASS Phạm vi · JWT cũ dùng chi nhánh DB, không đọc được ca chi nhánh cũ
shifts-history.test.js 016 PASS/PASS Phạm vi · Quản lý có chi nhánh không hợp lệ null
shifts-history.test.js 017 PASS/PASS Phạm vi · Quản lý có chi nhánh không hợp lệ 0
shifts-history.test.js 018 PASS/PASS Phạm vi · Quản lý có chi nhánh không hợp lệ -1
shifts-history.test.js 019 PASS/PASS Phạm vi · Quản lý có chi nhánh không hợp lệ 9007199254740992
shifts-history.test.js 020 PASS/PASS Phạm vi · Quản lý có chi nhánh không hợp lệ undefined
shifts-history.test.js 021 PASS/PASS Validation chi nhánh · =0
shifts-history.test.js 022 PASS/PASS Validation chi nhánh · =-1
shifts-history.test.js 023 PASS/PASS Validation chi nhánh · =
shifts-history.test.js 024 PASS/PASS Validation chi nhánh · =1.5
shifts-history.test.js 025 PASS/PASS Validation chi nhánh · =1e0
shifts-history.test.js 026 PASS/PASS Validation chi nhánh · =%201
shifts-history.test.js 027 PASS/PASS Validation chi nhánh · =abc
shifts-history.test.js 028 PASS/PASS Validation chi nhánh · =9007199254740993
shifts-history.test.js 029 PASS/PASS Validation chi nhánh · =1&chi_nhanh_id=1
shifts-history.test.js 030 PASS/PASS Validation chi nhánh · %5B%5D=1
shifts-history.test.js 031 PASS/PASS Validation chi nhánh · %5Bid%5D=1
shifts-history.test.js 032 PASS/PASS Validation trạng thái · =
shifts-history.test.js 033 PASS/PASS Validation trạng thái · =HUY
shifts-history.test.js 034 PASS/PASS Validation trạng thái · =dang_mo
shifts-history.test.js 035 PASS/PASS Validation trạng thái · =DANG_MO%20
shifts-history.test.js 036 PASS/PASS Validation trạng thái · =DANG_MO&trang_thai=DANG_MO
shifts-history.test.js 037 PASS/PASS Validation trạng thái · %5B%5D=DANG_MO
shifts-history.test.js 038 PASS/PASS Validation trạng thái · %5Bval%5D=DA_DONG
shifts-history.test.js 039 PASS/PASS Lọc và tham số · trang_thai=DANG_MO
shifts-history.test.js 040 PASS/PASS Lọc và tham số · trang_thai=DA_DONG
shifts-history.test.js 041 PASS/PASS Lọc và tham số · tu=2026-12-12
shifts-history.test.js 042 PASS/PASS Lọc và tham số · den=2026-12-11
shifts-history.test.js 043 PASS/PASS Lọc và tham số · tu=2024-02-29&den=2026-12-12
shifts-history.test.js 044 PASS/PASS Lọc và tham số · tu=2000-02-29
shifts-history.test.js 045 PASS/PASS Lọc và tham số · chi_nhanh_id=1&trang_thai=DA_DONG
shifts-history.test.js 046 PASS/PASS Lọc và tham số · chi_nhanh_id=2&tu=2026-12-12
shifts-history.test.js 047 PASS/PASS Lọc và tham số · trang_thai=DANG_MO&den=2026-12-12
shifts-history.test.js 048 PASS/PASS Lọc và tham số · den=2026-12-12&tu=2026-12-12&trang_thai=DA_DONG&chi_nhanh_id=1
shifts-history.test.js 049 PASS/PASS Validation ngày · tu=2026-02-29
shifts-history.test.js 050 PASS/PASS Validation ngày · tu=2026-02-30
shifts-history.test.js 051 PASS/PASS Validation ngày · den=2026-04-31
shifts-history.test.js 052 PASS/PASS Validation ngày · den=1900-02-29
shifts-history.test.js 053 PASS/PASS Validation ngày · tu=2026-13-01
shifts-history.test.js 054 PASS/PASS Validation ngày · tu=2026-00-01
shifts-history.test.js 055 PASS/PASS Validation ngày · den=2026-01-00
shifts-history.test.js 056 PASS/PASS Validation ngày · tu=2026-1-1
shifts-history.test.js 057 PASS/PASS Validation ngày · tu=0000-01-01
shifts-history.test.js 058 PASS/PASS Validation ngày · den=2026-12-12T00:00:00Z
shifts-history.test.js 059 PASS/PASS Validation ngày · tu=
shifts-history.test.js 060 PASS/PASS Validation ngày · den=
shifts-history.test.js 061 PASS/PASS Validation ngày · tu=2026-12-12%20
shifts-history.test.js 062 PASS/PASS Validation ngày · tu=2026-12-12&tu=2026-12-12
shifts-history.test.js 063 PASS/PASS Validation ngày · den=2026-12-12&den=2026-12-12
shifts-history.test.js 064 PASS/PASS Validation ngày · tu%5B%5D=2026-12-12
shifts-history.test.js 065 PASS/PASS Validation ngày · den%5Bval%5D=2026-12-12
shifts-history.test.js 066 PASS/PASS Validation ngày · tu=2026-12-13&den=2026-12-12
shifts-history.test.js 067 PASS/PASS Lọc ngày · Fixture bốn biên theo mo_luc và khoảng nửa mở
shifts-history.test.js 068 PASS/PASS Giới hạn · SQL lọc trước LIMIT 200, sắp thứ tự theo ID khi trùng mo_luc
shifts-history.test.js 069 PASS/PASS DTO · Hai trạng thái dùng hai nguồn tiền và GET giữ nguyên fixture
shifts-history.test.js 070 PASS/PASS DTO · Timestamp kiểu Date từ pg trả ISO-8601 UTC
shifts-history.test.js 071 PASS/PASS Ca mở · không có đơn
shifts-history.test.js 072 PASS/PASS Ca mở · chỉ tiền mặt
shifts-history.test.js 073 PASS/PASS Ca mở · chỉ chuyển khoản
shifts-history.test.js 074 PASS/PASS Ca mở · chỉ đơn hủy và pending
shifts-history.test.js 075 PASS/PASS Snapshot · doanh thu thiếu
shifts-history.test.js 076 PASS/PASS Snapshot · mặt kỳ vọng thiếu
shifts-history.test.js 077 PASS/PASS Snapshot · nhiều trường thiếu
shifts-history.test.js 078 PASS/PASS Snapshot · thực nhập thiếu vẫn suy được CK kỳ vọng
shifts-history.test.js 079 PASS/PASS Snapshot · tiền mặt từ đơn suy ra âm
shifts-history.test.js 080 PASS/PASS Snapshot · tiền mặt từ đơn vượt doanh thu
shifts-history.test.js 081 PASS/PASS Snapshot · CK kỳ vọng bằng 0
shifts-history.test.js 082 PASS/PASS Snapshot · doanh thu và CK bằng 0
shifts-history.test.js 083 PASS/PASS Snapshot · ghi chú null, thực nhập và chênh lệch bằng 0
shifts-history.test.js 084 PASS/PASS Snapshot · chênh lệch dương đã lưu khác phép tính hiện tại
shifts-history.test.js 085 PASS/PASS Snapshot · chênh lệch âm sát biên
shifts-history.test.js 086 PASS/PASS Số nguyên · ID và tiền đầu ca sát biên an toàn
shifts-history.test.js 087 PASS/PASS Số nguyên · Tiền mặt kỳ vọng ca mở đúng biên
shifts-history.test.js 088 PASS/PASS Số nguyên · Tổng chính xác vượt biên không serialize ca mở
shifts-history.test.js 089 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: id = 9007199254740993
shifts-history.test.js 090 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: id = 0
shifts-history.test.js 091 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: chi_nhanh_id = 9007199254740993
shifts-history.test.js 092 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: nguoi_dung_id = abc
shifts-history.test.js 093 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: nguoi_dung_id = 0
shifts-history.test.js 094 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: tien_dau_ca = 9007199254740993
shifts-history.test.js 095 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: tien_dau_ca = null
shifts-history.test.js 096 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: doanh_thu_tam_tinh = 9007199254740993
shifts-history.test.js 097 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: tien_ck_tam_tinh = 9007199254740993
shifts-history.test.js 098 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: doanh_thu_ca = 9007199254740993
shifts-history.test.js 099 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: tien_mat_ky_vong = -1
shifts-history.test.js 100 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: tien_ck_thuc_te = 20.5
shifts-history.test.js 101 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: tien_mat_thuc_te = 9007199254740993
shifts-history.test.js 102 PASS/PASS Số nguyên · Một dòng lỗi làm cả request lỗi: tien_chenh_lech = -9007199254740993
shifts-open.test.js 001 PASS/PASS Auth trước parser · thiếu token
shifts-open.test.js 002 PASS/PASS Auth trước parser · token sai
shifts-open.test.js 003 PASS/PASS Auth trước parser · token hết hạn
shifts-open.test.js 004 PASS/PASS Auth trước parser · tài khoản không tồn tại
shifts-open.test.js 005 PASS/PASS Auth trước parser · tài khoản bị khóa
shifts-open.test.js 006 PASS/PASS Auth trước parser · KHACH
shifts-open.test.js 007 PASS/PASS Auth trước parser · CHU_CHUOI
shifts-open.test.js 008 PASS/PASS Validation · body rỗng
shifts-open.test.js 009 PASS/PASS Validation · JSON null
shifts-open.test.js 010 PASS/PASS Validation · array
shifts-open.test.js 011 PASS/PASS Validation · primitive
shifts-open.test.js 012 PASS/PASS Validation · object rỗng
shifts-open.test.js 013 PASS/PASS Validation · thiếu chi nhánh
shifts-open.test.js 014 PASS/PASS Validation · thiếu tiền đầu ca
shifts-open.test.js 015 PASS/PASS Validation · chỉ có chi nhánh trong query
shifts-open.test.js 016 PASS/PASS Validation · ID không hợp lệ \#1
shifts-open.test.js 017 PASS/PASS Validation · ID không hợp lệ \#2
shifts-open.test.js 018 PASS/PASS Validation · ID không hợp lệ \#3
shifts-open.test.js 019 PASS/PASS Validation · ID không hợp lệ \#4
shifts-open.test.js 020 PASS/PASS Validation · ID không hợp lệ \#5
shifts-open.test.js 021 PASS/PASS Validation · ID không hợp lệ \#6
shifts-open.test.js 022 PASS/PASS Validation · ID không hợp lệ \#7
shifts-open.test.js 023 PASS/PASS Validation · ID không hợp lệ \#8
shifts-open.test.js 024 PASS/PASS Validation · ID không hợp lệ \#9
shifts-open.test.js 025 PASS/PASS Validation · tiền đầu ca không hợp lệ \#1
shifts-open.test.js 026 PASS/PASS Validation · tiền đầu ca không hợp lệ \#2
shifts-open.test.js 027 PASS/PASS Validation · tiền đầu ca không hợp lệ \#3
shifts-open.test.js 028 PASS/PASS Validation · tiền đầu ca không hợp lệ \#4
shifts-open.test.js 029 PASS/PASS Validation · tiền đầu ca không hợp lệ \#5
shifts-open.test.js 030 PASS/PASS Validation · tiền đầu ca không hợp lệ \#6
shifts-open.test.js 031 PASS/PASS Validation · tiền đầu ca không hợp lệ \#7
shifts-open.test.js 032 PASS/PASS Validation · tiền đầu ca không hợp lệ \#8
shifts-open.test.js 033 PASS/PASS Validation · trường ngoài whitelist: id
shifts-open.test.js 034 PASS/PASS Validation · trường ngoài whitelist: nguoi_dung_id
shifts-open.test.js 035 PASS/PASS Validation · trường ngoài whitelist: vai_tro
shifts-open.test.js 036 PASS/PASS Validation · trường ngoài whitelist: trang_thai
shifts-open.test.js 037 PASS/PASS Validation · trường ngoài whitelist: mo_luc
shifts-open.test.js 038 PASS/PASS Validation · trường ngoài whitelist: dong_luc
shifts-open.test.js 039 PASS/PASS Validation · trường ngoài whitelist: doanh_thu_ca
shifts-open.test.js 040 PASS/PASS Validation · trường ngoài whitelist: tien_mat_ky_vong
shifts-open.test.js 041 PASS/PASS Validation · trường ngoài whitelist: tien_ck_ky_vong
shifts-open.test.js 042 PASS/PASS Validation · trường ngoài whitelist: tien_mat_thuc_te
shifts-open.test.js 043 PASS/PASS Validation · trường ngoài whitelist: tien_ck_thuc_te
shifts-open.test.js 044 PASS/PASS Validation · trường ngoài whitelist: tien_chenh_lech
shifts-open.test.js 045 PASS/PASS Validation · ghi chú null
shifts-open.test.js 046 PASS/PASS Validation · ghi chú sai kiểu
shifts-open.test.js 047 PASS/PASS Validation · ghi chú có NUL
shifts-open.test.js 048 PASS/PASS Parser · malformed JSON có auth
shifts-open.test.js 049 PASS/PASS Parser · quá giới hạn JSON
shifts-open.test.js 050 PASS/PASS Parser · charset không hỗ trợ
shifts-open.test.js 051 PASS/PASS Parser · encoding không hỗ trợ
shifts-open.test.js 052 PASS/PASS Parser · thiếu Content-Type
shifts-open.test.js 053 PASS/PASS Parser · Content-Type text/plain
shifts-open.test.js 054 PASS/PASS Parser · Mapping nội bộ lỗi transport và bỏ chi tiết lỗi ngoài dự kiến
shifts-open.test.js 055 PASS/PASS Ca mới · Chuẩn hóa ghi chú và trả đủ 14 trường sau COMMIT
shifts-open.test.js 056 PASS/PASS Ca mới · Tiền đầu ca bằng 0 và bỏ ghi chú thì lưu NULL
shifts-open.test.js 057 PASS/PASS Ca mới · MAX_SAFE_INTEGER và ghi chú chỉ có whitespace
shifts-open.test.js 058 PASS/PASS Ca mới · Trả ghi chú từ RETURNING
shifts-open.test.js 059 PASS/PASS Phạm vi · JWT giữ chi nhánh cũ, body dùng đúng chi nhánh đã xác nhận
shifts-open.test.js 060 PASS/PASS Phạm vi · Chi nhánh chỉ lấy từ body và dòng tài khoản được khóa
shifts-open.test.js 061 PASS/PASS Đọc lại dưới khóa · tài khoản biến mất sau auth
shifts-open.test.js 062 PASS/PASS Đọc lại dưới khóa · tài khoản bị khóa sau auth
shifts-open.test.js 063 PASS/PASS Đọc lại dưới khóa · vai trò thay đổi
shifts-open.test.js 064 PASS/PASS Đọc lại dưới khóa · chi nhánh DB không hợp lệ: null
shifts-open.test.js 065 PASS/PASS Đọc lại dưới khóa · chi nhánh DB không hợp lệ: 0
shifts-open.test.js 066 PASS/PASS Đọc lại dưới khóa · chi nhánh DB không hợp lệ: -1
shifts-open.test.js 067 PASS/PASS Đọc lại dưới khóa · chi nhánh DB không hợp lệ: 9007199254740992
shifts-open.test.js 068 PASS/PASS Đọc lại dưới khóa · điều chuyển sau auth, body còn chi nhánh cũ
shifts-open.test.js 069 PASS/PASS Chi nhánh · Body khác dòng tài khoản trả 409 trước khi khóa chi nhánh
shifts-open.test.js 070 PASS/PASS Chi nhánh · chi nhánh không còn tồn tại
shifts-open.test.js 071 PASS/PASS Chi nhánh · chi nhánh tạm nghỉ
shifts-open.test.js 072 PASS/PASS Rollback · unique theo chi nhánh
shifts-open.test.js 073 PASS/PASS Rollback · unique theo người dùng
shifts-open.test.js 074 PASS/PASS Rollback · unique ngoài hai index
shifts-open.test.js 075 PASS/PASS Rollback · constraint đúng tên nhưng sai SQLSTATE
shifts-open.test.js 076 PASS/PASS Rollback · lỗi INSERT ngoài dự kiến
shifts-open.test.js 077 PASS/PASS Rollback · Lỗi hệ thống khi khóa người dùng
shifts-open.test.js 078 PASS/PASS Rollback · Kiểm tra DTO trước COMMIT: INSERT không trả dòng
shifts-open.test.js 079 PASS/PASS Rollback · Kiểm tra DTO trước COMMIT: tiền RETURNING vượt miền
shifts-open.test.js 080 PASS/PASS Rollback · Kiểm tra DTO trước COMMIT: ID RETURNING vượt miền
shifts-open.test.js 081 PASS/PASS Rollback · COMMIT thất bại, helper rollback và release, HTTP trả 500
shifts-open.test.js 082 PASS/PASS Commit · Chưa gửi HTTP khi COMMIT còn chờ
testDatabase.test.js 001 PASS/PASS Thiếu file vẫn từ chối dù process.env có đủ biến
testDatabase.test.js 002 PASS/PASS Thiếu N36_TEST_DB_HOST trong file thì không mở kết nối
testDatabase.test.js 003 PASS/PASS Thiếu N36_TEST_DB_PORT trong file thì không mở kết nối
testDatabase.test.js 004 PASS/PASS Thiếu N36_TEST_DB_NAME trong file thì không mở kết nối
testDatabase.test.js 005 PASS/PASS Thiếu N36_TEST_DB_USER trong file thì không mở kết nối
testDatabase.test.js 006 PASS/PASS Thiếu N36_TEST_DB_PASSWORD trong file thì không mở kết nối
testDatabase.test.js 007 PASS/PASS Mật khẩu chỉ có khoảng trắng bị từ chối trước khi mở kết nối
testDatabase.test.js 008 PASS/PASS N36_TEST_DB_HOST sai thì không mở kết nối
testDatabase.test.js 009 PASS/PASS N36_TEST_DB_PORT sai thì không mở kết nối
testDatabase.test.js 010 PASS/PASS N36_TEST_DB_NAME sai thì không mở kết nối
testDatabase.test.js 011 PASS/PASS N36_TEST_DB_USER sai thì không mở kết nối
testDatabase.test.js 012 PASS/PASS Danh tính thực tế sai database_name thì đóng kết nối
testDatabase.test.js 013 PASS/PASS Danh tính thực tế sai user_name thì đóng kết nối
testDatabase.test.js 014 PASS/PASS Danh tính thực tế sai session_user_name thì đóng kết nối
testDatabase.test.js 015 PASS/PASS Danh tính thực tế sai server_host thì đóng kết nối
testDatabase.test.js 016 PASS/PASS Danh tính thực tế sai server_port thì đóng kết nối
testDatabase.test.js 017 PASS/PASS SQL không trả hàng xác minh thì đóng kết nối
testDatabase.test.js 018 PASS/PASS Từ chối và đóng kết nối khi rolsuper là true
testDatabase.test.js 019 PASS/PASS Từ chối và đóng kết nối khi rolsuper là null
testDatabase.test.js 020 PASS/PASS loiKetNoi được báo an toàn và client được đóng
testDatabase.test.js 021 PASS/PASS loiSql được báo an toàn và client được đóng
testDatabase.test.js 022 PASS/PASS Trả client hợp lệ từ đúng file dù biến bên ngoài có giá trị khác
vouchers.integration.test.js 001 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › GET có mã seed và hai loại mã mới, sắp xếp ID giảm dần [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 002 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › PUT đổi cấu hình và giữ ID, mã, thời điểm tạo, lượt dùng, cờ bật [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 003 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › PATCH lặp lại và chỉ đổi cờ, kể cả mã vừa hết hạn vừa hết lượt [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 004 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › Bốn route dùng quyền của người dùng thật trong DB local [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 005 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › UNIQUE chặn hai POST cùng mã trên các client riêng [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 006 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › FK chi nhánh sai trả 404 và transaction thất bại rollback [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 007 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › PUT chặn giới hạn nhỏ hơn và chấp nhận giới hạn bằng lượt dùng [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 008 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › Tranh chấp mức SQL: PUT chờ tăng lượt rồi kiểm tra bộ đếm mới [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 009 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › Kiểm tra mã công khai đọc giá món và trạng thái mã thật [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 010 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › Timestamp cách một millisecond giữ nguyên qua POST, GET và PUT [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.integration.test.js 011 SKIP/SKIP API quản trị khuyến mãi với PostgreSQL local › Sửa và tắt mã giữ số tiền của đơn lịch sử gắn với mã fixture [SKIP: Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local]
vouchers.test.js 001 PASS/PASS Cả bốn route chỉ cho phép CHU_CHUOI có JWT hợp lệ
vouchers.test.js 002 PASS/PASS GET bao gồm cả mã tắt, hết hạn, chưa hiệu lực, hết lượt và sắp ID giảm dần
vouchers.test.js 003 PASS/PASS POST mã phần trăm trim mã, giữ hoa/thường và áp dụng giá trị mặc định
vouchers.test.js 004 PASS/PASS POST số tiền cố định gán CN2 tạm nghỉ, nhận cờ false và lịch trong quá khứ
vouchers.test.js 005 PASS/PASS POST chấp nhận ngày nhuận và hai mốc cách nhau đúng một millisecond
vouchers.test.js 006 PASS/PASS Dùng timestamp UTC từ response POST và GET để PUT thành công
vouchers.test.js 007 PASS/PASS POST và PUT từ chối phần giây vượt millisecond ở cả hai mốc
vouchers.test.js 008 PASS/PASS POST và PUT từ chối hai mốc cùng thời điểm dù ghi khác múi giờ
vouchers.test.js 009 PASS/PASS POST nhận cấu hình phần trăm với mã 20 ký tự, trần giảm và giới hạn tối đa
vouchers.test.js 010 PASS/PASS POST trùng mã cùng chuỗi trả 409, kể cả khi hai request cùng tạo
vouchers.test.js 011 PASS/PASS POST và PUT trả 404 khi FK chi nhánh không tồn tại
vouchers.test.js 012 PASS/PASS PUT đổi đầy đủ cấu hình và giữ mã, số lượt đã dùng, cờ bật và thời điểm tạo
vouchers.test.js 013 PASS/PASS PUT kiểm tra lượt trên dòng khóa, chặn giới hạn nhỏ hơn và cho giới hạn bằng
vouchers.test.js 014 PASS/PASS PUT yêu cầu mọi trường cấu hình, kể cả hai trường nullable
vouchers.test.js 015 PASS/PASS PUT từ chối trường bất biến, cờ bật và cả ma của mã chưa dùng
vouchers.test.js 016 PASS/PASS PATCH có thể bật mã hết hạn hoặc hết lượt, lặp lại an toàn và chỉ đổi cờ
vouchers.test.js 017 PASS/PASS PUT và PATCH trả 404 cho ID không tồn tại, 400 cho ID không hợp lệ
vouchers.test.js 018 PASS/PASS POST và PATCH từ chối body sai kiểu hoặc các trường ngoài danh sách
vouchers.test.js 019 PASS/PASS Các route ghi quản trị trả 400 VALIDATION cho JSON sai cú pháp hoặc JSON nguyên thủy
vouchers.test.js 020 PASS/PASS POST và PUT kiểm loại giảm, mức tiền, ngưỡng, trần, giới hạn và chi nhánh
vouchers.test.js 021 PASS/PASS POST và PUT từ chối ngày giờ không tồn tại hoặc hai mốc không tăng
vouchers.test.js 022 PASS/PASS POST kiem-tra công khai giữ kết quả báo giá và lỗi mã sau khi quản trị bật cờ
```

</details>

## T. Tổng hợp và chờ BA/PO nghiệm thu

| Nhiệm vụ | Phạm vi file đã sửa/thêm trong bước, có thể lặp ở bước sau |
| --- | --- |
| 03.02 | `backend/src/utils/orderInput.js`, `backend/src/services/pricing.js`, `backend/src/services/pricingService.js`, `backend/test/order-pricing.test.js` |
| 03.03 | `backend/src/app.js`, `backend/src/routes/orders.js`, `backend/src/routes/vouchers.js`, `backend/src/controllers/orderController.js`, `backend/src/controllers/voucherController.js`, `backend/src/services/quoteService.js`, `backend/src/utils/orderInput.js`, `backend/test/order-quote.test.js`, `backend/test/support/orderHttpMock.js` |
| 03.04 | `backend/src/controllers/orderController.js`, `backend/src/routes/orders.js`, `backend/src/services/orderReplay.js`, `backend/test/order-create.test.js`, `backend/test/support/orderHttpMock.js` |
| 03.05 | `backend/src/controllers/orderController.js`, `backend/src/services/pricingService.js`, `backend/src/services/pricing.js`, `backend/test/support/orderHttpMock.js`, `backend/test/order-transaction.test.js`, `backend/test/order-create.test.js` |

Cập nhật bốn tài liệu được duyệt, giữ nguyên mục 1–13 của contract và UC-04. Thay đổi JavaScript nằm ở pricing, quote/check, create và test mới. Bảo toàn module ca, nhân viên, chi nhánh, C14, voucher quản trị, báo cáo, auth/errorHandler/db.js, guard/adapter, schema/seed, app client, Postman và deploy config. Bốn bộ test cũ và các suite baseline khác giữ expectation. Không stage, commit hoặc thay đổi hạ tầng.

| KT | Ghi nhận thực tế 03.02–03.05 |
| --- | --- |
| KT-01 | Giữ engine giá DB và công thức P1, chặn chọn trùng, hai enum, UUID/unique, transaction helper, snapshot, khóa ca và UPDATE voucher. F01/F02/F04/F06/F07/F08/F12 giữ nền đã làm. |
| KT-02 | Bổ sung unit và HTTP mock cho F01–F14, fault-injection, oracle và Double Verification Gate. PostgreSQL 03.06 còn chờ. |
| KT-03 | Sửa F10/F13, nhóm required/multiple, validation, chuẩn hóa parser, quyền create và tiền chính xác theo D01–D07/D11/D13. |
| KT-04 | Hoàn thiện replay đúng cùng UUID và intent sau điều kiện vận hành đổi theo UC-01, giữ DTO và kiểm mã công khai. |
| KT-05 | Bổ sung comparator ngữ cảnh, lookup sau khóa/vận hành, isolation rõ và đồng hồ voucher theo D08–D12. Giữ contract §9.7. |
| KT-06 | Gói này hoàn thiện ba API P1 đã có. |

Tỷ lệ tạm tính P1 giữ **70%**. Cảnh báo mã đơn `LPAD` thuộc D13 được ghi backlog. Từ schema hiện tại, replay không thể phát hiện chắc chắn mọi trường hợp FK khách/voucher mất mà dữ liệu còn lại tương đương guest/không mã. Mất kết nối đúng COMMIT vẫn có thể chưa xác định trạng thái giao dịch. Đọc lại trước khi quyết định retry, giữ UUID/payload/principal, tránh phát UUID mới khi yêu cầu cũ chưa rõ.

### Ma trận dự kiến 03.06

| Nhóm | Acceptance PostgreSQL cần kiểm |
| --- | --- |
| Giá server, snapshot | Hai HTTP create thật với UUID khác nhau, giá giả root/dòng, giá 0 và cùng cấu hình cho giá/chi tiết giống nhau. Đọc oracle trực tiếp. Đổi catalog fixture rồi kiểm lịch sử nguyên trạng. |
| Idempotency | Cùng/khác intent và principal, reorder/đa tập, cạnh tranh hai transaction cùng UUID, nhánh catch constraint, ca đóng/bàn tắt/voucher đổi, lỗi vận chuyển và lookup trước retry. |
| Tạo đơn–chốt ca | Bốn thứ tự commit/rollback. Hai HTTP thật, PID/blocker/waiter, mẫu câu SQL và `pg_blocking_pids`. Oracle độc lập kiểm ca/đơn pending và snapshot. |
| Voucher | Last voucher với hai ca khác chi nhánh, admin PUT/PATCH cạnh tranh create, đồng hồ `now()` tại hai cận TIMESTAMPTZ, guard cờ/hạn/lượt, giá trị/thương mại đọc trước theo §9.7. |
| Rollback | Tiêm ở bảy điểm, oracle ngoài transaction đối chiếu đơn, detail, lựa chọn, log, lượt và ca. Ghi rõ nếu kết quả COMMIT chưa xác định. |
| Mã đơn | Dùng SQL đọc với literal/CTE kiểm `LPAD(10000::text,4,'0')` và nguy cơ trùng phần đuôi cùng ngày. Không tăng/reset sequence, sửa lịch sử hoặc migration. |
| Dữ liệu và regression | PostgreSQL local đã duyệt `127.0.0.1:5432`, `nhom36_test`, `nhom36_tester`, SSL tắt, cấu hình test riêng. Guard/adapter, marker và ID fixture, cleanup theo FK, snapshot 19 bảng, oracle, lượt SQL liên module và hai vòng xác minh độc lập theo phạm vi 03.06. |

Dependency P3 gồm đúng một alias, số JSON và lựa chọn set theo hai cờ, voucher giữ case, hiển thị giá 0 và tiền server, lưu UUID/payload/principal trước gửi, 200/201/409 và phục hồi qua restart. P2 hiển thị đơn `CHO_PHA` theo chi nhánh, tên/giá snapshot, hai phương thức thanh toán và pending chặn chốt. Bàn giao app chính thức ở giai đoạn 8.

**Trạng thái.** 03.02–03.05 đã được BA/PO review và người dùng nghiệm thu. Checkpoint chính thức **27/71 (38,03%)**, giai đoạn 3 **5/7**. 03.06 ghi kết quả riêng tại mục U. Commit message đề xuất khi tới lượt đóng gói là `feat(p4): harden server pricing and order replay`.

## U. W13-FINAL-03.06 · PostgreSQL integration và concurrency QA

**13/12/2026 · BLOCKED ở Double Verification Gate.** Vòng 1 đạt 625 test mặc định, 50 order SQL và 75 SQL hồi quy. Vòng 2 đạt 625 test mặc định. Suite order dừng tại DQ-01 do teardown trả `ERR_ASSERTION` và snapshot toàn DB còn một bộ fixture. Chẩn đoán chỉ đọc xác định 47 dòng fixture. Số dòng và SHA-256 của phần dữ liệu có sẵn khớp cả 19 bảng khi lọc ra cohort fixture trong truy vấn. Có 0 phiên PostgreSQL khác. 03.06 chờ xử lý cleanup và nghiệm thu.

### Baseline, môi trường và fixture

- Nhánh `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Index trống. Đầu lượt có đúng 19 đường dẫn, 11 tracked và 8 untracked. Người dùng đã nghiệm thu 03.02–03.05. Manifest 81 file mục S và SHA-256 bốn tài liệu BA/PO đã nhận đều khớp khi vào lượt.
- Node v24.11.1, npm 11.6.2. SQL xác nhận PostgreSQL 15.20, `current_database()=nhom36_test`, `current_user=session_user=nhom36_tester`, `127.0.0.1:5432`, SSL tắt và không có quyền superuser. Catalog khớp 19 bảng, hai UNIQUE đơn, hai partial unique ca, hai unique index lựa chọn, các CHECK voucher, snapshot và tiền. Trước các lượt thử, sequence mã đơn ở 1 với `is_called=false`.
- Express thật dùng adapter đã nghiệm thu, listener loopback/port động, JWT riêng từng phiên, scope riêng từng request để quan sát SQL, PID và điều khiển gate. Test mặc định đăng ký 50 SKIP trước khi nạp support, app hoặc kết nối. [Suite](../../../backend/test/orders.integration.test.js) · [Support](../../../backend/test/support/orderIntegration.js) · [Guard](../../../backend/test/support/testDatabase.js) · [Adapter](../../../backend/test/support/integrationDatabase.js)
- Fixture dùng marker ngẫu nhiên và ID thực theo case. UUID được đăng ký riêng để thu hồi cả đơn mất response. Cleanup kiểm marker, ID, FK, dữ liệu tham chiếu ngoài fixture và phiên còn kết nối trước khi xóa. SQL fixture có kiểm soát dùng cho đổi giá, dữ liệu legacy và đặt HOAN_TAT trước khi gọi PATCH chốt. Phép thử nghiệp vụ quote, check và create đi qua HTTP.

### Ma trận acceptance và oracle

Quote là `POST /api/don-hang/tam-tinh`, check là `POST /api/ma-giam-gia/kiem-tra`, create là `POST /api/don-hang`. Oracle đọc cấu hình và dữ liệu commit qua phiên độc lập, lấy tiền dạng text và tính kỳ vọng bằng BigInt. Chốt và quản trị voucher dùng các route thật.

| Case | F | D | Endpoint | Oracle và kết quả V1 | Bằng chứng khóa | V1 | V2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A01–A03 | F01, F04, F08, F12 | D04, D05, D11, D13 | Quote, create | Giá 29.000/41.000 theo bàn; dòng giá 0, phụ thu, số lượng 99 và dòng giống nhau; hai phương thức; SQL đọc giá theo FK và tính BigInt độc lập. Hai đơn sạch/giá giả cùng tổng 72.600, giảm 10.000, thanh toán 62.600. | — | PASS | PASS |
| A04–A05 | F02, F03, F05, F07, F12 | D01, D02, D05, D12 | Quote, check, create | Bốn tổ hợp cờ option, từ chối trùng/ngừng dùng/khác nhóm/không gán; không bán/hết hàng, bàn và chi nhánh vô hiệu, quote/check vẫn đọc khi thiếu ca. | — | PASS | PASS |
| A06–A08 | F04, F05, F06, F08, F10 | D04, D05, D08, D10, D11 | Quote, check, create | Giá đổi từ 29.000 lên 37.000 giữa hai lần gọi; snapshot lịch sử giữ nguyên khi đổi tên/giá/voucher; cấu hình giá và lượng ở mức biên cho tổng 1.188.000.000; BIGINT 9.007.199.254.740.993 trong voucher trả 500 cả ba API. | — | PASS | PASS |
| B01–B05 | F05, F06, F13 | D03–D06, D11–D13 | Quote, check, create | Sáu lỗi check giữ 200; quote/create 400 tương ứng; trim và case-sensitive; cap 7.000, cố định 6.000, kẹp 72.600, làm tròn 0; snapshot 19 bảng khi còn fixture; alias/JSON/kiểu ID/dòng null/payment/role/JWT. | — | PASS | PASS |
| C01–C04 | F07, F08, F10, F12, F13 | D03, D04, D06–D10, D13 | Create | 201 sáu field; replay 200 giữ đa tập, default, UUID/ghi chú và thứ tự lựa chọn; đổi intent hoặc principal trả 409 chung; JWT hỏng bị chặn trước lookup; snapshot toàn phần cho các lượt replay. | — | PASS | PASS |
| C05–C08 | F08, F10, F11 | D07–D10, D12 | Create, chốt ca | Replay giữ tiền/trạng thái sau thay đổi vận hành; thiếu chi tiết/FK voucher/chi nhánh bàn không nhất quán trả 409; hủy nhận HTTP rồi đọc lại đơn đã commit; retry sau rollback nằm ở H01–H07. | Gate adapter và oracle commit | PASS | C05–C07 PASS; C08 chưa chạy |
| DQ-01–07 | F07, F09, F10, F11, F12 | D07–D10, D12, D13 | Create, chốt ca | Một header/detail/log hợp lệ; cùng ca chờ ca, khác ca đụng UUID; catch chính xác constraint; lỗi mã đơn khác UUID; lookup hồi phục sau đóng ca. | Observer PID, SQL thật hoặc gate theo bảng dưới | PASS | DQ-01 FAIL ở teardown; DQ-02–07 chưa chạy |
| E01–E04 | F07, F09, F11, F12 | D12, D13 | Create, chốt ca | Bốn thứ tự commit/rollback, pending kèm ma_don ngoài error, kiểm trạng thái và số tiền ca bằng SQL; hai payment lưu ở A03, đối soát HOAN_TAT kiểm hồi quy ca. | 12 quan sát khóa mỗi vòng cho DQ/E/FQ cộng lại | PASS | Chưa chạy |
| FQ-01–08 | F06, F07, F09, F10, F11, F14 | D05, D07, D08, D12 | Create, PATCH/PUT voucher | Tổng +1 cho lượt cuối; admin cập nhật cờ/hạn/lượt/giá-trần-ngưỡng/phạm vi; guard cuối giữ §9.7; replay không tiêu thụ thêm. | UPDATE/SELECT FOR UPDATE hoặc admin commit khi create dừng sau đọc | PASS | Chưa chạy |
| G01–G03 | F06, F09, F14 | D11, D12 | Create | Mốc SQL theo microsecond; cả hai cận bao gồm; khi đồng hồ thực qua hạn, transaction vẫn xét mốc bắt đầu. | Tiến trình đọc thời gian SQL và gate câu lệnh | PASS | Chưa chạy |
| H01–H08 | F07–F11 | D07, D08, D12 | Create | ROLLBACK cùng PID, snapshot 19 bảng khi còn fixture, retry 201; observer độc lập và HTTP chờ COMMIT. | Gate tại dấu vết SQL thật | PASS | Chưa chạy |
| I01 | F10, F11, F12 | D13 | SQL đọc, thêm DQ-07 qua create | 1000, 10000, 10001 cùng hậu tố 1000. UNIQUE mã đơn thực ngăn hai mã trùng. | CTE đọc; DQ-07 SQLSTATE 23505 | PASS | Chưa chạy |

C01 có 1 đơn, 3 chi tiết, 10 lựa chọn, 1 log và 1 lượt, principal KHACH. C02 replay cùng đa tập trả 200 và thay bội số trả 409, đều giữ nguyên snapshot. C03 đổi bàn/chi nhánh/món/lượng/option/topping/ghi chú/voucher/payment trả 409 chung. C04 xác minh cùng khách và guest cùng ngữ cảnh trả 200, các chiều đổi principal trả 409, field tự khai không gán khách và JWT sai trả 401 trước lookup. C05 giữ đơn và tiền lịch sử qua điều kiện vận hành. C06 kiểm ba trạng thái legacy hợp lệ theo schema. C07 hủy nhận HTTP trước COMMIT, xác minh COMMIT thật và replay 200, dữ liệu giữ 1 đơn/1 detail/2 snapshot/1 log/1 lượt. H01–H07 kiểm C08 với cùng UUID sau rollback.

### UUID, chốt ca và voucher đồng thời

Observer dùng phiên thứ ba. Cả 12 quan sát V1 có `wait_event_type=Lock` và `wait_event=transactionid`. `pg_blocking_pids(waiter_pid)` chứa đúng blocker trước khi nhả gate.

| Case | PID blocker → waiter | Tài nguyên chờ | Kết quả V1 |
| --- | --- | --- | --- |
| DQ-01 | 24500 → 19436 | Khóa ca mở | 201 / 200; 1 đơn, 1 lượt |
| DQ-02 | 15240 → 22476 | Khóa ca mở | 201 / 409 MA_CLIENT_XUNG_DOT; 1 đơn, 1 lượt |
| DQ-03 | 18620 → 8004 | uq_don_hang_ma_client tại INSERT | 201 / 409; loser nhận 23505 và rollback trước lookup mới |
| DQ-04 | 14964 → 19388 | uq_don_hang_ma_client tại INSERT | 500 / 201; UUID được giải phóng, 0 lượt |
| DQ-05 | 15992 → 23848 | uq_don_hang_ma_client tại INSERT | SQL competitor commit; HTTP 200 sau 23505 và rollback |
| E01 | 23020 → 9248 | Chốt chờ dòng ca | Create 201, chốt 409 CON_DON_CHUA_KET_THUC, ma_don ngoài error, ca mở |
| E02 | 21588 → 612 | Create chờ dòng ca | Chốt 200, create 409 CHUA_MO_CA, ca đóng, 0 đơn và 0 lượt |
| E03 | 24176 → 18748 | Chốt chờ dòng ca | Create 500, chốt 200, ca đóng, 0 đơn và 0 lượt |
| E04 | 19628 → 15224 | Create chờ dòng ca | Chốt 500, create 201, ca mở, 1 đơn và 1 lượt |
| FQ-01 | 14756 → 7372 | UPDATE voucher | 201 / 400 MA_HET_LUOT; 1 đơn, 1 lượt |
| FQ-02 | 5188 → 23424 | UPDATE voucher | 500 / 201; 1 đơn, 1 lượt |
| FQ-04b | 21988 → 12160 | SELECT da_dung FOR UPDATE | Create 201, PUT 409 SO_LUOT_NHO_HON_DA_DUNG, 2/2 lượt |

<details>
<summary>SQL đang chờ ghi tại V1, chỉ có placeholder</summary>

```sql
SELECT id::text AS id FROM ca_lam WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO' FOR UPDATE
INSERT INTO don_hang (chi_nhanh_id, ban_id, khach_id, ca_lam_id, ma_giam_gia_id, trang_thai, tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, ghi_chu, ma_client) VALUES ($1, $2, $3, $4, $5, 'CHO_PHA', $6, $7, $8, $9, $10, $11) RETURNING id::text AS id, ma_don, trang_thai, tong_tien_hang::text AS tong_tien_hang, tien_giam::text AS tien_giam, thanh_tien::text AS thanh_tien
SELECT trang_thai, chi_nhanh_id::text AS chi_nhanh_id, nguoi_dung_id::text AS nguoi_dung_id, tien_dau_ca::text AS tien_dau_ca, mo_luc, ghi_chu FROM ca_lam WHERE id = $1 FOR UPDATE
UPDATE ma_giam_gia SET da_dung = da_dung + 1 WHERE id = $1 AND dang_bat AND now() BETWEEN tu_luc AND den_luc AND da_dung < so_luot_toi_da RETURNING id
SELECT da_dung FROM ma_giam_gia WHERE id = $1 FOR UPDATE
```

</details>

DQ-05 dùng một POST thật và một transaction SQL competitor có `ca_lam_id=null` theo schema để giữ cùng intent. Hai POST thật cùng bàn thường chờ khóa ca như DQ-01. DQ-06 không phát sinh lock wait tại gate. Lookup đầu 0 dòng, POST đối thủ commit, SQL fixture đặt HOAN_TAT, PATCH chốt commit, đọc ca 0 dòng, lookup phục hồi 1 dòng, replay 200. DQ-07 quan sát `23505 uq_don_hang_ma_don` và 409 `DU_LIEU_DA_TON_TAI` trên HTTP create.

FQ-03/04a/05/06/07 giữ create sau SELECT voucher và trước INSERT. PATCH/PUT đã hoàn tất trước khi nhả create. Tắt, hạ cap xuống bằng số đã dùng hoặc đổi hạn ra ngoài mốc giao dịch làm guard cuối trả 400 `MA_HET_LUOT`. Hạn mới còn hợp lệ thì create 201. Đổi cấu hình thương mại hoặc phạm vi vẫn giữ phép tính đã đọc nếu guard cuối đạt. FQ-08 replay 200 sau hết lượt hoặc tắt, UUID mới lần lượt nhận `MA_HET_LUOT` hoặc `MA_TAT`, số lượt giữ nguyên. [Hợp đồng voucher](../../api-contract.md#97-tương-thích-với-kiểm-tra-mã-và-đơn-hàng)

### Đồng hồ, rollback và LPAD

G01 đo cận bằng microsecond trong SQL. Khoảng so với mốc bắt đầu giao dịch `[0,+1]` và `[-1,0]` trả 201. `[+1,+2]` và `[-2,-1]` trả 400 `MA_HET_HAN`. G02 V1 ghi mốc giao dịch `2026-12-13 00:45:30.008297+07`, hết hạn `2026-12-13 00:45:30.258297+07`, đồng hồ tại guard `2026-12-13 00:45:30.260206+07`. SQL ghi `tx_eligible=true` và `wall_expired=true`, create 201 và voucher tăng một. G03 bắt đầu sau hạn trả 400 ở lần đọc trước INSERT.

| Case | Điểm tiêm lỗi | Thao tác SQL đã chạy | HTTP lỗi / retry |
| --- | --- | --- | --- |
| H01 | Sau header | INSERT 1 dòng | 500 / 201 |
| H02 | Sau detail | INSERT 1 dòng | 500 / 201 |
| H03 | Sau snapshot option | INSERT 1 dòng | 500 / 201 |
| H04 | Sau snapshot topping | INSERT 1 dòng | 500 / 201 |
| H05 | Sau log | INSERT 1 dòng | 500 / 201 |
| H06 | Sau tăng lượt | UPDATE 1 dòng | 500 / 201 |
| H07 | Trước COMMIT | Đủ bước ghi, chưa gửi COMMIT | 500 / 201 |

H01–H07 có ROLLBACK cùng client, đóng phiên, hash 19 bảng trước/sau rollback bằng nhau khi fixture còn tồn tại. Retry chỉ tạo một đơn hợp lệ. H08 observer chưa thấy đơn/lượt mới và HTTP còn chờ trước COMMIT, sau COMMIT thấy đơn và HTTP 201. I01 chỉ SELECT literal. `1 → 0001`, `999 → 0999`, `1000 → 1000`, `9999 → 9999`, `10000 → 1000` và `10001 → 1000`. Mã cùng ngày có thể trùng đuôi sau 9.999, UNIQUE ngăn hai mã trùng như DQ-07. Sequence có thể tiến cả khi rollback và nằm ngoài hash dữ liệu.

### Double Verification Gate và danh tính test

Mỗi file chạy bằng một tiến trình mới với `node --test --test-isolation=none --test-reporter=tap backend/test/<file>`. Bảy cờ `N36_ORDER_SQL_TEST`, `N36_SHIFT_SQL_TEST`, `N36_BRANCH_SQL_TEST`, `N36_EMPLOYEE_SQL_TEST`, `N36_PRODUCT_SQL_TEST`, `N36_VOUCHER_SQL_TEST`, `N36_REPORT_SQL_TEST` bằng 0 khi chạy mặc định. Bật đúng một cờ theo suite trong lượt SQL. Report luôn bằng 0. Tắt cờ sau từng suite.

| File mặc định | PASS V1 / V2 | FAIL V1 / V2 | SKIP V1 / V2 | Đối chiếu |
| --- | --- | --- | --- | --- |
| `auth.test.js` | 8 / 8 | 0 / 0 | 0 / 0 | Khớp |
| `branches.integration.test.js` | 0 / 0 | 0 / 0 | 6 / 6 | Khớp |
| `branches.test.js` | 14 / 14 | 0 / 0 | 0 / 0 | Khớp |
| `core.test.js` | 9 / 9 | 0 / 0 | 0 / 0 | Khớp |
| `employees.integration.test.js` | 0 / 0 | 0 / 0 | 15 / 15 | Khớp |
| `employees.test.js` | 33 / 33 | 0 / 0 | 0 / 0 | Khớp |
| `integrationDatabase.test.js` | 8 / 8 | 0 / 0 | 0 / 0 | Khớp |
| `order-create.test.js` | 40 / 40 | 0 / 0 | 0 / 0 | Khớp |
| `order-pricing.test.js` | 12 / 12 | 0 / 0 | 0 / 0 | Khớp |
| `order-quote.test.js` | 13 / 13 | 0 / 0 | 0 / 0 | Khớp |
| `orders.integration.test.js` | 0 / 0 | 0 / 0 | 50 / 50 | Khớp |
| `orderState.test.js` | 17 / 17 | 0 / 0 | 0 / 0 | Khớp |
| `order-transaction.test.js` | 15 / 15 | 0 / 0 | 0 / 0 | Khớp |
| `pricing.test.js` | 36 / 36 | 0 / 0 | 0 / 0 | Khớp |
| `products.integration.test.js` | 0 / 0 | 0 / 0 | 12 / 12 | Khớp |
| `products-rbac.test.js` | 31 / 31 | 0 / 0 | 0 / 0 | Khớp |
| `reports.test.js` | 5 / 5 | 0 / 0 | 6 / 6 | Khớp |
| `shifts.integration.test.js` | 0 / 0 | 0 / 0 | 31 / 31 | Khớp |
| `shifts.test.js` | 44 / 44 | 0 / 0 | 0 / 0 | Khớp |
| `shifts-close.test.js` | 112 / 112 | 0 / 0 | 0 / 0 | Khớp |
| `shifts-history.test.js` | 102 / 102 | 0 / 0 | 0 / 0 | Khớp |
| `shifts-open.test.js` | 82 / 82 | 0 / 0 | 0 / 0 | Khớp |
| `testDatabase.test.js` | 22 / 22 | 0 / 0 | 0 / 0 | Khớp |
| `vouchers.integration.test.js` | 0 / 0 | 0 / 0 | 11 / 11 | Khớp |
| `vouchers.test.js` | 22 / 22 | 0 / 0 | 0 / 0 | Khớp |
| **25 file** | **625 / 625** | **0 / 0** | **131 / 131** | **756/756 khớp** |

Đối chiếu tên đầy đủ gồm tên nhóm cha, vị trí trong file, trạng thái, lý do SKIP, exit, cancelled và todo. Bỏ 50 ca SKIP order mới, 706 danh tính/trạng thái mặc định khớp nguyên bảng mục S. [Danh tính 706 test](#s-double-verification-gate)

| File opt-in | V1 PASS / FAIL / SKIP | V2 PASS / FAIL / SKIP |
| --- | --- | --- |
| `orders.integration.test.js` | 50 / 0 / 0 | 17 / 1 / 32 |
| `branches.integration.test.js` | 6 / 0 / 0 | Chưa chạy |
| `employees.integration.test.js` | 15 / 0 / 0 | Chưa chạy |
| `products.integration.test.js` | 12 / 0 / 0 | Chưa chạy |
| `shifts.integration.test.js` | 31 / 0 / 0 | Chưa chạy |
| `vouchers.integration.test.js` | 11 / 0 / 0 | Chưa chạy |
| **Tổng SQL** | **125 / 0 / 0** | **17 / 1 / 32** |

V1 ghi 750 PASS riêng biệt qua mặc định và SQL. V2 có 17 ca order đầu khớp danh tính và trạng thái với V1. 32 ca SKIP do dừng sau lỗi. Hook kiểm snapshot cuối suite báo lỗi ngoài số 1 FAIL của test case. Cancelled và todo đều bằng 0. Năm suite hồi quy SQL V2 chưa chạy. Chưa có cặp PASS để đối chiếu các ca concurrency.

<details>
<summary>125 danh tính PostgreSQL và kết quả V1/V2</summary>

```text
orders.integration.test.js 001 PASS/PASS A01 branch price is selected by table on real quote
orders.integration.test.js 002 PASS/PASS A02 two real orders ignore eight client prices and persist exact snapshots
orders.integration.test.js 003 PASS/PASS A03 zero base price, duplicates, quantities and both payment methods
orders.integration.test.js 004 PASS/PASS A04 required and multiple groups with invalid options and toppings
orders.integration.test.js 005 PASS/PASS A05 invalid catalog and operating conditions, quote and check without a shift
orders.integration.test.js 006 PASS/PASS A06 real create recalculates after price changes between quote and submit
orders.integration.test.js 007 PASS/PASS A07 catalog and voucher changes leave historical snapshots unchanged
orders.integration.test.js 008 PASS/PASS A08 money boundary allowed by schema and out-of-range BIGINT voucher
orders.integration.test.js 009 PASS/PASS B01 B02 six business voucher outcomes, trim and case sensitivity
orders.integration.test.js 010 PASS/PASS B03 B04 percentage, cap, floor, clamp and quote/check read-only on all 19 tables
orders.integration.test.js 011 PASS/PASS B05 input aliases, malformed JSON, payment and real JWT roles
orders.integration.test.js 012 PASS/PASS C01 C02 exact six-field DTO and normalized multiset replay
orders.integration.test.js 013 PASS/PASS C03 changed table, branch, cart, notes, voucher and payment never disclose the old order
orders.integration.test.js 014 PASS/PASS C04 guest and customer principals are bound before replay
orders.integration.test.js 015 PASS/PASS C05 replay survives closed shift, inactive branch/table, stock, pricing and voucher changes
orders.integration.test.js 016 PASS/PASS C06 schema-allowed legacy detail, voucher and branch inconsistencies fail closed
orders.integration.test.js 017 PASS/PASS C07 HTTP response aborted before commit, replay after durable order
orders.integration.test.js 018 PASS/FAIL DQ-01 concurrent UUID with one shift
orders.integration.test.js 019 PASS/SKIP-DỪNG DQ-02 concurrent UUID with one shift
orders.integration.test.js 020 PASS/SKIP-DỪNG DQ-03 concurrent UUID with distinct shifts
orders.integration.test.js 021 PASS/SKIP-DỪNG DQ-04 concurrent UUID with distinct shifts
orders.integration.test.js 022 PASS/SKIP-DỪNG DQ-05 exact UNIQUE catch replays HTTP against a schema-valid SQL competitor
orders.integration.test.js 023 PASS/SKIP-DỪNG DQ-06 early UUID lookup misses, then close commits and recovery finds the order
orders.integration.test.js 024 PASS/SKIP-DỪNG DQ-07 a real order-code UNIQUE violation is not misclassified as UUID replay
orders.integration.test.js 025 PASS/SKIP-DỪNG E01 real create and close serialize on the shift row
orders.integration.test.js 026 PASS/SKIP-DỪNG E02 real create and close serialize on the shift row
orders.integration.test.js 027 PASS/SKIP-DỪNG E03 real create and close serialize on the shift row
orders.integration.test.js 028 PASS/SKIP-DỪNG E04 real create and close serialize on the shift row
orders.integration.test.js 029 PASS/SKIP-DỪNG FQ-01 two shifts contend for the last voucher use
orders.integration.test.js 030 PASS/SKIP-DỪNG FQ-02 two shifts contend for the last voucher use
orders.integration.test.js 031 PASS/SKIP-DỪNG FQ-03 admin disables a voucher after the real create read
orders.integration.test.js 032 PASS/SKIP-DỪNG FQ-04a admin reduces the cap before create evaluates its final guard
orders.integration.test.js 033 PASS/SKIP-DỪNG FQ-04b admin waits on the voucher and rejects a cap below the newest count
orders.integration.test.js 034 PASS/SKIP-DỪNG FQ-05a updated validity is evaluated against the create transaction time
orders.integration.test.js 035 PASS/SKIP-DỪNG FQ-05b updated validity is evaluated against the create transaction time
orders.integration.test.js 036 PASS/SKIP-DỪNG FQ-06 changed commercial terms do not reprice the already-read order
orders.integration.test.js 037 PASS/SKIP-DỪNG FQ-07 changed voucher branch scope does not alter an already-read order
orders.integration.test.js 038 PASS/SKIP-DỪNG FQ-08 replay does not spend a use after the cap is reached or the voucher is disabled
orders.integration.test.js 039 PASS/SKIP-DỪNG G01 both inclusive TIMESTAMPTZ bounds and one microsecond outside each bound
orders.integration.test.js 040 PASS/SKIP-DỪNG G02 wall clock passes expiry while PostgreSQL transaction time remains eligible
orders.integration.test.js 041 PASS/SKIP-DỪNG G03 a transaction that starts after expiration rejects before INSERT
orders.integration.test.js 042 PASS/SKIP-DỪNG H01 C08 real rollback and same UUID retry at header
orders.integration.test.js 043 PASS/SKIP-DỪNG H02 C08 real rollback and same UUID retry at detail
orders.integration.test.js 044 PASS/SKIP-DỪNG H03 C08 real rollback and same UUID retry at option
orders.integration.test.js 045 PASS/SKIP-DỪNG H04 C08 real rollback and same UUID retry at topping
orders.integration.test.js 046 PASS/SKIP-DỪNG H05 C08 real rollback and same UUID retry at log
orders.integration.test.js 047 PASS/SKIP-DỪNG H06 C08 real rollback and same UUID retry at voucherUse
orders.integration.test.js 048 PASS/SKIP-DỪNG H07 C08 real rollback and same UUID retry at commit
orders.integration.test.js 049 PASS/SKIP-DỪNG H08 HTTP remains pending and PostgreSQL hides data until real COMMIT
orders.integration.test.js 050 PASS/SKIP-DỪNG I01 LPAD suffix collisions past 9999 using read-only SQL
branches.integration.test.js 001 PASS/CHƯA-CHẠY CN-SQL-01 · Chủ chuỗi và oracle SQL độc lập
branches.integration.test.js 002 PASS/CHƯA-CHẠY CN-SQL-02 · Quản lý A chỉ thấy A, kể cả khi query chi nhánh B hoặc trạng thái
branches.integration.test.js 003 PASS/CHƯA-CHẠY CN-SQL-03 · JWT cũ chỉ thấy B sau khi điều chuyển fixture bằng SQL
branches.integration.test.js 004 PASS/CHƯA-CHẠY CN-SQL-04 · Chi nhánh tạm nghỉ, giờ thập phân và SĐT nullable
branches.integration.test.js 005 PASS/CHƯA-CHẠY CN-SQL-05 · RBAC, JWT cũ sau khóa và tài khoản không tồn tại
branches.integration.test.js 006 PASS/CHƯA-CHẠY CN-SQL-06 · Route bàn cũ khớp SQL, trả rỗng và giữ quyền theo chi nhánh
employees.integration.test.js 001 PASS/CHƯA-CHẠY GET / danh sách khớp oracle SQL độc lập, ca đóng xuyên chi nhánh và ca mở bị loại
employees.integration.test.js 002 PASS/CHƯA-CHẠY POST / lưu giá trị server, bcrypt 10, đăng nhập fixture, email null và phân biệt hoa thường
employees.integration.test.js 003 PASS/CHƯA-CHẠY POST / trùng SĐT-email trên toàn bảng và lỗi chi nhánh không tạo tài khoản
employees.integration.test.js 004 PASS/CHƯA-CHẠY PATCH hồ sơ / từng trường, email null, điều chuyển và giữ nguyên hash, vai trò, lịch sử
employees.integration.test.js 005 PASS/CHƯA-CHẠY PATCH hồ sơ / ca mở ở chi nhánh cũ, chi nhánh hiện tại tạm nghỉ và rollback lỗi chi nhánh
employees.integration.test.js 006 PASS/CHƯA-CHẠY PATCH hồ sơ / lỗi unique rollback nhiều trường và hai PATCH từ chối ID ngoài phạm vi
employees.integration.test.js 007 PASS/CHƯA-CHẠY PATCH khóa/mở / đăng nhập, JWT cũ, trạng thái lặp, tài khoản khác và ca mở
employees.integration.test.js 008 PASS/CHƯA-CHẠY POST đồng thời / SDT duy nhất trả đúng một 201 và một 409
employees.integration.test.js 009 PASS/CHƯA-CHẠY POST đồng thời / EMAIL duy nhất trả đúng một 201 và một 409
employees.integration.test.js 010 PASS/CHƯA-CHẠY PATCH đồng thời / quan sát hai phiên chờ khóa và giữ cả hai trường
employees.integration.test.js 011 PASS/CHƯA-CHẠY Giao thức P1 mô phỏng / PATCH khóa chờ ca commit
employees.integration.test.js 012 PASS/CHƯA-CHẠY Giao thức P1 mô phỏng / PATCH điều chuyển chờ ca commit
employees.integration.test.js 013 PASS/CHƯA-CHẠY Giao thức P1 mô phỏng / PATCH điều chuyển chờ ca rollback
employees.integration.test.js 014 PASS/CHƯA-CHẠY FOR SHARE / chi nhánh commit tạm nghỉ trước, POST chờ rồi từ chối
employees.integration.test.js 015 PASS/CHƯA-CHẠY FOR SHARE / POST giữ khóa trước, UPDATE trạng thái chờ POST commit
products.integration.test.js 001 PASS/CHƯA-CHẠY C14-SQL-01 · GET chủ chuỗi toàn chuỗi/chỉ định, quản lý tự giới hạn và query sai
products.integration.test.js 002 PASS/CHƯA-CHẠY C14-SQL-02 · Bộ lọc kết hợp, chỉ tìm tên và LEFT JOIN không lấy giá chi nhánh khác
products.integration.test.js 003 PASS/CHƯA-CHẠY C14-SQL-03 · JWT cũ sau điều chuyển SQL fixture dùng chi nhánh mới
products.integration.test.js 004 PASS/CHƯA-CHẠY C14-SQL-04 · Năm GET quản trị, quyền vai trò và trạng thái token
products.integration.test.js 005 PASS/CHƯA-CHẠY C14-SQL-05 · Quản lý và khách bị chặn cả 14 route ghi, snapshot danh mục giữ nguyên
products.integration.test.js 006 PASS/CHƯA-CHẠY C14-SQL-06 · PUT tạo/cập nhật giá, biên, mặc định và cờ tường minh trên PostgreSQL
products.integration.test.js 007 PASS/CHƯA-CHẠY C14-SQL-07 · PUT FK thật, giới hạn quyền và validation không làm đổi dữ liệu
products.integration.test.js 008 PASS/CHƯA-CHẠY C14-SQL-08 · PATCH quyền, idempotent, payload sai, không tạo dòng và không sửa giá
products.integration.test.js 009 PASS/CHƯA-CHẠY C14-SQL-09 · Menu công khai đúng giá/cờ và mount không ảnh hưởng API chi nhánh/bàn
products.integration.test.js 010 PASS/CHƯA-CHẠY C14-SQL-10 · Khóa thật PUT ghi trước PATCH
products.integration.test.js 011 PASS/CHƯA-CHẠY C14-SQL-11 · Khóa thật PATCH ghi trước PUT
products.integration.test.js 012 PASS/CHƯA-CHẠY C14-SQL-12 · PUT tuần tự sau PATCH giữ cờ mới nhất
shifts.integration.test.js 001 PASS/CHƯA-CHẠY PostgreSQL ca làm › CURRENT quyền, tổng theo ca, số liệu UC-04 và GET chỉ đọc
shifts.integration.test.js 002 PASS/CHƯA-CHẠY PostgreSQL ca làm › CURRENT token cũ và aggregate ngoài miền an toàn
shifts.integration.test.js 003 PASS/CHƯA-CHẠY PostgreSQL ca làm › OPEN quyền, ngữ cảnh, dữ liệu sai, MAX_SAFE_INTEGER và bản ghi thực tế
shifts.integration.test.js 004 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-01 lock open
shifts.integration.test.js 005 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-02 move open
shifts.integration.test.js 006 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-03 lock staff
shifts.integration.test.js 007 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-04 move staff
shifts.integration.test.js 008 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-05 lock rollback
shifts.integration.test.js 009 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-06 move rollback
shifts.integration.test.js 010 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-07 hai POST mở ca cạnh tranh
shifts.integration.test.js 011 PASS/CHƯA-CHẠY PostgreSQL ca làm › C16-08 hai POST mở ca cạnh tranh
shifts.integration.test.js 012 PASS/CHƯA-CHẠY PostgreSQL ca làm › INDEX người dùng cô lập theo hai chi nhánh, cho phép nhiều ca đóng
shifts.integration.test.js 013 PASS/CHƯA-CHẠY PostgreSQL ca làm › C17-01 UPDATE tạm nghỉ giữ khóa trước POST
shifts.integration.test.js 014 PASS/CHƯA-CHẠY PostgreSQL ca làm › C17-02 POST giữ khóa chia sẻ trước UPDATE tạm nghỉ
shifts.integration.test.js 015 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE quyền và không lộ đơn pending hoặc trạng thái ca ngoài quyền
shifts.integration.test.js 016 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE pending CHO_PHA, DANG_PHA, cả hai và cách ly theo ca
shifts.integration.test.js 017 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE oracle số tiền sau giảm, chênh lệch âm/dương/0 và ghi chú
shifts.integration.test.js 018 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE tiền đúng biên, aggregate và snapshot ngoài miền không commit
shifts.integration.test.js 019 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE hai PATCH cùng ca, snapshot chỉ chứa lần chốt thắng
shifts.integration.test.js 020 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE-LOCK-CLOSE hai PATCH chốt ca và nhân viên
shifts.integration.test.js 021 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE-LOCK-STAFF hai PATCH chốt ca và nhân viên
shifts.integration.test.js 022 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE-LOCK-ROLLBACK hai PATCH chốt ca và nhân viên
shifts.integration.test.js 023 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE-MOVE-CLOSE hai PATCH chốt ca và nhân viên
shifts.integration.test.js 024 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE-MOVE-STAFF hai PATCH chốt ca và nhân viên
shifts.integration.test.js 025 PASS/CHƯA-CHẠY PostgreSQL ca làm › CLOSE-MOVE-ROLLBACK hai PATCH chốt ca và nhân viên
shifts.integration.test.js 026 PASS/CHƯA-CHẠY PostgreSQL ca làm › HISTORY quyền, điều chuyển, snapshot ca đóng và tạm tính ca mở chỉ đọc
shifts.integration.test.js 027 PASS/CHƯA-CHẠY PostgreSQL ca làm › HISTORY snapshot nullable, không nhất quán, lưu nguyên chênh lệch và số 0
shifts.integration.test.js 028 PASS/CHƯA-CHẠY PostgreSQL ca làm › HISTORY biên ngày Việt Nam, session SQL UTC, lọc mo_luc và ngày lịch
shifts.integration.test.js 029 PASS/CHƯA-CHẠY PostgreSQL ca làm › HISTORY lọc trước LIMIT 200, thứ tự và ID không trùng
shifts.integration.test.js 030 PASS/CHƯA-CHẠY PostgreSQL ca làm › HISTORY BIGINT sát biên, quá biên gây 500 cho toàn bộ tập
shifts.integration.test.js 031 PASS/CHƯA-CHẠY PostgreSQL ca làm › EMPLOYEE hồi quy sửa hồ sơ, gửi lại chi nhánh, mở khóa và đếm ca đóng xuyên chi nhánh
vouchers.integration.test.js 001 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › GET có mã seed và hai loại mã mới, sắp xếp ID giảm dần
vouchers.integration.test.js 002 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › PUT đổi cấu hình và giữ ID, mã, thời điểm tạo, lượt dùng, cờ bật
vouchers.integration.test.js 003 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › PATCH lặp lại và chỉ đổi cờ, kể cả mã vừa hết hạn vừa hết lượt
vouchers.integration.test.js 004 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › Bốn route dùng quyền của người dùng thật trong DB local
vouchers.integration.test.js 005 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › UNIQUE chặn hai POST cùng mã trên các client riêng
vouchers.integration.test.js 006 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › FK chi nhánh sai trả 404 và transaction thất bại rollback
vouchers.integration.test.js 007 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › PUT chặn giới hạn nhỏ hơn và chấp nhận giới hạn bằng lượt dùng
vouchers.integration.test.js 008 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › Tranh chấp mức SQL: PUT chờ tăng lượt rồi kiểm tra bộ đếm mới
vouchers.integration.test.js 009 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › Kiểm tra mã công khai đọc giá món và trạng thái mã thật
vouchers.integration.test.js 010 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › Timestamp cách một millisecond giữ nguyên qua POST, GET và PUT
vouchers.integration.test.js 011 PASS/CHƯA-CHẠY API quản trị khuyến mãi với PostgreSQL local › Sửa và tắt mã giữ số tiền của đơn lịch sử gắn với mã fixture
```

</details>

### Snapshot, cleanup và chẩn đoán BLOCKED

Snapshot toàn bộ cột và dòng bằng `REPEATABLE READ READ ONLY`, timezone UTC, `to_jsonb(t)::text` sắp theo `COLLATE "C"`. Hash tổng theo JSON nén chứa count và hash từng bảng. Baseline và cuối V1 cùng `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`. Đầu V2 và trước order cũng khớp. Sau order V2 là `d67fceefbc3b5205a4966f8bffcbd99ac94755c0cb218fb7d83331ab8c7fe75b`.

| Suite | V1 trước / sau | V2 trước / sau |
| --- | --- | --- |
| `orders.integration.test.js` | Khớp / Khớp | Khớp / Lệch |
| `branches.integration.test.js` | Khớp / Khớp | Chưa chạy |
| `employees.integration.test.js` | Khớp / Khớp | Chưa chạy |
| `products.integration.test.js` | Khớp / Khớp | Chưa chạy |
| `shifts.integration.test.js` | Khớp / Khớp | Chưa chạy |
| `vouchers.integration.test.js` | Khớp / Khớp | Chưa chạy |

| Bảng | Số dòng baseline | SHA-256 baseline | Số dòng cuối V2 | Dòng fixture còn lại |
| --- | ---: | --- | ---: | ---: |
| `chi_nhanh` | 3 | `a497e02ac81dad66a7b0d3425208015d71460ca182183d50b2247d844e7e7ff2` | 5 | 2 |
| `nguoi_dung` | 6 | `03296f264551123ecb53025fa147a7edbf954078d5300cd39de016e44ffe1439` | 12 | 6 |
| `ban` | 30 | `e5ad10aa0f8e62bae9e2a9e9119cd9c449eeafe61c82b544ae57bcc747424a4c` | 34 | 4 |
| `ca_lam` | 45 | `4c2345437e85e0fa74901d4f53d0e71e8c811d2759827da6499b23ea2612cb4b` | 47 | 2 |
| `ma_giam_gia` | 3 | `b8becd0ce71ec5fc13a97ee9919b1504d52bd459f1658fd4f44fa38e7d82e470` | 5 | 2 |
| `nhom_mon` | 5 | `4b7b5138862e6449cf60ab8b546c08011e69324bfb609b743e78450b938e1908` | 6 | 1 |
| `mon` | 32 | `c44dc35b135bd2a50fbd4ca943852b5fe2a15c98d7f41392184230e2e91f44ff` | 35 | 3 |
| `mon_chi_nhanh` | 87 | `121a9f3ced57b854c39b2c2b68c597b142a0b716bcfcdf9b32f6ae9072e111ce` | 91 | 4 |
| `nhom_tuy_chon` | 3 | `42356a1ce545f2eb5c7ee3bdcbe820105a206c273d0c63fcddc9b7accb037700` | 5 | 2 |
| `tuy_chon` | 9 | `050b639f2cbcbadf8f79e85aebf6e0617fe15c13da36282ef803c126231c87be` | 13 | 4 |
| `mon_tuy_chon` | 75 | `cbe8a3d76f7d057883a207662f526ee0135bdf2281ba070d7cd12bdef2b3e2d4` | 77 | 2 |
| `topping` | 5 | `d7113daa9f401429bb61e313aab87366bd53f19bb02bf9a02efa788b8a29265d` | 9 | 4 |
| `mon_topping` | 76 | `925d8201e5034fb57611cda61a178b8e9d7beb3c8d8bfb930979319484ab75ae` | 82 | 6 |
| `don_hang` | 66 | `1e9a3c4b28cb66c8a27eb5ad9e311cb838140da1aaa9e35c464e771cf7b64b63` | 67 | 1 |
| `chi_tiet_don` | 136 | `aef497c0a7ee3ff0845c8c2a8ecacef1f2ab5c23d2e1cb11eb4c9dcbc4ca2f4d` | 137 | 1 |
| `chi_tiet_don_tuy_chon` | 405 | `4cd4891e6c81684e9f90bf0e58cb61aa55d712ad0a62111e6e81f4e9bb192deb` | 407 | 2 |
| `danh_gia` | 0 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| `lich_su_diem` | 26 | `a5bde70cd93091f92385e5eb298b47ab20ffe7fd0cbfaebeafa37325fe68660e` | 26 | 0 |
| `don_hang_log` | 190 | `b70d81c8e3fab39c3ae7cd5291664f6e78d72acf3d0ac4bc871ee429246aa697` | 191 | 1 |

DQ-01 V2 ghi PID 20652 → 7416 và `Lock/transactionid` tại `SELECT … FROM ca_lam WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO' FOR UPDATE`. Suite báo `Fixture teardown requires verification (ERR_ASSERTION)`. Log lưu được mã lỗi bọc. Assertion con và nguyên nhân trực tiếp chưa xác định. Một giả thuyết cần kiểm là phiên PostgreSQL còn hiện thoáng qua sau khi client đóng socket. Chưa có bằng chứng lỗi production.

Chẩn đoán chỉ đọc xác định đúng một cohort theo marker, FK bảng bàn/ca/chi nhánh, người dùng và danh mục. SHA-256 của marker là `004a292420c95632bff42deba3f678a49bda67e323f17a0d8be1f3040e2f4181`. Đơn fixture còn 1 header CHO_PHA, 1 detail, 2 lựa chọn, 1 log, tổng 72.600 đồng, giảm 10.000, thu 62.600, voucher tăng một lượt. Cả 19 hash và số dòng của dữ liệu ngoài cohort khớp baseline. Hash toàn DB lệch do 47 dòng trong 17 bảng thuộc cohort. Cuối V1 sequence mã đơn 120, tại điểm dừng V2 là 139. Có 0 phiên PostgreSQL khác.

Dừng suite ghi và giữ nguyên cohort sau khi phát hiện snapshot lệch. Bước khôi phục cần được duyệt riêng. Quy trình dùng marker và FK đã xác minh để cleanup theo thứ tự an toàn, rồi xác nhận 0 fixture, 0 phiên và snapshot 19 bảng khớp baseline trước khi chạy lại Gate. [Quy trình phục hồi](W13-FINAL-02-shifts-employees.md#cleanup-force-kill-và-commit-không-xác-định)

### Manifest, lịch sử và giới hạn

Manifest 81 file giữ SHA-256 `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866`. Để tái tạo đúng hash của mục S, mã hóa UTF-8 các dòng `sha256 path`, nối bằng hai ký tự backslash và `n` theo biểu thức PowerShell `-join "\n"`, bỏ phân cách cuối. Với LF thực, hash 83 file là `0762396d07f6cead5a42d50e0c75cf922bc0e168cd70d42c7adce4c376fd5cae`. Hash ứng viên giống nhau trước V1, cuối V1, đầu V2 và lúc đối chiếu cuối lượt.

<details>
<summary>Manifest 83 file bao gồm hash ngoài phạm vi</summary>

```text
MANIFEST dd0050c84f380fc5f348ec1e155acce0d8faf8fa256168a0863b35bdf8535c40 83
a18081ffee4dd9accb4e4f97c2bd8875d384a467a0a7ee3e701fcb17f7715bf8 .gitignore
e1e057065e6c53635395ec10507a6ca6c23dc470b15c16375a3c0951c775a12f admin-android/.gitignore
16d6d881dd88c3c7bc754202757b0c40ad0812ecbc37d01087dc7cb125a81b02 backend/.env.example
e979865273d929b648616fbba4c65bf01484c476ffa28e5782fe6e957ad29007 backend/.gitignore
6576924f84738c7a4aa1016b5244d1f34f10b52a2f571f24050d5c5d5e1959ab backend/db/schema.sql
865a07a156d29ffe8f5024cab1320e06592be6a07e2093dc7427baa5eec670b6 backend/db/seed.sql
ea17e4784f3c1421b3bbb148986f5993db6cc2a2a08c0f1dbb71f99ee7d9f78c backend/package.json
8e2a003b7cd0de0a66422fcd1fdbdee4207bf2d1e8e765bc513922ca1f2d79d3 backend/package-lock.json
6b7c4f8e7402fd66fb5d35bc0ca2e2fd4497a5c942c5801f84eebd620a350273 backend/src/app.js
5d147927e37039dc5efd080ef88ce1e945cf80a13fb74dd29e75f1648e58275c backend/src/controllers/authController.js
5faa4a18eac59f2938ec751cc53fe89277c2e8f487fd7f865f7555d3b7621fd7 backend/src/controllers/branchController.js
3d06638d373b861395818339dfb43cf9d7da572ff3db96af7b0155c1d94c3b63 backend/src/controllers/caLamController.js
dd3d7f892bfe7f7459fd711b569bb4c226461ea2064a7eaf486281ed500b2fce backend/src/controllers/employeeController.js
e87c961ced229273324f362407e96c143c03ae5bdfbbe6e471d9ba6c8a995558 backend/src/controllers/healthController.js
270e0bb377a83c17419edf83638ba54600402a8c7218b7cd94763e3a57e5d1ad backend/src/controllers/menuController.js
bad10593b833b3bc289786c92ac1325e5dbe09840e6810c27275624f498eae7d backend/src/controllers/orderController.js
b1138ef0c0dfc8ab7a36a4960bb850bd09318e68cf574bb1f338687e9ca8cb00 backend/src/controllers/productBoardController.js
783d3987eaa34178583a67edc0e013dad361e3a73cb86cd0366a31d9e52bde9c backend/src/controllers/productController.js
9cde2b267caf71de7e8ecb581a0eb8d3aea316301551d3bfe947d3a4af2f6b59 backend/src/controllers/reportController.js
285e07e4f3cdca751c2049bdc8b05c1eff7399cb0a429345f40e030dd6a1a0e2 backend/src/controllers/reviewController.js
85dcf365b3001be9fff358e75a54c3e5ce2ef7231be7a4441b7bfbef700da74c backend/src/controllers/voucherAdminController.js
d17018790ac6620642c04d3539d96bf2336db2c5041a0a60bfcd3db2c2bc1f08 backend/src/controllers/voucherController.js
c243ac2ac24abfa74aa75080e6cebd544a5b7582297c79214592ecdb4a83c4f2 backend/src/db.js
e832be5d4af26d336761fdf7c3fe3aafb0fe38ba246b289829c04baeee9ac489 backend/src/index.js
598e517ba57faa44cccbea23425904a9927e31688036a7830b763947d54141b8 backend/src/middleware/auth.js
28f6d7a2cebc56cb527bf51b18a331965f65d60102e054a505c20e08e6b30ec9 backend/src/middleware/errorHandler.js
6f9c0f01258b496f62a81e7c0e8248e0dfcf0af556552cfa92003cbf1fa6539c backend/src/routes/auth.js
e0c1c5677cf390ea92b1e4cfa07c8022a3df4b8eccad26fff8fca2a541901147 backend/src/routes/ban.js
3eec117cc8a79d7fcf0b34387022ccb5d1c870dec4eb90ecfa3862e9b783dda3 backend/src/routes/boards.js
2eb4c5bfc3b0d53ca5553f9189ccd4f64f242ba81987d6e50463d1dc9229cb35 backend/src/routes/branches.js
c6ec2d5302d5edf4cb145591eb35b8a2eb6b23c4361877e2501b428846b995cb backend/src/routes/caLam.js
9d525e8a2c27bf8d192ee4f4afcf59a220706f907e573e4938c9368e4aaf8bd6 backend/src/routes/employees.js
0ec75763b2f80ef28a0a6da042427260454580d6dd7dbcb0fe0fbee95acfacff backend/src/routes/guest.js
66df560d1fe9251cb48a409561d5dcd4470406bee8c4db5a56d27d009e5eb831 backend/src/routes/health.js
30d4e3b4507f32d0527324d20c80928d91c02f4eee9eb8c4fedf308708b01c05 backend/src/routes/menu.js
1aa4a0a2a02f8a05f457c1f6ed2476697139b790cb41b7fdc79b039fa4d664c7 backend/src/routes/orders.js
26c86fd4721e5e00b43c1ff9a5e4f64bffb8724cf7529280d1bc0563a3312de6 backend/src/routes/products.js
d89dbb6c9efcc434120081ca6843fefbd4c1ebe2db0776a9d1ffd32d12a811d6 backend/src/routes/reports.js
d358c69bc0002fcbfeb04a525bbc547086b6a9ab49a5ece2d4a8a62a46e47a0d backend/src/routes/thuc-don.js
8603cdc7c93b412809b48c3db2072d132ab1abfc4d2241ae1cee4ea64027d62f backend/src/routes/vouchers.js
24228dda0007a2c75fa90cc365e4a20143c583d8d39d6802f0086d3d0dfb5afc backend/src/services/orderReplay.js
bbc8b16fe546699ce1020504b8f3901e8912010de63bcedd96160be6d5e45bed backend/src/services/orderState.js
ded6c05f24561e186e1a1f1f1fff1a269e6f23540d30c720de3c3a7c1d68054f backend/src/services/pricing.js
6c1fdee14a642ad9878481491a033f5b0277d8d0a3f3f8d16cccf595788cbfb1 backend/src/services/pricingService.js
c9a26a16788516edf737f505d941a2ba659c1a4998eb5c8fec0e758cf801dd39 backend/src/services/quoteService.js
b846779995d498815cee030487876f361c9e121146586abd5d8f4810ba518a9f backend/src/utils/AppError.js
e0ae3c1760175312e633c173a7f8e65b171d4b0c3a781d24b7e36ab275caa9cd backend/src/utils/asyncHandler.js
36942e1e92f37a2df6302c2b419d1fc9c2f883565ced9ced94737b23d77688f4 backend/src/utils/orderInput.js
1b2c147ec8fd224825f5def24637227e068c4cc8635ca2165ed3504a5e582acd backend/test/auth.test.js
c3faa8cd926fd622f327b3300adf1d049a01f3112d2d06fec045667115f7db53 backend/test/branches.integration.test.js
4421547e16af5210941bf299b998f61bc788e6e5b38a6d640a48d529b83d2d1a backend/test/branches.test.js
b0f01c40ec87dec4d429a7584384aee3940a2c774ee1723b444bd4dac027952b backend/test/core.test.js
32bcbec86b3495e8fcfb1b181e0de2ec034869eb3d083b504f12d98afb7d1404 backend/test/employees.integration.test.js
bd4c31de1771cb7b1dca762c32d9a5dc1c53f31417b95124af985ad0ab8fd15d backend/test/employees.test.js
fa60ac1226d32d5eebd34e87541089e3429a178b04a9911ddabb282154c14bb8 backend/test/integrationDatabase.test.js
00a006df6a4b8323dd5426a97909aa9a39c272f0fd6e28693e761ecd778c82c2 backend/test/order-create.test.js
8bb8f7c3b0183ca140e9c6d8ff0305befc03966b165ebb74ac3ed5bc455b901d backend/test/order-pricing.test.js
87a8132021a17efe7fba19f0f969e21cab304189b260f280fb65fdb7f177ca4a backend/test/order-quote.test.js
9c41e79a10539198ea97e33fca8cf3e857a1e3c7582978b87c1d033bb82227b8 backend/test/orders.integration.test.js
e6be3d95dc2e9bf6cd9887ed7413da664ec48273296a973845bd671c3bd09e9c backend/test/orderState.test.js
fe43ee37fbf20f57179e13f0b76ac7494476d2bee92793df6a4f730222de110a backend/test/order-transaction.test.js
43ba925e5328051ec1225a32765c5c0aa1e0a0857c0e732453b51d414cbc261e backend/test/pricing.test.js
f3acf787dc1f10ea801a8d11bb775612ded5914869f59ec6176feec43cb94ccc backend/test/products.integration.test.js
9ae48fd81d7e2b286a4edf15455e70df2451803e8eb327969c2e28862e10abb9 backend/test/products-rbac.test.js
62468a834b238e4766e6e065f58b3556e3ac1d4e7b305fcbbbc534e1af7e0441 backend/test/reports.test.js
f4ba0b83362ad89674794e61e94b777fe7979a26dbcdc0540f1e3821a3a90918 backend/test/shifts.integration.test.js
927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3 backend/test/shifts.test.js
24d0f6d4d7fab3138bf3b51847133fed4420105cf9380f2149a05ec593b3434f backend/test/shifts-close.test.js
59ae856209e44382aa25ad52202d5420ca9dc0a5efa1f6d92b3094481ad90607 backend/test/shifts-history.test.js
17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e backend/test/shifts-open.test.js
90c1c73f6e769f35fe2d97640ae36e845cf99183dabf2cb463358aa037270640 backend/test/support/employeeIntegration.js
b6898448e6f1f7afeb1ecc8c3ffabe1444905c2ca3cfe12de60f29354733ca64 backend/test/support/integrationDatabase.js
36e6c48912eeaf3e36233ab0a5e2fb61bd641f986eb45168090cc7f7038f041b backend/test/support/orderHttpMock.js
022261ea2463f5784594bc39597f2289bf4b8718ac00f93a28969aadda46730f backend/test/support/orderIntegration.js
beab18115b8e8746cb03328a53dbdd3ac895852a86a93148a9481ab7122f69d6 backend/test/support/productIntegration.js
4ab7e79609823046ff557977383de8f0d2a8b510b5de79b86db1e3c55acf5297 backend/test/support/shiftIntegration.js
c209c667328d8f7406ce406a2a5dbcc6fdfbc5897302effae68ca6d38507d5f4 backend/test/support/testDatabase.js
75fea15399f51b9d0201c050881fed9df69765d983ad04825d1d549ff696e46e backend/test/testDatabase.test.js
b80f354aa1eb290607757526f04e4ab669c8b6ec85f955050c69c2fcf492b1e2 backend/test/vouchers.integration.test.js
67ece92d82f23ac9b1fe8e5f6419cd4d9cf7630d22150699b467fc5c1f285c61 backend/test/vouchers.test.js
0581d23086f7283dc97d2d5bde4f60724f8115f67baa76949596790ab9800dd7 client-flutter/.gitignore
c9af75dbc2c8aa867476a09426c80b178c4aeed8b9393ae48503eedfa3273d71 client-flutter/android/.gitignore
f872e8cfaf6ffea1b57bf6b0718216ae4928000ffe211596cc84415a3855cb8b render.yaml
```

</details>

Lệnh `node --test` ban đầu bị sandbox Windows trả `spawn EPERM` trước khi nạp test. Chuyển sang mỗi file một tiến trình Node với `--test-isolation=none`. Các lượt thử A/B, C/D/E, F/G/H/I đạt lần lượt 11, 17, 22 PASS. Trước Gate bổ sung kiểm FK liên đới và trạng thái phiên khi teardown. Hai lượt chuẩn bị runner gặp PowerShell 5 thiếu `Convert.ToHexString` và tham số kiểm đếm chưa có kiểu int. Chạy lại độc lập `auth.test.js` đạt 8/8. Hai lỗi runner xảy ra trước khi chạy lượt SQL ghi của Gate. Số lần sửa test/support sau khi chốt ứng viên là **0**.

KT-01 ghi phần nền P1 được giữ gồm đọc giá theo chi nhánh, snapshot, schema, transaction và khóa. KT-02 ghi P4 bổ sung chứng cứ PostgreSQL và hồi quy. F03/F10/F13 xác minh sửa lỗi ở KT-03. F05 đối chiếu phần quote/create hoàn thiện ở KT-04. F07/F10/F14 và ngữ cảnh replay/guard thuộc KT-05 của các bước đã duyệt. KT-06 không phát sinh API ở 03.06. Tỷ lệ tạm tính P1 **70%**. [Định nghĩa KT](#l-ghi-nhận-kt)

Giới hạn còn lại gồm sáu report SQL, ngắt kết nối PostgreSQL đúng COMMIT, force-kill, trường hợp legacy mất FK khách hoặc voucher giảm 0 không tái dựng được và giới hạn LPAD. P2 cần đọc `ma_don` ngoài error ở luồng pending. P3 cần giữ UUID, payload và principal khi chưa rõ kết quả và hiển thị tiền từ create. Hai app chưa chạy integration trong lượt này. [Dependency P2/P3](#i-dependency-p2p3)

**Trạng thái.** 03.01–03.05 DONE. 03.06 BLOCKED ở teardown V2. Checkpoint chính thức **27/71 (38,03%)**, giai đoạn 3 **5/7**. Dự kiến **28/71 (39,44%)**, **6/7** sau cleanup, hai vòng đều đạt và BA/PO cùng người dùng nghiệm thu. Chưa sang 03.07.

### Recovery 03.06 · Phục hồi cohort DQ-01 và chạy lại Gate

**13/12/2026 · Recovery DQ-01 đạt. Gate mới BLOCKED tại teardown H07.** Mục này bổ sung cho lịch sử 1 FAIL, 32 SKIP ở vòng 2 cũ. Không ghép kết quả của hai ứng viên.

#### Guard, ownership và phục hồi DQ-01

Nhánh `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Index trống. Working tree 21 đường dẫn, gồm 11 tracked và 10 untracked. Đã xác minh từng hash của manifest 81 file gốc và 83 file ở điểm BLOCKED, cùng ba SHA-256 bàn giao của suite, support và evidence. Evidence cũ giữ nguyên từng byte khi thêm mục này.

Guard xác nhận PostgreSQL 15.20, catalog 19 bảng, `nhom36_test`, `current_user=session_user=nhom36_tester`, `127.0.0.1:5432`, SSL tắt, non-superuser và 0 phiên khác. Kiểm trước bằng `REPEATABLE READ READ ONLY`. Hai lần chuẩn bị chỉ đọc dừng do Windows chặn Node tạo tiến trình Git con và số FK nhập vào chưa khớp schema. Sau khi kiểm Git trực tiếp từ shell và xác nhận 30 FK, kiểm chỉ đọc đạt.

Marker lấy từ DB, khớp SHA-256 `004a292420c95632bff42deba3f678a49bda67e323f17a0d8be1f3040e2f4181`. Định danh đủ PK, composite key của ba bảng nối, UUID order và các FK. Oracle đọc xác nhận một đơn CHO_PHA có 72.600/10.000/62.600 đồng, một detail, hai lựa chọn, một log và voucher tăng một lượt. Kiểm 30 FK trong catalog, không có tham chiếu từ dòng ngoài cohort sẽ bị sửa hoặc xóa. Kiểm trigger của 19 bảng trước cleanup.

| Mốc | SHA-256 snapshot tổng | Kết quả |
| --- | --- | --- |
| Trước recovery | `d67fceefbc3b5205a4966f8bffcbd99ac94755c0cb218fb7d83331ab8c7fe75b` | Khớp điểm DQ-01 BLOCKED |
| Chỉ đọc, lọc đúng cohort DQ-01 | `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | 19/19 count và SHA-256 khớp baseline |
| Sau DELETE, trước COMMIT trên cùng client | `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | 19/19 khớp, 0 fixture, 0 phiên khác |
| Sau COMMIT, phiên độc lập | `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | 19/19 khớp, 0 fixture, 0 phiên khác |

Recovery dùng một transaction, khóa các bảng bằng `SHARE ROW EXCLUSIVE NOWAIT` để chặn ghi đồng thời và khóa từng hàng cohort đã định danh. DELETE dựa trên khóa đã xác minh, kèm UUID của order, theo thứ tự con trước cha. Đếm tất cả DELETE tường minh. Hash 19 bảng và số fixture được kiểm bằng chính client trước COMMIT, rồi đọc lại từ phiên độc lập. Sequence mã đơn ở 139 cả trước và sau recovery.

| Bảng | DQ-01 đối chiếu | DQ-01 đã xóa | H07 còn ở lần dừng mới |
| --- | ---: | ---: | ---: |
| `don_hang_log` | 1 | 1 | 1 |
| `chi_tiet_don_tuy_chon` | 2 | 2 | 2 |
| `danh_gia` | 0 | 0 | 0 |
| `lich_su_diem` | 0 | 0 | 0 |
| `chi_tiet_don` | 1 | 1 | 1 |
| `don_hang` | 1 | 1 | 1 |
| `mon_topping` | 6 | 6 | 6 |
| `mon_tuy_chon` | 2 | 2 | 2 |
| `mon_chi_nhanh` | 4 | 4 | 4 |
| `ma_giam_gia` | 2 | 2 | 2 |
| `ca_lam` | 2 | 2 | 2 |
| `ban` | 4 | 4 | 4 |
| `nguoi_dung` | 6 | 6 | 6 |
| `mon` | 3 | 3 | 3 |
| `tuy_chon` | 4 | 4 | 4 |
| `topping` | 4 | 4 | 4 |
| `nhom_tuy_chon` | 2 | 2 | 2 |
| `nhom_mon` | 1 | 1 | 1 |
| `chi_nhanh` | 2 | 2 | 2 |
| **Tổng** | **47** | **47** | **47** |

#### Phân tích nguyên nhân và repair 1/2

TAP cũ xác nhận DQ-01 chờ khóa thật và teardown ném `ERR_ASSERTION`. Log còn lại không ghi assertion con. Xác định hai điểm có thể gây lỗi từ source cũ. Driver có thể hoàn tất `client.end()` trước khi PostgreSQL dọn backend. Promise HTTP phía client cũng có thể kết thúc khi handler Express còn đang chạy. Chưa xác nhận điểm nào gây lỗi DQ-01.

- `openClient` ghi PID cùng `backend_start` của các client harness, gồm SQL fixture, observer, auth, transaction và snapshot. `waitForSessionExit` dùng activity mới, chỉ chờ hữu hạn phiên đã xác nhận thuộc harness và đã đóng phía client. Phiên lạ, phiên chưa đóng hoặc `idle in transaction` làm dừng. Cleanup vẫn yêu cầu chính xác 0 phiên PostgreSQL khác. [Quản lý phiên](../../../backend/test/support/orderIntegration.js#L45) · [Cleanup](../../../backend/test/support/orderIntegration.js#L598)
- `createHttp` theo dõi promise handler và auth phía server, thời điểm gọi `res.end` và sự kiện kết thúc transport. C07 có thể hủy HTTP phía client khi handler phía server vẫn giữ scope của nó. `drain` nhả gate, đợi request và client, rồi xác minh PostgreSQL. Observer đối chiếu đúng định danh cả blocker và waiter. [HTTP harness](../../../backend/test/support/orderIntegration.js#L227)
- Suite ghi riêng lỗi setup, body, drain, ownership, cleanup, snapshot và hook cuối. Khi body và teardown cùng lỗi, TAP giữ cả hai bằng `AggregateError`. Chỉ ghi metadata an toàn. Giữ 50 ca và các kỳ vọng 201/200, số đơn, lượt voucher, lock proof, snapshot và rollback. [Diagnostic](../../../backend/test/orders.integration.test.js#L45)

Đã sử dụng **1/2 lượt sửa harness** cho lần gia cố này. Không thay assertion hoặc dùng retry HTTP. Chưa dùng lượt sửa thứ hai.

#### QA tập trung

Hai file qua `node --check`. Suite mặc định 50 SKIP, 0 FAIL với opt-in tắt. Một lượt kiểm riêng chặn loader nạp app, guard hoặc support SQL cũng đạt 50 SKIP. Chạy tiến trình Node mới từng lượt lọc, chỉ bật `N36_ORDER_SQL_TEST=1`. Sau từng lượt, guard xác nhận snapshot 19 bảng khớp baseline và 0 phiên khác.

| Lượt | Blocker → waiter | Loại wait | HTTP và oracle | Sau cleanup |
| --- | --- | --- | --- | --- |
| DQ-01 · 1 | 18632 → 7000 | Lock/transactionid | 201 / 200, 1 đơn và 1 lượt | Khớp, 0 phiên |
| DQ-01 · 2 | 19032 → 19324 | Lock/transactionid | 201 / 200, 1 đơn và 1 lượt | Khớp, 0 phiên |
| DQ-01 · 3 | 19084 → 23620 | Lock/transactionid | 201 / 200, 1 đơn và 1 lượt | Khớp, 0 phiên |
| C07 và H08 | — | — | 2 PASS. Hủy nhận HTTP rồi replay sau commit. H08 giữ HTTP chờ COMMIT thật. | Khớp, 0 phiên |

#### Gate mới · V1 dừng ở H07

Node v24.11.1, npm 11.6.2, PostgreSQL 15.20. Mỗi file chạy một tiến trình bằng `node --test --test-isolation=none --test-reporter=tap backend/test/<file>`. Bảy cờ SQL đều tắt ở mặc định. V1 chỉ bật `N36_ORDER_SQL_TEST` cho suite order và tắt lại khi suite kết thúc. V2 mới chưa khởi động. QA tập trung không tính vào Gate.

| File mặc định V1 mới | PASS | FAIL | SKIP | Danh tính với baseline |
| --- | ---: | ---: | ---: | --- |
| `auth.test.js` | 8 | 0 | 0 | Khớp |
| `branches.integration.test.js` | 0 | 0 | 6 | Khớp |
| `branches.test.js` | 14 | 0 | 0 | Khớp |
| `core.test.js` | 9 | 0 | 0 | Khớp |
| `employees.integration.test.js` | 0 | 0 | 15 | Khớp |
| `employees.test.js` | 33 | 0 | 0 | Khớp |
| `integrationDatabase.test.js` | 8 | 0 | 0 | Khớp |
| `order-create.test.js` | 40 | 0 | 0 | Khớp |
| `order-pricing.test.js` | 12 | 0 | 0 | Khớp |
| `order-quote.test.js` | 13 | 0 | 0 | Khớp |
| `orders.integration.test.js` | 0 | 0 | 50 | Khớp |
| `orderState.test.js` | 17 | 0 | 0 | Khớp |
| `order-transaction.test.js` | 15 | 0 | 0 | Khớp |
| `pricing.test.js` | 36 | 0 | 0 | Khớp |
| `products.integration.test.js` | 0 | 0 | 12 | Khớp |
| `products-rbac.test.js` | 31 | 0 | 0 | Khớp |
| `reports.test.js` | 5 | 0 | 6 | Khớp |
| `shifts.integration.test.js` | 0 | 0 | 31 | Khớp |
| `shifts.test.js` | 44 | 0 | 0 | Khớp |
| `shifts-close.test.js` | 112 | 0 | 0 | Khớp |
| `shifts-history.test.js` | 102 | 0 | 0 | Khớp |
| `shifts-open.test.js` | 82 | 0 | 0 | Khớp |
| `testDatabase.test.js` | 22 | 0 | 0 | Khớp |
| `vouchers.integration.test.js` | 0 | 0 | 11 | Khớp |
| `vouchers.test.js` | 22 | 0 | 0 | Khớp |
| **25 file** | **625** | **0** | **131** | **756/756 khớp** |

So cả 756 test mặc định với hai vòng lịch sử theo tên đầy đủ, vị trí, trạng thái, lý do SKIP, exit code, cancelled và todo. Order SQL có **47 PASS, 1 FAIL, 2 SKIP**, 0 cancelled, 0 todo. 47 danh tính đã PASS khớp danh sách V1 trước recovery. H07 báo FAIL ở drain sau khi lỗi tiêm trước COMMIT đã rollback và retry cùng UUID đã trả 201. H08 và I01 SKIP do fail-fast. Hook cuối báo cùng invariant. SQL chi nhánh, nhân viên, thực đơn, ca và voucher đều chưa chạy ở Gate mới. Sáu report SQL giữ opt-out.

| Suite SQL | Trước V1 mới | Sau V1 mới | V2 mới |
| --- | --- | --- | --- |
| order | 19/19 baseline, 0 phiên | Lệch vì fixture H07, 0 phiên khi tiến trình đã tắt | Chưa chạy |
| branch, employee, product, shift, voucher | Chưa chạy | Chưa chạy | Chưa chạy |

| Ca đồng thời đã PASS trong order V1 mới | PID blocker → waiter | Loại wait | Tài nguyên |
| --- | --- | --- | --- |
| DQ-01 | 12492 → 17296 | Lock/transactionid | Khóa dòng ca |
| DQ-02 | 2460 → 24440 | Lock/transactionid | Khóa dòng ca |
| DQ-03 | 13072 → 21588 | Lock/transactionid | INSERT đơn tại UNIQUE |
| DQ-04 | 14964 → 14968 | Lock/transactionid | INSERT đơn tại UNIQUE |
| DQ-05 | 6680 → 8692 | Lock/transactionid | INSERT đơn tại UNIQUE |
| E01 | 15332 → 24284 | Lock/transactionid | Khóa dòng ca |
| E02 | 23432 → 4472 | Lock/transactionid | Khóa dòng ca |
| E03 | 2464 → 23788 | Lock/transactionid | Khóa dòng ca |
| E04 | 19232 → 14436 | Lock/transactionid | Khóa dòng ca |
| FQ-01 | 24060 → 15448 | Lock/transactionid | UPDATE voucher |
| FQ-02 | 18244 → 18716 | Lock/transactionid | UPDATE voucher |
| FQ-04b | 5180 → 19632 | Lock/transactionid | SELECT voucher FOR UPDATE |

<details>
<summary>Danh tính 50 ca order SQL trong V1 mới</summary>

```text
01  PASS  A01 branch price is selected by table on real quote
02  PASS  A02 two real orders ignore eight client prices and persist exact snapshots
03  PASS  A03 zero base price, duplicates, quantities and both payment methods
04  PASS  A04 required and multiple groups with invalid options and toppings
05  PASS  A05 invalid catalog and operating conditions, quote and check without a shift
06  PASS  A06 real create recalculates after price changes between quote and submit
07  PASS  A07 catalog and voucher changes leave historical snapshots unchanged
08  PASS  A08 money boundary allowed by schema and out-of-range BIGINT voucher
09  PASS  B01 B02 six business voucher outcomes, trim and case sensitivity
10  PASS  B03 B04 percentage, cap, floor, clamp and quote/check read-only on all 19 tables
11  PASS  B05 input aliases, malformed JSON, payment and real JWT roles
12  PASS  C01 C02 exact six-field DTO and normalized multiset replay
13  PASS  C03 changed table, branch, cart, notes, voucher and payment never disclose the old order
14  PASS  C04 guest and customer principals are bound before replay
15  PASS  C05 replay survives closed shift, inactive branch/table, stock, pricing and voucher changes
16  PASS  C06 schema-allowed legacy detail, voucher and branch inconsistencies fail closed
17  PASS  C07 HTTP response aborted before commit, replay after durable order
18  PASS  DQ-01 concurrent UUID with one shift
19  PASS  DQ-02 concurrent UUID with one shift
20  PASS  DQ-03 concurrent UUID with distinct shifts
21  PASS  DQ-04 concurrent UUID with distinct shifts
22  PASS  DQ-05 exact UNIQUE catch replays HTTP against a schema-valid SQL competitor
23  PASS  DQ-06 early UUID lookup misses, then close commits and recovery finds the order
24  PASS  DQ-07 a real order-code UNIQUE violation is not misclassified as UUID replay
25  PASS  E01 real create and close serialize on the shift row
26  PASS  E02 real create and close serialize on the shift row
27  PASS  E03 real create and close serialize on the shift row
28  PASS  E04 real create and close serialize on the shift row
29  PASS  FQ-01 two shifts contend for the last voucher use
30  PASS  FQ-02 two shifts contend for the last voucher use
31  PASS  FQ-03 admin disables a voucher after the real create read
32  PASS  FQ-04a admin reduces the cap before create evaluates its final guard
33  PASS  FQ-04b admin waits on the voucher and rejects a cap below the newest count
34  PASS  FQ-05a updated validity is evaluated against the create transaction time
35  PASS  FQ-05b updated validity is evaluated against the create transaction time
36  PASS  FQ-06 changed commercial terms do not reprice the already-read order
37  PASS  FQ-07 changed voucher branch scope does not alter an already-read order
38  PASS  FQ-08 replay does not spend a use after the cap is reached or the voucher is disabled
39  PASS  G01 both inclusive TIMESTAMPTZ bounds and one microsecond outside each bound
40  PASS  G02 wall clock passes expiry while PostgreSQL transaction time remains eligible
41  PASS  G03 a transaction that starts after expiration rejects before INSERT
42  PASS  H01 C08 real rollback and same UUID retry at header
43  PASS  H02 C08 real rollback and same UUID retry at detail
44  PASS  H03 C08 real rollback and same UUID retry at option
45  PASS  H04 C08 real rollback and same UUID retry at topping
46  PASS  H05 C08 real rollback and same UUID retry at log
47  PASS  H06 C08 real rollback and same UUID retry at voucherUse
48  FAIL  H07 C08 real rollback and same UUID retry at commit
49  SKIP  H08 HTTP remains pending and PostgreSQL hides data until real COMMIT # SKIP Stopped after a preceding failure
50  SKIP  I01 LPAD suffix collisions past 9999 using read-only SQL # SKIP Stopped after a preceding failure
```

</details>

#### H07 · Dữ liệu còn lại và giả thuyết đã thu hẹp

Diagnostic nóng ghi `stage=drain`, `phase=drain-session-check`, `invariant=only-owned-ended-clients-may-be-awaited`, `expected_other_sessions=0`, `actual_other_sessions=1`, `owned_session=false`, `unknown=1` và `unsafe=1`. Hook cuối cũng thấy một phiên chưa định danh. Harness dừng trước cleanup. Diagnostic hiện chưa có `backend_type` của phiên tại thời điểm lỗi nên chưa xác nhận đó là client ngoài harness hay tiến trình bảo trì. SQL chỉ đọc sau đó cho thấy autovacuum bật, nhiều bảng được autoanalyze hoặc autovacuum lúc **01:13:52 +07** trong thời đoạn suite đang chạy. G02 của cùng lượt ghi đồng hồ tại guard lúc **01:13:43.465364 +07**. Autovacuum là giả thuyết có thêm bằng chứng thời gian cho H07, chưa xác nhận danh tính phiên và chưa giải thích chắc chắn DQ-01 cũ.

Snapshot toàn DB sau H07 là `543e9c2538a1ab5465140c4f49c3bd3c891e4eb2c9ac1aaeedf958312494c477`, sequence mã đơn 203. Chẩn đoán chỉ đọc xác định một cohort mới theo marker SHA-256 `c670921b85a498c79a50d1a9b46f25df48e40fe3a9093e716475db7564785cfc`. Cohort H07 còn đúng 47 dòng như cột cuối bảng recovery và đơn retry có 72.600/10.000/62.600 đồng, `CHO_PHA`, voucher tăng một lượt. Số dòng và SHA-256 phần ngoài cohort khớp baseline cả 19 bảng. Sau khi test process kết thúc, guard ghi 0 phiên khác. Lệnh chỉ đọc không thay đổi snapshot. Phạm vi recovery được duyệt chỉ định cohort DQ-01, do đó không xóa H07 và không mở thêm suite ghi. Cần duyệt riêng cleanup H07, khôi phục hash baseline, rồi xác nhận chính sách xử lý loại backend đã định danh trước khi chạy tiếp.

#### Manifest và integrity

Manifest 81 file gốc vẫn khớp. Ứng viên sau repair có 83 file, SHA-256 `f20ca4f9ce888d439c60d4ef8310430f86006ced4db852bae65c0fc1b48dd9bf` theo quy tắc dấu phân cách literal `\n`. Bắt đầu V1 và kiểm cuối lượt dùng cùng ứng viên. V1 không đạt integrity dữ liệu vì còn H07. V2 chưa chạy.

<details>
<summary>Manifest 83 file sau repair 1</summary>

```text
MANIFEST f20ca4f9ce888d439c60d4ef8310430f86006ced4db852bae65c0fc1b48dd9bf 83
a18081ffee4dd9accb4e4f97c2bd8875d384a467a0a7ee3e701fcb17f7715bf8 .gitignore
e1e057065e6c53635395ec10507a6ca6c23dc470b15c16375a3c0951c775a12f admin-android/.gitignore
16d6d881dd88c3c7bc754202757b0c40ad0812ecbc37d01087dc7cb125a81b02 backend/.env.example
e979865273d929b648616fbba4c65bf01484c476ffa28e5782fe6e957ad29007 backend/.gitignore
6576924f84738c7a4aa1016b5244d1f34f10b52a2f571f24050d5c5d5e1959ab backend/db/schema.sql
865a07a156d29ffe8f5024cab1320e06592be6a07e2093dc7427baa5eec670b6 backend/db/seed.sql
ea17e4784f3c1421b3bbb148986f5993db6cc2a2a08c0f1dbb71f99ee7d9f78c backend/package.json
8e2a003b7cd0de0a66422fcd1fdbdee4207bf2d1e8e765bc513922ca1f2d79d3 backend/package-lock.json
6b7c4f8e7402fd66fb5d35bc0ca2e2fd4497a5c942c5801f84eebd620a350273 backend/src/app.js
5d147927e37039dc5efd080ef88ce1e945cf80a13fb74dd29e75f1648e58275c backend/src/controllers/authController.js
5faa4a18eac59f2938ec751cc53fe89277c2e8f487fd7f865f7555d3b7621fd7 backend/src/controllers/branchController.js
3d06638d373b861395818339dfb43cf9d7da572ff3db96af7b0155c1d94c3b63 backend/src/controllers/caLamController.js
dd3d7f892bfe7f7459fd711b569bb4c226461ea2064a7eaf486281ed500b2fce backend/src/controllers/employeeController.js
e87c961ced229273324f362407e96c143c03ae5bdfbbe6e471d9ba6c8a995558 backend/src/controllers/healthController.js
270e0bb377a83c17419edf83638ba54600402a8c7218b7cd94763e3a57e5d1ad backend/src/controllers/menuController.js
bad10593b833b3bc289786c92ac1325e5dbe09840e6810c27275624f498eae7d backend/src/controllers/orderController.js
b1138ef0c0dfc8ab7a36a4960bb850bd09318e68cf574bb1f338687e9ca8cb00 backend/src/controllers/productBoardController.js
783d3987eaa34178583a67edc0e013dad361e3a73cb86cd0366a31d9e52bde9c backend/src/controllers/productController.js
9cde2b267caf71de7e8ecb581a0eb8d3aea316301551d3bfe947d3a4af2f6b59 backend/src/controllers/reportController.js
285e07e4f3cdca751c2049bdc8b05c1eff7399cb0a429345f40e030dd6a1a0e2 backend/src/controllers/reviewController.js
85dcf365b3001be9fff358e75a54c3e5ce2ef7231be7a4441b7bfbef700da74c backend/src/controllers/voucherAdminController.js
d17018790ac6620642c04d3539d96bf2336db2c5041a0a60bfcd3db2c2bc1f08 backend/src/controllers/voucherController.js
c243ac2ac24abfa74aa75080e6cebd544a5b7582297c79214592ecdb4a83c4f2 backend/src/db.js
e832be5d4af26d336761fdf7c3fe3aafb0fe38ba246b289829c04baeee9ac489 backend/src/index.js
598e517ba57faa44cccbea23425904a9927e31688036a7830b763947d54141b8 backend/src/middleware/auth.js
28f6d7a2cebc56cb527bf51b18a331965f65d60102e054a505c20e08e6b30ec9 backend/src/middleware/errorHandler.js
6f9c0f01258b496f62a81e7c0e8248e0dfcf0af556552cfa92003cbf1fa6539c backend/src/routes/auth.js
e0c1c5677cf390ea92b1e4cfa07c8022a3df4b8eccad26fff8fca2a541901147 backend/src/routes/ban.js
3eec117cc8a79d7fcf0b34387022ccb5d1c870dec4eb90ecfa3862e9b783dda3 backend/src/routes/boards.js
2eb4c5bfc3b0d53ca5553f9189ccd4f64f242ba81987d6e50463d1dc9229cb35 backend/src/routes/branches.js
c6ec2d5302d5edf4cb145591eb35b8a2eb6b23c4361877e2501b428846b995cb backend/src/routes/caLam.js
9d525e8a2c27bf8d192ee4f4afcf59a220706f907e573e4938c9368e4aaf8bd6 backend/src/routes/employees.js
0ec75763b2f80ef28a0a6da042427260454580d6dd7dbcb0fe0fbee95acfacff backend/src/routes/guest.js
66df560d1fe9251cb48a409561d5dcd4470406bee8c4db5a56d27d009e5eb831 backend/src/routes/health.js
30d4e3b4507f32d0527324d20c80928d91c02f4eee9eb8c4fedf308708b01c05 backend/src/routes/menu.js
1aa4a0a2a02f8a05f457c1f6ed2476697139b790cb41b7fdc79b039fa4d664c7 backend/src/routes/orders.js
26c86fd4721e5e00b43c1ff9a5e4f64bffb8724cf7529280d1bc0563a3312de6 backend/src/routes/products.js
d89dbb6c9efcc434120081ca6843fefbd4c1ebe2db0776a9d1ffd32d12a811d6 backend/src/routes/reports.js
d358c69bc0002fcbfeb04a525bbc547086b6a9ab49a5ece2d4a8a62a46e47a0d backend/src/routes/thuc-don.js
8603cdc7c93b412809b48c3db2072d132ab1abfc4d2241ae1cee4ea64027d62f backend/src/routes/vouchers.js
24228dda0007a2c75fa90cc365e4a20143c583d8d39d6802f0086d3d0dfb5afc backend/src/services/orderReplay.js
bbc8b16fe546699ce1020504b8f3901e8912010de63bcedd96160be6d5e45bed backend/src/services/orderState.js
ded6c05f24561e186e1a1f1f1fff1a269e6f23540d30c720de3c3a7c1d68054f backend/src/services/pricing.js
6c1fdee14a642ad9878481491a033f5b0277d8d0a3f3f8d16cccf595788cbfb1 backend/src/services/pricingService.js
c9a26a16788516edf737f505d941a2ba659c1a4998eb5c8fec0e758cf801dd39 backend/src/services/quoteService.js
b846779995d498815cee030487876f361c9e121146586abd5d8f4810ba518a9f backend/src/utils/AppError.js
e0ae3c1760175312e633c173a7f8e65b171d4b0c3a781d24b7e36ab275caa9cd backend/src/utils/asyncHandler.js
36942e1e92f37a2df6302c2b419d1fc9c2f883565ced9ced94737b23d77688f4 backend/src/utils/orderInput.js
1b2c147ec8fd224825f5def24637227e068c4cc8635ca2165ed3504a5e582acd backend/test/auth.test.js
c3faa8cd926fd622f327b3300adf1d049a01f3112d2d06fec045667115f7db53 backend/test/branches.integration.test.js
4421547e16af5210941bf299b998f61bc788e6e5b38a6d640a48d529b83d2d1a backend/test/branches.test.js
b0f01c40ec87dec4d429a7584384aee3940a2c774ee1723b444bd4dac027952b backend/test/core.test.js
32bcbec86b3495e8fcfb1b181e0de2ec034869eb3d083b504f12d98afb7d1404 backend/test/employees.integration.test.js
bd4c31de1771cb7b1dca762c32d9a5dc1c53f31417b95124af985ad0ab8fd15d backend/test/employees.test.js
fa60ac1226d32d5eebd34e87541089e3429a178b04a9911ddabb282154c14bb8 backend/test/integrationDatabase.test.js
00a006df6a4b8323dd5426a97909aa9a39c272f0fd6e28693e761ecd778c82c2 backend/test/order-create.test.js
8bb8f7c3b0183ca140e9c6d8ff0305befc03966b165ebb74ac3ed5bc455b901d backend/test/order-pricing.test.js
87a8132021a17efe7fba19f0f969e21cab304189b260f280fb65fdb7f177ca4a backend/test/order-quote.test.js
5f5589410a84d8b9d9708e63aba303f75acf4efd383cf777a483ab767fc4cc9d backend/test/orders.integration.test.js
e6be3d95dc2e9bf6cd9887ed7413da664ec48273296a973845bd671c3bd09e9c backend/test/orderState.test.js
fe43ee37fbf20f57179e13f0b76ac7494476d2bee92793df6a4f730222de110a backend/test/order-transaction.test.js
43ba925e5328051ec1225a32765c5c0aa1e0a0857c0e732453b51d414cbc261e backend/test/pricing.test.js
f3acf787dc1f10ea801a8d11bb775612ded5914869f59ec6176feec43cb94ccc backend/test/products.integration.test.js
9ae48fd81d7e2b286a4edf15455e70df2451803e8eb327969c2e28862e10abb9 backend/test/products-rbac.test.js
62468a834b238e4766e6e065f58b3556e3ac1d4e7b305fcbbbc534e1af7e0441 backend/test/reports.test.js
f4ba0b83362ad89674794e61e94b777fe7979a26dbcdc0540f1e3821a3a90918 backend/test/shifts.integration.test.js
927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3 backend/test/shifts.test.js
24d0f6d4d7fab3138bf3b51847133fed4420105cf9380f2149a05ec593b3434f backend/test/shifts-close.test.js
59ae856209e44382aa25ad52202d5420ca9dc0a5efa1f6d92b3094481ad90607 backend/test/shifts-history.test.js
17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e backend/test/shifts-open.test.js
90c1c73f6e769f35fe2d97640ae36e845cf99183dabf2cb463358aa037270640 backend/test/support/employeeIntegration.js
b6898448e6f1f7afeb1ecc8c3ffabe1444905c2ca3cfe12de60f29354733ca64 backend/test/support/integrationDatabase.js
36e6c48912eeaf3e36233ab0a5e2fb61bd641f986eb45168090cc7f7038f041b backend/test/support/orderHttpMock.js
c49081bd3288494d1e46bc6e47ec290a8c7a0ab1a3b574731a84dab101aca371 backend/test/support/orderIntegration.js
beab18115b8e8746cb03328a53dbdd3ac895852a86a93148a9481ab7122f69d6 backend/test/support/productIntegration.js
4ab7e79609823046ff557977383de8f0d2a8b510b5de79b86db1e3c55acf5297 backend/test/support/shiftIntegration.js
c209c667328d8f7406ce406a2a5dbcc6fdfbc5897302effae68ca6d38507d5f4 backend/test/support/testDatabase.js
75fea15399f51b9d0201c050881fed9df69765d983ad04825d1d549ff696e46e backend/test/testDatabase.test.js
b80f354aa1eb290607757526f04e4ab669c8b6ec85f955050c69c2fcf492b1e2 backend/test/vouchers.integration.test.js
67ece92d82f23ac9b1fe8e5f6419cd4d9cf7630d22150699b467fc5c1f285c61 backend/test/vouchers.test.js
0581d23086f7283dc97d2d5bde4f60724f8115f67baa76949596790ab9800dd7 client-flutter/.gitignore
c9af75dbc2c8aa867476a09426c80b178c4aeed8b9393ae48503eedfa3273d71 client-flutter/android/.gitignore
f872e8cfaf6ffea1b57bf6b0718216ae4928000ffe211596cc84415a3855cb8b render.yaml
```

</details>

Giữ 67.676 byte của contract mục 1–13 với SHA-256 `761d7e622ddac976fcc3b6d55a42693de6545472de80d8f71b462287be87cf1e`. Mục 14, UC-01/02 và AGENTS chỉ đổi trạng thái QA. Evidence A–T và toàn bộ lịch sử mục U trước recovery được giữ nguyên. Hai file harness đã qua syntax; 6 JSON mẫu, liên kết mới, whitespace và `git diff --check` được kiểm. Không stage, commit, push, merge hoặc deploy.

**Kết luận BLOCKED.** Cleanup DQ-01 đã xác minh, Gate mới dừng ở H07 và còn cohort mới. Sáu report SQL, ngắt kết nối PostgreSQL đúng COMMIT, force-kill, trường hợp replay legacy và giới hạn mã đơn vẫn nằm ngoài kết luận runtime của lượt này. 03.06 không phát sinh API hay ghi nhận KT mới. Checkpoint **27/71 (38,03%)**, giai đoạn 3 **5/7**. Dự kiến **28/71 (39,44%)**, **6/7** sau cleanup, hai vòng đạt và BA/PO cùng người dùng nghiệm thu.

### Recovery cuối 2/2 · Backend classification, cleanup và Final Gate

**13/12/2026 · BLOCKED tại cleanup H01 của Final Gate V1.** Nhánh `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Index trống, 21 đường dẫn, 11 tracked thay đổi và 10 untracked. Node v24.11.1, npm 11.6.2. Guard cho thấy PostgreSQL 15.20, `127.0.0.1:5432`, `nhom36_test`, `current_user=session_user=nhom36_tester`, SSL false, non-superuser, 19 bảng và 0 phiên khác. Trước repair, manifest 81 file `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` và manifest 83 sau repair 1 `f20ca4f9ce888d439c60d4ef8310430f86006ced4db852bae65c0fc1b48dd9bf` đều khớp. SHA-256 của suite, support và tài liệu evidence lần lượt là `5f5589410a84d8b9d9708e63aba303f75acf4efd383cf777a483ab767fc4cc9d`, `c49081bd3288494d1e46bc6e47ec290a8c7a0ab1a3b574731a84dab101aca371` và `9f8be85902e927ecfabb1f9957a611047e3d39f2a74dd563a7a53ca3d95154f8`. PostgreSQL khớp snapshot gốc `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` và 0 fixture. Sequence quan sát đầu lượt ở 323.

#### Recovery H07 và diagnostic do người dùng và BA/PO thực hiện

Gate ban đầu V1 có 50 PASS, V2 dừng ở DQ-01 với 17 PASS, 1 FAIL, 32 SKIP. Recovery DQ-01 thành công như lịch sử ở trên. Sau repair 1, V1 mới dừng ở teardown H07 với 47 PASS, 1 FAIL, 2 SKIP. Người dùng và BA/PO đã trực tiếp phục hồi cohort H07. Họ xác minh marker `c670921b85a498c79a50d1a9b46f25df48e40fe3a9093e716475db7564785cfc`, đúng 47 dòng trong 17 bảng, 19 primary key, 30 FK, 0 external FK references và 0 user trigger bật. Trước recovery, toàn DB có snapshot `543e9c2538a1ab5465140c4f49c3bd3c891e4eb2c9ac1aaeedf958312494c477`. Diễn tập DELETE khớp baseline trước ROLLBACK. Sau ROLLBACK, phiên độc lập xác nhận snapshot H07 ban đầu giữ nguyên. Cleanup chính thức xóa 47 dòng, kiểm baseline trên cùng client trước COMMIT và qua phiên độc lập sau COMMIT. Sequence giữ 203 qua recovery. Script recovery H07 được giữ làm bằng chứng và không chạy lại. [H07 lịch sử](#h07--dữ-liệu-còn-lại-và-giả-thuyết-đã-thu-hẹp)

Người dùng và BA/PO cũng đã chạy một lượt order SQL với instrumentation trong bộ nhớ. Log `n36-order-diagnostic.log` có **50 PASS, 0 FAIL, 0 SKIP, 0 cancelled, 0 todo**, exit 0, thời gian 62.931,1771 ms, manifest 83/83 và snapshot 19/19 khớp, cuối lượt 0 phiên khác. DQ-01 ghi PID 21472 → 19984 tại `SELECT ca_lam FOR UPDATE`. FQ-01 ghi 2112 → 21776 tại conditional UPDATE voucher. H01–H07 ghi HTTP 500/201. G02 ghi 02:45:18.934930 → 02:45:19.184930 → 02:45:19.196744 +07, `tx_eligible=true` và `wall_expired=true`. H08 và I01 đều PASS. Lượt chẩn đoán diễn ra riêng ngoài Gate, không gồm regression mặc định hoặc 75 SQL hồi quy. Tập 50 ca này không được cộng thành tập test mới.

#### Repair 2 và phân loại phiên PostgreSQL

DQ-01 và H07 không tái hiện trong lượt chẩn đoán. Log lịch sử chưa ghi `backend_type` đúng lúc lỗi, nên autovacuum vẫn là giả thuyết. Thiếu sót được xác định qua source là activity cũ coi mọi backend cùng database là kết nối của harness. PostgreSQL cung cấp trường `backend_type` để phân biệt loại backend. [PostgreSQL 15 · Cumulative Statistics](https://www.postgresql.org/docs/15/monitoring-stats.html) · [PostgreSQL 15 · Routine Vacuuming](https://www.postgresql.org/docs/15/routine-vacuuming.html)

- Registry giữ PID cùng `backend_start`, không dùng PID riêng để nhận diện kết nối. Metadata activity có loại backend, state, wait event và mốc transaction. `pg_stat_clear_snapshot()` làm mới activity ngay cả khi đang trong transaction cleanup. Không đọc raw SQL của phiên lạ. [Phân loại phiên](../../../backend/test/support/orderIntegration.js)
- Chỉ chờ tối đa 10 giây với client đã đóng phía Node, khớp cả hai khóa định danh và không còn transaction, hoặc với tiến trình có đúng `backend_type=autovacuum worker`. Phiên còn mở, PID tái sử dụng, phiên lạ, `idle in transaction`, loại khác hoặc metadata không đủ làm BLOCKED. Hết deadline cũng BLOCKED. Worker bảo trì được ghi riêng và phải tự thoát trước khi đạt 0 phiên khác.
- Áp dụng cùng chính sách tại preflight, drain, trước transaction cleanup, trong transaction trước DELETE và trước COMMIT, snapshot độc lập và suite-final. Handler và auth vẫn được theo dõi ở server sau client abort. Observer vẫn đối chiếu PID và `backend_start` của blocker/waiter với ledger. Các gate không được hiểu như một lệnh khóa việc mở kết nối mới.
- Cleanup kiểm ownership và FK hiện hành, khóa và DELETE đúng ledger, kiểm số dòng mỗi bảng, xác nhận 0 hàng theo PK đã đăng ký và UUID. Sau DELETE dùng chung helper snapshot trên chính client trước COMMIT. Snapshot đọc đủ 19 bảng, UTC, `to_jsonb(t)::text`, `COLLATE "C"` và cùng SHA-256. Bất kỳ chênh lệch nào làm ROLLBACK. Sau COMMIT vẫn kiểm lại bằng phiên độc lập. Lỗi outcome COMMIT chưa rõ được ghi riêng. [Kiểm thử teardown](../../../backend/test/orders.integration.test.js)

#### QA chuyên biệt và lượt tập trung

Syntax hai JavaScript đạt. Opt-out đạt 50 SKIP và 0 FAIL; biến thể chặn module loader khỏi app, guard và SQL support cũng đạt 50 SKIP. Khôi phục phần wrapper lifecycle cũ trong bản kiểm tra chỉ đọc cho ra đúng hash suite cũ, xác nhận 50 định nghĩa case và assertion nghiệp vụ phía dưới giữ nguyên từng byte.

Classifier cô lập đạt các ca không backend, owned ended, owned active, unknown client, identity mismatch, cả hai loại idle-in-transaction đã thử, owned client còn transaction, autovacuum worker theo metadata mô phỏng, backend type null, metadata trạng thái transaction thiếu, loại khác và deadline. Lượt mô phỏng kiểm worker hoặc owned ended rời activity và gate kết thúc, cũng như worker còn hoạt động tới deadline trả BLOCKED. Các ca classifier không thêm vào 50 test chính thức.

Negative control mở kết nối local độc lập, chỉ chạy SELECT. Guard ghi `client backend`, `idle`, `unknown-client`, PID 14876, `backend_start` epoch 1797105851.933530 và chặn ngay. Kết nối đóng bình thường. Snapshot trước/sau khớp baseline, 0 fixture và 0 phiên khác.

| Lượt focus | Căn cứ nghiệp vụ | Precommit / Snapshot độc lập | Phiên khác sau |
| --- | --- | --- | --- |
| H07 · 1 | 500 trước COMMIT, ROLLBACK, retry 201 cùng UUID và 1 đơn/1 lượt | 19/19 · 19/19 | 0 |
| H07 · 2 | 500 trước COMMIT, ROLLBACK, retry 201 cùng UUID và 1 đơn/1 lượt | 19/19 · 19/19 | 0 |
| H07 · 3 | 500 trước COMMIT, ROLLBACK, retry 201 cùng UUID và 1 đơn/1 lượt | 19/19 · 19/19 | 0 |
| DQ-01 · 1 | 3928 → 15588 tại khóa ca, HTTP 201/200, 1 đơn/1 lượt | 19/19 · 19/19 | 0 |
| DQ-01 · 2 | 18556 → 22456 tại khóa ca, HTTP 201/200, 1 đơn/1 lượt | 19/19 · 19/19 | 0 |
| DQ-01 · 3 | 22252 → 18796 tại khóa ca, HTTP 201/200, 1 đơn/1 lượt | 19/19 · 19/19 | 0 |
| C07 | Client abort, giao dịch commit và replay giữ cùng đơn/lượt | 19/19 · 19/19 | 0 |
| H08 | Order/lượt và HTTP chỉ hiển thị sau COMMIT, HTTP 201 | 19/19 · 19/19 | 0 |

Không có worker PostgreSQL thật được nhận diện với `backend_type=autovacuum worker` trong các lượt kiểm của repair 2. Nhánh chờ worker đã đạt với activity mô phỏng. Nguyên nhân lịch sử DQ-01/H07 vẫn chưa xác nhận.

#### Final Double Verification Gate

Manifest ứng viên `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5`, 83 file, nối các dòng `sha256 path` bằng hai ký tự literal backslash và n, UTF-8, không có phân cách cuối. Các mốc được ghi theo từng vòng dưới đây. Node chạy từng file trong tiến trình độc lập bằng `node --test --test-isolation=none --test-reporter=tap backend/test/<file>.test.js`. Tắt cả bảy cờ khi chạy mặc định. Mỗi suite SQL bật đúng một cờ và tắt lại sau suite. Report vẫn opt-out.

| Suite | V1 PASS / FAIL / SKIP | V2 PASS / FAIL / SKIP |
| --- | --- | --- |
| Regression mặc định (25 file) | 625 / 0 / 131 | Chưa chạy |
| Order PostgreSQL | 41 / 1 / 8 | Chưa chạy |
| Branch PostgreSQL | Chưa chạy | Chưa chạy |
| Employee PostgreSQL | Chưa chạy | Chưa chạy |
| Product PostgreSQL | Chưa chạy | Chưa chạy |
| Shift PostgreSQL | Chưa chạy | Chưa chạy |
| Voucher PostgreSQL | Chưa chạy | Chưa chạy |

V1 mặc định khớp **756/756** với ứng viên trước repair 2 theo file, tên đầy đủ, thứ tự, trạng thái, lý do SKIP và exit. V1 order có đủ 50 tên case như log chẩn đoán, 41 ca đầu PASS, 1 FAIL H01, 8 SKIP do fail-fast, 0 cancelled, 0 todo và exit 1. 41 ca PASS có snapshot precommit và độc lập sau cleanup khớp. V2 chưa chạy, chưa có cặp để đối chiếu. Manifest ứng viên khớp trước V1 và ở kiểm nguồn cuối lượt.

| Suite SQL | Snapshot V1 trước / sau | Snapshot V2 trước / sau |
| --- | --- | --- |
| Order | 19/19 baseline / lệch toàn DB do cohort H01 | Chưa chạy |
| Branch, Employee, Product, Shift, Voucher | Chưa chạy | Chưa chạy |

| Case lock proof | PID blocker → waiter V1 | PID blocker → waiter V2 | SQL / tài nguyên chờ |
| --- | --- | --- | --- |
| DQ-01 | 3460 → 19844 | Chưa chạy | transactionid, khóa dòng ca FOR UPDATE |
| DQ-02 | 5516 → 6180 | Chưa chạy | transactionid, khóa dòng ca FOR UPDATE |
| DQ-03 | 9332 → 16340 | Chưa chạy | transactionid, INSERT don_hang / UNIQUE |
| DQ-04 | 18900 → 5408 | Chưa chạy | transactionid, INSERT don_hang / UNIQUE |
| DQ-05 | 9952 → 21724 | Chưa chạy | transactionid, INSERT don_hang / UNIQUE |
| E01 | 12940 → 17764 | Chưa chạy | transactionid, khóa dòng ca FOR UPDATE |
| E02 | 18384 → 17864 | Chưa chạy | transactionid, khóa dòng ca FOR UPDATE |
| E03 | 6676 → 14616 | Chưa chạy | transactionid, khóa dòng ca FOR UPDATE |
| E04 | 18660 → 23292 | Chưa chạy | transactionid, khóa dòng ca FOR UPDATE |
| FQ-01 | 11676 → 8644 | Chưa chạy | transactionid, conditional UPDATE voucher |
| FQ-02 | 23788 → 3840 | Chưa chạy | transactionid, conditional UPDATE voucher |
| FQ-04b | 18176 → 5932 | Chưa chạy | transactionid, SELECT voucher FOR UPDATE |

H01 đã ghi `step=header`, `rows=1`, HTTP 500/201 sau rollback và retry cùng UUID. Lỗi xảy ra trước khi mở transaction cleanup, phase `cleanup-before-transaction-session-check`, invariant `only-owned-ended-clients-and-autovacuum-workers-may-be-awaited`. Một backend PID 19612 có `backend_type=null`, `backend_start=null`, `state=null`, `wait_event_type=null`, `wait_event=null` và `xact_start=null`. Guard trả `unclassified-backend` và dừng ngay. Hook kiểm trạng thái cuối suite cũng báo lỗi. Dấu thời gian và metadata sau khi backend đã biến mất không đủ định danh PID này. PostgreSQL có thể ẩn một số cột activity với tài khoản thường. [PostgreSQL 15 · Viewing Statistics](https://www.postgresql.org/docs/15/monitoring-stats.html)

Sau V1 chỉ chạy truy vấn đọc. Snapshot toàn DB là `87efc1714b98d034b0fc3d278c40af5cdaf29e7fc5e6bfdaf3aa63b932e74b7d`; sequence mã đơn 381 và 0 phiên khác. Tìm thấy một cohort marker SHA-256 `734ddb20b44b4cc59c1c304c7cb33a2b1a5f2885ecf5a4a8c115a0fe53324fd4`, 47 dòng trong 17 bảng, gồm một đơn retry CHO_PHA với 72.600/10.000/62.600 đồng, 1 detail, 2 snapshot lựa chọn, 1 log và voucher tăng đúng một lượt. Bỏ đúng cohort theo marker/FK khi đọc cho thấy mọi count và SHA-256 của phần dữ liệu ngoài cohort khớp baseline 19/19. Không tự xóa cohort mới và không chạy các suite ghi tiếp.

| Bảng | Dòng baseline | Dòng sau H01 | Dòng thuộc cohort |
| --- | ---: | ---: | ---: |
| `chi_nhanh` | 3 | 5 | 2 |
| `nguoi_dung` | 6 | 12 | 6 |
| `ban` | 30 | 34 | 4 |
| `ca_lam` | 45 | 47 | 2 |
| `ma_giam_gia` | 3 | 5 | 2 |
| `nhom_mon` | 5 | 6 | 1 |
| `mon` | 32 | 35 | 3 |
| `mon_chi_nhanh` | 87 | 91 | 4 |
| `nhom_tuy_chon` | 3 | 5 | 2 |
| `tuy_chon` | 9 | 13 | 4 |
| `mon_tuy_chon` | 75 | 77 | 2 |
| `topping` | 5 | 9 | 4 |
| `mon_topping` | 76 | 82 | 6 |
| `don_hang` | 66 | 67 | 1 |
| `chi_tiet_don` | 136 | 137 | 1 |
| `chi_tiet_don_tuy_chon` | 405 | 407 | 2 |
| `danh_gia` | 0 | 0 | 0 |
| `lich_su_diem` | 26 | 26 | 0 |
| `don_hang_log` | 190 | 191 | 1 |

<details>
<summary>Đối chiếu theo file của 756 danh tính regression mặc định</summary>

| File | V1 PASS / FAIL / SKIP | V2 PASS / FAIL / SKIP | Trạng thái, thứ tự và SKIP |
| --- | --- | --- | --- |
| `auth.test.js` | 8 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `branches.integration.test.js` | 0 / 0 / 6 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `branches.test.js` | 14 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `core.test.js` | 9 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `employees.integration.test.js` | 0 / 0 / 15 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `employees.test.js` | 33 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `integrationDatabase.test.js` | 8 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `order-create.test.js` | 40 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `order-pricing.test.js` | 12 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `order-quote.test.js` | 13 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `orders.integration.test.js` | 0 / 0 / 50 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `orderState.test.js` | 17 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `order-transaction.test.js` | 15 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `pricing.test.js` | 36 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `products.integration.test.js` | 0 / 0 / 12 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `products-rbac.test.js` | 31 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `reports.test.js` | 5 / 0 / 6 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `shifts.integration.test.js` | 0 / 0 / 31 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `shifts.test.js` | 44 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `shifts-close.test.js` | 112 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `shifts-history.test.js` | 102 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `shifts-open.test.js` | 82 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `testDatabase.test.js` | 22 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `vouchers.integration.test.js` | 0 / 0 / 11 | Chưa chạy | V1 khớp baseline trước repair 2 |
| `vouchers.test.js` | 22 / 0 / 0 | Chưa chạy | V1 khớp baseline trước repair 2 |

</details>

<details>
<summary>50 danh tính order trong Final Gate V1</summary>

```text
01 PASS / NOT-RUN A01 branch price is selected by table on real quote
02 PASS / NOT-RUN A02 two real orders ignore eight client prices and persist exact snapshots
03 PASS / NOT-RUN A03 zero base price, duplicates, quantities and both payment methods
04 PASS / NOT-RUN A04 required and multiple groups with invalid options and toppings
05 PASS / NOT-RUN A05 invalid catalog and operating conditions, quote and check without a shift
06 PASS / NOT-RUN A06 real create recalculates after price changes between quote and submit
07 PASS / NOT-RUN A07 catalog and voucher changes leave historical snapshots unchanged
08 PASS / NOT-RUN A08 money boundary allowed by schema and out-of-range BIGINT voucher
09 PASS / NOT-RUN B01 B02 six business voucher outcomes, trim and case sensitivity
10 PASS / NOT-RUN B03 B04 percentage, cap, floor, clamp and quote/check read-only on all 19 tables
11 PASS / NOT-RUN B05 input aliases, malformed JSON, payment and real JWT roles
12 PASS / NOT-RUN C01 C02 exact six-field DTO and normalized multiset replay
13 PASS / NOT-RUN C03 changed table, branch, cart, notes, voucher and payment never disclose the old order
14 PASS / NOT-RUN C04 guest and customer principals are bound before replay
15 PASS / NOT-RUN C05 replay survives closed shift, inactive branch/table, stock, pricing and voucher changes
16 PASS / NOT-RUN C06 schema-allowed legacy detail, voucher and branch inconsistencies fail closed
17 PASS / NOT-RUN C07 HTTP response aborted before commit, replay after durable order
18 PASS / NOT-RUN DQ-01 concurrent UUID with one shift
19 PASS / NOT-RUN DQ-02 concurrent UUID with one shift
20 PASS / NOT-RUN DQ-03 concurrent UUID with distinct shifts
21 PASS / NOT-RUN DQ-04 concurrent UUID with distinct shifts
22 PASS / NOT-RUN DQ-05 exact UNIQUE catch replays HTTP against a schema-valid SQL competitor
23 PASS / NOT-RUN DQ-06 early UUID lookup misses, then close commits and recovery finds the order
24 PASS / NOT-RUN DQ-07 a real order-code UNIQUE violation is not misclassified as UUID replay
25 PASS / NOT-RUN E01 real create and close serialize on the shift row
26 PASS / NOT-RUN E02 real create and close serialize on the shift row
27 PASS / NOT-RUN E03 real create and close serialize on the shift row
28 PASS / NOT-RUN E04 real create and close serialize on the shift row
29 PASS / NOT-RUN FQ-01 two shifts contend for the last voucher use
30 PASS / NOT-RUN FQ-02 two shifts contend for the last voucher use
31 PASS / NOT-RUN FQ-03 admin disables a voucher after the real create read
32 PASS / NOT-RUN FQ-04a admin reduces the cap before create evaluates its final guard
33 PASS / NOT-RUN FQ-04b admin waits on the voucher and rejects a cap below the newest count
34 PASS / NOT-RUN FQ-05a updated validity is evaluated against the create transaction time
35 PASS / NOT-RUN FQ-05b updated validity is evaluated against the create transaction time
36 PASS / NOT-RUN FQ-06 changed commercial terms do not reprice the already-read order
37 PASS / NOT-RUN FQ-07 changed voucher branch scope does not alter an already-read order
38 PASS / NOT-RUN FQ-08 replay does not spend a use after the cap is reached or the voucher is disabled
39 PASS / NOT-RUN G01 both inclusive TIMESTAMPTZ bounds and one microsecond outside each bound
40 PASS / NOT-RUN G02 wall clock passes expiry while PostgreSQL transaction time remains eligible
41 PASS / NOT-RUN G03 a transaction that starts after expiration rejects before INSERT
42 FAIL / NOT-RUN H01 C08 real rollback and same UUID retry at header
43 SKIP / NOT-RUN H02 C08 real rollback and same UUID retry at detail # SKIP Stopped after a preceding failure
44 SKIP / NOT-RUN H03 C08 real rollback and same UUID retry at option # SKIP Stopped after a preceding failure
45 SKIP / NOT-RUN H04 C08 real rollback and same UUID retry at topping # SKIP Stopped after a preceding failure
46 SKIP / NOT-RUN H05 C08 real rollback and same UUID retry at log # SKIP Stopped after a preceding failure
47 SKIP / NOT-RUN H06 C08 real rollback and same UUID retry at voucherUse # SKIP Stopped after a preceding failure
48 SKIP / NOT-RUN H07 C08 real rollback and same UUID retry at commit # SKIP Stopped after a preceding failure
49 SKIP / NOT-RUN H08 HTTP remains pending and PostgreSQL hides data until real COMMIT # SKIP Stopped after a preceding failure
50 SKIP / NOT-RUN I01 LPAD suffix collisions past 9999 using read-only SQL # SKIP Stopped after a preceding failure
```

</details>

<details>
<summary>Manifest ứng viên cuối gồm 83 file</summary>

```text
MANIFEST b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5 83
a18081ffee4dd9accb4e4f97c2bd8875d384a467a0a7ee3e701fcb17f7715bf8 .gitignore
e1e057065e6c53635395ec10507a6ca6c23dc470b15c16375a3c0951c775a12f admin-android/.gitignore
16d6d881dd88c3c7bc754202757b0c40ad0812ecbc37d01087dc7cb125a81b02 backend/.env.example
e979865273d929b648616fbba4c65bf01484c476ffa28e5782fe6e957ad29007 backend/.gitignore
6576924f84738c7a4aa1016b5244d1f34f10b52a2f571f24050d5c5d5e1959ab backend/db/schema.sql
865a07a156d29ffe8f5024cab1320e06592be6a07e2093dc7427baa5eec670b6 backend/db/seed.sql
ea17e4784f3c1421b3bbb148986f5993db6cc2a2a08c0f1dbb71f99ee7d9f78c backend/package.json
8e2a003b7cd0de0a66422fcd1fdbdee4207bf2d1e8e765bc513922ca1f2d79d3 backend/package-lock.json
6b7c4f8e7402fd66fb5d35bc0ca2e2fd4497a5c942c5801f84eebd620a350273 backend/src/app.js
5d147927e37039dc5efd080ef88ce1e945cf80a13fb74dd29e75f1648e58275c backend/src/controllers/authController.js
5faa4a18eac59f2938ec751cc53fe89277c2e8f487fd7f865f7555d3b7621fd7 backend/src/controllers/branchController.js
3d06638d373b861395818339dfb43cf9d7da572ff3db96af7b0155c1d94c3b63 backend/src/controllers/caLamController.js
dd3d7f892bfe7f7459fd711b569bb4c226461ea2064a7eaf486281ed500b2fce backend/src/controllers/employeeController.js
e87c961ced229273324f362407e96c143c03ae5bdfbbe6e471d9ba6c8a995558 backend/src/controllers/healthController.js
270e0bb377a83c17419edf83638ba54600402a8c7218b7cd94763e3a57e5d1ad backend/src/controllers/menuController.js
bad10593b833b3bc289786c92ac1325e5dbe09840e6810c27275624f498eae7d backend/src/controllers/orderController.js
b1138ef0c0dfc8ab7a36a4960bb850bd09318e68cf574bb1f338687e9ca8cb00 backend/src/controllers/productBoardController.js
783d3987eaa34178583a67edc0e013dad361e3a73cb86cd0366a31d9e52bde9c backend/src/controllers/productController.js
9cde2b267caf71de7e8ecb581a0eb8d3aea316301551d3bfe947d3a4af2f6b59 backend/src/controllers/reportController.js
285e07e4f3cdca751c2049bdc8b05c1eff7399cb0a429345f40e030dd6a1a0e2 backend/src/controllers/reviewController.js
85dcf365b3001be9fff358e75a54c3e5ce2ef7231be7a4441b7bfbef700da74c backend/src/controllers/voucherAdminController.js
d17018790ac6620642c04d3539d96bf2336db2c5041a0a60bfcd3db2c2bc1f08 backend/src/controllers/voucherController.js
c243ac2ac24abfa74aa75080e6cebd544a5b7582297c79214592ecdb4a83c4f2 backend/src/db.js
e832be5d4af26d336761fdf7c3fe3aafb0fe38ba246b289829c04baeee9ac489 backend/src/index.js
598e517ba57faa44cccbea23425904a9927e31688036a7830b763947d54141b8 backend/src/middleware/auth.js
28f6d7a2cebc56cb527bf51b18a331965f65d60102e054a505c20e08e6b30ec9 backend/src/middleware/errorHandler.js
6f9c0f01258b496f62a81e7c0e8248e0dfcf0af556552cfa92003cbf1fa6539c backend/src/routes/auth.js
e0c1c5677cf390ea92b1e4cfa07c8022a3df4b8eccad26fff8fca2a541901147 backend/src/routes/ban.js
3eec117cc8a79d7fcf0b34387022ccb5d1c870dec4eb90ecfa3862e9b783dda3 backend/src/routes/boards.js
2eb4c5bfc3b0d53ca5553f9189ccd4f64f242ba81987d6e50463d1dc9229cb35 backend/src/routes/branches.js
c6ec2d5302d5edf4cb145591eb35b8a2eb6b23c4361877e2501b428846b995cb backend/src/routes/caLam.js
9d525e8a2c27bf8d192ee4f4afcf59a220706f907e573e4938c9368e4aaf8bd6 backend/src/routes/employees.js
0ec75763b2f80ef28a0a6da042427260454580d6dd7dbcb0fe0fbee95acfacff backend/src/routes/guest.js
66df560d1fe9251cb48a409561d5dcd4470406bee8c4db5a56d27d009e5eb831 backend/src/routes/health.js
30d4e3b4507f32d0527324d20c80928d91c02f4eee9eb8c4fedf308708b01c05 backend/src/routes/menu.js
1aa4a0a2a02f8a05f457c1f6ed2476697139b790cb41b7fdc79b039fa4d664c7 backend/src/routes/orders.js
26c86fd4721e5e00b43c1ff9a5e4f64bffb8724cf7529280d1bc0563a3312de6 backend/src/routes/products.js
d89dbb6c9efcc434120081ca6843fefbd4c1ebe2db0776a9d1ffd32d12a811d6 backend/src/routes/reports.js
d358c69bc0002fcbfeb04a525bbc547086b6a9ab49a5ece2d4a8a62a46e47a0d backend/src/routes/thuc-don.js
8603cdc7c93b412809b48c3db2072d132ab1abfc4d2241ae1cee4ea64027d62f backend/src/routes/vouchers.js
24228dda0007a2c75fa90cc365e4a20143c583d8d39d6802f0086d3d0dfb5afc backend/src/services/orderReplay.js
bbc8b16fe546699ce1020504b8f3901e8912010de63bcedd96160be6d5e45bed backend/src/services/orderState.js
ded6c05f24561e186e1a1f1f1fff1a269e6f23540d30c720de3c3a7c1d68054f backend/src/services/pricing.js
6c1fdee14a642ad9878481491a033f5b0277d8d0a3f3f8d16cccf595788cbfb1 backend/src/services/pricingService.js
c9a26a16788516edf737f505d941a2ba659c1a4998eb5c8fec0e758cf801dd39 backend/src/services/quoteService.js
b846779995d498815cee030487876f361c9e121146586abd5d8f4810ba518a9f backend/src/utils/AppError.js
e0ae3c1760175312e633c173a7f8e65b171d4b0c3a781d24b7e36ab275caa9cd backend/src/utils/asyncHandler.js
36942e1e92f37a2df6302c2b419d1fc9c2f883565ced9ced94737b23d77688f4 backend/src/utils/orderInput.js
1b2c147ec8fd224825f5def24637227e068c4cc8635ca2165ed3504a5e582acd backend/test/auth.test.js
c3faa8cd926fd622f327b3300adf1d049a01f3112d2d06fec045667115f7db53 backend/test/branches.integration.test.js
4421547e16af5210941bf299b998f61bc788e6e5b38a6d640a48d529b83d2d1a backend/test/branches.test.js
b0f01c40ec87dec4d429a7584384aee3940a2c774ee1723b444bd4dac027952b backend/test/core.test.js
32bcbec86b3495e8fcfb1b181e0de2ec034869eb3d083b504f12d98afb7d1404 backend/test/employees.integration.test.js
bd4c31de1771cb7b1dca762c32d9a5dc1c53f31417b95124af985ad0ab8fd15d backend/test/employees.test.js
fa60ac1226d32d5eebd34e87541089e3429a178b04a9911ddabb282154c14bb8 backend/test/integrationDatabase.test.js
00a006df6a4b8323dd5426a97909aa9a39c272f0fd6e28693e761ecd778c82c2 backend/test/order-create.test.js
8bb8f7c3b0183ca140e9c6d8ff0305befc03966b165ebb74ac3ed5bc455b901d backend/test/order-pricing.test.js
87a8132021a17efe7fba19f0f969e21cab304189b260f280fb65fdb7f177ca4a backend/test/order-quote.test.js
a1b5a697e2d743f65155e3680e3b33cc83e43fe121e8bb052bb6322299b9b939 backend/test/orders.integration.test.js
e6be3d95dc2e9bf6cd9887ed7413da664ec48273296a973845bd671c3bd09e9c backend/test/orderState.test.js
fe43ee37fbf20f57179e13f0b76ac7494476d2bee92793df6a4f730222de110a backend/test/order-transaction.test.js
43ba925e5328051ec1225a32765c5c0aa1e0a0857c0e732453b51d414cbc261e backend/test/pricing.test.js
f3acf787dc1f10ea801a8d11bb775612ded5914869f59ec6176feec43cb94ccc backend/test/products.integration.test.js
9ae48fd81d7e2b286a4edf15455e70df2451803e8eb327969c2e28862e10abb9 backend/test/products-rbac.test.js
62468a834b238e4766e6e065f58b3556e3ac1d4e7b305fcbbbc534e1af7e0441 backend/test/reports.test.js
f4ba0b83362ad89674794e61e94b777fe7979a26dbcdc0540f1e3821a3a90918 backend/test/shifts.integration.test.js
927700192b08125551630d6720ed3cd99d1ec0f05fd0580a667b75c8242e98f3 backend/test/shifts.test.js
24d0f6d4d7fab3138bf3b51847133fed4420105cf9380f2149a05ec593b3434f backend/test/shifts-close.test.js
59ae856209e44382aa25ad52202d5420ca9dc0a5efa1f6d92b3094481ad90607 backend/test/shifts-history.test.js
17da4147761c58400e83c660c95bd367cf5ae0477e6e35c0f5b9dd8cbb4b0c7e backend/test/shifts-open.test.js
90c1c73f6e769f35fe2d97640ae36e845cf99183dabf2cb463358aa037270640 backend/test/support/employeeIntegration.js
b6898448e6f1f7afeb1ecc8c3ffabe1444905c2ca3cfe12de60f29354733ca64 backend/test/support/integrationDatabase.js
36e6c48912eeaf3e36233ab0a5e2fb61bd641f986eb45168090cc7f7038f041b backend/test/support/orderHttpMock.js
132fa0ebee543b971a0d7bb893fba3a77b7408e4eef0d216ad40a7daa76d1c5e backend/test/support/orderIntegration.js
beab18115b8e8746cb03328a53dbdd3ac895852a86a93148a9481ab7122f69d6 backend/test/support/productIntegration.js
4ab7e79609823046ff557977383de8f0d2a8b510b5de79b86db1e3c55acf5297 backend/test/support/shiftIntegration.js
c209c667328d8f7406ce406a2a5dbcc6fdfbc5897302effae68ca6d38507d5f4 backend/test/support/testDatabase.js
75fea15399f51b9d0201c050881fed9df69765d983ad04825d1d549ff696e46e backend/test/testDatabase.test.js
b80f354aa1eb290607757526f04e4ab669c8b6ec85f955050c69c2fcf492b1e2 backend/test/vouchers.integration.test.js
67ece92d82f23ac9b1fe8e5f6419cd4d9cf7630d22150699b467fc5c1f285c61 backend/test/vouchers.test.js
0581d23086f7283dc97d2d5bde4f60724f8115f67baa76949596790ab9800dd7 client-flutter/.gitignore
c9af75dbc2c8aa867476a09426c80b178c4aeed8b9393ae48503eedfa3273d71 client-flutter/android/.gitignore
f872e8cfaf6ffea1b57bf6b0718216ae4928000ffe211596cc84415a3855cb8b render.yaml
```

</details>

#### Integrity và bàn giao

Trạng thái cuối lượt **BLOCKED**. Dữ liệu ngoài cohort H01 khớp gốc 19/19, toàn DB còn 47 dòng fixture và 0 phiên khác. Snapshot đầy đủ chưa đạt điều kiện Final Gate. Không còn repair được tự động thực hiện và không còn suite ghi nào đã được bắt đầu sau điểm dừng.

Giữ 67.676 byte của contract mục 1–13, SHA-256 `761d7e622ddac976fcc3b6d55a42693de6545472de80d8f71b462287be87cf1e`. Chỉ cập nhật trạng thái QA trong AGENTS, contract §14 và UC-01/02. Evidence lịch sử được giữ nguyên tới trước mục này, hash bàn giao `9f8be85902e927ecfabb1f9957a611047e3d39f2a74dd563a7a53ca3d95154f8`. 81 file đã nghiệm thu giữ nguyên, cùng production source, schema/seed, các app, các suite và support cũ. Syntax, 6 JSON mẫu, link và whitespace gồm untracked được kiểm. Index trống. Repo vẫn có 21 đường dẫn tích lũy.

**Kết luận BLOCKED.** Đã dùng **2/2 repair**. Nguyên nhân lịch sử DQ-01/H07 chưa xác nhận. Giới hạn còn lại gồm 6 report SQL ở giai đoạn 7, đứt kết nối đúng COMMIT, force-kill, legacy replay và mã đơn LPAD. 03.06 không thêm API hoặc thay ghi nhận KT. Checkpoint chính thức **27/71 (38,03%)**, giai đoạn 3 **5/7**. Dự kiến **28/71 (39,44%)**, **6/7** sau BA/PO review và người dùng nghiệm thu. Chưa sang 03.07.

### Quyết định PM B/C · Recovery H01, dời Final Gate và bàn giao 04.01

**13/12/2026 · B BLOCKED tại kiểm quyền quản trị. C đã kích hoạt.** PM duyệt một lần thử B ở tầng môi trường với nguyên trạng Repair 2, và duyệt tự động chuyển C nếu bất kỳ guard nào thất bại. 03.06 ở trạng thái **BLOCKED / QA DEFERRED TO STAGE 7**, 03.07 pending, 04.01 phân tích chỉ đọc để BA/PO review. Checkpoint chính thức **27/71 (38,03%)**, giai đoạn 3 **5/7**, phần P4 ban đầu **20/24 (83,33%)**. 04.01 chưa được tính tiến độ. Repair budget **2/2** đã dùng.

#### Baseline và phục hồi H01

Nhánh `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`, index trống, 21 đường dẫn gồm 11 tracked và 10 untracked. Trước khi động đến DB, đối chiếu từng path/hash của manifest 81 bảo vệ `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` và manifest 83 Repair 2 `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5`. Quy tắc là UTF-8, phân cách literal backslash và n, không có phân cách cuối. Toàn bộ evidence trước phần này có SHA-256 `18144e6fdd4ed5117a1fd986ff0a523a451f6331a3bc71f7491fd8bf10ec120a`.

Kết nối qua guard đã nghiệm thu cho PostgreSQL **15.20**, host `127.0.0.1:5432`, DB `nhom36_test`, `current_user=session_user=nhom36_tester`, SSL false, non-superuser, catalog 19 bảng. Dùng phương pháp H07 với hằng số riêng H01, chạy script chuyển thể qua stdin, không chạy script H07 nguyên trạng. Xác minh marker SHA-256 `734ddb20b44b4cc59c1c304c7cb33a2b1a5f2885ecf5a4a8c115a0fe53324fd4`, đúng 47 dòng trong 17 bảng. Một đơn `CHO_PHA` có tổng hàng 72.600, giảm 10.000, thành tiền 62.600 đồng, 1 detail, 2 lựa chọn snapshot, 1 log và voucher tăng đúng một lượt. Đã kiểm 19 primary key, composite key của bảng nối, UUID tại hàng đơn, 30 FK, 0 external FK reference, 0 enabled user trigger và 0 rewrite rule public. Không xuất giá trị khóa đơn.

| Mốc recovery | SHA-256 tổng | Guard |
| --- | --- | --- |
| H01 trước recovery | `87efc1714b98d034b0fc3d278c40af5cdaf29e7fc5e6bfdaf3aa63b932e74b7d` | Khớp snapshot BLOCKED |
| Lọc đúng cohort H01 trước thao tác | `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | Khớp count và hash ngoài cohort của 19 bảng |
| Sau DELETE trong diễn tập, trước ROLLBACK | `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | Cùng client, đúng 47 dòng |
| Sau ROLLBACK, kết nối độc lập | `87efc1714b98d034b0fc3d278c40af5cdaf29e7fc5e6bfdaf3aa63b932e74b7d` | Phục hồi chính xác trạng thái trước diễn tập |
| Sau DELETE chính thức, trước COMMIT | `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | Cùng client, đúng 47 dòng |
| Sau COMMIT, kết nối độc lập | `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3` | 19/19, 0 fixture, 0 phiên khác |

Cả hai transaction đều khóa bảng `SHARE ROW EXCLUSIVE NOWAIT`, khóa từng dòng chính xác rồi DELETE tường minh theo thứ tự bảng con trước bảng cha. Đối chiếu snapshot đầy đủ 19 bảng trên cùng client trước khi kết thúc và qua phiên chỉ đọc độc lập sau đó. Sequence giữ **381**, và số đơn sau recovery **66**.

| Bảng | DELETE trong diễn tập | DELETE đã COMMIT |
| --- | ---: | ---: |
| `chi_nhanh` | 2 | 2 |
| `nguoi_dung` | 6 | 6 |
| `ban` | 4 | 4 |
| `ca_lam` | 2 | 2 |
| `ma_giam_gia` | 2 | 2 |
| `nhom_mon` | 1 | 1 |
| `mon` | 3 | 3 |
| `mon_chi_nhanh` | 4 | 4 |
| `nhom_tuy_chon` | 2 | 2 |
| `tuy_chon` | 4 | 4 |
| `mon_tuy_chon` | 2 | 2 |
| `topping` | 4 | 4 |
| `mon_topping` | 6 | 6 |
| `don_hang` | 1 | 1 |
| `chi_tiet_don` | 1 | 1 |
| `chi_tiet_don_tuy_chon` | 2 | 2 |
| `danh_gia` | 0 | 0 |
| `lich_su_diem` | 0 | 0 |
| `don_hang_log` | 1 | 1 |
| **Tổng** | **47** | **47** |

#### Phương án B và trạng thái quyền PostgreSQL

| Kiểm tra | Trước recovery | Sau recovery, cuối lượt |
| --- | --- | --- |
| Role đăng nhập và role hiện hành | `nhom36_tester` / `nhom36_tester` | Khớp |
| `pg_has_role('pg_read_all_stats','MEMBER')` | false | false |
| `pg_has_role('pg_read_all_stats','USAGE')` | false | false |
| Superuser / CREATEROLE | false / false | false / false |
| Role quản trị hoặc ADMIN OPTION phù hợp có thể truy cập từ tester | false | false |
| Database ứng dụng ngoài `nhom36_test` (không tính template và `postgres`) | 0 theo catalog | 0 theo catalog |

Kết nối quản trị độc lập có ủy quyền không được cung cấp trong lượt này. Vì vậy kiểm chứng metadata với role thứ hai **chưa chạy**, bước GRANT **chưa thực hiện**, negative control sau đổi môi trường và hai vòng Gate B **chưa chạy**. REVOKE **không áp dụng** vì lượt này không thay membership. Đối chiếu qua phiên mới cho thấy trạng thái quyền không đổi và không còn phiên do lượt này tạo. Quyền đọc thống kê toàn instance là ràng buộc của phương án B, kết quả catalog không thay thế việc xác minh ủy quyền quản trị. [Quyền đọc activity PostgreSQL 15](https://www.postgresql.org/docs/15/monitoring-stats.html) · [Predefined roles](https://www.postgresql.org/docs/15/predefined-roles.html) · [Role membership](https://www.postgresql.org/docs/15/role-membership.html)

H01 lịch sử đã rollback và retry HTTP 500/201. Guard chặn trước cleanup do PID 19612 có `backend_type`, `backend_start`, `state`, `wait_event_type`, `wait_event` và `xact_start` đều null. Invariant `only-owned-ended-clients-and-autovacuum-workers-may-be-awaited` ghi `unclassified-backend`. H01 không bổ sung bằng chứng lỗi nghiệp vụ. Danh tính PID 19612, nguyên nhân lịch sử DQ-01/H07/H01 và giả thuyết autovacuum chưa được xác nhận. Phương án B chưa có quan sát worker thật hoặc đối chiếu trước/sau cấp quyền.

#### QA-DEBT-03.06 · Giai đoạn 7

- **Nguồn gốc và ứng viên.** Gate ban đầu V1 50/50 order SQL, V2 17 PASS, 1 FAIL DQ-01, 32 SKIP. Repair 1 V1 47 PASS, 1 FAIL H07, 2 SKIP. Người dùng và BA/PO chạy diagnostic 50/50 PASS, độc lập với Gate. Repair 2 Final V1 41 PASS, 1 FAIL H01, 8 SKIP. Hai lượt order SQL 50/50 thuộc lịch sử, không ghép thành một cặp Final Gate. Regression 625 PASS, negative control, 8 ca tập trung, lock proof, replay, tranh voucher và rollback đã có evidence. 03.02–03.05 giữ nghiệm thu của người dùng. Ứng viên giữ manifest 83 `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5`.
- **Kết quả B/C và trạng thái DB.** H01 đã phục hồi. DB không còn cohort, hash 19 bảng khớp baseline và 0 phiên khác. B BLOCKED do thiếu kết nối quản trị hợp lệ, chính sách C áp dụng. Metadata null của H01 là diagnostic mới nhất của Gate. Giới hạn quan sát của role thường cần được kiểm chứng trong môi trường được duyệt khi mở lại.
- **Điều kiện mở lại.** Giai đoạn 7 cần PM/BA/PO duyệt riêng môi trường PostgreSQL cô lập, phương án quan sát metadata với quyền được xác minh, snapshot nền sạch và quyền trước/sau có thể đối chiếu. Giữ negative control client lạ, 0 fixture, 0 phiên khác, guard phiên chưa phân loại và invariant trước COMMIT. Không mở Repair 3 theo quyết định này.
- **Acceptance giữ nguyên.** Hai vòng liên tiếp trên cùng ứng viên, từng file một tiến trình, mỗi vòng có 625 regression PASS / 131 SKIP, 50 order SQL PASS và 75 SQL hồi quy PASS gồm branch 6, employee 15, product 12, shift 31, voucher 11. 0 FAIL, 0 cancelled, 0 todo. So 756 + 50 + 75 danh tính, lý do SKIP, lock proof, oracle và manifest ba mốc. Snapshot 19 bảng khớp trước/sau từng suite và cuối vòng, 0 fixture/phiên. Tổng 750 ca PASS riêng biệt. Sáu report SQL giữ phạm vi giai đoạn 7.
- **Dependency.** 03.07 vẫn pending và chưa đóng gói giai đoạn 3. 04.01 chỉ phân tích. Các bước đọc, rà contract và chuẩn bị mock độc lập có thể tiến hành theo review riêng. Kiểm thử ghi chỉ bắt đầu khi môi trường đã xác minh an toàn và có ủy quyền tương ứng. Trước bàn giao backend chính thức P2/P3, trước merge/deploy và nghiệm thu cuối cần giải quyết QA-DEBT-03.06, xác minh client và backend cùng contract/revision, đối chiếu môi trường, dữ liệu và role. Mục QA debt không cộng nhiệm vụ mới vào mẫu số 71 và không cộng đóng góp P1/P4.

#### Mốc bàn giao mã và diff sang 04.01

Các thay đổi nghiệp vụ 03.02–03.05 nằm ở quote/create/pricing, validate input, comparator replay và mount route liên quan. Hai file tích hợp dưới đây là ứng viên Repair 2. Các endpoint đọc, hủy và đổi trạng thái vẫn dùng nghiệp vụ P1. Diff gói tích lũy có 8 file production tracked, 2 source mới, 5 file unit/mock/support, 2 file PostgreSQL test/support và 4 tài liệu, tổng 21 đường dẫn. File untracked được đối chiếu hash riêng. 67.676 byte contract mục 1–13 vẫn có SHA-256 `761d7e622ddac976fcc3b6d55a42693de6545472de80d8f71b462287be87cf1e`. Mục 14, AGENTS và use case đổi trạng thái QA. 03.07 chưa stage và chưa commit.

<details>
<summary>SHA-256 của 17 file source và test trong gói 03.06</summary>

```text
6b7c4f8e7402fd66fb5d35bc0ca2e2fd4497a5c942c5801f84eebd620a350273 backend/src/app.js
bad10593b833b3bc289786c92ac1325e5dbe09840e6810c27275624f498eae7d backend/src/controllers/orderController.js
d17018790ac6620642c04d3539d96bf2336db2c5041a0a60bfcd3db2c2bc1f08 backend/src/controllers/voucherController.js
1aa4a0a2a02f8a05f457c1f6ed2476697139b790cb41b7fdc79b039fa4d664c7 backend/src/routes/orders.js
8603cdc7c93b412809b48c3db2072d132ab1abfc4d2241ae1cee4ea64027d62f backend/src/routes/vouchers.js
ded6c05f24561e186e1a1f1f1fff1a269e6f23540d30c720de3c3a7c1d68054f backend/src/services/pricing.js
6c1fdee14a642ad9878481491a033f5b0277d8d0a3f3f8d16cccf595788cbfb1 backend/src/services/pricingService.js
c9a26a16788516edf737f505d941a2ba659c1a4998eb5c8fec0e758cf801dd39 backend/src/services/quoteService.js
24228dda0007a2c75fa90cc365e4a20143c583d8d39d6802f0086d3d0dfb5afc backend/src/services/orderReplay.js
36942e1e92f37a2df6302c2b419d1fc9c2f883565ced9ced94737b23d77688f4 backend/src/utils/orderInput.js
00a006df6a4b8323dd5426a97909aa9a39c272f0fd6e28693e761ecd778c82c2 backend/test/order-create.test.js
8bb8f7c3b0183ca140e9c6d8ff0305befc03966b165ebb74ac3ed5bc455b901d backend/test/order-pricing.test.js
87a8132021a17efe7fba19f0f969e21cab304189b260f280fb65fdb7f177ca4a backend/test/order-quote.test.js
fe43ee37fbf20f57179e13f0b76ac7494476d2bee92793df6a4f730222de110a backend/test/order-transaction.test.js
a1b5a697e2d743f65155e3680e3b33cc83e43fe121e8bb052bb6322299b9b939 backend/test/orders.integration.test.js
36e6c48912eeaf3e36233ab0a5e2fb61bd641f986eb45168090cc7f7038f041b backend/test/support/orderHttpMock.js
132fa0ebee543b971a0d7bb893fba3a77b7408e4eef0d216ad40a7daa76d1c5e backend/test/support/orderIntegration.js
```

</details>

### W13-FINAL-04.01 · Phân tích chỉ đọc về đơn hàng, trạng thái và theo dõi

**Đã lập bản phân tích để BA/PO review.** Dùng baseline `3cf56de` với ứng viên 03.06 theo manifest trên. Đọc đề INT4211 C.3 và Đề 1, hồ sơ tuần 9, AGENTS §3.4 và §7.4–7.5, UC-01–04, contract §9.7, §13 và §14. Đề yêu cầu khách theo dõi đơn của mình, Admin có hàng đợi và âm báo, phân quyền ở server, cập nhật trạng thái bằng transaction. Hồ sơ tuần 9 cụ thể hóa polling Admin khoảng 3 giây và Client 5 giây. [Đề INT4211](../../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Hồ sơ tuần 9](../../../final.docx) · [UC-01–04](../../use-case.md#4-đặc-tả-7-use-case-quan-trọng) · [Contract giai đoạn 3](../../api-contract.md#14-api-tính-tiền-và-tạo-đơn--giai-đoạn-3)

P1 ở `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` đã có 5 route nêu dưới, snapshot món, transition, hủy và điểm. Đối chiếu Git xác nhận chuỗi helper đọc và phần controller từ `layMot` đến exports khớp P1, cùng `services/orderState.js` và 17 test unit hiện hữu. Diff router chuyển riêng quote/create sang mount riêng và thêm guard create. Năm route đọc/trạng thái giữ method, path và middleware của P1. Các kết luận dưới đây là đối chiếu source. QA SQL giai đoạn 4 chưa chạy. [Router](../../../backend/src/routes/orders.js#L28) · [Controller](../../../backend/src/controllers/orderController.js#L54) · [State machine](../../../backend/src/services/orderState.js) · [Unit test](../../../backend/test/orderState.test.js)

#### Hành vi hiện có theo endpoint

| Endpoint | Quyền và input hiện tại | Response và ghi DB |
| --- | --- | --- |
| `GET /api/don-hang` | Token ngữ cảnh DB. CHU_CHUOI tất cả hoặc lọc một chi nhánh. QUAN_LY luôn bị ép chi nhánh hiện tại và bỏ qua query chi nhánh. `trang_thai` thuộc 4 enum, `tu/den` theo `tao_luc` giờ Việt Nam, `limit` mặc định 50/cap 200, `offset` mặc định 0. | 200 `{don_hang, tong, limit, offset}`. Bên trong đơn lấy header và tên bàn/chi nhánh, `mon` rút gọn. Sắp mới trước, ID giảm dần phụ. 400 validation, 401 thiếu/sai token, 403 sai vai trò. Chỉ đọc. |
| `GET /api/don-hang/:id` | CHU_CHUOI mọi chi nhánh, QUAN_LY đúng chi nhánh, KHACH đúng `khach_id`, guest nhận 401. | 200 object đơn trực tiếp, `chi_tiet` gồm snapshot món và mảng tùy chọn/topping, 400 ID, 404 không có, 403 ngoài quyền. Chỉ đọc. |
| `GET /api/don-hang/ma-client/:maClient` | Công khai, UUID trim/lowercase, lookup tham số theo UUID. Quyền hiện tại dựa vào UUID, kể cả bản ghi có `khach_id`. | 200 object chi tiết trực tiếp giống GET theo ID, 400 UUID sai, 404 thiếu. Chỉ đọc. |
| `POST /api/don-hang/ma-client/:maClient/huy` | Công khai theo UUID. Lý do chuỗi trim, bắt buộc, giới hạn hiện tại 255 theo JavaScript length. Chỉ đơn `CHO_PHA`. | 200 tóm tắt 6 trường. `DANG_PHA` nhận 400 `TRANSITION_KHONG_HOP_LE`, terminal 409 `DON_DA_KET_THUC`. Khóa đơn, đổi HUY/timestamp/lý do và ghi log actor null cùng transaction. |
| `PATCH /api/don-hang/:id/trang-thai` | CHU_CHUOI mọi chi nhánh, QUAN_LY đúng chi nhánh, KHACH chỉ hủy đơn mình khi `CHO_PHA`. Body chọn `DANG_PHA\|HOAN_TAT\|HUY`, HUY yêu cầu lý do. | 200 tóm tắt 6 trường. 400 sai enum/transition/lý do, 401 auth, 403 sai quyền, 404 thiếu, 409 terminal. Khóa đơn, dùng trạng thái cũ làm điều kiện UPDATE, ghi log và cộng điểm trong transaction. |

Lịch sử đăng nhập dùng `GET /api/khach/toi/lich-su-don`, trả envelope `{don_hang}` theo khách từ auth với ID đơn, mã đơn, trạng thái, thành tiền và ngày. Khác response object trực tiếp của lookup UUID. [Danh sách](../../../backend/src/controllers/orderController.js#L452) · [Chi tiết và hủy công khai](../../../backend/src/controllers/orderController.js#L351) · [Đổi trạng thái](../../../backend/src/controllers/orderController.js#L549) · [Lịch sử khách](../../../backend/src/controllers/reviewController.js#L106)

#### Phát hiện và quyết định cần BA/PO

| Mã | Loại | Căn cứ và hướng kiểm |
| --- | --- | --- |
| O01 | KEEP | Giữ trạng thái `CHO_PHA → DANG_PHA → HOAN_TAT`, hủy từ hai trạng thái pending theo quyền staff, terminal 409, không quay lại pending. 17 unit test P1 đã có cho helper, không dùng chúng để suy rằng HTTP hoặc concurrency đã nghiệm thu. [Helper](../../../backend/src/services/orderState.js#L22) |
| O02 | KEEP | GET theo ID xác thực ở server và giới hạn theo chi nhánh DB hoặc chủ đơn trước khi gắn detail. Danh sách ép phạm vi quản lý, ngày theo biên đầu ngày và trước ngày sau `den` tại Asia/Ho_Chi_Minh, sort ổn định. Giá/tên món và lựa chọn lấy từ snapshot. [Đọc đơn](../../../backend/src/controllers/orderController.js#L65) · [Ngày và phạm vi](../../../backend/src/controllers/orderController.js#L452) |
| O03 | BUG | PATCH trạng thái và POST hủy hiện qua parser JSON chung. Lỗi parser không phải AppError bị middleware đổi thành 500 INTERNAL. ID/limit/offset dùng `Number` trước kiểm kiểu, chưa kiểm dạng/miền an toàn nhất quán. Lý do hủy không chặn NUL trước SQL và kiểm độ dài theo đơn vị UTF-16. Chốt trường hợp cụ thể trước khi sửa parser/validator. [ID và query](../../../backend/src/controllers/orderController.js#L17) · [Router chung](../../../backend/src/app.js#L16) · [Error handler](../../../backend/src/middleware/errorHandler.js) |
| O04 | PARTIAL | DTO ba đường đọc lấy `d.*`, kéo theo `ma_client` và ID nội bộ. Route công khai chỉ dựa trên UUID và dùng chung projection với chi tiết theo ID. Chưa có trường trả theo vai trò được BA/PO chốt. Xác định allowlist đủ cho P2/P3, hạn chế đưa UUID vào response/log ngoài luồng cần nó. [SQL header](../../../backend/src/controllers/orderController.js#L54) · [Route UUID](../../../backend/src/routes/orders.js#L28) |
| O05 | DECISION | Chốt quyền đối với UUID của đơn đã liên kết KHACH. Hiện GET/POST UUID không tách loại đơn, ghi actor null trên hủy công khai. PATCH có JWT và kiểm chủ đơn. Lựa chọn cần review là giới hạn capability cho guest và dùng ID+JWT cho đơn liên kết, hoặc giữ capability đã cấp với phạm vi/DTO được quy định rõ. Giữ UUID và ý định create theo D07–D10. Chốt mã lỗi khi hủy `DANG_PHA` vì public hiện 400 và KHACH qua PATCH hiện 403. [Hủy](../../../backend/src/controllers/orderController.js#L392) · [Rules](../../../backend/src/services/orderState.js#L32) |
| O06 | DECISION | QUAN_LY gửi ID chi nhánh khác vào GET danh sách hiện bị bỏ qua nhưng không đọc dữ liệu ngoài phạm vi. Chốt có yêu cầu 403 nhất quán với §3.4/C14/C18 hay giữ semantics ép phạm vi cho riêng danh sách. Đối chiếu 400/403 với ID sai, scope token sau điều chuyển và cách P2 gửi filter rỗng. |
| O07 | PARTIAL | Complete tính `floor(thanh_tien/10000)` sau giảm, có khách và điểm >0 thì cập nhật số dư và ledger. SQL giữ atomic với log, khóa đơn chặn hai hoàn tất song song theo source. Chưa có proof HTTP/SQL cho rollback ở mỗi bước, đối soát đúng một lần, biên số legacy phát sinh từ parser BIGINT→Number và số dư INTEGER. `tong` và trang hiện đọc hai statement độc lập, cần chốt yêu cầu nhất quán khi P2 poll. [Transaction trạng thái](../../../backend/src/controllers/orderController.js#L558) · [Parser DB](../../../backend/src/db.js#L5) · [Ledger](../../../backend/db/schema.sql#L526) |
| O08 | DECISION | Hủy hiện chỉ đổi trạng thái, timestamp, lý do và log. Điểm không cộng và lượt voucher giữ mức đã tiêu thụ khi create. Nếu BA/PO xét hoàn lượt thì cần quyết định nghiệp vụ và transaction riêng, không suy diễn từ rule trạng thái. Hoàn tất/hủy không repricing đơn lịch sử. |
| O09 | PARTIAL | Chốt ca khóa người dùng và ca, rồi đọc pending, chỉ cộng tiền của `HOAN_TAT`. Đổi trạng thái dùng khóa đơn. Verify hai thứ tự commit ở hoàn tất/hủy cuối ca và khóa/điều chuyển quản lý giữa auth và update nếu BA/PO yêu cầu quyền tại thời điểm ghi. Chưa có căn cứ thêm khóa hoặc đổi thứ tự khóa. [Chốt ca](../../../backend/src/controllers/caLamController.js#L224) · [Báo cáo theo hoan_tat_luc](../../../backend/src/controllers/reportController.js#L69) |
| O10 | BUG · P2 | Retrofit `Call<List<DonHangResponse>>` không khớp envelope backend. DTO dùng `int` cho ID và thành tiền, hẹp hơn miền backend. Fragment hiện gọi một lần và báo số đơn, chưa thấy polling 3 giây, phát âm báo hoặc PATCH trạng thái ở route consumer hiện tại. P2 chốt DTO envelope, nullable/miền số và lỗi trạng thái, đồng thời giữ `ma_don` ngoài error ở chốt ca. [Retrofit](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java#L17) · [DTO](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/api/DonHangResponse.java) · [Fragment](../../../admin-android/app/src/main/java/com/nhom36/cafeadmin/ui/OrderFragment.java#L48) |
| O11 | BUG · P3 | Màn theo dõi polling 5 giây nhưng gọi parser danh sách với DTO object trực tiếp, tab đơn của tôi dùng SDT làm UUID. CartModel sinh chuỗi thời gian, luồng xác nhận truyền `banId` rỗng, hàm đặt đơn local xóa giỏ ở nhánh chưa gọi Backend. P3 cần nối luồng QR→quote/create→tracking bằng UUID đúng định dạng, giữ cùng UUID/intent/principal khi chưa rõ COMMIT, đọc tiền server rồi mới xóa giỏ. Hủy public đang gửi không token, cần giữ tương thích với quyết định O05. [Tracking](../../../client-flutter/lib/screens/order_track_screen.dart#L73) · [Tab đơn](../../../client-flutter/lib/screens/order_track_screen.dart#L448) · [CartModel](../../../client-flutter/lib/models/cart_model.dart#L30) · [Xác nhận đặt](../../../client-flutter/lib/screens/cart_screen.dart#L442) |

UC-01/02 tạo đơn và số tiền snapshot do server tính. UC-03 dùng chính order đã commit. UC-04 dùng `ca_lam_id` của đơn, 409 `CON_DON_CHUA_KET_THUC` trả mảng `ma_don` ngoài `error` khi còn `CHO_PHA`/`DANG_PHA`. Khi terminal thắng trước, chốt đọc tổng phù hợp và đơn hủy không góp doanh thu. Khi chốt đọc pending trước, nhận 409 và có thể thử lại sau khi trạng thái commit. Đây là kỳ vọng cần test hai endpoint thật, chưa phải kết luận concurrency của 04.01. Cách tính báo cáo/voucher đã duyệt và giao thức tạo đơn/chốt ca ở 03.06 là dependency cần hồi quy. [C18](../../api-contract.md#134-patch-chốt-ca-theo-c17) · [Căn cứ 03.06](#u-w13-final-0306--postgresql-integration-và-concurrency-qa)

#### Đề xuất 04.02–04.06 để duyệt

| Bước | Phạm vi đề xuất | Acceptance tối thiểu |
| --- | --- | --- |
| 04.02 | Danh sách và chi tiết theo ID | C/QL/K/guest đúng ma trận, ngoài phạm vi đúng mã, token khóa/điều chuyển, query theo ngày VN gồm cận nửa đêm, phân trang, sort ổn định và không tăng phạm vi. DTO staff/customer khớp P2/P3, tiền số nguyên và snapshot giữ lịch sử. |
| 04.03 | Theo dõi và hủy theo capability | Chốt O05/DTO/error trước triển khai. Test UUID hợp lệ, sai, thiếu bản ghi, guest và đơn liên kết theo quyền đã duyệt, lý do hủy và terminal. Danh sách/response/log không phát tán capability ngoài contract. |
| 04.04 | PATCH trạng thái, log và điểm | Các chuyển hợp lệ/sai, hủy của KHACH đúng đơn, actor/timestamp, một giao dịch gồm trạng thái + điểm + lịch sử + log. Oracle cho 0, sát ngưỡng 10.000, tiền sau giảm, guest, số dư biên và lỗi từng bước. |
| 04.05 | HTTP/PostgreSQL và concurrency | Khi có môi trường ghi được duyệt, dùng fixture tách biệt và guard. Hai complete cùng đơn chỉ một điểm/log, start pha vs hủy, cancel hai đường, terminal vs chốt, quyền lúc ghi và rollback. Snapshot sau cleanup khớp, không ảnh hưởng quote/create/replay, voucher và ca. Duy trì bộ mặc định ở baseline đã ghi. |
| 04.06 | Tương thích P2/P3, tài liệu và nghiệm thu phần trạng thái | P2 thấy đơn mới và âm báo chỉ một lần, list/DTO và mã lỗi đúng. P3 thấy trạng thái cùng đơn trong chu kỳ poll và hủy theo đúng luồng, refresh sau 409, xử lý lỗi mạng và giữ UUID qua retry. BA/PO review evidence của 04.x. QA-DEBT-03.06 ở giai đoạn 7 vẫn là điểm chặn bàn giao chính thức/merge/deploy. |

Giữ KT-01 cho phần P1 được kế thừa, KT-02 cho QA/evidence của phần được giữ, KT-03 chỉ ghi sửa lỗi có căn cứ sau duyệt, KT-04 cho phần đã đặc tả nhưng chưa triển khai, KT-05 cho hoàn thiện trên nền hiện tại theo quyết định nghiệp vụ, KT-06 dành cho chức năng mới độc lập nếu được duyệt. 04.01 chưa triển khai nên không cộng chức năng hoặc tỷ lệ đóng góp. 04.02–04.06 là đề xuất chờ BA/PO review và PM duyệt. [Định nghĩa KT đã duyệt](#l-ghi-nhận-kt)

### W13-FINAL-04.01 — Pre-change Evidence

#### A. Baseline và cách thu bằng chứng

Branch `feat/p4-final-backend`, HEAD `3cf56de5733441090fdb0b345e724b501b860555`, parent `192b93aafe80d684fe6a31189ec63be176dad4a1`. Working tree có 21 đường dẫn, gồm 11 tracked có thay đổi và 10 untracked. Index trống.

| Đối tượng | SHA-256 đối chiếu |
| --- | --- |
| Manifest bảo vệ 81 file | `a072812c3d97143f40f41447ff9f8cf4b74e1d0e0eae386043726b1efda6f866` |
| Manifest ứng viên 83 file | `b978e8c2998ef74ceff1b86eeaf7c7868e4863c025d164a4d063383a0c435dd5` |
| 285.063 byte evidence trước phần append | `e27aa8ad80dc4c97f70831e268b82fd2cb7d2662143c0179531078feb440dabc` |
| 67.676 byte prefix API contract mục 1–13 | `761d7e622ddac976fcc3b6d55a42693de6545472de80d8f71b462287be87cf1e` |

Căn cứ nghiệp vụ gồm INT4211 C.3 và Đề 1 về phân quyền REST, xử lý lỗi, tính tiền phía server và theo dõi đơn. Hồ sơ tuần 9 mô tả replay bằng mã của cùng lần đặt ở UC-01, quyền thao tác và polling ở UC-03, điều kiện chốt ca ở UC-04. D06–D10 ở mục 14 quy định principal của create/replay. [Đề INT4211](../../../DoAn_CuoiKy_25DeTai_INT4211.docx) · [Hồ sơ tuần 9](../../../final.docx) · [AGENTS](../../../AGENTS.MD) · [UC-01](../../use-case.md#uc-01-đặt-món-bằng-qr) · [UC-03](../../use-case.md#uc-03-cập-nhật-trạng-thái-đơn-kèm-âm-báo-đơn-mới) · [UC-04](../../use-case.md#uc-04-chốt-ca) · [API contract §14](../../api-contract.md#14-api-tính-tiền-và-tạo-đơn--giai-đoạn-3)

Đối chiếu P1 tại `c3b4a2c611ebdf79fee1f854eb1cefce84ddb1a8` với working tree. Bản P1 có helper gắn chi tiết ở dòng 62, đọc UUID ở 137, đọc ID ở 345, public theo dõi ở 373, public hủy ở 386, danh sách ở 446, PATCH ở 543. Nội dung các phần đọc, danh sách, hủy và đổi trạng thái khớp sau khi chuẩn hóa xuống dòng. Năm khai báo route tương ứng giữ nguyên handler và middleware. Khác biệt giai đoạn 3 trong cùng file thuộc quote/create và cách mount hai route đó. `orderState.js` và 17 test P1 khớp bản gốc. [Router hiện hành](../../../backend/src/routes/orders.js#L28) · [Controller hiện hành](../../../backend/src/controllers/orderController.js#L351) · [Helper P1](../../../backend/src/services/orderState.js#L22) · [Unit test P1](../../../backend/test/orderState.test.js)

| Lượt chạy trong 04.01 | PASS | FAIL | SKIP | Mức chứng minh |
| --- | ---: | ---: | ---: | --- |
| Script HTTP mock ngoài repo, chế độ `before` | 120 | 0 | 0 | C19 37, C20 8, C21 4, C22 54, C23 2, C25 15 |
| `backend/test/orderState.test.js` | 17 | 0 | 0 | Helper chuyển trạng thái, quyền, lý do hủy và điểm |

Cả hai lượt exit 0, cancelled 0, todo 0. Script HTTP dùng app Express, routes, parser, auth/JWT, controller và transaction helper thật. Fixture riêng từng ca, pg và dotenv giả lập. Mô hình DB ghi trace và mô phỏng dữ liệu sau commit hoặc rollback. Kết quả parser là runtime Express. Trace chứng minh các lệnh controller yêu cầu và thứ tự thực thi trong mô hình. Khóa, snapshot giữa session và rollback PostgreSQL thật còn cần 04.05. [Bộ hỗ trợ HTTP mock](../../../backend/test/support/orderHttpMock.js) · [Transaction helper](../../../backend/src/db.js#L36)

Script đã chạy nằm ngoài repo tại `C:/Users/rin/AppData/Local/Temp/N36-W13-FINAL-04.01-fb027ec29c454c4693c225635acf6215/pre-change-orders.cjs`. SHA-256 `df6ad0e15d63ea58f626e67209d15737d76d63f210dd1dfc6e8b2803c0b9d0de`. Script dùng fixture tổng hợp, tạo JWT thử nghiệm trong bộ nhớ và ghi trace loại thao tác SQL. Lệnh chạy từ thư mục gốc repo bằng PowerShell:

```powershell
$env:N36_C19_PHASE = 'before'
node --test --test-isolation=none --test-reporter=tap '<đường-dẫn-script>'
node --test --test-isolation=none --test-reporter=tap backend/test/orderState.test.js
Remove-Item Env:N36_C19_PHASE
```

#### B. Quyết định PM

| Mục | Quyết định áp dụng | Phân loại |
| --- | --- | --- |
| C19 | Public UUID dành cho guest. Thành viên dùng ID và JWT. UUID đơn thành viên và UUID vắng mặt trả cùng 404 chung trên cả hai public route với input hợp lệ, kể cả khi gửi JWT. Cần đối chiếu trước và sau. | KT-05 cho giới hạn mới, KT-02 cho bằng chứng |
| C20 | Danh sách quản lý luôn lấy phạm vi chi nhánh hiện tại từ DB và bỏ qua query chi nhánh, kể cả query chi nhánh khác. Chủ chuỗi có thể lọc hoặc đọc toàn chuỗi. | KT-01/02 |
| C21 | Bảo toàn mã lỗi đã thống nhất và kiểm phạm vi trước khi tiết lộ trạng thái đơn. | KT-01/02 |
| C22 | Tách hành vi đúng, lỗi có căn cứ và đề xuất nghiệp vụ. Quyết định theo từng phát hiện. | KEEP, KT-02, KT-03 đề xuất hoặc OPEN theo bảng E |
| C23 | Giữ `floor(thanh_tien / 10000)` trên tiền sau giảm. Chuyển terminal, cộng điểm, lịch sử và log phải nguyên tử, đúng một lần cho đơn đủ điều kiện. | KT-01/02 |
| C24 | Hủy đơn giữ nguyên lượt voucher đã dùng. | KT-01/02 |
| C25 | Giữ transaction, khóa dòng và isolation P1. Quyền lúc ghi hoặc yêu cầu snapshot mạnh hơn cần căn cứ và phê duyệt riêng. | KT-01/02, phần còn thiếu OPEN |

Dùng [định nghĩa KT đã duyệt](#l-ghi-nhận-kt). Các route hiện hữu của P1 tiếp tục được ghi nhận ở KT-01. 04.01 bổ sung kiểm thử và bằng chứng ở KT-02.

#### C. C19 baseline trước bổ sung

P1 tìm theo UUID ở GET và khóa bản ghi theo UUID ở POST. Cả hai route public chưa kiểm `khach_id`. Các route theo ID kiểm JWT và quyền sở hữu. AGENTS §6 quy định UUID cho khách vãng lai, §7.4 giới hạn khách theo quyền sở hữu. Use-case cho KHACH kế thừa chức năng của khách vãng lai, còn C19 xác định quyền dựa trên loại đơn. [Routes](../../../backend/src/routes/orders.js#L28) · [GET UUID](../../../backend/src/controllers/orderController.js#L135) · [Quyền ID](../../../backend/src/controllers/orderController.js#L351) · [Hủy UUID](../../../backend/src/controllers/orderController.js#L392)

| Case | Dự kiến trước | Quan sát trước | Yêu cầu sau |
| --- | --- | --- | --- |
| C19-01 Guest GET UUID đơn guest `CHO_PHA` | 200 | 200, object chi tiết, chỉ SELECT | 200 |
| C19-02 Guest POST hủy UUID đơn guest `CHO_PHA` | 200 | 200, `HUY`, một log actor NULL | 200 |
| C19-03 Không JWT GET UUID đơn thành viên `CHO_PHA` | 200 | 200, object có trạng thái, chủ đơn, tiền và snapshot | 404 `NOT_FOUND` chung |
| C19-04 Không JWT POST hủy UUID đơn thành viên `CHO_PHA` | 200 | 200, cập nhật `HUY` và log actor NULL | 404 `NOT_FOUND` chung, không ghi |
| C19-05 KHACH GET ID đơn của mình | 200 | 200, object chi tiết, chỉ SELECT | 200 |
| C19-06 KHACH PATCH hủy ID đơn của mình `CHO_PHA` | 200 | 200, `HUY`, một log actor là KHACH đã xác thực | 200 |
| C19-07 KHACH GET ID đơn KHACH khác | 403 | 403 `FORBIDDEN`, không đọc chi tiết | 403 |
| C19-08 KHACH PATCH hủy ID đơn KHACH khác | 403 | 403 `FORBIDDEN`, khóa rồi rollback | 403 |
| C19-09 GET và POST UUID không tồn tại | 404 | Cả hai 404 `NOT_FOUND` với JSON chung, POST rollback | 404, dùng làm oracle body |
| C19-10 GET và POST UUID sai định dạng | 400 | Cả hai 400 `VALIDATION` trước khi truy cập DB | 400 |

Các ca mở rộng dùng đơn thành viên ở bốn trạng thái dưới đây và fixture mới cho mỗi lần gọi. Mỗi ô ghi kết quả `GET / POST` thực tế trước bổ sung.

| Trạng thái đơn thành viên | Không JWT | JWT chủ đơn | JWT KHACH khác |
| --- | --- | --- | --- |
| `CHO_PHA` | 200 / 200 | 200 / 200 | 200 / 200 |
| `DANG_PHA` | 200 / 400 `TRANSITION_KHONG_HOP_LE` | 200 / 400 cùng mã | 200 / 400 cùng mã |
| `HOAN_TAT` | 200 / 409 `DON_DA_KET_THUC` | 200 / 409 cùng mã | 200 / 409 cùng mã |
| `HUY` | 200 / 409 `DON_DA_KET_THUC` | 200 / 409 cùng mã | 200 / 409 cùng mã |

Ba ca hủy guest bổ sung xác nhận `DANG_PHA` trả 400 `TRANSITION_KHONG_HOP_LE` và hai trạng thái terminal trả 409 `DON_DA_KET_THUC`. Sau C19 phải giữ nguyên các kết quả guest này. Kết quả trước triển khai khớp dự kiến.

Oracle GET kiểm tập trường của object, tiền và tên snapshot của dòng món, tùy chọn và topping. Trạng thái fixture trước/sau bằng nhau. Oracle hủy kiểm trạng thái sang `HUY`, `huy_luc` theo đồng hồ fixture, lý do đã trim, đúng một log và actor, sáu field response, số dư điểm, lịch sử điểm, lượt voucher và tiền snapshot. Trace một lần hủy thành công là `BEGIN → SELECT FOR UPDATE → UPDATE don_hang có điều kiện trạng thái cũ → INSERT don_hang_log → COMMIT → RELEASE`. Hủy bị từ chối giữ fixture nguyên và rollback nếu đã mở giao dịch.

Acceptance 04.03 dùng cùng script với `$env:N36_C19_PHASE = 'after'` và thêm `--test-name-pattern='^C19'` vào lệnh chạy script. So sánh cả status lẫn JSON với UUID vắng mặt trên cùng route. Kiểm không lộ trường đơn hoặc trạng thái, không có câu ghi, không có thay đổi log, điểm, voucher hoặc tiền. Ca hủy guest và hủy theo ID vẫn phải đạt oracle tương ứng. Chế độ `after` dành cho lần chạy sau triển khai.

Schema dùng `khach_id NULL` cho guest và FK `ON DELETE SET NULL`. Một đơn từng có chủ nhưng bị xóa tài khoản có thể giống đơn guest nếu chỉ đọc cột này. C19 áp dụng theo liên kết hiện có. Việc phân biệt lịch sử, migration hoặc chuyển chủ đơn cần quyết định khác. [Schema đơn hàng và FK](../../../backend/db/schema.sql#L365)

#### D. C20 và C21 bảo toàn P1

| Ca C20 | Kết quả HTTP mock và oracle |
| --- | --- |
| 01–03: Quản lý không gửi query, gửi chi nhánh mình hoặc gửi chi nhánh khác | Cả ba 200 và cùng hai đơn của chi nhánh fixture số 1. Count và page đều bind chi nhánh 1. |
| 04: JWT còn ghi chi nhánh 1, DB fixture đã điều chuyển sang 2 | 200. Count và page đọc chi nhánh 2, chỉ trả đơn của chi nhánh 2. |
| 05: KHACH gọi danh sách Admin | 403 `FORBIDDEN`. Trace chỉ đọc tài khoản. |
| 06–07: Chủ chuỗi lọc một chi nhánh hoặc đọc toàn chuỗi | Cả hai 200. Tập đơn và count khớp phạm vi yêu cầu. |
| X: Ngữ cảnh quản lý có chi nhánh NULL, dựng ngoài schema | 200 và danh sách rỗng. `Number(null)` tạo bộ lọc 0, không mở phạm vi. Schema yêu cầu quản lý có chi nhánh. |

Auth đọc user hiện hành theo `sub` và dùng vai trò/chi nhánh từ DB. Controller giữ cùng filter ở count và page. AGENTS §6 quy định danh sách quản lý bị ép chi nhánh. Chưa có bằng chứng sai phạm vi, giữ KT-01 và dùng 8 ca làm KT-02. [Auth](../../../backend/src/middleware/auth.js#L37) · [Danh sách](../../../backend/src/controllers/orderController.js#L452) · [Schema người dùng](../../../backend/db/schema.sql#L69)

C21 kiểm KHACH khác và QUAN_LY khác chi nhánh đọc hoặc sửa đơn terminal. Cả hai vai trò nhận 403 trên cả GET và PATCH, GET dừng trước SELECT chi tiết và PATCH rollback trước mọi câu ghi. KHACH hủy theo ID đơn mình ở `DANG_PHA` nhận 403, guest hủy UUID ở cùng trạng thái nhận 400. Thiếu JWT trên GET ID nhận 401 `UNAUTHORIZED`, tài khoản bị khóa nhận 403 `TAI_KHOAN_BI_KHOA` trước khi đọc đơn. Giữ mã terminal 409 cho caller có quyền và mã trạng thái sai 400 theo policy. [Controller quyền theo ID](../../../backend/src/controllers/orderController.js#L351) · [Helper thứ tự kiểm quyền và trạng thái](../../../backend/src/services/orderState.js#L22)

#### E. C22 đối chiếu source, test và KT

| Phát hiện và căn cứ | Kết quả thực tế | Phân loại, bằng chứng còn thiếu và phạm vi tối thiểu |
| --- | --- | --- |
| ID phải là số nguyên dương. P1 chuyển `Number` trước khi kiểm. [ID parser](../../../backend/src/controllers/orderController.js#L17) | 0, âm, thập phân trả 400 trước truy vấn. Ký pháp khoa học, hexadecimal, dấu cộng và whitespace đều bind cùng số dương và trả 200 trong fixture. | KEEP cho ba đầu vào bị từ chối. Cú pháp chuỗi ID còn OPEN vì contract chưa chốt biểu diễn thập phân duy nhất. Chỉ giới hạn parser cục bộ nếu PM/BA/PO chốt miền. |
| Chính xác ID, offset và liên kết snapshot. PostgreSQL dùng BIGINT, driver hiện chuyển sang Number, controller cũng dùng Number làm khóa nhóm. [Schema](../../../backend/db/schema.sql#L365) · [Driver](../../../backend/src/db.js#L6) · [Gắn chi tiết](../../../backend/src/controllers/orderController.js#L65) | Request ID `9007199254740993` bind thành `9007199254740992` và nhận 404 trong fixture. Offset quá miền safe-integer cũng bị làm tròn trước khi bind. Trong ca mô phỏng dữ liệu sau type parser, hai ID lớn khác nhau trùng khóa Number và hai đơn nhận cùng snapshot dù HTTP vẫn trả 200. | Xác nhận sai chính xác trong JavaScript và hậu quả DTO trong mock. KT-03 đề xuất cho dữ liệu sai khi chốt miền hỗ trợ. Cần fixture BIGINT qua pg ở 04.05 và thống nhất kiểu ID/tiền của consumer. Ưu tiên chặn giá trị unsafe hoặc giữ khóa chính xác riêng cho đơn nếu được duyệt, tránh đổi parser toàn app. |
| Query lặp, phân trang, enum và ngày. P1 có defaults/cap và ranh giới ngày VN. [Bộ lọc](../../../backend/src/controllers/orderController.js#L461) · [Phân trang](../../../backend/src/controllers/orderController.js#L502) | Nhiều giá trị lặp, object, limit 0/thập phân, offset âm, ngày không tồn tại, khoảng đảo, ngày lặp và enum sai đều 400. Mảng một phần tử và offset dạng khoa học được chấp nhận. Trống dùng 50/0, cap 200 kể cả limit rất lớn. Ca cận ngày trả 200 và kiểm hai câu SQL dùng `>=` đầu ngày, `<` đầu ngày kế với `Asia/Ho_Chi_Minh`. | KEEP default, cap, sort và khoảng ngày hiện có. Định dạng query nghiêm ngặt hơn còn OPEN. Kiểm múi giờ PostgreSQL độc lập ở 04.05 nếu cần nghiệm thu cận ngày thực. |
| Lý do hủy bắt buộc, schema `VARCHAR(255)`. P1 dùng `trim` và `.length` ở cả hai đường. [Public](../../../backend/src/controllers/orderController.js#L394) · [PATCH](../../../backend/src/services/orderState.js#L65) · [Schema](../../../backend/db/schema.sql#L382) | Sai kiểu hoặc toàn khoảng trắng 400. 255 ký tự BMP 200, 256 BMP 400. 127 ký tự bổ sung Unicode 200, 255 ký tự bổ sung 400 do đếm UTF-16. NUL đi tới tham số ghi ở cả hai đường. Fault mô phỏng driver `22P05` dẫn đến 500 `INTERNAL` và rollback. | KEEP kiểm bắt buộc và trim. Đơn vị đếm 255 cần chốt trước khi đề xuất KT-03. Với NUL, mock chứng minh validator cho qua. Cần đối chiếu hành vi driver/PG ở 04.05, rồi mới chốt KT-03 và validation tập trung trong lý do hủy. |
| Parser JSON dùng chung trước route và error handler mặc định 500. Đề C.3 và AGENTS yêu cầu đầu vào sai trả 400, lỗi hệ thống trả 500. [Parser](../../../backend/src/app.js#L16) · [Error handler](../../../backend/src/middleware/errorHandler.js#L11) | Express thật trả 500 `INTERNAL` cho malformed, null, primitive, vượt size, charset và encoding không hỗ trợ ở cả PATCH lẫn POST public. Array qua parser rồi nhận 400 `VALIDATION`. PATCH malformed thiếu JWT trả 500 trước auth. PATCH body hợp lệ thiếu JWT trả 401. Các ca parser bị từ chối trước khi truy vấn. | KT-03 đề xuất cho malformed và JSON sai kiểu đã xác nhận. Chốt status cho size, charset/encoding và thứ tự auth/parser trước khi mở rộng. Hướng tối thiểu giới hạn ở hai route, giữ hành vi parser của module khác và policy C21. Không cần PG để tái hiện lỗi parser. |
| DTO P1 dùng `d.*` và snapshot. [Projection](../../../backend/src/controllers/orderController.js#L43) · [Schema](../../../backend/db/schema.sql#L365) · [Envelope](../../../backend/src/controllers/orderController.js#L538) | List có `{don_hang,tong,limit,offset}`, mỗi đơn có `mon`. Detail theo ID và UUID trả object với `chi_tiet`. PATCH và POST hủy trả đúng `id, ma_don, trang_thai, tong_tien_hang, tien_giam, thanh_tien`. GET giữ tiền, tên món và lựa chọn snapshot. | KEEP cấu trúc và giá trị. Quyền phát hành capability `ma_client` ngoài C19 là quyết định riêng. Không thay projection trước khi chốt consumer. P2 sửa phần đọc envelope ở phía tích hợp. |

Projection GET list/detail hiện gồm 18 trường của `don_hang`, cùng `ten_ban` và `chi_nhanh_ten`. Các trường đơn gồm `id, ma_don, ma_client, chi_nhanh_id, ban_id, khach_id, ca_lam_id, ma_giam_gia_id, trang_thai, tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, ghi_chu, ly_do_huy, tao_luc, hoan_tat_luc, huy_luc`. Hai response hủy và trạng thái không có `ma_client`. Quote/create thuộc mục 14, create/replay dùng tóm tắt riêng có trả `ma_client`. Consumer đối chiếu dưới đây cần ID, mã đơn, trạng thái, tiền, timestamp và dữ liệu hiển thị theo màn hình. Các khóa FK nội bộ `ban_id, khach_id, ca_lam_id, ma_giam_gia_id` chưa thấy hai consumer kiểm tra ở màn hình đã đọc. Giữ chúng trong DTO hiện hành đến khi có quyết định về contract và consumer. [Tóm tắt mutation](../../../backend/src/controllers/orderController.js#L43) · [Tóm tắt create/replay](../../../backend/src/controllers/orderController.js#L178)

**Revision consumer.** `main` và `origin/main` cùng ở `005b2b0b6e2e119a82bd2b714d7be7cd1fe38a4d`. Cây Android và Flutter của working tree khớp `main` ở lượt này. Hai PR được đối chiếu bằng Git object riêng.

| Revision | Source đã đối chiếu | Phụ thuộc trước khi tích hợp |
| --- | --- | --- |
| P2 `main` và PR #10 `055cc188170ea3a0821a6076351cceaefc30d667` | `admin-android/app/src/main/java/com/nhom36/cafeadmin/api/ApiService.java:17–21` khai Retrofit `Call<List<DonHangResponse>>` ở cả hai revision. `DonHangResponse.java:6,9` dùng `int` cho ID và tiền. `ui/OrderFragment.java:50` trên main, `:124–138` trên PR #10 vẫn nhận danh sách trực tiếp. | Backend giữ envelope P1. P2 cần đọc `don_hang` trong envelope và chốt kiểu cho ID/tiền lớn. Kiểm polling, dữ liệu ngoài chi nhánh và âm báo đơn mới trên bản tích hợp. |
| P3 `main` | `client-flutter/lib/screens/order_track_screen.dart:79–85` đọc UUID response bằng `tuDanhSach`, `:452` còn lấy `auth.sdt` làm mã demo. | Các lệch DTO/nguồn mã ở main cần được kiểm soát khi tích hợp đúng revision. |
| P3 PR #12 `37dfc50ab59017bacf3ca4dd2a34156cfbfd504e` | `client-flutter/lib/screens/order_track_screen.dart:89,106–115` poll 5 giây, GET UUID và decode object. `:677–679` POST hủy UUID với `guiKemToken: false`, `:745` đọc `auth.maClient`. `screens/cart_screen.dart:695–702` lưu mã rồi mở tracking, `state/auth_state.dart:122–130` lưu mã qua store. `models/cart_model.dart:31,381–447` tạo UUID v4, gửi create và giữ mã sau khi xóa giỏ. `models/don_hang_tom_tat.dart:19–35` đọc tóm tắt và chi tiết. | P3 giữ đường UUID cho guest, dùng ID + JWT cho đơn thành viên. Cần nhận diện ngữ cảnh đơn khi lưu tracking/retry và giữ UUID của cùng intent để replay đúng principal D06–D10. Kịch bản lưu bền qua khởi động lại hoặc đổi phiên đăng nhập cần xác nhận ở bản tích hợp. |

Các nhận định consumer là source review theo revision. QA Android/Flutter và quy tắc âm báo, retry còn cần 04.06.

#### F. C23, C24 và C25 trước quyết định concurrency

C23 dùng `thanh_tien` sau giảm, chỉ cộng cho thành viên có mức điểm dương khi hoàn tất. Unit P1 xác nhận 47.000 → 4, 105.000 → 10 và guest không có điểm. Hai HTTP mock bổ sung xác nhận thành viên dưới ngưỡng và guest vẫn hoàn tất 200, không có câu cộng điểm hoặc ghi lịch sử. Ca hoàn tất đồng thời dùng 62.600 đồng sau giảm và một lần cộng 6 điểm trong mô hình. C24 kiểm cả hai đường hủy giữ nguyên lượt voucher và tiền snapshot. [Công thức](../../../backend/src/services/orderState.js#L12) · [PATCH cập nhật điểm](../../../backend/src/controllers/orderController.js#L586) · [Hủy public](../../../backend/src/controllers/orderController.js#L425)

P1 khóa đơn bằng `SELECT … FOR UPDATE`, cập nhật kèm trạng thái cũ, rồi ghi điểm, lịch sử và log trong cùng transaction. Helper đợi COMMIT trước khi trả về cho controller và rollback khi có lỗi. Ca chốt đọc lại tài khoản, khóa người dùng rồi ca, đọc đơn pending bằng SELECT thường và cộng tiền đơn hoàn tất của cùng ca. [PATCH](../../../backend/src/controllers/orderController.js#L558) · [DB helper](../../../backend/src/db.js#L36) · [Chốt ca C18](../../../backend/src/controllers/caLamController.js#L224)

| Ca | Source proof và kết quả HTTP/transaction mock | KT và bằng chứng còn thiếu |
| --- | --- | --- |
| C25-01: Hai hoàn tất một đơn | 200/409 `DON_DA_KET_THUC`. Trace có hai lần yêu cầu khóa, một cập nhật trạng thái, một cộng 6 điểm, một lịch sử, một log, một COMMIT và một ROLLBACK. | KT-01/02. 04.05 quan sát holder/waiter thật và đối chiếu cả bốn bảng bằng SQL. |
| C25-02/03: Hai hủy guest, bắt đầu pha tranh chấp hủy | Hai hủy 200/409. Bắt đầu pha thắng thì 200/400 `TRANSITION_KHONG_HOP_LE`, hủy thắng thì 200/409 `DON_DA_KET_THUC`. Mỗi ca chỉ một log, lượt voucher và tiền giữ nguyên. | KT-01/02. 04.05 chạy hai thứ tự trên phiên DB thật. |
| C25-04: Hai đường hủy cùng đơn thành viên trước C19 | Public thắng hoặc ID thắng đều cho 200/409, một log với actor tương ứng. | KT-02 baseline. Sau C19 public phải 404 chung ở cả hai thứ tự và chỉ đường ID được hủy. |
| C25-05: Hoàn tất hoặc hủy tranh chấp chốt ca | Chốt khi mutation chưa commit trả 409 `CON_DON_CHUA_KET_THUC` kèm `ma_don` ngoài `error`. Mutation trả 200, thử chốt lại trả 200. Tiền ca lần lượt 62.600/0, tiền mặt kỳ vọng 82.600/20.000. | KT-01/02. Cần hai endpoint thật và oracle SQL ở 04.05, gồm cả terminal commit trước lần chốt đầu. |
| C25-06/07: Fault sau từng bước và COMMIT đang chờ | Bốn fault sau UPDATE đơn, UPDATE điểm, INSERT lịch sử hoặc INSERT log đều 500 `INTERNAL`, có ROLLBACK và fixture nguyên. Khi chặn COMMIT mô hình, response chưa thành công và trạng thái đã commit chưa đổi cho đến khi nhả cổng. | KT-01/02. 04.05 kiểm rollback ở PostgreSQL và đọc từ phiên quan sát. |
| C25-08: Phạm vi lúc ghi | Auth đọc user trước. PATCH khóa đơn rồi dùng `req.nguoiDung` đã có. Mô hình đổi chi nhánh và khóa user giữa hai mốc cho request cũ 200, request mới 403 `TAI_KHOAN_BI_KHOA`. | OPEN/PARTIAL. Fixture đổi user trực tiếp trong mô hình. Cần chứng minh timeline qua endpoint hoặc SQL được duyệt và chốt yêu cầu quyền lúc ghi. KT-05 nếu cần quy tắc mới. |
| C25-09: Count và page | Hai statement riêng. Mô hình commit thêm đơn ở giữa cho HTTP 200 với `tong=3` và page có 4 đơn. | OPEN nếu nghiệp vụ yêu cầu snapshot chung. Polling UC-03 và phân trang hiện chưa yêu cầu snapshot xuyên hai statement. Giữ KT-01/02 hiện tại. |

C16 khóa `nguoi_dung` ở cả mở ca và cập nhật nhân viên, phía nhân viên kiểm ca mở sau khóa rồi mới cho điều chuyển hoặc khóa. C18 chốt dùng thứ tự người dùng → ca. D12 tạo đơn lấy khóa ca trước insert, P1 cập nhật trạng thái lấy khóa đơn trước phần cập nhật điểm của khách. Nếu sau này bổ sung khóa ca hoặc khóa người dùng từ đường cập nhật đơn phải rà lại thứ tự khóa chung để tránh chu trình chờ. Ca mock C25-08 chưa chứng minh việc đổi tài khoản có thể vượt điều kiện ca mở thực tế. Chưa có bằng chứng deadlock hiện tại hoặc căn cứ để đổi isolation. [Nhân viên](../../../backend/src/controllers/employeeController.js#L139) · [Mở ca](../../../backend/src/controllers/caLamController.js#L115) · [Chốt ca](../../../backend/src/controllers/caLamController.js#L224) · [Khóa ca khi tạo đơn](../../../backend/src/controllers/orderController.js#L189) · [Giao thức C16](../../api-contract.md#133-post-mở-ca-và-giao-thức-c16c17)

#### G. Bằng chứng còn thiếu và kế hoạch QA

04.05 cần được ủy quyền ghi local riêng. Dùng guard, fixture cô lập và oracle SQL đọc từ phiên quan sát, rồi so snapshot sau cleanup. Không mở lại QA-DEBT-03.06 ở bước này. Nhóm acceptance cần bằng chứng gồm:

1. C19 sau triển khai trên hai public route, so JSON 404 và kiểm không đổi đơn/log/điểm/voucher. Kiểm song song với PATCH hủy theo ID. Xác minh quyền C20 và mã lỗi C21 trên các biến thể chi nhánh, tài khoản khóa và terminal.
2. C22 dùng cận ngày Việt Nam, NUL, Unicode và BIGINT theo quyết định BA/PO. Kiểm giá trị bind, kết quả PostgreSQL và trường snapshot trong DTO. Parser có thể tái kiểm bằng HTTP mock theo status đã duyệt.
3. C23–C25 kiểm khóa PostgreSQL qua holder/waiter, hai lần hoàn tất, hai lần hủy, bắt đầu pha tranh chấp hủy, chốt ca với terminal thắng trước hoặc sau, bốn fault rollback và COMMIT đang chờ. So đơn, log, điểm, lịch sử, voucher và số liệu ca. Chỉ mở ca quyền lúc ghi hoặc count/page mạnh hơn khi có yêu cầu và timeline được duyệt.
4. 04.06 chạy tích hợp P2/P3 theo đúng revision, xác nhận envelope, tuyến tracking guest/thành viên, lỗi 403/404/409, retry và polling.

#### H. Phạm vi tối thiểu theo bước sau review

| Bước | Phạm vi đề xuất |
| --- | --- |
| 04.02 | Giữ C20, GET theo ID, envelope, sort và snapshot. Chỉ sửa lỗi C22 được duyệt và có oracle riêng. |
| 04.03 | Áp dụng C19 KT-05 đúng hai public route và chạy lại ma trận trước/sau. Với POST, kiểm phạm vi guest trước phát sinh mã trạng thái đơn và trước mọi câu ghi. Giữ D06–D10 và tuyến ID có JWT. |
| 04.04 | Giữ logic C21, C23–C25 của P1. Nếu duyệt lỗi parser hoặc lý do hủy, giới hạn ở đầu vào hai đường liên quan. Bổ sung test transaction, log và điểm. |
| 04.05 | Chạy PostgreSQL integration được duyệt với oracle, quan sát khóa và kiểm tra cleanup. |
| 04.06 | Rà tuyến sử dụng của P2/P3 theo revision, cập nhật tài liệu và bàn giao QA. |

#### I. Integrity

Manifest 83/83 và 81/81 khớp. Evidence lịch sử và prefix contract giữ nguyên byte. Production source và test giữ nguyên, index trống. Lượt này dùng hai lượt kiểm thử không kết nối DB và một đợt khảo sát riêng bằng PostgreSQL guard. Kết quả read-only local `nhom36_test`, PostgreSQL 15.20, `127.0.0.1:5432`, tài khoản hiện tại/trong phiên `nhom36_tester`. Snapshot 19/19 bảng khớp `6ea2b1e4c9669aa17e72fe01c429230db47ab2333d4ccb56387538488e267db3`, 3 voucher, 66 đơn, 0 fixture, 0 phiên khác và sequence 381. Quyền giữ nguyên: superuser, CREATEROLE, quyền thành viên/sử dụng `pg_read_all_stats` và quyền quản trị có thể tiếp cận đều false. Không có SQL ghi hoặc cấp quyền. [Guard](../../../backend/test/support/testDatabase.js) · [Read-only snapshot](../../../backend/test/support/orderIntegration.js#L220)

#### J. Trạng thái bàn giao

Pre-change evidence 04.01 sẵn sàng để BA/PO và PM review. C19 có bằng chứng baseline, C20/C21 giữ hành vi P1, lỗi parser C22 có tái hiện HTTP, C25 giữ giao thức hiện tại và chờ bằng chứng PostgreSQL tại 04.05. Checkpoint chính thức vẫn **27/71 (38,03%)**, giai đoạn 3 **5/7**, giai đoạn 4 **0/6**, P4 **20/24 (83,33%)**. 03.06 BLOCKED, QA-DEBT-03.06 chuyển sang giai đoạn 7, repair budget đã dùng 2/2, 03.07 pending. 04.01 chờ nghiệm thu và 04.02 chưa khởi động.

### Đính chính 04.02 về DTO create và replay

BA/PO xác nhận đoạn 04.01 về projection đã ghi nhầm rằng create/replay có `ma_client`. Tại mốc trước 04.02, `tomTatDatDon` ở `orderController.js:178–186` gọi `tomTatDon` ở dòng 43–52. Create 201 và replay 200 đều trả đúng sáu field `id, ma_don, trang_thai, tong_tien_hang, tien_giam, thanh_tien`. Contract §14.1 mô tả đúng. P3 PR #12 ở revision `37dfc50ab59017bacf3ca4dd2a34156cfbfd504e` tự sinh UUID ở `client-flutter/lib/models/cart_model.dart:31–33`, gắn lại UUID do client giữ vào map ở dòng 433–444 và lưu ở `client-flutter/lib/screens/cart_screen.dart:695–702`. Việc bỏ `ma_client` ở GET list/detail ID trong 04.02 không tác động DTO create/replay. Nội dung trước đoạn này được giữ nguyên từng byte. [Tóm tắt chung](../../../backend/src/controllers/orderController.js#L79) · [Tóm tắt create/replay](../../../backend/src/controllers/orderController.js#L256) · [Contract §14.1](../../api-contract.md#141-endpoint-quyền-và-dto) · [Evidence 04.02](W13-FINAL-04-order-status.md)
