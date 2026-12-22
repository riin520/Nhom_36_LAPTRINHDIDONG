const { randomBytes } = require('node:crypto');
const { pool, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh } = require('../middleware/auth');
const { docNhanVienKhiGhi } = require('../services/catalogAuthorization');
const { docBody, docIdDuong, docBool, docTen } = require('../utils/catalogInput');

function banGhi(result, message) {
  if (!result.rows[0]) throw new AppError(404, 'NOT_FOUND', message);
  return result.rows[0];
}

function kiemPhamVi(req, cnId) {
  if (req.nguoiDung.vai_tro === 'QUAN_LY' &&
      (!Number.isSafeInteger(req.nguoiDung.chi_nhanh_id) || req.nguoiDung.chi_nhanh_id < 1)) {
    throw new AppError(403, 'FORBIDDEN', 'Quản lý chưa được gán chi nhánh hợp lệ');
  }
  kiemTraChiNhanh(req, cnId);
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

async function chiNhanhBan(req, res) {
  const cnId = docIdDuong(req.params.id, 'id');
  kiemPhamVi(req, cnId);

  if (req.method === 'GET') {
    banGhi(await pool.query('SELECT id FROM chi_nhanh WHERE id=$1', [cnId]), 'Chi nhánh không tồn tại');
    const r = await pool.query('SELECT * FROM ban WHERE chi_nhanh_id=$1 ORDER BY id', [cnId]);
    res.json(r.rows.map(taBan));
    return;
  }

  const body = docBody(req.body);
  const tenBan = docTen(body.ten_ban, 'ten_ban', 30);
  const dangDung = Object.hasOwn(body, 'dang_dung') ? docBool(body.dang_dung, 'dang_dung') : true;
  let ban;
  try {
    ban = await trongGiaoDich(async (client) => {
      kiemPhamVi(await docNhanVienKhiGhi(client, req), cnId);
      const r = await client.query(
        'INSERT INTO ban (chi_nhanh_id, ten_ban, ma_qr, dang_dung) VALUES ($1,$2,DEFAULT,$3) RETURNING *',
        [cnId, tenBan, dangDung]
      );
      return r.rows[0];
    });
  } catch (err) {
    if (err.code === '23503' && err.constraint === 'fk_ban_chi_nhanh') {
      throw new AppError(404, 'NOT_FOUND', 'Chi nhánh không tồn tại');
    }
    throw err;
  }
  res.status(201).json(taBan(ban));
}

async function ghiBan(req, ghi) {
  const id = docIdDuong(req.params.id, 'id');
  return trongGiaoDich(async (client) => {
    const actor = await docNhanVienKhiGhi(client, req);
    const ban = banGhi(await client.query('SELECT * FROM ban WHERE id=$1 FOR UPDATE', [id]), 'Bàn không tồn tại');
    kiemPhamVi(actor, ban.chi_nhanh_id);
    return ghi(client, ban, id);
  });
}

async function banPatch(req, res) {
  const body = docBody(req.body);
  const ten = Object.hasOwn(body, 'ten_ban') ? docTen(body.ten_ban, 'ten_ban', 30) : null;
  const dangDung = Object.hasOwn(body, 'dang_dung') ? docBool(body.dang_dung, 'dang_dung') : null;
  const ban = await ghiBan(req, async (client, _ban, id) => {
    const r = await client.query(
      'UPDATE ban SET ten_ban=COALESCE($2,ten_ban), dang_dung=COALESCE($3,dang_dung) WHERE id=$1 RETURNING *',
      [id, ten, dangDung]
    );
    return r.rows[0];
  });
  res.json(taBan(ban));
}

function banQrKhongHopLe() {
  return new AppError(400, 'BAN_KHONG_HOP_LE', 'Bàn không tồn tại');
}

async function banQrGet(req, res) {
  const maQr = req.params.maQr;
  if (maQr.length !== 32 || /[^0-9a-f]/i.test(maQr)) throw banQrKhongHopLe();
  const { rows: [ban] } = await pool.query(
    'SELECT b.id, b.chi_nhanh_id, b.ten_ban, b.dang_dung, cn.dang_hoat_dong, ' +
      "EXISTS (SELECT 1 FROM ca_lam c WHERE c.chi_nhanh_id=b.chi_nhanh_id AND c.trang_thai='DANG_MO') AS co_ca_mo " +
      'FROM ban b JOIN chi_nhanh cn ON cn.id=b.chi_nhanh_id WHERE b.ma_qr=$1',
    [maQr.toLowerCase()]
  );
  if (!ban) throw banQrKhongHopLe();
  res.json(ban);
}

async function banDoiQr(req, res) {
  const ban = await ghiBan(req, async (client, cu, id) => {
    const moi = randomBytes(16).toString('hex');
    if (moi === cu.ma_qr) throw new AppError(409, 'DU_LIEU_DA_TON_TAI', 'Mã QR bị trùng. Vui lòng thử lại.');
    const r = await client.query('UPDATE ban SET ma_qr=$2 WHERE id=$1 RETURNING *', [id, moi]);
    return r.rows[0];
  });
  res.json(taBan(ban));
}

module.exports = { chiNhanhBan, banQrGet, banPatch, banDoiQr };
