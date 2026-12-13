const { truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh } = require('../middleware/auth');

const { docKhoangNgay, dieuKienKhoangVn, MUI_GIO_VN } = require('../utils/ngay');

// Khoang bao cao toi da 366 ngay (tinh ca hai dau).
const TOI_DA_NGAY = 366;

function docKhoang(req) {
  const { tu, den } = docKhoangNgay(req.query, { batBuoc: true, toiDaNgay: TOI_DA_NGAY });
  return { tu, den };
}

/**
 * QUAN_LY luon bi ep ve chi nhanh cua minh (AGENTS.md 3.4, 7.7).
 */
function xacDinhChiNhanh(req, thamSo) {
  const nguoiDung = req.nguoiDung;
  const yeuCau = thamSo === undefined || thamSo === null || thamSo === ''
    ? null
    : Number(thamSo);

  if (yeuCau !== null && !Number.isInteger(yeuCau)) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
  }

  if (nguoiDung.vai_tro === 'QUAN_LY') {
    if (yeuCau !== null && yeuCau !== Number(nguoiDung.chi_nhanh_id)) {
      kiemTraChiNhanh(req, yeuCau);
    }
    return Number(nguoiDung.chi_nhanh_id);
  }
  return yeuCau;
}

async function doanhThu(req, res) {
  const { tu, den } = docKhoang(req);
  const chiNhanhId = xacDinhChiNhanh(req, req.query.chi_nhanh_id);
  const theo = req.query.theo || 'ngay';

  if (theo === 'chi_nhanh') {
    if (req.nguoiDung.vai_tro !== 'CHU_CHUOI') {
      throw new AppError(403, 'FORBIDDEN', 'Chi chu chuoi duoc xem bao cao theo chi nhanh');
    }
    const r = await truyVan(
      `SELECT cn.id AS chi_nhanh_id, cn.ten AS chi_nhanh_ten,
              count(d.id) AS so_don,
              COALESCE(sum(d.thanh_tien), 0) AS doanh_thu
         FROM chi_nhanh cn
         LEFT JOIN don_hang d
           ON d.chi_nhanh_id = cn.id
          AND d.trang_thai = 'HOAN_TAT'
          AND ${dieuKienKhoangVn('d.hoan_tat_luc', '$1', '$2')}
        GROUP BY cn.id, cn.ten
        ORDER BY cn.ten`,
      [tu, den]
    );
    return res.json(
      r.rows.map((row) => ({
        ...row,
        gia_tri_tb: row.so_don > 0 ? Math.round(row.doanh_thu / row.so_don) : 0,
      }))
    );
  }

  if (!['ngay', 'tuan'].includes(theo)) {
    throw new AppError(400, 'VALIDATION', 'theo chi nhan gia tri ngay, tuan hoac chi_nhanh');
  }

  const donVi = theo === 'tuan' ? 'week' : 'day';
  const cot = theo === 'tuan' ? 'tuan' : 'ngay';

  const r = await truyVan(
    `SELECT to_char(date_trunc($4, hoan_tat_luc AT TIME ZONE '${MUI_GIO_VN}'), 'YYYY-MM-DD') AS ${cot},
            count(*) AS so_don,
            sum(thanh_tien) AS doanh_thu
       FROM don_hang
      WHERE trang_thai = 'HOAN_TAT'
        AND ${dieuKienKhoangVn('hoan_tat_luc', '$1', '$2')}
        AND ($3::bigint IS NULL OR chi_nhanh_id = $3)
      GROUP BY 1
      ORDER BY 1`,
    [tu, den, chiNhanhId, donVi]
  );

  res.json(
    r.rows.map((row) => ({
      ...row,
      gia_tri_tb: row.so_don > 0 ? Math.round(row.doanh_thu / row.so_don) : 0,
    }))
  );
}

async function topMon(req, res) {
  const { tu, den } = docKhoang(req);
  const chiNhanhId = xacDinhChiNhanh(req, req.query.chi_nhanh_id);

  const r = await truyVan(
    `SELECT ct.mon_id, ct.ten_mon,
            sum(ct.so_luong) AS so_luong_ban,
            sum(ct.thanh_tien) AS doanh_thu
       FROM chi_tiet_don ct
       JOIN don_hang d ON d.id = ct.don_hang_id
      WHERE d.trang_thai = 'HOAN_TAT'
        AND ${dieuKienKhoangVn('d.hoan_tat_luc', '$1', '$2')}
        AND ($3::bigint IS NULL OR d.chi_nhanh_id = $3)
      GROUP BY ct.mon_id, ct.ten_mon
      ORDER BY so_luong_ban DESC
      LIMIT 10`,
    [tu, den, chiNhanhId]
  );
  res.json(r.rows);
}

async function gioCaoDiem(req, res) {
  const { tu, den } = docKhoang(req);
  const chiNhanhId = xacDinhChiNhanh(req, req.query.chi_nhanh_id);

  const r = await truyVan(
    `SELECT EXTRACT(HOUR FROM hoan_tat_luc AT TIME ZONE '${MUI_GIO_VN}')::int AS gio,
            count(*) AS so_don
       FROM don_hang
      WHERE trang_thai = 'HOAN_TAT'
        AND ${dieuKienKhoangVn('hoan_tat_luc', '$1', '$2')}
        AND ($3::bigint IS NULL OR chi_nhanh_id = $3)
      GROUP BY 1
      ORDER BY 1`,
    [tu, den, chiNhanhId]
  );
  res.json(r.rows);
}

/**
 * GET /api/bao-cao/tong-quan?chi_nhanh_id=
 * So lieu nhanh cho man hinh Tong quan cua Admin (hom nay theo gio Viet Nam).
 * QUAN_LY bi ep ve chi nhanh cua minh; CHU_CHUOI khong truyen = ca chuoi.
 */
async function tongQuan(req, res) {
  const chiNhanhId = xacDinhChiNhanh(req, req.query.chi_nhanh_id);
  const vn = `'${MUI_GIO_VN}'`;
  const homNay = `(date_trunc('day', now() AT TIME ZONE ${vn}) AT TIME ZONE ${vn})`;
  const dauThang = `(date_trunc('month', now() AT TIME ZONE ${vn}) AT TIME ZONE ${vn})`;

  const [don, ca, monHet, maGiam, ban] = await Promise.all([
    truyVan(
      `SELECT
         count(*) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${homNay}) AS so_don_hom_nay,
         COALESCE(sum(thanh_tien) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${homNay}), 0) AS doanh_thu_hom_nay,
         COALESCE(sum(thanh_tien) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${homNay}
                                           AND phuong_thuc_tt = 'TIEN_MAT'), 0) AS tien_mat_hom_nay,
         COALESCE(sum(thanh_tien) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${homNay}
                                           AND phuong_thuc_tt = 'CHUYEN_KHOAN'), 0) AS chuyen_khoan_hom_nay,
         count(*) FILTER (WHERE trang_thai = 'HUY' AND huy_luc >= ${homNay}) AS so_don_huy_hom_nay,
         count(*) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${homNay} - interval '24 hours'
                                AND hoan_tat_luc < ${homNay}) AS so_don_hom_qua,
         COALESCE(sum(thanh_tien) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${homNay} - interval '24 hours'
                                           AND hoan_tat_luc < ${homNay}), 0) AS doanh_thu_hom_qua,
         count(*) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${dauThang}) AS so_don_thang,
         COALESCE(sum(thanh_tien) FILTER (WHERE trang_thai = 'HOAN_TAT' AND hoan_tat_luc >= ${dauThang}), 0) AS doanh_thu_thang,
         count(*) FILTER (WHERE trang_thai = 'CHO_PHA') AS so_don_cho_pha,
         count(*) FILTER (WHERE trang_thai = 'DANG_PHA') AS so_don_dang_pha
       FROM don_hang
      WHERE ($1::bigint IS NULL OR chi_nhanh_id = $1)
        AND (tao_luc >= ${dauThang} OR hoan_tat_luc >= ${dauThang} OR huy_luc >= ${dauThang}
             OR trang_thai IN ('CHO_PHA', 'DANG_PHA'))`,
      [chiNhanhId]
    ),
    truyVan(
      `SELECT count(*) AS so_ca_dang_mo
         FROM ca_lam
        WHERE trang_thai = 'DANG_MO' AND ($1::bigint IS NULL OR chi_nhanh_id = $1)`,
      [chiNhanhId]
    ),
    truyVan(
      `SELECT count(*) AS so_mon_het_hang
         FROM mon_chi_nhanh mc
         JOIN mon m ON m.id = mc.mon_id AND m.dang_ban
        WHERE mc.het_hang AND ($1::bigint IS NULL OR mc.chi_nhanh_id = $1)`,
      [chiNhanhId]
    ),
    truyVan(
      `SELECT count(*) AS so_ma_dang_ap_dung
         FROM ma_giam_gia
        WHERE dang_bat AND tu_luc <= now() AND den_luc > now() AND da_dung < so_luot_toi_da
          AND ($1::bigint IS NULL OR chi_nhanh_id IS NULL OR chi_nhanh_id = $1)`,
      [chiNhanhId]
    ),
    truyVan(
      `SELECT count(*) FILTER (WHERE dang_dung) AS so_ban_dang_dung, count(*) AS so_ban
         FROM ban
        WHERE ($1::bigint IS NULL OR chi_nhanh_id = $1)`,
      [chiNhanhId]
    ),
  ]);

  const d = don.rows[0];
  res.json({
    chi_nhanh_id: chiNhanhId,
    hom_nay: {
      so_don: d.so_don_hom_nay,
      doanh_thu: d.doanh_thu_hom_nay,
      gia_tri_tb: d.so_don_hom_nay > 0 ? Math.round(d.doanh_thu_hom_nay / d.so_don_hom_nay) : 0,
      tien_mat: d.tien_mat_hom_nay,
      chuyen_khoan: d.chuyen_khoan_hom_nay,
      so_don_huy: d.so_don_huy_hom_nay,
    },
    hom_qua: { so_don: d.so_don_hom_qua, doanh_thu: d.doanh_thu_hom_qua },
    thang_nay: { so_don: d.so_don_thang, doanh_thu: d.doanh_thu_thang },
    dang_xu_ly: { cho_pha: d.so_don_cho_pha, dang_pha: d.so_don_dang_pha },
    so_ca_dang_mo: ca.rows[0].so_ca_dang_mo,
    so_mon_het_hang: monHet.rows[0].so_mon_het_hang,
    so_ma_dang_ap_dung: maGiam.rows[0].so_ma_dang_ap_dung,
    so_ban_dang_dung: ban.rows[0].so_ban_dang_dung,
    so_ban: ban.rows[0].so_ban,
  });
}

module.exports = { doanhThu, topMon, gioCaoDiem, tongQuan };
