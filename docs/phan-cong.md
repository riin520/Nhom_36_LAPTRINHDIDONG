# Phân công công việc nhóm

**Môn:** INT4211 — Lập trình trên các thiết bị di động · **Mã nhóm:** `<MA_NHOM>`
**Đề tài:** Hệ thống quản lý chuỗi quán cà phê – trà sữa (3–10 chi nhánh TP.HCM)
**Thời gian:** tuần 8 → tuần 15 (8 tuần) · **Bảo vệ:** tuần 15

| Mã | Họ và tên | MSSV | Vai trò chính |
|----|-----------|------|---------------|
| SV1 | `<TÊN>` | `<MSSV>` | Backend API + bảo mật + deploy Render |
| SV2 | `<TÊN>` | `<MSSV>` | CSDL + nghiệp vụ transaction + tính tiền phía server |
| SV3 | `<TÊN>` | `<MSSV>` | App Admin Android (Java + XML + Retrofit) |
| SV4 | `<TÊN>` | `<MSSV>` | App Client Flutter (Dart) |

---

## 1. Phân công theo module

Khối lượng = % của tổng đồ án mà module đó chiếm. Người "chính" nhận toàn bộ khối lượng của module; người "hỗ trợ" review, test, sửa lỗi tích hợp nhưng không tính % để tránh trùng lặp.

| # | Module / chức năng | Chính | Hỗ trợ | Khối lượng |
|---|--------------------|:-----:|:------:|:----------:|
| 1 | Phân tích yêu cầu: use case, đặc tả, `api.md` | SV2 | SV1 | 7% |
| 2 | CSDL: schema 19 bảng, khoá ngoại, index, seed | SV2 | SV1 | 8% |
| 3 | Backend: đăng nhập/đăng ký, JWT, bcrypt, phân quyền 3 vai trò, middleware chặn QUAN_LY khác chi nhánh | SV1 | SV2 | 10% |
| 4 | Backend: **engine tính tiền**, transaction tạo đơn, mã giảm giá, state machine đơn hàng | SV2 | SV1 | 12% |
| 5 | Backend: mở ca – chốt ca – chênh lệch, 3 báo cáo (doanh thu, top 10, giờ cao điểm) | SV1 | SV2 | 7% |
| 6 | Backend: khuyến mãi, nhân viên, đánh giá, điểm tích luỹ | SV1 | SV2 | 5% |
| 7 | Deploy Render, biến môi trường, bảo mật, `README.md`, `api.md` bản cuối | SV1 | SV3, SV4 | 5% |
| 8 | App Admin Android: 10 màn hình, Retrofit, polling đơn + âm báo | SV3 | SV1 | 22% |
| 9 | App Client Flutter: 11 màn hình, quét QR, giỏ hàng, theo dõi đơn | SV4 | SV1 | 22% |
| 10 | Kiểm thử liên thông, seed dữ liệu demo, video, tổng hợp báo cáo | SV3 | Cả nhóm | 2% |
| | **TỔNG** | | | **100%** |

### Tổng hợp tỷ lệ đóng góp

| Thành viên | Module chính | Tỷ lệ |
|-----------|--------------|:-----:|
| SV1 | 3 (10%) + 5 (7%) + 6 (5%) + 7 (5%) | **27%** |
| SV2 | 1 (7%) + 2 (8%) + 4 (12%) | **27%** |
| SV3 | 8 (22%) + 10 (2%) | **24%** |
| SV4 | 9 (22%) | **22%** |
| | | **100%** |

---

## 2. Kế hoạch theo tuần

| Tuần | SV1 — Backend | SV2 — CSDL & tính tiền | SV3 — App Admin | SV4 — App Client | Mốc |
|:----:|---------------|------------------------|-----------------|------------------|-----|
| **8** | Tạo repo GitHub, `.gitignore` (.env) **ngay commit đầu**, skeleton Express, `GET /health`, khung `README.md` | `schema.sql` v1 (19 bảng), `seed.sql` 3 chi nhánh + 20 món, chạy trên Supabase | Dựng project Java + Retrofit, cấu trúc package, màn Đăng nhập (UI + validate) | Dựng project Flutter, cấu trúc thư mục, theme, màn Thực đơn gọi mock JSON | — |
| **9** | `api.md` v1 (32 endpoint + mã lỗi), middleware verify JWT + phân quyền | Chốt ERD + use case, index, rà ràng buộc CHECK; bổ sung seed dữ liệu demo | Đăng nhập gọi API thật, lưu JWT vào `SharedPreferences`, màn Danh sách món | Quét QR bằng `mobile_scanner`, màn Thực đơn theo đúng chi nhánh | **CHỐT PHÂN TÍCH** — ký `use-case.md` + `database.md` + `api.md` |
| **10** | API auth (bcrypt + JWT), API thực đơn public, chuẩn hoá format lỗi `{error:{code,message}}` | Hàm tính tiền thuần + 10 unit test; transaction tạo đơn (`BEGIN` / `FOR UPDATE` / `ROLLBACK`) | Màn quản lý món, sửa giá + bật/tắt hết hàng theo chi nhánh | Tuỳ chọn món (size / đường / đá / topping), giá tự cập nhật từ server | — |
| **11** | **Deploy Render**, CORS, biến môi trường, Postman 3 API chạy trên production | API `POST /don-hang` chạy thật, API mở ca | Màn danh sách đơn + polling 3 giây, màn chi tiết đơn | Giỏ hàng + đặt đơn gọi API thật, màn mã đơn | **Deploy + ≥3 API thật + ≥2 màn hình/app** |
| **12** | API `PATCH` trạng thái đơn, API bàn + sinh mã QR | API chốt ca + chênh lệch; báo cáo doanh thu SQL | Đổi trạng thái đơn + âm báo + badge; quản lý bàn + hiển thị QR | Theo dõi trạng thái 5 giây/lần; đăng ký/đăng nhập; lịch sử đơn | — |
| **13** | API khuyến mãi + nhân viên, fix lỗi tích hợp | Top 10 món, giờ cao điểm, API đánh giá; kiểm thử transaction | Màn mở ca / chốt ca, báo cáo doanh thu dạng biểu đồ | Nhập mã giảm giá, đánh giá sao, màn điểm tích luỹ | **2 app gọi API thật, demo luồng chính** |
| **14** | Hardening: rate limit login, validate đầu vào, `README` + `api.md` final | Seed demo 30 đơn/2 tuần, tài khoản test, rà số liệu báo cáo | Hoàn thiện UI, test máy thật, quay video phần Admin | Hoàn thiện UI, test máy thật, quay video phần Client | Báo cáo bản nháp + video draft |
| **15** | Tổng duyệt báo cáo, chuẩn bị demo backend, phương án dự phòng Render | Kịch bản demo + bảng số liệu minh hoạ | Cài app Admin sẵn trên máy demo, QR in sẵn | App Client sẵn trên máy demo | **BẢO VỆ** |

---

## 3. Danh sách đầu việc commit (mỗi người ≥ 15 commit, rải đều 8 tuần)

Quy ước: mỗi dòng = **1 commit có ý nghĩa**, không gộp nhiều việc vào một commit và không tách một việc thành nhiều commit rỗng.

### SV1 — Backend API + bảo mật + deploy (15 commit)

| # | Tuần | Commit dự kiến |
|---|:----:|----------------|
| 1 | 8 | `chore(repo): khởi tạo be/ và .gitignore cho .env, node_modules` |
| 2 | 8 | `feat(health): thêm GET /health kiểm tra kết nối Supabase` |
| 3 | 9 | `docs(api): đặc tả 32 endpoint và bảng mã lỗi` |
| 4 | 9 | `feat(auth): middleware verify JWT và phân quyền theo vai_tro` |
| 5 | 10 | `feat(auth): API đăng nhập/đăng ký dùng bcrypt và JWT` |
| 6 | 10 | `feat(menu): API thực đơn public theo chi nhánh` |
| 7 | 10 | `refactor(error): chuẩn hoá phản hồi lỗi {error:{code,message}}` |
| 8 | 11 | `chore(deploy): cấu hình Render, pool Supabase cổng 6543 + ssl` |
| 9 | 11 | `feat(menu): CRUD nhóm món, món và cấu hình giá theo chi nhánh` |
| 10 | 12 | `feat(don-hang): PATCH trạng thái đơn kèm kiểm tra transition hợp lệ` |
| 11 | 12 | `feat(ban): API bàn và sinh mã QR ngẫu nhiên` |
| 12 | 13 | `feat(khuyen-mai): CRUD mã giảm giá, kiểm tra hạn và lượt dùng` |
| 13 | 13 | `feat(nhan-vien): thêm, khoá nhân viên và phân quyền` |
| 14 | 14 | `fix(security): giới hạn tần suất đăng nhập, chặn QUAN_LY đọc chi nhánh khác` |
| 15 | 14 | `docs(readme): hướng dẫn cài đặt, biến môi trường và api.md final` |

### SV2 — CSDL + tính tiền + transaction (15 commit)

| # | Tuần | Commit dự kiến |
|---|:----:|----------------|
| 1 | 8 | `feat(db): schema.sql 19 bảng, 30 khoá ngoại` |
| 2 | 8 | `feat(db): seed 3 chi nhánh, 5 nhóm món, 20 món, 2 tài khoản/chi nhánh` |
| 3 | 9 | `feat(db): index tra cứu đơn hàng và partial unique index ca đang mở` |
| 4 | 9 | `fix(db): siết ràng buộc vai_tro và chi_nhanh sau buổi chốt phân tích` |
| 5 | 10 | `feat(pricing): hàm tính tiền thuần và 10 unit test` |
| 6 | 10 | `feat(don-hang): transaction tạo đơn với FOR UPDATE và ROLLBACK` |
| 7 | 10 | `feat(pricing): kiểm tra tuỳ chọn và topping thuộc đúng món` |
| 8 | 11 | `feat(ca-lam): API mở ca, ràng buộc một ca mở mỗi chi nhánh` |
| 9 | 11 | `feat(ca-lam): API chốt ca và tính tiền chênh lệch` |
| 10 | 12 | `feat(bao-cao): doanh thu theo ngày, tuần, chi nhánh` |
| 11 | 12 | `feat(bao-cao): top 10 món bán chạy và giờ cao điểm` |
| 12 | 13 | `feat(danh-gia): API đánh giá, chặn đánh giá trùng và đơn chưa hoàn tất` |
| 13 | 13 | `fix(don-hang): cộng điểm và ghi don_hang_log trong cùng transaction` |
| 14 | 14 | `chore(seed): dữ liệu demo 30 đơn trong 2 tuần và tài khoản test` |
| 15 | 14 | `test(api): Postman 10 case tính tiền và phân quyền` |

### SV3 — App Admin Android (15 commit)

| # | Tuần | Commit dự kiến |
|---|:----:|----------------|
| 1 | 8 | `chore(admin): dựng project Java, Retrofit và cấu trúc package` |
| 2 | 8 | `feat(login): màn đăng nhập XML kèm validate số điện thoại` |
| 3 | 9 | `feat(login): gọi API thật và lưu JWT vào SharedPreferences` |
| 4 | 9 | `feat(menu): RecyclerView danh sách món theo nhóm` |
| 5 | 10 | `feat(menu): sửa giá và bật/tắt hết hàng theo chi nhánh` |
| 6 | 10 | `feat(don-hang): màn danh sách đơn kèm pull-to-refresh` |
| 7 | 11 | `feat(don-hang): polling 3 giây và phát hiện đơn mới` |
| 8 | 11 | `feat(don-hang): âm báo đơn mới bằng raw resource và badge` |
| 9 | 12 | `feat(don-hang): đổi trạng thái và huỷ đơn kèm lý do` |
| 10 | 12 | `feat(ban): danh sách bàn và hiển thị mã QR` |
| 11 | 13 | `feat(ca-lam): màn mở ca, chốt ca và hiển thị chênh lệch` |
| 12 | 13 | `feat(bao-cao): doanh thu và top món dạng biểu đồ cột` |
| 13 | 14 | `feat(nhan-vien): danh sách, thêm và khoá nhân viên` |
| 14 | 14 | `fix(ui): xử lý mất mạng, trạng thái rỗng và loading` |
| 15 | 14 | `chore(demo): cài app lên máy thật và quay video phần Admin` |

### SV4 — App Client Flutter (15 commit)

| # | Tuần | Commit dự kiến |
|---|:----:|----------------|
| 1 | 8 | `chore(client): dựng project Flutter, cấu trúc thư mục và theme` |
| 2 | 8 | `feat(menu): màn thực đơn gọi API và tab theo nhóm món` |
| 3 | 9 | `feat(qr): quét mã QR bằng mobile_scanner, mở đúng bàn và chi nhánh` |
| 4 | 9 | `feat(menu): tìm món và hiển thị giá theo chi nhánh` |
| 5 | 10 | `feat(tuy-chon): bottom sheet chọn size, đường, đá, topping` |
| 6 | 10 | `feat(gio-hang): giỏ hàng, sửa số lượng và quản lý state` |
| 7 | 11 | `feat(don-hang): đặt đơn gọi API thật và màn xác nhận mã đơn` |
| 8 | 11 | `feat(don-hang): theo dõi trạng thái đơn, cập nhật 5 giây/lần` |
| 9 | 12 | `feat(auth): đăng ký, đăng nhập và lưu token` |
| 10 | 12 | `feat(don-hang): lịch sử đơn và màn chi tiết đơn` |
| 11 | 13 | `feat(khuyen-mai): nhập mã giảm giá và hiển thị số tiền được giảm` |
| 12 | 13 | `feat(danh-gia): đánh giá 1-5 sao kèm nhận xét sau khi đơn hoàn tất` |
| 13 | 13 | `feat(diem): màn điểm tích luỹ và số dư điểm` |
| 14 | 14 | `fix(ui): responsive, xử lý lỗi mạng, skeleton loading` |
| 15 | 14 | `chore(demo): build APK và quay video phần Client` |

---

## 4. Phần việc chung

| Hạng mục | Người chịu trách nhiệm | Người hỗ trợ | Hạn chót |
|----------|------------------------|--------------|:--------:|
| Chương 1 — Giới thiệu, mục tiêu, phạm vi không làm | SV1 | SV2 | Tuần 10 |
| Chương 2 — Phân tích yêu cầu (use case + đặc tả) | SV4 | SV2 | Tuần 9 |
| Chương 3 — Thiết kế CSDL (ERD, bảng, ràng buộc) | SV2 | SV1 | Tuần 10 |
| Chương 4 — Thiết kế & cài đặt Backend (API, JWT, tính tiền, transaction, deploy) | SV1 | SV2 | Tuần 12 |
| Chương 5 — App Admin Android | SV3 | SV1 | Tuần 13 |
| Chương 6 — App Client Flutter | SV4 | SV1 | Tuần 13 |
| Chương 7 — Kiểm thử, kết quả đạt được, hạn chế | SV2 | Cả nhóm | Tuần 14 |
| Chương 8 — Kết luận và hướng phát triển | SV3 | Cả nhóm | Tuần 14 |
| Định dạng, mục lục, bìa, tổng duyệt | SV1 | — | Tuần 15 |
| `api.md` | SV1 chủ trì | SV3, SV4 review khi dùng | Tuần 9, cập nhật tuần 14 |
| `README.md` (cài đặt, biến môi trường, tài khoản test) | SV1 | SV2 | Tuần 14 |
| Video demo (kịch bản + quay + dựng + thuyết minh) | SV3 dựng, mỗi người quay phần mình | SV2 viết kịch bản | Tuần 14 |
| Tài khoản thử nghiệm (3 vai trò × 3 chi nhánh) | SV2 tạo trong seed | SV1 đảm bảo không commit mật khẩu thật | Tuần 11 |
| Dữ liệu demo (30 đơn/2 tuần để báo cáo có số) | SV2 | SV1 | Tuần 14 |
| Slide bảo vệ | SV3 | Cả nhóm | Tuần 15 |

**Kịch bản video demo (thống nhất trước khi quay):**
1. Khách quét QR tại bàn → chọn 2 món + topping → áp mã `GIAM10` → đặt đơn.
2. App Admin nhận đơn, **có âm báo** → Chờ pha → Đang pha → Hoàn tất.
3. Khách thấy trạng thái đổi → đánh giá 5 sao.
4. Admin chốt ca → hiện doanh thu, tiền mặt, chuyển khoản, chênh lệch.
5. Mở Postman: gửi request tạo đơn **có sửa giá** → chứng minh số tiền không đổi.

---

## 5. Quy ước làm việc nhóm

### 5.1. Git & GitHub

- Mỗi thành viên dùng **tài khoản GitHub riêng**, đặt đúng `user.name` / `user.email` trong `git config` (không commit bằng tài khoản của người khác).
- `main` được **bảo vệ**: không push trực tiếp, chỉ merge qua Pull Request và phải có 1 người review.
- **Đặt tên nhánh:** `<loại>/<sv>-<nội-dung-ngắn>`
  - `feat/sv3-admin-login`
  - `fix/sv2-tinh-tien-lam-tron`
  - `db/sv2-index-don-hang`
  - `docs/sv1-api-contract`
  - `chore/sv4-cau-truc-flutter`
- Mỗi PR ≤ 400 dòng thay đổi, mô tả gồm: *làm gì / ảnh hưởng gì / test thế nào*. Merge xong **xoá nhánh**.
- `.env` phải nằm trong `.gitignore` **ngay từ commit đầu tiên**. Chỉ commit `.env.example` với giá trị rỗng:

```
# .gitignore
node_modules/
.env
.env.*
!.env.example
*.log
build/
.gradle/
local.properties
```

- Không commit: `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_SERVICE_KEY`, mật khẩu thật, file `.apk` build ra, thư mục `build/`.

### 5.2. Mẫu thông điệp commit

```
<loại>(<phạm vi>): <việc đã làm, thể mệnh lệnh, ≤ 72 ký tự>

[tuỳ chọn] Vì sao phải sửa, ảnh hưởng tới phần nào.
```

`loại` ∈ `feat` (thêm chức năng) · `fix` (sửa lỗi) · `db` (schema/seed) · `refactor` · `docs` · `test` · `chore`.

| Đúng | Sai (bị trừ điểm) |
|------|-------------------|
| `feat(don-hang): tính tiền phía server, bỏ qua giá client gửi` | `update` |
| `fix(ca-lam): chốt ca không cộng đơn đã huỷ` | `fix bug` |
| `db: thêm partial unique index cho ca đang mở` | `aaa` |
| `docs(api): bổ sung mã lỗi MA_HET_LUOT` | `commit lần 3` |

Nếu một commit sửa nhiều việc không liên quan → tách ra. Nếu chưa biết đặt tên → commit đó đang làm quá nhiều việc.

### 5.3. Nhịp làm việc

| Hoạt động | Thời điểm |
|-----------|-----------|
| Họp nhóm 30 phút (chốt việc tuần) | Tối Chủ nhật |
| Cập nhật tiến độ + chặn vướng lên nhóm chat | Mỗi thứ Tư |
| Review chéo PR | Trong 24 giờ kể từ khi mở PR |
| Kiểm tra commit của từng người | Cuối mỗi tuần (`git shortlog -sn --all`) |

**Điều kiện hoàn thành mỗi tuần:** mỗi người có ≥ 2 commit có ý nghĩa, không ai bị chặn quá 1 ngày mà không báo nhóm.

### 5.4. Kiểm tra trước khi nộp

```bash
git shortlog -sn            # mỗi người >= 15 commit
git log --author="<email>" --pretty=format:"%ad %s" --date=short   # commit rải đều 8 tuần
git ls-files | findstr /i "\.env"     # phải rỗng
```

Nếu số commit dồn vào tuần 14–15 (hơn 6 commit/tuần) thì bị coi là làm muộn, dù tổng đủ 15.

---

## 6. Cam kết và chữ ký

Chúng tôi đã đọc, thống nhất bảng phân công trên và cam kết hoàn thành đúng tiến độ, đúng phần việc được giao.

| Mã | Họ và tên | Vai trò | Tỷ lệ | Cam kết | Chữ ký |
|----|-----------|---------|:-----:|:-------:|--------|
| SV1 | ...................... | Backend API + bảo mật + deploy | 27% | ☐ | ...................... |
| SV2 | ...................... | CSDL + tính tiền + transaction | 27% | ☐ | ...................... |
| SV3 | ...................... | App Admin Android (+ tổng hợp báo cáo, video) | 24% | ☐ | ...................... |
| SV4 | ...................... | App Client Flutter (+ chương Phân tích) | 22% | ☐ | ...................... |

**Nhóm trưởng:** ............................................  **Ngày:** ...... / ...... / 2026
