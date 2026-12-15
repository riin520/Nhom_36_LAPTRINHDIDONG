const { pool } = require('../db');
const AppError = require('../utils/AppError');
const { soNguyenDuong } = require('../utils/ngay');
const { thuocMotChiNhanh } = require('../utils/vaiTro');

const GIO_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const SDT_RE = /^0[0-9]{9,10}$/;

const CAU_CHON = `
  SELECT id, ten, dia_chi, quan, sdt,
         to_char(gio_mo, 'HH24:MI') AS gio_mo,
         to_char(gio_dong, 'HH24:MI') AS gio_dong,
         dang_hoat_dong, tao_luc
    FROM chi_nhanh`;

function docChuoi(value, ten, toiDa) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, 'VALIDATION', `${ten} khong duoc de trong`);
  }
  const s = value.trim();
  if (s.length > toiDa) throw new AppError(400, 'VALIDATION', `${ten} toi da ${toiDa} ky tu`);
  return s;
}

/**
 * Kiem tra body sua chi nhanh. Ham thuan.
 */
function chuanHoaChiNhanh(body) {
  const b = body || {};
  const ten = docChuoi(b.ten, 'ten', 100);
  const diaChi = docChuoi(b.dia_chi, 'dia_chi', 255);
  const quan = docChuoi(b.quan, 'quan', 50);

  let sdt = null;
  if (b.sdt !== undefined && b.sdt !== null && b.sdt !== '') {
    if (typeof b.sdt !== 'string' || !SDT_RE.test(b.sdt)) {
      throw new AppError(400, 'VALIDATION', 'sdt khong hop le');
    }
    sdt = b.sdt;
  }

  if (typeof b.gio_mo !== 'string' || !GIO_RE.test(b.gio_mo)) {
    throw new AppError(400, 'VALIDATION', 'gio_mo phai co dang HH:MM');
  }
  if (typeof b.gio_dong !== 'string' || !GIO_RE.test(b.gio_dong)) {
    throw new AppError(400, 'VALIDATION', 'gio_dong phai co dang HH:MM');
  }
  if (b.gio_dong <= b.gio_mo) {
    throw new AppError(400, 'VALIDATION', 'gio_dong phai sau gio_mo');
  }
  if (b.dang_hoat_dong !== undefined && typeof b.dang_hoat_dong !== 'boolean') {
    throw new AppError(400, 'VALIDATION', 'dang_hoat_dong phai la true/false');
  }

  return {
    ten, dia_chi: diaChi, quan, sdt,
    gio_mo: b.gio_mo, gio_dong: b.gio_dong,
    dang_hoat_dong: b.dang_hoat_dong,
  };
}

/**
 * GET /api/chi-nhanh   (QUAN_LY / PHUC_VU / PHA_CHE chi thay chi nhanh cua minh)
 */
async function danhSach(req, res) {
  const nd = req.nguoiDung;
  if (thuocMotChiNhanh(nd.vai_tro)) {
    const r = await pool.query(`${CAU_CHON} WHERE id = $1`, [Number(nd.chi_nhanh_id)]);
    return res.json(r.rows);
  }
  const r = await pool.query(`${CAU_CHON} ORDER BY id`);
  return res.json(r.rows);
}

/**
 * PUT /api/chi-nhanh/:id   (CHU_CHUOI)  — sua thong tin, gio mo cua, tam ngung hoat dong
 */
async function capNhat(req, res) {
  const id = soNguyenDuong(req.params.id);
  if (!id) throw new AppError(400, 'VALIDATION', 'id khong hop le');
  const d = chuanHoaChiNhanh(req.body);

  if (d.dang_hoat_dong === false) {
    const caMo = await pool.query(
      `SELECT 1 FROM ca_lam WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO' LIMIT 1`,
      [id]
    );
    if (caMo.rows.length > 0) {
      throw new AppError(409, 'CHI_NHANH_DANG_CO_CA_MO', 'Chi nhanh dang co ca mo, hay chot ca truoc khi tam ngung');
    }
  }

  let r;
  try {
    r = await pool.query(
      `UPDATE chi_nhanh
          SET ten = $1, dia_chi = $2, quan = $3, sdt = $4, gio_mo = $5, gio_dong = $6,
              dang_hoat_dong = COALESCE($7, dang_hoat_dong)
        WHERE id = $8 RETURNING id`,
      [d.ten, d.dia_chi, d.quan, d.sdt, d.gio_mo, d.gio_dong, d.dang_hoat_dong === undefined ? null : d.dang_hoat_dong, id]
    );
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(409, 'CHI_NHANH_DA_TON_TAI', 'Ten chi nhanh da ton tai');
    }
    throw err;
  }
  if (r.rowCount === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay chi nhanh');
  const kq = await pool.query(`${CAU_CHON} WHERE id = $1`, [id]);
  res.json(kq.rows[0]);
}

module.exports = { danhSach, capNhat, chuanHoaChiNhanh };
