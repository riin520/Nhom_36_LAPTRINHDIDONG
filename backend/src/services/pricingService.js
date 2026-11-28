const AppError = require('../utils/AppError');
const {
  docDuLieuMon,
  tinhTien: tinhTienThuan,
  tinhGiamGia,
  lamTronNghin,
} = require('./pricing');

/**
 * Tang nghiep vu: doc du lieu tu DB roi goi ham thuan pricing.js.
 * Giu nguyen chu ky cu de orderController khong phai doi.
 */
async function tinhTien(client, chiNhanhId, items, maGiamGia) {
  const dsMon = await docDuLieuMon(
    client,
    chiNhanhId,
    (items || []).map((item) => item.mon_id)
  );
  const { tongTienHang, dongMon } = tinhTienThuan(dsMon, items);

  let maRow = null;
  if (maGiamGia !== undefined && maGiamGia !== null && maGiamGia !== '') {
    const r = await client.query('SELECT * FROM ma_giam_gia WHERE ma = $1', [
      String(maGiamGia).trim(),
    ]);
    if (r.rows.length === 0) {
      throw new AppError(400, 'MA_KHONG_TON_TAI', 'Ma giam gia khong ton tai');
    }
    maRow = r.rows[0];
  }

  const { tienGiam, thanhTien } = tinhGiamGia(
    maRow,
    tongTienHang,
    chiNhanhId,
    new Date()
  );

  return {
    tongTienHang,
    tienGiam,
    thanhTien,
    maGiamGia: maRow,
    chiTiet: dongMon,
  };
}

module.exports = { tinhTien, lamTronNghin };
