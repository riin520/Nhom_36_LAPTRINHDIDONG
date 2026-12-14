const bcrypt = require('bcryptjs');
const { truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { kyToken } = require('../middleware/auth');
const { docTen, docChuoiNullable } = require('../utils/catalogInput');

const SDT_RE = /^0[0-9]{9,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function dangKy(req, res) {
  const { ho_ten, sdt, mat_khau, email } = req.body || {};

  const hoTen = docTen(ho_ten, 'ho_ten', 100);
  if (typeof sdt !== 'string' || !SDT_RE.test(sdt)) {
    throw new AppError(400, 'VALIDATION', 'So dien thoai khong hop le');
  }
  if (typeof mat_khau !== 'string' || [...mat_khau].length < 6 || Buffer.byteLength(mat_khau, 'utf8') > 72) {
    throw new AppError(400, 'VALIDATION', 'Mat khau phai co it nhat 6 ky tu va khong qua 72 byte UTF-8');
  }
  const emailNhap = docChuoiNullable(email === '' ? null : email ?? null, 'email');
  if (emailNhap !== null && ([...emailNhap].length > 120 || !EMAIL_RE.test(emailNhap))) {
    throw new AppError(400, 'VALIDATION', 'Email khong hop le');
  }

  const tonTai = await truyVan('SELECT 1 FROM nguoi_dung WHERE sdt = $1', [sdt]);
  if (tonTai.rows.length > 0) {
    throw new AppError(409, 'SDT_DA_TON_TAI', 'So dien thoai da duoc dang ky');
  }

  const hash = await bcrypt.hash(mat_khau, 10);
  try {
    const r = await truyVan(
      `INSERT INTO nguoi_dung (ho_ten, sdt, email, mat_khau_hash, vai_tro)
       VALUES ($1, $2, $3, $4, 'KHACH')
       RETURNING id, ho_ten, sdt, email, vai_tro, chi_nhanh_id, diem_tich_luy, tao_luc`,
      [hoTen, sdt, emailNhap, hash]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    if (err.code === '23505' && err.constraint === 'uq_nguoi_dung_sdt') {
      throw new AppError(409, 'SDT_DA_TON_TAI', 'So dien thoai da duoc dang ky');
    }
    if (err.code === '23505' && err.constraint === 'uq_nguoi_dung_email') {
      throw new AppError(409, 'EMAIL_DA_TON_TAI', 'Email da duoc dang ky');
    }
    throw err;
  }
}

async function dangNhap(req, res) {
  const { sdt, mat_khau } = req.body || {};
  if (typeof sdt !== 'string' || typeof mat_khau !== 'string') {
    throw new AppError(401, 'SAI_THONG_TIN', 'So dien thoai hoac mat khau khong dung');
  }

  const r = await truyVan('SELECT * FROM nguoi_dung WHERE sdt = $1', [sdt]);
  const nguoiDung = r.rows[0];
  const dungMatKhau = nguoiDung
    ? await bcrypt.compare(mat_khau, nguoiDung.mat_khau_hash)
    : false;

  // AGENTS.md muc 3.5: luon cung mot thong bao, khong lo sai mat khau hay sai sdt.
  if (!nguoiDung || !dungMatKhau) {
    throw new AppError(401, 'SAI_THONG_TIN', 'So dien thoai hoac mat khau khong dung');
  }
  if (nguoiDung.bi_khoa) {
    throw new AppError(403, 'TAI_KHOAN_BI_KHOA', 'Tai khoan da bi khoa');
  }

  res.json({
    token: kyToken(nguoiDung),
    vai_tro: nguoiDung.vai_tro,
    chi_nhanh_id: nguoiDung.chi_nhanh_id,
    ho_ten: nguoiDung.ho_ten,
  });
}

async function toi(req, res) {
  const u = req.nguoiDung;
  // Liet ke field tuong minh: khong bao gio lo mat_khau_hash.
  res.json({
    id: u.id,
    ho_ten: u.ho_ten,
    sdt: u.sdt,
    email: u.email,
    vai_tro: u.vai_tro,
    chi_nhanh_id: u.chi_nhanh_id,
    diem_tich_luy: u.diem_tich_luy,
    tao_luc: u.tao_luc,
  });
}

module.exports = { dangKy, dangNhap, toi };
