const { pool } = require('../db');
const AppError = require('../utils/AppError');
const { tinhBaoGia } = require('../services/quoteService');
const { tinhGiamGia } = require('../services/pricing');
const { laNgayHopLe, soNguyenDuong: soNguyenDuongNgay, MUI_GIO_VN } = require('../utils/ngay');

const MA_LOI_MA_GIAM_GIA = new Set([
  'MA_KHONG_TON_TAI',
  'MA_TAT',
  'MA_HET_HAN',
  'MA_HET_LUOT',
  'CHUA_DU_DIEU_KIEN',
  'MA_KHONG_AP_DUNG',
]);

function soNguyenDuong(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * POST /api/ma-giam-gia/kiem-tra (P)
 * Luon tra 200 voi hop_le; loi du lieu mon/ban van la 400.
 */
async function kiemTra(req, res) {
  const body = req.body || {};
  const ma = typeof body.ma === 'string' ? body.ma.trim() : '';
  const banId = soNguyenDuong(body.ban_id);
  const dsMon = Array.isArray(body.mon) ? body.mon : body.items;

  if (!ma) throw new AppError(400, 'VALIDATION', 'Thieu ma giam gia');
  if (!banId) throw new AppError(400, 'VALIDATION', 'ban_id khong hop le');
  if (!Array.isArray(dsMon) || dsMon.length === 0) {
    throw new AppError(400, 'VALIDATION', 'Phai chon it nhat 1 mon');
  }

  const { ban, tongTienHang } = await tinhBaoGia(pool, banId, dsMon, null);

  const r = await pool.query('SELECT * FROM ma_giam_gia WHERE ma = $1', [ma]);
  if (r.rows.length === 0) {
    return res.json({
      hop_le: false,
      so_tien_giam: 0,
      thanh_tien: tongTienHang,
      loi: { code: 'MA_KHONG_TON_TAI', message: 'Ma giam gia khong ton tai' },
    });
  }

  try {
    const { tienGiam, thanhTien } = tinhGiamGia(
      r.rows[0],
      tongTienHang,
      ban.chi_nhanh_id,
      new Date()
    );
    return res.json({
      hop_le: true,
      so_tien_giam: tienGiam,
      thanh_tien: thanhTien,
    });
  } catch (err) {
    if (err.laAppError && MA_LOI_MA_GIAM_GIA.has(err.code)) {
      return res.json({
        hop_le: false,
        so_tien_giam: 0,
        thanh_tien: tongTienHang,
        loi: { code: err.code, message: err.message },
      });
    }
    throw err;
  }
}

// ===========================================================================
// Quan ly ma giam gia cho Admin (CHU_CHUOI tao/sua/xoa, QUAN_LY chi xem)
// ===========================================================================

const MA_RE = /^[A-Z0-9_-]{3,20}$/;
const TIEN_TOI_DA = 1000000000;
const LUOT_TOI_DA = 1000000;
const TRANG_THAI_HIEN_THI = ['DANG_BAT', 'TAT', 'HET_HAN', 'HET_LUOT', 'CHUA_BAT_DAU'];

/**
 * Trang thai de hien thi cho admin (khong luu trong DB).
 */
function trangThaiHienThi(row, bayGio = new Date()) {
  if (!row.dang_bat) return 'TAT';
  if (bayGio < new Date(row.tu_luc)) return 'CHUA_BAT_DAU';
  if (bayGio > new Date(row.den_luc)) return 'HET_HAN';
  if (Number(row.da_dung) >= Number(row.so_luot_toi_da)) return 'HET_LUOT';
  return 'DANG_BAT';
}

function docSoTien(value, ten, { toiThieu = 0 } = {}) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < toiThieu) {
    throw new AppError(400, 'VALIDATION', `${ten} phai la so nguyen >= ${toiThieu}`);
  }
  if (value > TIEN_TOI_DA) throw new AppError(400, 'VALIDATION', `${ten} qua lon`);
  return value;
}

/**
 * Kiem tra va chuan hoa body tao/sua ma giam gia. Ham thuan, khong cham DB.
 * Ngay gui len la YYYY-MM-DD, tinh theo gio Viet Nam, den_ngay tinh het ngay.
 */
function chuanHoaMaGiamGia(body) {
  const b = body || {};

  const ma = typeof b.ma === 'string' ? b.ma.trim().toUpperCase() : '';
  if (!MA_RE.test(ma)) {
    throw new AppError(400, 'VALIDATION', 'ma gom 3-20 ky tu chu hoa, so, gach noi hoac gach duoi');
  }

  if (!['PHAN_TRAM', 'SO_TIEN'].includes(b.loai_giam)) {
    throw new AppError(400, 'VALIDATION', 'loai_giam phai la PHAN_TRAM hoac SO_TIEN');
  }
  const giaTri = docSoTien(b.gia_tri, 'gia_tri', { toiThieu: 1 });
  if (b.loai_giam === 'PHAN_TRAM' && giaTri > 100) {
    throw new AppError(400, 'VALIDATION', 'Giam theo phan tram toi da 100');
  }

  const donToiThieu =
    b.don_toi_thieu === undefined || b.don_toi_thieu === null
      ? 0
      : docSoTien(b.don_toi_thieu, 'don_toi_thieu');

  // giam_toi_da chi co nghia voi PHAN_TRAM.
  let giamToiDa = null;
  if (b.loai_giam === 'PHAN_TRAM' && b.giam_toi_da !== undefined && b.giam_toi_da !== null) {
    giamToiDa = docSoTien(b.giam_toi_da, 'giam_toi_da', { toiThieu: 1 });
  }

  if (!laNgayHopLe(b.tu_ngay)) {
    throw new AppError(400, 'VALIDATION', 'tu_ngay phai la ngay dang YYYY-MM-DD');
  }
  if (!laNgayHopLe(b.den_ngay)) {
    throw new AppError(400, 'VALIDATION', 'den_ngay phai la ngay dang YYYY-MM-DD');
  }
  if (b.den_ngay < b.tu_ngay) {
    throw new AppError(400, 'VALIDATION', 'den_ngay phai lon hon hoac bang tu_ngay');
  }

  if (
    typeof b.so_luot_toi_da !== 'number' ||
    !Number.isSafeInteger(b.so_luot_toi_da) ||
    b.so_luot_toi_da < 1 ||
    b.so_luot_toi_da > LUOT_TOI_DA
  ) {
    throw new AppError(400, 'VALIDATION', `so_luot_toi_da phai tu 1 den ${LUOT_TOI_DA}`);
  }

  let chiNhanhId = null;
  if (b.chi_nhanh_id !== undefined && b.chi_nhanh_id !== null) {
    chiNhanhId = typeof b.chi_nhanh_id === 'number' ? soNguyenDuongNgay(b.chi_nhanh_id) : null;
    if (chiNhanhId === null) {
      throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
    }
  }

  if (b.dang_bat !== undefined && typeof b.dang_bat !== 'boolean') {
    throw new AppError(400, 'VALIDATION', 'dang_bat phai la true/false');
  }

  return {
    ma,
    loai_giam: b.loai_giam,
    gia_tri: giaTri,
    don_toi_thieu: donToiThieu,
    giam_toi_da: giamToiDa,
    tu_ngay: b.tu_ngay,
    den_ngay: b.den_ngay,
    so_luot_toi_da: b.so_luot_toi_da,
    chi_nhanh_id: chiNhanhId,
    dang_bat: b.dang_bat === undefined ? true : b.dang_bat,
  };
}

const CAU_CHON_MA = `
  SELECT m.id, m.ma, m.loai_giam, m.gia_tri, m.don_toi_thieu, m.giam_toi_da,
         m.tu_luc, m.den_luc,
         to_char(m.tu_luc AT TIME ZONE '${MUI_GIO_VN}', 'YYYY-MM-DD') AS tu_ngay,
         to_char(m.den_luc AT TIME ZONE '${MUI_GIO_VN}', 'YYYY-MM-DD') AS den_ngay,
         m.so_luot_toi_da, m.da_dung, m.chi_nhanh_id, cn.ten AS chi_nhanh_ten,
         m.dang_bat, m.tao_luc
    FROM ma_giam_gia m
    LEFT JOIN chi_nhanh cn ON cn.id = m.chi_nhanh_id`;

function dinhDangMa(row) {
  return { ...row, trang_thai_hien_thi: trangThaiHienThi(row) };
}

function docId(value) {
  const id = soNguyenDuong(value);
  if (!id) throw new AppError(400, 'VALIDATION', 'id khong hop le');
  return id;
}

async function docMaTheoId(id) {
  const r = await pool.query(`${CAU_CHON_MA} WHERE m.id = $1`, [id]);
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay ma giam gia');
  return r.rows[0];
}

/** QUAN_LY chi duoc thay ma toan chuoi + ma cua chi nhanh minh. */
function quanLyXemDuoc(req, row) {
  if (req.nguoiDung.vai_tro !== 'QUAN_LY') return true;
  return row.chi_nhanh_id === null || Number(row.chi_nhanh_id) === Number(req.nguoiDung.chi_nhanh_id);
}

async function kiemTraChiNhanhTonTai(chiNhanhId) {
  if (chiNhanhId === null) return;
  const r = await pool.query('SELECT 1 FROM chi_nhanh WHERE id = $1', [chiNhanhId]);
  if (r.rows.length === 0) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong ton tai');
  }
}

function chuyenLoiTrungMa(err) {
  if (err.code === '23505' && String(err.constraint || '').includes('ma')) {
    return new AppError(409, 'MA_DA_TON_TAI', 'Ma giam gia da ton tai');
  }
  return err;
}

const GIO_VN_TU = `($6::date::timestamp AT TIME ZONE '${MUI_GIO_VN}')`;
const GIO_VN_DEN = `((($7::date + 1)::timestamp AT TIME ZONE '${MUI_GIO_VN}') - interval '1 second')`;

/**
 * GET /api/ma-giam-gia?trang_thai=&chi_nhanh_id=&q=   (QUAN_LY, CHU_CHUOI)
 */
async function danhSach(req, res) {
  const q = req.query;
  const dk = [];
  const params = [];

  if (req.nguoiDung.vai_tro === 'QUAN_LY') {
    params.push(Number(req.nguoiDung.chi_nhanh_id));
    dk.push(`(m.chi_nhanh_id IS NULL OR m.chi_nhanh_id = $${params.length})`);
  } else if (q.chi_nhanh_id !== undefined && q.chi_nhanh_id !== '') {
    const cn = soNguyenDuong(q.chi_nhanh_id);
    if (!cn) throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
    params.push(cn);
    dk.push(`(m.chi_nhanh_id IS NULL OR m.chi_nhanh_id = $${params.length})`);
  }

  if (typeof q.q === 'string' && q.q.trim()) {
    params.push(`%${q.q.trim().toUpperCase().replace(/[\\%_]/g, '\\$&')}%`);
    dk.push(`upper(m.ma) LIKE $${params.length}`);
  }

  if (q.trang_thai !== undefined && q.trang_thai !== '' && !TRANG_THAI_HIEN_THI.includes(q.trang_thai)) {
    throw new AppError(400, 'VALIDATION', 'trang_thai khong hop le');
  }

  const where = dk.length ? ` WHERE ${dk.join(' AND ')}` : '';
  const r = await pool.query(`${CAU_CHON_MA}${where} ORDER BY m.den_luc DESC, m.id DESC LIMIT 500`, params);
  let ds = r.rows.map(dinhDangMa);
  if (q.trang_thai) ds = ds.filter((x) => x.trang_thai_hien_thi === q.trang_thai);
  res.json(ds);
}

/**
 * GET /api/ma-giam-gia/:id
 */
async function chiTiet(req, res) {
  const row = await docMaTheoId(docId(req.params.id));
  if (!quanLyXemDuoc(req, row)) throw new AppError(403, 'FORBIDDEN', 'Khong du quyen');
  res.json(dinhDangMa(row));
}

/**
 * POST /api/ma-giam-gia   (CHU_CHUOI)
 */
async function tao(req, res) {
  const d = chuanHoaMaGiamGia(req.body);
  await kiemTraChiNhanhTonTai(d.chi_nhanh_id);
  let id;
  try {
    const r = await pool.query(
      `INSERT INTO ma_giam_gia
         (ma, loai_giam, gia_tri, don_toi_thieu, giam_toi_da, tu_luc, den_luc,
          so_luot_toi_da, chi_nhanh_id, dang_bat)
       VALUES ($1, $2, $3, $4, $5, ${GIO_VN_TU}, ${GIO_VN_DEN}, $8, $9, $10)
       RETURNING id`,
      [d.ma, d.loai_giam, d.gia_tri, d.don_toi_thieu, d.giam_toi_da, d.tu_ngay, d.den_ngay,
        d.so_luot_toi_da, d.chi_nhanh_id, d.dang_bat]
    );
    id = r.rows[0].id;
  } catch (err) {
    throw chuyenLoiTrungMa(err);
  }
  res.status(201).json(dinhDangMa(await docMaTheoId(id)));
}

/**
 * PUT /api/ma-giam-gia/:id   (CHU_CHUOI) — gui du toan bo truong nhu luc tao.
 * Ma da duoc dung thi khong doi ma/loai/gia tri de lich su don khong bi sai y nghia.
 */
async function capNhat(req, res) {
  const id = docId(req.params.id);
  const cu = await docMaTheoId(id);
  const d = chuanHoaMaGiamGia(req.body);
  await kiemTraChiNhanhTonTai(d.chi_nhanh_id);

  if (Number(cu.da_dung) > 0) {
    if (d.ma !== cu.ma || d.loai_giam !== cu.loai_giam || d.gia_tri !== Number(cu.gia_tri)) {
      throw new AppError(409, 'MA_DA_SU_DUNG', 'Ma da duoc su dung, khong doi duoc ma, loai giam va gia tri');
    }
    if (d.so_luot_toi_da < Number(cu.da_dung)) {
      throw new AppError(400, 'VALIDATION', 'so_luot_toi_da khong duoc nho hon so luot da dung');
    }
  }

  try {
    await pool.query(
      `UPDATE ma_giam_gia
          SET ma = $1, loai_giam = $2, gia_tri = $3, don_toi_thieu = $4, giam_toi_da = $5,
              tu_luc = ${GIO_VN_TU}, den_luc = ${GIO_VN_DEN},
              so_luot_toi_da = $8, chi_nhanh_id = $9, dang_bat = $10
        WHERE id = $11`,
      [d.ma, d.loai_giam, d.gia_tri, d.don_toi_thieu, d.giam_toi_da, d.tu_ngay, d.den_ngay,
        d.so_luot_toi_da, d.chi_nhanh_id, d.dang_bat, id]
    );
  } catch (err) {
    throw chuyenLoiTrungMa(err);
  }
  res.json(dinhDangMa(await docMaTheoId(id)));
}

/**
 * PATCH /api/ma-giam-gia/:id/bat-tat   body { dang_bat: boolean }   (CHU_CHUOI)
 */
async function batTat(req, res) {
  const id = docId(req.params.id);
  if (typeof req.body?.dang_bat !== 'boolean') {
    throw new AppError(400, 'VALIDATION', 'dang_bat phai la true/false');
  }
  const r = await pool.query('UPDATE ma_giam_gia SET dang_bat = $1 WHERE id = $2', [req.body.dang_bat, id]);
  if (r.rowCount === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay ma giam gia');
  res.json(dinhDangMa(await docMaTheoId(id)));
}

/**
 * DELETE /api/ma-giam-gia/:id   (CHU_CHUOI) — chi xoa ma chua tung duoc dung.
 */
async function xoa(req, res) {
  const id = docId(req.params.id);
  const cu = await docMaTheoId(id);
  const dung = await pool.query('SELECT 1 FROM don_hang WHERE ma_giam_gia_id = $1 LIMIT 1', [id]);
  if (Number(cu.da_dung) > 0 || dung.rows.length > 0) {
    throw new AppError(409, 'MA_DA_SU_DUNG', 'Ma da duoc su dung, hay tat ma thay vi xoa');
  }
  await pool.query('DELETE FROM ma_giam_gia WHERE id = $1', [id]);
  res.status(204).end();
}

module.exports = {
  kiemTra,
  danhSach,
  chiTiet,
  tao,
  capNhat,
  batTat,
  xoa,
  // de test
  chuanHoaMaGiamGia,
  trangThaiHienThi,
};
