const AppError = require('../utils/AppError');

/**
 * Lam tron tien giam xuong boi so 1.000d (AGENTS.md 7.2).
 */
function lamTronNghin(soTien) {
  return Math.floor(Number(soTien) / 1000) * 1000;
}

function soNguyenDuong(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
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
  const ids = [...new Set((monIds || []).map(Number).filter(Number.isInteger))];
  if (ids.length === 0) return [];

  const monR = await client.query(
    `SELECT m.id, m.ten, m.dang_ban, mcn.gia_co_ban, mcn.het_hang
       FROM mon m
       LEFT JOIN mon_chi_nhanh mcn
         ON mcn.mon_id = m.id AND mcn.chi_nhanh_id = $2
      WHERE m.id = ANY($1::bigint[])`,
    [ids, chiNhanhId]
  );

  const dsMon = monR.rows.map((row) => ({
    id: Number(row.id),
    ten: row.ten,
    dang_ban: row.dang_ban,
    gia_co_ban: row.gia_co_ban === null ? null : Number(row.gia_co_ban),
    het_hang: row.het_hang,
    nhom_tuy_chon: [],
    tuy_chon: [],
    topping: [],
  }));
  const monTheoId = new Map(dsMon.map((m) => [m.id, m]));

  const tcR = await client.query(
    `SELECT mtc.mon_id,
            nt.id AS nhom_id, nt.ten AS nhom_ten, nt.bat_buoc, nt.chon_nhieu,
            tc.id AS tc_id, tc.ten AS tc_ten, tc.phu_thu, tc.dang_dung
       FROM mon_tuy_chon mtc
       JOIN nhom_tuy_chon nt ON nt.id = mtc.nhom_tuy_chon_id
       LEFT JOIN tuy_chon tc ON tc.nhom_tuy_chon_id = nt.id
      WHERE mtc.mon_id = ANY($1::bigint[])
      ORDER BY mtc.mon_id, nt.thu_tu, nt.id, tc.ten`,
    [ids]
  );

  for (const row of tcR.rows) {
    const mon = monTheoId.get(Number(row.mon_id));
    if (!mon) continue;

    let nhom = mon.nhom_tuy_chon.find((n) => n.id === Number(row.nhom_id));
    if (!nhom) {
      nhom = {
        id: Number(row.nhom_id),
        ten: row.nhom_ten,
        bat_buoc: row.bat_buoc,
        chon_nhieu: row.chon_nhieu,
      };
      mon.nhom_tuy_chon.push(nhom);
    }
    if (row.tc_id !== null) {
      mon.tuy_chon.push({
        id: Number(row.tc_id),
        nhom_tuy_chon_id: Number(row.nhom_id),
        ten: row.tc_ten,
        phu_thu: Number(row.phu_thu),
        dang_dung: row.dang_dung,
      });
    }
  }

  const topR = await client.query(
    `SELECT mt.mon_id, t.id, t.ten, t.gia, t.dang_dung
       FROM mon_topping mt
       JOIN topping t ON t.id = mt.topping_id
      WHERE mt.mon_id = ANY($1::bigint[])
      ORDER BY mt.mon_id, t.ten`,
    [ids]
  );

  for (const row of topR.rows) {
    const mon = monTheoId.get(Number(row.mon_id));
    if (!mon) continue;
    mon.topping.push({
      id: Number(row.id),
      ten: row.ten,
      gia: Number(row.gia),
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
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError(400, 'VALIDATION', 'Don hang phai co it nhat 1 mon');
  }

  const monTheoId = new Map((dsMon || []).map((m) => [Number(m.id), m]));
  let tongTienHang = 0;
  const dongMon = [];

  for (const item of items) {
    const monId = soNguyenDuong(item.mon_id);
    const soLuong = soNguyenDuong(item.so_luong);
    if (!soLuong || soLuong > 99) {
      throw new AppError(400, 'SO_LUONG_KHONG_HOP_LE', 'So luong phai la so nguyen 1..99');
    }

    const mon = monTheoId.get(monId);
    if (!mon || !mon.dang_ban || mon.gia_co_ban === null || mon.gia_co_ban === undefined) {
      throw new AppError(400, 'MON_KHONG_BAN_TAI_CN', 'Chi nhanh khong ban mon nay');
    }
    if (mon.het_hang) {
      throw new AppError(400, 'MON_HET_HANG', 'Mon da het hang');
    }

    const tcGoc = Array.isArray(item.tuy_chon_id) ? item.tuy_chon_id : [];
    const topGoc = Array.isArray(item.topping_id) ? item.topping_id : [];
    const tcIds = tcGoc.map(Number);
    const topIds = topGoc.map(Number);

    if (tcIds.some((id) => !Number.isInteger(id)) || new Set(tcIds).size !== tcIds.length) {
      throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', 'Tuy chon khong hop le hoac bi trung');
    }
    if (topIds.some((id) => !Number.isInteger(id)) || new Set(topIds).size !== topIds.length) {
      throw new AppError(400, 'TOPPING_KHONG_HOP_LE', 'Topping khong hop le hoac bi trung');
    }

    const tcChon = tcIds.map((id) => {
      const tc = mon.tuy_chon.find((x) => x.id === id && x.dang_dung);
      if (!tc) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', 'Tuy chon khong thuoc mon hoac da ngung dung');
      }
      return tc;
    });

    const demTheoNhom = new Map();
    for (const tc of tcChon) {
      demTheoNhom.set(tc.nhom_tuy_chon_id, (demTheoNhom.get(tc.nhom_tuy_chon_id) || 0) + 1);
    }
    for (const nhom of mon.nhom_tuy_chon || []) {
      const soChon = demTheoNhom.get(nhom.id) || 0;
      if (nhom.bat_buoc && soChon !== 1) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', `Nhom "${nhom.ten}" phai chon dung 1`);
      }
      if (!nhom.chon_nhieu && soChon > 1) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', `Nhom "${nhom.ten}" chi duoc chon 1`);
      }
    }

    const topChon = topIds.map((id) => {
      const tp = (mon.topping || []).find((x) => x.id === id && x.dang_dung);
      if (!tp) {
        throw new AppError(400, 'TOPPING_KHONG_HOP_LE', 'Topping khong thuoc mon hoac da ngung dung');
      }
      return tp;
    });

    const phuThu =
      tcChon.reduce((tong, tc) => tong + Number(tc.phu_thu), 0) +
      topChon.reduce((tong, tp) => tong + Number(tp.gia), 0);
    const donGia = Number(mon.gia_co_ban);
    const thanhTien = (donGia + phuThu) * soLuong;

    tongTienHang += thanhTien;
    dongMon.push({
      mon_id: mon.id,
      ten_mon: mon.ten,
      don_gia: donGia,
      phu_thu: phuThu,
      so_luong: soLuong,
      thanh_tien: thanhTien,
      ghi_chu:
        typeof item.ghi_chu === 'string' && item.ghi_chu.trim()
          ? item.ghi_chu.trim()
          : null,
      tuy_chon: tcChon.map((tc) => ({
        id: tc.id,
        ten: tc.ten,
        phu_thu: Number(tc.phu_thu),
      })),
      topping: topChon.map((tp) => ({
        id: tp.id,
        ten: tp.ten,
        gia: Number(tp.gia),
      })),
    });
  }

  return { tongTienHang, dongMon };
}

/**
 * Ham thuan: ap ma giam gia theo AGENTS.md 7.2.
 * maRow = null nghia la khong dung ma.
 */
function tinhGiamGia(maRow, tongTienHang, chiNhanhId, bayGio = new Date()) {
  const tong = Number(tongTienHang);
  if (!maRow) return { tienGiam: 0, thanhTien: tong };

  if (!maRow.dang_bat) {
    throw new AppError(400, 'MA_TAT', 'Ma giam gia da tat');
  }

  const now = new Date(bayGio);
  if (now < new Date(maRow.tu_luc) || now > new Date(maRow.den_luc)) {
    throw new AppError(400, 'MA_HET_HAN', 'Ma giam gia da het han');
  }
  if (maRow.chi_nhanh_id !== null && maRow.chi_nhanh_id !== undefined) {
    if (Number(maRow.chi_nhanh_id) !== Number(chiNhanhId)) {
      throw new AppError(400, 'MA_KHONG_AP_DUNG', 'Ma giam gia khong ap dung cho chi nhanh nay');
    }
  }
  if (Number(maRow.da_dung) >= Number(maRow.so_luot_toi_da)) {
    throw new AppError(400, 'MA_HET_LUOT', 'Ma giam gia da het luot');
  }
  if (tong < Number(maRow.don_toi_thieu)) {
    throw new AppError(400, 'CHUA_DU_DIEU_KIEN', 'Don hang chua dat gia tri toi thieu');
  }

  let giamTho;
  if (maRow.loai_giam === 'PHAN_TRAM') {
    giamTho = Math.floor((tong * Number(maRow.gia_tri)) / 100);
    if (maRow.giam_toi_da !== null && maRow.giam_toi_da !== undefined) {
      giamTho = Math.min(giamTho, Number(maRow.giam_toi_da));
    }
  } else {
    giamTho = Number(maRow.gia_tri);
  }

  const tienGiam = Math.max(0, Math.min(tong, lamTronNghin(giamTho)));
  return { tienGiam, thanhTien: tong - tienGiam };
}

module.exports = { docDuLieuMon, tinhTien, tinhGiamGia, lamTronNghin };
