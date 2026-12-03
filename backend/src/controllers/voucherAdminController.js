const { truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');

const TRUONG_CAU_HINH = [
  'loai_giam', 'gia_tri', 'don_toi_thieu', 'giam_toi_da',
  'tu_luc', 'den_luc', 'so_luot_toi_da', 'chi_nhanh_id',
];
const TRUONG_TAO = ['ma', ...TRUONG_CAU_HINH, 'dang_bat'];
const THOI_DIEM_ISO = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}(?::?\d{2})?)$/;

function loiDuLieu(truong) {
  return new AppError(400, 'VALIDATION', truong + ' khong hop le');
}

function docBody(req, truongChoPhep) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some((truong) => !truongChoPhep.includes(truong))) {
    throw loiDuLieu('body');
  }
  return body;
}

function docSoNguyen(value, truong, min, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw loiDuLieu(truong);
  }
  return value;
}

function docId(value) {
  if (!value || /\D/.test(value)) throw loiDuLieu('id');
  return docSoNguyen(Number(value), 'id', 1);
}

function docCoBat(value) {
  if (typeof value !== 'boolean') throw loiDuLieu('dang_bat');
  return value;
}

function docThoiDiem(value, truong) {
  const khop = typeof value === 'string' && value.match(THOI_DIEM_ISO);
  if (!khop || khop[0] !== value || khop[1].startsWith('0000-')) throw loiDuLieu(truong);

  const [, ngay, gioPhut, giay = '00', phanGiay = '', lechGio] = khop;
  const lich = ngay + 'T' + gioPhut + ':' + giay;
  const mocLich = new Date(lich + 'Z');
  // Date có thể tự chuẩn hóa ngày không tồn tại, ví dụ 30/02 hoặc giờ 24:00.
  if (!Number.isFinite(mocLich.getTime()) || mocLich.toISOString().slice(0, 19) !== lich) {
    throw loiDuLieu(truong);
  }
  const muiGio = lechGio.length === 3 ? lechGio + ':00' : lechGio;
  const mocUtc = new Date(lich + '.' + phanGiay.padEnd(3, '0') + muiGio);
  if (!Number.isFinite(mocUtc.getTime())) throw loiDuLieu(truong);
  const utc = mocUtc.toISOString();
  if (utc.length !== 24 || utc.startsWith('0000-')) throw loiDuLieu(truong);
  return utc;
}

function docThamSoCauHinh(body) {
  const { loai_giam, giam_toi_da, chi_nhanh_id } = body;
  if (!['PHAN_TRAM', 'SO_TIEN'].includes(loai_giam)) throw loiDuLieu('loai_giam');
  const giaTri = docSoNguyen(body.gia_tri, 'gia_tri', 1, loai_giam === 'PHAN_TRAM' ? 100 : undefined);
  const donToiThieu = docSoNguyen(body.don_toi_thieu, 'don_toi_thieu', 0);
  if (loai_giam === 'SO_TIEN' && giam_toi_da !== null) throw loiDuLieu('giam_toi_da');
  const giamToiDa = giam_toi_da === null ? null : docSoNguyen(giam_toi_da, 'giam_toi_da', 1);
  const tuLuc = docThoiDiem(body.tu_luc, 'tu_luc');
  const denLuc = docThoiDiem(body.den_luc, 'den_luc');
  if (denLuc <= tuLuc) throw loiDuLieu('den_luc');
  const soLuotToiDa = docSoNguyen(body.so_luot_toi_da, 'so_luot_toi_da', 1, 2147483647);
  const chiNhanhId = chi_nhanh_id === null ? null : docSoNguyen(chi_nhanh_id, 'chi_nhanh_id', 1);
  return [loai_giam, giaTri, donToiThieu, giamToiDa, tuLuc, denLuc, soLuotToiDa, chiNhanhId];
}

function timBanGhi(rows) {
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay ma giam gia');
  return rows[0];
}

function nemLoiGhi(err) {
  if (err.code === '23503' && err.constraint === 'fk_ma_giam_gia_chi_nhanh') {
    throw new AppError(404, 'CHI_NHANH_KHONG_TON_TAI', 'Chi nhanh khong ton tai');
  }
  throw err;
}

async function danhSach(req, res) {
  const { rows } = await truyVan('SELECT * FROM ma_giam_gia ORDER BY id DESC');
  res.json(rows);
}

async function tao(req, res) {
  const body = docBody(req, TRUONG_TAO);
  const ma = typeof body.ma === 'string' ? body.ma.trim() : '';
  if (!ma || [...ma].length > 20 || /[\0\uD800-\uDFFF]/u.test(ma)) throw loiDuLieu('ma');
  const thamSo = docThamSoCauHinh({
    don_toi_thieu: 0,
    giam_toi_da: null,
    chi_nhanh_id: null,
    ...body,
  });
  const dangBat = docCoBat(Object.hasOwn(body, 'dang_bat') ? body.dang_bat : true);
  try {
    const { rows: [moi] } = await truyVan(
      `INSERT INTO ma_giam_gia
         (ma, loai_giam, gia_tri, don_toi_thieu, giam_toi_da, tu_luc, den_luc,
          so_luot_toi_da, chi_nhanh_id, dang_bat)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [ma, ...thamSo, dangBat]
    );
    res.status(201).json(moi);
  } catch (err) {
    nemLoiGhi(err);
  }
}

async function capNhat(req, res) {
  const id = docId(req.params.id);
  const thamSo = docThamSoCauHinh(docBody(req, TRUONG_CAU_HINH));
  const soLuotToiDa = req.body.so_luot_toi_da;
  try {
    const sau = await trongGiaoDich(async (client) => {
      const { rows } = await client.query(
        'SELECT da_dung FROM ma_giam_gia WHERE id = $1 FOR UPDATE',
        [id]
      );
      if (soLuotToiDa < timBanGhi(rows).da_dung) {
        throw new AppError(409, 'SO_LUOT_NHO_HON_DA_DUNG', 'So luot toi da nho hon so luot da dung');
      }
      const { rows: [ketQua] } = await client.query(
        `UPDATE ma_giam_gia
            SET loai_giam = $2, gia_tri = $3, don_toi_thieu = $4, giam_toi_da = $5,
                tu_luc = $6, den_luc = $7, so_luot_toi_da = $8, chi_nhanh_id = $9
          WHERE id = $1
          RETURNING *`,
        [id, ...thamSo]
      );
      return ketQua;
    });
    res.json(sau);
  } catch (err) {
    nemLoiGhi(err);
  }
}

async function batTat(req, res) {
  const id = docId(req.params.id);
  const { dang_bat } = docBody(req, ['dang_bat']);
  const { rows } = await truyVan(
    'UPDATE ma_giam_gia SET dang_bat = $2 WHERE id = $1 RETURNING *',
    [id, docCoBat(dang_bat)]
  );
  res.json(timBanGhi(rows));
}

module.exports = { danhSach, tao, capNhat, batTat };
