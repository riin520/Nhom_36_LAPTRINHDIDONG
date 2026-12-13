const test = require('node:test');
const assert = require('node:assert/strict');
const { docGioHang, docMaGiamGia } = require('../src/utils/orderInput');
const { docDuLieuMon, tinhTien, tinhGiamGia } = require('../src/services/pricing');

const item = { mon_id: 1, so_luong: 1 };
const base = { id: 1, ten: 'QA', dang_ban: true, gia_co_ban: '29000', het_hang: false,
  nhom_tuy_chon: [], tuy_chon: [], topping: [] };
const giaGia = Object.fromEntries([
  'gia', 'don_gia', 'gia_co_ban', 'phu_thu', 'thanh_tien', 'tong_tien',
  'tong_tien_hang', 'tien_giam', 'chi_nhanh_id', 'khach_id',
].map((key) => [key, { invalid: true }]));
const loi = (code, status = 400) => ({ code, status });

for (const [required, multiple, hopLe] of [
  [false, false, [0, 1]], [true, false, [1]], [false, true, [0, 1, 2]], [true, true, [1, 2]],
]) {
  test(`03.02 required=${required}, multiple=${multiple}`, () => {
    const mon = {
      ...base,
      nhom_tuy_chon: [{ id: 4, ten: 'QA', bat_buoc: required, chon_nhieu: multiple }],
      tuy_chon: [5, 6].map((id) => ({ id, nhom_tuy_chon_id: 4, phu_thu: '1000', dang_dung: true })),
    };
    for (let count = 0; count <= 2; count++) {
      const run = () => tinhTien([mon], [{ ...item, tuy_chon_id: [5, 6].slice(0, count) }]);
      if (hopLe.includes(count)) assert.equal(run().tongTienHang, 29000 + count * 1000);
      else assert.throws(run, loi('TUY_CHON_KHONG_HOP_LE'));
    }
  });
}

test('03.02 accepts one alias, projects choices and ignores false prices at both levels', () => {
  const expected = { banId: 1, dsMon: [{ ...item, tuy_chon_id: [], topping_id: [], ghi_chu: null }] };
  for (const alias of ['mon', 'items']) {
    const gio = docGioHang({ ...giaGia, ban_id: 1, [alias]: [{ ...item, ...giaGia }] });
    assert.deepEqual(gio, expected);
    assert.equal(tinhTien([base], gio.dsMon).tongTienHang, 29000);
  }
  assert.equal(docMaGiamGia(' AbC '), 'AbC');
  assert.equal(docMaGiamGia('   '), null);
  assert.throws(() => docMaGiamGia(12), loi('VALIDATION'));
});

test('03.02 rejects malformed root, empty cart, malformed rows and simultaneous aliases', () => {
  for (const body of [null, [], true, {}, { ban_id: 1, mon: [] },
    { ban_id: 1, mon: [item], items: [item] }, { ban_id: 1, mon: {} },
    ...[null, [], 1, 'x'].map((line) => ({ ban_id: 1, mon: [line] }))]) {
    assert.throws(() => docGioHang(body), loi('VALIDATION'));
  }
});

test('03.02 IDs and quantities require JSON safe integers', () => {
  const invalid = [true, '1', [1], null, 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1];
  for (const value of invalid) {
    assert.throws(() => docGioHang({ ban_id: value, mon: [item] }), loi('VALIDATION'));
    assert.throws(() => docGioHang({ ban_id: 1, mon: [{ ...item, mon_id: value }] }), loi('VALIDATION'));
    assert.throws(() => docGioHang({ ban_id: 1, mon: [{ ...item, so_luong: value }] }), loi('SO_LUONG_KHONG_HOP_LE'));
  }
  assert.throws(() => tinhTien([base], [{ ...item, so_luong: 100 }]), loi('SO_LUONG_KHONG_HOP_LE'));
  assert.equal(tinhTien([base], [{ ...item, so_luong: 99 }]).tongTienHang, 2871000);
});

test('03.02 option and topping arrays reject coercion, nesting and repeats', () => {
  for (const [field, code] of [['tuy_chon_id', 'TUY_CHON_KHONG_HOP_LE'], ['topping_id', 'TOPPING_KHONG_HOP_LE']]) {
    for (const value of [null, {}, '1', ['1'], [true], [[1]], [0], [-1], [1.25], [9007199254740992], [1, 1]]) {
      assert.throws(() => tinhTien([base], [{ ...item, [field]: value }]), loi(code));
    }
  }
});

test('03.02 note is trimmed and counted in PostgreSQL characters', () => {
  const note = '🍵'.repeat(255);
  const read = (ghi_chu) => docGioHang({ ban_id: 1, mon: [{ ...item, ghi_chu }] }).dsMon[0].ghi_chu;
  assert.equal(read('  ' + note + '  '), note);
  for (const blank of [null, undefined, '   ']) assert.equal(read(blank), null);
  for (const value of [1, [], 'a\u0000b', note + 'a']) assert.throws(() => read(value), loi('VALIDATION'));
});

test('03.02 price zero and multiple lines of the same item preserve quantity and options', () => {
  const mon = { ...base, gia_co_ban: '0', topping: [{ id: 4, ten: 'TP', gia: '1700', dang_dung: true }] };
  const r = tinhTien([mon], [item, { ...item, topping_id: [4], so_luong: 3 }, item]);
  assert.deepEqual(r.dongMon.map((line) => [line.don_gia, line.phu_thu, line.thanh_tien]),
    [[0, 0, 0], [0, 1700, 5100], [0, 0, 0]]);
  assert.equal(r.tongTienHang, 5100);
});

test('03.02 discounts preserve exact integer math, cap, rounding and clamp order', () => {
  const now = new Date('2026-01-02T00:00:00Z');
  const voucher = { loai_giam: 'PHAN_TRAM', gia_tri: '22', don_toi_thieu: '0', giam_toi_da: null,
    dang_bat: true, tu_luc: '2026-01-01T00:00:00Z', den_luc: now, da_dung: 0, so_luot_toi_da: 1 };
  const calc = (patch, total) => tinhGiamGia({ ...voucher, ...patch }, total, 1, now);
  assert.deepEqual(calc({}, 9007199254740909), { tienGiam: 1981583836042000, thanhTien: 7025615418698909 });
  assert.deepEqual(calc({ giam_toi_da: '3400' }, 35000), { tienGiam: 3000, thanhTien: 32000 });
  assert.deepEqual(calc({ loai_giam: 'SO_TIEN', gia_tri: '12999' }, 5500), { tienGiam: 5500, thanhTien: 0 });
  assert.throws(() => calc({ don_toi_thieu: '35001' }, 35000), loi('CHUA_DU_DIEU_KIEN'));
  assert.throws(() => calc({ gia_tri: '9007199254740993' }, 35000), loi('INTERNAL', 500));
});

test('03.02 rejects unsafe price text, line multiplication and cart addition', async () => {
  const max = '9007199254740991';
  const mon = { ...base, gia_co_ban: max };
  assert.equal(tinhTien([mon], [item]).tongTienHang, Number.MAX_SAFE_INTEGER);
  assert.throws(() => tinhTien([mon], [{ ...item, so_luong: 2 }]), loi('INTERNAL', 500));
  assert.throws(() => tinhTien([mon], [item, item]), loi('INTERNAL', 500));
  const executor = {
    async query(sql, params) {
      assert.match(sql, /gia_co_ban::text/);
      assert.deepEqual(params, [[1], 9]);
      return { rows: [{ id: '1', gia_co_ban: '9007199254740993' }] };
    },
  };
  await assert.rejects(docDuLieuMon(executor, 9, [1]), loi('INTERNAL', 500));
});
