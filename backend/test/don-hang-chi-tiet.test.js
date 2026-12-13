const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'chuoi_bi_mat_kiem_thu_toi_thieu_32_ky_tu_nhom36';

// Stub DB: tra nguoi dung + du lieu don/chi tiet co san de kiem tra hinh dang JSON cua ?chi_tiet=1.
const dbPath = require.resolve('../src/db');
const CHU = { id: 1, ho_ten: 'Chu Chuoi', sdt: '0900000001', email: null, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null, diem_tich_luy: 0, bi_khoa: false };
const truyVanGia = async (text, params) => {
  if (/FROM nguoi_dung/.test(text) && /WHERE id = \$1/.test(text)) return { rows: [CHU] };
  if (/count\(\*\)/.test(text)) return { rows: [{ tong: 1 }] };
  if (/FROM chi_tiet_don_tuy_chon/.test(text)) {
    return {
      rows: [
        { chi_tiet_don_id: 10, tuy_chon_id: 3, topping_id: null, ten_snapshot: 'It da', phu_thu_snapshot: 0 },
        { chi_tiet_don_id: 10, tuy_chon_id: null, topping_id: 7, ten_snapshot: 'Tran chau', phu_thu_snapshot: 5000 },
      ],
    };
  }
  if (/FROM chi_tiet_don/.test(text)) {
    return {
      rows: [
        { id: 10, don_hang_id: 100, mon_id: 1, ten_mon: 'Tra sua', don_gia: 35000, phu_thu: 5000, so_luong: 2, thanh_tien: 80000, ghi_chu: 'it ngot' },
      ],
    };
  }
  if (/FROM don_hang/.test(text)) return { rows: [{ id: 100, chi_nhanh_id: 1, trang_thai: 'CHO_PHA' }] };
  throw new Error('Truy van khong duoc stub: ' + text.slice(0, 60));
};
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    pool: { query: truyVanGia },
    truyVan: truyVanGia,
    trongGiaoDich: async () => {
      throw new Error('Khong dung giao dich trong test nay');
    },
  },
};

const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');

let server;
let base;
before(async () => {
  server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

async function layDon(query) {
  const token = kyToken({ id: CHU.id, vai_tro: CHU.vai_tro, chi_nhanh_id: CHU.chi_nhanh_id });
  const res = await fetch(`${base}/api/don-hang${query}`, { headers: { Authorization: `Bearer ${token}` } });
  return { status: res.status, body: await res.json() };
}

test('GET /api/don-hang?chi_tiet=1 tra chi_tiet day du kem tuy_chon va topping', async () => {
  for (const q of ['?chi_nhanh_id=1&chi_tiet=1', '?chi_nhanh_id=1&chi_tiet=true']) {
    const r = await layDon(q);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const don = r.body.don_hang[0];
    assert.equal(don.mon, undefined, 'chi_tiet=1 khong tra mon rut gon');
    assert.equal(don.chi_tiet.length, 1);
    const dong = don.chi_tiet[0];
    assert.equal(dong.ten_mon, 'Tra sua');
    assert.equal(dong.ghi_chu, 'it ngot');
    assert.deepEqual(dong.tuy_chon, [{ id: 3, ten: 'It da', phu_thu: 0 }]);
    assert.deepEqual(dong.topping, [{ id: 7, ten: 'Tran chau', gia: 5000 }]);
  }
});

test('GET /api/don-hang mac dinh van tra mon rut gon (khong doi hop dong cu)', async () => {
  const r = await layDon('?chi_nhanh_id=1');
  assert.equal(r.status, 200);
  const don = r.body.don_hang[0];
  assert.equal(don.chi_tiet, undefined);
  assert.deepEqual(don.mon, [{ mon_id: 1, ten_mon: 'Tra sua', so_luong: 2, thanh_tien: 80000 }]);
  assert.equal(r.body.tong, 1);
});
