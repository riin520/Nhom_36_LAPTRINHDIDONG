const AppError = require('../utils/AppError');
const { thuocMotChiNhanh } = require('../utils/vaiTro');

const TRANG_THAI_HOP_LE = ['CHO_PHA', 'DANG_PHA', 'HOAN_TAT', 'HUY'];
const DA_KET_THUC = ['HOAN_TAT', 'HUY'];

// AGENTS.md 7.4: CHO_PHA -> DANG_PHA -> HOAN_TAT; CHO_PHA|DANG_PHA -> HUY.
const CHUYEN_HOP_LE = {
  CHO_PHA: ['DANG_PHA', 'HUY'],
  DANG_PHA: ['HOAN_TAT', 'HUY'],
};

// Trang thai dich ma moi vai tro nhan vien duoc phep chuyen sang.
// QUAN_LY / CHU_CHUOI: moi buoc hop le. PHA_CHE: nhan pha va pha xong.
// PHUC_VU: giao mon cho khach (HOAN_TAT) hoac huy don khi khach doi y.
const TRANG_THAI_DICH_THEO_VAI_TRO = {
  PHA_CHE: ['DANG_PHA', 'HOAN_TAT'],
  PHUC_VU: ['HOAN_TAT', 'HUY'],
};

function diemTuDon(don) {
  if (!don.khach_id) return 0;
  const diem = Math.floor(Number(don.thanh_tien) / 10000);
  return diem > 0 ? diem : 0;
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
  const laNhanVien =
    vaiTro === 'CHU_CHUOI' || thuocMotChiNhanh(vaiTro); // QUAN_LY, PHUC_VU, PHA_CHE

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
      thuocMotChiNhanh(vaiTro) &&
      Number(nguoiDung.chi_nhanh_id) !== Number(don.chi_nhanh_id)
    ) {
      throw new AppError(403, 'FORBIDDEN', 'Khong duoc thao tac chi nhanh khac');
    }
    if (DA_KET_THUC.includes(don.trang_thai)) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang da ket thuc');
    }
    const duocDich = TRANG_THAI_DICH_THEO_VAI_TRO[vaiTro];
    if (duocDich && !duocDich.includes(trangThaiMoi)) {
      throw new AppError(403, 'FORBIDDEN', 'Vai tro cua ban khong duoc chuyen don sang trang thai nay');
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
    if (lyDo.length > 255) {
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

module.exports = { lapKeHoachChuyenTrangThai, diemTuDon, TRANG_THAI_DICH_THEO_VAI_TRO };
