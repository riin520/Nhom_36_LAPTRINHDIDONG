const { pool } = require('../db');
const AppError = require('../utils/AppError');
const { tinhBaoGia } = require('../services/quoteService');
const { tinhGiamGia } = require('../services/pricing');

const MA_LOI_MA_GIAM_GIA = new Set([
  'MA_KHONG_TON_TAI',
  'MA_TAT',
  'MA_HET_HAN',
  'MA_HET_LUOT',
  'CHUA_DU_DIEU_KIEN',
  'MA_KHONG_AP_DUNG',
]);

function soNguyenDuong(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * POST /api/ma-giam-gia/kiem-tra (P)
 * Luon tra 200 voi hop_le; loi du lieu mon/ban van la 400.
 */
async function kiemTra(req, res) {
  const body = req.body || {};
  const ma = typeof body.ma === 'string' ? body.ma.trim() : '';
  const banId = soNguyenDuong(body.ban_id);
  const dsMon = Array.isArray(body.mon) ? body.mon : body.items;

  if (!ma) throw new AppError(400, 'VALIDATION', 'Thieu ma giam gia');
  if (!banId) throw new AppError(400, 'VALIDATION', 'ban_id khong hop le');
  if (!Array.isArray(dsMon) || dsMon.length === 0) {
    throw new AppError(400, 'VALIDATION', 'Phai chon it nhat 1 mon');
  }

  const { ban, tongTienHang } = await tinhBaoGia(pool, banId, dsMon, null);

  const r = await pool.query('SELECT * FROM ma_giam_gia WHERE ma = $1', [ma]);
  if (r.rows.length === 0) {
    return res.json({
      hop_le: false,
      so_tien_giam: 0,
      thanh_tien: tongTienHang,
      loi: { code: 'MA_KHONG_TON_TAI', message: 'Ma giam gia khong ton tai' },
    });
  }

  try {
    const { tienGiam, thanhTien } = tinhGiamGia(
      r.rows[0],
      tongTienHang,
      ban.chi_nhanh_id,
      new Date()
    );
    return res.json({
      hop_le: true,
      so_tien_giam: tienGiam,
      thanh_tien: thanhTien,
    });
  } catch (err) {
    if (err.laAppError && MA_LOI_MA_GIAM_GIA.has(err.code)) {
      return res.json({
        hop_le: false,
        so_tien_giam: 0,
        thanh_tien: tongTienHang,
        loi: { code: err.code, message: err.message },
      });
    }
    throw err;
  }
}

module.exports = { kiemTra };
