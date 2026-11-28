const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'chuoi_bi_mat_kiem_thu_toi_thieu_32_ky_tu_nhom36';
delete process.env.JWT_EXPIRES_IN;

// Thay module db bang stub de test HTTP khong can Postgres.
const dbPath = require.resolve('../src/db');
const nguoiDungGia = {
  id: 5,
  ho_ten: 'Khach Kiem Thu',
  sdt: '0900000101',
  email: 'khach@nhom36.vn',
  vai_tro: 'KHACH',
  chi_nhanh_id: null,
  diem_tich_luy: 12,
  bi_khoa: false,
  tao_luc: '2026-01-01T00:00:00.000Z',
  mat_khau_hash: 'KHONG_DUOC_TRA_RA',
};

require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    pool: {},
    truyVan: async (text) => {
      assert.match(text, /FROM nguoi_dung/);
      return { rows: [nguoiDungGia] };
    },
    trongGiaoDich: async () => {
      throw new Error('Khong dung trong test nay');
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

async function goi(path, options = {}) {
  const res = await fetch(base + path, options);
  const body = await res.json();
  return { status: res.status, body };
}

test('GET /api/auth/toi thieu token -> 401 UNAUTHORIZED', async () => {
  const r = await goi('/api/auth/toi');
  assert.equal(r.status, 401);
  assert.equal(r.body.error.code, 'UNAUTHORIZED');
});

test('GET /api/auth/toi token sai -> 401 UNAUTHORIZED', async () => {
  const r = await goi('/api/auth/toi', {
    headers: { Authorization: 'Bearer khong-phai-jwt' },
  });
  assert.equal(r.status, 401);
  assert.equal(r.body.error.code, 'UNAUTHORIZED');
});

test('KHACH goi API chi danh cho quan ly -> 403 FORBIDDEN', async () => {
  const token = kyToken({ id: 5, vai_tro: 'KHACH', chi_nhanh_id: null });
  const r = await goi('/api/bao-cao/doanh-thu?tu=2026-01-01&den=2026-01-02', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(r.status, 403);
  assert.equal(r.body.error.code, 'FORBIDDEN');
});

test('GET /api/auth/toi khong tra mat_khau_hash', async () => {
  const token = kyToken({ id: 5, vai_tro: 'KHACH', chi_nhanh_id: null });
  const r = await goi('/api/auth/toi', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.id, 5);
  assert.equal(r.body.vai_tro, 'KHACH');
  assert.equal('mat_khau_hash' in r.body, false);
});

test('dang-ky thieu ho_ten -> 400', async () => {
  const r = await goi('/api/auth/dang-ky', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sdt: '0900000199', mat_khau: '123456' }),
  });
  assert.equal(r.status, 400);
  assert.equal(r.body.error.code, 'VALIDATION');
});

test('dang-ky sdt sai dinh dang -> 400', async () => {
  const r = await goi('/api/auth/dang-ky', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ho_ten: 'A', sdt: '123', mat_khau: '123456' }),
  });
  assert.equal(r.status, 400);
  assert.equal(r.body.error.code, 'VALIDATION');
});

test('dang-ky mat khau ngan -> 400', async () => {
  const r = await goi('/api/auth/dang-ky', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ho_ten: 'A', sdt: '0900000199', mat_khau: '123' }),
  });
  assert.equal(r.status, 400);
  assert.equal(r.body.error.code, 'VALIDATION');
});

test('dang-nhap thieu mat khau -> 401 SAI_THONG_TIN', async () => {
  const r = await goi('/api/auth/dang-nhap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sdt: '0900000001' }),
  });
  assert.equal(r.status, 401);
  assert.equal(r.body.error.code, 'SAI_THONG_TIN');
});
