const { pool, truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { choPhep, kiemTraChiNhanh } = require('../middleware/auth');

function soNgie(value, ten) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) {
    throw new AppError(400, 'VALIDATION', `${ten} phai la so nguyen >= 0`);
  }
  return n;
}

function chScope(req) {
  const vaiTro = req.nguoiDung.vai_tro;
  if (!['QUAN_LY', 'CHU_CHUOI'].includes(vaiTro)) {
    throw new AppError(403, 'FORBIDDEN', 'Khong du quyen');
  }
  if (vaiTro === 'QUAN_LY') {
    const cn = Number(req.nguoiDung.chi_nhanh_id);
    if (!Number.isInteger(cn)) throw new AppError(403, 'FORBIDDEN', 'Quant ly khon co chi nhanh');
    kiemTraChiNhanh(req, cn);
  }
  return vaiTro;
}

function kiemTraBang(value, bang, ten) {
  if (bang.includes(value)) return value;
  throw new AppError(400, 'VALIDATION', `${ten} khong hop le`);
}

function laNgay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : value;
}

const CAU_HINH_SO_LIEU = `
  SELECT
    c.id, c.chi_nhanh_id, c.nguoi_dung_id, c.tien_dau_ca,
    c.mo_luc, c.dong_luc, c.trang_thai, c.ghi_chu,
    COALESCE(s.doanh_thu_ca, 0) AS doanh_thu_ca,
    COALESCE(c.tien_dau_ca + COALESCE(s.tien_mat, 0), 0) AS tien_mat_ky_vong,
    COALESCE(s.tien_ck, 0) AS tien_ck_thuc_te,
    COALESCE(s.tien_mat - COALESCE(s.tien_ck, 0), 0) AS tien_chenh_lech,
    COALESCE(s.tien_mat, 0) AS tien_mat_thuc_te
    FROM ca_lam c
    LEFT JOIN (
      SELECT ca_lam_id,
             sum(thanh_tien) FILTER (WHERE trang_thai='HOAN_TAT') AS doanh_thu_ca,
             sum(thanh_tien) FILTER (WHERE trang_thai='HOAN_TAT' AND phuong_thuc_tt='TIEN_MAT') AS tien_mat,
             sum(thanh_tien) FILTER (WHERE trang_thai='HOAN_TAT' AND phuong_thuc_tt='CHUYEN_KHOAN') AS tien_ck
        FROM don_hang
       WHERE ca_lam_id IS NOT NULL
       GROUP BY ca_lam_id
    ) s ON s.ca_lam_id = c.id`;

function tomTatSoLieu(san) {
  return {
    id: san.id,
    chi_nhanh_id: san.chi_nhanh_id,
    nguoi_dung_id: san.nguoi_dung_id,
    tien_dau_ca: Number(san.tien_dau_ca),
    mo_luc: san.mo_luc,
    dong_luc: san.dong_luc,
    trang_thai: san.trang_thai,
    ghi_chu: san.ghi_chu,
    doanh_thu_ca: Number(san.doanh_thu_ca),
    tien_mat_ky_vong: Number(san.tien_mat_ky_vong),
    tien_ck_thuc_te: Number(san.tien_ck_thuc_te),
    tien_chenh_lech: Number(san.tien_chenh_lech),
    tien_mat_thuc_te: Number(san.tien_mat_thuc_te),
  };
}

/**
 * GET /api/ca-lam/hien-tai (A)
 */
async function hienTai(req, res) {
  chScope(req);
  const r = await pool.query(
    `${CAU_HINH_SO_LIEU} WHERE c.trang_thai='DANG_MO' AND c.chi_nhanh_id=$1
     ORDER BY c.id LIMIT 1`,
    [Number(req.nguoiDung.chi_nhanh_id)]
  );
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong co ca dang mo');
  res.json(tomTatSoLieu(r.rows[0]));
}

/**
 * POST /api/ca-lam/mo (A)
 */
async function moCa(req, res) {
  chScope(req);

  const tienDauCa = soNgie(req.body?.tien_dau_ca, 'tien_dau_ca');
  const ghiChu =
    typeof req.body?.ghi_chu === 'string' && req.body.ghi_chu.trim()
      ? req.body.ghi_chu.trim()
      : null;

  const cn = Number(req.nguoiDung.chi_nhanh_id);
  const nv = req.nguoiDung.id;
  try {
    const r = await pool.query(
      `INSERT INTO ca_lam
         (chi_nhanh_id, nguoi_dung_id, tien_dau_ca, mo_luc, trang_thai, ghi_chu)
       VALUES ($1, $2, $3, now(), 'DANG_MO', $4)
       RETURNING id, chi_nhanh_id, nguoi_dung_id, tien_dau_ca, mo_luc, trang_thai`,
      [cn, nv, tienDauCa, ghiChu]
    );
    res.json(
      tomTatSoLieu({
        ...r.rows[0],
        doanh_thu_ca: 0,
        tien_mat_ky_vong: 0,
        tien_ck_thuc_te: 0,
        tien_chenh_lech: 0,
        tien_mat_thuc_te: tienDauCa,
        dong_luc: null,
      })
    );
  } catch (err) {
    const violation =
      err.constraint === 'ux_ca_lam_mo_theo_chi_nhanh' ||
      err.constraint === 'ux_ca_lam_mo_theo_nguoi_dung' ||
      (err.constraint && err.constraint.startsWith('ux_ca_lam_')) ||
      /unique constraint "ux_ca_lam/.test(err.message || '');
    if (violation) {
      throw new AppError(409, 'DA_CO_CA_MO', 'Da co ca dang mo cua chi nhanh/nguoi nay');
    }
    throw err;
  }
}

/**
 * PATCH /api/ca-lam/:id/chot (A)
 */
async function chotCa(req, res) {
  chScope(req);

  const caId = soNgie(req.params.id, 'id');
  const input = req.body || {};
  if (input.tien_mat_thuc_te !== undefined) {
    soNgie(input.tien_mat_thuc_te, 'tien_mat_thuc_te');
  }
  if (input.tien_ck_thuc_te !== undefined) {
    soNgie(input.tien_ck_thuc_te, 'tien_ck_thuc_te');
  }

  const caRow = await trongGiaoDich(async (client) => {
    const ca = await client.query(
      `SELECT id, trang_thai, chi_nhanh_id, nguoi_dung_id, tien_dau_ca, mo_luc, dong_luc, ghi_chu
         FROM ca_lam WHERE id = $1 FOR UPDATE`,
      [caId]
    );
    if (ca.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Khong tim thay ca lam');
    const row = ca.rows[0];
    if (row.trang_thai !== 'DANG_MO') {
      throw new AppError(409, 'CA_DA_DONG', 'Ca da ket thuc');
    }

    // 4. Kiem doan con don CHO_PHA/DANG_PHA trong ca.
    const pend = await client.query(
      `SELECT ma_don FROM don_hang
        WHERE ca_lam_id = $1 AND trang_thai IN ('CHO_PHA', 'DANG_PHA')
        ORDER BY ma_don`,
      [caId]
    );
    if (pend.rows.length > 0) {
      const err = new AppError(
        409,
        'CON_DON_CHUA_KET_THUC',
        `Con don dang pha: ${pend.rows.map((r) => r.ma_don).join(', ')}`
      );
      err.ma_don = pend.rows.map((r) => String(r.ma_don));
      throw err;
    }

    // 5. Tinh server: doanh_thu_ca, ky vong, chuyen khoan; chenh = 0 - ky.
    const sumR = await client.query(`
      SELECT
        COALESCE((SELECT sum(thanh_tien) FROM don_hang
                   WHERE ca_lam_id=$1 AND trang_thai='HOAN_TAT' AND phuong_thuc_tt='TIEN_MAT'), 0) AS tien_mat,
        COALESCE((SELECT sum(thanh_tien) FROM don_hang
                   WHERE ca_lam_id=$1 AND trang_thai='HOAN_TAT' AND phuong_thuc_tt='CHUYEN_KHOAN'), 0) AS tien_ck,
        COALESCE((SELECT sum(thanh_tien) FROM don_hang
                   WHERE ca_lam_id=$1 AND trang_thai='HOAN_TAT'), 0) AS doanh_thu_ca`,
      [caId]
    );
    const { tien_mat, tien_ck, doanh_thu_ca } = sumR.rows[0];
    const tienMatKyVong = Number(row.tien_dau_ca) + Number(tien_mat);
    const tienMatThucTe = tienMatKyVong;
    const tienChenhLeCh = tienMatThucTe - tienMatKyVong; // khong binh sau thuc te so voi ky vong

    const upd = await client.query(
      `UPDATE ca_lam
          SET trang_thai='DA_DONG', dong_luc=now(),
              doanh_thu_ca=$1, tien_mat_ky_vong=$2, tien_ck_thuc_te=$3,
              tien_mat_thuc_te=$4, tien_chenh_lech=$5
        WHERE id=$6 AND trang_thai='DANG_MO'
        RETURNING id, chi_nhanh_id, nguoi_dung_id, tien_dau_ca, mo_luc,
                  dong_luc, trang_thai, ghi_chu`,
      [doanh_thu_ca, tienMatKyVong, Number(tien_ck), tienMatThucTe, tienChenhLeCh, caId]
    );
    if (upd.rowCount === 0) throw new AppError(409, 'CA_DA_DONG', 'Ca da ket thuc');

    return tomTatSoLieu({
      ...upd.rows[0],
      doanh_thu_ca,
      tien_mat_ky_vong: tienMatKyVong,
      tien_ck_thuc_te: Number(tien_ck),
      tien_chenh_lech: tienChenhLeCh,
      tien_mat_thuc_te: tienMatThucTe,
    });
  });

  res.json(caRow);
}

/**
 * GET /api/ca-lam?chi_nhanh_id=&tu=&den=&trang_thai= (A/C, QUAN_LY bị ép chi nhánh của mình)
 */
async function layLichSu(req, res) {
  const vaiTro = chScope(req);

  const q = req.query;
  const dk = [];
  const params = [];

  let chiNhanhId = null;
  if (vaiTro === 'QUAN_LY') {
    chiNhanhId = Number(req.nguoiDung.chi_nhanh_id);
    if (!Number.isInteger(chiNhanhId)) throw new AppError(403, 'FORBIDDEN', 'Quant ly khon co chi nhanh');
    kiemTraChiNhanh(req, chiNhanhId);
  } else if (q.chi_nhanh_id) {
    chiNhanhId = soNgie(q.chi_nhanh_id, 'chi_nhanh_id');
  }
  if (chiNhanhId !== null) {
    params.push(chiNhanhId);
    dk.push(`chi_nhanh_id = $${params.length}`);
  }

  const trangThai = q.trang_thai
    ? kiemTraBang(q.trang_thai, ['DANG_MO', 'DA_DONG'], 'trang_thai')
    : null;
  if (trangThai) {
    params.push(trangThai);
    dk.push(`trang_thai = $${params.length}`);
  }

  const tu = laNgay(q.tu);
  const den = laNgay(q.den);
  if (q.tu && !tu) throw new AppError(400, 'VALIDATION', 'tu khong hop le');
  if (q.den && !den) throw new AppError(400, 'VALIDATION', 'den khong hop le');
  if (tu) {
    params.push(tu);
    dk.push(`mo_luc >= $${params.length}::date`);
  }
  if (den) {
    params.push(den);
    dk.push(`mo_luc <= ($${params.length}::date + 1)`);
  }
  if (tu && den && new Date(tu + 'T00:00:00Z') > new Date(den + 'T23:59:59Z')) {
    throw new AppError(400, 'VALIDATION', 'tu phai <= den');
  }

  const where = dk.length ? ` WHERE ${dk.join(' AND ')}` : '';
  const r = await truyVan(
    `SELECT id, chi_nhanh_id, nguoi_dung_id, tien_dau_ca, mo_luc,
            dong_luc, trang_thai, ghi_chu
       FROM ca_lam${where}
      ORDER BY mo_luc DESC, id DESC LIMIT 200`,
    params
  );
  res.json(r.rows);
}

module.exports = {
  hienTai,
  moCa,
  chotCa,
  layLichSu,
  choPhep,
};
