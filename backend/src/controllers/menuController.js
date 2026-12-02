const { truyVan } = require('../db');
const AppError = require('../utils/AppError');
const { layDiemTbMon } = require('./reviewController');

/**
 * GET /api/menu?chi_nhanh_id=
 * Cong khai. Chi tra mon co dong mon_chi_nhanh cua chi nhanh dang hoi.
 */
async function layMenu(req, res) {
  const chiNhanhId = Number(req.query.chi_nhanh_id);
  if (!Number.isInteger(chiNhanhId) || chiNhanhId <= 0) {
    throw new AppError(400, 'VALIDATION', 'Thieu hoac sai chi_nhanh_id');
  }

  const cnR = await truyVan(
    `SELECT id, ten, dia_chi, quan, sdt, gio_mo, gio_dong, dang_hoat_dong
       FROM chi_nhanh WHERE id = $1`,
    [chiNhanhId]
  );
  if (cnR.rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Chi nhanh khong ton tai');
  }

  const nhomR = await truyVan(
    `SELECT id, ten, thu_tu
       FROM nhom_mon
      WHERE dang_hien = TRUE
      ORDER BY thu_tu, ten`
  );

  const monR = await truyVan(
    `SELECT m.id, m.nhom_mon_id, m.ten, m.mo_ta, m.anh_url,
            mcn.gia_co_ban AS gia, mcn.het_hang,
            COALESCE((SELECT round(avg(d.so_sao)::numeric, 1) FROM danh_gia d WHERE d.mon_id = m.id), 0) AS diem_tb,
            (SELECT count(*) FROM danh_gia d WHERE d.mon_id = m.id) AS so_danh_gia
       FROM mon m
       JOIN mon_chi_nhanh mcn ON mcn.mon_id = m.id AND mcn.chi_nhanh_id = $1
      WHERE m.dang_ban = TRUE
      ORDER BY m.ten`,
    [chiNhanhId]
  );

  const dsMon = monR.rows.map((m) => ({
    ...m,
    diem_tb: 0,
    so_luot_danh_gia: 0,
    nhom_tuy_chon: [],
    topping: [],
  }));
  const monTheoId = new Map(dsMon.map((m) => [m.id, m]));
  const monIds = [...new Set(dsMon.map((m) => m.id))];
  const diemTheoMon = await layDiemTbMon(monIds);
  for (const mon of dsMon) {
    const d = diemTheoMon.get(mon.id);
    if (d) {
      mon.diem_tb = Number(d.diem);
      mon.so_luot_danh_gia = Number(d.so_luot);
    }
  }

  if (monIds.length > 0) {
    const tcR = await truyVan(
      `SELECT mtc.mon_id, nt.id AS nhom_id, nt.ten AS nhom_ten, nt.bat_buoc, nt.chon_nhieu, nt.thu_tu,
              tc.id AS tuy_chon_id, tc.ten AS tuy_chon_ten, tc.phu_thu, tc.mac_dinh
         FROM mon_tuy_chon mtc
         JOIN nhom_tuy_chon nt ON nt.id = mtc.nhom_tuy_chon_id
         LEFT JOIN tuy_chon tc ON tc.nhom_tuy_chon_id = nt.id AND tc.dang_dung = TRUE
        WHERE mtc.mon_id = ANY($1::bigint[])
        ORDER BY nt.thu_tu, nt.id, tc.ten`,
      [monIds]
    );

    const nhomTheoMon = new Map();
    for (const row of tcR.rows) {
      const mon = monTheoId.get(row.mon_id);
      if (!mon) continue;
      if (!nhomTheoMon.has(row.mon_id)) nhomTheoMon.set(row.mon_id, new Map());
      const nhomMap = nhomTheoMon.get(row.mon_id);
      if (!nhomMap.has(row.nhom_id)) {
        nhomMap.set(row.nhom_id, {
          id: row.nhom_id,
          ten: row.nhom_ten,
          bat_buoc: row.bat_buoc,
          chon_nhieu: row.chon_nhieu,
          thu_tu: row.thu_tu,
          tuy_chon: [],
        });
      }
      if (row.tuy_chon_id !== null) {
        nhomMap.get(row.nhom_id).tuy_chon.push({
          id: row.tuy_chon_id,
          ten: row.tuy_chon_ten,
          phu_thu: Number(row.phu_thu),
          mac_dinh: row.mac_dinh,
        });
      }
    }
    for (const [monId, nhomMap] of nhomTheoMon) {
      monTheoId.get(monId).nhom_tuy_chon = [...nhomMap.values()];
    }

    const topR = await truyVan(
      `SELECT mt.mon_id, t.id, t.ten, t.gia
         FROM mon_topping mt
         JOIN topping t ON t.id = mt.topping_id
        WHERE mt.mon_id = ANY($1::bigint[]) AND t.dang_dung = TRUE
        ORDER BY t.ten`,
      [monIds]
    );
    for (const row of topR.rows) {
      const mon = monTheoId.get(row.mon_id);
      if (mon) mon.topping.push({ id: row.id, ten: row.ten, gia: Number(row.gia) });
    }
  }

  const monTheoNhom = new Map();
  for (const mon of dsMon) {
    if (!monTheoNhom.has(mon.nhom_mon_id)) monTheoNhom.set(mon.nhom_mon_id, []);
    monTheoNhom.get(mon.nhom_mon_id).push(mon);
  }

  res.json({
    chi_nhanh: cnR.rows[0],
    nhom: nhomR.rows.map((nhom) => ({
      ...nhom,
      mon: monTheoNhom.get(nhom.id) || [],
    })),
  });
}

module.exports = { layMenu };
