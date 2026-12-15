const bcrypt = require('bcryptjs');
const { truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { kyToken } = require('../middleware/auth');

const SDT_RE = /^0[0-9]{9,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function dangKy(req, res) {
  const { ho_ten, sdt, mat_khau, email } = req.body || {};

  if (typeof ho_ten !== 'string' || !ho_ten.trim()) {
    throw new AppError(400, 'VALIDATION', 'Ho ten khong duoc trong');
  }
  if (typeof sdt !== 'string' || !SDT_RE.test(sdt)) {
    throw new AppError(400, 'VALIDATION', 'So dien thoai khong hop le');
  }
  if (typeof mat_khau !== 'string' || mat_khau.length < 6) {
    throw new AppError(400, 'VALIDATION', 'Mat khau phai co it nhat 6 ky tu');
  }
  if (email !== undefined && email !== null && email !== '' && !EMAIL_RE.test(email)) {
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
      [ho_ten.trim(), sdt, email || null, hash]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    if (err.code === '23505' && String(err.constraint || '').includes('sdt')) {
      throw new AppError(409, 'SDT_DA_TON_TAI', 'So dien thoai da duoc dang ky');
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

/**
 * POST /api/auth/doi-mat-khau  body { mat_khau_cu, mat_khau_moi }
 * Moi vai tro dang nhap deu tu doi duoc mat khau cua chinh minh (vi du sau khi duoc cap mat khau tam).
 * Sai mat khau cu tra 400 (khong phai 401) de app khong tu dang xuat nguoi dung.
 */
async function doiMatKhau(req, res) {
  const { mat_khau_cu, mat_khau_moi } = req.body || {};
  if (typeof mat_khau_cu !== 'string' || mat_khau_cu === '') {
    throw new AppError(400, 'VALIDATION', 'Phai nhap mat khau hien tai');
  }
  if (typeof mat_khau_moi !== 'string' || mat_khau_moi.length < 6 || mat_khau_moi.length > 72) {
    throw new AppError(400, 'VALIDATION', 'Mat khau moi phai tu 6 den 72 ky tu');
  }
  if (mat_khau_moi === mat_khau_cu) {
    throw new AppError(400, 'VALIDATION', 'Mat khau moi phai khac mat khau hien tai');
  }

  const r = await truyVan('SELECT mat_khau_hash FROM nguoi_dung WHERE id = $1', [req.nguoiDung.id]);
  const hash = r.rows[0] && r.rows[0].mat_khau_hash;
  if (!hash || !(await bcrypt.compare(mat_khau_cu, hash))) {
    throw new AppError(400, 'MAT_KHAU_CU_SAI', 'Mat khau hien tai khong dung');
  }

  const moi = await bcrypt.hash(mat_khau_moi, 10);
  await truyVan('UPDATE nguoi_dung SET mat_khau_hash = $1 WHERE id = $2', [moi, req.nguoiDung.id]);
  res.json({ da_doi: true });
}

module.exports = { dangKy, dangNhap, toi, doiMatKhau };
