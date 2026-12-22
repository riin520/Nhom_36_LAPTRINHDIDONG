const AppError = require('../utils/AppError');
const {
  docDuLieuMon,
  tinhTien: tinhTienThuan,
  tinhGiamGia,
  lamTronNghin,
  soJson,
  docIdDb,
} = require('./pricing');
const { CHI_NHANH_BO_SUNG } = require('./voucherScope');
const { docMaGiamGia } = require('../utils/orderInput');

/**
 * Tang nghiep vu: doc du lieu tu DB roi goi ham thuan pricing.js.
 * Giu nguyen chu ky cu de orderController khong phai doi.
 */
async function tinhTien(client, chiNhanhId, items, maGiamGia, { theoGiaoDich = false } = {}) {
  const dsMon = await docDuLieuMon(
    client,
    chiNhanhId,
    Array.isArray(items) ? items.map((item) => item?.mon_id) : []
  );
  const { tongTienHang, dongMon } = tinhTienThuan(dsMon, items);

  let maRow = null;
  const ma = docMaGiamGia(maGiamGia);
  if (ma !== null) {
    const r = await client.query(
      `SELECT id::text AS id, ma, loai_giam, gia_tri::text AS gia_tri,
              don_toi_thieu::text AS don_toi_thieu, giam_toi_da::text AS giam_toi_da,
              tu_luc, den_luc, so_luot_toi_da, da_dung,
              chi_nhanh_id::text AS chi_nhanh_id, dang_bat,
              phien_ban_cau_hinh::text AS phien_ban_cau_hinh, ${CHI_NHANH_BO_SUNG},
              CASE WHEN $2::boolean THEN now() BETWEEN tu_luc AND den_luc END AS trong_han
         FROM ma_giam_gia WHERE ma = $1`,
      [ma, theoGiaoDich]
    );
    if (r.rows.length === 0) {
      throw new AppError(400, 'MA_KHONG_TON_TAI', 'Mã giảm giá không tồn tại');
    }
    maRow = r.rows[0];
    if (theoGiaoDich && typeof maRow.trong_han !== 'boolean') {
      throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    }
  }

  const { tienGiam, thanhTien } = tinhGiamGia(
    maRow,
    tongTienHang,
    chiNhanhId
  );

  return {
    tongTienHang,
    tienGiam,
    thanhTien,
    maGiamGia: maRow && { ...maRow, id: docIdDb(maRow.id), gia_tri: soJson(maRow.gia_tri) },
    chiTiet: dongMon,
  };
}

module.exports = { tinhTien, lamTronNghin };
