// Vai tro nguoi dung. Dung chung o middleware, service va controller (khong phu thuoc CSDL).

// Nhan vien gan voi dung 1 chi nhanh: chi duoc dung du lieu chi nhanh cua minh.
// CHU_CHUOI khong gan chi nhanh nao nen di qua moi chi nhanh.
const VAI_TRO_THEO_CHI_NHANH = ['QUAN_LY', 'PHUC_VU', 'PHA_CHE'];

// Moi vai tro dung duoc ung dung quan tri (khach dung ung dung khach).
const VAI_TRO_NHAN_VIEN = ['CHU_CHUOI', 'QUAN_LY', 'PHUC_VU', 'PHA_CHE'];

function thuocMotChiNhanh(vaiTro) {
  return VAI_TRO_THEO_CHI_NHANH.includes(vaiTro);
}

module.exports = { VAI_TRO_THEO_CHI_NHANH, VAI_TRO_NHAN_VIEN, thuocMotChiNhanh };
