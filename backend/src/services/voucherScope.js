const CHI_NHANH_BO_SUNG = `ARRAY(
  SELECT cn.chi_nhanh_id::text FROM ma_giam_gia_chi_nhanh cn
   WHERE cn.ma_giam_gia_id = ma_giam_gia.id
   ORDER BY cn.chi_nhanh_id
) AS chi_nhanh_bo_sung`;

const AP_DUNG_CHI_NHANH = `(ma_giam_gia.chi_nhanh_id IS NULL OR ma_giam_gia.chi_nhanh_id = $1
  OR EXISTS (SELECT 1 FROM ma_giam_gia_chi_nhanh cn
              WHERE cn.ma_giam_gia_id = ma_giam_gia.id AND cn.chi_nhanh_id = $1))`;

module.exports = { CHI_NHANH_BO_SUNG, AP_DUNG_CHI_NHANH };
