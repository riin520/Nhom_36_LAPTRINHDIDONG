const { pool, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { docIdDuong, docSoNguyen, docChuoiNullable } = require('../utils/catalogInput');

function docKhachId(req) {
  const id = req.nguoiDung.id;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(403, 'FORBIDDEN', 'Không thể xác minh phạm vi truy cập');
  }
  return id;
}

async function docDonHoanTat(donHangId, khachId) {
  const r = await pool.query(
    `SELECT trang_thai, khach_id::text AS khach_id FROM don_hang WHERE id=$1`,
    [donHangId]
  );
  const don = r.rows[0];
  if (!don) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng');
  if (don.khach_id !== String(khachId)) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không được đánh giá đơn của khách khác');
  }
  if (don.trang_thai !== 'HOAN_TAT') {
    throw new AppError(400, 'DON_CHUA_HOAN_TAT', 'Chỉ được đánh giá đơn đã hoàn tất');
  }
}

function kiemTraNhanXet(value) {
  const text = docChuoiNullable(value ?? null, 'nhan_xet');
  const nhanXet = text?.trim();
  if (!nhanXet) return null;
  if ([...nhanXet].length > 500) {
    throw new AppError(400, 'VALIDATION', 'nhan_xet phải là chuỗi tối đa 500 ký tự');
  }
  return nhanXet;
}

async function danhGia(req, res) {
  const body = req.body || {};
  const donHangId = docIdDuong(body.don_hang_id, 'don_hang_id', true);
  const monId = docIdDuong(body.mon_id, 'mon_id', true);
  const soSao = docSoNguyen(body.so_sao, 'so_sao');
  const khachId = docKhachId(req);

  if (soSao < 1 || soSao > 5) {
    throw new AppError(400, 'VALIDATION', 'so_sao phải là số nguyên từ 1 đến 5');
  }
  const nhanXet = kiemTraNhanXet(body.nhan_xet);

  await docDonHoanTat(donHangId, khachId);

  const ctR = await pool.query(
    `SELECT 1 FROM chi_tiet_don WHERE don_hang_id=$1 AND mon_id=$2 LIMIT 1`,
    [donHangId, monId]
  );
  if (ctR.rows.length === 0) {
    throw new AppError(400, 'MON_KHONG_IN_DON', 'Món không thuộc đơn hàng này');
  }

  try {
    const { rows: [review] } = await pool.query(
      `INSERT INTO danh_gia (don_hang_id, khach_id, mon_id, so_sao, nhan_xet)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, so_sao, nhan_xet`,
      [donHangId, khachId, monId, soSao, nhanXet]
    );
    res.status(201).json({
      id: review.id, don_hang_id: donHangId, mon_id: monId,
      so_sao: review.so_sao, nhan_xet: review.nhan_xet,
    });
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'uq_danh_gia_mot_lan') {
      throw new AppError(409, 'DA_DANH_GIA', 'Món này đã được đánh giá');
    }
    throw error;
  }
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
  const id = docIdDuong(req.params.id, 'ID món');
  const r = await pool.query(`SELECT id FROM mon WHERE id=$1`, [id]);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Món không tồn tại');
  const map = await layDiemTbMon([id]);
  const got = map.get(id);
  res.json({ id, diem_tb: got ? Number(got.diem) : 0, so_luot_danh_gia: got ? got.so_luot : 0 });
}

async function lichSuDon(req, res) {
  const donR = await pool.query(
    `SELECT id, ma_don, trang_thai, thanh_tien, tao_luc FROM don_hang
      WHERE khach_id=$1
      ORDER BY tao_luc DESC, id DESC LIMIT 50`,
    [docKhachId(req)]
  );
  res.json({ don_hang: donR.rows });
}

async function diemCuaKhach(req, res) {
  const khachId = docKhachId(req);
  const ketQua = await trongGiaoDich(async client => {
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY');
    const { rows: [u] } = await client.query(
      `SELECT id, diem_tich_luy FROM nguoi_dung WHERE id=$1`,
      [khachId]
    );
    if (!u) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản');
    const { rows } = await client.query(
      `SELECT id, khach_id, don_hang_id, thay_doi, ly_do, tao_luc FROM lich_su_diem
        WHERE khach_id=$1 ORDER BY tao_luc DESC LIMIT 50`,
      [khachId]
    );
    return { id: u.id, diem_tich_luy: Number(u.diem_tich_luy), lich_su_diem: rows };
  });
  res.json(ketQua);
}

module.exports = { danhGia, layDiemTbMon, layDiemTb, lichSuDon, diemCuaKhach };
