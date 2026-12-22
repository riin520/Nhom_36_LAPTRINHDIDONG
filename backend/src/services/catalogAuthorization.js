const AppError = require('../utils/AppError');

async function docTaiKhoanKhiGhi(client, id) {
  // Khóa chia sẻ trên cùng dòng mà quản trị nhân viên khóa khi điều chuyển hoặc khóa tài khoản.
  const { rows: [actor] } = await client.query(
    'SELECT id, vai_tro, chi_nhanh_id, bi_khoa FROM nguoi_dung WHERE id = $1 FOR SHARE',
    [id]
  );
  if (!actor) throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại');
  if (actor.bi_khoa) throw new AppError(403, 'TAI_KHOAN_BI_KHOA', 'Tài khoản đã bị khóa');
  return actor;
}

async function docNhanVienKhiGhi(client, req) {
  const actor = await docTaiKhoanKhiGhi(client, req.nguoiDung.id);
  if (!['CHU_CHUOI', 'QUAN_LY'].includes(actor.vai_tro)) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này');
  }
  return { nguoiDung: actor };
}

module.exports = { docTaiKhoanKhiGhi, docNhanVienKhiGhi };
