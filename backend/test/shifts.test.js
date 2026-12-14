const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');

const jwtSecret = randomBytes(32).toString('hex');
process.env.JWT_SECRET = jwtSecret;
delete process.env.JWT_EXPIRES_IN;

const chuChuoi = { id: 1, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null };
const quanLy = { id: 7, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 };
const khach = { id: 8, vai_tro: 'KHACH', chi_nhanh_id: null };
const biKhoa = { id: 9, vai_tro: 'QUAN_LY', chi_nhanh_id: 1, bi_khoa: true };
const caMo = {
  id: 21, chi_nhanh_id: 1, nguoi_dung_id: 7, tien_dau_ca: '500000',
  mo_luc: '2026-12-12T00:00:00.000Z', trang_thai: 'DANG_MO', ghi_chu: '  Mở ca sáng  ',
};
const caDong = { ...caMo, id: 22, trang_thai: 'DA_DONG' };
const caChiNhanhTamNghi = { ...caMo, id: 31, chi_nhanh_id: 2, dang_hoat_dong: false };
const soNguyenLonNhat = Number.MAX_SAFE_INTEGER;

let users;
let caLam;
let donHang;
let truyVanAuth;
let truyVanCa;
let soLieuTraVe;
let server;
let endpoint;

function don(ca_lam_id, trang_thai, phuong_thuc_tt, thanh_tien, tien_giam = 0n) {
  return { ca_lam_id, trang_thai, phuong_thuc_tt, thanh_tien, tien_giam };
}

async function query(sql, args = []) {
  const q = sql.replace(/\s+/g, ' ').trim();
  if (q.includes('FROM nguoi_dung WHERE id = $1')) {
    truyVanAuth.push(args);
    const user = users.get(args[0]);
    return { rows: user ? [user] : [] };
  }
  truyVanCa.push({ q, args });
  assert.match(q, /^SELECT .* FROM ca_lam c /);
  const ca = caLam.find(row => row.chi_nhanh_id === args[0] && row.trang_thai === 'DANG_MO');
  if (!ca) return { rows: [] };

  // Fixture de kiem chung chuyen doi va DTO HTTP. SQL duoc kiem rieng bang assertions.
  const donTrongCa = donHang.filter(row => row.ca_lam_id === ca.id);
  const hoanTat = donTrongCa.filter(row => row.trang_thai === 'HOAN_TAT');
  const tienMat = hoanTat.filter(row => row.phuong_thuc_tt === 'TIEN_MAT');
  const chuyenKhoan = hoanTat.filter(row => row.phuong_thuc_tt === 'CHUYEN_KHOAN');
  const tongTien = rows => rows.reduce((tong, row) => tong + row.thanh_tien, 0n);
  return { rows: [{
    ...ca,
    doanh_thu_ca: String(tongTien(hoanTat)),
    tien_mat_ky_vong: String(BigInt(ca.tien_dau_ca) + tongTien(tienMat)),
    tien_ck_ky_vong: String(tongTien(chuyenKhoan)),
    so_don_hoan_tat: String(hoanTat.length),
    so_don_huy: String(donTrongCa.filter(row => row.trang_thai === 'HUY').length),
    tong_tien_giam: String(hoanTat.reduce((tong, row) => tong + row.tien_giam, 0n)),
    ...soLieuTraVe,
  }] };
}

const dbPath = require.resolve('../src/db');
require.cache[dbPath] = {
  id: dbPath, filename: dbPath, loaded: true, exports: { pool: { query }, truyVan: query },
};
const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');

before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  endpoint = 'http://127.0.0.1:' + server.address().port + '/api/ca-lam/hien-tai';
});

beforeEach(() => {
  users = new Map([chuChuoi, quanLy, khach, biKhoa].map(user => [user.id, user]));
  caLam = [caDong, caMo, caChiNhanhTamNghi];
  donHang = [
    don(21, 'HOAN_TAT', 'TIEN_MAT', 300000n, 10000n),
    don(21, 'HOAN_TAT', 'CHUYEN_KHOAN', 200000n, 10000n),
    don(21, 'HUY', 'TIEN_MAT', 100000n, 50000n),
    don(21, 'CHO_PHA', 'TIEN_MAT', 60000n, 1000n),
    don(21, 'DANG_PHA', 'CHUYEN_KHOAN', 40000n, 2000n),
    don(22, 'HOAN_TAT', 'TIEN_MAT', 900000n, 40000n),
    don(22, 'HUY', 'CHUYEN_KHOAN', 80000n),
  ];
  truyVanAuth = [];
  truyVanCa = [];
  soLieuTraVe = {};
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

async function goi(nguoiDung, queryString = '') {
  const token = typeof nguoiDung === 'string' ? nguoiDung : nguoiDung && kyToken(nguoiDung);
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  const response = await fetch(endpoint + queryString, { headers, signal: AbortSignal.timeout(5000) });
  return { status: response.status, body: await response.json() };
}

function loi(response, status, code) {
  assert.equal(response.status, status);
  assert.deepEqual(Object.keys(response.body), ['error']);
  assert.deepEqual(Object.keys(response.body.error).sort(), ['code', 'message']);
  assert.equal(response.body.error.code, code);
  assert.equal(typeof response.body.error.message, 'string');
}

function daTruyVanMotChiNhanh(id) {
  assert.equal(truyVanCa.length, 1);
  const [{ q, args }] = truyVanCa;
  assert.deepEqual(args, [id]);
  assert.match(q, /FROM ca_lam c .* WHERE c\.trang_thai='DANG_MO' AND c\.chi_nhanh_id=\$1 ORDER BY c\.id LIMIT 1$/);
  assert.doesNotMatch(q, /dang_hoat_dong|\bJOIN chi_nhanh\b/i);
}

for (const [ten, user, status, code, authArgs] of [
  ['thiếu token', null, 401, 'UNAUTHORIZED', []],
  ['token sai', 'sai-token-fixture', 401, 'UNAUTHORIZED', []],
  ['token hết hạn', jwt.sign({ sub: chuChuoi.id }, jwtSecret, { expiresIn: -1 }), 401, 'UNAUTHORIZED', []],
  ['tài khoản không tồn tại', { ...chuChuoi, id: 99 }, 401, 'UNAUTHORIZED', [[99]]],
  ['tài khoản bị khóa', biKhoa, 403, 'TAI_KHOAN_BI_KHOA', [[biKhoa.id]]],
  ['vai trò KHACH', khach, 403, 'FORBIDDEN', [[khach.id]]],
]) {
  test('Auth · ' + ten, async () => {
    loi(await goi(user, '?chi_nhanh_id=1'), status, code);
    assert.deepEqual(truyVanAuth, authArgs);
    assert.deepEqual(truyVanCa, []);
  });
}

test('Phạm vi · Chủ chuỗi xem chi nhánh chỉ định', async () => {
  const response = await goi(chuChuoi, '?chi_nhanh_id=1');
  assert.equal(response.status, 200);
  assert.equal(response.body.id, 21);
  daTruyVanMotChiNhanh(1);
});

test('Phạm vi · Chủ chuỗi thiếu ID chi nhánh', async () => {
  loi(await goi(chuChuoi), 400, 'VALIDATION');
  assert.deepEqual(truyVanCa, []);
});

test('Phạm vi · Quản lý bỏ query thì dùng chi nhánh DB', async () => {
  assert.equal((await goi(quanLy)).status, 200);
  daTruyVanMotChiNhanh(1);
});

test('Phạm vi · Quản lý gửi đúng chi nhánh', async () => {
  assert.equal((await goi(quanLy, '?chi_nhanh_id=1')).status, 200);
  daTruyVanMotChiNhanh(1);
});

test('Phạm vi · Quản lý gửi ID hợp lệ của chi nhánh khác', async () => {
  loi(await goi(quanLy, '?chi_nhanh_id=2'), 403, 'FORBIDDEN');
  assert.deepEqual(truyVanCa, []);
});

test('Phạm vi · JWT cũ vẫn dùng chi nhánh DB và từ chối ID cũ', async () => {
  const tokenCu = kyToken(quanLy);
  users.set(quanLy.id, { ...quanLy, chi_nhanh_id: 2 });
  const response = await goi(tokenCu);
  assert.equal(response.status, 200);
  assert.equal(response.body.chi_nhanh_id, 2);
  loi(await goi(tokenCu, '?chi_nhanh_id=1'), 403, 'FORBIDDEN');
  daTruyVanMotChiNhanh(2);
});

for (const id of [null, 0, -1, soNguyenLonNhat + 1, '1', undefined]) {
  test('Phạm vi · Ngữ cảnh quản lý không hợp lệ: ' + String(id) + ' (' + typeof id + ')', async () => {
    users.set(quanLy.id, { ...quanLy, chi_nhanh_id: id });
    loi(await goi(quanLy), 403, 'FORBIDDEN');
    loi(await goi(quanLy, '?chi_nhanh_id=1'), 403, 'FORBIDDEN');
    assert.deepEqual(truyVanCa, []);
  });
}

for (const [ten, queryString] of [
  ['0', '?chi_nhanh_id=0'],
  ['số âm', '?chi_nhanh_id=-1'],
  ['số thập phân', '?chi_nhanh_id=1.0'],
  ['ký pháp số mũ', '?chi_nhanh_id=1e0'],
  ['chuỗi chữ', '?chi_nhanh_id=hai'],
  ['chuỗi rỗng', '?chi_nhanh_id='],
  ['whitespace', '?chi_nhanh_id=%201%20'],
  ['xuống dòng', '?chi_nhanh_id=1%0A'],
  ['dấu dương', '?chi_nhanh_id=%2B1'],
  ['vượt safe integer', '?chi_nhanh_id=9007199254740992'],
  ['tham số lặp', '?chi_nhanh_id=1&chi_nhanh_id=1'],
  ['dạng array', '?chi_nhanh_id%5B%5D=1'],
  ['dạng object', '?chi_nhanh_id%5Bid%5D=1'],
]) {
  test('Query · ' + ten, async () => {
    loi(await goi(chuChuoi, queryString), 400, 'VALIDATION');
    loi(await goi(quanLy, queryString), 400, 'VALIDATION');
    assert.deepEqual(truyVanCa, []);
  });
}

test('Ca mở · Chi nhánh tạm nghỉ vẫn đọc được', async () => {
  const response = await goi(chuChuoi, '?chi_nhanh_id=2');
  assert.equal(response.status, 200);
  assert.equal(response.body.id, caChiNhanhTamNghi.id);
  assert.equal(response.body.trang_thai, 'DANG_MO');
  assert.equal(Object.hasOwn(response.body, 'dang_hoat_dong'), false);
  daTruyVanMotChiNhanh(2);
});

test('Ca mở · Chỉ có ca đã đóng thì giữ 404', async () => {
  caLam = [caDong, caChiNhanhTamNghi];
  loi(await goi(quanLy), 404, 'NOT_FOUND');
  daTruyVanMotChiNhanh(1);
});

test('Ca mở · ID an toàn lớn nhất không có ca vẫn là 404', async () => {
  loi(await goi(chuChuoi, '?chi_nhanh_id=' + soNguyenLonNhat), 404, 'NOT_FOUND');
  daTruyVanMotChiNhanh(soNguyenLonNhat);
});

test('Số liệu · Đúng 17 trường, tách tiền kỳ vọng và chỉ tổng hợp đúng ca', async () => {
  assert.deepEqual(await goi(quanLy), { status: 200, body: {
    id: 21, chi_nhanh_id: 1, nguoi_dung_id: 7, tien_dau_ca: 500000,
    mo_luc: caMo.mo_luc, dong_luc: null, trang_thai: 'DANG_MO', ghi_chu: caMo.ghi_chu,
    doanh_thu_ca: 500000, tien_mat_ky_vong: 800000, tien_ck_ky_vong: 200000,
    tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null,
    so_don_hoan_tat: 2, so_don_huy: 1, tong_tien_giam: 20000,
  } });
  daTruyVanMotChiNhanh(1);
  const [{ q }] = truyVanCa;
  assert.match(q, /LEFT JOIN \( SELECT ca_lam_id, .* FROM don_hang WHERE ca_lam_id IS NOT NULL GROUP BY ca_lam_id \) s ON s\.ca_lam_id = c\.id/);
  assert.match(q, /sum\(thanh_tien\) FILTER \(WHERE trang_thai='HOAN_TAT'\) AS doanh_thu_ca/);
  assert.match(q, /sum\(thanh_tien\) FILTER \(WHERE trang_thai='HOAN_TAT' AND phuong_thuc_tt='TIEN_MAT'\) AS tien_mat/);
  assert.match(q, /sum\(thanh_tien\) FILTER \(WHERE trang_thai='HOAN_TAT' AND phuong_thuc_tt='CHUYEN_KHOAN'\) AS tien_ck/);
  assert.match(q, /count\(\*\) FILTER \(WHERE trang_thai='HOAN_TAT'\) AS so_don_hoan_tat/);
  assert.match(q, /count\(\*\) FILTER \(WHERE trang_thai='HUY'\) AS so_don_huy/);
  assert.match(q, /sum\(tien_giam\) FILTER \(WHERE trang_thai='HOAN_TAT'\) AS tong_tien_giam/);
  assert.ok(q.includes('c.tien_dau_ca::text AS tien_dau_ca'));
  assert.ok(q.includes('(c.tien_dau_ca + COALESCE(s.tien_mat, 0))::text AS tien_mat_ky_vong'));
  for (const [source, output] of [
    ['doanh_thu_ca', 'doanh_thu_ca'], ['tien_ck', 'tien_ck_ky_vong'],
    ['so_don_hoan_tat', 'so_don_hoan_tat'], ['so_don_huy', 'so_don_huy'], ['tong_tien_giam', 'tong_tien_giam'],
  ]) {
    assert.ok(q.includes(`COALESCE(s.${source}, 0)::text AS ${output}`));
  }
});

test('Số liệu · Ca chưa có đơn trả 0 và tiền mặt kỳ vọng bằng tiền đầu ca', async () => {
  donHang = donHang.filter(row => row.ca_lam_id !== caMo.id);
  const { status, body } = await goi(quanLy);
  assert.equal(status, 200);
  for (const key of ['doanh_thu_ca', 'tien_ck_ky_vong', 'so_don_hoan_tat', 'so_don_huy', 'tong_tien_giam']) {
    assert.equal(body[key], 0);
  }
  assert.equal(body.tien_mat_ky_vong, body.tien_dau_ca);
  for (const key of ['dong_luc', 'tien_mat_thuc_te', 'tien_ck_thuc_te', 'tien_chenh_lech']) {
    assert.equal(body[key], null);
  }
  daTruyVanMotChiNhanh(1);
});

test('Số liệu · Tổng tiền mặt kỳ vọng bằng MAX_SAFE_INTEGER vẫn chính xác', async () => {
  donHang = [don(21, 'HOAN_TAT', 'TIEN_MAT', BigInt(soNguyenLonNhat) - BigInt(caMo.tien_dau_ca))];
  const { status, body } = await goi(quanLy);
  assert.equal(status, 200);
  assert.equal(body.tien_mat_ky_vong, soNguyenLonNhat);
  assert.equal(body.doanh_thu_ca, soNguyenLonNhat - body.tien_dau_ca);
  daTruyVanMotChiNhanh(1);
});

test('Số liệu · Tổng tiền mặt kỳ vọng vượt biên dù từng số hạng an toàn', async () => {
  donHang = [don(21, 'HOAN_TAT', 'TIEN_MAT', BigInt(soNguyenLonNhat))];
  loi(await goi(quanLy), 500, 'INTERNAL');
  daTruyVanMotChiNhanh(1);
});

for (const key of ['tien_dau_ca', 'doanh_thu_ca', 'tien_ck_ky_vong', 'tong_tien_giam', 'so_don_hoan_tat', 'so_don_huy']) {
  test('Số liệu · ' + key + ' vượt miền an toàn trả 500', async () => {
    soLieuTraVe[key] = '9007199254740993';
    loi(await goi(quanLy), 500, 'INTERNAL');
    daTruyVanMotChiNhanh(1);
  });
}
