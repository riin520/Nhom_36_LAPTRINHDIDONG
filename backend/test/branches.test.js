const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'n36_branch_test_only_secret_32_chars';
delete process.env.JWT_EXPIRES_IN;

const chuChuoi = { id: 1, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null };
const quanLy = { id: 2, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 };
const khach = { id: 3, vai_tro: 'KHACH', chi_nhanh_id: null };
const biKhoa = { id: 4, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null, bi_khoa: true };

const dangMo = {
  id: 1, ten: 'Chi nhánh 1', dia_chi: 'Địa chỉ chi nhánh 1', quan: 'Quận 1',
  sdt: null, gio_mo: '07:00:00', gio_dong: '22:00:00', dang_hoat_dong: true,
};
const tamNghi = {
  id: 2, ten: 'Chi nhánh 2', dia_chi: 'Địa chỉ chi nhánh 2', quan: 'Quận 2',
  sdt: '0900000002', gio_mo: '08:15:30', gio_dong: '21:45:59', dang_hoat_dong: false,
};

let nguoiDung;
let chiNhanh;
let thamSoTruyVan;
let loiDb;
let server;
let url;

async function truyVan(sql, args = []) {
  const q = sql.replace(/\s+/g, ' ').trim();
  if (q.includes('FROM nguoi_dung WHERE id = $1')) {
    const user = nguoiDung.get(args[0]);
    return { rows: user ? [user] : [] };
  }

  thamSoTruyVan.push(args);
  if (loiDb) throw loiDb;

  // Bảo đảm projection, định dạng giờ và phạm vi SQL được truyền đúng. DB stub
  // mô phỏng kết quả truy vấn để kiểm thử HTTP mà không mở kết nối PostgreSQL.
  assert.match(q, /^SELECT id, ten, dia_chi, quan, sdt, split_part\(gio_mo::text, '\.', 1\) AS gio_mo, split_part\(gio_dong::text, '\.', 1\) AS gio_dong, dang_hoat_dong FROM chi_nhanh(?: WHERE id = \$1)? ORDER BY id ASC$/);
  const coWhere = q.includes('WHERE id = $1');
  assert.equal(args.length, coWhere ? 1 : 0);
  const rows = chiNhanh.filter((cn) => !coWhere || cn.id === args[0]).sort((a, b) => a.id - b.id);
  return {
    rows: rows.map(({ tao_luc, gio_mo, gio_dong, ...rest }) => ({
      ...rest, gio_mo: gio_mo.split('.')[0], gio_dong: gio_dong.split('.')[0],
    })),
  };
}

const dbPath = require.resolve('../src/db');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { truyVan } };

const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');

before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  url = 'http://127.0.0.1:' + server.address().port + '/api/chi-nhanh';
});

beforeEach(() => {
  nguoiDung = new Map([chuChuoi, quanLy, khach, biKhoa].map((user) => [user.id, user]));
  chiNhanh = [
    { ...tamNghi, gio_dong: '21:45:59.999999', tao_luc: '2026-12-12T00:00:00.000Z' },
    { ...dangMo, tao_luc: '2026-12-12T00:00:00.000Z' },
  ];
  thamSoTruyVan = [];
  loiDb = null;
});

after(async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
});

async function goi(user = chuChuoi, query = '') {
  const token = typeof user === 'string' ? user : user && kyToken(user);
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  const r = await fetch(url + query, { headers, signal: AbortSignal.timeout(5000) });
  return { status: r.status, body: await r.json() };
}

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
  assert.equal(typeof r.body.error.message, 'string');
}

test('CN-01 · Chủ chuỗi xem toàn bộ chi nhánh', async () => {
  assert.deepEqual(await goi(), { status: 200, body: [dangMo, tamNghi] });
  assert.deepEqual(thamSoTruyVan, [[]]);
});

test('CN-02 · Quản lý chỉ thấy chi nhánh hiện tại', async () => {
  assert.deepEqual(await goi(quanLy), { status: 200, body: [dangMo] });
  assert.deepEqual(thamSoTruyVan, [[1]]);
});

test('CN-03 · Query chi nhánh khác không thay đổi phạm vi của quản lý', async () => {
  assert.deepEqual(await goi(quanLy, '?chi_nhanh_id=2&id=2'), { status: 200, body: [dangMo] });
  assert.deepEqual(thamSoTruyVan, [[1]]);
});

test('CN-04 · JWT gán chi nhánh cũ vẫn dùng chi nhánh hiện tại từ DB', async () => {
  const tokenCu = kyToken(quanLy);
  nguoiDung.set(quanLy.id, { ...quanLy, chi_nhanh_id: 2 });
  assert.deepEqual(await goi(tokenCu), { status: 200, body: [tamNghi] });
  assert.deepEqual(thamSoTruyVan, [[2]]);
});

test('CN-05 · Khách nhận 403 FORBIDDEN', async () => {
  kiemTraLoi(await goi(khach), 403, 'FORBIDDEN');
  assert.deepEqual(thamSoTruyVan, []);
});

test('CN-06 · Thiếu token nhận 401 UNAUTHORIZED', async () => {
  kiemTraLoi(await goi(null), 401, 'UNAUTHORIZED');
  assert.deepEqual(thamSoTruyVan, []);
});

test('CN-07 · Token sai nhận 401 UNAUTHORIZED', async () => {
  kiemTraLoi(await goi('invalid'), 401, 'UNAUTHORIZED');
  assert.deepEqual(thamSoTruyVan, []);
});

test('CN-08 · Token hết hạn nhận 401 UNAUTHORIZED', async () => {
  const hetHan = jwt.sign({ sub: chuChuoi.id }, process.env.JWT_SECRET, { expiresIn: -1 });
  kiemTraLoi(await goi(hetHan), 401, 'UNAUTHORIZED');
  assert.deepEqual(thamSoTruyVan, []);
});

test('CN-09 · Tài khoản bị khóa nhận 403 TAI_KHOAN_BI_KHOA', async () => {
  kiemTraLoi(await goi(biKhoa), 403, 'TAI_KHOAN_BI_KHOA');
  assert.deepEqual(thamSoTruyVan, []);
});

test('CN-10 · Chi nhánh tạm nghỉ vẫn được trả trong đúng phạm vi', async () => {
  nguoiDung.set(quanLy.id, { ...quanLy, chi_nhanh_id: 2 });
  assert.deepEqual(await goi(quanLy, '?dang_hoat_dong=true'), { status: 200, body: [tamNghi] });
  assert.deepEqual(thamSoTruyVan, [[2]]);
});

test('CN-11 · Response chỉ có tám trường, đúng kiểu và ID tăng dần', async () => {
  const { status, body } = await goi(chuChuoi, '?id=2');
  assert.equal(status, 200);
  assert.ok(Array.isArray(body));
  assert.deepEqual(body.map((row) => row.id), [1, 2]);
  for (const row of body) {
    assert.deepEqual(Object.keys(row).sort(), [
      'dang_hoat_dong', 'dia_chi', 'gio_dong', 'gio_mo', 'id', 'quan', 'sdt', 'ten',
    ]);
    assert.equal(typeof row.id, 'number');
    for (const key of ['ten', 'dia_chi', 'quan']) assert.equal(typeof row[key], 'string');
    assert.ok(row.sdt === null || typeof row.sdt === 'string');
    assert.equal(typeof row.dang_hoat_dong, 'boolean');
    assert.match(row.gio_mo, /^\d{2}:\d{2}:\d{2}$/);
    assert.match(row.gio_dong, /^\d{2}:\d{2}:\d{2}$/);
  }
  assert.equal(body[1].gio_dong, '21:45:59');
});

test('CN-12 · Danh sách rỗng trả 200 với mảng trực tiếp', async () => {
  chiNhanh = [];
  assert.deepEqual(await goi(), { status: 200, body: [] });
  assert.deepEqual(await goi(quanLy), { status: 200, body: [] });
  assert.deepEqual(thamSoTruyVan, [[], [1]]);
});

test('CN-13 · Lỗi database trả 500 INTERNAL với envelope an toàn', async (t) => {
  t.mock.method(console, 'error', () => {});
  loiDb = new Error('N36_FIXTURE_SQL_CONNECTION_DETAIL');
  const r = await goi();
  kiemTraLoi(r, 500, 'INTERNAL');
  assert.equal(r.body.error.message, 'Lỗi hệ thống');
  assert.equal(JSON.stringify(r.body).includes(loiDb.message), false);
});

test('CN-14 · Quản lý thiếu ngữ cảnh chi nhánh hợp lệ bị từ chối trước truy vấn', async () => {
  const token = kyToken(quanLy);
  for (const id of [undefined, null, 0, -1, 1.5, NaN, '1', Number.MAX_SAFE_INTEGER + 1]) {
    nguoiDung.set(quanLy.id, { ...quanLy, chi_nhanh_id: id });
    kiemTraLoi(await goi(token, '?chi_nhanh_id=1'), 403, 'FORBIDDEN');
  }
  assert.deepEqual(thamSoTruyVan, []);
});
