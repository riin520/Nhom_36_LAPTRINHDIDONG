# Bàn giao P2/P3 · Final Backend Completion

## P2 · Voucher và báo giá thực đơn

`GET /api/ma-giam-gia` dùng JWT đã có. Chủ chuỗi xem toàn bộ. Quản lý xem mã toàn chuỗi và mã chứa chi nhánh hiện hành, kể cả mã hết lượt, hết hạn, chưa hiệu lực hoặc tắt. Ba route ghi vẫn yêu cầu chủ chuỗi. Không lấy chi nhánh từ bộ lọc UI để xác lập quyền.

Ví dụ request POST voucher.

```json
{
  "ma": "N36HAICN",
  "loai_giam": "SO_TIEN",
  "gia_tri": 20000,
  "don_toi_thieu": 100000,
  "giam_toi_da": null,
  "tu_luc": "2026-12-23T00:00:00Z",
  "den_luc": "2027-01-10T00:00:00Z",
  "so_luot_toi_da": 50,
  "pham_vi": "CHI_NHANH",
  "chi_nhanh_ids": [1, 3],
  "dang_bat": true
}
```

Response 201 và các response danh sách/cập nhật giữ các trường cũ và thêm `pham_vi: "CHI_NHANH"`, `chi_nhanh_ids: [1, 3]`. `chi_nhanh_id: 1` là ID mốc tương thích. P2 hiển thị phạm vi theo hai trường mới. Client cũ chỉ nhìn thấy chi nhánh mốc khi gặp mã nhiều chi nhánh. Cho đến khi P2 nâng cấp, tắt tính năng tạo mã nhiều chi nhánh trong quy trình vận hành UI cũ. Với `TOAN_CHUOI` không truyền `chi_nhanh_ids` trong request. Response có `chi_nhanh_ids: []` và `chi_nhanh_id: null`.

PUT gửi đủ cấu hình, bỏ `ma`, `da_dung` và `dang_bat`. Dùng `PATCH /api/ma-giam-gia/:id/bat-tat` cho cờ bật. Xử lý `409 MA_DANG_AP_DUNG` bằng cách báo cần tắt mã trước khi sửa. `409 SO_LUOT_NHO_HON_DA_DUNG` báo mức lượt mới quá thấp. Giữ lịch sử và lượt đã sử dụng. `404 CHI_NHANH_KHONG_TON_TAI` và `409 DU_LIEU_DA_TON_TAI` vẫn áp dụng.

Khi tạo món gốc và giá cùng lúc, gửi `POST /api/mon` với body như sau.

```json
{
  "nhom_mon_id": 1,
  "ten": "Cà phê sữa",
  "cau_hinh_gia": {
    "pham_vi": "CHI_NHANH",
    "chi_nhanh_ids": [1, 3],
    "gia_mac_dinh": 35000,
    "gia_ngoai_le": [{"chi_nhanh_id": 3, "gia_co_ban": 39000}]
  }
}
```

Cùng object `cau_hinh_gia` là body trực tiếp của `PUT /api/mon/:id/gia-chi-nhanh`. POST hợp lệ trả món và `gia_chi_nhanh`. PUT trả `mon_id` và `gia_chi_nhanh`. Mỗi dòng gồm `mon_id`, `chi_nhanh_id`, `gia_co_ban`, `het_hang`. Chọn `TOAN_CHUOI` thì bỏ `chi_nhanh_ids`. 400 cho input/giá/ngoại lệ sai, 404 cho món, nhóm hoặc chi nhánh thiếu, 403 khi sai quyền. PUT giá riêng và PATCH hết hàng tiếp tục dùng như hiện hành.

## P3 · Topping, báo giá và tạo đơn

Đối với một dòng món, chọn dạng `topping: [{"id":4,"so_luong":2}]` hoặc dạng cũ `topping_id: [4]`. Chỉ gửi topping được chọn. Backend kiểm số phần 1–5 rồi tính mỗi phần theo đơn giá thực. Dùng cùng giỏ ở `POST /api/ma-giam-gia/kiem-tra`, `POST /api/don-hang/tam-tinh` và `POST /api/don-hang`. Trùng ID, số lượng sai và gửi hai dạng trả `400 TOPPING_KHONG_HOP_LE`. Response chi tiết đơn và báo giá giữ `gia` của một phần, bổ sung `so_luong`.

Lấy toàn bộ `bao_gia_du_kien` từ response `tam-tinh` sau khi khách chốt lựa chọn và voucher. Gửi object đó trong request tạo đơn cùng UUID của ý định và payload đang xác nhận. Backend tính số tiền thực rồi so tổng, giảm và thực trả. Khi `409 BAO_GIA_DA_THAY_DOI`, tải báo giá mới và yêu cầu khách xác nhận lại trước khi gửi tiếp. Khi request trước chưa rõ kết quả, giữ chính xác UUID, giỏ và principal để replay. Trường giá dự kiến không thay đổi danh tính của intent và đơn đã commit vẫn replay số tiền đã lưu. Với thay đổi ý định giỏ hoặc chủ thể, tạo UUID mới. Client cũ có thể bỏ trường báo giá dự kiến.

Kiểm voucher công khai vẫn trả `200 hop_le=false` khi mã không dùng được. Quote/create có thể trả 400 với mã lỗi nghiệp vụ tương ứng nếu mã hết lượt, hết hạn, tắt hoặc sai phạm vi. UI phân nhánh theo status/code và hiển thị `message` tiếng Việt UTF-8. Không sử dụng nguyên văn message để điều khiển logic.

## Triển khai theo thứ tự

1. PM kiểm tra DEFAULT của `don_hang.ma_don` trên Supabase. Migration T01 hiện diện trong source. Chỉ áp T01 nếu môi trường chưa có DEFAULT dùng `format` cùng `seq_ma_don`. Giữ nguyên sequence và mã đơn lịch sử.
2. PM duyệt backup và áp `20261223-voucher-scope-topping.sql` trước Backend mới. Kiểm 20 bảng, FK và giá trị mặc định `so_luong_topping=1`. Không chạy seed lại.
3. Kiểm smoke health, check voucher, quote, tạo đơn trên QA. PM triển khai Backend sau nghiệm thu rồi cập nhật P2/P3. Nếu tạm dùng Backend cũ, nó chỉ áp được chi nhánh mốc của mã nhiều chi nhánh. Chưa bật sử dụng phạm vi mới cho đến khi chốt khả năng triển khai.
4. Kết quả cục bộ không xác nhận trạng thái Supabase. PM thực hiện xác minh T01 và migration production trong cửa sổ triển khai.

## Checklist quyền bảng voucher mới trên Supabase

PM thực hiện các bước này trong cửa sổ triển khai đã duyệt, sau migration và trước khi chuyển Backend sang ứng viên mới.

1. Xác nhận kết nối đi qua cùng pooler Session mode và cùng role PostgreSQL mà Backend dùng. Dùng `current_user` để nhận diện role hiệu lực. Chạy `to_regclass` để xác nhận `public.ma_giam_gia_chi_nhanh` đã tồn tại. Không ghi chuỗi kết nối hoặc thông tin đăng nhập vào evidence.
2. Kiểm tra riêng từng quyền hiệu lực của Backend bằng SQL đọc bên dưới. `USAGE` trên `public` và `SELECT`, `INSERT`, `DELETE` trên bảng phải có. Backend đọc phạm vi, thêm chi nhánh bổ sung và thay thế tập cũ trong transaction. Luồng này không cần `UPDATE`, `TRUNCATE`, quyền cấp lại hay DDL trên bảng mới. Nếu thiếu quyền, PM duyệt cấu hình đúng role Backend và chạy lại kiểm tra. [PostgreSQL 15 · Hàm kiểm tra quyền](https://www.postgresql.org/docs/15/functions-info.html)
3. Kiểm tra quyền cấp mặc định và quyền hiệu lực của `PUBLIC`, `anon`, `authenticated`, gồm quyền theo cột. Hai ứng dụng dùng Express cho voucher nên không cần truy cập trực tiếp bảng phạm vi qua Supabase Data API. Nếu schema được Data API công bố, xác minh RLS và chính sách phù hợp, cũng như quyền thực tế của role Backend khi áp dụng RLS. [Supabase · Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
4. Ghi lại tên role, ma trận quyền và kết quả đọc bằng chính role Backend. Kiểm tra quy trình tạo và đổi phạm vi trên môi trường QA hoặc staging đã được phê duyệt. Hoãn đưa Backend mới vào phục vụ nếu role Backend không truy cập được dữ liệu cần thiết hoặc role client có quyền trực tiếp ngoài dự kiến. Smoke PostgreSQL đã migrate trong gói evidence dùng role QA, nên bước xác minh Supabase vẫn thuộc PM.

Chạy câu kiểm tra đầu tiên trước. Khi bảng tồn tại, đối chiếu quyền riêng lẻ bằng truy vấn thứ hai.

```sql
SELECT current_database(), current_user,
       to_regclass('public.ma_giam_gia_chi_nhanh') AS bang_pham_vi;

SELECT has_schema_privilege(current_user, 'public', 'USAGE') AS schema_usage,
       has_table_privilege(current_user, 'public.ma_giam_gia_chi_nhanh', 'SELECT') AS doc,
       has_table_privilege(current_user, 'public.ma_giam_gia_chi_nhanh', 'INSERT') AS them,
       has_table_privilege(current_user, 'public.ma_giam_gia_chi_nhanh', 'DELETE') AS xoa,
       row_security_active('public.ma_giam_gia_chi_nhanh') AS rls_ap_dung_cho_role;
```

[Hợp đồng API hiện hành](../api-contract.md#20-final-backend-completion--be-01-đến-be-06)
