const { truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh } = require('../middleware/auth');

const TOI_DA_NGAY = 366;
const ID_TOI_DA = 9223372036854775807n;

function docNgayLich(giaTri) {
  if (typeof giaTri !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(giaTri) || giaTri.startsWith('0000-')) {
    return NaN;
  }
  const ngay = new Date(`${giaTri}T00:00:00Z`);
  const moc = ngay.getTime();
  return Number.isFinite(moc) && ngay.toISOString().slice(0, 10) === giaTri ? moc : NaN;
}

function docKhoangNgay(req) {
  const { tu, den } = req.query;
  if (!tu || !den) {
    throw new AppError(400, 'VALIDATION', 'Thieu tham so tu/den');
  }
  const tuNgay = docNgayLich(tu);
  const denNgay = docNgayLich(den);
  if (Number.isNaN(tuNgay) || Number.isNaN(denNgay)) {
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

function docChiNhanhId(thamSo) {
  if (thamSo === undefined) return null;
  if (typeof thamSo !== 'string' || !thamSo || /\D/.test(thamSo)) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
  }
  const id = BigInt(thamSo);
  if (id < 1n || id > ID_TOI_DA) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
  }
  return id.toString();
}

/**
 * QUAN_LY luon bi ep ve chi nhanh cua minh (AGENTS.md 3.4, 7.7).
 */
function xacDinhChiNhanh(req, thamSo) {
  const nguoiDung = req.nguoiDung;
  const yeuCau = docChiNhanhId(thamSo);
  if (nguoiDung.vai_tro !== 'QUAN_LY') return yeuCau;

  // db.js doc BIGINT thanh Number. Chi loc theo ID quan ly khi Number con chinh xac.
  const idQuanLy = nguoiDung.chi_nhanh_id;
  if (!Number.isSafeInteger(idQuanLy) || idQuanLy < 1) {
    throw new AppError(403, 'FORBIDDEN', 'Khong xac dinh duoc chi nhanh cua quan ly');
  }
  if (yeuCau !== null) kiemTraChiNhanh(req, yeuCau);
  return idQuanLy;
}

function themGiaTriTrungBinh(row) {
  return { ...row, gia_tri_tb: Math.round(row.doanh_thu / row.so_don) };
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
              count(*) AS so_don,
              sum(d.thanh_tien) AS doanh_thu
         FROM don_hang d
         JOIN chi_nhanh cn ON cn.id = d.chi_nhanh_id
        WHERE d.trang_thai = 'HOAN_TAT'
          AND d.hoan_tat_luc >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND d.hoan_tat_luc < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
          AND ($3::bigint IS NULL OR d.chi_nhanh_id = $3)
        GROUP BY cn.id, cn.ten
        ORDER BY cn.ten`,
      [tu, den, chiNhanhId]
    );
    return res.json(r.rows.map(themGiaTriTrungBinh));
  }

  if (!['ngay', 'tuan'].includes(theo)) {
    throw new AppError(400, 'VALIDATION', 'theo chi nhan gia tri ngay, tuan hoac chi_nhanh');
  }

  const donVi = theo === 'tuan' ? 'week' : 'day';

  const r = await truyVan(
    `SELECT to_char(date_trunc($4, hoan_tat_luc AT TIME ZONE 'Asia/Ho_Chi_Minh'), 'YYYY-MM-DD') AS ky,
            count(*) AS so_don,
            sum(thanh_tien) AS doanh_thu
       FROM don_hang
      WHERE trang_thai = 'HOAN_TAT'
        AND hoan_tat_luc >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND hoan_tat_luc < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND ($3::bigint IS NULL OR chi_nhanh_id = $3)
      GROUP BY 1
      ORDER BY 1`,
    [tu, den, chiNhanhId, donVi]
  );

  res.json(r.rows.map(({ ky, ...row }) => themGiaTriTrungBinh({ [theo]: ky, ...row })));
}

async function topMon(req, res) {
  const { tu, den } = docKhoangNgay(req);
  const chiNhanhId = xacDinhChiNhanh(req, req.query.chi_nhanh_id);

  const r = await truyVan(
    `SELECT ct.mon_id,
            (array_agg(ct.ten_mon ORDER BY d.tao_luc DESC, ct.id DESC))[1] AS ten_mon,
            sum(ct.so_luong) AS so_luong_ban,
            sum(ct.thanh_tien) AS doanh_thu
       FROM chi_tiet_don ct
       JOIN don_hang d ON d.id = ct.don_hang_id
      WHERE d.trang_thai = 'HOAN_TAT'
        AND d.hoan_tat_luc >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND d.hoan_tat_luc < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND ($3::bigint IS NULL OR d.chi_nhanh_id = $3)
      GROUP BY ct.mon_id
      ORDER BY so_luong_ban DESC, ct.mon_id ASC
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
        AND hoan_tat_luc >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND hoan_tat_luc < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND ($3::bigint IS NULL OR chi_nhanh_id = $3)
      GROUP BY 1
      ORDER BY 1`,
    [tu, den, chiNhanhId]
  );
  res.json(r.rows);
}

module.exports = { doanhThu, topMon, gioCaoDiem };
