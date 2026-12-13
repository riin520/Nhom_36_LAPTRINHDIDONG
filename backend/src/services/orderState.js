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
    throw new AppError(401, 'UNAUTHORIZED', 'Thieu token');
  }
  if (!TRANG_THAI_HOP_LE.includes(trangThaiMoi)) {
    throw new AppError(400, 'VALIDATION', 'trang_thai khong hop le');
  }

  const vaiTro = nguoiDung.vai_tro;
  const laNhanVien = vaiTro === 'QUAN_LY' || vaiTro === 'CHU_CHUOI';

  if (vaiTro === 'KHACH') {
    if (
      don.khach_id === null ||
      don.khach_id === undefined ||
      Number(don.khach_id) !== Number(nguoiDung.id)
    ) {
      throw new AppError(403, 'FORBIDDEN', 'Khong duoc thao tac tren don cua nguoi khac');
    }
    if (DA_KET_THUC.includes(don.trang_thai)) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang da ket thuc');
    }
    // Khach chi duoc huy don cua minh khi con CHO_PHA.
    if (trangThaiMoi !== 'HUY' || don.trang_thai !== 'CHO_PHA') {
      throw new AppError(403, 'FORBIDDEN', 'Khach chi duoc huy don dang cho pha');
    }
  } else if (laNhanVien) {
    if (
      vaiTro === 'QUAN_LY' &&
      Number(nguoiDung.chi_nhanh_id) !== Number(don.chi_nhanh_id)
    ) {
      throw new AppError(403, 'FORBIDDEN', 'Khong duoc thao tac chi nhanh khac');
    }
    if (DA_KET_THUC.includes(don.trang_thai)) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang da ket thuc');
    }
    if (!(CHUYEN_HOP_LE[don.trang_thai] || []).includes(trangThaiMoi)) {
      throw new AppError(400, 'TRANSITION_KHONG_HOP_LE', 'Chuyen trang thai khong hop le');
    }
  } else {
    throw new AppError(403, 'FORBIDDEN', 'Khong du quyen');
  }

  if (trangThaiMoi === 'HUY') {
    if (typeof lyDoHuy !== 'string' || !lyDoHuy.trim()) {
      throw new AppError(400, 'VALIDATION', 'Phai co ly_do_huy khi huy don');
    }
    const lyDo = lyDoHuy.trim();
    if (lyDo.includes('\u0000')) {
      throw new AppError(400, 'VALIDATION', 'ly_do_huy khong hop le');
    }
    if ([...lyDo].length > 255) {
      throw new AppError(400, 'VALIDATION', 'ly_do_huy toi da 255 ky tu');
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
