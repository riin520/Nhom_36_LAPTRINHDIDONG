const AppError = require('../utils/AppError');
const { laId, docCacDong, cacTopping } = require('../utils/orderInput');

const SO_LON_NHAT = BigInt(Number.MAX_SAFE_INTEGER);

function loiSoLieu() {
  return new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
}

// Chuyen text PostgreSQL sang so nguyen chinh xac truoc khi kiem mien JSON.
function docSoNguyen(value) {
  if (typeof value === 'bigint' || Number.isSafeInteger(value) ||
      (typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value))) {
    const n = BigInt(value);
    if (n >= 0n && n <= SO_LON_NHAT) return n;
  }
  throw loiSoLieu();
}

function soJson(value) {
  return Number(docSoNguyen(value));
}

function docIdDb(value) {
  const id = soJson(value);
  if (id === 0) throw loiSoLieu();
  return id;
}

/**
 * Lam tron tien giam xuong boi so 1.000d (AGENTS.md 7.2).
 */
function lamTronNghin(soTien) {
  return Number(docSoNguyen(soTien) / 1000n * 1000n);
}

/**
 * Doc du lieu mon can cho viec tinh tien: gia chi nhanh, het hang,
 * nhom tuy chon duoc gan, tuy chon, topping duoc gan.
 *
 * @param {import('pg').PoolClient} client
 * @param {number} chiNhanhId
 * @param {Array<number>} monIds
 */
async function docDuLieuMon(client, chiNhanhId, monIds) {
  const ids = [...new Set((monIds || []).filter(laId))];
  if (ids.length === 0) return [];

  const monR = await client.query(
    `SELECT m.id::text AS id, m.ten, m.dang_ban, mcn.gia_co_ban::text AS gia_co_ban, mcn.het_hang
       FROM mon m
       LEFT JOIN mon_chi_nhanh mcn
         ON mcn.mon_id = m.id AND mcn.chi_nhanh_id = $2
      WHERE m.id = ANY($1::bigint[])`,
    [ids, chiNhanhId]
  );

  const dsMon = monR.rows.map((row) => ({
    id: docIdDb(row.id),
    ten: row.ten,
    dang_ban: row.dang_ban,
    gia_co_ban: row.gia_co_ban === null ? null : soJson(row.gia_co_ban),
    het_hang: row.het_hang,
    nhom_tuy_chon: [],
    tuy_chon: [],
    topping: [],
  }));
  const monTheoId = new Map(dsMon.map((m) => [m.id, m]));

  const tcR = await client.query(
    `SELECT mtc.mon_id::text AS mon_id,
            nt.id::text AS nhom_id, nt.ten AS nhom_ten, nt.bat_buoc, nt.chon_nhieu,
            tc.id::text AS tc_id, tc.ten AS tc_ten, tc.phu_thu::text AS phu_thu, tc.dang_dung
       FROM mon_tuy_chon mtc
       JOIN nhom_tuy_chon nt ON nt.id = mtc.nhom_tuy_chon_id
       LEFT JOIN tuy_chon tc ON tc.nhom_tuy_chon_id = nt.id
      WHERE mtc.mon_id = ANY($1::bigint[])
      ORDER BY mtc.mon_id, nt.thu_tu, nt.id, tc.ten`,
    [ids]
  );

  for (const row of tcR.rows) {
    const mon = monTheoId.get(docIdDb(row.mon_id));
    if (!mon) continue;

    const nhomId = docIdDb(row.nhom_id);
    let nhom = mon.nhom_tuy_chon.find((n) => n.id === nhomId);
    if (!nhom) {
      nhom = {
        id: nhomId,
        ten: row.nhom_ten,
        bat_buoc: row.bat_buoc,
        chon_nhieu: row.chon_nhieu,
      };
      mon.nhom_tuy_chon.push(nhom);
    }
    if (row.tc_id !== null) {
      mon.tuy_chon.push({
        id: docIdDb(row.tc_id),
        nhom_tuy_chon_id: nhomId,
        ten: row.tc_ten,
        phu_thu: soJson(row.phu_thu),
        dang_dung: row.dang_dung,
      });
    }
  }

  const topR = await client.query(
    `SELECT mt.mon_id::text AS mon_id, t.id::text AS id, t.ten, t.gia::text AS gia, t.dang_dung
       FROM mon_topping mt
       JOIN topping t ON t.id = mt.topping_id
      WHERE mt.mon_id = ANY($1::bigint[])
      ORDER BY mt.mon_id, t.ten`,
    [ids]
  );

  for (const row of topR.rows) {
    const mon = monTheoId.get(docIdDb(row.mon_id));
    if (!mon) continue;
    mon.topping.push({
      id: docIdDb(row.id),
      ten: row.ten,
      gia: soJson(row.gia),
      dang_dung: row.dang_dung,
    });
  }

  return dsMon;
}

/**
 * Ham thuan: tinh tien tu du lieu mon da doc tu DB.
 * Chi doc cac field lua chon; moi field gia client gui len deu bi bo qua.
 *
 * @returns {{ tongTienHang: number, dongMon: Array }}
 */
function tinhTien(dsMon, items) {
  const cacDong = docCacDong(items);
  const monTheoId = new Map((dsMon || []).map((m) => [docIdDb(m.id), m]));
  let tongTienHang = 0n;
  const dongMon = [];

  for (const item of cacDong) {
    const { mon_id: monId, so_luong: soLuong, tuy_chon_id: tcIds } = item;
    const mon = monTheoId.get(monId);
    if (!mon || !mon.dang_ban || mon.gia_co_ban === null || mon.gia_co_ban === undefined) {
      throw new AppError(400, 'MON_KHONG_BAN_TAI_CN', 'Chi nhánh không bán món này');
    }
    if (mon.het_hang) {
      throw new AppError(400, 'MON_HET_HANG', 'Món đã hết hàng');
    }

    const tcChon = tcIds.map((id) => {
      const tc = mon.tuy_chon.find((x) => x.id === id && x.dang_dung);
      if (!tc) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', 'Tùy chọn không thuộc món hoặc đã ngừng sử dụng');
      }
      return tc;
    });

    const demTheoNhom = new Map();
    for (const tc of tcChon) {
      demTheoNhom.set(tc.nhom_tuy_chon_id, (demTheoNhom.get(tc.nhom_tuy_chon_id) || 0) + 1);
    }
    for (const nhom of mon.nhom_tuy_chon || []) {
      const soChon = demTheoNhom.get(nhom.id) || 0;
      if (nhom.bat_buoc && soChon === 0) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', `Nhóm "${nhom.ten}" phải chọn ít nhất một tùy chọn`);
      }
      if (!nhom.chon_nhieu && soChon > 1) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', `Nhóm "${nhom.ten}" chỉ được chọn một tùy chọn`);
      }
    }

    const topChon = cacTopping(item).map(({ id, so_luong }) => {
      const tp = (mon.topping || []).find((x) => x.id === id && x.dang_dung);
      if (!tp) {
        throw new AppError(400, 'TOPPING_KHONG_HOP_LE', 'Topping không thuộc món hoặc đã ngừng sử dụng');
      }
      return { ...tp, so_luong };
    });

    const phuThu = tcChon.reduce((tong, tc) => tong + docSoNguyen(tc.phu_thu), 0n) +
      topChon.reduce((tong, tp) => tong + docSoNguyen(tp.gia) * BigInt(tp.so_luong), 0n);
    const donGia = docSoNguyen(mon.gia_co_ban);
    const thanhTien = (donGia + phuThu) * BigInt(soLuong);

    tongTienHang += thanhTien;
    dongMon.push({
      mon_id: monId,
      ten_mon: mon.ten,
      don_gia: soJson(donGia),
      phu_thu: soJson(phuThu),
      so_luong: soLuong,
      thanh_tien: soJson(thanhTien),
      ghi_chu: item.ghi_chu,
      tuy_chon: tcChon.map((tc) => ({
        id: tc.id,
        ten: tc.ten,
        phu_thu: soJson(tc.phu_thu),
      })),
      topping: topChon.map((tp) => ({
        id: tp.id,
        ten: tp.ten,
        gia: soJson(tp.gia),
        so_luong: tp.so_luong,
      })),
    });
  }

  return { tongTienHang: soJson(tongTienHang), dongMon };
}

/**
 * Ham thuan: ap ma giam gia theo AGENTS.md 7.2.
 * maRow = null nghia la khong dung ma.
 */
function tinhGiamGia(maRow, tongTienHang, chiNhanhId, bayGio) {
  const tong = docSoNguyen(tongTienHang);
  if (!maRow) return { tienGiam: 0, thanhTien: soJson(tong) };

  if (!maRow.dang_bat) {
    throw new AppError(400, 'MA_TAT', 'Mã giảm giá đã tắt');
  }

  // Create dùng kết quả so TIMESTAMPTZ tại DB để giữ độ chính xác microsecond.
  let trongHan = maRow.trong_han;
  if (trongHan == null) {
    const now = bayGio === undefined ? new Date() : new Date(bayGio);
    trongHan = now >= new Date(maRow.tu_luc) && now <= new Date(maRow.den_luc);
  }
  if (!trongHan) {
    throw new AppError(400, 'MA_HET_HAN', 'Mã giảm giá ngoài thời gian hiệu lực');
  }
  if (maRow.chi_nhanh_id !== null && maRow.chi_nhanh_id !== undefined) {
    const ids = [maRow.chi_nhanh_id, ...(maRow.chi_nhanh_bo_sung || [])].map(docIdDb);
    if (!ids.includes(docIdDb(chiNhanhId))) {
      throw new AppError(400, 'MA_KHONG_AP_DUNG', 'Mã giảm giá không áp dụng cho chi nhánh này');
    }
  }
  if (docSoNguyen(maRow.da_dung) >= docSoNguyen(maRow.so_luot_toi_da)) {
    throw new AppError(400, 'MA_HET_LUOT', 'Mã giảm giá đã hết lượt');
  }
  if (tong < docSoNguyen(maRow.don_toi_thieu)) {
    throw new AppError(400, 'CHUA_DU_DIEU_KIEN', 'Đơn hàng chưa đạt giá trị tối thiểu');
  }

  const giaTri = docSoNguyen(maRow.gia_tri);
  let giamTho = giaTri;
  if (maRow.loai_giam === 'PHAN_TRAM') {
    giamTho = tong * giaTri / 100n;
    if (maRow.giam_toi_da != null) {
      const tran = docSoNguyen(maRow.giam_toi_da);
      if (giamTho > tran) giamTho = tran;
    }
  }

  const daLamTron = giamTho / 1000n * 1000n;
  const tienGiam = daLamTron > tong ? tong : daLamTron;
  return { tienGiam: soJson(tienGiam), thanhTien: soJson(tong - tienGiam) };
}

module.exports = { docDuLieuMon, tinhTien, tinhGiamGia, lamTronNghin, soJson, docIdDb };
