const AppError = require('../utils/AppError');
const { soJson } = require('./pricing');

const TRANG_THAI_HOP_LE = ['CHO_PHA', 'DANG_PHA', 'HOAN_TAT', 'HUY'];
const DA_KET_THUC = ['HOAN_TAT', 'HUY'];

// AGENTS.md 7.4: CHO_PHA -> DANG_PHA -> HOAN_TAT; CHO_PHA|DANG_PHA -> HUY.
const CHUYEN_HOP_LE = {
  CHO_PHA: ['DANG_PHA', 'HUY'],
  DANG_PHA: ['HOAN_TAT', 'HUY'],
};

function diemTuDon(don) {
  if (!don.khach_id) return 0;
  return Number(BigInt(soJson(don.thanh_tien)) / 10000n);
}

/**
 * Ham thuan kiem quyen + chuyen trang thai + tinh diem.
 * Nem AppError dung ma loi; controller chi lo DB/transaction.
 */
function lapKeHoachChuyenTrangThai(don, nguoiDung, trangThaiMoi, lyDoHuy) {
  if (!nguoiDung) {
    throw new AppError(401, 'UNAUTHORIZED', 'Yêu cầu đăng nhập');
  }
  if (!TRANG_THAI_HOP_LE.includes(trangThaiMoi)) {
    throw new AppError(400, 'VALIDATION', 'trang_thai không hợp lệ');
  }

  const vaiTro = nguoiDung.vai_tro;
  const laNhanVien = vaiTro === 'QUAN_LY' || vaiTro === 'CHU_CHUOI';

  if (vaiTro === 'KHACH') {
    if (
      don.khach_id === null ||
      don.khach_id === undefined ||
      Number(don.khach_id) !== Number(nguoiDung.id)
    ) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không được thao tác trên đơn của người khác');
    }
    if (DA_KET_THUC.includes(don.trang_thai)) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Đơn hàng đã kết thúc');
    }
    // Khach chi duoc huy don cua minh khi con CHO_PHA.
    if (trangThaiMoi !== 'HUY' || don.trang_thai !== 'CHO_PHA') {
      throw new AppError(403, 'FORBIDDEN', 'Khách chỉ được hủy đơn đang chờ pha');
    }
  } else if (laNhanVien) {
    if (
      vaiTro === 'QUAN_LY' &&
      Number(nguoiDung.chi_nhanh_id) !== Number(don.chi_nhanh_id)
    ) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không được thao tác tại chi nhánh khác');
    }
    if (DA_KET_THUC.includes(don.trang_thai)) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Đơn hàng đã kết thúc');
    }
    if (!(CHUYEN_HOP_LE[don.trang_thai] || []).includes(trangThaiMoi)) {
      throw new AppError(400, 'TRANSITION_KHONG_HOP_LE', 'Chuyển trạng thái không hợp lệ');
    }
  } else {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này');
  }

  if (trangThaiMoi === 'HUY') {
    if (typeof lyDoHuy !== 'string' || !lyDoHuy.trim()) {
      throw new AppError(400, 'VALIDATION', 'Cần cung cấp ly_do_huy khi hủy đơn');
    }
    const lyDo = lyDoHuy.trim();
    if (lyDo.includes('\u0000')) {
      throw new AppError(400, 'VALIDATION', 'ly_do_huy không hợp lệ');
    }
    if ([...lyDo].length > 255) {
      throw new AppError(400, 'VALIDATION', 'ly_do_huy tối đa 255 ký tự');
    }
    return { trangThaiMoi, lyDoHuy: lyDo, diem: 0 };
  }

  return {
    trangThaiMoi,
    lyDoHuy: null,
    diem: trangThaiMoi === 'HOAN_TAT' ? diemTuDon(don) : 0,
  };
}

module.exports = { lapKeHoachChuyenTrangThai, diemTuDon };
