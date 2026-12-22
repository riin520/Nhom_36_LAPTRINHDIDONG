const { pool, truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { choPhep, kiemTraChiNhanh } = require('../middleware/auth');

const CAU_HINH_SO_LIEU = `
  SELECT
    c.id, c.chi_nhanh_id, c.nguoi_dung_id, c.tien_dau_ca::text AS tien_dau_ca,
    c.mo_luc, c.trang_thai, c.ghi_chu,
    COALESCE(s.doanh_thu_ca, 0)::text AS doanh_thu_ca,
    (c.tien_dau_ca + COALESCE(s.tien_mat, 0))::text AS tien_mat_ky_vong,
    COALESCE(s.tien_ck, 0)::text AS tien_ck_ky_vong,
    COALESCE(s.so_don_hoan_tat, 0)::text AS so_don_hoan_tat,
    COALESCE(s.so_don_huy, 0)::text AS so_don_huy,
    COALESCE(s.tong_tien_giam, 0)::text AS tong_tien_giam
    FROM ca_lam c
    LEFT JOIN (
      SELECT ca_lam_id,
             sum(thanh_tien) FILTER (WHERE trang_thai='HOAN_TAT') AS doanh_thu_ca,
             sum(thanh_tien) FILTER (WHERE trang_thai='HOAN_TAT' AND phuong_thuc_tt='TIEN_MAT') AS tien_mat,
             sum(thanh_tien) FILTER (WHERE trang_thai='HOAN_TAT' AND phuong_thuc_tt='CHUYEN_KHOAN') AS tien_ck,
             count(*) FILTER (WHERE trang_thai='HOAN_TAT') AS so_don_hoan_tat,
             count(*) FILTER (WHERE trang_thai='HUY') AS so_don_huy,
             sum(tien_giam) FILTER (WHERE trang_thai='HOAN_TAT') AS tong_tien_giam
        FROM don_hang
       WHERE ca_lam_id IS NOT NULL
       GROUP BY ca_lam_id
    ) s ON s.ca_lam_id = c.id`;

function docIdChiNhanhCaHienTai(value) {
  const id = typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id phải là số nguyên dương an toàn');
  }
  return id;
}

// Giu BIGINT/NUMERIC dang text cho den day de parser DB chung khong lam tron tien.
function docSoLieuCa(value) {
  const n = typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
  }
  return n;
}

/**
 * GET /api/ca-lam/hien-tai (A)
 */
async function hienTai(req, res) {
  const { vai_tro, chi_nhanh_id: chiNhanhHienTai } = req.nguoiDung;
  const laQuanLy = vai_tro === 'QUAN_LY';
  if (laQuanLy && (!Number.isSafeInteger(chiNhanhHienTai) || chiNhanhHienTai < 1)) {
    throw new AppError(403, 'FORBIDDEN', 'Quản lý chưa được gán chi nhánh hợp lệ');
  }

  const chiNhanhYeuCau = req.query.chi_nhanh_id;
  const chiNhanhId = laQuanLy && chiNhanhYeuCau === undefined
    ? chiNhanhHienTai
    : docIdChiNhanhCaHienTai(chiNhanhYeuCau);
  kiemTraChiNhanh(req, chiNhanhId);

  const r = await pool.query(
    `${CAU_HINH_SO_LIEU} WHERE c.trang_thai='DANG_MO' AND c.chi_nhanh_id=$1
     ORDER BY c.id LIMIT 1`,
    [chiNhanhId]
  );
  if (r.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Không có ca đang mở');

  const ca = r.rows[0];
  res.json({
    id: ca.id,
    chi_nhanh_id: ca.chi_nhanh_id,
    nguoi_dung_id: ca.nguoi_dung_id,
    tien_dau_ca: docSoLieuCa(ca.tien_dau_ca),
    mo_luc: ca.mo_luc,
    dong_luc: null,
    trang_thai: ca.trang_thai,
    ghi_chu: ca.ghi_chu,
    doanh_thu_ca: docSoLieuCa(ca.doanh_thu_ca),
    tien_mat_ky_vong: docSoLieuCa(ca.tien_mat_ky_vong),
    tien_ck_ky_vong: docSoLieuCa(ca.tien_ck_ky_vong),
    tien_mat_thuc_te: null,
    tien_ck_thuc_te: null,
    tien_chenh_lech: null,
    so_don_hoan_tat: docSoLieuCa(ca.so_don_hoan_tat),
    so_don_huy: docSoLieuCa(ca.so_don_huy),
    tong_tien_giam: docSoLieuCa(ca.tong_tien_giam),
  });
}

function docDuLieuMoCa(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ');
  }
  if (Object.keys(body).some(key => !['chi_nhanh_id', 'tien_dau_ca', 'ghi_chu'].includes(key))) {
    throw new AppError(400, 'VALIDATION', 'Dữ liệu yêu cầu có trường không hợp lệ');
  }
  const { chi_nhanh_id: chiNhanhId, tien_dau_ca: tienDauCa, ghi_chu: ghiChu } = body;
  if (!Number.isSafeInteger(chiNhanhId) || chiNhanhId < 1) {
    throw new AppError(400, 'VALIDATION', 'chi_nhanh_id phải là số nguyên dương an toàn');
  }
  if (!Number.isSafeInteger(tienDauCa) || tienDauCa < 0) {
    throw new AppError(400, 'VALIDATION', 'tien_dau_ca phải là số nguyên an toàn không âm');
  }
  // Cot TEXT cua PostgreSQL khong luu duoc ky tu NUL.
  if (ghiChu !== undefined && (typeof ghiChu !== 'string' || ghiChu.includes('\u0000'))) {
    throw new AppError(400, 'VALIDATION', 'ghi_chu không hợp lệ');
  }
  return { chiNhanhId, tienDauCa, ghiChu: ghiChu?.trim() || null };
}

/**
 * POST /api/ca-lam/mo (QUAN_LY)
 */
async function moCa(req, res) {
  const { chiNhanhId, tienDauCa, ghiChu } = docDuLieuMoCa(req.body);
  const dto = await trongGiaoDich(async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    const { rows: [quanLy] } = await client.query(
      `SELECT id, vai_tro, bi_khoa, chi_nhanh_id
         FROM nguoi_dung WHERE id = $1 FOR UPDATE`,
      [req.nguoiDung.id]
    );
    if (!quanLy) throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại');
    if (quanLy.bi_khoa) throw new AppError(403, 'TAI_KHOAN_BI_KHOA', 'Tài khoản đã bị khóa');

    const chiNhanhHienTai = quanLy.chi_nhanh_id;
    if (quanLy.vai_tro !== 'QUAN_LY' || !Number.isSafeInteger(chiNhanhHienTai) || chiNhanhHienTai < 1) {
      throw new AppError(403, 'FORBIDDEN', 'Quản lý không có phạm vi chi nhánh hợp lệ');
    }
    if (chiNhanhId !== chiNhanhHienTai) {
      throw new AppError(409, 'CHI_NHANH_DA_THAY_DOI', 'Chi nhánh đã thay đổi');
    }

    const { rows: [chiNhanh] } = await client.query(
      'SELECT id, dang_hoat_dong FROM chi_nhanh WHERE id = $1 FOR SHARE',
      [chiNhanhHienTai]
    );
    if (!chiNhanh) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy chi nhánh');
    if (!chiNhanh.dang_hoat_dong) {
      throw new AppError(409, 'CHI_NHANH_TAM_NGHI', 'Chi nhánh đang tạm nghỉ');
    }

    let ketQua;
    try {
      ketQua = await client.query(
        `INSERT INTO ca_lam
           (chi_nhanh_id, nguoi_dung_id, tien_dau_ca, mo_luc, trang_thai, ghi_chu)
         VALUES ($1, $2, $3, now(), 'DANG_MO', $4)
         RETURNING id::text AS id, chi_nhanh_id::text AS chi_nhanh_id,
                   nguoi_dung_id::text AS nguoi_dung_id, tien_dau_ca::text AS tien_dau_ca,
                   mo_luc, trang_thai, ghi_chu`,
        [chiNhanhHienTai, quanLy.id, tienDauCa, ghiChu]
      );
    } catch (err) {
      if (err.code === '23505' && ['ux_ca_lam_mo_theo_chi_nhanh', 'ux_ca_lam_mo_theo_nguoi_dung'].includes(err.constraint)) {
        throw new AppError(409, 'DA_CO_CA_MO', 'Chi nhánh hoặc người dùng này đã có ca đang mở');
      }
      throw err;
    }

    const ca = ketQua.rows[0];
    if (!ca) throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    const tienDauCaDaLuu = docSoLieuCa(ca.tien_dau_ca);
    return {
      id: docSoLieuCa(ca.id),
      chi_nhanh_id: docSoLieuCa(ca.chi_nhanh_id),
      nguoi_dung_id: docSoLieuCa(ca.nguoi_dung_id),
      tien_dau_ca: tienDauCaDaLuu,
      mo_luc: ca.mo_luc,
      dong_luc: null,
      trang_thai: ca.trang_thai,
      ghi_chu: ca.ghi_chu,
      doanh_thu_ca: 0,
      tien_mat_ky_vong: tienDauCaDaLuu,
      tien_ck_ky_vong: 0,
      tien_mat_thuc_te: null,
      tien_ck_thuc_te: null,
      tien_chenh_lech: null,
    };
  });

  res.json(dto);
}

function docDuLieuChotCa(id, body) {
  const caId = /^[0-9]+$/.test(id) ? Number(id) : NaN;
  if (!Number.isSafeInteger(caId) || caId < 1) {
    throw new AppError(400, 'VALIDATION', 'id phải là số nguyên dương an toàn');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ');
  }
  if (Object.keys(body).some(key => !['tien_mat_thuc_te', 'tien_ck_thuc_te', 'ghi_chu'].includes(key))) {
    throw new AppError(400, 'VALIDATION', 'Dữ liệu yêu cầu có trường không hợp lệ');
  }
  for (const key of ['tien_mat_thuc_te', 'tien_ck_thuc_te']) {
    if (!Number.isSafeInteger(body[key]) || body[key] < 0) {
      throw new AppError(400, 'VALIDATION', `${key} phải là số nguyên an toàn không âm`);
    }
  }
  const coGhiChu = Object.hasOwn(body, 'ghi_chu');
  if (coGhiChu && (typeof body.ghi_chu !== 'string' || body.ghi_chu.includes('\u0000'))) {
    throw new AppError(400, 'VALIDATION', 'ghi_chu không hợp lệ');
  }
  return {
    caId,
    tienMatThucTe: body.tien_mat_thuc_te,
    tienCkThucTe: body.tien_ck_thuc_te,
    coGhiChu,
    ghiChu: body.ghi_chu?.trim() || null,
  };
}

function docChenhLechCa(value) {
  const n = typeof value === 'string' && /^-?[0-9]+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(n)) throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
  return n;
}

/**
 * PATCH /api/ca-lam/:id/chot (QUAN_LY)
 */
async function chotCa(req, res) {
  const { caId, tienMatThucTe, tienCkThucTe, coGhiChu, ghiChu } = docDuLieuChotCa(req.params.id, req.body);

  const caRow = await trongGiaoDich(async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    const { rows: [quanLy] } = await client.query(
      `SELECT id, vai_tro, bi_khoa, chi_nhanh_id
         FROM nguoi_dung WHERE id = $1 FOR UPDATE`,
      [req.nguoiDung.id]
    );
    if (!quanLy) throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không tồn tại');
    if (quanLy.bi_khoa) throw new AppError(403, 'TAI_KHOAN_BI_KHOA', 'Tài khoản đã bị khóa');
    const { id: nguoiDungId, chi_nhanh_id: chiNhanhId } = quanLy;
    if (quanLy.vai_tro !== 'QUAN_LY' || !Number.isSafeInteger(chiNhanhId) || chiNhanhId < 1 ||
        !Number.isSafeInteger(nguoiDungId) || nguoiDungId < 1) {
      throw new AppError(403, 'FORBIDDEN', 'Quản lý không có phạm vi chi nhánh hợp lệ');
    }

    const ca = await client.query(
      `SELECT trang_thai, chi_nhanh_id::text AS chi_nhanh_id, nguoi_dung_id::text AS nguoi_dung_id,
              tien_dau_ca::text AS tien_dau_ca, mo_luc, ghi_chu
         FROM ca_lam WHERE id = $1 FOR UPDATE`,
      [caId]
    );
    if (ca.rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy ca làm');
    const row = ca.rows[0];
    if (String(row.nguoi_dung_id) !== String(nguoiDungId) || String(row.chi_nhanh_id) !== String(chiNhanhId)) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền chốt ca');
    }
    if (row.trang_thai !== 'DANG_MO') {
      throw new AppError(409, 'CA_DA_DONG', 'Ca đã kết thúc');
    }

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
        `Còn đơn đang pha: ${pend.rows.map((r) => r.ma_don).join(', ')}`
      );
      err.ma_don = pend.rows.map((r) => String(r.ma_don));
      throw err;
    }

    const tienDauCa = docSoLieuCa(row.tien_dau_ca);
    const sumR = await client.query(`
      SELECT
        COALESCE(sum(thanh_tien) FILTER (WHERE phuong_thuc_tt='TIEN_MAT'), 0)::text AS tien_mat,
        COALESCE(sum(thanh_tien) FILTER (WHERE phuong_thuc_tt='CHUYEN_KHOAN'), 0)::text AS tien_ck,
        COALESCE(sum(thanh_tien), 0)::text AS doanh_thu_ca
      FROM don_hang WHERE ca_lam_id=$1 AND trang_thai='HOAN_TAT'`,
      [caId]
    );
    const tong = sumR.rows[0];
    const doanhThuCa = docSoLieuCa(tong.doanh_thu_ca);
    const tienMatTuDon = docSoLieuCa(tong.tien_mat);
    const tienCkKyVong = docSoLieuCa(tong.tien_ck);
    if (doanhThuCa - tienMatTuDon !== tienCkKyVong) {
      throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    }
    const tienMatKyVong = docSoLieuCa((BigInt(tienDauCa) + BigInt(tienMatTuDon)).toString());
    // Hieu cua hai so nguyen an toan khong am van nam trong mien an toan.
    const tienChenhLech = tienMatThucTe - tienMatKyVong;

    const upd = await client.query(
      `UPDATE ca_lam
          SET trang_thai='DA_DONG', dong_luc=now(),
              doanh_thu_ca=$1, tien_mat_ky_vong=$2, tien_ck_thuc_te=$3,
              tien_mat_thuc_te=$4, tien_chenh_lech=$5,
              ghi_chu=CASE WHEN $7::boolean THEN $8::text ELSE ghi_chu END
        WHERE id=$6 AND trang_thai='DANG_MO'
        RETURNING id::text AS id, chi_nhanh_id::text AS chi_nhanh_id,
                  nguoi_dung_id::text AS nguoi_dung_id, tien_dau_ca::text AS tien_dau_ca,
                  mo_luc, dong_luc, trang_thai, ghi_chu, doanh_thu_ca::text AS doanh_thu_ca,
                  tien_mat_ky_vong::text AS tien_mat_ky_vong, tien_ck_thuc_te::text AS tien_ck_thuc_te,
                  tien_mat_thuc_te::text AS tien_mat_thuc_te, tien_chenh_lech::text AS tien_chenh_lech`,
      [doanhThuCa, tienMatKyVong, tienCkThucTe, tienMatThucTe, tienChenhLech, caId, coGhiChu, ghiChu]
    );
    if (upd.rowCount === 0) throw new AppError(409, 'CA_DA_DONG', 'Ca đã kết thúc');

    const daDong = upd.rows[0];
    if (!daDong) throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    const dto = {
      id: docSoLieuCa(daDong.id),
      chi_nhanh_id: docSoLieuCa(daDong.chi_nhanh_id),
      nguoi_dung_id: docSoLieuCa(daDong.nguoi_dung_id),
      tien_dau_ca: docSoLieuCa(daDong.tien_dau_ca),
      mo_luc: daDong.mo_luc,
      dong_luc: daDong.dong_luc,
      trang_thai: daDong.trang_thai,
      ghi_chu: daDong.ghi_chu,
      doanh_thu_ca: docSoLieuCa(daDong.doanh_thu_ca),
      tien_mat_ky_vong: docSoLieuCa(daDong.tien_mat_ky_vong),
      tien_ck_ky_vong: tienCkKyVong,
      tien_mat_thuc_te: docSoLieuCa(daDong.tien_mat_thuc_te),
      tien_ck_thuc_te: docSoLieuCa(daDong.tien_ck_thuc_te),
      tien_chenh_lech: docChenhLechCa(daDong.tien_chenh_lech),
    };
    const dungCa = dto.id === caId && dto.chi_nhanh_id === chiNhanhId && dto.nguoi_dung_id === nguoiDungId;
    const dungSoLieu = dto.tien_dau_ca === tienDauCa && dto.doanh_thu_ca === doanhThuCa &&
      dto.tien_mat_ky_vong === tienMatKyVong && dto.tien_mat_thuc_te === tienMatThucTe &&
      dto.tien_ck_thuc_te === tienCkThucTe && dto.tien_chenh_lech === tienChenhLech;
    const dungThoiDiem = row.mo_luc instanceof Date && dto.mo_luc instanceof Date && dto.dong_luc instanceof Date &&
      dto.mo_luc.getTime() === row.mo_luc.getTime() && dto.dong_luc >= dto.mo_luc;
    if (!dungCa || !dungSoLieu || !dungThoiDiem ||
        dto.trang_thai !== 'DA_DONG' || dto.ghi_chu !== (coGhiChu ? ghiChu : row.ghi_chu)) {
      throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    }
    return dto;
  });

  res.json(caRow);
}

function docNgayLichSu(value, ten) {
  if (value === undefined) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith('0000-')) {
    const ngay = new Date(`${value}T00:00:00Z`);
    if (Number.isFinite(ngay.getTime()) && ngay.toISOString().slice(0, 10) === value) return value;
  }
  throw new AppError(400, 'VALIDATION', `${ten} không hợp lệ`);
}

function docIdLichSuCa(value) {
  const id = docSoLieuCa(value);
  if (id === 0) throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
  return id;
}

function docSnapshotCa(value) {
  return value === null ? null : docSoLieuCa(value);
}

function suyTienCkKyVong(doanhThu, tienMatKyVong, tienDauCa) {
  if (doanhThu === null || tienMatKyVong === null) return null;
  // Hieu cua hai so nguyen an toan khong am van nam trong mien an toan.
  const tienMatTuDon = tienMatKyVong - tienDauCa;
  if (tienMatTuDon < 0 || tienMatTuDon > doanhThu) return null;
  return doanhThu - tienMatTuDon;
}

function tomTatLichSuCa(ca) {
  const dangMo = ca.trang_thai === 'DANG_MO';
  const tienDauCa = docSoLieuCa(ca.tien_dau_ca);
  const doanhThu = dangMo ? docSoLieuCa(ca.doanh_thu_tam_tinh) : docSnapshotCa(ca.doanh_thu_ca);
  const tienMatKyVong = dangMo ? docSoLieuCa(ca.tien_mat_ky_vong_tam_tinh) : docSnapshotCa(ca.tien_mat_ky_vong);
  const tienCkKyVong = dangMo ? docSoLieuCa(ca.tien_ck_tam_tinh) : suyTienCkKyVong(doanhThu, tienMatKyVong, tienDauCa);

  return {
    id: docIdLichSuCa(ca.id),
    chi_nhanh_id: docIdLichSuCa(ca.chi_nhanh_id),
    nguoi_dung_id: docIdLichSuCa(ca.nguoi_dung_id),
    tien_dau_ca: tienDauCa,
    mo_luc: ca.mo_luc,
    dong_luc: dangMo ? null : ca.dong_luc,
    trang_thai: ca.trang_thai,
    ghi_chu: ca.ghi_chu,
    doanh_thu_ca: doanhThu,
    tien_mat_ky_vong: tienMatKyVong,
    tien_ck_ky_vong: tienCkKyVong,
    tien_mat_thuc_te: dangMo ? null : docSnapshotCa(ca.tien_mat_thuc_te),
    tien_ck_thuc_te: dangMo ? null : docSnapshotCa(ca.tien_ck_thuc_te),
    tien_chenh_lech: dangMo || ca.tien_chenh_lech === null ? null : docChenhLechCa(ca.tien_chenh_lech),
  };
}

/**
 * GET /api/ca-lam?chi_nhanh_id=&tu=&den=&trang_thai= (A)
 */
async function layLichSu(req, res) {
  const { vai_tro, chi_nhanh_id: chiNhanhHienTai } = req.nguoiDung;
  const laQuanLy = vai_tro === 'QUAN_LY';
  if (laQuanLy && (!Number.isSafeInteger(chiNhanhHienTai) || chiNhanhHienTai < 1)) {
    throw new AppError(403, 'FORBIDDEN', 'Quản lý chưa được gán chi nhánh hợp lệ');
  }
  const q = req.query;
  const chiNhanhYeuCau = q.chi_nhanh_id === undefined ? null : docIdChiNhanhCaHienTai(q.chi_nhanh_id);
  if (chiNhanhYeuCau !== null) kiemTraChiNhanh(req, chiNhanhYeuCau);
  const chiNhanhId = laQuanLy ? chiNhanhHienTai : chiNhanhYeuCau;

  const dk = [];
  const params = [];
  if (chiNhanhId !== null) {
    params.push(chiNhanhId);
    dk.push(`c.chi_nhanh_id = $${params.length}`);
  }

  if (q.trang_thai !== undefined) {
    if (!['DANG_MO', 'DA_DONG'].includes(q.trang_thai)) {
      throw new AppError(400, 'VALIDATION', 'trang_thai không hợp lệ');
    }
    params.push(q.trang_thai);
    dk.push(`c.trang_thai = $${params.length}`);
  }

  const tu = docNgayLichSu(q.tu, 'tu');
  const den = docNgayLichSu(q.den, 'den');
  if (tu && den && tu > den) throw new AppError(400, 'VALIDATION', 'tu phải nhỏ hơn hoặc bằng den');
  if (tu) {
    params.push(tu);
    dk.push(`c.mo_luc >= ($${params.length}::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
  }
  if (den) {
    params.push(den);
    dk.push(`c.mo_luc < (($${params.length}::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
  }

  const where = dk.length ? ` WHERE ${dk.join(' AND ')}` : '';
  const r = await truyVan(
    `WITH ca_phu_hop AS (
       SELECT c.id, c.chi_nhanh_id, c.nguoi_dung_id, c.tien_dau_ca, c.mo_luc, c.dong_luc, c.trang_thai, c.ghi_chu,
              c.doanh_thu_ca, c.tien_mat_ky_vong, c.tien_mat_thuc_te, c.tien_ck_thuc_te, c.tien_chenh_lech
         FROM ca_lam c${where}
        ORDER BY c.mo_luc DESC, c.id DESC LIMIT 200
     )
     SELECT c.id::text AS id, c.chi_nhanh_id::text AS chi_nhanh_id, c.nguoi_dung_id::text AS nguoi_dung_id,
            c.tien_dau_ca::text AS tien_dau_ca, c.mo_luc, c.dong_luc, c.trang_thai, c.ghi_chu,
            c.doanh_thu_ca::text AS doanh_thu_ca, c.tien_mat_ky_vong::text AS tien_mat_ky_vong,
            c.tien_mat_thuc_te::text AS tien_mat_thuc_te, c.tien_ck_thuc_te::text AS tien_ck_thuc_te,
            c.tien_chenh_lech::text AS tien_chenh_lech,
            s.doanh_thu::text AS doanh_thu_tam_tinh,
            (c.tien_dau_ca + s.tien_mat)::text AS tien_mat_ky_vong_tam_tinh,
            s.tien_ck::text AS tien_ck_tam_tinh
       FROM ca_phu_hop c
       LEFT JOIN LATERAL (
         SELECT COALESCE(sum(d.thanh_tien), 0) AS doanh_thu,
                COALESCE(sum(d.thanh_tien) FILTER (WHERE d.phuong_thuc_tt = 'TIEN_MAT'), 0) AS tien_mat,
                COALESCE(sum(d.thanh_tien) FILTER (WHERE d.phuong_thuc_tt = 'CHUYEN_KHOAN'), 0) AS tien_ck
           FROM don_hang d
          WHERE c.trang_thai = 'DANG_MO' AND d.ca_lam_id = c.id AND d.trang_thai = 'HOAN_TAT'
       ) s ON c.trang_thai = 'DANG_MO'
      ORDER BY c.mo_luc DESC, c.id DESC`,
    params
  );
  res.json(r.rows.map(tomTatLichSuCa));
}

module.exports = {
  hienTai,
  moCa,
  chotCa,
  layLichSu,
  choPhep,
};
