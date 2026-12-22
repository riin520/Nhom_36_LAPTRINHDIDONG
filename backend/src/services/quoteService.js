const AppError = require('../utils/AppError');
const { tinhTien } = require('./pricingService');
const { docIdDb } = require('./pricing');

/**
 * Doc ban + chi nhanh; chi nhanh luon suy tu ban_id (bo qua chi_nhanh_id client gui).
 */
async function docBan(executor, banId) {
  const r = await executor.query(
    `SELECT b.id::text AS id, b.ten_ban, b.chi_nhanh_id::text AS chi_nhanh_id, b.dang_dung,
            cn.ten AS chi_nhanh_ten, cn.dang_hoat_dong
       FROM ban b
       JOIN chi_nhanh cn ON cn.id = b.chi_nhanh_id
      WHERE b.id = $1`,
    [banId]
  );
  if (r.rows.length === 0) {
    throw new AppError(400, 'BAN_KHONG_HOP_LE', 'Bàn không tồn tại');
  }
  const ban = r.rows[0];
  if (!ban.dang_dung) {
    throw new AppError(400, 'BAN_KHONG_HOP_LE', 'Bàn đang ngừng sử dụng');
  }
  if (!ban.dang_hoat_dong) {
    throw new AppError(409, 'CHI_NHANH_TAM_NGHI', 'Chi nhánh đang tạm nghỉ');
  }
  return { ...ban, id: docIdDb(ban.id), chi_nhanh_id: docIdDb(ban.chi_nhanh_id) };
}

/**
 * Bao gia khong ghi DB: dung cho tam-tinh va kiem-tra ma.
 */
async function tinhBaoGia(executor, banId, items, maGiamGia) {
  const ban = await docBan(executor, banId);
  const ketQua = await tinhTien(executor, ban.chi_nhanh_id, items, maGiamGia);
  return { ban, ...ketQua };
}

module.exports = { docBan, tinhBaoGia };
