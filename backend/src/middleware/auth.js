const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const { truyVan } = require('../db');
const { VAI_TRO_THEO_CHI_NHANH, thuocMotChiNhanh } = require('../utils/vaiTro');

const HAN_TOKEN_MAC_DINH = '12h';

function layToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function biMatJwt() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new AppError(500, 'CAU_HINH_SAI', 'JWT_SECRET phai co it nhat 32 ky tu');
  }
  return secret;
}

/**
 * Ky JWT theo AGENTS.md muc 5: { sub, vai_tro, chi_nhanh_id }, het han 12 gio.
 */
function kyToken(nguoiDung) {
  return jwt.sign(
    {
      sub: nguoiDung.id,
      vai_tro: nguoiDung.vai_tro,
      chi_nhanh_id: nguoiDung.chi_nhanh_id,
    },
    biMatJwt(),
    { expiresIn: process.env.JWT_EXPIRES_IN || HAN_TOKEN_MAC_DINH }
  );
}

async function docNguoiDungTuToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, biMatJwt());
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'UNAUTHORIZED', 'Token khong hop le hoac da het han');
  }

  const r = await truyVan(
    `SELECT id, ho_ten, sdt, email, vai_tro, chi_nhanh_id, diem_tich_luy, bi_khoa, tao_luc
       FROM nguoi_dung
      WHERE id = $1`,
    [payload.sub]
  );
  if (r.rows.length === 0) {
    throw new AppError(401, 'UNAUTHORIZED', 'Tai khoan khong ton tai');
  }

  const nguoiDung = r.rows[0];
  // AGENTS.md muc 5: token cu cua tai khoan bi khoa phai bi chan o moi request.
  if (nguoiDung.bi_khoa) {
    throw new AppError(403, 'TAI_KHOAN_BI_KHOA', 'Tai khoan da bi khoa');
  }
  return nguoiDung;
}

/**
 * Bat buoc dang nhap. Gan req.nguoiDung.
 */
async function xacThuc(req, res, next) {
  try {
    const token = layToken(req);
    if (!token) throw new AppError(401, 'UNAUTHORIZED', 'Thieu token');
    req.nguoiDung = await docNguoiDungTuToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Dang nhap tuy chon: co token thi gan req.nguoiDung, khong co thi bo qua.
 * Token co nhung sai/het han van tra 401 de tranh gia mao.
 */
async function xacThucTuyChon(req, res, next) {
  try {
    const token = layToken(req);
    if (token) req.nguoiDung = await docNguoiDungTuToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Kiem tra vai tro o phia server. Dung SAU xacThuc.
 */
function choPhep(...vaiTro) {
  return (req, res, next) => {
    if (!req.nguoiDung || !vaiTro.includes(req.nguoiDung.vai_tro)) {
      return next(new AppError(403, 'FORBIDDEN', 'Khong du quyen'));
    }
    next();
  };
}

/**
 * AGENTS.md muc 3.4: QUAN_LY (va PHUC_VU, PHA_CHE) chi duoc dung du lieu chi nhanh cua minh.
 * CHU_CHUOI di qua moi chi nhanh. Nem 403 neu sai.
 */
function kiemTraChiNhanh(req, chiNhanhId) {
  const nguoiDung = req.nguoiDung;
  if (!nguoiDung) {
    throw new AppError(401, 'UNAUTHORIZED', 'Thieu token');
  }
  if (thuocMotChiNhanh(nguoiDung.vai_tro)) {
    if (chiNhanhId === null || chiNhanhId === undefined) {
      throw new AppError(403, 'FORBIDDEN', 'Phai thao tac tren chi nhanh cua minh');
    }
    if (Number(nguoiDung.chi_nhanh_id) !== Number(chiNhanhId)) {
      throw new AppError(403, 'FORBIDDEN', 'Khong duoc truy cap chi nhanh khac');
    }
  }
  return true;
}

module.exports = {
  xacThuc,
  xacThucTuyChon,
  choPhep,
  kiemTraChiNhanh,
  kyToken,
  VAI_TRO_THEO_CHI_NHANH,
  thuocMotChiNhanh,
};
