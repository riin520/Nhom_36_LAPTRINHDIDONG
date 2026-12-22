const { truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { laId } = require('../utils/orderInput');
const { docIdDb } = require('../services/pricing');
const { CHI_NHANH_BO_SUNG, AP_DUNG_CHI_NHANH } = require('../services/voucherScope');

const TRUONG_CAU_HINH = [
  'loai_giam', 'gia_tri', 'don_toi_thieu', 'giam_toi_da',
  'tu_luc', 'den_luc', 'so_luot_toi_da', 'chi_nhanh_id', 'pham_vi', 'chi_nhanh_ids',
];
const TRUONG_TAO = ['ma', ...TRUONG_CAU_HINH, 'dang_bat'];
const THOI_DIEM_ISO = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}(?::?\d{2})?)$/;

function loiDuLieu(truong) {
  return new AppError(400, 'VALIDATION', truong + ' không hợp lệ');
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
  const { loai_giam, giam_toi_da } = body;
  if (!['PHAN_TRAM', 'SO_TIEN'].includes(loai_giam)) throw loiDuLieu('loai_giam');
  const giaTri = docSoNguyen(body.gia_tri, 'gia_tri', 1, loai_giam === 'PHAN_TRAM' ? 100 : undefined);
  const donToiThieu = docSoNguyen(body.don_toi_thieu, 'don_toi_thieu', 0);
  if (loai_giam === 'SO_TIEN' && giam_toi_da !== null) throw loiDuLieu('giam_toi_da');
  const giamToiDa = giam_toi_da === null ? null : docSoNguyen(giam_toi_da, 'giam_toi_da', 1);
  const tuLuc = docThoiDiem(body.tu_luc, 'tu_luc');
  const denLuc = docThoiDiem(body.den_luc, 'den_luc');
  if (denLuc <= tuLuc) throw loiDuLieu('den_luc');
  const soLuotToiDa = docSoNguyen(body.so_luot_toi_da, 'so_luot_toi_da', 1, 2147483647);
  return [loai_giam, giaTri, donToiThieu, giamToiDa, tuLuc, denLuc, soLuotToiDa];
}

function timBanGhi(rows) {
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy mã giảm giá');
  return rows[0];
}

function docPhamVi(body, macDinhToanChuoi = false) {
  if (!Object.hasOwn(body, 'pham_vi') && !Object.hasOwn(body, 'chi_nhanh_ids')) {
    if (body.chi_nhanh_id === null || (macDinhToanChuoi && !Object.hasOwn(body, 'chi_nhanh_id'))) return [];
    return [docSoNguyen(body.chi_nhanh_id, 'chi_nhanh_id', 1)];
  }
  if (Object.hasOwn(body, 'chi_nhanh_id')) throw loiDuLieu('pham_vi');
  if (body.pham_vi === 'TOAN_CHUOI' && !Object.hasOwn(body, 'chi_nhanh_ids')) return [];
  const ids = body.chi_nhanh_ids;
  if (body.pham_vi !== 'CHI_NHANH' || !Array.isArray(ids) || !ids.length ||
      !ids.every(laId) || new Set(ids).size !== ids.length) throw loiDuLieu('chi_nhanh_ids');
  return [...ids].sort((a, b) => a - b);
}

function dto(row, boSung = row.chi_nhanh_bo_sung || []) {
  const { phien_ban_cau_hinh, chi_nhanh_bo_sung, ...fields } = row;
  const anchor = fields.chi_nhanh_id;
  return {
    ...fields,
    pham_vi: anchor === null ? 'TOAN_CHUOI' : 'CHI_NHANH',
    chi_nhanh_ids: anchor === null ? [] : [anchor, ...boSung].map(docIdDb).sort((a, b) => a - b),
  };
}

function nemLoiGhi(err) {
  if (err.code === '23503' && ['fk_ma_giam_gia_chi_nhanh', 'ma_giam_gia_chi_nhanh_chi_nhanh_id_fkey'].includes(err.constraint)) {
    throw new AppError(404, 'CHI_NHANH_KHONG_TON_TAI', 'Chi nhánh không tồn tại');
  }
  throw err;
}

async function themChiNhanh(client, id, ids) {
  if (ids.length < 2) return;
  await client.query(
    `INSERT INTO ma_giam_gia_chi_nhanh (ma_giam_gia_id, chi_nhanh_moc_id, chi_nhanh_id)
     SELECT $1, $2, cn.id FROM unnest($3::bigint[]) AS cn(id)`,
    [id, ids[0], ids.slice(1)]
  );
}

async function danhSach(req, res) {
  const manager = req.nguoiDung.vai_tro === 'QUAN_LY';
  const chiNhanhId = manager ? req.nguoiDung.chi_nhanh_id : null;
  if (manager && !laId(chiNhanhId)) throw new AppError(403, 'FORBIDDEN', 'Không xác định được chi nhánh quản lý');
  const { rows } = await truyVan(
    `SELECT ma_giam_gia.*, ${CHI_NHANH_BO_SUNG} FROM ma_giam_gia
      WHERE ($1::bigint IS NULL OR ${AP_DUNG_CHI_NHANH}) ORDER BY id DESC`,
    [chiNhanhId]
  );
  res.json(rows.map(row => dto(row)));
}

async function tao(req, res) {
  const body = docBody(req, TRUONG_TAO);
  const ma = typeof body.ma === 'string' ? body.ma.trim() : '';
  if (!ma || [...ma].length > 20 || /[\0\uD800-\uDFFF]/u.test(ma)) throw loiDuLieu('ma');
  const thamSo = docThamSoCauHinh({ don_toi_thieu: 0, giam_toi_da: null, ...body });
  const ids = docPhamVi(body, true);
  const dangBat = docCoBat(Object.hasOwn(body, 'dang_bat') ? body.dang_bat : true);
  try {
    const moi = await trongGiaoDich(async client => {
      const { rows: [row] } = await client.query(
        `INSERT INTO ma_giam_gia
           (ma, loai_giam, gia_tri, don_toi_thieu, giam_toi_da, tu_luc, den_luc,
            so_luot_toi_da, chi_nhanh_id, dang_bat)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
        [ma, ...thamSo, ids[0] ?? null, dangBat]
      );
      await themChiNhanh(client, row.id, ids);
      return dto(row, ids.slice(1));
    });
    res.status(201).json(moi);
  } catch (err) {
    nemLoiGhi(err);
  }
}

async function capNhat(req, res) {
  const id = docId(req.params.id);
  const body = docBody(req, TRUONG_CAU_HINH);
  const thamSo = docThamSoCauHinh(body);
  const ids = docPhamVi(body);
  try {
    const sau = await trongGiaoDich(async client => {
      const { rows } = await client.query(
        'SELECT da_dung FROM ma_giam_gia WHERE id = $1 FOR UPDATE', [id]
      );
      const cu = timBanGhi(rows);
      if (body.so_luot_toi_da < cu.da_dung) {
        throw new AppError(409, 'SO_LUOT_NHO_HON_DA_DUNG', 'Số lượt tối đa nhỏ hơn số lượt đã dùng');
      }
      const { rows: [state] } = await client.query(
        `SELECT dang_bat AND clock_timestamp() BETWEEN tu_luc AND den_luc
                  AND da_dung < so_luot_toi_da AS dang_ap_dung,
                ${CHI_NHANH_BO_SUNG}
           FROM ma_giam_gia WHERE id = $1`, [id]
      );
      if (state.dang_ap_dung) {
        throw new AppError(409, 'MA_DANG_AP_DUNG', 'Hãy tắt mã trước khi sửa cấu hình đang áp dụng');
      }
      if (state.chi_nhanh_bo_sung.length && !Object.hasOwn(body, 'pham_vi')) {
        throw loiDuLieu('pham_vi');
      }
      if (state.chi_nhanh_bo_sung.length) {
        await client.query('DELETE FROM ma_giam_gia_chi_nhanh WHERE ma_giam_gia_id = $1', [id]);
      }
      const { rows: [ketQua] } = await client.query(
        `UPDATE ma_giam_gia
            SET loai_giam = $2, gia_tri = $3, don_toi_thieu = $4, giam_toi_da = $5,
                tu_luc = $6, den_luc = $7, so_luot_toi_da = $8, chi_nhanh_id = $9,
                phien_ban_cau_hinh = phien_ban_cau_hinh + 1
          WHERE id = $1 RETURNING *`,
        [id, ...thamSo, ids[0] ?? null]
      );
      await themChiNhanh(client, id, ids);
      return dto(ketQua, ids.slice(1));
    });
    res.json(sau);
  } catch (err) {
    nemLoiGhi(err);
  }
}

async function batTat(req, res) {
  const id = docId(req.params.id);
  const { dang_bat } = docBody(req, ['dang_bat']);
  const sau = await trongGiaoDich(async client => {
    timBanGhi((await client.query(
      `UPDATE ma_giam_gia SET dang_bat = $2,
           phien_ban_cau_hinh = phien_ban_cau_hinh + CASE WHEN dang_bat <> $2 THEN 1 ELSE 0 END
        WHERE id = $1 RETURNING id`, [id, docCoBat(dang_bat)]
    )).rows);
    const { rows } = await client.query(
      `SELECT ma_giam_gia.*, ${CHI_NHANH_BO_SUNG} FROM ma_giam_gia WHERE id = $1`, [id]
    );
    return dto(timBanGhi(rows));
  });
  res.json(sau);
}

module.exports = { danhSach, tao, capNhat, batTat };
