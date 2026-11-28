const test = require('node:test');
const assert = require('node:assert/strict');

const {
  tinhTien,
  tinhGiamGia,
  docDuLieuMon,
  lamTronNghin,
} = require('../src/services/pricing');

const BAY_GIO = new Date('2026-06-01T12:00:00.000Z');

function monGoc(ghiDe = {}) {
  return {
    id: 1,
    ten: 'Ca phe sua da',
    dang_ban: true,
    gia_co_ban: 29000,
    het_hang: false,
    nhom_tuy_chon: [
      { id: 1, ten: 'Size', bat_buoc: true, chon_nhieu: false },
      { id: 2, ten: 'Muc duong', bat_buoc: true, chon_nhieu: false },
    ],
    tuy_chon: [
      { id: 11, nhom_tuy_chon_id: 1, ten: 'S', phu_thu: 0, dang_dung: true },
      { id: 12, nhom_tuy_chon_id: 1, ten: 'L', phu_thu: 6000, dang_dung: true },
      { id: 21, nhom_tuy_chon_id: 2, ten: '100%', phu_thu: 0, dang_dung: true },
      { id: 22, nhom_tuy_chon_id: 2, ten: '50%', phu_thu: 0, dang_dung: true },
      { id: 23, nhom_tuy_chon_id: 2, ten: 'Ngung ban', phu_thu: 0, dang_dung: false },
    ],
    topping: [
      { id: 31, ten: 'Tran chau', gia: 5000, dang_dung: true },
      { id: 32, ten: 'Kem pho mai', gia: 7000, dang_dung: true },
      { id: 33, ten: 'Topping ngung ban', gia: 9000, dang_dung: false },
    ],
    ...ghiDe,
  };
}

function itemGoc(ghiDe = {}) {
  return {
    mon_id: 1,
    so_luong: 1,
    tuy_chon_id: [11, 21],
    topping_id: [],
    ...ghiDe,
  };
}

function maGoc(ghiDe = {}) {
  return {
    id: 1,
    ma: 'GIAM10',
    loai_giam: 'PHAN_TRAM',
    gia_tri: 10,
    don_toi_thieu: 0,
    giam_toi_da: null,
    tu_luc: new Date('2026-01-01T00:00:00.000Z'),
    den_luc: new Date('2026-12-31T23:59:59.000Z'),
    so_luot_toi_da: 100,
    da_dung: 0,
    chi_nhanh_id: null,
    dang_bat: true,
    ...ghiDe,
  };
}

function batLoi(code, fn) {
  assert.throws(fn, (err) => {
    assert.equal(err.status, 400, `status cua ${code}`);
    assert.equal(err.code, code);
    return true;
  });
}

// ---------------------------- tinhTien ----------------------------

test('gia goc dung theo chi nhanh (29.000d)', () => {
  const r = tinhTien([monGoc()], [itemGoc()]);
  assert.equal(r.tongTienHang, 29000);
  assert.equal(r.dongMon.length, 1);
  assert.equal(r.dongMon[0].don_gia, 29000);
  assert.equal(r.dongMon[0].phu_thu, 0);
  assert.equal(r.dongMon[0].thanh_tien, 29000);
  assert.equal(r.dongMon[0].ten_mon, 'Ca phe sua da');
});

test('gia goc khac nhau giua chi nhanh (31.000d)', () => {
  const r = tinhTien([monGoc({ gia_co_ban: 31000 })], [itemGoc()]);
  assert.equal(r.tongTienHang, 31000);
});

test('phu thu size L +6.000d', () => {
  const r = tinhTien([monGoc()], [itemGoc({ tuy_chon_id: [12, 21] })]);
  assert.equal(r.dongMon[0].phu_thu, 6000);
  assert.equal(r.tongTienHang, 35000);
});

test('topping cong dung gia: 1 topping / 2 topping', () => {
  const mot = tinhTien([monGoc()], [itemGoc({ topping_id: [31] })]);
  assert.equal(mot.dongMon[0].phu_thu, 5000);
  assert.equal(mot.tongTienHang, 34000);

  const hai = tinhTien([monGoc()], [itemGoc({ topping_id: [31, 32] })]);
  assert.equal(hai.dongMon[0].phu_thu, 12000);
  assert.equal(hai.tongTienHang, 41000);
});

test('size L + 2 topping + so luong 2', () => {
  const r = tinhTien(
    [monGoc()],
    [itemGoc({ so_luong: 2, tuy_chon_id: [12, 21], topping_id: [31, 32] })]
  );
  assert.equal(r.dongMon[0].thanh_tien, (29000 + 6000 + 5000 + 7000) * 2);
  assert.equal(r.tongTienHang, 94000);
});

test('so luong 0 -> SO_LUONG_KHONG_HOP_LE', () => {
  batLoi('SO_LUONG_KHONG_HOP_LE', () => tinhTien([monGoc()], [itemGoc({ so_luong: 0 })]));
});

test('so luong -1 -> SO_LUONG_KHONG_HOP_LE', () => {
  batLoi('SO_LUONG_KHONG_HOP_LE', () => tinhTien([monGoc()], [itemGoc({ so_luong: -1 })]));
});

test('so luong 100 -> SO_LUONG_KHONG_HOP_LE', () => {
  batLoi('SO_LUONG_KHONG_HOP_LE', () => tinhTien([monGoc()], [itemGoc({ so_luong: 100 })]));
});

test('so luong 1.5 -> SO_LUONG_KHONG_HOP_LE', () => {
  batLoi('SO_LUONG_KHONG_HOP_LE', () => tinhTien([monGoc()], [itemGoc({ so_luong: 1.5 })]));
});

test('mon het hang -> MON_HET_HANG', () => {
  batLoi('MON_HET_HANG', () => tinhTien([monGoc({ het_hang: true })], [itemGoc()]));
});

test('mon khong ban tai chi nhanh (gia null) -> MON_KHONG_BAN_TAI_CN', () => {
  batLoi('MON_KHONG_BAN_TAI_CN', () =>
    tinhTien([monGoc({ gia_co_ban: null })], [itemGoc()])
  );
});

test('mon dang_ban=false -> MON_KHONG_BAN_TAI_CN', () => {
  batLoi('MON_KHONG_BAN_TAI_CN', () =>
    tinhTien([monGoc({ dang_ban: false })], [itemGoc()])
  );
});

test('mon khong co trong dsMon -> MON_KHONG_BAN_TAI_CN', () => {
  batLoi('MON_KHONG_BAN_TAI_CN', () => tinhTien([], [itemGoc()]));
});

test('tuy chon khong thuoc mon -> TUY_CHON_KHONG_HOP_LE', () => {
  batLoi('TUY_CHON_KHONG_HOP_LE', () =>
    tinhTien([monGoc()], [itemGoc({ tuy_chon_id: [11, 99] })])
  );
});

test('tuy chon da ngung dung -> TUY_CHON_KHONG_HOP_LE', () => {
  batLoi('TUY_CHON_KHONG_HOP_LE', () =>
    tinhTien([monGoc()], [itemGoc({ tuy_chon_id: [11, 23] })])
  );
});

test('hai size cung luc -> TUY_CHON_KHONG_HOP_LE', () => {
  batLoi('TUY_CHON_KHONG_HOP_LE', () =>
    tinhTien([monGoc()], [itemGoc({ tuy_chon_id: [11, 12, 21] })])
  );
});

test('thieu nhom bat buoc (khong chon size) -> TUY_CHON_KHONG_HOP_LE', () => {
  batLoi('TUY_CHON_KHONG_HOP_LE', () =>
    tinhTien([monGoc()], [itemGoc({ tuy_chon_id: [21] })])
  );
});

test('tuy chon bi trung -> TUY_CHON_KHONG_HOP_LE', () => {
  batLoi('TUY_CHON_KHONG_HOP_LE', () =>
    tinhTien([monGoc()], [itemGoc({ tuy_chon_id: [11, 11, 21] })])
  );
});

test('topping la -> TOPPING_KHONG_HOP_LE', () => {
  batLoi('TOPPING_KHONG_HOP_LE', () =>
    tinhTien([monGoc()], [itemGoc({ topping_id: [99] })])
  );
});

test('topping da ngung dung -> TOPPING_KHONG_HOP_LE', () => {
  batLoi('TOPPING_KHONG_HOP_LE', () =>
    tinhTien([monGoc()], [itemGoc({ topping_id: [33] })])
  );
});

test('bo qua moi field gia do client gui len', () => {
  const item = itemGoc({
    gia: 1,
    don_gia: 1,
    thanh_tien: 1,
    tong_tien: 1,
    phu_thu: 1,
  });
  const r = tinhTien([monGoc()], [item]);
  assert.equal(r.tongTienHang, 29000);
  assert.equal(r.dongMon[0].don_gia, 29000);
  assert.equal(r.dongMon[0].thanh_tien, 29000);
});

// ---------------------------- tinhGiamGia ----------------------------

test('khong dung ma -> giam 0, thanh tien = tam tinh', () => {
  const r = tinhGiamGia(null, 50000, 1, BAY_GIO);
  assert.deepEqual(r, { tienGiam: 0, thanhTien: 50000 });
});

test('ma phan tram co giam_toi_da: 10% cua 200.000 bi kep 15.000', () => {
  const r = tinhGiamGia(
    maGoc({ gia_tri: 10, giam_toi_da: 15000 }),
    200000,
    1,
    BAY_GIO
  );
  assert.equal(r.tienGiam, 15000);
  assert.equal(r.thanhTien, 185000);
});

test('ma phan tram lam tron xuong boi 1.000d: 15% cua 50.000 = 7.500 -> 7.000', () => {
  const r = tinhGiamGia(maGoc({ gia_tri: 15 }), 50000, 1, BAY_GIO);
  assert.equal(r.tienGiam, 7000);
  assert.equal(r.thanhTien, 43000);
});

test('ma so tien lon hon tam tinh -> thanh_tien = 0, khong am', () => {
  const r = tinhGiamGia(
    maGoc({ loai_giam: 'SO_TIEN', gia_tri: 50000 }),
    30000,
    1,
    BAY_GIO
  );
  assert.equal(r.tienGiam, 30000);
  assert.equal(r.thanhTien, 0);
});

test('ma so tien le 12.500 lam tron xuong 12.000', () => {
  const r = tinhGiamGia(
    maGoc({ loai_giam: 'SO_TIEN', gia_tri: 12500 }),
    50000,
    1,
    BAY_GIO
  );
  assert.equal(r.tienGiam, 12000);
  assert.equal(r.thanhTien, 38000);
});

test('ma het han -> MA_HET_HAN', () => {
  batLoi('MA_HET_HAN', () =>
    tinhGiamGia(maGoc({ den_luc: new Date('2026-05-01T00:00:00.000Z') }), 50000, 1, BAY_GIO)
  );
});

test('ma chua den han -> MA_HET_HAN', () => {
  batLoi('MA_HET_HAN', () =>
    tinhGiamGia(maGoc({ tu_luc: new Date('2026-07-01T00:00:00.000Z') }), 50000, 1, BAY_GIO)
  );
});

test('ma da tat -> MA_TAT', () => {
  batLoi('MA_TAT', () => tinhGiamGia(maGoc({ dang_bat: false }), 50000, 1, BAY_GIO));
});

test('ma het luot -> MA_HET_LUOT', () => {
  batLoi('MA_HET_LUOT', () =>
    tinhGiamGia(maGoc({ so_luot_toi_da: 5, da_dung: 5 }), 50000, 1, BAY_GIO)
  );
});

test('don duoi muc toi thieu -> CHUA_DU_DIEU_KIEN', () => {
  batLoi('CHUA_DU_DIEU_KIEN', () =>
    tinhGiamGia(maGoc({ don_toi_thieu: 50000 }), 40000, 1, BAY_GIO)
  );
});

test('ma cua chi nhanh khac -> MA_KHONG_AP_DUNG', () => {
  batLoi('MA_KHONG_AP_DUNG', () =>
    tinhGiamGia(maGoc({ chi_nhanh_id: 2 }), 50000, 1, BAY_GIO)
  );
});

test('ma gan dung chi nhanh -> ap dung binh thuong', () => {
  const r = tinhGiamGia(maGoc({ chi_nhanh_id: 2 }), 50000, 2, BAY_GIO);
  assert.equal(r.tienGiam, 5000);
  assert.equal(r.thanhTien, 45000);
});

test('lamTronNghin lam tron xuong', () => {
  assert.equal(lamTronNghin(7500), 7000);
  assert.equal(lamTronNghin(999), 0);
  assert.equal(lamTronNghin(12000), 12000);
});

// ---------------------------- docDuLieuMon ----------------------------

test('docDuLieuMon: map row DB, gom nhom tuy chon, ep Number', async () => {
  const calls = [];
  const client = {
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('FROM mon m')) {
        return {
          rows: [
            { id: '1', ten: 'Ca phe', dang_ban: true, gia_co_ban: '29000', het_hang: false },
          ],
        };
      }
      if (sql.includes('FROM mon_tuy_chon')) {
        return {
          rows: [
            {
              mon_id: '1',
              nhom_id: '1',
              nhom_ten: 'Size',
              bat_buoc: true,
              chon_nhieu: false,
              tc_id: '11',
              tc_ten: 'S',
              phu_thu: '0',
              dang_dung: true,
            },
            {
              mon_id: '1',
              nhom_id: '1',
              nhom_ten: 'Size',
              bat_buoc: true,
              chon_nhieu: false,
              tc_id: '12',
              tc_ten: 'L',
              phu_thu: '6000',
              dang_dung: true,
            },
          ],
        };
      }
      return {
        rows: [{ mon_id: '1', id: '31', ten: 'Tran chau', gia: '5000', dang_dung: true }],
      };
    },
  };

  const ds = await docDuLieuMon(client, 2, [1]);

  assert.equal(ds.length, 1);
  assert.equal(ds[0].id, 1);
  assert.equal(ds[0].gia_co_ban, 29000);
  assert.equal(ds[0].nhom_tuy_chon.length, 1);
  assert.equal(ds[0].nhom_tuy_chon[0].id, 1);
  assert.equal(ds[0].tuy_chon.length, 2);
  assert.equal(ds[0].tuy_chon[1].phu_thu, 6000);
  assert.equal(ds[0].topping[0].gia, 5000);
  assert.equal(calls[0].params[1], 2);
  assert.match(calls[0].sql, /ANY\(\$1::bigint\[\]\)/);
});

test('docDuLieuMon: danh sach mon rong -> khong goi DB', async () => {
  let soLan = 0;
  const ds = await docDuLieuMon(
    {
      query: async () => {
        soLan += 1;
        return { rows: [] };
      },
    },
    1,
    []
  );
  assert.deepEqual(ds, []);
  assert.equal(soLan, 0);
});
