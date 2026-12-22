const { pool } = require('../db');
const AppError = require('../utils/AppError');
const { tinhBaoGia } = require('../services/quoteService');
const { CHI_NHANH_BO_SUNG } = require('../services/voucherScope');
const { tinhGiamGia } = require('../services/pricing');
const { docGioHang, docMaGiamGia } = require('../utils/orderInput');

const MA_LOI_MA_GIAM_GIA = new Set([
  'MA_KHONG_TON_TAI',
  'MA_TAT',
  'MA_HET_HAN',
  'MA_HET_LUOT',
  'CHUA_DU_DIEU_KIEN',
  'MA_KHONG_AP_DUNG',
]);

/**
 * POST /api/ma-giam-gia/kiem-tra (P)
 * Luon tra 200 voi hop_le; loi du lieu mon/ban van la 400.
 */
async function kiemTra(req, res) {
  const { banId, dsMon } = docGioHang(req.body);
  const ma = docMaGiamGia(req.body.ma);
  if (!ma) throw new AppError(400, 'VALIDATION', 'Thiếu mã giảm giá');

  const { ban, tongTienHang } = await tinhBaoGia(pool, banId, dsMon, null);

  const r = await pool.query(`SELECT ma_giam_gia.*, ${CHI_NHANH_BO_SUNG},
    now() BETWEEN tu_luc AND den_luc AS trong_han FROM ma_giam_gia WHERE ma = $1`, [ma]);
  if (r.rows.length === 0) {
    return res.json({
      hop_le: false,
      so_tien_giam: 0,
      thanh_tien: tongTienHang,
      loi: { code: 'MA_KHONG_TON_TAI', message: 'Mã giảm giá không tồn tại' },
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
