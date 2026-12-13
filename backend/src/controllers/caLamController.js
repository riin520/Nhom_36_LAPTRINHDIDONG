const { truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh } = require('../middleware/auth');
const { docKhoangNgay, soNguyenDuong } = require('../utils/ngay');

const TIEN_TOI_DA = 1000000000000; // 1 nghin ty, chan nhap nham them so 0
const GHI_CHU_TOI_DA = 500;
const LIMIT_MAC_DINH = 100;
const LIMIT_TOI_DA = 200;

// ---------------------------------------------------------------------------
// Ham thuan (khong cham DB) — de test don vi.
// ---------------------------------------------------------------------------

/**
 * Doc so tien nguyen >= 0. undefined => null neu khong bat buoc.
 */
function docTien(value, ten, { batBuoc = false } = {}) {
  if (value === undefined || value === null) {
    if (batBuoc) throw new AppError(400, 'VALIDATION', `${ten} la bat buoc`);
    return null;
  }
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new AppError(400, 'VALIDATION', `${ten} phai la so nguyen >= 0`);
  }
  if (value > TIEN_TOI_DA) {
    throw new AppError(400, 'VALIDATION', `${ten} qua lon`);
  }
  return value;
}

function docGhiChu(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new AppError(400, 'VALIDATION', 'ghi_chu phai la chuoi');
  }
  const s = value.trim();
  if (s.length > GHI_CHU_TOI_DA) {
    throw new AppError(400, 'VALIDATION', `ghi_chu toi da ${GHI_CHU_TOI_DA} ky tu`);
  }
  return s || null;
}

/**
 * Quy tac chot ca (docs/use-case.md UC-04):
 *   tien_mat_ky_vong = tien_dau_ca + tong don TIEN_MAT da hoan tat
 *   tien_chenh_lech  = tien_mat_thuc_te - tien_mat_ky_vong   (am = thieu tien)
 * Tien chuyen khoan chi doi chieu: chenh_lech_ck = ck_thuc_te - ck_ky_vong.
 * Neu app khong gui so thuc te thi coi nhu khop ky vong.
 */
function tinhChotCa({ tienDauCa, tienMatHeThong, tienCkHeThong, tienMatThucTe, tienCkThucTe }) {
  const tienMatKyVong = tienDauCa + tienMatHeThong;
  const tienCkKyVong = tienCkHeThong;
  const matTT = tienMatThucTe === null || tienMatThucTe === undefined ? tienMatKyVong : tienMatThucTe;
  const ckTT = tienCkThucTe === null || tienCkThucTe === undefined ? tienCkKyVong : tienCkThucTe;
  return {
    tienMatKyVong,
    tienCkKyVong,
    tienMatThucTe: matTT,
    tienCkThucTe: ckTT,
    tienChenhLech: matTT - tienMatKyVong,
    chenhLechCk: ckTT - tienCkKyVong,
  };
}

/**
 * Chuyen 1 dong SQL (xem CAU_TRUY_VAN) sang JSON tra ve cho app.
 * Ca dang mo: so tam tinh tu don hang. Ca da dong: lay anh chup luc chot.
 */
function dinhDangCa(r) {
  const daDong = r.trang_thai === 'DA_DONG';
  const tienDauCa = Number(r.tien_dau_ca);
  const matHeThong = Number(r.tien_mat_he_thong);
  const ckHeThong = Number(r.tien_ck_he_thong);

  const tinh = tinhChotCa({
    tienDauCa,
    tienMatHeThong: matHeThong,
    tienCkHeThong: ckHeThong,
    tienMatThucTe: daDong ? r.tien_mat_thuc_te : null,
    tienCkThucTe: daDong ? r.tien_ck_thuc_te : null,
  });

  return {
    id: r.id,
    chi_nhanh_id: r.chi_nhanh_id,
    chi_nhanh_ten: r.chi_nhanh_ten,
    nguoi_dung_id: r.nguoi_dung_id,
    nhan_vien_ten: r.nhan_vien_ten,
    trang_thai: r.trang_thai,
    mo_luc: r.mo_luc,
    dong_luc: r.dong_luc,
    ghi_chu: r.ghi_chu,
    tien_dau_ca: tienDauCa,
    doanh_thu_ca: daDong && r.doanh_thu_ca !== null ? Number(r.doanh_thu_ca) : Number(r.doanh_thu_he_thong),
    so_don_hoan_tat: Number(r.so_don_hoan_tat),
    so_don_huy: Number(r.so_don_huy),
    so_don_dang_xu_ly: Number(r.so_don_dang_xu_ly),
    tong_tien_giam: Number(r.tong_tien_giam),
    tien_mat_he_thong: matHeThong,
    tien_mat_ky_vong: daDong && r.tien_mat_ky_vong !== null ? Number(r.tien_mat_ky_vong) : tinh.tienMatKyVong,
    tien_ck_ky_vong: tinh.tienCkKyVong,
    // Ca dang mo: chua co so thuc te / chenh lech.
    tien_mat_thuc_te: daDong ? tinh.tienMatThucTe : null,
    tien_ck_thuc_te: daDong ? tinh.tienCkThucTe : null,
    tien_chenh_lech: daDong ? (r.tien_chenh_lech !== null ? Number(r.tien_chenh_lech) : tinh.tienChenhLech) : null,
    chenh_lech_ck: daDong ? tinh.chenhLechCk : null,
  };
}

// ---------------------------------------------------------------------------
// Truy van chung
// ---------------------------------------------------------------------------

const CAU_TRUY_VAN = `
  SELECT c.id, c.chi_nhanh_id, cn.ten AS chi_nhanh_ten,
         c.nguoi_dung_id, nd.ho_ten AS nhan_vien_ten,
         c.tien_dau_ca, c.mo_luc, c.dong_luc, c.trang_thai, c.ghi_chu,
         c.doanh_thu_ca, c.tien_mat_ky_vong, c.tien_mat_thuc_te,
         c.tien_ck_thuc_te, c.tien_chenh_lech,
         s.doanh_thu AS doanh_thu_he_thong,
         s.tien_mat AS tien_mat_he_thong,
         s.tien_ck AS tien_ck_he_thong,
         s.so_don_hoan_tat, s.so_don_huy, s.so_don_dang_xu_ly, s.tong_tien_giam
    FROM ca_lam c
    JOIN chi_nhanh cn ON cn.id = c.chi_nhanh_id
    JOIN nguoi_dung nd ON nd.id = c.nguoi_dung_id
    LEFT JOIN LATERAL (
      SELECT
        COALESCE(sum(d.thanh_tien) FILTER (WHERE d.trang_thai = 'HOAN_TAT'), 0) AS doanh_thu,
        COALESCE(sum(d.thanh_tien) FILTER (WHERE d.trang_thai = 'HOAN_TAT'
                                             AND d.phuong_thuc_tt = 'TIEN_MAT'), 0) AS tien_mat,
        COALESCE(sum(d.thanh_tien) FILTER (WHERE d.trang_thai = 'HOAN_TAT'
                                             AND d.phuong_thuc_tt = 'CHUYEN_KHOAN'), 0) AS tien_ck,
        COALESCE(sum(d.tien_giam) FILTER (WHERE d.trang_thai = 'HOAN_TAT'), 0) AS tong_tien_giam,
        count(*) FILTER (WHERE d.trang_thai = 'HOAN_TAT') AS so_don_hoan_tat,
        count(*) FILTER (WHERE d.trang_thai = 'HUY') AS so_don_huy,
        count(*) FILTER (WHERE d.trang_thai IN ('CHO_PHA', 'DANG_PHA')) AS so_don_dang_xu_ly
        FROM don_hang d
       WHERE d.ca_lam_id = c.id
    ) s ON TRUE`;

async function docCaTheoId(id, client = null) {
  const chayTruyVan = client ? (t, p) => client.query(t, p) : truyVan;
  const r = await chayTruyVan(`${CAU_TRUY_VAN} WHERE c.id = $1`, [id]);
  return r.rows.length ? dinhDangCa(r.rows[0]) : null;
}

/**
 * Chi nhanh ma request duoc phep thao tac.
 * QUAN_LY: luon la chi nhanh cua minh (tham so gui len, neu co, phai trung).
 * CHU_CHUOI: lay tu tham so; batBuoc=false thi cho phep null (ca chuoi).
 */
function xacDinhChiNhanh(req, thamSo, { batBuoc }) {
  const nd = req.nguoiDung;
  const coThamSo = thamSo !== undefined && thamSo !== null && thamSo !== '';
  const yeuCau = coThamSo ? soNguyenDuong(thamSo) : null;
  if (coThamSo && yeuCau === null) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
  }

  if (nd.vai_tro === 'QUAN_LY') {
    const cn = Number(nd.chi_nhanh_id);
    if (!Number.isInteger(cn) || cn <= 0) {
      throw new AppError(403, 'FORBIDDEN', 'Quan ly chua duoc gan chi nhanh');
    }
    if (yeuCau !== null) kiemTraChiNhanh(req, yeuCau);
    return cn;
  }
  if (yeuCau === null && batBuoc) {
    throw new AppError(400, 'VALIDATION', 'Thieu chi_nhanh_id');
  }
  return yeuCau;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

/**
 * GET /api/ca-lam/hien-tai?chi_nhanh_id=   (QUAN_LY, CHU_CHUOI)
 * QUAN_LY: ca dang mo cua chi nhanh minh. CHU_CHUOI: bat buoc chi_nhanh_id.
 */
async function hienTai(req, res) {
  const cn = xacDinhChiNhanh(req, req.query.chi_nhanh_id, { batBuoc: true });
  const r = await truyVan(
    `${CAU_TRUY_VAN} WHERE c.trang_thai = 'DANG_MO' AND c.chi_nhanh_id = $1 ORDER BY c.id LIMIT 1`,
    [cn]
  );
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong co ca dang mo');
  res.json(dinhDangCa(r.rows[0]));
}

/**
 * POST /api/ca-lam/mo   body { tien_dau_ca, ghi_chu? }   (QUAN_LY)
 */
async function moCa(req, res) {
  const cn = xacDinhChiNhanh(req, req.body?.chi_nhanh_id, { batBuoc: true });
  const tienDauCa = docTien(req.body?.tien_dau_ca, 'tien_dau_ca', { batBuoc: true });
  const ghiChu = docGhiChu(req.body?.ghi_chu);

  const chiNhanh = await truyVan('SELECT dang_hoat_dong FROM chi_nhanh WHERE id = $1', [cn]);
  if (chiNhanh.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Chi nhanh khong ton tai');
  if (!chiNhanh.rows[0].dang_hoat_dong) {
    throw new AppError(409, 'CHI_NHANH_NGUNG_HOAT_DONG', 'Chi nhanh dang tam ngung hoat dong');
  }

  let id;
  try {
    const r = await truyVan(
      `INSERT INTO ca_lam (chi_nhanh_id, nguoi_dung_id, tien_dau_ca, ghi_chu)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [cn, req.nguoiDung.id, tienDauCa, ghiChu]
    );
    id = r.rows[0].id;
  } catch (err) {
    if (err.code === '23505' && String(err.constraint || '').startsWith('ux_ca_lam_mo')) {
      const rieng = err.constraint === 'ux_ca_lam_mo_theo_nguoi_dung';
      throw new AppError(
        409,
        'DA_CO_CA_MO',
        rieng ? 'Ban dang co mot ca chua chot' : 'Chi nhanh dang co ca chua chot'
      );
    }
    throw err;
  }
  res.status(201).json(await docCaTheoId(id));
}

/**
 * PATCH /api/ca-lam/:id/chot   body { tien_mat_thuc_te?, tien_ck_thuc_te?, ghi_chu? }   (QUAN_LY)
 * So lieu he thong do server tinh, khong tin so app gui.
 */
async function chotCa(req, res) {
  const caId = soNguyenDuong(req.params.id);
  if (caId === null) throw new AppError(400, 'VALIDATION', 'id khong hop le');
  const body = req.body || {};
  const matTT = docTien(body.tien_mat_thuc_te, 'tien_mat_thuc_te');
  const ckTT = docTien(body.tien_ck_thuc_te, 'tien_ck_thuc_te');
  const ghiChu = docGhiChu(body.ghi_chu);

  const ketQua = await trongGiaoDich(async (client) => {
    const ca = await client.query(
      `SELECT id, chi_nhanh_id, trang_thai, tien_dau_ca FROM ca_lam WHERE id = $1 FOR UPDATE`,
      [caId]
    );
    if (ca.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay ca lam');
    const row = ca.rows[0];
    // QUAN_LY chi duoc chot ca cua chi nhanh minh.
    kiemTraChiNhanh(req, row.chi_nhanh_id);
    if (row.trang_thai !== 'DANG_MO') {
      throw new AppError(409, 'CA_DA_DONG', 'Ca da ket thuc');
    }

    const chuaXong = await client.query(
      `SELECT ma_don FROM don_hang
        WHERE ca_lam_id = $1 AND trang_thai IN ('CHO_PHA', 'DANG_PHA')
        ORDER BY ma_don`,
      [caId]
    );
    if (chuaXong.rows.length > 0) {
      const maDon = chuaXong.rows.map((x) => String(x.ma_don));
      const loi = new AppError(
        409,
        'CON_DON_CHUA_KET_THUC',
        `Con don chua ket thuc: ${maDon.join(', ')}`
      );
      loi.ma_don = maDon;
      throw loi;
    }

    const tong = await client.query(
      `SELECT
         COALESCE(sum(thanh_tien) FILTER (WHERE phuong_thuc_tt = 'TIEN_MAT'), 0) AS tien_mat,
         COALESCE(sum(thanh_tien) FILTER (WHERE phuong_thuc_tt = 'CHUYEN_KHOAN'), 0) AS tien_ck,
         COALESCE(sum(thanh_tien), 0) AS doanh_thu
         FROM don_hang
        WHERE ca_lam_id = $1 AND trang_thai = 'HOAN_TAT'`,
      [caId]
    );
    const t = tong.rows[0];
    const kq = tinhChotCa({
      tienDauCa: Number(row.tien_dau_ca),
      tienMatHeThong: Number(t.tien_mat),
      tienCkHeThong: Number(t.tien_ck),
      tienMatThucTe: matTT,
      tienCkThucTe: ckTT,
    });

    const upd = await client.query(
      `UPDATE ca_lam
          SET trang_thai = 'DA_DONG', dong_luc = GREATEST(now(), mo_luc),
              doanh_thu_ca = $1, tien_mat_ky_vong = $2,
              tien_mat_thuc_te = $3, tien_ck_thuc_te = $4, tien_chenh_lech = $5,
              ghi_chu = CASE WHEN $7::text IS NULL THEN ghi_chu
                             ELSE concat_ws(E'\\n', ghi_chu, $7::text) END
        WHERE id = $6 AND trang_thai = 'DANG_MO'`,
      [Number(t.doanh_thu), kq.tienMatKyVong, kq.tienMatThucTe, kq.tienCkThucTe, kq.tienChenhLech, caId, ghiChu]
    );
    if (upd.rowCount === 0) throw new AppError(409, 'CA_DA_DONG', 'Ca da ket thuc');

    return docCaTheoId(caId, client);
  });

  res.json(ketQua);
}

/**
 * GET /api/ca-lam?chi_nhanh_id=&nguoi_dung_id=&trang_thai=&tu=&den=&limit=&offset=
 * QUAN_LY bi ep ve chi nhanh minh; CHU_CHUOI khong truyen chi_nhanh_id = tat ca.
 */
async function layLichSu(req, res) {
  const q = req.query;
  const dk = [];
  const params = [];
  const them = (sql, v) => {
    params.push(v);
    dk.push(sql.replace('?', `$${params.length}`));
  };

  const cn = xacDinhChiNhanh(req, q.chi_nhanh_id, { batBuoc: false });
  if (cn !== null) them('c.chi_nhanh_id = ?', cn);

  if (q.nguoi_dung_id !== undefined && q.nguoi_dung_id !== '') {
    const nv = soNguyenDuong(q.nguoi_dung_id);
    if (nv === null) throw new AppError(400, 'VALIDATION', 'nguoi_dung_id khong hop le');
    them('c.nguoi_dung_id = ?', nv);
  }

  if (q.trang_thai !== undefined && q.trang_thai !== '') {
    if (!['DANG_MO', 'DA_DONG'].includes(q.trang_thai)) {
      throw new AppError(400, 'VALIDATION', 'trang_thai khong hop le');
    }
    them('c.trang_thai = ?', q.trang_thai);
  }

  const { tu, den } = docKhoangNgay(q, { batBuoc: false });
  if (tu) them("c.mo_luc >= (?::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')", tu);
  if (den) them("c.mo_luc < ((?::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')", den);

  let limit = LIMIT_MAC_DINH;
  if (q.limit !== undefined && q.limit !== '') {
    limit = soNguyenDuong(q.limit);
    if (limit === null || limit > LIMIT_TOI_DA) {
      throw new AppError(400, 'VALIDATION', `limit phai tu 1 den ${LIMIT_TOI_DA}`);
    }
  }
  let offset = 0;
  if (q.offset !== undefined && q.offset !== '') {
    if (!/^\d+$/.test(String(q.offset))) {
      throw new AppError(400, 'VALIDATION', 'offset khong hop le');
    }
    offset = Number(q.offset);
  }

  const where = dk.length ? ` WHERE ${dk.join(' AND ')}` : '';
  params.push(limit, offset);
  const r = await truyVan(
    `${CAU_TRUY_VAN}${where} ORDER BY c.mo_luc DESC, c.id DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json(r.rows.map(dinhDangCa));
}

module.exports = {
  hienTai,
  moCa,
  chotCa,
  layLichSu,
  // de test
  tinhChotCa,
  dinhDangCa,
  docTien,
  docGhiChu,
  xacDinhChiNhanh,
};
