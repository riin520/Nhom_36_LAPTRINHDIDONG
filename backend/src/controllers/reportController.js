const { truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { kiemTraChiNhanh } = require('../middleware/auth');
const { docIdDuong } = require('../utils/catalogInput');
const { soJson } = require('../services/pricing');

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
    throw new AppError(400, 'VALIDATION', 'Thiếu tham số tu hoặc den');
  }
  const tuNgay = docNgayLich(tu);
  const denNgay = docNgayLich(den);
  if (Number.isNaN(tuNgay) || Number.isNaN(denNgay)) {
    throw new AppError(400, 'VALIDATION', 'tu hoặc den sai định dạng ngày');
  }
  if (denNgay < tuNgay) {
    throw new AppError(400, 'VALIDATION', 'den phải lớn hơn hoặc bằng tu');
  }
  if ((denNgay - tuNgay) / 86400000 > TOI_DA_NGAY) {
    throw new AppError(400, 'VALIDATION', 'Khoảng thời gian tối đa 366 ngày');
  }
  return { tu, den };
}

function docChiNhanhId(thamSo) {
  if (thamSo === undefined) return null;
  if (typeof thamSo !== 'string' || !thamSo || /\D/.test(thamSo)) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id không hợp lệ');
  }
  const id = BigInt(thamSo);
  if (id < 1n || id > ID_TOI_DA) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id không hợp lệ');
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
    throw new AppError(403, 'FORBIDDEN', 'Không xác định được chi nhánh của quản lý');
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
      throw new AppError(403, 'FORBIDDEN', 'Chỉ chủ chuỗi được xem báo cáo theo chi nhánh');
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
    throw new AppError(400, 'VALIDATION', 'theo chỉ nhận giá trị ngay, tuan hoặc chi_nhanh');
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

const { AP_DUNG_CHI_NHANH } = require('../services/voucherScope');

async function tongQuan(req, res) {
  const scope = xacDinhChiNhanh(req, req.query.chi_nhanh_id);
  const chiNhanhId = scope === null ? null : docIdDuong(scope, 'chi_nhanh_id', true);

  // Mọi chỉ số đọc trong cùng một statement. Hôm qua có cận riêng kể cả ngày đầu tháng.
  const { rows: [d] } = await truyVan(
    `WITH lich AS (
       SELECT now() AS luc, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay
     ), moc AS (
       SELECT luc,
              ((ngay - 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AS dau_hom_qua,
              (ngay::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AS dau_hom_nay,
              ((ngay + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AS dau_ngay_mai,
              (date_trunc('month', ngay::timestamp) AT TIME ZONE 'Asia/Ho_Chi_Minh') AS dau_thang,
              ((date_trunc('month', ngay::timestamp) + interval '1 month')
                 AT TIME ZONE 'Asia/Ho_Chi_Minh') AS dau_thang_sau
         FROM lich
     ), don AS (
       SELECT d.trang_thai, d.thanh_tien, d.phuong_thuc_tt,
              (d.trang_thai = 'HOAN_TAT' AND d.hoan_tat_luc >= moc.dau_hom_nay
                                        AND d.hoan_tat_luc < moc.dau_ngay_mai) AS hom_nay,
              (d.trang_thai = 'HOAN_TAT' AND d.hoan_tat_luc >= moc.dau_hom_qua
                                        AND d.hoan_tat_luc < moc.dau_hom_nay) AS hom_qua,
              (d.trang_thai = 'HOAN_TAT' AND d.hoan_tat_luc >= moc.dau_thang
                                        AND d.hoan_tat_luc < moc.dau_thang_sau) AS thang_nay,
              (d.trang_thai = 'HUY' AND d.huy_luc >= moc.dau_hom_nay
                                   AND d.huy_luc < moc.dau_ngay_mai) AS huy_hom_nay
         FROM don_hang d CROSS JOIN moc
        WHERE ($1::bigint IS NULL OR d.chi_nhanh_id = $1)
          AND (d.trang_thai IN ('CHO_PHA', 'DANG_PHA')
            OR (d.trang_thai = 'HOAN_TAT' AND d.hoan_tat_luc >= least(moc.dau_thang, moc.dau_hom_qua)
                                         AND d.hoan_tat_luc < moc.dau_thang_sau)
            OR (d.trang_thai = 'HUY' AND d.huy_luc >= moc.dau_hom_nay AND d.huy_luc < moc.dau_ngay_mai))
     ), tong_don AS (
       SELECT (count(*) FILTER (WHERE hom_nay))::text AS so_don_hom_nay,
              coalesce(sum(thanh_tien) FILTER (WHERE hom_nay), 0)::text AS doanh_thu_hom_nay,
              coalesce(sum(thanh_tien) FILTER (WHERE hom_nay AND phuong_thuc_tt = 'TIEN_MAT'), 0)::text AS tien_mat,
              coalesce(sum(thanh_tien) FILTER (WHERE hom_nay AND phuong_thuc_tt = 'CHUYEN_KHOAN'), 0)::text AS chuyen_khoan,
              (count(*) FILTER (WHERE huy_hom_nay))::text AS so_don_huy,
              (count(*) FILTER (WHERE hom_qua))::text AS so_don_hom_qua,
              coalesce(sum(thanh_tien) FILTER (WHERE hom_qua), 0)::text AS doanh_thu_hom_qua,
              (count(*) FILTER (WHERE thang_nay))::text AS so_don_thang,
              coalesce(sum(thanh_tien) FILTER (WHERE thang_nay), 0)::text AS doanh_thu_thang,
              (count(*) FILTER (WHERE trang_thai = 'CHO_PHA'))::text AS cho_pha,
              (count(*) FILTER (WHERE trang_thai = 'DANG_PHA'))::text AS dang_pha
         FROM don
     ), tong_ban AS (
       SELECT (count(*) FILTER (WHERE dang_dung))::text AS so_ban_dang_dung,
              count(*)::text AS so_ban
         FROM ban WHERE ($1::bigint IS NULL OR chi_nhanh_id = $1)
     )
     SELECT tong_don.*, tong_ban.*,
            (SELECT count(*)::text FROM ca_lam
              WHERE trang_thai = 'DANG_MO' AND ($1::bigint IS NULL OR chi_nhanh_id = $1)) AS so_ca_dang_mo,
            (SELECT count(*)::text FROM mon_chi_nhanh mc JOIN mon m ON m.id = mc.mon_id
              WHERE m.dang_ban AND mc.het_hang AND ($1::bigint IS NULL OR mc.chi_nhanh_id = $1)) AS so_mon_het_hang,
            (SELECT count(*)::text FROM ma_giam_gia CROSS JOIN moc
              WHERE dang_bat AND moc.luc BETWEEN tu_luc AND den_luc AND da_dung < so_luot_toi_da
                AND ($1::bigint IS NULL OR ${AP_DUNG_CHI_NHANH})) AS so_ma_dang_ap_dung
       FROM tong_don CROSS JOIN tong_ban`,
    [chiNhanhId]
  );

  const soDon = soJson(d.so_don_hom_nay);
  const doanhThuHomNay = soJson(d.doanh_thu_hom_nay);
  res.json({
    chi_nhanh_id: chiNhanhId,
    hom_nay: {
      so_don: soDon,
      doanh_thu: doanhThuHomNay,
      gia_tri_tb: soDon === 0 ? 0 : Math.round(doanhThuHomNay / soDon),
      tien_mat: soJson(d.tien_mat),
      chuyen_khoan: soJson(d.chuyen_khoan),
      so_don_huy: soJson(d.so_don_huy),
    },
    hom_qua: { so_don: soJson(d.so_don_hom_qua), doanh_thu: soJson(d.doanh_thu_hom_qua) },
    thang_nay: { so_don: soJson(d.so_don_thang), doanh_thu: soJson(d.doanh_thu_thang) },
    dang_xu_ly: { cho_pha: soJson(d.cho_pha), dang_pha: soJson(d.dang_pha) },
    so_ca_dang_mo: soJson(d.so_ca_dang_mo),
    so_mon_het_hang: soJson(d.so_mon_het_hang),
    so_ma_dang_ap_dung: soJson(d.so_ma_dang_ap_dung),
    so_ban_dang_dung: soJson(d.so_ban_dang_dung),
    so_ban: soJson(d.so_ban),
  });
}

module.exports = { doanhThu, topMon, gioCaoDiem, tongQuan };
