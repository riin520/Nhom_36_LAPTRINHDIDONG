const { truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh } = require('../middleware/auth');

const TOI_DA_NGAY = 366;

function docKhoangNgay(req) {
  const { tu, den } = req.query;
  if (!tu || !den) {
    throw new AppError(400, 'VALIDATION', 'Thieu tham so tu/den');
  }
  const tuNgay = new Date(tu);
  const denNgay = new Date(den);
  if (Number.isNaN(tuNgay.getTime()) || Number.isNaN(denNgay.getTime())) {
    throw new AppError(400, 'VALIDATION', 'tu/den khong dung dinh dang ngay');
  }
  if (denNgay < tuNgay) {
    throw new AppError(400, 'VALIDATION', 'den phai lon hon hoac bang tu');
  }
  if ((denNgay - tuNgay) / 86400000 > TOI_DA_NGAY) {
    throw new AppError(400, 'VALIDATION', 'Khoang thoi gian toi da 366 ngay');
  }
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
  const { tu, den } = docKhoangNgay(req);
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
          AND d.hoan_tat_luc >= $1::date
          AND d.hoan_tat_luc < $2::date + INTERVAL '1 day'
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
    `SELECT date_trunc($4, hoan_tat_luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ${cot},
            count(*) AS so_don,
            sum(thanh_tien) AS doanh_thu
       FROM don_hang
      WHERE trang_thai = 'HOAN_TAT'
        AND hoan_tat_luc >= $1::date
        AND hoan_tat_luc < $2::date + INTERVAL '1 day'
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
  const { tu, den } = docKhoangNgay(req);
  const chiNhanhId = xacDinhChiNhanh(req, req.query.chi_nhanh_id);

  const r = await truyVan(
    `SELECT ct.mon_id, ct.ten_mon,
            sum(ct.so_luong) AS so_luong_ban,
            sum(ct.thanh_tien) AS doanh_thu
       FROM chi_tiet_don ct
       JOIN don_hang d ON d.id = ct.don_hang_id
      WHERE d.trang_thai = 'HOAN_TAT'
        AND d.hoan_tat_luc >= $1::date
        AND d.hoan_tat_luc < $2::date + INTERVAL '1 day'
        AND ($3::bigint IS NULL OR d.chi_nhanh_id = $3)
      GROUP BY ct.mon_id, ct.ten_mon
      ORDER BY so_luong_ban DESC
      LIMIT 10`,
    [tu, den, chiNhanhId]
  );
  res.json(r.rows);
}

async function gioCaoDiem(req, res) {
  const { tu, den } = docKhoangNgay(req);
  const chiNhanhId = xacDinhChiNhanh(req, req.query.chi_nhanh_id);

  const r = await truyVan(
    `SELECT EXTRACT(HOUR FROM hoan_tat_luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS gio,
            count(*) AS so_don
       FROM don_hang
      WHERE trang_thai = 'HOAN_TAT'
        AND hoan_tat_luc >= $1::date
        AND hoan_tat_luc < $2::date + INTERVAL '1 day'
        AND ($3::bigint IS NULL OR chi_nhanh_id = $3)
      GROUP BY 1
      ORDER BY 1`,
    [tu, den, chiNhanhId]
  );
  res.json(r.rows);
}

module.exports = { doanhThu, topMon, gioCaoDiem };
