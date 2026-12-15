const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { soNguyenDuong } = require('../utils/ngay');
const { VAI_TRO_NHAN_VIEN, thuocMotChiNhanh } = require('../utils/vaiTro');

// Quan ly nhan vien (CHU_CHUOI): lam viec voi CHU_CHUOI, QUAN_LY, PHUC_VU, PHA_CHE; khong dung KHACH.

const SDT_RE = /^0[0-9]{9,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VAI_TRO_NV = VAI_TRO_NHAN_VIEN;
const TEN_VAI_TRO = { QUAN_LY: 'Quan ly', PHUC_VU: 'Phuc vu', PHA_CHE: 'Pha che' };
const MAT_KHAU_TOI_THIEU = 6;
const MAT_KHAU_TOI_DA = 72; // gioi han cua bcrypt

const CAU_CHON = `
  SELECT n.id, n.ho_ten, n.sdt, n.email, n.vai_tro, n.chi_nhanh_id,
         cn.ten AS chi_nhanh_ten, n.bi_khoa, n.tao_luc,
         (SELECT count(*) FROM ca_lam c WHERE c.nguoi_dung_id = n.id) AS so_ca_da_lam,
         (SELECT max(c.mo_luc) FROM ca_lam c WHERE c.nguoi_dung_id = n.id) AS ca_gan_nhat,
         EXISTS (SELECT 1 FROM ca_lam c
                  WHERE c.nguoi_dung_id = n.id AND c.trang_thai = 'DANG_MO') AS dang_co_ca_mo
    FROM nguoi_dung n
    LEFT JOIN chi_nhanh cn ON cn.id = n.chi_nhanh_id`;

// ---------------------------------------------------------------------------
// Ham thuan
// ---------------------------------------------------------------------------

function docHoTen(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(400, 'VALIDATION', 'ho_ten khong duoc de trong');
  }
  const s = value.trim();
  if (s.length > 100) throw new AppError(400, 'VALIDATION', 'ho_ten toi da 100 ky tu');
  return s;
}

function docEmail(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > 120 || !EMAIL_RE.test(value.trim())) {
    throw new AppError(400, 'VALIDATION', 'email khong hop le');
  }
  return value.trim();
}

function docMatKhau(value) {
  if (
    typeof value !== 'string' ||
    value.length < MAT_KHAU_TOI_THIEU ||
    Buffer.byteLength(value, 'utf8') > MAT_KHAU_TOI_DA
  ) {
    throw new AppError(
      400,
      'VALIDATION',
      `mat_khau phai co tu ${MAT_KHAU_TOI_THIEU} den ${MAT_KHAU_TOI_DA} ky tu`
    );
  }
  return value;
}

/**
 * Rang buoc vai tro <-> chi nhanh giong CHECK trong DB, de tra loi 400 ro rang.
 */
function docVaiTroVaChiNhanh(vaiTro, chiNhanhId) {
  if (!VAI_TRO_NV.includes(vaiTro)) {
    throw new AppError(400, 'VALIDATION', 'vai_tro phai la CHU_CHUOI, QUAN_LY, PHUC_VU hoac PHA_CHE');
  }
  let cn = null;
  if (chiNhanhId !== undefined && chiNhanhId !== null) {
    cn = typeof chiNhanhId === 'number' ? soNguyenDuong(chiNhanhId) : null;
    if (cn === null) throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
  }
  if (thuocMotChiNhanh(vaiTro) && cn === null) {
    throw new AppError(400, 'VALIDATION', `${TEN_VAI_TRO[vaiTro]} phai thuoc mot chi nhanh`);
  }
  if (vaiTro === 'CHU_CHUOI' && cn !== null) {
    throw new AppError(400, 'VALIDATION', 'Chu chuoi khong thuoc chi nhanh nao');
  }
  return { vaiTro, chiNhanhId: cn };
}

/** Mat khau tam 8 ky tu de doc, khong co ky tu de nham (0/O, 1/l/I). */
function taoMatKhauTam() {
  const bang = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let kq = '';
  for (let i = 0; i < 8; i += 1) kq += bang[bytes[i] % bang.length];
  return kq;
}

function docId(value) {
  const id = soNguyenDuong(value);
  if (!id) throw new AppError(400, 'VALIDATION', 'id khong hop le');
  return id;
}

function dinhDang(row) {
  return { ...row, so_ca_da_lam: Number(row.so_ca_da_lam) };
}

async function docNhanVien(id, client = pool) {
  const r = await client.query(`${CAU_CHON} WHERE n.id = $1 AND n.vai_tro = ANY($2)`, [id, VAI_TRO_NV]);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay nhan vien');
  return dinhDang(r.rows[0]);
}

function chuyenLoiTrung(err) {
  if (err.code === '23505') {
    const c = String(err.constraint || '');
    if (c.includes('sdt')) return new AppError(409, 'SDT_DA_TON_TAI', 'So dien thoai da duoc su dung');
    if (c.includes('email')) return new AppError(409, 'EMAIL_DA_TON_TAI', 'Email da duoc su dung');
  }
  if (err.code === '23503') {
    return new AppError(400, 'VALIDATION', 'chi_nhanh_id khong ton tai');
  }
  return err;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

/**
 * GET /api/nguoi-dung?vai_tro=&chi_nhanh_id=&bi_khoa=&q=
 */
async function danhSach(req, res) {
  const q = req.query;
  const dk = ['n.vai_tro = ANY($1)'];
  const params = [VAI_TRO_NV];

  if (q.vai_tro !== undefined && q.vai_tro !== '') {
    if (!VAI_TRO_NV.includes(q.vai_tro)) throw new AppError(400, 'VALIDATION', 'vai_tro khong hop le');
    params.push(q.vai_tro);
    dk.push(`n.vai_tro = $${params.length}`);
  }
  if (q.chi_nhanh_id !== undefined && q.chi_nhanh_id !== '') {
    const cn = soNguyenDuong(q.chi_nhanh_id);
    if (!cn) throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
    params.push(cn);
    dk.push(`n.chi_nhanh_id = $${params.length}`);
  }
  if (q.bi_khoa !== undefined && q.bi_khoa !== '') {
    if (!['true', 'false'].includes(q.bi_khoa)) throw new AppError(400, 'VALIDATION', 'bi_khoa khong hop le');
    params.push(q.bi_khoa === 'true');
    dk.push(`n.bi_khoa = $${params.length}`);
  }
  if (typeof q.q === 'string' && q.q.trim()) {
    params.push(`%${q.q.trim().toLowerCase().replace(/[\\%_]/g, '\\$&')}%`);
    dk.push(`(lower(n.ho_ten) LIKE $${params.length} OR n.sdt LIKE $${params.length})`);
  }

  const r = await pool.query(
    `${CAU_CHON} WHERE ${dk.join(' AND ')}
      ORDER BY CASE n.vai_tro WHEN 'CHU_CHUOI' THEN 0 WHEN 'QUAN_LY' THEN 1 WHEN 'PHUC_VU' THEN 2 ELSE 3 END,
               n.chi_nhanh_id NULLS FIRST, n.ho_ten
      LIMIT 500`,
    params
  );
  res.json(r.rows.map(dinhDang));
}

/**
 * GET /api/nguoi-dung/:id
 */
async function chiTiet(req, res) {
  res.json(await docNhanVien(docId(req.params.id)));
}

/**
 * POST /api/nguoi-dung   body { ho_ten, sdt, mat_khau, email?, vai_tro, chi_nhanh_id? }
 */
async function tao(req, res) {
  const b = req.body || {};
  const hoTen = docHoTen(b.ho_ten);
  if (typeof b.sdt !== 'string' || !SDT_RE.test(b.sdt)) {
    throw new AppError(400, 'VALIDATION', 'sdt khong hop le');
  }
  const matKhau = docMatKhau(b.mat_khau);
  const email = docEmail(b.email);
  const { vaiTro, chiNhanhId } = docVaiTroVaChiNhanh(b.vai_tro || 'QUAN_LY', b.chi_nhanh_id);

  const hash = await bcrypt.hash(matKhau, 10);
  let id;
  try {
    const r = await pool.query(
      `INSERT INTO nguoi_dung (ho_ten, sdt, email, mat_khau_hash, vai_tro, chi_nhanh_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [hoTen, b.sdt, email, hash, vaiTro, chiNhanhId]
    );
    id = r.rows[0].id;
  } catch (err) {
    throw chuyenLoiTrung(err);
  }
  res.status(201).json(await docNhanVien(id));
}

/**
 * PATCH /api/nguoi-dung/:id   body { ho_ten?, email?, vai_tro?, chi_nhanh_id? }
 * Doi vai tro/chi nhanh bi chan khi nhan vien dang co ca mo, va khi ha quyen chu chuoi cuoi cung.
 */
async function capNhat(req, res) {
  const id = docId(req.params.id);
  const b = req.body || {};

  await trongGiaoDich(async (client) => {
    // Khoa hang de hai yeu cau song song khong cung ha quyen/khoa chu chuoi cuoi cung.
    const cu = await client.query(
      `SELECT id, vai_tro, chi_nhanh_id FROM nguoi_dung
        WHERE id = $1 AND vai_tro = ANY($2) FOR UPDATE`,
      [id, VAI_TRO_NV]
    );
    if (cu.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay nhan vien');
    const hienTai = cu.rows[0];

    const hoTen = b.ho_ten !== undefined ? docHoTen(b.ho_ten) : null;
    const coDoiEmail = b.email !== undefined;
    const email = coDoiEmail ? docEmail(b.email) : null;

    const coDoiQuyen = b.vai_tro !== undefined || b.chi_nhanh_id !== undefined;
    let vaiTroMoi = hienTai.vai_tro;
    let chiNhanhMoi = hienTai.chi_nhanh_id === null ? null : Number(hienTai.chi_nhanh_id);

    if (coDoiQuyen) {
      const vt = b.vai_tro !== undefined ? b.vai_tro : hienTai.vai_tro;
      const cn = b.chi_nhanh_id !== undefined ? b.chi_nhanh_id : chiNhanhMoi;
      // Doi sang CHU_CHUOI thi tu bo chi nhanh cu.
      const r = docVaiTroVaChiNhanh(vt, vt === 'CHU_CHUOI' && b.chi_nhanh_id === undefined ? null : cn);
      vaiTroMoi = r.vaiTro;
      chiNhanhMoi = r.chiNhanhId;

      const doiThat = vaiTroMoi !== hienTai.vai_tro || chiNhanhMoi !== (hienTai.chi_nhanh_id === null ? null : Number(hienTai.chi_nhanh_id));
      if (doiThat) {
        if (id === Number(req.nguoiDung.id) && vaiTroMoi !== hienTai.vai_tro) {
          throw new AppError(409, 'KHONG_THE_TU_DOI_QUYEN', 'Khong the tu doi vai tro cua chinh minh');
        }
        const caMo = await client.query(
          `SELECT 1 FROM ca_lam WHERE nguoi_dung_id = $1 AND trang_thai = 'DANG_MO'`,
          [id]
        );
        if (caMo.rows.length > 0) {
          throw new AppError(409, 'NHAN_VIEN_DANG_CO_CA_MO', 'Nhan vien dang co ca mo, hay chot ca truoc');
        }
        if (hienTai.vai_tro === 'CHU_CHUOI' && vaiTroMoi !== 'CHU_CHUOI') {
          const con = await client.query(
            `SELECT count(*) AS n FROM nguoi_dung
              WHERE vai_tro = 'CHU_CHUOI' AND NOT bi_khoa AND id <> $1`,
            [id]
          );
          if (Number(con.rows[0].n) === 0) {
            throw new AppError(409, 'CHU_CHUOI_CUOI_CUNG', 'Phai con it nhat mot chu chuoi dang hoat dong');
          }
        }
      }
    }

    try {
      await client.query(
        `UPDATE nguoi_dung
            SET ho_ten = COALESCE($1, ho_ten),
                email = CASE WHEN $2::boolean THEN $3 ELSE email END,
                vai_tro = $4, chi_nhanh_id = $5
          WHERE id = $6`,
        [hoTen, coDoiEmail, email, vaiTroMoi, chiNhanhMoi, id]
      );
    } catch (err) {
      throw chuyenLoiTrung(err);
    }
  });

  res.json(await docNhanVien(id));
}

/**
 * PATCH /api/nguoi-dung/:id/khoa   body { bi_khoa: boolean }
 * Token cu cua tai khoan bi khoa bi chan o moi request (middleware xacThuc).
 */
async function khoa(req, res) {
  const id = docId(req.params.id);
  if (typeof req.body?.bi_khoa !== 'boolean') {
    throw new AppError(400, 'VALIDATION', 'bi_khoa phai la true/false');
  }
  const biKhoa = req.body.bi_khoa;

  await trongGiaoDich(async (client) => {
    const cu = await client.query(
      `SELECT id, vai_tro, bi_khoa FROM nguoi_dung WHERE id = $1 AND vai_tro = ANY($2) FOR UPDATE`,
      [id, VAI_TRO_NV]
    );
    if (cu.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay nhan vien');

    if (biKhoa) {
      if (id === Number(req.nguoiDung.id)) {
        throw new AppError(409, 'KHONG_THE_TU_KHOA', 'Khong the tu khoa tai khoan cua chinh minh');
      }
      const caMo = await client.query(
        `SELECT 1 FROM ca_lam WHERE nguoi_dung_id = $1 AND trang_thai = 'DANG_MO'`,
        [id]
      );
      if (caMo.rows.length > 0) {
        throw new AppError(409, 'NHAN_VIEN_DANG_CO_CA_MO', 'Nhan vien dang co ca mo, hay chot ca truoc');
      }
      if (cu.rows[0].vai_tro === 'CHU_CHUOI') {
        const con = await client.query(
          `SELECT count(*) AS n FROM nguoi_dung
            WHERE vai_tro = 'CHU_CHUOI' AND NOT bi_khoa AND id <> $1`,
          [id]
        );
        if (Number(con.rows[0].n) === 0) {
          throw new AppError(409, 'CHU_CHUOI_CUOI_CUNG', 'Phai con it nhat mot chu chuoi dang hoat dong');
        }
      }
    }
    await client.query('UPDATE nguoi_dung SET bi_khoa = $1 WHERE id = $2', [biKhoa, id]);
  });

  res.json(await docNhanVien(id));
}

/**
 * POST /api/nguoi-dung/:id/dat-lai-mat-khau   body { mat_khau? }
 * Khong gui mat_khau thi server sinh mat khau tam, tra ve DUNG MOT LAN trong mat_khau_tam.
 */
async function datLaiMatKhau(req, res) {
  const id = docId(req.params.id);
  const guiLen = req.body?.mat_khau;
  const matKhau = guiLen === undefined || guiLen === null || guiLen === '' ? taoMatKhauTam() : docMatKhau(guiLen);

  await docNhanVien(id);
  const hash = await bcrypt.hash(matKhau, 10);
  await pool.query('UPDATE nguoi_dung SET mat_khau_hash = $1 WHERE id = $2', [hash, id]);

  const kq = { id, da_dat_lai: true };
  if (guiLen === undefined || guiLen === null || guiLen === '') kq.mat_khau_tam = matKhau;
  res.json(kq);
}

module.exports = {
  danhSach,
  chiTiet,
  tao,
  capNhat,
  khoa,
  datLaiMatKhau,
  // de test
  docVaiTroVaChiNhanh,
  docMatKhau,
  taoMatKhauTam,
};
