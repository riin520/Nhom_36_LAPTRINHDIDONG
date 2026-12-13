const { pool } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh, xacThuc } = require('../middleware/auth');

function soNVID(value) {
  const n = Number(value);
  if (!Number.isInteger(n)) throw new AppError(400, 'VALIDATION', 'So phai la so nguyen');
  return n;
}

function kiemTraBool(value, ten) {
  if (typeof value !== 'boolean') throw new AppError(400, 'VALIDATION', `${ten} phai la boolean`);
  return value;
}

function kiemTraTen(value, tenGoc) {
  if (typeof value !== 'string' || !value.trim()) throw new AppError(400, 'VALIDATION', `${tenGoc} khong hop le`);
  return value.trim();
}

async function docBanDoiCu(id) {
  const r = await pool.query('SELECT * FROM ban WHERE id=$1', [id]);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Ban khong ton tai');
  return r.rows[0];
}

async function docChiNhanhDoiCu(id) {
  const r = await pool.query('SELECT id FROM chi_nhanh WHERE id=$1', [id]);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Chi nhanh khong ton tai');
  return r.rows[0];
}

function chuyenLoiTrungTenBan(err) {
  if (err.code === '23505' && String(err.constraint || '').includes('ten_trong')) {
    return new AppError(409, 'BAN_DA_TON_TAI', 'Ten ban da ton tai trong chi nhanh nay');
  }
  return err;
}

function taBan(b) {
  return {
    id: b.id,
    chi_nhanh_id: b.chi_nhanh_id,
    ten_ban: b.ten_ban,
    ma_qr: b.ma_qr,
    dang_dung: b.dang_dung,
    tao_luc: b.tao_luc,
  };
}

/**
 * GET/POST /api/chi-nhanh/:id/ban (A)
 */
async function chiNhanhBan(req, res) {
  const cnId = soNVID(req.params.id);
  kiemTraChiNhanh(req, cnId);
  await docChiNhanhDoiCu(cnId);

  if (req.method === 'GET') {
    const r = await pool.query('SELECT * FROM ban WHERE chi_nhanh_id=$1 ORDER BY id', [cnId]);
    res.json(r.rows.map(taBan));
    return;
  }

  const tenBan = kiemTraTen(req.body?.ten_ban, 'ten_ban');
  const dangDung = req.body?.dang_dung ?? true;
  kiemTraBool(dangDung, 'dang_dung');

  let r;
  try {
    r = await pool.query(
      `INSERT INTO ban (chi_nhanh_id, ten_ban, ma_qr, dang_dung)
       VALUES ($1,$2,DEFAULT,$3) RETURNING *`,
      [cnId, tenBan, dangDung]
    );
  } catch (err) {
    throw chuyenLoiTrungTenBan(err);
  }
  res.status(201).json(taBan(r.rows[0]));
}

/**
 * PATCH /api/ban/:id (A)
 */
async function banPatch(req, res) {
  const banId = soNVID(req.params.id);
  const ban = await docBanDoiCu(banId);
  kiemTraChiNhanh(req, ban.chi_nhanh_id);

  const tenMoi = req.body?.ten_ban !== undefined ? kiemTraTen(req.body.ten_ban, 'ten_ban') : ban.ten_ban;
  const dangDungMoi =
    req.body?.dang_dung !== undefined ? kiemTraBool(req.body.dang_dung, 'dang_dung') : ban.dang_dung;
  let r;
  try {
    r = await pool.query(`UPDATE ban SET ten_ban=$1, dang_dung=$2 WHERE id=$3 RETURNING *`, [
      tenMoi,
      dangDungMoi,
      banId,
    ]);
  } catch (err) {
    throw chuyenLoiTrungTenBan(err);
  }
  res.json(taBan(r.rows[0]));
}

/**
 * GET /api/ban/:maQr (P)
 * QQ said: if old QR dies after changing -> 400 BAN_KHONG_HOP_LE.
 */
async function banQrGet(req, res) {
  const r = await pool.query('SELECT b.*, cn.dang_hoat_dong AS chi_nhanh_dong from ban b join chi_nhanh cn on cn.id=b.chi_nhanh_id WHERE b.ma_qr=$1', [req.params.maQr]);
  if (r.rows.length === 0) {
    throw new AppError(400, 'BAN_KHONG_HOP_LE', 'Ban khong ton tai');
  }
  const ban = r.rows[0];
  const caR = await pool.query(
    `SELECT 1 FROM ca_lam WHERE chi_nhanh_id=$1 AND trang_thai='DANG_MO' LIMIT 1`,
    [ban.chi_nhanh_id]
  );
  res.json({
    id: ban.id,
    chi_nhanh_id: ban.chi_nhanh_id,
    ten_ban: ban.ten_ban,
    dang_dung: ban.dang_dung,
    dang_hoat_dong: ban.chi_nhanh_dong,
    co_ca_mo: caR.rows.length > 0,
  });
}

/**
 * POST /api/ban/:id/doi-qr (A)
 */
async function banDoiQr(req, res) {
  const banId = soNVID(req.params.id);
  const ban = await docBanDoiCu(banId);
  kiemTraChiNhanh(req, ban.chi_nhanh_id);

  const r = await pool.query(
    `UPDATE ban SET ma_qr = encode(gen_random_bytes(16), 'hex') WHERE id=$1 RETURNING *`,
    [banId]
  );
  res.json(taBan(r.rows[0]));
}

/**
 * DELETE /api/ban/:id (A) — chi xoa duoc ban chua tung co don; con lai hay tat (dang_dung=false).
 */
async function banXoa(req, res) {
  const banId = soNVID(req.params.id);
  const ban = await docBanDoiCu(banId);
  kiemTraChiNhanh(req, ban.chi_nhanh_id);

  try {
    await pool.query('DELETE FROM ban WHERE id=$1', [banId]);
  } catch (err) {
    if (err.code === '23503') {
      throw new AppError(409, 'BAN_DA_CO_DON', 'Ban da co don hang, hay tat ban thay vi xoa');
    }
    throw err;
  }
  res.status(204).end();
}

module.exports = { chiNhanhBan, banQrGet, banPatch, banDoiQr, banXoa };
