const { truyVan } = require('../db');
const AppError = require('../utils/AppError');

const SQL_CHI_NHANH = `SELECT id, ten, dia_chi, quan, sdt,
            split_part(gio_mo::text, '.', 1) AS gio_mo,
            split_part(gio_dong::text, '.', 1) AS gio_dong,
            dang_hoat_dong
       FROM chi_nhanh`;

async function danhSach(req, res) {
  const { vai_tro, chi_nhanh_id } = req.nguoiDung;
  if (vai_tro === 'CHU_CHUOI') {
    const { rows } = await truyVan(`${SQL_CHI_NHANH} ORDER BY id ASC`);
    return res.json(rows);
  }

  if (!Number.isSafeInteger(chi_nhanh_id) || chi_nhanh_id < 1) {
    throw new AppError(403, 'FORBIDDEN', 'Quan ly chua duoc gan chi nhanh hop le');
  }

  const { rows } = await truyVan(`${SQL_CHI_NHANH} WHERE id = $1 ORDER BY id ASC`, [chi_nhanh_id]);
  res.json(rows);
}

module.exports = { danhSach };
