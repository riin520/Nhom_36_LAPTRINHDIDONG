const AppError = require('./AppError');

const MUI_GIO_VN = 'Asia/Ho_Chi_Minh';
const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * true neu value la chuoi YYYY-MM-DD va la ngay co that (khong nhan 2026-02-31).
 */
function laNgayHopLe(value) {
  if (typeof value !== 'string' || !NGAY_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function soNgayGiua(tu, den) {
  return Math.round(
    (new Date(`${den}T00:00:00Z`) - new Date(`${tu}T00:00:00Z`)) / 86400000
  );
}

/**
 * Doc va kiem tra cap tham so tu/den (YYYY-MM-DD, tinh ca hai dau).
 * @param {{tu?:string, den?:string}} query
 * @param {{batBuoc?:boolean, toiDaNgay?:number}} tuyChon
 * @returns {{tu:string|null, den:string|null}}
 */
function docKhoangNgay(query, { batBuoc = true, toiDaNgay = null } = {}) {
  const { tu, den } = query || {};
  const coTu = tu !== undefined && tu !== null && tu !== '';
  const coDen = den !== undefined && den !== null && den !== '';

  if (batBuoc && (!coTu || !coDen)) {
    throw new AppError(400, 'VALIDATION', 'Thieu tham so tu/den (YYYY-MM-DD)');
  }
  if (coTu && !laNgayHopLe(tu)) {
    throw new AppError(400, 'VALIDATION', 'tu phai la ngay dang YYYY-MM-DD');
  }
  if (coDen && !laNgayHopLe(den)) {
    throw new AppError(400, 'VALIDATION', 'den phai la ngay dang YYYY-MM-DD');
  }
  if (coTu && coDen) {
    if (den < tu) {
      throw new AppError(400, 'VALIDATION', 'den phai lon hon hoac bang tu');
    }
    if (toiDaNgay && soNgayGiua(tu, den) >= toiDaNgay) {
      throw new AppError(400, 'VALIDATION', `Khoang thoi gian toi da ${toiDaNgay} ngay`);
    }
  }
  return { tu: coTu ? tu : null, den: coDen ? den : null };
}

/**
 * Doi so nguyen duong tu chuoi/so. Tra null neu khong hop le.
 */
function soNguyenDuong(value) {
  if (typeof value === 'string' && !/^\d+$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

// Doan SQL dung chung: moc [tu, den] (tinh het ngay den) theo gio Viet Nam.
// Dung voi 2 tham so kieu text/date: tuSql = "$1", denSql = "$2".
function dieuKienKhoangVn(cot, tuSql, denSql) {
  return (
    `${cot} >= (${tuSql}::date::timestamp AT TIME ZONE '${MUI_GIO_VN}') ` +
    `AND ${cot} < ((${denSql}::date + 1)::timestamp AT TIME ZONE '${MUI_GIO_VN}')`
  );
}

module.exports = {
  MUI_GIO_VN,
  laNgayHopLe,
  soNgayGiua,
  docKhoangNgay,
  soNguyenDuong,
  dieuKienKhoangVn,
};
