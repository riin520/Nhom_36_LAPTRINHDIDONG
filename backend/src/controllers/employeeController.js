const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { docBody } = require('../utils/catalogInput');
const { docTaiKhoanKhiGhi } = require('../services/catalogAuthorization');

const TRUONG_TAO = ['ho_ten', 'sdt', 'email', 'mat_khau', 'chi_nhanh_id'];
const SDT_RE = /^0[0-9]{9,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SQL_NHAN_VIEN = `SELECT nd.id, nd.ho_ten, nd.sdt, nd.email, nd.vai_tro, nd.chi_nhanh_id,
            cn.ten AS chi_nhanh_ten, nd.bi_khoa, COUNT(c.id) AS so_ca_da_lam, nd.tao_luc
       FROM nguoi_dung nd
       JOIN chi_nhanh cn ON cn.id = nd.chi_nhanh_id
       LEFT JOIN ca_lam c ON c.nguoi_dung_id = nd.id AND c.trang_thai = $2
      WHERE nd.vai_tro = $1`;

function loiDuLieu(truong) {
  return new AppError(400, 'VALIDATION', `${truong} không hợp lệ`);
}

function docChuoi(value, truong, doDaiToiDa) {
  const chuoi = typeof value === 'string' ? value.trim() : '';
  if (!chuoi || [...chuoi].length > doDaiToiDa || /[\0\uD800-\uDFFF]/u.test(chuoi)) {
    throw loiDuLieu(truong);
  }
  return chuoi;
}

function kiemTraBody(body, truongChoPhep) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).length === 0 ||
      Object.keys(body).some((truong) => !truongChoPhep.includes(truong))) {
    throw loiDuLieu('body');
  }
}

function docHoTen(value) {
  return docChuoi(value, 'ho_ten', 100);
}

function docSdt(value) {
  if (typeof value !== 'string' || !SDT_RE.test(value)) throw loiDuLieu('sdt');
  return value;
}

function docEmail(value) {
  if (value === null) return null;
  const email = docChuoi(value, 'email', 120);
  if (!EMAIL_RE.test(email)) throw loiDuLieu('email');
  return email;
}

function docChiNhanhId(value) {
  if (!Number.isSafeInteger(value) || value < 1) throw loiDuLieu('chi_nhanh_id');
  return value;
}

function docId(value) {
  const id = Number(value);
  if (!value || /\D/.test(value) || !Number.isSafeInteger(id) || id < 1) throw loiDuLieu('id');
  return id;
}

const DOC_TRUONG_CAP_NHAT = {
  ho_ten: docHoTen,
  sdt: docSdt,
  email: docEmail,
  chi_nhanh_id: docChiNhanhId,
};

function docMatKhau(value) {
  if (typeof value !== 'string' || Buffer.byteLength(value, 'utf8') > 72 || [...value].length < 6) {
    throw loiDuLieu('mat_khau');
  }
  return value;
}

function docThongTinTao(body) {
  kiemTraBody(body, TRUONG_TAO);
  const hoTen = docHoTen(body.ho_ten);
  const sdt = docSdt(body.sdt);
  const email = docEmail(body.email ?? null);
  const matKhau = docMatKhau(body.mat_khau);
  const chiNhanhId = docChiNhanhId(body.chi_nhanh_id);

  return { hoTen, sdt, email, matKhau, chiNhanhId };
}

async function khoaChiNhanhHoatDong(client, id) {
  // FOR SHARE chặn cập nhật trạng thái chi nhánh đến khi transaction kết thúc.
  const { rows: [chiNhanh] } = await client.query(
    'SELECT ten, dang_hoat_dong FROM chi_nhanh WHERE id = $1 FOR SHARE',
    [id]
  );
  if (!chiNhanh) {
    throw new AppError(404, 'CHI_NHANH_KHONG_TON_TAI', 'Chi nhánh không tồn tại');
  }
  if (!chiNhanh.dang_hoat_dong) {
    throw new AppError(409, 'CHI_NHANH_TAM_NGHI', 'Chi nhánh đang tạm nghỉ');
  }
  return chiNhanh;
}

function nemLoiGhi(err) {
  if (err.code === '23505' && err.constraint === 'uq_nguoi_dung_sdt') {
    throw new AppError(409, 'SDT_DA_TON_TAI', 'Số điện thoại đã được đăng ký');
  }
  if (err.code === '23505' && err.constraint === 'uq_nguoi_dung_email') {
    throw new AppError(409, 'EMAIL_DA_TON_TAI', 'Email đã được đăng ký');
  }
  throw err;
}

async function danhSach(req, res) {
  const { rows } = await truyVan(
    `${SQL_NHAN_VIEN}
      GROUP BY nd.id, cn.ten
      ORDER BY nd.id DESC`,
    ['QUAN_LY', 'DA_DONG']
  );
  res.json(rows);
}

async function tao(req, res) {
  const { hoTen, sdt, email, matKhau, chiNhanhId } = docThongTinTao(req.body);
  const hash = await bcrypt.hash(matKhau, 10);

  try {
    const nhanVien = await trongGiaoDich(async (client) => {
      const chiNhanh = await khoaChiNhanhHoatDong(client, chiNhanhId);
      const { rows: [moi] } = await client.query(
        `INSERT INTO nguoi_dung (ho_ten, sdt, email, mat_khau_hash, vai_tro, chi_nhanh_id, bi_khoa, diem_tich_luy)
         VALUES ($1, $2, $3, $4, 'QUAN_LY', $5, FALSE, 0)
         RETURNING id, ho_ten, sdt, email, vai_tro, chi_nhanh_id, bi_khoa, tao_luc`,
        [hoTen, sdt, email, hash, chiNhanhId]
      );
      return { ...moi, chi_nhanh_ten: chiNhanh.ten, so_ca_da_lam: 0 };
    });
    res.status(201).json(nhanVien);
  } catch (err) {
    nemLoiGhi(err);
  }
}

async function kiemTraCaMo(client, id) {
  const { rows } = await client.query(
    `SELECT 1 FROM ca_lam WHERE nguoi_dung_id = $1 AND trang_thai = 'DANG_MO' LIMIT 1`,
    [id]
  );
  if (rows.length) {
    throw new AppError(409, 'NHAN_VIEN_DANG_CO_CA_MO', 'Nhân viên đang có ca mở');
  }
}

async function ghiCapNhat(id, thayDoi) {
  try {
    return await trongGiaoDich(async (client) => {
      await client.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      const { rows: [hienTai] } = await client.query(
        `SELECT vai_tro, bi_khoa, chi_nhanh_id FROM nguoi_dung
          WHERE id = $1 AND vai_tro = $2 FOR UPDATE`,
        [id, 'QUAN_LY']
      );
      if (!hienTai) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy nhân viên');

      const dieuChuyen = thayDoi.chi_nhanh_id !== undefined && thayDoi.chi_nhanh_id !== hienTai.chi_nhanh_id;
      if (thayDoi.bi_khoa === true || dieuChuyen) await kiemTraCaMo(client, id);
      if (dieuChuyen) await khoaChiNhanhHoatDong(client, thayDoi.chi_nhanh_id);

      // Cột đến từ danh sách cố định của endpoint. Giá trị luôn đi qua tham số SQL.
      const ganCot = Object.keys(thayDoi).map((cot, i) => `${cot} = $${i + 2}`).join(', ');
      await client.query(`UPDATE nguoi_dung SET ${ganCot} WHERE id = $1`, [id, ...Object.values(thayDoi)]);
      const { rows: [nhanVien] } = await client.query(
        `${SQL_NHAN_VIEN} AND nd.id = $3 GROUP BY nd.id, cn.ten`,
        ['QUAN_LY', 'DA_DONG', id]
      );
      return nhanVien;
    });
  } catch (err) {
    nemLoiGhi(err);
  }
}

async function capNhat(req, res) {
  const id = docId(req.params.id);
  const { body } = req;
  kiemTraBody(body, Object.keys(DOC_TRUONG_CAP_NHAT));
  const thayDoi = Object.fromEntries(Object.entries(DOC_TRUONG_CAP_NHAT)
    .filter(([cot]) => Object.hasOwn(body, cot))
    .map(([cot, doc]) => [cot, doc(body[cot])]));
  res.json(await ghiCapNhat(id, thayDoi));
}

async function datKhoa(req, res) {
  const id = docId(req.params.id);
  kiemTraBody(req.body, ['bi_khoa']);
  const { bi_khoa } = req.body;
  if (typeof bi_khoa !== 'boolean') throw loiDuLieu('bi_khoa');
  res.json(await ghiCapNhat(id, { bi_khoa }));
}

async function datLaiMatKhau(req, res) {
  const actorId = req.nguoiDung.id;
  if (!Number.isSafeInteger(actorId) || actorId < 1) {
    throw new AppError(403, 'FORBIDDEN', 'Không xác định được tài khoản');
  }
  const id = docId(req.params.id);
  const body = docBody(req.body ?? {});
  if (Object.keys(body).some(k => k !== 'mat_khau')) throw loiDuLieu('body');
  const tuSinh = body.mat_khau === undefined || body.mat_khau === null || body.mat_khau === '';

  const { rows: [nhanVien] } = await truyVan(
    "SELECT mat_khau_hash FROM nguoi_dung WHERE id = $1 AND vai_tro = 'QUAN_LY'", [id]
  );
  if (!nhanVien) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy nhân viên');

  const matKhau = tuSinh ? randomBytes(12).toString('base64url') : docMatKhau(body.mat_khau);
  const hash = await bcrypt.hash(matKhau, 10);
  await trongGiaoDich(async client => {
    const actor = await docTaiKhoanKhiGhi(client, actorId);
    if (actor.vai_tro !== 'CHU_CHUOI') throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này');
    const kq = await client.query(
      `UPDATE nguoi_dung SET mat_khau_hash = $1
        WHERE id = $2 AND vai_tro = 'QUAN_LY' AND mat_khau_hash = $3`,
      [hash, id, nhanVien.mat_khau_hash]
    );
    if (!kq.rowCount) {
      throw new AppError(409, 'MAT_KHAU_DA_THAY_DOI', 'Mật khẩu hoặc trạng thái tài khoản đã thay đổi');
    }
  });

  res.set('Cache-Control', 'no-store');
  const ketQua = { id, da_dat_lai: true };
  if (tuSinh) ketQua.mat_khau_tam = matKhau;
  res.json(ketQua);
}

module.exports = { danhSach, tao, capNhat, datKhoa, datLaiMatKhau };
