# Sơ đồ hệ thống cuối kỳ · Nhóm 36

Ngày 28/12/2026. Đối chiếu source tại [8d56305](https://github.com/riin520/Nhom_36_LAPTRINHDIDONG/commit/8d5630551577511dba51f5b35744157c036792c4). Không thay hình checkpoint tuần 9.

| Sơ đồ | File ảnh để chèn báo cáo | Vector để đọc phóng to | Nguồn Graphviz |
| --- | --- | --- | --- |
| Kiến trúc | [PNG](kien-truc.png) | [SVG](kien-truc.svg) | [DOT](kien-truc.dot) |
| Use Case 1 — Khách | [PNG](usecase-khach.png) | [SVG](usecase-khach.svg) | [DOT](usecase-khach.dot) |
| Use Case 2 — Vận hành | [PNG](usecase-van-hanh.png) | [SVG](usecase-van-hanh.svg) | [DOT](usecase-van-hanh.dot) |
| Use Case 3 — Quản trị | [PNG](usecase-quan-tri.png) | [SVG](usecase-quan-tri.svg) | [DOT](usecase-quan-tri.dot) |
| ERD tổng quan (20 bảng, 32 FK) | [PNG](erd-tong-quan.png) | [SVG](erd-tong-quan.svg) | [DOT](erd-tong-quan.dot) |
| ERD thực đơn (8 bảng chính) | [PNG](erd-thuc-don.png) | [SVG](erd-thuc-don.svg) | [DOT](erd-thuc-don.dot) |
| ERD vận hành/khuyến mãi (6 bảng chính) | [PNG](erd-van-hanh.png) | [SVG](erd-van-hanh.svg) | [DOT](erd-van-hanh.dot) |
| ERD giao dịch/lịch sử (6 bảng chính) | [PNG](erd-giao-dich.png) | [SVG](erd-giao-dich.svg) | [DOT](erd-giao-dich.dot) |

ERD tổng quan chỉ hiển thị PK/FK và cột trọng yếu; ba ERD chi tiết hiển thị toàn bộ cột. Mũi tên FK hướng từ bảng con đến bảng được tham chiếu, không phải hướng luồng nghiệp vụ. Nét đứt thể hiện FK có thể NULL. Bảng nhạt ngoài cụm là bảng tham chiếu, không phải bảng bổ sung. Cột và ràng buộc chi tiết xem [database.md](../../database.md) và [schema.sql](../../../backend/db/schema.sql).

Use case biểu diễn tác nhân bằng stereotype «actor», phạm vi bằng khung hệ thống, ellipse là mục tiêu nghiệp vụ. Guest không phải vai trò lưu trong DB; thành viên thừa hưởng luồng gọi món. Chi nhánh quản lý được kiểm ở Backend. Xem [đặc tả](../../use-case.md).

## Gắn vào báo cáo 0.1

- Hình 1.1: kiến trúc.
- Hình 2.1a–c: ba Use Case (tách hình để đọc rõ).
- Hình 3.1: ERD tổng quan, có thể thêm Hình 3.2a–c nếu cần đọc chi tiết khóa/cột; ưu tiên trang ngang hoặc phụ lục, giữ yêu cầu số trang.
- Hình 5.x, 6.1, 8.1: ảnh thực tế app, deployment/verify APK và Contributors, không dựng ảnh giả. Xem [checklist bằng chứng](../QA-RELEASE.md#4-bằng-chứng-cần-chụp-bổ-sung-cho-báo-cáo).

Có thể render lại file DOT bằng Graphviz: `dot -Tsvg ten-so-do.dot -o ten-so-do.svg` hoặc `dot -Tpng -Gdpi=150 ten-so-do.dot -o ten-so-do.png`.
