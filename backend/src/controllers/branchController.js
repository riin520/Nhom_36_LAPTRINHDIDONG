const { truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { docBody, docBool, docIdDuong, docTen } = require('../utils/catalogInput');
const { docTaiKhoanKhiGhi } = require('../services/catalogAuthorization');

const TRUONG_CAP_NHAT = ['ten', 'dia_chi', 'quan', 'sdt', 'gio_mo', 'gio_dong', 'dang_hoat_dong'];
const SDT_RE = /^0[0-9]{9,10}$/;
const GIO_RE = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

const COT_CHI_NHANH = `id, ten, dia_chi, quan, sdt,
            split_part(gio_mo::text, '.', 1) AS gio_mo,
            split_part(gio_dong::text, '.', 1) AS gio_dong,
            dang_hoat_dong`;
const SQL_CHI_NHANH = `SELECT ${COT_CHI_NHANH} FROM chi_nhanh`;

async function danhSach(req, res) {
  const { vai_tro, chi_nhanh_id } = req.nguoiDung;
  if (vai_tro === 'CHU_CHUOI') {
    const { rows } = await truyVan(`${SQL_CHI_NHANH} ORDER BY id ASC`);
    return res.json(rows);
  }

  if (!Number.isSafeInteger(chi_nhanh_id) || chi_nhanh_id < 1) {
    throw new AppError(403, 'FORBIDDEN', 'Quản lý chưa được gán chi nhánh hợp lệ');
  }

  const { rows } = await truyVan(`${SQL_CHI_NHANH} WHERE id = $1 ORDER BY id ASC`, [chi_nhanh_id]);
  res.json(rows);
}

function docGio(value, field) {
  if (typeof value !== 'string' || GIO_RE.exec(value)?.[0] !== value) {
    throw new AppError(400, 'VALIDATION', `${field} phải có dạng HH:MM hoặc HH:MM:SS`);
  }
  return value.length === 5 ? value + ':00' : value;
}

async function capNhat(req, res) {
  const actorId = req.nguoiDung.id;
  if (!Number.isSafeInteger(actorId) || actorId < 1) {
    throw new AppError(403, 'FORBIDDEN', 'Không xác định được tài khoản');
  }
  const id = docIdDuong(req.params.id, 'id');
  const body = docBody(req.body);
  if (Object.keys(body).some(k => !TRUONG_CAP_NHAT.includes(k))) {
    throw new AppError(400, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ');
  }
  const ten = docTen(body.ten, 'ten', 100);
  const diaChi = docTen(body.dia_chi, 'dia_chi', 255);
  const quan = docTen(body.quan, 'quan', 50);
  const sdt = body.sdt === '' ? null : body.sdt ?? null;
  if (sdt !== null && (typeof sdt !== 'string' || SDT_RE.exec(sdt)?.[0] !== sdt)) {
    throw new AppError(400, 'VALIDATION', 'sdt không hợp lệ');
  }
  const gioMo = docGio(body.gio_mo, 'gio_mo');
  const gioDong = docGio(body.gio_dong, 'gio_dong');
  if (gioDong <= gioMo) {
    throw new AppError(400, 'VALIDATION', 'gio_dong phải sau gio_mo');
  }
  const dangHoatDong = Object.hasOwn(body, 'dang_hoat_dong')
    ? docBool(body.dang_hoat_dong, 'dang_hoat_dong') : null;

  let chiNhanh;
  try {
    chiNhanh = await trongGiaoDich(async client => {
      await client.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      const actor = await docTaiKhoanKhiGhi(client, actorId);
      if (actor.vai_tro !== 'CHU_CHUOI') throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này');

      // Mở ca giữ FOR SHARE trên chính dòng chi nhánh đến COMMIT.
      const locked = await client.query('SELECT id FROM chi_nhanh WHERE id = $1 FOR UPDATE', [id]);
      if (!locked.rowCount) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy chi nhánh');
      if (dangHoatDong === false) {
        const ca = await client.query(
          `SELECT 1 FROM ca_lam WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO' LIMIT 1`, [id]
        );
        if (ca.rowCount) {
          throw new AppError(409, 'CHI_NHANH_DANG_CO_CA_MO', 'Hãy chốt ca trước khi tạm ngưng chi nhánh');
        }
      }

      const { rows: [updated] } = await client.query(
        `UPDATE chi_nhanh
            SET ten = $1, dia_chi = $2, quan = $3, sdt = $4, gio_mo = $5, gio_dong = $6,
                dang_hoat_dong = COALESCE($7, dang_hoat_dong)
          WHERE id = $8
          RETURNING ${COT_CHI_NHANH}`,
        [ten, diaChi, quan, sdt, gioMo, gioDong, dangHoatDong, id]
      );
      return updated;
    });
  } catch (err) {
    if (err.code === '23505' && err.constraint === 'uq_chi_nhanh_ten') {
      throw new AppError(409, 'CHI_NHANH_DA_TON_TAI', 'Tên chi nhánh đã tồn tại');
    }
    throw err;
  }
  res.json(chiNhanh);
}

module.exports = { danhSach, capNhat };
