const { pool, truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { tinhTien } = require('../services/pricingService');
const { docBan, tinhBaoGia } = require('../services/quoteService');
const { lapKeHoachChuyenTrangThai } = require('../services/orderState');
const { kiemTraChiNhanh } = require('../middleware/auth');
const { thuocMotChiNhanh } = require('../utils/vaiTro');

const PHUONG_THUC_TT = ['TIEN_MAT', 'CHUYEN_KHOAN'];
const TRANG_THAI_DON = ['CHO_PHA', 'DANG_PHA', 'HOAN_TAT', 'HUY'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMIT_MAC_DINH = 50;
const LIMIT_TOI_DA = 200;

function soNguyenDuong(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function kiemTraUuid(value) {
  if (typeof value !== 'string' || !UUID_RE.test(value.trim())) {
    throw new AppError(400, 'VALIDATION', 'ma_client phai la UUID hop le');
  }
  return value.trim().toLowerCase();
}

function laNgay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return value;
}

function tomTatDon(don) {
  return {
    id: don.id,
    ma_don: don.ma_don,
    trang_thai: don.trang_thai,
    tong_tien_hang: don.tong_tien_hang,
    tien_giam: don.tien_giam,
    thanh_tien: don.thanh_tien,
  };
}

const CAU_HINH_DON = `
  SELECT d.*, b.ten_ban, cn.ten AS chi_nhanh_ten
    FROM don_hang d
    JOIN ban b ON b.id = d.ban_id
    JOIN chi_nhanh cn ON cn.id = d.chi_nhanh_id`;

/**
 * Gan chi tiet vao danh sach don.
 * dayDu=false: chi mon rut gon cho danh sach.
 * dayDu=true: snapshot day du + tuy chon/topping cho trang chi tiet.
 */
async function ganChiTiet(dsDon, dayDu) {
  if (dsDon.length === 0) return dsDon;

  const ids = dsDon.map((don) => don.id);
  const ctR = await truyVan(
    `SELECT id, don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien, ghi_chu
       FROM chi_tiet_don
      WHERE don_hang_id = ANY($1::bigint[])
      ORDER BY don_hang_id, id`,
    [ids]
  );

  const theoDon = new Map();
  const ctTheoId = new Map();

  for (const row of ctR.rows) {
    const donId = Number(row.don_hang_id);
    if (!theoDon.has(donId)) theoDon.set(donId, []);

    if (dayDu) {
      const ct = { ...row, tuy_chon: [], topping: [] };
      theoDon.get(donId).push(ct);
      ctTheoId.set(Number(row.id), ct);
    } else {
      theoDon.get(donId).push({
        mon_id: row.mon_id,
        ten_mon: row.ten_mon,
        so_luong: row.so_luong,
        thanh_tien: row.thanh_tien,
      });
    }
  }

  if (dayDu && ctR.rows.length > 0) {
    const ctIds = ctR.rows.map((row) => row.id);
    const optR = await truyVan(
      `SELECT chi_tiet_don_id, tuy_chon_id, topping_id, ten_snapshot, phu_thu_snapshot
         FROM chi_tiet_don_tuy_chon
        WHERE chi_tiet_don_id = ANY($1::bigint[])
        ORDER BY id`,
      [ctIds]
    );

    for (const opt of optR.rows) {
      const ct = ctTheoId.get(Number(opt.chi_tiet_don_id));
      if (!ct) continue;
      if (opt.tuy_chon_id !== null && opt.tuy_chon_id !== undefined) {
        ct.tuy_chon.push({
          id: opt.tuy_chon_id,
          ten: opt.ten_snapshot,
          phu_thu: opt.phu_thu_snapshot,
        });
      } else {
        ct.topping.push({
          id: opt.topping_id,
          ten: opt.ten_snapshot,
          gia: opt.phu_thu_snapshot,
        });
      }
    }
  }

  for (const don of dsDon) {
    const rows = theoDon.get(Number(don.id)) || [];
    if (dayDu) don.chi_tiet = rows;
    else don.mon = rows;
  }
  return dsDon;
}

async function docDonTheoId(id) {
  const r = await truyVan(`${CAU_HINH_DON} WHERE d.id = $1`, [id]);
  return r.rows;
}

async function docDonTheoMaClient(maClient) {
  const r = await truyVan(`${CAU_HINH_DON} WHERE d.ma_client = $1`, [maClient]);
  return r.rows;
}

/**
 * POST /api/don-hang/tam-tinh (P)
 * Khong ghi DB; chi nhanh suy tu ban_id.
 */
async function tamTinh(req, res) {
  const body = req.body || {};
  const banId = soNguyenDuong(body.ban_id);
  const dsMon = Array.isArray(body.mon) ? body.mon : body.items;

  if (!banId) throw new AppError(400, 'VALIDATION', 'ban_id khong hop le');
  if (!Array.isArray(dsMon) || dsMon.length === 0) {
    throw new AppError(400, 'VALIDATION', 'Phai chon it nhat 1 mon');
  }

  const kq = await tinhBaoGia(pool, banId, dsMon, body.ma_giam_gia);

  res.json({
    ban: {
      id: kq.ban.id,
      ten_ban: kq.ban.ten_ban,
      chi_nhanh_id: kq.ban.chi_nhanh_id,
      chi_nhanh_ten: kq.ban.chi_nhanh_ten,
    },
    chi_tiet: kq.chiTiet,
    tong_tien_hang: kq.tongTienHang,
    tien_giam: kq.tienGiam,
    thanh_tien: kq.thanhTien,
    ma_giam_gia: kq.maGiamGia
      ? {
          ma: kq.maGiamGia.ma,
          loai_giam: kq.maGiamGia.loai_giam,
          gia_tri: kq.maGiamGia.gia_tri,
        }
      : null,
  });
}

/**
 * POST /api/don-hang (O)
 * Mot transaction dung 5 buoc tai AGENTS.md 7.3.
 */
async function taoDon(req, res) {
  const body = req.body || {};
  const banId = soNguyenDuong(body.ban_id);
  const dsMon = Array.isArray(body.mon) ? body.mon : body.items;
  const maClient = kiemTraUuid(body.ma_client);
  const phuongThucTt = body.phuong_thuc_tt || 'TIEN_MAT';

  if (!banId) throw new AppError(400, 'VALIDATION', 'ban_id khong hop le');
  if (!Array.isArray(dsMon) || dsMon.length === 0) {
    throw new AppError(400, 'VALIDATION', 'Don hang phai co it nhat 1 mon');
  }
  if (!PHUONG_THUC_TT.includes(phuongThucTt)) {
    throw new AppError(400, 'VALIDATION', 'phuong_thuc_tt khong hop le');
  }

  let ketQua;
  try {
    ketQua = await trongGiaoDich(async (client) => {
      // Buoc 1: ban -> chi nhanh -> khoa ca dang mo.
      const ban = await docBan(client, banId);

      const caR = await client.query(
        `SELECT id
           FROM ca_lam
          WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO'
          FOR UPDATE`,
        [ban.chi_nhanh_id]
      );
      if (caR.rows.length === 0) {
        throw new AppError(409, 'CHUA_MO_CA', 'Chi nhanh chua mo ca');
      }
      const caLamId = caR.rows[0].id;

      // Buoc 2: idempotency theo ma_client.
      const cuR = await client.query('SELECT * FROM don_hang WHERE ma_client = $1', [
        maClient,
      ]);
      if (cuR.rows.length > 0) {
        return { don: cuR.rows[0], moi: false };
      }

      // Buoc 3: doc gia that + tinh tien/giam gia trong transaction.
      const ketQuaTinh = await tinhTien(
        client,
        ban.chi_nhanh_id,
        dsMon,
        body.ma_giam_gia
      );

      const khachId =
        req.nguoiDung && req.nguoiDung.vai_tro === 'KHACH'
          ? req.nguoiDung.id
          : null;
      const ghiChu =
        typeof body.ghi_chu === 'string' && body.ghi_chu.trim()
          ? body.ghi_chu.trim()
          : null;

      // Buoc 4: don + chi tiet snapshot + log.
      const donR = await client.query(
        `INSERT INTO don_hang
           (chi_nhanh_id, ban_id, khach_id, ca_lam_id, ma_giam_gia_id, trang_thai,
            tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, ghi_chu, ma_client)
         VALUES ($1, $2, $3, $4, $5, 'CHO_PHA', $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          ban.chi_nhanh_id,
          banId,
          khachId,
          caLamId,
          ketQuaTinh.maGiamGia ? ketQuaTinh.maGiamGia.id : null,
          ketQuaTinh.tongTienHang,
          ketQuaTinh.tienGiam,
          ketQuaTinh.thanhTien,
          phuongThucTt,
          ghiChu,
          maClient,
        ]
      );
      const don = donR.rows[0];

      for (const ct of ketQuaTinh.chiTiet) {
        const ctR = await client.query(
          `INSERT INTO chi_tiet_don
             (don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien, ghi_chu)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING id`,
          [
            don.id,
            ct.mon_id,
            ct.ten_mon,
            ct.don_gia,
            ct.phu_thu,
            ct.so_luong,
            ct.thanh_tien,
            ct.ghi_chu,
          ]
        );
        const chiTietId = ctR.rows[0].id;

        for (const tc of ct.tuy_chon) {
          await client.query(
            `INSERT INTO chi_tiet_don_tuy_chon
               (chi_tiet_don_id, tuy_chon_id, ten_snapshot, phu_thu_snapshot)
             VALUES ($1, $2, $3, $4)`,
            [chiTietId, tc.id, tc.ten, tc.phu_thu]
          );
        }
        for (const tp of ct.topping) {
          await client.query(
            `INSERT INTO chi_tiet_don_tuy_chon
               (chi_tiet_don_id, topping_id, ten_snapshot, phu_thu_snapshot)
             VALUES ($1, $2, $3, $4)`,
            [chiTietId, tp.id, tp.ten, tp.gia]
          );
        }
      }

      await client.query(
        `INSERT INTO don_hang_log (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id)
         VALUES ($1, NULL, 'CHO_PHA', $2)`,
        [don.id, khachId]
      );

      // Buoc 5: tru luot ma co dieu kien; 0 dong => rollback ca transaction.
      if (ketQuaTinh.maGiamGia) {
        const upd = await client.query(
          `UPDATE ma_giam_gia
              SET da_dung = da_dung + 1
            WHERE id = $1
              AND dang_bat
              AND now() BETWEEN tu_luc AND den_luc
              AND da_dung < so_luot_toi_da
            RETURNING id`,
          [ketQuaTinh.maGiamGia.id]
        );
        if (upd.rowCount === 0) {
          throw new AppError(400, 'MA_HET_LUOT', 'Ma giam gia da het luot');
        }
      }

      return { don, moi: true };
    });
  } catch (err) {
    // Hai request cung ma_client: mot request thang, request kia tra don cu.
    if (err.code === '23505' && err.constraint === 'uq_don_hang_ma_client') {
      const cu = await truyVan('SELECT * FROM don_hang WHERE ma_client = $1', [
        maClient,
      ]);
      if (cu.rows.length > 0) {
        return res.status(200).json(tomTatDon(cu.rows[0]));
      }
    }
    throw err;
  }

  res.status(ketQua.moi ? 201 : 200).json(tomTatDon(ketQua.don));
}

/**
 * GET /api/don-hang/:id (A hoac K dung chu don)
 */
async function layMot(req, res) {
  const id = soNguyenDuong(req.params.id);
  if (!id) throw new AppError(400, 'VALIDATION', 'id don hang khong hop le');

  const dsDon = await docDonTheoId(id);
  if (dsDon.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Khong tim thay don hang');
  }
  const don = dsDon[0];
  const vaiTro = req.nguoiDung.vai_tro;

  if (vaiTro === 'KHACH') {
    if (don.khach_id === null || Number(don.khach_id) !== Number(req.nguoiDung.id)) {
      throw new AppError(403, 'FORBIDDEN', 'Khong duoc xem don cua nguoi khac');
    }
  } else if (thuocMotChiNhanh(vaiTro)) {
    kiemTraChiNhanh(req, don.chi_nhanh_id);
  } else if (vaiTro !== 'CHU_CHUOI') {
    throw new AppError(403, 'FORBIDDEN', 'Khong du quyen');
  }

  await ganChiTiet(dsDon, true);
  res.json(dsDon[0]);
}

/**
 * GET /api/don-hang/ma-client/:maClient (P)
 */
async function layTheoMaClient(req, res) {
  const maClient = kiemTraUuid(req.params.maClient);
  const dsDon = await docDonTheoMaClient(maClient);
  if (dsDon.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Khong tim thay don hang');
  }
  await ganChiTiet(dsDon, true);
  res.json(dsDon[0]);
}

/**
 * POST /api/don-hang/ma-client/:maClient/huy (P)
 */
async function huyTheoMaClient(req, res) {
  const maClient = kiemTraUuid(req.params.maClient);
  const lyDoHuy =
    typeof (req.body || {}).ly_do_huy === 'string'
      ? req.body.ly_do_huy.trim()
      : '';
  if (!lyDoHuy) {
    throw new AppError(400, 'VALIDATION', 'Phai co ly_do_huy khi huy don');
  }
  if (lyDoHuy.length > 255) {
    throw new AppError(400, 'VALIDATION', 'ly_do_huy toi da 255 ky tu');
  }

  const don = await trongGiaoDich(async (client) => {
    const r = await client.query(
      'SELECT * FROM don_hang WHERE ma_client = $1 FOR UPDATE',
      [maClient]
    );
    if (r.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Khong tim thay don hang');
    }
    const cu = r.rows[0];
    if (cu.trang_thai !== 'CHO_PHA') {
      if (cu.trang_thai === 'HOAN_TAT' || cu.trang_thai === 'HUY') {
        throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang da ket thuc');
      }
      throw new AppError(
        400,
        'TRANSITION_KHONG_HOP_LE',
        'Chi duoc huy don dang cho pha'
      );
    }

    const upd = await client.query(
      `UPDATE don_hang
          SET trang_thai = 'HUY', huy_luc = now(), ly_do_huy = $1
        WHERE id = $2 AND trang_thai = 'CHO_PHA'
        RETURNING *`,
      [lyDoHuy, cu.id]
    );
    if (upd.rowCount === 0) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang da ket thuc');
    }

    await client.query(
      `INSERT INTO don_hang_log
         (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id, ghi_chu)
       VALUES ($1, 'CHO_PHA', 'HUY', NULL, $2)`,
      [cu.id, lyDoHuy]
    );

    return upd.rows[0];
  });

  res.json(tomTatDon(don));
}

/**
 * GET /api/don-hang?chi_nhanh_id=&trang_thai=&tu=&den=&limit=&offset= (A)
 */
async function danhSach(req, res) {
  const q = req.query;
  const dk = [];
  const params = [];

  let chiNhanhId = null;
  if (thuocMotChiNhanh(req.nguoiDung.vai_tro)) {
    // AGENTS.md 3.4: QUAN_LY / PHUC_VU / PHA_CHE bi ep ve chi nhanh cua minh, bo qua query.
    chiNhanhId = Number(req.nguoiDung.chi_nhanh_id);
  } else if (q.chi_nhanh_id !== undefined && q.chi_nhanh_id !== '') {
    chiNhanhId = soNguyenDuong(q.chi_nhanh_id);
    if (!chiNhanhId) {
      throw new AppError(400, 'VALIDATION', 'chi_nhanh_id khong hop le');
    }
  }
  if (chiNhanhId !== null) {
    params.push(chiNhanhId);
    dk.push(`d.chi_nhanh_id = $${params.length}`);
  }

  const trangThai = q.trang_thai || null;
  if (trangThai !== null) {
    if (!TRANG_THAI_DON.includes(trangThai)) {
      throw new AppError(400, 'VALIDATION', 'trang_thai khong hop le');
    }
    params.push(trangThai);
    dk.push(`d.trang_thai = $${params.length}`);
  }

  let tu = null;
  if (q.tu !== undefined && q.tu !== '') {
    tu = laNgay(q.tu);
    if (!tu) throw new AppError(400, 'VALIDATION', 'tu phai la ngay YYYY-MM-DD');
    params.push(tu);
    dk.push(`d.tao_luc >= ($${params.length}::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
  }

  let den = null;
  if (q.den !== undefined && q.den !== '') {
    den = laNgay(q.den);
    if (!den) throw new AppError(400, 'VALIDATION', 'den phai la ngay YYYY-MM-DD');
    params.push(den);
    dk.push(
      `d.tao_luc < ((($${params.length}::date + 1)::timestamp) AT TIME ZONE 'Asia/Ho_Chi_Minh')`
    );
  }
  if (tu && den && tu > den) {
    throw new AppError(400, 'VALIDATION', 'tu phai nho hon hoac bang den');
  }

  let limit = LIMIT_MAC_DINH;
  if (q.limit !== undefined && q.limit !== '') {
    const n = Number(q.limit);
    if (!Number.isInteger(n) || n <= 0) {
      throw new AppError(400, 'VALIDATION', 'limit khong hop le');
    }
    limit = Math.min(n, LIMIT_TOI_DA);
  }

  let offset = 0;
  if (q.offset !== undefined && q.offset !== '') {
    const n = Number(q.offset);
    if (!Number.isInteger(n) || n < 0) {
      throw new AppError(400, 'VALIDATION', 'offset khong hop le');
    }
    offset = n;
  }

  const where = dk.length > 0 ? `WHERE ${dk.join(' AND ')}` : '';

  const demR = await truyVan(
    `SELECT count(*)::int AS tong FROM don_hang d ${where}`,
    params
  );

  const dsParams = [...params, limit, offset];
  const dsR = await truyVan(
    `${CAU_HINH_DON}
     ${where}
     ORDER BY d.tao_luc DESC, d.id DESC
     LIMIT $${dsParams.length - 1} OFFSET $${dsParams.length}`,
    dsParams
  );

  // chi_tiet=1: tra day du dong mon + tuy chon/topping (man hinh pha che cua Admin); mac dinh chi mon rut gon.
  const dayDu = q.chi_tiet === '1' || q.chi_tiet === 'true';
  await ganChiTiet(dsR.rows, dayDu);

  res.json({
    don_hang: dsR.rows,
    tong: demR.rows[0].tong,
    limit,
    offset,
  });
}

/**
 * PATCH /api/don-hang/:id/trang-thai
 */
async function doiTrangThai(req, res) {
  const donId = soNguyenDuong(req.params.id);
  const { trang_thai: trangThai, ly_do_huy: lyDoHuy } = req.body || {};

  if (!donId) throw new AppError(400, 'VALIDATION', 'id don hang khong hop le');
  if (!['DANG_PHA', 'HOAN_TAT', 'HUY'].includes(trangThai)) {
    throw new AppError(400, 'VALIDATION', 'trang_thai khong hop le');
  }

  const donSau = await trongGiaoDich(async (client) => {
    const r = await client.query('SELECT * FROM don_hang WHERE id = $1 FOR UPDATE', [donId]);
    if (r.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Khong tim thay don hang');
    }
    const don = r.rows[0];
    const keHoach = lapKeHoachChuyenTrangThai(
      don,
      req.nguoiDung,
      trangThai,
      lyDoHuy
    );

    const upd = await client.query(
      `UPDATE don_hang
          SET trang_thai = $1::varchar,
              hoan_tat_luc = CASE WHEN $1 = 'HOAN_TAT' THEN now() ELSE hoan_tat_luc END,
              huy_luc = CASE WHEN $1 = 'HUY' THEN now() ELSE huy_luc END,
              ly_do_huy = CASE WHEN $1 = 'HUY' THEN $2 ELSE ly_do_huy END
        WHERE id = $3 AND trang_thai = $4::varchar
        RETURNING *`,
      [keHoach.trangThaiMoi, keHoach.lyDoHuy, donId, don.trang_thai]
    );
    if (upd.rowCount === 0) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang vua duoc cap nhat boi nguoi khac');
    }
    const donMoi = upd.rows[0];

    if (keHoach.diem > 0) {
      await client.query(
        'UPDATE nguoi_dung SET diem_tich_luy = diem_tich_luy + $1 WHERE id = $2',
        [keHoach.diem, donMoi.khach_id]
      );
      await client.query(
        `INSERT INTO lich_su_diem (khach_id, don_hang_id, thay_doi, ly_do)
         VALUES ($1, $2, $3, $4)`,
        [donMoi.khach_id, donMoi.id, keHoach.diem, 'Hoan tat don']
      );
    }

    await client.query(
      `INSERT INTO don_hang_log (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id, ghi_chu)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        donMoi.id,
        don.trang_thai,
        keHoach.trangThaiMoi,
        req.nguoiDung.id,
        keHoach.lyDoHuy,
      ]
    );

    return donMoi;
  });

  res.json(tomTatDon(donSau));
}

module.exports = {
  tamTinh,
  taoDon,
  layMot,
  layTheoMaClient,
  huyTheoMaClient,
  danhSach,
  doiTrangThai,
};
