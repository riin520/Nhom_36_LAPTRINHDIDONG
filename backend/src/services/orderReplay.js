const AppError = require('../utils/AppError');
const { laId, docGhiChu } = require('../utils/orderInput');

function xungDot() {
  return new AppError(409, 'MA_CLIENT_XUNG_DOT', 'Ma yeu cau dat don da duoc su dung');
}

function idSnapshot(value) {
  const id = typeof value === 'string' && /^[1-9][0-9]*$/.test(value) ? Number(value) : value;
  if (!laId(id)) throw xungDot();
  return id;
}

function ghiChuSnapshot(value) {
  if (value !== null && typeof value !== 'string') throw xungDot();
  try {
    return docGhiChu(value);
  } catch (err) {
    if (err.code !== 'VALIDATION') throw err;
    throw xungDot();
  }
}

function canonical(items) {
  const sapId = (ids) => [...ids].sort((a, b) => a - b);
  return items.map((item) => JSON.stringify([
    item.mon_id, item.so_luong, item.ghi_chu, sapId(item.tuy_chon_id), sapId(item.topping_id),
  ])).sort();
}

function docCacDongSnapshot(rows) {
  const dongTheoId = new Map();
  for (const row of rows) {
    const id = idSnapshot(row.id);
    if (!dongTheoId.has(id)) {
      if (!Number.isInteger(row.so_luong) || row.so_luong < 1 || row.so_luong > 99) throw xungDot();
      dongTheoId.set(id, {
        mon_id: idSnapshot(row.mon_id),
        so_luong: row.so_luong,
        ghi_chu: ghiChuSnapshot(row.ghi_chu),
        tuy_chon_id: [],
        topping_id: [],
      });
    }
    if (row.lua_chon_id === null && row.tuy_chon_id === null && row.topping_id === null) continue;
    if (row.lua_chon_id == null || (row.tuy_chon_id === null) === (row.topping_id === null)) throw xungDot();
    const dong = dongTheoId.get(id);
    const laTuyChon = row.tuy_chon_id !== null;
    const ids = laTuyChon ? dong.tuy_chon_id : dong.topping_id;
    const luaChonId = idSnapshot(laTuyChon ? row.tuy_chon_id : row.topping_id);
    if (ids.includes(luaChonId)) throw xungDot();
    ids.push(luaChonId);
  }
  return Array.from(dongTheoId.values());
}

async function timDonReplay(executor, yeuCau) {
  const { rows: [don] } = await executor.query(
    `SELECT d.id::text AS id, d.ma_don, d.trang_thai,
            d.tong_tien_hang::text AS tong_tien_hang, d.tien_giam::text AS tien_giam,
            d.thanh_tien::text AS thanh_tien, d.ban_id::text AS ban_id,
            d.chi_nhanh_id::text AS chi_nhanh_id, b.chi_nhanh_id::text AS chi_nhanh_ban_id,
            d.khach_id::text AS khach_id, d.ghi_chu, d.phuong_thuc_tt,
            d.ma_giam_gia_id::text AS ma_giam_gia_id, m.ma AS ma_giam_gia
       FROM don_hang d
       LEFT JOIN ban b ON b.id = d.ban_id
       LEFT JOIN ma_giam_gia m ON m.id = d.ma_giam_gia_id
      WHERE d.ma_client = $1`,
    [yeuCau.maClient]
  );
  if (!don) return null;

  const khachId = don.khach_id === null ? null : idSnapshot(don.khach_id);
  if (khachId !== yeuCau.khachId || idSnapshot(don.ban_id) !== yeuCau.banId ||
      idSnapshot(don.chi_nhanh_id) !== idSnapshot(don.chi_nhanh_ban_id) ||
      don.phuong_thuc_tt !== yeuCau.phuongThucTt || ghiChuSnapshot(don.ghi_chu) !== yeuCau.ghiChu) {
    throw xungDot();
  }
  if (don.ma_giam_gia_id === null) {
    if (don.ma_giam_gia !== null || yeuCau.maGiamGia !== null ||
        (don.tien_giam !== '0' && don.tien_giam !== 0)) throw xungDot();
  } else {
    idSnapshot(don.ma_giam_gia_id);
    if (!don.ma_giam_gia || don.ma_giam_gia !== yeuCau.maGiamGia) throw xungDot();
  }

  const { rows } = await executor.query(
    `SELECT c.id::text AS id, c.mon_id::text AS mon_id, c.so_luong, c.ghi_chu,
            l.id::text AS lua_chon_id, l.tuy_chon_id::text AS tuy_chon_id,
            l.topping_id::text AS topping_id
       FROM chi_tiet_don c
       LEFT JOIN chi_tiet_don_tuy_chon l ON l.chi_tiet_don_id = c.id
      WHERE c.don_hang_id = $1`,
    [idSnapshot(don.id)]
  );
  const cu = canonical(docCacDongSnapshot(rows));
  const moi = canonical(yeuCau.dsMon);
  if (cu.length !== moi.length || cu.some((dong, i) => dong !== moi[i])) throw xungDot();
  return don;
}

module.exports = { timDonReplay };
