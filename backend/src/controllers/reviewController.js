const { pool } = require('../db');
const AppError = require('../utils/AppError');
const { xacThuc, choPhep } = require('../middleware/auth');

function soNhap(value, ten) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function docDonHoanTat(donHangId, khachId) {
  const r = await pool.query(
    `SELECT id, trang_thai, khach_id, thanh_tien FROM don_hang WHERE id=$1`,
    [donHangId]
  );
  const don = r.rows[0];
  if (!don) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay don hang');
  if (Number(don.khach_id) !== Number(khachId)) {
    throw new AppError(403, 'FORBIDDEN', 'Khong duoc danh gia don khach khac');
  }
  if (don.trang_thai !== 'HOAN_TAT') {
    throw new AppError(400, 'DON_CHUA_HOAN_TAT', 'Danh gia chi cho don HOAN_TAT');
  }
  return don;
}

function kiemTraNhanXet(value) {
  if (value === undefined || value === null || value.trim() === '') return null;
  if (typeof value !== 'string' || value.trim().length > 500) {
    throw new AppError(400, 'VALIDATION', 'nhan_xet phai chuoi <= 500 ky tu');
  }
  return value.trim();
}

async function danhGia(req, res) {
  const body = req.body || {};
  const donHangId = soNhap(body.don_hang_id, 'don_hang_id');
  const monId = soNhap(body.mon_id, 'mon_id');
  const soSao = Number(body.so_sao);
  const khachId = req.nguoiDung.id;

  if (!donHangId) throw new AppError(400, 'VALIDATION', 'don_hang_id khong hop le');
  if (!monId) throw new AppError(400, 'VALIDATION', 'mon_id khong hop le');
  if (!Number.isInteger(soSao) || soSao < 1 || soSao > 5) {
    throw new AppError(400, 'VALIDATION', 'so_sao phai la 1..5');
  }
  const nhanXet = kiemTraNhanXet(body.nhan_xet);

  await docDonHoanTat(donHangId, khachId);

  const ctR = await pool.query(
    `SELECT 1 FROM chi_tiet_don WHERE don_hang_id=$1 AND mon_id=$2 LIMIT 1`,
    [donHangId, monId]
  );
  if (ctR.rows.length === 0) {
    throw new AppError(400, 'MON_KHONG_IN_DON', 'Mon khong thuoc don hang nay');
  }

  const dupR = await pool.query(
    `SELECT id FROM danh_gia WHERE don_hang_id=$1 AND mon_id=$2`,
    [donHangId, monId]
  );
  if (dupR.rows.length > 0) {
    throw new AppError(409, 'DA_DANH_GIA', 'Mon nay da danh gia');
  }

  const r = await pool.query(
    `INSERT INTO danh_gia (don_hang_id, khach_id, mon_id, so_sao, nhan_xet)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [donHangId, khachId, monId, soSao, nhanXet]
  );
  res.status(201).json({ id: r.rows[0].id, don_hang_id: donHangId, mon_id: monId, so_sao: r.rows[0].so_sao, nhan_xet: r.rows[0].nhan_xet });
}

async function layDiemTbMon(monIds) {
  const idR = [...new Set(monIds.map(Number).filter(Number.isInteger))];
  if (idR.length === 0) return new Map();
  const r = await pool.query(
    `SELECT mon_id, round(avg(so_sao)::numeric, 1) AS diem, count(*)::int AS so_luot
       FROM danh_gia
      WHERE mon_id = ANY($1::bigint[])
      GROUP BY mon_id`,
    [idR]
  );
  const m = new Map();
  for (const row of r.rows) m.set(Number(row.mon_id), { diem: Number(row.diem), so_luot: row.so_luot });
  return m;
}

/**
 * Hoan tat GET /api/menu: fan-out them du lieu diem da danh.
 */
async function diemTbMonFromChoices(monIds) {
  return layDiemTbMon(monIds);
}

async function layDiemTb(req, res) {
  const id = soNhap(req.params.id, 'id');
  if (!id) throw new AppError(400, 'VALIDATION', 'id mon khong hop le');
  const r = await pool.query(`SELECT id FROM mon WHERE id=$1`, [id]);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Mon khong ton tai');
  const map = await layDiemTbMon([id]);
  const got = map.get(id);
  res.json({ id, diem_tb: got ? Number(got.diem) : 0, so_luot_danh_gia: got ? got.so_luot : 0 });
}

async function lichSuDon(req, res) {
  const donR = await pool.query(
    `SELECT id, ma_don, trang_thai, thanh_tien, tao_luc FROM don_hang
      WHERE khach_id=$1
      ORDER BY tao_luc DESC, id DESC LIMIT 50`,
    [req.nguoiDung.id]
  );
  res.json({ don_hang: donR.rows });
}

async function diemCuaKhach(req, res) {
  const r = await pool.query(
    `SELECT id, diem_tich_luy FROM nguoi_dung WHERE id=$1`,
    [req.nguoiDung.id]
  );
  const u = r.rows[0];
  if (!u) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay tai khoan');
  const lsR = await pool.query(
    `SELECT id, khach_id, don_hang_id, thay_doi, ly_do, tao_luc FROM lich_su_diem
      WHERE khach_id=$1 ORDER BY tao_luc DESC LIMIT 50`,
    [req.nguoiDung.id]
  );
  res.json({
    id: u.id,
    diem_tich_luy: Number(u.diem_tich_luy),
    lich_su_diem: lsR.rows,
  });
}

module.exports = { danhGia, layDiemTbMon, layDiemTb, lichSuDon, diemCuaKhach };
