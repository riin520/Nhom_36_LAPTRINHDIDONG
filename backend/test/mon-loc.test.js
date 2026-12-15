const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'chuoi_bi_mat_kiem_thu_toi_thieu_32_ky_tu_nhom36';

// Bat cau SQL va tham so ma GET /api/mon gui xuong CSDL, khong can CSDL that.
const goi = [];
const dbPath = require.resolve('../src/db');
const gia = async (text, params) => {
  goi.push({ text, params });
  return { rows: [] };
};
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: { pool: { query: gia }, truyVan: gia, trongGiaoDich: async () => { throw new Error('khong dung'); } },
};

const { monGet } = require('../src/controllers/productController');

async function chay(query) {
  goi.length = 0;
  let ra = null;
  await monGet({ query }, { json: (x) => { ra = x; } });
  assert.deepEqual(ra, []);
  return goi[0];
}

// So thu tu $n trong cau SQL phai khop dung vi tri trong mang tham so.
function kiemTraDanhSo({ text, params }) {
  const dung = [...text.matchAll(/\$(\d+)/g)].map((m) => Number(m[1]));
  assert.ok(dung.every((n) => n >= 1 && n <= params.length), `tham so vuot mang: ${text}`);
  for (let i = 1; i <= params.length; i++) assert.ok(dung.includes(i), `thieu $${i}: ${text}`);
}

test('GET /api/mon khong loc: khong co tham so', async () => {
  const q = await chay({});
  assert.deepEqual(q.params, []);
});

test('GET /api/mon?chi_nhanh_id: $1 la chi nhanh', async () => {
  const q = await chay({ chi_nhanh_id: '2' });
  assert.deepEqual(q.params, [2]);
  assert.match(q.text, /mcn\.chi_nhanh_id = \$1/);
  kiemTraDanhSo(q);
});

test('GET /api/mon ghep chi_nhanh_id voi nhom, dang ban va tim kiem: danh so dung', async () => {
  const q = await chay({ chi_nhanh_id: '1', nhom_mon_id: '3', dang_ban: 'true', q: 'tra' });
  assert.deepEqual(q.params, [1, 3, true, '%tra%']);
  assert.match(q.text, /m\.nhom_mon_id = \$2/);
  assert.match(q.text, /m\.dang_ban = \$3/);
  assert.match(q.text, /m\.ten ILIKE \$4/);
  kiemTraDanhSo(q);
});

test('GET /api/mon chi tim kiem (khong chi nhanh): $1 la chuoi tim', async () => {
  const q = await chay({ q: 'cafe' });
  assert.deepEqual(q.params, ['%cafe%']);
  assert.match(q.text, /m\.ten ILIKE \$1/);
  kiemTraDanhSo(q);
});
