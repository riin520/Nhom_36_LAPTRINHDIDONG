const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { ServerResponse } = require('node:http');
const jwt = require('jsonwebtoken');

const jwtSecret = randomBytes(32).toString('hex');
process.env.JWT_SECRET = jwtSecret;
delete process.env.JWT_EXPIRES_IN;

const quanLy = { id: 7, vai_tro: 'QUAN_LY', chi_nhanh_id: 1, bi_khoa: false };
const biKhoa = { ...quanLy, id: 8, bi_khoa: true };
const chuChuoi = { ...quanLy, id: 1, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null };
const khach = { ...quanLy, id: 9, vai_tro: 'KHACH', chi_nhanh_id: null };
const moLuc = '2026-12-12T00:00:00.000Z';
const bodyMoCa = { chi_nhanh_id: 1, tien_dau_ca: 500000 };
const marker = 'chi-tiet-noi-bo-fixture';
const jsonSai = '{"fixture":"' + marker + '",';
const lenhReadCommitted = 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED';
const lenhKhoaNguoi = 'SELECT id, vai_tro, bi_khoa, chi_nhanh_id FROM nguoi_dung WHERE id = $1 FOR UPDATE';
const lenhKhoaChiNhanh = 'SELECT id, dang_hoat_dong FROM chi_nhanh WHERE id = $1 FOR SHARE';
const cacBuocUser = ['auth', 'connect', 'BEGIN', lenhReadCommitted, lenhKhoaNguoi];
const cacBuocChiNhanh = [...cacBuocUser, lenhKhoaChiNhanh];
const cacBuocInsert = [...cacBuocChiNhanh, 'INSERT'];

let server;
let endpoint;
let users;
let nguoiDuoiKhoa;
let chiNhanh;
let suKien;
let caDaCommit;
let loiTheoBuoc;
let chinhReturning;
let choCommit;

class PoolMock {
  on() {}

  async query(sql, args) {
    assert.match(sql.replace(/\s+/g, ' ').trim(), /FROM nguoi_dung WHERE id = \$1$/);
    suKien.push({ buoc: 'auth', args });
    const user = users.get(args[0]);
    return { rows: user ? [user] : [] };
  }

  async connect() {
    let caChuaCommit;
    const client = {
      async query(sql, args = []) {
        const q = sql.replace(/\s+/g, ' ').trim();
        const buoc = q.startsWith('INSERT INTO ca_lam ') ? 'INSERT' : q;
        suKien.push({ buoc, q, args, client });
        if (loiTheoBuoc.has(buoc)) throw loiTheoBuoc.get(buoc);
        if (q === lenhKhoaNguoi) return { rows: nguoiDuoiKhoa ? [nguoiDuoiKhoa] : [] };
        if (q === lenhKhoaChiNhanh) {
          const cn = chiNhanh.get(args[0]);
          return { rows: cn ? [cn] : [] };
        }
        if (buoc === 'INSERT') {
          caChuaCommit = {
            id: '21', chi_nhanh_id: String(args[0]), nguoi_dung_id: String(args[1]),
            tien_dau_ca: String(args[2]), mo_luc: new Date(moLuc), trang_thai: 'DANG_MO', ghi_chu: args[3],
          };
          return { rows: chinhReturning ? chinhReturning(caChuaCommit) : [caChuaCommit] };
        }
        if (q === 'COMMIT') {
          if (choCommit) await choCommit();
          if (caChuaCommit) caDaCommit.push(caChuaCommit);
          caChuaCommit = undefined;
        } else if (q === 'ROLLBACK') {
          caChuaCommit = undefined;
        } else {
          assert.ok(q === 'BEGIN' || q === lenhReadCommitted);
        }
        return { rows: [] };
      },
      release() {
        suKien.push({ buoc: 'release', client });
      },
    };
    suKien.push({ buoc: 'connect', client });
    return client;
  }
}

// Chay transaction helper that. Chi thay driver va chan dotenv doc cau hinh may.
const pgPath = require.resolve('pg');
require.cache[pgPath] = {
  id: pgPath, filename: pgPath, loaded: true,
  exports: { Pool: PoolMock, types: { setTypeParser() {} } },
};
const dotenvPath = require.resolve('dotenv');
require.cache[dotenvPath] = {
  id: dotenvPath, filename: dotenvPath, loaded: true, exports: { config() {} },
};
const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');
const { chuanHoaLoiMoCa } = require('../src/routes/caLam');
const AppError = require('../src/utils/AppError');

before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  endpoint = 'http://127.0.0.1:' + server.address().port + '/api/ca-lam/mo';
});

beforeEach(() => {
  users = new Map([quanLy, biKhoa, chuChuoi, khach].map(user => [user.id, user]));
  nguoiDuoiKhoa = quanLy;
  chiNhanh = new Map([1, 2].map(id => [id, { id, dang_hoat_dong: true }]));
  suKien = [];
  caDaCommit = [];
  loiTheoBuoc = new Map();
  chinhReturning = null;
  choCommit = null;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

async function goi(body, { user = quanLy, raw = false, contentType = 'application/json', headers = {}, query = '' } = {}) {
  const token = typeof user === 'string' ? user : user && kyToken(user);
  const requestHeaders = { ...headers };
  if (token) requestHeaders.Authorization = 'Bearer ' + token;
  if (contentType !== null) requestHeaders['Content-Type'] = contentType;
  const payload = body === undefined ? undefined : Buffer.from(raw ? body : JSON.stringify(body));
  const r = await fetch(endpoint + query, {
    method: 'POST', headers: requestHeaders, body: payload, signal: AbortSignal.timeout(5000),
  });
  return { status: r.status, body: await r.json() };
}

function kiemLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
  assert.equal(typeof r.body.error.message, 'string');
  assert.ok(!JSON.stringify(r.body).includes(marker));
}

function kiemThuTu(cacBuoc) {
  assert.deepEqual(suKien.map(({ buoc }) => buoc), cacBuoc);
  const [, ketNoi, ...giaoDich] = suKien;
  if (ketNoi) {
    assert.ok(ketNoi.client);
    assert.ok(giaoDich.every(event => event.client === ketNoi.client));
  }
}

function kiemDaMo(r, tien, ghiChu, idChiNhanh = 1) {
  assert.deepEqual(r, { status: 200, body: {
    id: 21, chi_nhanh_id: idChiNhanh, nguoi_dung_id: 7, tien_dau_ca: tien,
    mo_luc: moLuc, dong_luc: null, trang_thai: 'DANG_MO', ghi_chu: ghiChu,
    doanh_thu_ca: 0, tien_mat_ky_vong: tien, tien_ck_ky_vong: 0,
    tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null,
  } });
  kiemThuTu([...cacBuocInsert, 'COMMIT', 'release']);
  const [auth, userLock, branchLock, insert] = [suKien[0], suKien[4], suKien[5], suKien[6]];
  assert.deepEqual(auth.args, [quanLy.id]);
  assert.deepEqual(userLock.args, [quanLy.id]);
  assert.deepEqual(branchLock.args, [idChiNhanh]);
  assert.deepEqual(insert.args, [idChiNhanh, quanLy.id, tien, ghiChu]);
  assert.match(insert.q, /^INSERT INTO ca_lam \(chi_nhanh_id, nguoi_dung_id, tien_dau_ca, mo_luc, trang_thai, ghi_chu\) VALUES \(\$1, \$2, \$3, now\(\), 'DANG_MO', \$4\)/);
  assert.match(insert.q, /RETURNING id::text AS id, chi_nhanh_id::text AS chi_nhanh_id, nguoi_dung_id::text AS nguoi_dung_id, tien_dau_ca::text AS tien_dau_ca, mo_luc, trang_thai, ghi_chu$/);
  assert.equal(caDaCommit.length, 1);
}

for (const [ten, user, status, code, authCount] of [
  ['thiếu token', null, 401, 'UNAUTHORIZED', 0],
  ['token sai', 'token-fixture-sai', 401, 'UNAUTHORIZED', 0],
  ['token hết hạn', jwt.sign({ sub: 7 }, jwtSecret, { expiresIn: -1 }), 401, 'UNAUTHORIZED', 0],
  ['tài khoản không tồn tại', { ...quanLy, id: 99 }, 401, 'UNAUTHORIZED', 1],
  ['tài khoản bị khóa', biKhoa, 403, 'TAI_KHOAN_BI_KHOA', 1],
  ['KHACH', khach, 403, 'FORBIDDEN', 1],
  ['CHU_CHUOI', chuChuoi, 403, 'FORBIDDEN', 1],
]) {
  test('Auth trước parser · ' + ten, async t => {
    const errorLog = t.mock.method(console, 'error', () => {});
    kiemLoi(await goi(bodyMoCa, { user }), status, code);
    kiemLoi(await goi(jsonSai, { user, raw: true }), status, code);
    assert.deepEqual(suKien.map(({ buoc }) => buoc), Array(authCount * 2).fill('auth'));
    assert.equal(errorLog.mock.callCount(), 0);
  });
}

for (const [ten, body, options] of [
  ['body rỗng', undefined], ['JSON null', null], ['array', [bodyMoCa]], ['primitive', 10],
  ['object rỗng', {}], ['thiếu chi nhánh', { tien_dau_ca: 0 }], ['thiếu tiền đầu ca', { chi_nhanh_id: 1 }],
  ['chỉ có chi nhánh trong query', { tien_dau_ca: 0 }, { query: '?chi_nhanh_id=1' }],
  ...[0, -1, '1', true, null, 1.5, 9007199254740992, [1], { id: 1 }].map((value, i) =>
    ['ID không hợp lệ #' + (i + 1), { ...bodyMoCa, chi_nhanh_id: value }]),
  ...[-1, '500000', true, null, 1.5, 9007199254740992, [0], {}].map((value, i) =>
    ['tiền đầu ca không hợp lệ #' + (i + 1), { ...bodyMoCa, tien_dau_ca: value }]),
  ...['id', 'nguoi_dung_id', 'vai_tro', 'trang_thai', 'mo_luc', 'dong_luc', 'doanh_thu_ca',
    'tien_mat_ky_vong', 'tien_ck_ky_vong', 'tien_mat_thuc_te', 'tien_ck_thuc_te', 'tien_chenh_lech'].map(key =>
    ['trường ngoài whitelist: ' + key, { ...bodyMoCa, [key]: 1 }]),
  ['ghi chú null', { ...bodyMoCa, ghi_chu: null }],
  ['ghi chú sai kiểu', { ...bodyMoCa, ghi_chu: {} }],
  ['ghi chú có NUL', { ...bodyMoCa, ghi_chu: 'note\u0000fixture' }],
]) {
  test('Validation · ' + ten, async () => {
    kiemLoi(await goi(body, options), 400, 'VALIDATION');
    kiemThuTu(['auth']);
  });
}

for (const [ten, body, options, status] of [
  ['malformed JSON có auth', jsonSai, { raw: true }, 400],
  ['quá giới hạn JSON', { ...bodyMoCa, ghi_chu: 'x'.repeat(110_000) }, {}, 413],
  ['charset không hỗ trợ', bodyMoCa, { contentType: 'application/json; charset=iso-8859-1' }, 415],
  ['encoding không hỗ trợ', bodyMoCa, { headers: { 'Content-Encoding': 'fixture' } }, 415],
  ['thiếu Content-Type', bodyMoCa, { contentType: null }, 400],
  ['Content-Type text/plain', bodyMoCa, { contentType: 'text/plain' }, 400],
]) {
  test('Parser · ' + ten, async t => {
    const errorLog = t.mock.method(console, 'error', () => {});
    kiemLoi(await goi(body, options), status, 'VALIDATION');
    kiemThuTu(['auth']);
    assert.equal(errorLog.mock.callCount(), 0);
  });
}

test('Parser · Mapping nội bộ lỗi transport và bỏ chi tiết lỗi ngoài dự kiến', () => {
  for (const type of ['request.aborted', 'request.size.invalid', 'unknown.fixture']) {
    const original = Object.assign(new Error(marker), { type, body: marker });
    const safe = chuanHoaLoiMoCa(original);
    const loiTransport = type !== 'unknown.fixture';
    assert.deepEqual([safe.status, safe.code], loiTransport ? [400, 'VALIDATION'] : [500, 'INTERNAL']);
    assert.equal(Object.hasOwn(safe, 'body'), false);
    assert.ok(!safe.message.includes(marker));
  }
  const appError = new AppError(403, 'FORBIDDEN');
  assert.equal(chuanHoaLoiMoCa(appError), appError);
});

test('Ca mới · Chuẩn hóa ghi chú và trả đủ 14 trường sau COMMIT', async () => {
  const ghiChu = "Mở ca sáng tại quầy O'Brien";
  kiemDaMo(await goi({ ...bodyMoCa, ghi_chu: '  ' + ghiChu + '\t' }), 500000, ghiChu);
  assert.equal(suKien[6].q.includes(ghiChu), false);
});

test('Ca mới · Tiền đầu ca bằng 0 và bỏ ghi chú thì lưu NULL', async () => {
  kiemDaMo(await goi({ ...bodyMoCa, tien_dau_ca: 0 }), 0, null);
});

test('Ca mới · MAX_SAFE_INTEGER và ghi chú chỉ có whitespace', async () => {
  const tien = Number.MAX_SAFE_INTEGER;
  kiemDaMo(await goi({ ...bodyMoCa, tien_dau_ca: tien, ghi_chu: ' \n\t ' }), tien, null);
});

test('Ca mới · Trả ghi chú từ RETURNING', async () => {
  chinhReturning = row => [{ ...row, ghi_chu: 'Giá trị DB trả về' }];
  const r = await goi({ ...bodyMoCa, ghi_chu: ' Ghi chú fixture ' });
  assert.equal(r.status, 200);
  assert.equal(r.body.ghi_chu, 'Giá trị DB trả về');
  assert.equal(suKien[6].args[3], 'Ghi chú fixture');
  kiemThuTu([...cacBuocInsert, 'COMMIT', 'release']);
});

test('Phạm vi · JWT giữ chi nhánh cũ, body dùng đúng chi nhánh đã xác nhận', async () => {
  const tokenCu = kyToken(quanLy);
  nguoiDuoiKhoa = { ...quanLy, chi_nhanh_id: 2 };
  users.set(quanLy.id, nguoiDuoiKhoa);
  kiemDaMo(await goi({ ...bodyMoCa, chi_nhanh_id: 2 }, { user: tokenCu }), 500000, null, 2);
});

test('Phạm vi · Chi nhánh chỉ lấy từ body và dòng tài khoản được khóa', async () => {
  nguoiDuoiKhoa = { ...quanLy, chi_nhanh_id: 2 };
  const r = await goi({ ...bodyMoCa, chi_nhanh_id: 2 }, { query: '?chi_nhanh_id=1' });
  kiemDaMo(r, 500000, null, 2);
});

for (const [ten, taiKhoanSauKhoa, status, code] of [
  ['tài khoản biến mất sau auth', null, 401, 'UNAUTHORIZED'],
  ['tài khoản bị khóa sau auth', { ...quanLy, bi_khoa: true }, 403, 'TAI_KHOAN_BI_KHOA'],
  ['vai trò thay đổi', { ...quanLy, vai_tro: 'CHU_CHUOI' }, 403, 'FORBIDDEN'],
  ...[null, 0, -1, Number.MAX_SAFE_INTEGER + 1].map(id =>
    ['chi nhánh DB không hợp lệ: ' + id, { ...quanLy, chi_nhanh_id: id }, 403, 'FORBIDDEN']),
  ['điều chuyển sau auth, body còn chi nhánh cũ', { ...quanLy, chi_nhanh_id: 2 }, 409, 'CHI_NHANH_DA_THAY_DOI'],
]) {
  test('Đọc lại dưới khóa · ' + ten, async () => {
    nguoiDuoiKhoa = taiKhoanSauKhoa;
    kiemLoi(await goi(bodyMoCa), status, code);
    kiemThuTu([...cacBuocUser, 'ROLLBACK', 'release']);
    assert.deepEqual(suKien[4].args, [quanLy.id]);
    assert.deepEqual(caDaCommit, []);
  });
}

test('Chi nhánh · Body khác dòng tài khoản trả 409 trước khi khóa chi nhánh', async () => {
  kiemLoi(await goi({ ...bodyMoCa, chi_nhanh_id: 2 }), 409, 'CHI_NHANH_DA_THAY_DOI');
  kiemThuTu([...cacBuocUser, 'ROLLBACK', 'release']);
});

for (const [ten, chiNhanhFixture, status, code] of [
  ['chi nhánh không còn tồn tại', undefined, 404, 'NOT_FOUND'],
  ['chi nhánh tạm nghỉ', { id: 1, dang_hoat_dong: false }, 409, 'CHI_NHANH_TAM_NGHI'],
]) {
  test('Chi nhánh · ' + ten, async () => {
    chiNhanh.set(1, chiNhanhFixture);
    kiemLoi(await goi(bodyMoCa), status, code);
    kiemThuTu([...cacBuocChiNhanh, 'ROLLBACK', 'release']);
    assert.deepEqual(suKien[5].args, [1]);
    assert.deepEqual(caDaCommit, []);
  });
}

for (const [ten, codeDb, constraint, status, code] of [
  ['unique theo chi nhánh', '23505', 'ux_ca_lam_mo_theo_chi_nhanh', 409, 'DA_CO_CA_MO'],
  ['unique theo người dùng', '23505', 'ux_ca_lam_mo_theo_nguoi_dung', 409, 'DA_CO_CA_MO'],
  ['unique ngoài hai index', '23505', 'ux_ca_lam_fixture_khac', 500, 'INTERNAL'],
  ['constraint đúng tên nhưng sai SQLSTATE', '23514', 'ux_ca_lam_mo_theo_chi_nhanh', 500, 'INTERNAL'],
  ['lỗi INSERT ngoài dự kiến', 'XX000', undefined, 500, 'INTERNAL'],
]) {
  test('Rollback · ' + ten, async t => {
    const errorLog = t.mock.method(console, 'error', () => {});
    loiTheoBuoc.set('INSERT', Object.assign(new Error(marker), { code: codeDb, constraint }));
    kiemLoi(await goi(bodyMoCa), status, code);
    kiemThuTu([...cacBuocInsert, 'ROLLBACK', 'release']);
    assert.deepEqual(caDaCommit, []);
    assert.equal(errorLog.mock.callCount(), 0);
  });
}

test('Rollback · Lỗi hệ thống khi khóa người dùng', async t => {
  const errorLog = t.mock.method(console, 'error', () => {});
  loiTheoBuoc.set(lenhKhoaNguoi, new Error(marker));
  kiemLoi(await goi(bodyMoCa), 500, 'INTERNAL');
  kiemThuTu([...cacBuocUser, 'ROLLBACK', 'release']);
  assert.deepEqual(caDaCommit, []);
  assert.equal(errorLog.mock.callCount(), 0);
});

for (const [ten, returning] of [
  ['INSERT không trả dòng', () => []],
  ['tiền RETURNING vượt miền', row => [{ ...row, tien_dau_ca: '9007199254740993' }]],
  ['ID RETURNING vượt miền', row => [{ ...row, id: '9007199254740993' }]],
]) {
  test('Rollback · Kiểm tra DTO trước COMMIT: ' + ten, async () => {
    chinhReturning = returning;
    kiemLoi(await goi(bodyMoCa), 500, 'INTERNAL');
    kiemThuTu([...cacBuocInsert, 'ROLLBACK', 'release']);
    assert.deepEqual(caDaCommit, []);
  });
}

test('Rollback · COMMIT thất bại, helper rollback và release, HTTP trả 500', async t => {
  const errorLog = t.mock.method(console, 'error', () => {});
  loiTheoBuoc.set('COMMIT', new Error(marker));
  kiemLoi(await goi(bodyMoCa), 500, 'INTERNAL');
  kiemThuTu([...cacBuocInsert, 'COMMIT', 'ROLLBACK', 'release']);
  assert.deepEqual(caDaCommit, []);
  assert.equal(errorLog.mock.callCount(), 0);
});

test('Commit · Chưa gửi HTTP khi COMMIT còn chờ', async t => {
  let baoCommit;
  const denCommit = new Promise(resolve => { baoCommit = resolve; });
  let tiepTucCommit;
  const doiCommit = new Promise(resolve => { tiepTucCommit = resolve; });
  choCommit = () => { baoCommit('commit'); return doiCommit; };
  const originalEnd = ServerResponse.prototype.end;
  const ketThucHttp = t.mock.method(ServerResponse.prototype, 'end', function (...args) {
    return originalEnd.apply(this, args);
  });

  const r = goi(bodyMoCa);
  try {
    assert.equal(await Promise.race([denCommit, r.then(() => 'http')]), 'commit');
    kiemThuTu([...cacBuocInsert, 'COMMIT']);
    assert.equal(ketThucHttp.mock.callCount(), 0);
    assert.deepEqual(caDaCommit, []);
  } finally {
    tiepTucCommit();
  }
  kiemDaMo(await r, 500000, null);
  assert.equal(ketThucHttp.mock.callCount(), 1);
});
