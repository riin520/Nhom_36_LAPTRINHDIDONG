# Hồ sơ tổng hợp cuối kỳ · Nhóm 36 · Tuần 8–15

**INT4211 — Lập trình trên các thiết bị di động · HK261**  
**Đề tài 1:** Hệ thống quản lý chuỗi quán cà phê – trà sữa.  
**Giảng viên:** Lê Ngọc Hiếu.  
**Ngày tổng hợp:** 28/12/2026 (giờ Việt Nam). **Baseline sản phẩm:** [8d5630551577511dba51f5b35744157c036792c4](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/commit/8d5630551577511dba51f5b35744157c036792c4), sau PR #21.

Tài liệu này là chỉ mục tổng hợp và đối chiếu cuối kỳ, không phải biên bản nghiệm thu mới. Hồ sơ tuần 9, 11, 12, 13 được giữ nguyên; số liệu cũ phản ánh ứng viên tại ngày ghi nhận. Ngày dưới đây là ngày có bằng chứng trong tài liệu/commit/PR (UTC+7), không suy diễn ngày nộp hoặc buổi học từ ngày commit. Tuần 8 dùng cho các hoạt động trước hồ sơ tuần 9; tuần 14–15 phân theo quá trình tích hợp/chốt sản phẩm sau tuần 13.

## 1. Dòng thời gian và kết quả

| Mốc | Ngày bằng chứng | Công việc, quyết định và kết quả | Nguồn |
| --- | --- | --- | --- |
| Tuần 8 — đăng ký, khởi tạo | 23–25/10/2026 | Tài liệu phân công ban đầu, repo được khởi tạo ngày 24/10; xác định 3 phân hệ, quản lý phiên bản. | [Git lịch sử](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/commit/ab0aeeb), [phân công](../../phan-cong.md) |
| Tuần 9 — chốt phân tích | 08/11/2026 | Báo cáo PDF 25 trang; đặc tả đề 1, tác nhân, use case, ERD 19 bảng, phạm vi và kế hoạch. Bản Word được đưa lên Git sau đó ngày 29/11, không phải bản thiết kế cuối kỳ. | [PDF](../week9/final.pdf), [ERD cũ](../week9/erd-tong-quan.png), [commit](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/commit/c0e50cf) |
| Tuần 10 — chuẩn bị giữa kỳ | 26/11/2026, trước checkpoint 29/11 | Hợp đồng tích hợp backend và app, chuẩn bị API thật, triển khai và giao diện. Không có thư mục checkpoint độc lập tuần 10; không gán kết quả tuần 11 ngược về tuần này. | [commit hợp đồng](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/commit/ae09326), [API](../api-contract.md) |
| Tuần 11 — checkpoint giữa kỳ | 29/11/2026; tích hợp 02/12 | 19 bảng, 30 FK; 3 chi nhánh, 32 món, 30 bàn, 66 đơn. Backend 70/70, Newman 4 request / 10 assertion; có ảnh iPhone 5G gọi health và màn hình hai app. PR #7 là nền tảng, không phải một PR đã merge riêng; PR #8 tích hợp phần giữa kỳ. | [checkpoint PDF](../week11/checkpoint-week11.pdf), [bằng chứng](../week11/evidence/), [audit](../AUDIT-W11.md), [PR #8](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/8) |
| Tuần 12 — nghiệp vụ báo cáo/voucher | 02–03/12/2026 | Báo cáo doanh thu/top món/giờ cao điểm, quản trị voucher, Postman và QA theo từng lượt; 144 định danh kiểm thử riêng được ghi nhận trong hồ sơ, không phải một lượt chạy tổng. | [handover](../week12/HANDOVER.md), [QA](../week12/evidence/), [PR #9](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/9) |
| Tuần 13 — bản chạy được và final sprint | 06–14/12/2026 | Nghiệp vụ nhân viên, ca, tính tiền/đơn, thực đơn, QR, khách/điểm/đánh giá; tích hợp PR #11 và #12. MASTER Rev3–10 ghi nhận tiến độ có kiểm soát, Rev10 54/71 (76,06%), P4 gốc 20/24; gate local 9/9 có bảo lưu, 59 cặp method/path; Node20 920 PASS, 200 SKIP. PR #14–15 tích hợp 14/12. Đây là số liệu tại checkpoint, không phải tổng tiến độ cuối kỳ. | [MASTER Rev10](../week13/N36_MASTER_FINAL_SPRINT_71_REV10.md), [QA](../week13/evidence/W13-FINAL-07-release-acceptance.md), [PR #11](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/11), [PR #12](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/12), [PR #14](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/14), [PR #15](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/15) |
| Tuần 14 — tích hợp chọn lọc | 20–23/12/2026 | PR #16 ngày 20/12; PR #13 được rà 21–22/12, chọn A–E và merge PR #17 ngày 22/12. PR #18 ngày 23/12 sửa luồng voucher/cart. PR #19 cùng ngày bổ sung BE01–06, schema lên 20 bảng/32 FK, inventory 64 route. | [PR #16](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/16), [PR #13](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/13), [PR #17](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/17), [PR #18](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/18), [PR #19](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/19) |
| Tuần 15 — chốt release và hồ sơ | 27–28/12/2026 | Client chốt định dạng tiền qua PR #20; Admin hoàn thiện chức năng, UI và menu ba chấm qua PR #21 (P2–P4). PM xem trực tiếp trên emulator. Main 8d56305; build và ký 2 APK; Render manual deploy từ cùng SHA ngày 27/12 lúc 19:18. Ngày 28/12 tổng hợp tài liệu, sơ đồ cuối và rà yêu cầu nộp. | [PR #20](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/20), [PR #21](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/21), [QA/release](QA-RELEASE.md) |

## 2. Các thay đổi sau khi chốt thiết kế

| Bổ sung | Lý do / phạm vi | Quyết định |
| --- | --- | --- |
| C14 (12/12): quyền ghi danh mục/giá về chủ chuỗi; quản lý chỉ đọc và báo hết trong chi nhánh | Phân quyền chính xác, không thay mục tiêu quản lý thực đơn | Giữ 3 vai trò |
| A–E chọn lọc từ PR #13 (PR #17) | Báo hết hàng riêng; đổi mật khẩu của mình; dashboard; sửa chi nhánh; đặt lại mật khẩu của quản lý | Tận dụng phần phù hợp với vận hành chuỗi. Không nhập hai vai trò PHUC_VU/PHA_CHE và các mở rộng chưa duyệt |
| BE01 — voucher nhiều chi nhánh | Mã có phạm vi toàn chuỗi hoặc tập chi nhánh; quản lý xem đúng phạm vi, không ghi | Thêm bảng liên kết và tương thích mã cũ |
| BE02 — số lượng topping 1–5 | Nhiều phần topping trong một món; giữ giá snapshot theo phần và số phần | Không thay loại nghiệp vụ gọi món |
| BE03 — đối chiếu báo giá | Khi giá/voucher thay đổi giữa quote và create, trả 409 để app báo giá lại | Server vẫn là nguồn tính giá duy nhất; không tin tiền do app gửi |
| BE04 — tạo món và giá theo chi nhánh, cập nhật hàng loạt | Tránh tạo món chưa cấu hình giá, giảm thao tác lặp | Một transaction, bảo toàn cấu hình ngoài phạm vi |
| BE05/06 — thông báo UTF-8, migration và tương thích | Cải thiện lỗi hiển thị, duy trì dữ liệu cũ | Không reset CSDL đang dùng |
| PR #20/21 — hoàn thiện app | Đồng nhất tiền dạng 40.000 đ; voucher chỉ xem cho quản lý; số topping trong chi tiết; ảnh món, form, drawer; menu ba chấm | Chỉnh trình bày và hoàn thiện chức năng sẵn có, không thêm vai trò hay nền tảng |

Không triển khai web admin, cổng thanh toán trực tuyến, đổi điểm thành tiền, push notification hay thêm vai trò phục vụ/pha chế. Chuyển khoản chỉ ghi nhận phương thức và đối soát thủ công; polling thuộc yêu cầu gần thời gian thực. Các bổ sung trên phục vụ chính bài toán đề 1, không thay đổi phạm vi cơ bản.

## 3. Đối chiếu yêu cầu giảng viên và hiện trạng

Nguồn chính thức: [Đề và yêu cầu nộp INT4211](https://docs.google.com/document/d/1_DzxsE9_UP2vxySnHRBAB6aFAmccer2s/edit), [bản đề trong repo](../../DoAn_CuoiKy_25DeTai_INT4211.docx). Trạng thái bên dưới phân biệt có triển khai, có bằng chứng và còn cần xác minh; không thay cho rubric chấm điểm.

| Nhóm yêu cầu | Hiện trạng / bằng chứng | Còn cần trước nộp |
| --- | --- | --- |
| C.1 Admin Java/XML: nhiều màn, phân quyền, RecyclerView, điều hướng, form, xác nhận, biểu đồ, loading/error, xoay màn, tên nhóm | Có ứng dụng Java/XML, Retrofit, các màn đăng nhập, tổng quan, thực đơn, tồn, đơn, bàn/QR, ca, báo cáo, voucher, nhân viên, chi nhánh; 32 unit test ứng viên, build/lint; PM xem emulator | Kiểm chứng ảnh thật biểu đồ, QR/xuất, xoay form, mất mạng, độ tương phản trên máy thật |
| C.2 Client Flutter: auth, điều hướng, danh sách API, form, giỏ, QR, theo dõi, thành viên, ảnh, lỗi | Có Client, luồng RT09–14 qua PM; 9 unit/widget test ứng viên, analyze không warning/error | Ghi hình thật, ảnh các màn; kiểm camera, màn hẹp/chữ lớn và mạng nếu cần |
| C.3 Backend: REST, JWT/RBAC, bcrypt, SQL tham số, FK, transaction, schema/seed, API doc, health | 20 bảng/32 FK; 64 method/path; Node20 QA 929 PASS/202 SKIP ứng viên BE; [API](../../api.md), [CSDL](../database.md), [contract](../api-contract.md) | Không diễn giải SKIP là PASS; không dùng kết quả ứng viên làm lần chạy lại toàn bộ main |
| Đề 1 — giao dịch xuyên hai app | QR, giá theo chi nhánh, topping, voucher, create/quote, trạng thái và lịch sử; kiểm giá server chống giả mạo qua QA | Demo thực tế luồng hoàn chỉnh và Postman sửa giá giả; kiểm chứng âm báo/polling thật |
| Đề 1 — dữ liệu mẫu | Checkpoint W11 ghi 3 CN, 32 món, 10 bàn/CN, 66 đơn trong 14 ngày, đạt ngưỡng đề tại thời điểm đó | Kiểm số liệu trực tiếp môi trường Render/Supabase trước nộp; không thay snapshot cũ thành số liệu hiện tại |
| D.1 — Git và README | 3 thư mục mã nguồn, hồ sơ checkpoint, tài liệu dùng chung và sơ đồ hiện hành | Chốt tài khoản demo và kiểm link nộp |
| D.1 — Render, 2 APK release | Deploy log thành công cùng SHA; hai file APK đã ký, checksum và build/release ghi ở [QA](QA-RELEASE.md) | Đính kèm APK đúng hash nơi nộp; kiểm mở app bằng APK đã ký |
| D.1 — báo cáo PDF 20–35 trang, 9 chương; video 5–8 phút | Báo cáo 0.1 là bản làm việc, sơ đồ có sẵn; không có PDF cuối/video đúng yêu cầu đã nộp trong hồ sơ này | Hoàn thiện báo cáo, ảnh thật và video có thuyết minh |
| D.1/E.3 — tài khoản demo, đóng góp có chữ ký và tiến độ Git | [Phân công](../../phan-cong.md), lịch sử PR, [Contributors](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/graphs/contributors) | Xác nhận tài khoản demo; tỷ lệ đã chốt đủ 100% (18/28/24/30), còn chờ chữ ký; kiểm 15 commit có ý nghĩa/người và ảnh Contributors thật |

## 4. Chỉ mục tài liệu dùng chung

- [Kế hoạch](../../PLAN.md) — mốc tiến triển, MASTER giữ nguyên lịch sử.
- [Phân công](../../phan-cong.md) — kế hoạch ban đầu và cập nhật cuối kỳ.
- [Use case](../use-case.md) — ma trận vai trò, đặc tả và sơ đồ hiện hành.
- [CSDL](../database.md) — từ điển 20 bảng, ERD, migration.
- [API](../../api.md) — inventory 64 route; [hợp đồng chi tiết](../api-contract.md).
- [Triển khai](../DEPLOY.md) — build local, Render, ký và kiểm APK.
- [QA và release](QA-RELEASE.md) — số liệu và giới hạn bằng chứng.
- [Sơ đồ cuối kỳ](diagrams/README.md) — nguồn, SVG, PNG và vị trí chèn báo cáo.
- [Hồ sơ tuần 9](../week9/), [tuần 11](../week11/), [tuần 12](../week12/), [tuần 13](../week13/).

Không sửa hoặc xóa lịch sử để làm tài liệu cũ giống bản cuối. Khi đọc một tài liệu dùng chung, ưu tiên bản hiện hành và baseline sản phẩm nêu trên; số liệu QA phải luôn đi cùng ứng viên, ngày và môi trường.
