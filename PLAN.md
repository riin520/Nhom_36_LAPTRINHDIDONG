# Kế hoạch triển khai đồ án INT4211 – Nhóm 36

**Đề tài 1:** Hệ thống quản lý chuỗi quán cà phê – trà sữa.

**Học kỳ:** HK261.

**Thời gian:** Tuần 8 – Tuần 15.

**Phiên bản hiện hành:** Tổng hợp 28/12/2026, baseline sản phẩm 8d56305.

## 0. Kết quả triển khai theo mốc

[Tổng hợp tuần 8–15 theo ngày và nguồn](docs/week15/FINAL.md#1-dòng-thời-gian-và-kết-quả) là chỉ mục hiện hành. Kế hoạch ban đầu và các giai đoạn bên dưới được giữ nguyên theo checkpoint, kể cả các trạng thái BLOCKED/PARTIAL và tỷ lệ MASTER tại thời điểm ghi. Không chấm lại 71 nhiệm vụ bằng suy diễn từ merge cuối.

| Tuần | Kết quả và nguồn |
| --- | --- |
| 8 | Khởi tạo repo, phân công 23–25/10 |
| 9 | Chốt phân tích 08/11, [PDF](docs/week9/final.pdf) |
| 10 | Hợp đồng tích hợp và chuẩn bị giữa kỳ trước 29/11 |
| 11 | [Checkpoint 29/11](docs/week11/checkpoint-week11.pdf), PR8 tích hợp 02/12 |
| 12 | [Báo cáo/voucher/QA](docs/week12/HANDOVER.md), PR9 |
| 13 | [MASTER Rev10](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV10.md), 54/71 tại 14/12, gate local có bảo lưu |
| 14 | PR16–19: tích hợp chọn lọc, sửa voucher, nâng schema 20 bảng/32 FK và 64 API |
| 15 | PR20/21, main 8d56305, build/ký hai APK và deploy Render 27/12; rà hồ sơ 28/12 |

Thiết kế cuối: [CSDL](docs/database.md), [Use Case](docs/use-case.md), [API](api.md), [Release](docs/week15/QA-RELEASE.md). P2–P4 phối hợp hoàn thiện Admin; P3 hoàn thiện Client; bảng [phân công](phan-cong.md) ghi vai trò và tỷ lệ cuối kỳ đã chốt (100%), chờ chữ ký. Còn việc hồ sơ nộp: demo tài khoản chờ xác nhận, PDF, video và ảnh thật, ký tỷ lệ đóng góp.

---

**Phần lưu tiến trình:** nội dung kế hoạch tuần 11 và cập nhật các giai đoạn đến 14/12 sau đây là lịch sử, không sử dụng số liệu 19 bảng, 59 route hay checkpoint MASTER làm số liệu cuối.

## 1. Mục tiêu và phạm vi

Xây dựng hệ thống quản lý chuỗi quán cà phê – trà sữa
từ 3–10 chi nhánh tại TP.HCM, gồm:

- Backend REST API dùng chung.
- Cơ sở dữ liệu PostgreSQL trên Supabase.
- App Admin Android (Java/XML).
- App Client Flutter (Dart).

Kế thừa phạm vi nghiệp vụ và thiết kế đã trình bày
trong hồ sơ checkpoint tuần 9.

Không mở rộng tính năng ngoài phạm vi đề tài.

## 2. Nguyên tắc kỹ thuật

- Backend là nguồn dữ liệu nghiệp vụ chính.
- Giá trị đơn hàng phải do server tính toán.
- Tiền được biểu diễn bằng số nguyên, đơn vị VNĐ.
- Sử dụng JWT, bcrypt và phân quyền theo vai trò.
- Kiểm tra quyền truy cập theo chi nhánh.
- Sử dụng transaction cho nghiệp vụ tạo đơn hàng.
- Lưu snapshot tên món, giá và phụ thu tại thời điểm đặt.
- Không commit thông tin xác thực hoặc file `.env`.
- Hai ứng dụng sử dụng chung hợp đồng API.

## 3. Thiết kế cơ sở dữ liệu

Thiết kế hiện hành gồm 19 bảng và 30 khai báo
khóa ngoại trong schema SQL.

### Nhóm vận hành (5 bảng)

- chi_nhanh
- nguoi_dung
- ban
- ca_lam
- ma_giam_gia

### Nhóm thực đơn (8 bảng)

- nhom_mon
- mon
- mon_chi_nhanh
- nhom_tuy_chon
- tuy_chon
- mon_tuy_chon
- topping
- mon_topping

### Nhóm giao dịch (6 bảng)

- don_hang
- chi_tiet_don
- chi_tiet_don_tuy_chon
- danh_gia
- lich_su_diem
- don_hang_log

Tham chiếu:

- `backend/db/schema.sql`
- `backend/db/seed.sql`
- [Thiết kế CSDL](docs/database.md)
- [Hồ sơ tuần 9](docs/week9/final.pdf)

## 4. Phân công thành viên

| Mã  | Thành viên          | Phụ trách chính                         |
| --- | ------------------- | --------------------------------------- |
| P1  | Huỳnh Anh Tuấn      | Backend core + CSDL                     |
| P2  | Huỳnh Dương Gia Huy | App Admin Android                       |
| P3  | Phạm Quang Huy      | App Client Flutter                      |
| P4  | Nguyễn Tuấn Thành   | Backend nghiệp vụ + báo cáo + QA/Deploy |

Chi tiết nhiệm vụ và tỷ lệ dự kiến:
[Bảng phân công](phan-cong.md).

Phân công nhiệm vụ không đồng nghĩa với xác nhận
khối lượng công việc thực tế đã hoàn thành.

## 5. Kế hoạch theo tuần

| Tuần | Mục tiêu                                                     |
| ---- | ------------------------------------------------------------ |
| 8    | Đăng ký đề tài, khởi tạo repository và dự án                 |
| 9    | Chốt phân tích, Use Case, ERD và phân công dự kiến           |
| 10   | Triển khai API cơ bản, xây dựng màn hình ứng dụng            |
| 11   | Backend trực tuyến, ít nhất 3 API thật và 2 màn hình mỗi app |
| 12   | Tiếp tục hoàn thiện các nghiệp vụ chính                      |
| 13   | Hoàn thiện bản chạy được và kiểm thử liên thông              |
| 14   | Feature freeze, sửa lỗi, kiểm thử, báo cáo và video          |
| 15   | Hoàn thiện hồ sơ và bảo vệ đồ án                             |

Lịch phân công chi tiết từng thành viên được duy trì
tại `phan-cong.md`.

## 6. Checkpoint tuần 9

Trạng thái: Đã nộp hồ sơ phân tích.

Nội dung kế thừa:

- Phạm vi và yêu cầu hệ thống.
- Sơ đồ Use Case và đặc tả nghiệp vụ.
- Thiết kế CSDL và ERD.
- Thiết kế transaction.
- Phân công và kế hoạch dự kiến.

Bản PDF tuần 9 được giữ nguyên tại `docs/week9/final.pdf`.

## 7. Checkpoint tuần 11

Ngày kiểm thử: 29/11/2026.

### Backend và CSDL

- [x] Kiểm tra schema 19 bảng, 30 khai báo khóa ngoại.
- [x] Xác minh dữ liệu demo trên Supabase.
- [x] Backend local kết nối CSDL thành công.
- [x] Backend tests: 70/70 PASS.
- [x] Triển khai Backend trên Render.
- [x] Kiểm thử 4 API trực tuyến.

### App Admin Android

- [x] Build APK Debug.
- [x] Cài đặt trên máy ảo Android.
- [x] Đăng nhập qua Backend Render.
- [x] Hiển thị đúng vai trò quản lý.
- [x] Hiển thị thực đơn từ backend.

### App Client Flutter

- [x] Build APK Debug.
- [x] Cài đặt trên máy ảo Android.
- [x] Hiển thị thực đơn, giá và hình ảnh.
- [x] Nhập mã QR bàn thủ công.
- [x] Xác thực bàn qua Backend Render.

### Bàn giao checkpoint

- [x] Hoàn thiện tài liệu tuần 11.
- [x] Đồng bộ Postman collection.
- [x] Kiểm thử Newman: 4 requests, 10/10 assertions PASS.
- [x] Kiểm tra API từ iPhone qua mạng 5G.
- [x] Lưu 9 minh chứng kiểm thử.
- [x] Chuẩn bị APK demo cho hai ứng dụng.
- [x] Hoàn thành báo cáo bổ sung DOCX và PDF.
- [x] Rà soát bảo mật sơ bộ minh chứng.
- [ ] Xác minh và xử lý thông tin xác thực cũ cùng P1.
- [ ] Chuẩn bị Pull Request vào main.

### Hồ sơ tuần 11

- [Báo cáo PDF](docs/week11/checkpoint-week11.pdf)
- [Báo cáo Word](docs/week11/checkpoint-week11.docx)
- [Minh chứng kiểm thử](docs/week11/evidence/)

Bản tích hợp tuần 11 được xây dựng dựa trên
source code PR #7 của P1.

P4 thực hiện tích hợp, triển khai và kiểm thử
backend cùng hai ứng dụng.

## 8. API đã kiểm thử trực tuyến

Base URL:

https://nhom-36-laptrinhdidong-backend-api.onrender.com

| Method | Endpoint                 | Kết quả |
| ------ | ------------------------ | ------- |
| GET    | /health                  | PASS    |
| POST   | /api/auth/dang-nhap      | PASS    |
| GET    | /api/menu?chi_nhanh_id=1 | PASS    |
| GET    | /api/ban/:maQr           | PASS    |

Mã QR bàn sử dụng chuỗi hex 32 ký tự.

Hợp đồng API chi tiết được duy trì tại
`docs/api-contract.md`.

## 9. Kế hoạch tuần 12–13

### P1 – Backend core và CSDL

- Hoàn thiện và kiểm tra nghiệp vụ tạo đơn.
- Kiểm tra engine tính tiền và transaction.
- Hoàn thiện trạng thái đơn, bàn/QR và ca làm.
- Kiểm tra đánh giá và tích điểm.

### P2 – App Admin Android

- Hoàn thiện quản lý thực đơn.
- Quản lý và cập nhật trạng thái đơn.
- Polling và âm báo đơn mới.
- Quản lý bàn, QR, mở ca và chốt ca.

### P3 – App Client Flutter

- Hoàn thiện quét QR bằng camera.
- Tuỳ chọn món và giỏ hàng.
- Đặt đơn qua API thật.
- Theo dõi trạng thái đơn.
- Tài khoản, lịch sử, đánh giá và tích điểm.

### P4 – Backend nghiệp vụ và QA/Deploy

- Hoàn thiện API báo cáo.
- Hoàn thiện API khuyến mãi và nhân viên.
- Hoàn thiện các màn hình Admin tương ứng.
- Kiểm tra dữ liệu demo phục vụ báo cáo.
- Kiểm thử API và tích hợp giữa các thành phần.

Các nhiệm vụ trên cần đối chiếu với source code hiện có
trước khi triển khai để tránh viết lại chức năng đã có.

## 10. Kiểm thử nghiệp vụ trước khi bảo vệ

- [ ] Client sửa giá gửi lên nhưng server vẫn tính đúng.
- [ ] Từ chối món không bán tại chi nhánh.
- [ ] Từ chối tuỳ chọn không thuộc món.
- [ ] Từ chối số lượng không hợp lệ.
- [ ] Kiểm tra mã giảm giá hết hạn hoặc hết lượt.
- [ ] Tổng tiền không được âm.
- [ ] Từ chối chuyển trạng thái đơn không hợp lệ.
- [ ] Quản lý không truy cập trái phép chi nhánh khác.
- [ ] Đơn hủy không được tính vào doanh thu chốt ca.
- [ ] Kiểm tra xác thực và xử lý lỗi đăng nhập.
- [ ] Kiểm thử luồng đặt đơn liên thông hai ứng dụng.

Checklist này cần được nghiệm thu riêng.
Kết quả 70/70 backend tests tại tuần 11 không đồng nghĩa
với việc toàn bộ các kịch bản trên đã được nghiệm thu.

## 11. Hạn chế và lưu ý kỹ thuật

- Chưa nghiệm thu toàn bộ nghiệp vụ end-to-end.
- Quét QR bằng camera chưa được kiểm thử.
- Android Gradle Plugin còn cảnh báo tương thích SDK.
- Backend còn cảnh báo dependency cần rà soát.
- Cần tiếp tục kiểm tra bảo mật và phân quyền.
- Render Free có thể khởi động chậm sau thời gian không hoạt động.
- Không sử dụng dữ liệu demo làm dữ liệu kinh doanh thực tế.

## 12. Quy trình quản lý mã nguồn

- Mỗi thành viên sử dụng tài khoản GitHub riêng.
- Làm việc trên nhánh riêng.
- Merge main thông qua Pull Request.
- Review và kiểm thử trước khi merge.
- Không commit APK, build cache hoặc thông tin xác thực.
- Bảo toàn tài liệu của các checkpoint trước.
- Cập nhật tài liệu khi thay đổi thiết kế hoặc API.

## 13. Quản trị FINAL SPRINT từ giai đoạn 4

Từ giai đoạn 4, PM đặt mục tiêu hoàn thiện **80% phạm vi tổng thể** phục vụ phát hành và bảo vệ. Dung sai tối đa **8% trong phạm vi mục tiêu** chỉ áp dụng cho vấn đề không nghiêm trọng đã có hồ sơ quản lý. Dung sai là mức trần, không phải chỉ tiêu tạo lỗi. Các yêu cầu bắt buộc của giảng viên giữ hiệu lực đầy đủ. Lỗi bảo mật, phân quyền, sai tiền, mất dữ liệu hoặc transaction không nguyên tử vẫn chặn phát hành. Giữ đúng trạng thái PASS, FAIL, BLOCKED và NOT RUN. Ưu tiên luồng nghiệp vụ chính, tối đa hai Round mỗi giai đoạn và chuyển QA debt theo phạm vi đã duyệt.

Round 1 hoàn thiện phần việc đã duyệt, tự kiểm thử và lưu bằng chứng. Round 2 xử lý vấn đề đã xác định và xác minh lần cuối. Nghiệm thu, thay đổi checkpoint và quyết định phát hành thuộc PM.

| Phạm vi | Checkpoint chính thức | Đề xuất chờ PM |
| --- | ---: | ---: |
| Giai đoạn 3 | 5/7 | 5/7 |
| Giai đoạn 4 | 4/6 | 6/6 sau nghiệm thu 04.05/04.06 |
| FINAL SPRINT | 31/71 (43,66%) | 33/71 (46,48%) sau nghiệm thu |
| P4 theo phân công ban đầu | 20/24 (83,33%) | Giữ 20/24 (83,33%) |

04.01–04.04 đã được nghiệm thu. Final Verification cho 04.05 và HTTP/contract Backend 04.06 đạt, chờ PM quyết định. Android/Flutter runtime và Postman độc lập vẫn NOT RUN. Main `58b425127334fdcc03cd06b546e846441fa4a172` là checkpoint tích hợp PR #11. Các test Final Verification chạy trên ứng viên local đã khóa. [Evidence Round 2](docs/week13/evidence/W13-FINAL-04-order-status.md#w13-final-04--round-22-final-verification-và-đóng-giai-đoạn-4) · [PR #11](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/pull/11)

### Sổ QA debt tích lũy

| ID | Trạng thái | Đích | Xử lý |
| --- | --- | --- | --- |
| R1-QA-01 | Đã xử lý | 04.05 Round 2 | Preflight yêu cầu đúng 2,true. Sequence sau lượt là 4,true với hai lần cấp mã quan sát được. |
| R1-QA-02 | DEFERRED | Postman độc lập | Giữ hai collection và điều kiện fail-closed. Postman độc lập NOT RUN. Việc mở bridge cần quyết định riêng. |
| R1-QA-03 | OPEN/PARTIAL | Giai đoạn 5 | Quyền đổi giữa auth và ghi. Count/page dùng hai statement. Nếu có bằng chứng sai quyền hoặc lộ dữ liệu, xếp RELEASE-BLOCKER. |
| R1-QA-04 | OPEN/PARTIAL | Giai đoạn 6 | Đánh giá phân loại guest legacy khi FK ON DELETE SET NULL. Ưu tiên sớm hơn nếu xác định rủi ro trong luồng hiện hành. |
| QA-DEBT-03.06 | BLOCKED | Giai đoạn 7 | Giữ đích Final Gate giai đoạn 3, repair budget 2/2. 03.07 pending. |
| R1-E2E-01 | DEFERRED · NOT RUN | Giai đoạn 8 | Nghiệm thu Android/Flutter trên thiết bị thật, gồm polling, âm báo và UI. |

Round 2 chưa quan sát release blocker mới trong phạm vi đã kiểm. Chuyển backlog theo đích đã duyệt khi giai đoạn tương ứng được PM mở.

### Áp dụng CC–KT

Baseline production `3cf56de5733441090fdb0b345e724b501b860555` và manifest bảo vệ 87 file. Bằng chứng so Round 1 trước thay đổi và Round 2 sau thay đổi được lưu cùng quyết định PM. [Quy trình CC–KT](AGENTS.MD#12-quy-trình-cckt) · [Evidence quyết định và kết quả](docs/week13/evidence/W13-FINAL-04-order-status.md#b-quyết-định-pm-và-cckt)

| Mã | Căn cứ | Nội dung đánh giá | Áp dụng Round 2 |
| --- | --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Kết quả xử lý, dữ liệu và hành vi có đúng đặc tả không. | Áp dụng. Đối chiếu lại 50 mục acceptance, oracle độc lập và số liệu liên module. |
| CC-02 | Tính toàn vẹn dữ liệu | Dữ liệu, ràng buộc, transaction, rollback và liên kết có được bảo toàn không. | Áp dụng. Kiểm 19 bảng, 48 cohort cleanup, sequence độc lập và rollback trên PostgreSQL. |
| CC-03 | Tính bảo mật | Có nguy cơ truy cập trái phép, lộ thông tin hoặc sử dụng sai capability không. | Áp dụng. Kiểm đúng đích, fail closed, quyền truy cập và giới hạn đưa capability vào artifact. |
| CC-04 | Tính đúng đắn về phân quyền | Chủ thể có đúng và đủ quyền đối với tài nguyên, thao tác và phạm vi không. | Áp dụng. Kiểm guest/member, quản lý theo chi nhánh, quyền QA và backlog đổi quyền trong request. |
| CC-05 | Tính đóng gói dữ liệu | Có công khai dư dữ liệu nội bộ hoặc tạo phụ thuộc không cần thiết giữa các thành phần không. | Áp dụng. Giữ DTO, snapshot và điều kiện dữ liệu có thể được công khai. |
| CC-06 | Tính phù hợp với nghiệp vụ | Hành vi có đáp ứng nghiệp vụ và quy trình vận hành của hệ thống hiện tại không. | Áp dụng. Xác minh state machine, giá server, lượt voucher, điểm và giao thoa chốt ca. |
| CC-07 | Tính nhất quán của hệ thống | Các thành phần có tuân thủ cùng quy ước, hợp đồng và nguyên tắc xử lý đã thống nhất không. | Áp dụng. Giữ 87 file bảo vệ, ma trận và định danh toàn bộ test qua hai Round. |
| CC-08 | Tính tương thích giữa các thành phần | Thay đổi có bảo toàn tích hợp, chức năng và hợp đồng của các thành phần liên quan không. | Áp dụng. Xác nhận HTTP/contract P2/P3 và giữ phạm vi E2E ở giai đoạn 8. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có yêu cầu bắt buộc từ đề, hồ sơ phân tích hoặc hợp đồng đã duyệt cần đáp ứng không. | Áp dụng. Duy trì yêu cầu bắt buộc của đề và đối chiếu C18–C25. |
| CC-10 | Tính cần thiết của việc can thiệp | Bằng chứng, mức ảnh hưởng và phạm vi tối thiểu có đủ để biện minh việc can thiệp không. | Áp dụng. Giới hạn sửa harness vào mốc sequence, giữ nguyên tải kiểm và quyền SQL. |

| Mã | Định nghĩa lịch sử | Áp dụng Round 2 |
| --- | --- | --- |
| KT-01 | Công việc của P1 được P4 kế thừa và không sửa đổi những gì P1 đã làm! | Áp dụng. Kế thừa nguyên trạng source P1 và production candidate của Round 1. |
| KT-02 | P4 kế thừa nguyên trạng mã nguồn P1, bổ sung kiểm thử và minh chứng nghiệm thu. | Áp dụng. Cập nhật mốc preflight của harness và bổ sung bằng chứng xác nhận cuối. |
| KT-03 | P4 kế thừa mã nguồn P1, sửa các lỗi được xác định qua đối chiếu source và kiểm thử. | Không áp dụng. Thay mốc sequence thuộc harness QA. |
| KT-04 | P4 hoàn thiện chức năng P1 đã đặc tả nhưng chưa triển khai. | Không áp dụng. Hợp đồng nghiệp vụ giữ phạm vi đã duyệt. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 theo yêu cầu nghiệp vụ cần thiết. | Không áp dụng. Round 2 xác minh các hành vi hiện có. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới. | Không áp dụng. Round 2 không phát sinh chức năng nghiệp vụ mới. |

## 14. Checkpoint MASTER và giai đoạn 5

**Checkpoint chính thức 33/71 (46,48%)**. PM đã nghiệm thu 04.05 và 04.06, đóng giai đoạn 4 **6/6** và mở giai đoạn 5 Round 1/2. Giai đoạn 5 vẫn **0/8 chính thức**, giai đoạn 3 **5/7**, P4 theo phân công gốc **20/24 (83,33%)**. Dùng MASTER Rev2 theo quyết định PM ngày 14/12/2026. Rev3 lưu kết quả Round 1 và giữ nguyên ID, dependency, acceptance và mẫu số. [MASTER Rev3](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV3.md) · [Evidence 05 Round 1](docs/week13/evidence/W13-FINAL-05-menu-boards-qr.md)

| Giai đoạn | Phạm vi | Chính thức |
| --- | --- | --- |
| 00 | Chuẩn bị và baseline | 8/8 |
| 01 | Chi nhánh và RBAC | 6/6 |
| 02 | Ca làm và nhân viên | 8/8 |
| 03 | Tính tiền và tạo đơn | 5/7 |
| 04 | Đơn hàng và trạng thái | 6/6 |
| 05 | Thực đơn, bàn và QR | 0/8 |
| 06 | Khách hàng, điểm và đánh giá | 0/6 |
| 07 | Tổng nghiệm thu Backend và phát hành | 0/8 |
| 08 | Tích hợp Android và Flutter | 0/7 |
| 09 | Hồ sơ và bảo vệ | 0/7 |

| ID | Nhiệm vụ | Round 1/2 | Bằng chứng |
| --- | --- | --- | --- |
| 05.01 | Public menu và truy vấn quản trị | PASS | 05.01-PG01, 05.01-M01, C14 |
| 05.02 | CRUD nhóm món và món gốc | PASS | 05.02-PG01, 05.02-M01 |
| 05.03 | Tạo món và cấu hình giá nguyên tử | PASS | 05.03-PG01 |
| 05.04 | Tùy chọn, topping và assignment nguyên tử | PASS | 05.04-PG01–03 |
| 05.05 | Hồi quy giá theo chi nhánh và hết hàng | PASS | 05.05-PG01, C14 |
| 05.06 | Quản lý bàn đúng phạm vi quyền | PASS | 05.06-PG01, 05.02-M01 |
| 05.07 | Sinh, đổi và xác thực QR | PASS | 05.07-PG01, QA Backend |
| 05.08 | QA liên module, consistency và contract | PARTIAL | 05.08-PG01 PASS, count/page OPEN/PARTIAL, hai endpoint liên module BLOCKED |

Round 1 đã đạt 10/10 ca PostgreSQL và hồi quy 913 PASS, 191 SKIP, 0 FAIL. Các trạng thái PASS kỹ thuật chờ BA/PO review và PM nghiệm thu sau Round 2.

### QA debt sau 05 Round 1/2

| ID | Mức và trạng thái | Bằng chứng và hướng xử lý |
| --- | --- | --- |
| R1-QA-03 · actor | Release blocker đã sửa, chờ review Round 2 | Đọc lại role, chi nhánh và khóa tài khoản dưới khóa dòng trong transaction. 05.08-PG01 xác nhận 3 yêu cầu ngoài phạm vi và 1 yêu cầu từ tài khoản vừa khóa đều bị từ chối. |
| R1-QA-03 · count/page | QA debt · OPEN/PARTIAL | Hai statement có thể thấy hai trạng thái khác nhau khi có ghi đồng thời. Oracle quan sát `tong=1` và trang rỗng. Chờ quyết định về snapshot nhất quán. |
| 05.08 · hai endpoint thật | BLOCKED tại QA 55432 | API nhân viên cần quyền lấy khóa hàng trong bảng `chi_nhanh`. Giữ quyền đã duyệt. PASS PostgreSQL ở phần actor dựa trên thay đổi scope của chính fixture, qua SQL được phép. |
| R1-QA-04 | OPEN/PARTIAL · 06.06 | Guest legacy sau `ON DELETE SET NULL`. |
| R1-QA-02 | DEFERRED · 07.03 | Postman độc lập NOT RUN. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING · giai đoạn 7 | Giữ hồ sơ Repair 2/2 và đích nghiệm thu cũ. |
| R1-E2E-01 | DEFERRED · 08.07 | Camera QR, xuất ảnh QR và app trên thiết bị NOT RUN. |

### CC–KT giai đoạn 5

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

## 15. Final Verification giai đoạn 5

**Final Verification · PARTIAL — chờ PM và BA/PO review.** Checkpoint chính thức **33/71 (46,48%)**, giai đoạn 05 **0/8 nghiệm thu**, giai đoạn 04 **6/6 CLOSED**, giai đoạn 03 **5/7**, P4 gốc **20/24 (83,33%)**.

05.01–05.07 giữ kết quả kỹ thuật kế thừa Round 1. Round 2 sửa count/page và kiểm đồng thời API khóa nhân viên với ba luồng ghi. 05.08 còn PARTIAL vì ca điều chuyển thật BLOCKED. Regression 913 PASS / 0 FAIL / 195 SKIP, giữ 1.104 leaf cũ. PostgreSQL Final Verification 4 PASS, so khớp 19 bảng và sequence 5,true. [MASTER Rev4](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV4.md) · [Evidence](docs/week13/evidence/W13-FINAL-05-final-verification.md)

### QA debt sau Final Verification

| ID | Mức và trạng thái | Phụ trách · đích xử lý | Tiêu chí nghiệm thu |
| --- | --- | --- | --- |
| R1-QA-03 · count/page | Lỗi nhất quán đã sửa và xác minh | P4 · 05.08 | Oracle trước/sau commit xen kẽ. Count và trang cùng snapshot. Offset vượt tổng vẫn trả tổng đúng và mảng rỗng. |
| R1-QA-03 · actor và khóa tài khoản | Release blocker Round 1 đã sửa. Round 2 kiểm khóa qua HTTP thật | P4 phối hợp P1 · 05.08 | Khóa nhân viên thực sự cạnh tranh trên hàng tài khoản. Đơn, bàn và hết hàng đều trả 403 sau commit khóa và giữ nguyên dữ liệu nghiệp vụ. |
| R1-QA-03 · actor và điều chuyển | BLOCKED · thiếu xác minh liên module đối với scope quyền ghi | PM duyệt quyền, P4 QA và P1 đối chiếu · giữ hồ sơ 05.08, đề xuất chạy tại 07.02 sau phê duyệt | Driver tester được duyệt đủ quyền khóa hàng. Hai endpoint điều chuyển và ghi cùng chạy thật, quan sát khóa rồi kiểm quyền chi nhánh mới, transaction và 19 bảng. |
| R1-QA-04 | OPEN/PARTIAL · guest legacy | P4 phối hợp P1 · 06.06 | Kiểm ownership và DTO sau ON DELETE SET NULL trên dữ liệu legacy theo quyết định PM. |
| R1-QA-02 | DEFERRED · Postman độc lập NOT RUN | P4 · 07.03 | Chạy collection độc lập với môi trường đã xác minh, đối chiếu kết quả và lưu bằng chứng. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING | P4 phối hợp P1 · giai đoạn 7 | Khép Final Gate theo hồ sơ hiện có và tiêu chí 07.02. |
| R1-E2E-01 | DEFERRED · thiết bị NOT RUN | P2/P3 phối hợp P4 · 08.07 | Kiểm hai app trên thiết bị, quét QR, xuất ảnh QR và luồng đơn liên app. |

### Đối chiếu CC–KT Round 2

| Mã | Định nghĩa | Áp dụng Round 2 |
| --- | --- | --- |
| CC-01 | Tính đúng đắn của hệ thống | Có. SQL oracle hai snapshot và offset theo hợp đồng. |
| CC-02 | Tính toàn vẹn dữ liệu | Có. Rollback khi count lỗi, cleanup đủ 19 bảng và sequence không đổi. |
| CC-03 | Tính bảo mật | Có. Guard/HBA/ledger, role tối thiểu và quét gói bàn giao. |
| CC-04 | Tính đúng đắn về phân quyền | Có. Scope QUAN_LY, khóa actor thật và kiểm quyền còn thiếu cho điều chuyển. |
| CC-05 | Tính đóng gói dữ liệu | Có. Giữ envelope, kiểu số và projection hiện hành. |
| CC-06 | Tính phù hợp với nghiệp vụ | Có. Sửa tính nhất quán của hàng đợi đơn đang thay đổi trạng thái. |
| CC-07 | Tính nhất quán của hệ thống | Có. Một snapshot cho count, page và chi tiết của trang. |
| CC-08 | Tính tương thích giữa các thành phần | Có. Giữ hợp đồng GET và giao thức khóa lúc ghi. 1.104 leaf baseline giữ định danh, trạng thái và lý do skip. |
| CC-09 | Tính đáp ứng yêu cầu của giảng viên và đặc tả | Có. INT4211 C.3, C14, C19–C25 và MASTER Rev3 §3–5. |
| CC-10 | Tính cần thiết của việc can thiệp | Có. Giới hạn isolation trong một request, không cấp thêm quyền hoặc sửa schema. |
| KT-01 | P4 kế thừa phần P1 đã làm | Áp dụng cho validation, lọc, thứ tự, phân quyền và nghiệp vụ ghi giữ từ baseline. |
| KT-02 | P4 bổ sung kiểm thử và bằng chứng cho phần kế thừa | Áp dụng cho oracle, test tuần tự hóa qua API thật và ma trận hồi quy. |
| KT-03 | P4 sửa lỗi đã xác định bằng đối chiếu và kiểm thử | Áp dụng cho lệch count/page được tái hiện bằng commit xen kẽ. |
| KT-04 | P4 hoàn thiện chức năng đã đặc tả nhưng còn thiếu | Không phát sinh. Endpoint và chức năng đã có ở baseline. |
| KT-05 | P4 phát triển bổ sung trên nền tảng P1 | Không phát sinh. Hành vi sửa nằm trong contract GET hiện hành. |
| KT-06 | P4 phân tích, triển khai và nghiệm thu chức năng mới | Không phát sinh chức năng mới. |

## 16. Giai đoạn 6 · Round 1/2

**Round 1 PARTIAL · chờ BA/PO review.** MASTER chính thức **40/71 (56,34%)**, giai đoạn 05 **7/8 đã kết thúc theo PM**, 05.08 giữ PARTIAL. Giai đoạn 06 **0/6 đã nghiệm thu**. P4 gốc **20/24 (83,33%)**.

PM chuyển phần kiểm thử điều chuyển còn BLOCKED của 05.08 sang 07.02. PM yêu cầu một đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend sau khi hoàn thiện Backend và trước tích hợp main. Ghi trong kế hoạch hiện hành, giữ nguyên 71 ID. [MASTER Rev5](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV5.md) · [Evidence](docs/week13/evidence/W13-FINAL-06-customer-points-reviews.md)

| ID | Round 1 | Căn cứ |
| --- | --- | --- |
| 06.01 | PASS kỹ thuật | F6-M01–02, F6-PG01 xác minh đăng ký KHACH, bcrypt, ràng buộc SĐT/email, đăng nhập, token hết hạn và token cũ khi tài khoản khóa. |
| 06.02 | PASS kỹ thuật | F6-PG02 đối chiếu lịch sử theo thứ tự, DTO và tiền lưu trên đơn. Đơn khách khác và đơn guest không thể đọc qua ID bằng token khách. |
| 06.03 | PASS kỹ thuật | F6-PG02 khớp số dư và sổ điểm độc lập. Đơn 19.999 đồng sau giảm nhận 1 điểm, dưới ngưỡng, đơn hủy và hoàn tất lặp không cộng. |
| 06.04 | PARTIAL · ghi PostgreSQL BLOCKED | F6-M03–06 kiểm validation, quyền, điều kiện đơn và chồng lấn hai lượt gửi. PostgreSQL xác nhận UNIQUE nhưng ACL không cho INSERT. |
| 06.05 | PARTIAL · đọc PostgreSQL PASS | F6-PG03 xác nhận 0 lượt; SQL VALUES và F6-M06 xác nhận điểm 4,3/3 lượt và 4,5/4 lượt khi refresh. Đọc lại sau ghi thật còn phụ thuộc 06.04. |
| 06.06 | PARTIAL | Đăng ký/đăng nhập, lịch sử, điểm, đọc đánh giá và menu đã kiểm trên QA. Audit guest legacy chưa có bằng chứng luồng xóa khách hiện hành. Toàn chuỗi ghi đánh giá thật còn BLOCKED. |

| Giai đoạn | Phạm vi | Chính thức |
| --- | --- | --- |
| 00 | Baseline | 8/8 |
| 01 | Chi nhánh và RBAC | 6/6 |
| 02 | Ca làm và nhân viên | 8/8 |
| 03 | Tính tiền và tạo đơn | 5/7 |
| 04 | Đơn hàng và trạng thái | 6/6 |
| 05 | Thực đơn, bàn và QR | 7/8 |
| 06 | Khách hàng, điểm và đánh giá | 0/6 |
| 07 | Tổng nghiệm thu Backend và phát hành | 0/8 |
| 08 | Tích hợp Android và Flutter | 0/7 |
| 09 | Hồ sơ và bảo vệ | 0/7 |

### QA debt Round 1

| Debt | Mức và trạng thái | Phụ trách · đích | Tiêu chí xử lý |
| --- | --- | --- | --- |
| 06.04–06.06 · PostgreSQL ghi đánh giá | BLOCKED · thiếu kiểm chứng ghi, unique race và refresh trên DB thật | PM quyết định môi trường/quyền. P4 QA · đề xuất 06 Round 2 | Trên môi trường test đã duyệt, hai lượt gửi cùng đơn/món trả 201/409 DA_DANH_GIA, một hàng được lưu, GET/menu khớp oracle, cleanup 19 bảng. |
| R1-QA-04 · guest legacy | OPEN · khả năng mất provenance, tác động cao nếu từng xóa khách vật lý hoặc nhập dữ liệu đã mất liên kết | P1 và P4 · 06.06/đợt tổng QA Backend, PM quyết định | Xác minh nguồn dữ liệu legacy và lịch sử tác vụ vận hành. Nếu phát hiện thực tế, xếp release blocker cho public capability và chốt biện pháp phân loại an toàn trước release. |
| R1-QA-03 · điều chuyển nhân viên | BLOCKED chuyển theo quyết định PM | P4 QA, phối hợp P1/PM · 07.02 | Hai endpoint thật trong môi trường được phép, kiểm khóa, quyền chi nhánh mới, cleanup. 05.08 vẫn PARTIAL. |
| R1-QA-02 | DEFERRED · Postman độc lập | P4 · 07.03 | Chạy trên môi trường đã xác minh và lưu kết quả. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING | P4 phối hợp P1 · giai đoạn 7 | Hoàn thiện Final Gate theo kế hoạch. |
| R1-E2E-01 | DEFERRED · thiết bị | P2/P3 và P4 · 08.07 | Xác minh hai app trên thiết bị, QR và luồng liên app. |

### CC–KT Round 1

| Mã | Căn cứ | Áp dụng 06 Round 1 |
| --- | --- | --- |
| CC-01 | Đúng đắn | Validation, SQL oracle lịch sử, điểm, đánh giá và menu. |
| CC-02 | Toàn vẹn | FK/UNIQUE schema hiện hành, C23, cleanup 19 bảng. |
| CC-03 | Bảo mật | Bcrypt, JWT hiện hành, ACL/guard và quét ZIP. |
| CC-04 | Phân quyền | Đăng ký cố định KHACH, kiểm tài khoản khóa, quyền đọc và gửi review. |
| CC-05 | Đóng gói dữ liệu | Không trả hash. GET đánh giá chỉ trả thống kê món. |
| CC-06 | Phù hợp nghiệp vụ | Chỉ đánh giá món trong đơn đã hoàn tất và đúng khách. |
| CC-07 | Nhất quán | Tổng hợp cùng quy tắc cho menu và đánh giá, ánh xạ lỗi theo constraint. |
| CC-08 | Tương thích | Giữ tên, kiểu DTO và luồng tải lại cho Flutter. |
| CC-09 | Yêu cầu giảng viên và đặc tả | INT4211 C.2/C.3, UC-06, C19/C23 và MASTER 06.01–06.06. |
| CC-10 | Cần thiết của can thiệp | Chỉ sửa validation, ràng buộc lỗi và guard ID trong controller liên quan. |
| KT-01 | Kế thừa P1 | Giữ đăng nhập, middleware, tiền, C19 và transaction C23. |
| KT-02 | Bổ sung kiểm thử phần kế thừa | Mock, SQL oracle, audit ACL và hồi quy. |
| KT-03 | Sửa lỗi đã xác định | Kiểu dữ liệu, giới hạn và lỗi unique qua đối chứng trước/sau. |
| KT-04 | Hoàn thiện chức năng đặc tả còn thiếu | Không phát sinh endpoint thiếu. |
| KT-05 | Phát triển bổ sung trên nền P1 | Không phát sinh nghiệp vụ bổ sung. |
| KT-06 | Chức năng mới | Không phát sinh. |

## 17. Giai đoạn 6 · Final Verification

**Final Verification PARTIAL · chờ PM và BA/PO nghiệm thu.** Chính thức **40/71 (56,34%)**. Giai đoạn 05 **7/8**, 05.08 PARTIAL. Giai đoạn 06 **0/6 nghiệm thu**. P4 gốc **20/24 (83,33%)**.

| ID | Trạng thái Round 2 | Căn cứ |
| --- | --- | --- |
| 06.01 | PASS kỹ thuật | Giữ đăng ký, đăng nhập, quyền hiện hành, 401/403 và bcrypt đã kiểm ở Round 1. F62-M01 kiểm 72 byte khi đăng ký và login legacy 74 byte bằng mật khẩu gốc của fixture. |
| 06.02 | PASS kỹ thuật kế thừa | F6-PG02 và hồi quy giữ lịch sử theo chủ đơn, thứ tự, snapshot tiền và ranh giới member/guest. |
| 06.03 | PASS kỹ thuật | F62-PG01 tái hiện lệch số dư/ledger rồi xác nhận cả hai dùng cùng snapshot. Hợp đồng 50 dòng và transaction C23 giữ nguyên. |
| 06.04 | PARTIAL · PostgreSQL ghi BLOCKED | Mock validation, ownership và UNIQUE đạt. Tester thiếu quyền INSERT/DELETE và USAGE sequence cho ghi/cleanup thật. |
| 06.05 | PARTIAL · PostgreSQL đọc kế thừa | PostgreSQL mốc 0 và SQL VALUES từ Round 1. Mock refresh có nhiều đánh giá đạt. Ghi thật và oracle GET/menu sau ghi còn BLOCKED. |
| 06.06 | PARTIAL | Phần điểm và QA trong quyền cấp đạt. Provenance guest legacy OPEN, chuyển đợt tổng QA Backend. Ghi review thật còn BLOCKED. |

920 PASS / 0 FAIL / 200 SKIP, giữ 1.118 định danh baseline. PostgreSQL đối chứng và lần sau sửa mỗi lượt 1/1, cleanup đủ 19 bảng, ACL trước/sau khớp. Giữ yêu cầu PM về đợt tổng kiểm thử và nghiệm thu toàn bộ ứng viên Backend trước khi tích hợp main, giữ nguyên 71 ID. Round 2 là vòng cuối. Quyền và phạm vi QA còn lại chờ PM quyết định. [MASTER Rev6](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV6.md) · [Evidence](docs/week13/evidence/W13-FINAL-06-final-verification.md)

### QA debt sau Final Verification giai đoạn 6

| ID | Kết quả | Chủ trì · đích xử lý | Tiêu chí đóng |
| --- | --- | --- | --- |
| 06.04–06.06 · review thật | BLOCKED · thiếu bằng chứng PostgreSQL ghi, race và đọc lại | PM duyệt guard và thực hiện cấp/thu hồi. P4 QA · đề xuất đưa vào đợt tổng QA Backend | Cấp đúng ACL tạm, kiểm hai request trả 201/409 DA_DANH_GIA và đúng một hàng, các ca từ chối không ghi, GET/menu khớp oracle tại 0 và nhiều hàng, cleanup 19 bảng rồi thu hồi. |
| R1-QA-04 · guest legacy | OPEN · tác động cao nếu đơn member đã mất liên kết | P1 xác minh nguồn dữ liệu, P4 đối chiếu và PM/BA-PO nghiệm thu · đợt tổng QA Backend trước tích hợp main | Kiểm lịch sử import, xóa vật lý và restore đối với dữ liệu sẽ phát hành. Nếu có đơn member từng mất liên kết hoặc không loại trừ được trên phạm vi phát hành, chặn release public UUID cho phạm vi đó đến khi có phương án phân loại và bằng chứng được duyệt. |
| 05.08 · R1-QA-03 điều chuyển | BLOCKED theo quyết định PM | P4/P1 · 07.02 | Hai endpoint thật, quyền, khóa và cleanup. |
| R1-QA-02 · Postman độc lập | DEFERRED | P4 · 07.03 | Chạy collection độc lập trên môi trường đã xác minh. |
| QA-DEBT-03.06 / 03.07 | BLOCKED / PENDING | P4/P1 · giai đoạn 7 | Final Gate và acceptance đã lập. |
| R1-E2E-01 | DEFERRED | P2/P3/P4 · 08.07 | App, QR và luồng thiết bị thật. |

## 18. Giai đoạn 7 · Tổng nghiệm thu Backend Round 1

**Round 1 PARTIAL · chờ BA/PO review.** MASTER chính thức **43/71 (60,56%)**, P4 gốc **20/24 (83,33%)**. PM nghiệm thu 06.01–06.03. Giai đoạn 06 kết thúc **3/6**, các debt 06.04–06.06 vẫn trước merge main. Giai đoạn 07 **0/8 chính thức**.

| ID | Trạng thái Round 1 | Kết quả |
| --- | --- | --- |
| 07.01 | PASS kỹ thuật | Khớp 113/113 baseline. Xác minh main qua GitHub, PR11, ancestry và inventory 59 API. |
| 07.02 | PARTIAL | Bốn ca QA chọn lọc và sáu ca report SQL đạt. Bộ 50 acceptance, tái chạy 75 SQL lịch sử, DB trống, ca điều chuyển và review thật còn BLOCKED. |
| 07.03 | PARTIAL · Postman đã chạy | 920 PASS/0 FAIL/200 SKIP trên Node 24 và Node 20, giữ 1.120 leaf. Newman 18/18 request và 51/51 assertion. Phần ghi và các nhánh QA bị chặn giữ trạng thái riêng. |
| 07.04 | PENDING Final Verification | Đã lập ma trận blocker và tiêu chí Round 2. Chờ BA/PO review. |
| 07.05 | PASS kỹ thuật trong phạm vi kiểm | Đối chiếu tài liệu, secret scan và dữ liệu mẫu. Node 20 và dependency khớp. Dựng DB trống còn là blocker của 07.02. |
| 07.06 | NOT RUN · ngoài phép | PR tích hợp sau cổng tổng nghiệm thu độc lập. |
| 07.07 | NOT RUN · ngoài phép | Deploy cần phê duyệt riêng. |
| 07.08 | NOT RUN · ngoài phép | Smoke cloud và baseline sau deploy. |

Node 20/24 đạt 920 PASS / 0 FAIL / 200 SKIP trên 1.120 leaf. Newman 18/18 request, 51/51 assertion. QA debt còn chờ Round 2, cổng tổng kiểm thử và nghiệm thu độc lập trước 07.06. [MASTER Rev7](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV7.md) · [Inventory](docs/week13/BACKEND-API-INVENTORY.md) · [Evidence](docs/week13/evidence/W13-FINAL-07-backend-qa.md)

### QA debt trước Final Verification

| ID/debt | Mức, trạng thái | Chủ trì · đích | Tiêu chí |
| --- | --- | --- | --- |
| QA-DEBT-03.06 · 50 acceptance tạo đơn | Release blocker · BLOCKED | PM và P4, hỗ trợ P1 · 07.02/04 | Chốt adapter 55432 theo runbook. Giữ chính xác 50 identity/kỳ vọng, lock, rollback, idempotency, oracle và cleanup 19 bảng. Dùng observer cho sequence và metadata, ledger tester cho fixture. |
| 03.07 · Final Verification tạo đơn | PENDING | BA/PO/PM và P4 · 07.04 | 03.06 đạt trên cùng ứng viên, hồi quy và Final Verification có hash và phê duyệt riêng. |
| 75 SQL cũ và schema/seed DB trống | BLOCKED | PM và P4 · 07.02/cổng tổng QA | Xác minh guard, target và ACL theo từng suite, chạy đúng nhất quán. Cấp một DB trống cô lập riêng cho schema/seed và đối chiếu dữ liệu. |
| 05.08 · điều chuyển thật | PARTIAL, PostgreSQL BLOCKED | P4, P1 và PM · 07.02 | Duyệt UPDATE cấp đúng một cột ở chi_nhanh cho thao tác khóa hàng, hoặc phương án tương đương được duyệt. Chạy hai endpoint, quyền mới, lock và cleanup. |
| 06.04–06.05 · ghi review và đọc sau ghi | PARTIAL, PostgreSQL BLOCKED | PM duyệt guard và quyền; P4 · tổng QA Backend | INSERT và DELETE trên danh_gia, USAGE sequence với guard được duyệt. 201/409 ra đúng một hàng, SQL oracle khớp GET/menu và cleanup. |
| 06.06 / R1-QA-04 · guest legacy | PARTIAL/OPEN · điều kiện chặn release | P1 và P4 · tổng QA Backend | Audit import, restore và xóa vật lý trên dữ liệu sẽ chuyển. Chặn public UUID nếu xác nhận hoặc chưa loại trừ được đơn member mất liên kết trong phạm vi release. |
| R1-QA-02 · Postman | Đã chạy độc lập · chờ review | P4 và BA/PO · 07.03 | So evidence 18/18 request, 51/51 assertion local QA read. Collection ghi riêng vẫn NOT RUN. |
| R1-E2E-01 · thiết bị | DEFERRED | P2/P3/P4 · 08.07 | Quét QR, xuất QR, polling/âm báo và flow hai app trên thiết bị. |
| Tổng kiểm thử và nghiệm thu Backend ngoài 71 ID | **Cổng trước 07.06** · PENDING | PM, BA/PO và P4 | Fix blocker, chương trình kiểm độc lập cuối cùng, cùng source/hash, kết quả và quyền release riêng. |

## 19. Giai đoạn 7 · Final Verification

**07.04 PARTIAL / BLOCKED phát hành.** Node 20 và 24 cùng 920 PASS, 0 FAIL, 200 SKIP và giữ 1.120 leaf. PostgreSQL QA 55432 đạt 29/75 ca SQL lịch sử. 46 ca employee/shift và 50 ca tạo đơn dừng ở preflight ACL. Observer xác minh cleanup 19/19, `seq_ma_don` 9,true trước/sau, không còn fixture hoặc phiên lạ. R1-QA-02 đã được BA/PO chấp nhận cho Newman đọc. Collection ghi NOT RUN.

Cổng tổng QA độc lập vẫn bắt buộc trước 07.06. Giữ sáu nhiệm vụ tồn đọng 03.06, 03.07, 05.08, 06.04, 06.05 và 06.06. Checkpoint **43/71 (60,56%)**, P4 gốc **20/24**, giai đoạn 07 **0/8 nghiệm thu**. Không mở Round 3. [MASTER Rev8](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV8.md) · [Final Verification và CC–KT](docs/week13/evidence/W13-FINAL-07-final-verification.md) · [Quyền, QA debt và checklist](docs/week13/QA-BACKEND-RELEASE-GATE.md)


## Nghiệm thu từng phần · MASTER Rev9 (14/12/2026)

**49/71 (69,01%)**, P4 gốc **20/24 (83,33%)**, Release Gate **8/9**, B09.8 OPEN. PM yêu cầu nghiệm thu phần đủ điều kiện và commit local. DONE mới: 03.06, 05.08, 06.04–06.06, 07.01. 05/06 CLOSED, 03 còn 03.07. 07.02–05 chưa DONE; LPAD I01 là release blocker, còn metadata constraint/FK B08, quyết định admission/Newman write và hồ sơ QA. Không mở Round 3. 07.06–08 chưa được phép; không push/merge/deploy. [MASTER Rev9](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV9.md) · [Biên bản](docs/week13/evidence/W13-FINAL-07-partial-acceptance.md).


## Checkpoint Rev10 (14/12/2026) — local Backend QA

MASTER 54/71 (76,06%); P4 gốc 20/24; Release Gate 9/9 trong phạm vi local có bảo lưu. DONE thêm 03.07, 07.02–07.05. T01–T07 đã xử lý; xem [MASTER Rev10](docs/week13/N36_MASTER_FINAL_SPRINT_71_REV10.md) và [biên bản](docs/week13/evidence/W13-FINAL-07-release-acceptance.md). Các mốc trước là lịch sử. 07.06–08 chưa được PM cấp phép; không push/merge/deploy, không mở Round 3. SQL/Node24 trước T01 là evidence lịch sử. Migration production và E2E chưa chạy.
