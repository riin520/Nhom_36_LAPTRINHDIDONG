BEGIN;

ALTER TABLE ma_giam_gia
    ADD COLUMN phien_ban_cau_hinh BIGINT NOT NULL DEFAULT 0,
    ADD CONSTRAINT uq_voucher_cn_moc UNIQUE (id, chi_nhanh_id);

CREATE TABLE ma_giam_gia_chi_nhanh (
    ma_giam_gia_id BIGINT NOT NULL,
    chi_nhanh_moc_id BIGINT NOT NULL,
    chi_nhanh_id BIGINT NOT NULL REFERENCES chi_nhanh(id),
    PRIMARY KEY (ma_giam_gia_id, chi_nhanh_id),
    CONSTRAINT fk_voucher_cn_moc FOREIGN KEY (ma_giam_gia_id, chi_nhanh_moc_id)
        REFERENCES ma_giam_gia(id, chi_nhanh_id) ON DELETE CASCADE,
    CONSTRAINT ck_voucher_cn_bo_sung CHECK (chi_nhanh_id <> chi_nhanh_moc_id)
);
CREATE INDEX idx_voucher_cn_bo_sung ON ma_giam_gia_chi_nhanh (chi_nhanh_id);

ALTER TABLE chi_tiet_don_tuy_chon
    ADD COLUMN so_luong_topping SMALLINT NOT NULL DEFAULT 1,
    ADD CONSTRAINT ck_ctdtc_so_luong_topping CHECK (
        so_luong_topping BETWEEN 1 AND 5
        AND (topping_id IS NOT NULL OR so_luong_topping = 1)
    );

COMMIT;
