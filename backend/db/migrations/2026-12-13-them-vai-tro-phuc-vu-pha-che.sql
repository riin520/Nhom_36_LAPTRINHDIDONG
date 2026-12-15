-- Them 2 vai tro nhan vien: PHUC_VU (phuc vu) va PHA_CHE (pha che).
-- Chay MOT LAN tren CSDL da co du lieu (khong xoa du lieu):
--   cd backend
--   node scripts/run-sql.js db/migrations/2026-12-13-them-vai-tro-phuc-vu-pha-che.sql
-- CSDL moi (npm run db:reset) da co san thay doi nay trong db/schema.sql.
-- Chay lai nhieu lan van an toan.

BEGIN;

ALTER TABLE nguoi_dung DROP CONSTRAINT IF EXISTS ck_nguoi_dung_vai_tro;
ALTER TABLE nguoi_dung
  ADD CONSTRAINT ck_nguoi_dung_vai_tro
  CHECK (vai_tro IN ('CHU_CHUOI', 'QUAN_LY', 'PHUC_VU', 'PHA_CHE', 'KHACH'));

-- QUAN_LY, PHUC_VU, PHA_CHE bat buoc gan 1 chi nhanh.
ALTER TABLE nguoi_dung DROP CONSTRAINT IF EXISTS ck_nguoi_dung_quan_ly_co_chi_nhanh;
ALTER TABLE nguoi_dung DROP CONSTRAINT IF EXISTS ck_nguoi_dung_nhan_vien_co_chi_nhanh;
ALTER TABLE nguoi_dung
  ADD CONSTRAINT ck_nguoi_dung_nhan_vien_co_chi_nhanh
  CHECK (vai_tro NOT IN ('QUAN_LY', 'PHUC_VU', 'PHA_CHE') OR chi_nhanh_id IS NOT NULL);

COMMIT;
