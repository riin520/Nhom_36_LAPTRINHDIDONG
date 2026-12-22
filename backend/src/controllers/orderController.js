const { pool, truyVan, trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { tinhTien } = require('../services/pricingService');
const { docBan, tinhBaoGia } = require('../services/quoteService');
const { docTaiKhoanKhiGhi } = require('../services/catalogAuthorization');
const { lapKeHoachChuyenTrangThai } = require('../services/orderState');
const { docGioHang, docGhiChu, docMaGiamGia, docBaoGiaDuKien } = require('../utils/orderInput');
const { soJson, docIdDb } = require('../services/pricing');
const { timDonReplay } = require('../services/orderReplay');

const PHUONG_THUC_TT = ['TIEN_MAT', 'CHUYEN_KHOAN'];
const TRANG_THAI_DON = ['CHO_PHA', 'DANG_PHA', 'HOAN_TAT', 'HUY'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMIT_MAC_DINH = 50;
const LIMIT_TOI_DA = 200;
const DIEM_TOI_DA = 2147483647; // INTEGER trong schema.

function docSoNguyenTruyVan(value) {
  // Express có thể trả một mảng một phần tử cho query dạng limit[]=...
  while (Array.isArray(value) && value.length === 1) value = value[0];
  if (typeof value !== 'string') return null;

  const chuoi = value.trim();
  const so = Number(chuoi);
  if (!Number.isInteger(so)) return null;

  // Với số thập phân, kiểm phân số từ chuỗi gốc vì Number có thể làm tròn
  // phần lẻ hoặc đưa một số rất nhỏ về 0. Các dạng 0x, 0o, 0b vốn là số nguyên.
  const thapPhan = /^[+-]?(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(chuoi);
  if (thapPhan) {
    const phanLe = thapPhan[2] || '';
    const chuSo = thapPhan[1] + phanLe;
    const cuoi = /[1-9]0*$/.exec(chuSo);
    if (cuoi) {
      const soKhongCuoi = cuoi[0].length - 1;
      if (Number(thapPhan[3] || 0) < phanLe.length - soKhongCuoi) return null;
    }
  }
  return so;
}

function docIdTruyVan(value) {
  const id = docSoNguyenTruyVan(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function docIdPhamVi(id) {
  // Middleware dùng type parser BIGINT chung. Giá trị ngoài miền có thể đã bị làm tròn.
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(403, 'FORBIDDEN', 'Không thể xác minh phạm vi truy cập');
  }
  return id;
}

function kiemTraUuid(value) {
  if (typeof value !== 'string' || !UUID_RE.test(value.trim())) {
    throw new AppError(400, 'VALIDATION', 'ma_client phải là UUID hợp lệ');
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

const COT_DOC_DON = `
  d.id::text AS id, d.ma_don, d.chi_nhanh_id::text AS chi_nhanh_id, d.ban_id::text AS ban_id,
  d.khach_id::text AS khach_id, d.ca_lam_id::text AS ca_lam_id, d.ma_giam_gia_id::text AS ma_giam_gia_id,
  d.trang_thai, d.tong_tien_hang::text AS tong_tien_hang, d.tien_giam::text AS tien_giam,
  d.thanh_tien::text AS thanh_tien, d.phuong_thuc_tt, d.ghi_chu, d.ly_do_huy,
  d.tao_luc, d.hoan_tat_luc, d.huy_luc, b.ten_ban, cn.ten AS chi_nhanh_ten`;

const BANG_DOC_DON = `
    FROM don_hang d
    JOIN ban b ON b.id = d.ban_id
    JOIN chi_nhanh cn ON cn.id = d.chi_nhanh_id`;

function docIdNullable(value) {
  return value === null ? null : docIdDb(value);
}

function docHeaderDon(don) {
  return {
    ...don,
    id: docIdDb(don.id),
    chi_nhanh_id: docIdDb(don.chi_nhanh_id),
    ban_id: docIdDb(don.ban_id),
    khach_id: docIdNullable(don.khach_id),
    ca_lam_id: docIdNullable(don.ca_lam_id),
    ma_giam_gia_id: docIdNullable(don.ma_giam_gia_id),
    tong_tien_hang: soJson(don.tong_tien_hang),
    tien_giam: soJson(don.tien_giam),
    thanh_tien: soJson(don.thanh_tien),
  };
}

/**
 * Gan chi tiet vao danh sach don.
 * dayDu=false: chi mon rut gon cho danh sach.
 * dayDu=true: snapshot day du + tuy chon/topping cho trang chi tiet.
 */
async function ganChiTiet(dsDon, dayDu, query = truyVan) {
  const donDaKiem = dsDon.map(docHeaderDon);
  if (donDaKiem.length === 0) return donDaKiem;

  const ids = donDaKiem.map((don) => don.id);
  const ctR = await query(
    `SELECT ct.id::text AS id, ct.don_hang_id::text AS don_hang_id, ct.mon_id::text AS mon_id,
            ct.ten_mon, ct.don_gia::text AS don_gia, ct.phu_thu::text AS phu_thu,
            ct.so_luong, ct.thanh_tien::text AS thanh_tien, ct.ghi_chu
       FROM chi_tiet_don ct
      WHERE ct.don_hang_id = ANY($1::bigint[])
      ORDER BY ct.don_hang_id, ct.id`,
    [ids]
  );

  const theoDon = new Map();
  const ctTheoId = new Map();

  for (const row of ctR.rows) {
    const ct = {
      ...row,
      id: docIdDb(row.id),
      don_hang_id: docIdDb(row.don_hang_id),
      mon_id: docIdDb(row.mon_id),
      don_gia: soJson(row.don_gia),
      phu_thu: soJson(row.phu_thu),
      so_luong: soJson(row.so_luong),
      thanh_tien: soJson(row.thanh_tien),
    };
    const donId = ct.don_hang_id;
    if (!theoDon.has(donId)) theoDon.set(donId, []);

    if (dayDu) {
      ct.tuy_chon = [];
      ct.topping = [];
      theoDon.get(donId).push(ct);
      ctTheoId.set(ct.id, ct);
    } else {
      theoDon.get(donId).push({
        mon_id: ct.mon_id,
        ten_mon: ct.ten_mon,
        so_luong: ct.so_luong,
        thanh_tien: ct.thanh_tien,
      });
    }
  }

  if (dayDu && ctR.rows.length > 0) {
    const optR = await query(
      `SELECT chi_tiet_don_id::text AS chi_tiet_don_id, tuy_chon_id::text AS tuy_chon_id,
              topping_id::text AS topping_id, so_luong_topping, ten_snapshot, phu_thu_snapshot::text AS phu_thu_snapshot
         FROM chi_tiet_don_tuy_chon
        WHERE chi_tiet_don_id = ANY($1::bigint[])
        ORDER BY id`,
      [[...ctTheoId.keys()]]
    );

    for (const opt of optR.rows) {
      const ct = ctTheoId.get(docIdDb(opt.chi_tiet_don_id));
      if (!ct) continue;
      const tuyChonId = docIdNullable(opt.tuy_chon_id);
      const toppingId = docIdNullable(opt.topping_id);
      const phuThu = soJson(opt.phu_thu_snapshot);
      if (tuyChonId !== null) {
        ct.tuy_chon.push({
          id: tuyChonId,
          ten: opt.ten_snapshot,
          phu_thu: phuThu,
        });
      } else {
        ct.topping.push({
          id: toppingId,
          ten: opt.ten_snapshot,
          gia: phuThu,
          so_luong: opt.so_luong_topping ?? 1,
        });
      }
    }
  }

  for (const don of donDaKiem) {
    const rows = theoDon.get(don.id) || [];
    if (dayDu) don.chi_tiet = rows;
    else don.mon = rows;
  }
  return donDaKiem;
}

async function docDonTheoId(id) {
  const r = await truyVan(`SELECT ${COT_DOC_DON} ${BANG_DOC_DON} WHERE d.id = $1`, [id]);
  return r.rows;
}

async function docDonTheoMaClient(maClient) {
  const r = await truyVan(
    `SELECT ${COT_DOC_DON}, d.ma_client ${BANG_DOC_DON}
      WHERE d.ma_client = $1 AND d.khach_id IS NULL`,
    [maClient]
  );
  return r.rows;
}

/**
 * POST /api/don-hang/tam-tinh (P)
 * Khong ghi DB; chi nhanh suy tu ban_id.
 */
async function tamTinh(req, res) {
  const { banId, dsMon } = docGioHang(req.body);
  const kq = await tinhBaoGia(pool, banId, dsMon, docMaGiamGia(req.body.ma_giam_gia));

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
    bao_gia_du_kien: tongBaoGia(kq),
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
function tongBaoGia(kq) {
  return { tong_tien_hang: kq.tongTienHang, tien_giam: kq.tienGiam, thanh_tien: kq.thanhTien };
}

function loiBaoGiaThayDoi() {
  return new AppError(409, 'BAO_GIA_DA_THAY_DOI', 'Báo giá đã thay đổi. Vui lòng lấy báo giá mới và xác nhận lại.');
}

function tomTatDatDon(don) {
  if (!don || typeof don.ma_don !== 'string' || !don.ma_don || !TRANG_THAI_DON.includes(don.trang_thai)) {
    throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
  }
  const tong = soJson(don.tong_tien_hang);
  const giam = soJson(don.tien_giam);
  const thanhTien = soJson(don.thanh_tien);
  if (tong - giam !== thanhTien) throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
  return tomTatDon({ ...don, id: docIdDb(don.id), tong_tien_hang: tong, tien_giam: giam, thanh_tien: thanhTien });
}

async function docBanVaKhoaCa(client, banId) {
  const ban = await docBan(client, banId);
  const { rows: [ca] } = await client.query(
    `SELECT id::text AS id
       FROM ca_lam
      WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO'
      FOR UPDATE`,
    [ban.chi_nhanh_id]
  );
  if (!ca) throw new AppError(409, 'CHUA_MO_CA', 'Chi nhánh chưa mở ca');
  return { ban, caLamId: docIdDb(ca.id) };
}

async function taoDon(req, res) {
  const { body } = req;
  const { banId, dsMon } = docGioHang(body);
  const maClient = kiemTraUuid(body.ma_client);
  const phuongThucTt = Object.hasOwn(body, 'phuong_thuc_tt') ? body.phuong_thuc_tt : 'TIEN_MAT';
  if (!PHUONG_THUC_TT.includes(phuongThucTt)) {
    throw new AppError(400, 'VALIDATION', 'phuong_thuc_tt không hợp lệ');
  }
  const khachId = req.nguoiDung ? docIdDb(req.nguoiDung.id) : null;
  const ghiChu = docGhiChu(body.ghi_chu);
  const maGiamGia = docMaGiamGia(body.ma_giam_gia);
  const baoGia = docBaoGiaDuKien(body.bao_gia_du_kien);
  const yeuCau = { banId, dsMon, maClient, phuongThucTt, khachId, ghiChu, maGiamGia };

  async function timDonCu(executor) {
    const don = await timDonReplay(executor, yeuCau);
    return don && { moi: false, dto: tomTatDatDon(don) };
  }

  let ketQua;
  try {
    ketQua = await trongGiaoDich(async (client) => {
      await client.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      const cu = await timDonCu(client);
      if (cu) return cu;

      let phamVi;
      try {
        phamVi = await docBanVaKhoaCa(client, banId);
      } catch (err) {
        if (err.laAppError && ['BAN_KHONG_HOP_LE', 'CHI_NHANH_TAM_NGHI', 'CHUA_MO_CA'].includes(err.code)) {
          const vuaCommit = await timDonCu(client);
          if (vuaCommit) return vuaCommit;
        }
        throw err;
      }

      const vuaCommit = await timDonCu(client);
      if (vuaCommit) return vuaCommit;

      const { ban, caLamId } = phamVi;
      const ketQuaTinh = await tinhTien(
        client,
        ban.chi_nhanh_id,
        dsMon,
        maGiamGia,
        { theoGiaoDich: true }
      );

      if (baoGia && Object.entries(tongBaoGia(ketQuaTinh)).some(([key, value]) => baoGia[key] !== value)) {
        throw loiBaoGiaThayDoi();
      }

      // Buoc 4: don + chi tiet snapshot + log.
      const donR = await client.query(
        `INSERT INTO don_hang
           (chi_nhanh_id, ban_id, khach_id, ca_lam_id, ma_giam_gia_id, trang_thai,
            tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, ghi_chu, ma_client)
         VALUES ($1, $2, $3, $4, $5, 'CHO_PHA', $6, $7, $8, $9, $10, $11)
         RETURNING id::text AS id, ma_don, trang_thai, tong_tien_hang::text AS tong_tien_hang,
                   tien_giam::text AS tien_giam, thanh_tien::text AS thanh_tien`,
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
      const dto = tomTatDatDon(donR.rows[0]);

      for (const ct of ketQuaTinh.chiTiet) {
        const ctR = await client.query(
          `INSERT INTO chi_tiet_don
             (don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien, ghi_chu)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING id::text AS id`,
          [
            dto.id,
            ct.mon_id,
            ct.ten_mon,
            ct.don_gia,
            ct.phu_thu,
            ct.so_luong,
            ct.thanh_tien,
            ct.ghi_chu,
          ]
        );
        const chiTietId = docIdDb(ctR.rows[0]?.id);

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
               (chi_tiet_don_id, topping_id, ten_snapshot, phu_thu_snapshot, so_luong_topping)
             VALUES ($1, $2, $3, $4, $5)`,
            [chiTietId, tp.id, tp.ten, tp.gia, tp.so_luong]
          );
        }
      }

      await client.query(
        `INSERT INTO don_hang_log (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id)
         VALUES ($1, NULL, 'CHO_PHA', $2)`,
        [dto.id, khachId]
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
              AND phien_ban_cau_hinh = $2::bigint
            RETURNING id`,
          [ketQuaTinh.maGiamGia.id, ketQuaTinh.maGiamGia.phien_ban_cau_hinh]
        );
        if (upd.rowCount === 0) {
          const { rows: [moi] } = await client.query(
            'SELECT phien_ban_cau_hinh::text AS phien_ban_cau_hinh FROM ma_giam_gia WHERE id = $1',
            [ketQuaTinh.maGiamGia.id]
          );
          if (moi?.phien_ban_cau_hinh !== ketQuaTinh.maGiamGia.phien_ban_cau_hinh) throw loiBaoGiaThayDoi();
          throw new AppError(400, 'MA_HET_LUOT', 'Mã giảm giá đã hết lượt');
        }
      }

      return { dto, moi: true };
    });
  } catch (err) {
    // Hai request cung ma_client: mot request thang, request kia tra don cu.
    if (err.code === '23505' && err.constraint === 'uq_don_hang_ma_client') {
      const cu = await timDonCu(pool);
      if (cu) return res.status(200).json(cu.dto);
    }
    throw err;
  }

  res.status(ketQua.moi ? 201 : 200).json(ketQua.dto);
}

/**
 * GET /api/don-hang/:id (A hoac K dung chu don)
 */
async function layMot(req, res) {
  const id = docIdTruyVan(req.params.id);
  if (!id) throw new AppError(400, 'VALIDATION', 'ID đơn hàng không hợp lệ');

  const { vai_tro: vaiTro, chi_nhanh_id: chiNhanhId, id: nguoiDungId } = req.nguoiDung;
  const taiKhoanId = docIdPhamVi(nguoiDungId);
  const phamViChiNhanh = vaiTro === 'QUAN_LY' ? docIdPhamVi(chiNhanhId) : null;
  const dsDon = await docDonTheoId(id);
  if (dsDon.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng');
  }
  const don = dsDon[0];

  if (vaiTro === 'KHACH') {
    if (docIdNullable(don.khach_id) !== taiKhoanId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không được xem đơn của người khác');
    }
  } else if (vaiTro === 'QUAN_LY') {
    if (docIdDb(don.chi_nhanh_id) !== phamViChiNhanh) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn không được truy cập chi nhánh khác');
    }
  } else if (vaiTro !== 'CHU_CHUOI') {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này');
  }

  const [ketQua] = await ganChiTiet(dsDon, true);
  res.json(ketQua);
}

/**
 * GET /api/don-hang/ma-client/:maClient (P)
 */
async function layTheoMaClient(req, res) {
  const maClient = kiemTraUuid(req.params.maClient);
  const dsDon = await docDonTheoMaClient(maClient);
  if (dsDon.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng');
  }
  const [ketQua] = await ganChiTiet(dsDon, true);
  res.json(ketQua);
}

const COT_TOM_TAT_DON_CHINH_XAC = `
  id::text AS id, ma_don, trang_thai, tong_tien_hang::text AS tong_tien_hang,
  tien_giam::text AS tien_giam, thanh_tien::text AS thanh_tien`;

function docTomTatDonChinhXac(don) {
  return tomTatDon({
    id: docIdDb(don.id),
    ma_don: don.ma_don,
    trang_thai: don.trang_thai,
    tong_tien_hang: soJson(don.tong_tien_hang),
    tien_giam: soJson(don.tien_giam),
    thanh_tien: soJson(don.thanh_tien),
  });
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
    throw new AppError(400, 'VALIDATION', 'Cần cung cấp ly_do_huy khi hủy đơn');
  }
  if (lyDoHuy.includes('\u0000')) {
    throw new AppError(400, 'VALIDATION', 'ly_do_huy không hợp lệ');
  }
  if ([...lyDoHuy].length > 255) {
    throw new AppError(400, 'VALIDATION', 'ly_do_huy tối đa 255 ký tự');
  }

  const don = await trongGiaoDich(async (client) => {
    const r = await client.query(
      `SELECT ${COT_TOM_TAT_DON_CHINH_XAC}
         FROM don_hang WHERE ma_client = $1 AND khach_id IS NULL FOR UPDATE`,
      [maClient]
    );
    if (r.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng');
    }
    const cu = docTomTatDonChinhXac(r.rows[0]);
    if (cu.trang_thai !== 'CHO_PHA') {
      if (cu.trang_thai === 'HOAN_TAT' || cu.trang_thai === 'HUY') {
        throw new AppError(409, 'DON_DA_KET_THUC', 'Đơn hàng đã kết thúc');
      }
      throw new AppError(
        400,
        'TRANSITION_KHONG_HOP_LE',
        'Chỉ được hủy đơn đang chờ pha'
      );
    }

    const upd = await client.query(
      `UPDATE don_hang
          SET trang_thai = 'HUY', huy_luc = now(), ly_do_huy = $1
        WHERE id = $2 AND trang_thai = 'CHO_PHA'
        RETURNING ${COT_TOM_TAT_DON_CHINH_XAC}`,
      [lyDoHuy, cu.id]
    );
    if (upd.rowCount === 0) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Đơn hàng đã kết thúc');
    }
    const ketQua = docTomTatDonChinhXac(upd.rows[0]);

    await client.query(
      `INSERT INTO don_hang_log
         (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id, ghi_chu)
       VALUES ($1, 'CHO_PHA', 'HUY', NULL, $2)`,
      [cu.id, lyDoHuy]
    );

    return ketQua;
  });

  res.json(don);
}

/**
 * GET /api/don-hang?chi_nhanh_id=&trang_thai=&tu=&den=&limit=&offset= (A)
 */
async function danhSach(req, res) {
  docIdPhamVi(req.nguoiDung.id);
  const q = req.query;
  const dk = [];
  const params = [];

  let chiNhanhId = null;
  if (req.nguoiDung.vai_tro === 'QUAN_LY') {
    // AGENTS.md 3.4: QUAN_LY bi ep ve chi nhanh cua minh, bo qua query.
    chiNhanhId = docIdPhamVi(req.nguoiDung.chi_nhanh_id);
  } else if (q.chi_nhanh_id !== undefined && q.chi_nhanh_id !== '') {
    chiNhanhId = docIdTruyVan(q.chi_nhanh_id);
    if (!chiNhanhId) {
      throw new AppError(400, 'VALIDATION', 'chi_nhanh_id không hợp lệ');
    }
  }
  if (chiNhanhId !== null) {
    params.push(chiNhanhId);
    dk.push(`d.chi_nhanh_id = $${params.length}`);
  }

  const trangThai = q.trang_thai || null;
  if (trangThai !== null) {
    if (!TRANG_THAI_DON.includes(trangThai)) {
      throw new AppError(400, 'VALIDATION', 'trang_thai không hợp lệ');
    }
    params.push(trangThai);
    dk.push(`d.trang_thai = $${params.length}`);
  }

  let tu = null;
  if (q.tu !== undefined && q.tu !== '') {
    tu = laNgay(q.tu);
    if (!tu) throw new AppError(400, 'VALIDATION', 'tu phải là ngày YYYY-MM-DD');
    params.push(tu);
    dk.push(`d.tao_luc >= ($${params.length}::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
  }

  let den = null;
  if (q.den !== undefined && q.den !== '') {
    den = laNgay(q.den);
    if (!den) throw new AppError(400, 'VALIDATION', 'den phải là ngày YYYY-MM-DD');
    params.push(den);
    dk.push(
      `d.tao_luc < ((($${params.length}::date + 1)::timestamp) AT TIME ZONE 'Asia/Ho_Chi_Minh')`
    );
  }
  if (tu && den && tu > den) {
    throw new AppError(400, 'VALIDATION', 'tu phải nhỏ hơn hoặc bằng den');
  }

  let limit = LIMIT_MAC_DINH;
  if (q.limit !== undefined && q.limit !== '') {
    const n = docSoNguyenTruyVan(q.limit);
    if (n === null || n <= 0) {
      throw new AppError(400, 'VALIDATION', 'limit không hợp lệ');
    }
    limit = Math.min(n, LIMIT_TOI_DA);
  }

  let offset = 0;
  if (q.offset !== undefined && q.offset !== '') {
    const n = docSoNguyenTruyVan(q.offset);
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new AppError(400, 'VALIDATION', 'offset không hợp lệ');
    }
    offset = n;
  }

  const where = dk.length > 0 ? `WHERE ${dk.join(' AND ')}` : '';

  const dsParams = [...params, limit, offset];
  const { donHang, tong } = await trongGiaoDich(async (client) => {
    // Count, page và chi tiết của trang phải nhìn cùng một snapshot.
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY');
    const demR = await client.query(
      `SELECT count(*)::text AS tong FROM don_hang d ${where}`,
      params
    );
    const tong = soJson(demR.rows[0]?.tong);
    const dsR = await client.query(
      `SELECT ${COT_DOC_DON} ${BANG_DOC_DON}
       ${where}
       ORDER BY d.tao_luc DESC, d.id DESC
       LIMIT $${dsParams.length - 1} OFFSET $${dsParams.length}`,
      dsParams
    );
    return { donHang: await ganChiTiet(dsR.rows, false, client.query.bind(client)), tong };
  });

  res.json({
    don_hang: donHang,
    tong,
    limit,
    offset,
  });
}

/**
 * PATCH /api/don-hang/:id/trang-thai
 */
async function doiTrangThai(req, res) {
  const donId = docIdTruyVan(req.params.id);
  const { trang_thai: trangThai, ly_do_huy: lyDoHuy } = req.body || {};

  if (!donId) throw new AppError(400, 'VALIDATION', 'ID đơn hàng không hợp lệ');
  if (!['DANG_PHA', 'HOAN_TAT', 'HUY'].includes(trangThai)) {
    throw new AppError(400, 'VALIDATION', 'trang_thai không hợp lệ');
  }

  const taiKhoanId = docIdPhamVi(req.nguoiDung.id);
  if (req.nguoiDung.vai_tro === 'QUAN_LY') docIdPhamVi(req.nguoiDung.chi_nhanh_id);
  const donSau = await trongGiaoDich(async (client) => {
    const r = await client.query(
      `SELECT ${COT_TOM_TAT_DON_CHINH_XAC}, chi_nhanh_id::text AS chi_nhanh_id, khach_id::text AS khach_id
         FROM don_hang WHERE id = $1 FOR UPDATE`,
      [donId]
    );
    if (r.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đơn hàng');
    }
    // Cùng thứ tự với luồng cập nhật điểm: khóa đơn rồi khóa dòng tài khoản.
    const thongTin = await docTaiKhoanKhiGhi(client, taiKhoanId);
    const vaiTro = thongTin.vai_tro;
    const actor = {
      vai_tro: vaiTro,
      id: taiKhoanId,
      chi_nhanh_id: vaiTro === 'QUAN_LY' ? docIdPhamVi(thongTin.chi_nhanh_id) : null,
    };
    const don = r.rows[0];
    // Chỉ kiểm ID cần cho quyền trước khi state machine xét trạng thái và tiền.
    if (vaiTro === 'KHACH') don.khach_id = docIdNullable(don.khach_id);
    if (vaiTro === 'QUAN_LY') don.chi_nhanh_id = docIdDb(don.chi_nhanh_id);
    const keHoach = lapKeHoachChuyenTrangThai(don, actor, trangThai, lyDoHuy);

    const { id: idDaKhoa } = docTomTatDonChinhXac(don);
    const khachId = docIdNullable(don.khach_id);
    docIdDb(don.chi_nhanh_id);
    if (idDaKhoa !== donId || keHoach.diem > DIEM_TOI_DA) {
      throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    }

    const upd = await client.query(
      `UPDATE don_hang
          SET trang_thai = $1::varchar,
              hoan_tat_luc = CASE WHEN $1 = 'HOAN_TAT' THEN now() ELSE hoan_tat_luc END,
              huy_luc = CASE WHEN $1 = 'HUY' THEN now() ELSE huy_luc END,
              ly_do_huy = CASE WHEN $1 = 'HUY' THEN $2 ELSE ly_do_huy END
        WHERE id = $3 AND trang_thai = $4::varchar
        RETURNING ${COT_TOM_TAT_DON_CHINH_XAC}`,
      [keHoach.trangThaiMoi, keHoach.lyDoHuy, idDaKhoa, don.trang_thai]
    );
    if (upd.rowCount === 0) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Đơn hàng vừa được cập nhật bởi người khác');
    }
    const donMoi = docTomTatDonChinhXac(upd.rows[0]);
    if (donMoi.id !== idDaKhoa) {
      throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    }

    if (keHoach.diem > 0) {
      const ghiDiem = await client.query(
        `UPDATE nguoi_dung SET diem_tich_luy = diem_tich_luy + $1
          WHERE id = $2 AND diem_tich_luy <= $3::integer - $1`,
        [keHoach.diem, khachId, DIEM_TOI_DA]
      );
      if (ghiDiem.rowCount !== 1) {
        throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
      }
      await client.query(
        `INSERT INTO lich_su_diem (khach_id, don_hang_id, thay_doi, ly_do)
         VALUES ($1, $2, $3, $4)`,
        [khachId, idDaKhoa, keHoach.diem, 'Hoàn tất đơn']
      );
    }

    await client.query(
      `INSERT INTO don_hang_log (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id, ghi_chu)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        idDaKhoa,
        don.trang_thai,
        keHoach.trangThaiMoi,
        actor.id,
        keHoach.lyDoHuy,
      ]
    );

    return donMoi;
  });

  res.json(donSau);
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
