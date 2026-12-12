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
const dongLuc = '2026-12-12T08:00:00.000Z';
const noteCu = 'Ghi chú đầu ca';
const caMo = {
  id: '21', nguoi_dung_id: '7', chi_nhanh_id: '1', tien_dau_ca: '500000',
  mo_luc: new Date(moLuc), dong_luc: null, trang_thai: 'DANG_MO', ghi_chu: noteCu,
};
const bodyChot = { tien_mat_thuc_te: 780000, tien_ck_thuc_te: 190000 };
const marker = 'chi-tiet-noi-bo-fixture';
const jsonSai = '{"fixture":"' + marker + '",';
const max = Number.MAX_SAFE_INTEGER;

const sqlIsolation = 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED';
const sqlKhoaNguoi = 'SELECT id, vai_tro, bi_khoa, chi_nhanh_id FROM nguoi_dung WHERE id = $1 FOR UPDATE';
const sqlKhoaCa = /^SELECT .* FROM ca_lam WHERE id = \$1 FOR UPDATE$/;
const sqlPending = "SELECT ma_don FROM don_hang WHERE ca_lam_id = $1 AND trang_thai IN ('CHO_PHA', 'DANG_PHA') ORDER BY ma_don";
const khoaNguoi = ['auth', 'connect', 'BEGIN', sqlIsolation, 'userLock'];
const khoaCa = [...khoaNguoi, 'shiftLock'];
const kiemDon = [...khoaCa, 'pending'];
const tongTien = [...kiemDon, 'sum'];
const ghiCa = [...tongTien, 'UPDATE'];

let server, endpoint;
let users, nguoiDuoiKhoa, ca, donHang, suKien, loiTheoBuoc;
let boQuaUpdate, chinhReturning, chinhTong, choCommit;

function don(ma_don, trang_thai, phuong_thuc_tt, thanh_tien, ca_lam_id = 21) {
  return { ma_don, trang_thai, phuong_thuc_tt, thanh_tien, ca_lam_id, tong_tien_hang: thanh_tien + 10000n };
}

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
        let buoc = q;
        if (q === sqlKhoaNguoi) buoc = 'userLock';
        if (sqlKhoaCa.test(q)) buoc = 'shiftLock';
        if (q === sqlPending) buoc = 'pending';
        if (q.startsWith('SELECT COALESCE(sum(thanh_tien)')) buoc = 'sum';
        if (q.startsWith('UPDATE ca_lam ')) buoc = 'UPDATE';
        suKien.push({ buoc, q, args, client });
        if (loiTheoBuoc.has(buoc)) throw loiTheoBuoc.get(buoc);

        if (buoc === 'userLock') return { rows: nguoiDuoiKhoa ? [nguoiDuoiKhoa] : [] };
        if (buoc === 'shiftLock') return { rows: ca && ca.id === String(args[0]) ? [ca] : [] };
        if (buoc === 'pending') {
          const rows = donHang.filter(row => row.ca_lam_id === args[0] && ['CHO_PHA', 'DANG_PHA'].includes(row.trang_thai));
          return { rows: rows.map(row => row.ma_don).sort().map(ma_don => ({ ma_don })) };
        }
        if (buoc === 'sum') {
          // Tinh gia tri fixture. Cac assertion ben ngoai kiem cau SQL duoc gui.
          const rows = donHang.filter(row => row.ca_lam_id === args[0] && row.trang_thai === 'HOAN_TAT');
          const sum = selected => String(selected.reduce((acc, row) => acc + row.thanh_tien, 0n));
          const row = { doanh_thu_ca: sum(rows), tien_mat: sum(rows.filter(r => r.phuong_thuc_tt === 'TIEN_MAT')),
            tien_ck: sum(rows.filter(r => r.phuong_thuc_tt === 'CHUYEN_KHOAN')), ...chinhTong };
          return { rows: [row] };
        }
        if (buoc === 'UPDATE') {
          const [doanhThu, matKyVong, ckThucTe, matThucTe, chenhLech, id, coGhiChu, ghiChu] = args;
          if (boQuaUpdate || String(id) !== ca?.id || ca.trang_thai !== 'DANG_MO') return { rowCount: 0, rows: [] };
          caChuaCommit = { ...ca, trang_thai: 'DA_DONG', dong_luc: new Date(dongLuc),
            doanh_thu_ca: String(doanhThu), tien_mat_ky_vong: String(matKyVong), tien_ck_thuc_te: String(ckThucTe),
            tien_mat_thuc_te: String(matThucTe), tien_chenh_lech: String(chenhLech), ghi_chu: coGhiChu ? ghiChu : ca.ghi_chu };
          return { rowCount: 1, rows: chinhReturning ? chinhReturning(caChuaCommit) : [caChuaCommit] };
        }
        if (q === 'COMMIT') {
          if (choCommit) await choCommit();
          if (caChuaCommit) ca = caChuaCommit;
          caChuaCommit = undefined;
        } else if (q === 'ROLLBACK') {
          caChuaCommit = undefined;
        } else {
          assert.ok(q === 'BEGIN' || q === sqlIsolation, 'Truy vấn ngoài fixture: ' + q);
        }
        return { rows: [] };
      },
      release() { suKien.push({ buoc: 'release', client }); },
    };
    suKien.push({ buoc: 'connect', client });
    return client;
  }
}

// Giu transaction helper cua app va thay driver PostgreSQL. Khong nap cau hinh cua may.
const pgPath = require.resolve('pg');
require.cache[pgPath] = {
  id: pgPath, filename: pgPath, loaded: true, exports: { Pool: PoolMock, types: { setTypeParser() {} } },
};
const dotenvPath = require.resolve('dotenv');
require.cache[dotenvPath] = {
  id: dotenvPath, filename: dotenvPath, loaded: true, exports: { config() {} },
};
const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');

before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  endpoint = 'http://127.0.0.1:' + server.address().port + '/api/ca-lam';
});

beforeEach(() => {
  users = new Map([quanLy, biKhoa, chuChuoi, khach].map(user => [user.id, user]));
  nguoiDuoiKhoa = quanLy;
  ca = { ...caMo };
  donHang = [
    don('DON-TM', 'HOAN_TAT', 'TIEN_MAT', 300000n), don('DON-CK', 'HOAN_TAT', 'CHUYEN_KHOAN', 200000n),
    don('DON-HUY', 'HUY', 'TIEN_MAT', 100000n), don('KHAC-HOAN-TAT', 'HOAN_TAT', 'TIEN_MAT', 800000n, 22),
    don('KHAC-CHO', 'CHO_PHA', 'CHUYEN_KHOAN', 70000n, 22),
  ];
  suKien = [];
  loiTheoBuoc = new Map();
  boQuaUpdate = false;
  chinhReturning = null;
  chinhTong = null;
  choCommit = null;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

async function goi(body, { user = quanLy, id = '21', raw = false, contentType = 'application/json', headers = {}, query = '' } = {}) {
  const token = typeof user === 'string' ? user : user && kyToken(user);
  const requestHeaders = { ...headers };
  if (token) requestHeaders.Authorization = 'Bearer ' + token;
  if (contentType !== null) requestHeaders['Content-Type'] = contentType;
  const payload = body === undefined ? undefined : Buffer.from(raw ? body : JSON.stringify(body));
  const response = await fetch(endpoint + '/' + id + '/chot' + query, {
    method: 'PATCH', headers: requestHeaders, body: payload, signal: AbortSignal.timeout(5000),
  });
  return { status: response.status, body: await response.json() };
}

function kiemLoi(r, status, code, maDon) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), maDon ? ['error', 'ma_don'] : ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
  assert.equal(typeof r.body.error.message, 'string');
  assert.ok(!JSON.stringify(r.body).includes(marker));
  if (maDon) assert.deepEqual(r.body.ma_don, maDon);
}

function kiemThuTu(cacBuoc, caId = 21) {
  assert.deepEqual(suKien.map(({ buoc }) => buoc), cacBuoc);
  const [, ketNoi, ...giaoDich] = suKien;
  if (!ketNoi) return;
  assert.ok(ketNoi.client);
  assert.ok(giaoDich.every(event => event.client === ketNoi.client));
  for (const { buoc, args } of giaoDich) {
    if (buoc === 'userLock') assert.deepEqual(args, [quanLy.id]);
    if (['shiftLock', 'pending', 'sum'].includes(buoc)) assert.deepEqual(args, [caId]);
  }
}

function doiSoat(r, { doanhThu = 500000, matKyVong = 800000, ckKyVong = 200000, mat = 780000,
  ck = 190000, chenh = -20000, tienDauCa = 500000, chiNhanhId = 1, ghiChu = noteCu, guiGhiChu = false } = {}) {
  assert.deepEqual(r, { status: 200, body: {
    id: 21, nguoi_dung_id: quanLy.id, chi_nhanh_id: chiNhanhId, tien_dau_ca: tienDauCa,
    mo_luc: moLuc, dong_luc: dongLuc, trang_thai: 'DA_DONG', ghi_chu: ghiChu,
    doanh_thu_ca: doanhThu, tien_mat_ky_vong: matKyVong, tien_ck_ky_vong: ckKyVong,
    tien_mat_thuc_te: mat, tien_ck_thuc_te: ck, tien_chenh_lech: chenh,
  } });
  kiemThuTu([...ghiCa, 'COMMIT', 'release']);
  assert.deepEqual(suKien.find(e => e.buoc === 'UPDATE').args,
    [doanhThu, matKyVong, ck, mat, chenh, 21, guiGhiChu, guiGhiChu ? ghiChu : null]);
  assert.equal(ca.tien_mat_thuc_te, String(mat));
  assert.equal(ca.tien_ck_thuc_te, String(ck));
  assert.equal(ca.tien_chenh_lech, String(chenh));
  assert.equal(ca.ghi_chu, ghiChu);
  assert.equal(ca.trang_thai, 'DA_DONG');
}

for (const [ten, user, status, code, authCount] of [
  ['thiếu token', null, 401, 'UNAUTHORIZED', 0],
  ['token sai', 'token-fixture-sai', 401, 'UNAUTHORIZED', 0],
  ['token hết hạn', jwt.sign({ sub: 7 }, jwtSecret, { expiresIn: -1 }), 401, 'UNAUTHORIZED', 0],
  ['tài khoản không tồn tại', { ...quanLy, id: 99 }, 401, 'UNAUTHORIZED', 1],
  ['tài khoản bị khóa', biKhoa, 403, 'TAI_KHOAN_BI_KHOA', 1],
  ['KHACH', khach, 403, 'FORBIDDEN', 1], ['CHU_CHUOI', chuChuoi, 403, 'FORBIDDEN', 1],
]) {
  test('Auth trước parser · ' + ten, async t => {
    const errorLog = t.mock.method(console, 'error', () => {});
    kiemLoi(await goi(bodyChot, { user }), status, code);
    kiemLoi(await goi(jsonSai, { user, raw: true }), status, code);
    assert.deepEqual(suKien.map(({ buoc }) => buoc), Array(authCount * 2).fill('auth'));
    assert.equal(errorLog.mock.callCount(), 0);
  });
}

for (const id of ['0', '-1', '1.5', '1e1', 'abc', '%20%32%31', '21%0A', '%2B21', '9007199254740992']) {
  test('Validation · ID không hợp lệ ' + id, async () => {
    kiemLoi(await goi(bodyChot, { id }), 400, 'VALIDATION');
    kiemThuTu(['auth']);
  });
}

for (const [ten, body, options] of [
  ['rỗng', undefined], ['null', null], ['array', [bodyChot]], ['primitive', 42], ['object rỗng', {}],
  ['thiếu tiền mặt', { tien_ck_thuc_te: 0 }], ['thiếu tiền chuyển khoản', { tien_mat_thuc_te: 0 }],
  ['tiền chỉ nằm trong query', {}, { query: '?tien_mat_thuc_te=0&tien_ck_thuc_te=0' }],
  ...['tien_mat_thuc_te', 'tien_ck_thuc_te'].flatMap(key =>
    [-1, 1.5, '10', true, null, [0], {}, max + 1].map(value => [key + ' = ' + JSON.stringify(value), { ...bodyChot, [key]: value }])),
  ...['chi_nhanh_id', 'nguoi_dung_id', 'id', 'trang_thai', 'tien_dau_ca', 'doanh_thu_ca', 'tien_mat_ky_vong',
    'tien_ck_ky_vong', 'tien_chenh_lech', 'mo_luc', 'dong_luc'].map(key => ['trường ngoài whitelist ' + key, { ...bodyChot, [key]: 1 }]),
  ['ghi chú null', { ...bodyChot, ghi_chu: null }], ['ghi chú sai kiểu', { ...bodyChot, ghi_chu: [] }],
  ['ghi chú có NUL', { ...bodyChot, ghi_chu: 'note\u0000fixture' }],
]) {
  test('Validation · ' + ten, async () => {
    kiemLoi(await goi(body, options), 400, 'VALIDATION');
    kiemThuTu(['auth']);
    assert.deepEqual(ca, caMo);
  });
}

for (const [ten, body, options, status] of [
  ['JSON malformed', jsonSai, { raw: true }, 400],
  ['quá lớn', { ...bodyChot, ghi_chu: 'x'.repeat(110000) }, {}, 413],
  ['charset không hỗ trợ', bodyChot, { contentType: 'application/json; charset=iso-8859-1' }, 415],
  ['encoding không hỗ trợ', bodyChot, { headers: { 'Content-Encoding': 'fixture' } }, 415],
  ['thiếu Content-Type', bodyChot, { contentType: null }, 400],
  ['Content-Type text/plain', bodyChot, { contentType: 'text/plain' }, 400],
]) {
  test('Parser · ' + ten, async t => {
    const errorLog = t.mock.method(console, 'error', () => {});
    kiemLoi(await goi(body, options), status, 'VALIDATION');
    kiemThuTu(['auth']);
    assert.equal(errorLog.mock.callCount(), 0);
  });
}

for (const [ten, user, status, code] of [
  ['biến mất', null, 401, 'UNAUTHORIZED'], ['bị khóa', { ...quanLy, bi_khoa: true }, 403, 'TAI_KHOAN_BI_KHOA'],
  ['đổi vai trò', { ...quanLy, vai_tro: 'CHU_CHUOI' }, 403, 'FORBIDDEN'],
  ...[null, 0, -1, max + 1].map(id => ['chi nhánh ' + id, { ...quanLy, chi_nhanh_id: id }, 403, 'FORBIDDEN']),
]) {
  test('Đọc lại tài khoản dưới khóa · ' + ten, async () => {
    nguoiDuoiKhoa = user;
    kiemLoi(await goi(bodyChot), status, code);
    kiemThuTu([...khoaNguoi, 'ROLLBACK', 'release']);
    assert.deepEqual(ca, caMo);
  });
}

test('Phạm vi · Điều chuyển sau auth làm ca chi nhánh cũ nằm ngoài quyền', async () => {
  nguoiDuoiKhoa = { ...quanLy, chi_nhanh_id: 2 };
  kiemLoi(await goi(bodyChot), 403, 'FORBIDDEN');
  kiemThuTu([...khoaCa, 'ROLLBACK', 'release']);
  assert.deepEqual(ca, caMo);
});

test('Phạm vi · JWT cũ được đánh giá bằng dòng DB mới đã khóa', async () => {
  const tokenCu = kyToken(quanLy);
  nguoiDuoiKhoa = { ...quanLy, chi_nhanh_id: 2 };
  users.set(quanLy.id, nguoiDuoiKhoa);
  ca.chi_nhanh_id = '2';
  doiSoat(await goi(bodyChot, { user: tokenCu }), { chiNhanhId: 2 });
});

for (const [ten, fields] of [
  ['khác chi nhánh', { chi_nhanh_id: '2', nguoi_dung_id: '11' }],
  ['cùng chi nhánh, khác người mở', { nguoi_dung_id: '11' }],
  ['cùng người mở, khác chi nhánh', { chi_nhanh_id: '2' }],
  ['ca đã đóng ngoài quyền', { nguoi_dung_id: '11', trang_thai: 'DA_DONG', dong_luc: new Date(dongLuc) }],
  ['ca ngoài quyền có đơn chờ', { chi_nhanh_id: '2' }],
]) {
  test('Phạm vi · ' + ten, async () => {
    ca = { ...ca, ...fields };
    const truoc = ca;
    if (ten.endsWith('đơn chờ')) donHang.push(don('NGOAI-QUYEN', 'CHO_PHA', 'TIEN_MAT', 500n));
    kiemLoi(await goi(bodyChot), 403, 'FORBIDDEN');
    kiemThuTu([...khoaCa, 'ROLLBACK', 'release']);
    assert.deepEqual(ca, truoc);
  });
}

test('Phạm vi · Ca không tồn tại, ID lớn nhất vẫn qua validation', async () => {
  kiemLoi(await goi(bodyChot, { id: String(max) }), 404, 'NOT_FOUND');
  kiemThuTu([...khoaCa, 'ROLLBACK', 'release'], max);
});

test('Phạm vi · Ca tại chi nhánh tạm nghỉ vẫn chốt được', async () => {
  ca.dang_hoat_dong = false;
  doiSoat(await goi(bodyChot));
  assert.equal(ca.dang_hoat_dong, false);
});

test('Trạng thái · Chốt lặp trả 409 và giữ nguyên snapshot', async () => {
  doiSoat(await goi(bodyChot));
  const snapshot = structuredClone(ca);
  suKien = [];
  kiemLoi(await goi({ tien_mat_thuc_te: 0, tien_ck_thuc_te: 0, ghi_chu: 'khac' }), 409, 'CA_DA_DONG');
  kiemThuTu([...khoaCa, 'ROLLBACK', 'release']);
  assert.deepEqual(ca, snapshot);
});

for (const [ten, rows] of [
  ['CHO_PHA', [don('DON-001', 'CHO_PHA', 'TIEN_MAT', 100n)]],
  ['DANG_PHA', [don('DON-002', 'DANG_PHA', 'CHUYEN_KHOAN', 100n)]],
  ['cả hai theo thứ tự mã đơn', [don('DON-002', 'DANG_PHA', 'TIEN_MAT', 100n), don('DON-001', 'CHO_PHA', 'TIEN_MAT', 100n)]],
]) {
  test('Pending · ' + ten, async () => {
    donHang.push(...rows);
    kiemLoi(await goi(bodyChot), 409, 'CON_DON_CHUA_KET_THUC', rows.map(r => r.ma_don).sort());
    kiemThuTu([...kiemDon, 'ROLLBACK', 'release']);
    assert.deepEqual(ca, caMo);
  });
}

test('Trạng thái · UPDATE 0 dòng vẫn trả CA_DA_DONG', async () => {
  boQuaUpdate = true;
  kiemLoi(await goi(bodyChot), 409, 'CA_DA_DONG');
  kiemThuTu([...ghiCa, 'ROLLBACK', 'release']);
  assert.deepEqual(ca, caMo);
});

test('Đối soát · Ví dụ acceptance, đúng 14 trường và ghi chú trim', async () => {
  const ghiChu = "Đối soát quầy O'Brien";
  doiSoat(await goi({ ...bodyChot, ghi_chu: '  ' + ghiChu + '\t' }), { ghiChu, guiGhiChu: true });
  const [{ q: lock }, { q: sum }, { q: update }] = ['shiftLock', 'sum', 'UPDATE'].map(buoc => suKien.find(e => e.buoc === buoc));
  assert.match(lock, /chi_nhanh_id::text AS chi_nhanh_id, nguoi_dung_id::text AS nguoi_dung_id, tien_dau_ca::text AS tien_dau_ca/);
  assert.match(sum, /COALESCE\(sum\(thanh_tien\) FILTER \(WHERE phuong_thuc_tt='TIEN_MAT'\), 0\)::text AS tien_mat/);
  assert.match(sum, /COALESCE\(sum\(thanh_tien\) FILTER \(WHERE phuong_thuc_tt='CHUYEN_KHOAN'\), 0\)::text AS tien_ck/);
  assert.match(sum, /COALESCE\(sum\(thanh_tien\), 0\)::text AS doanh_thu_ca FROM don_hang WHERE ca_lam_id=\$1 AND trang_thai='HOAN_TAT'$/);
  assert.doesNotMatch(sum, /tong_tien_hang/);
  assert.match(update, /^UPDATE ca_lam SET trang_thai='DA_DONG', dong_luc=now\(\), doanh_thu_ca=\$1, tien_mat_ky_vong=\$2, tien_ck_thuc_te=\$3, tien_mat_thuc_te=\$4, tien_chenh_lech=\$5, ghi_chu=CASE WHEN \$7::boolean THEN \$8::text ELSE ghi_chu END WHERE id=\$6 AND trang_thai='DANG_MO' RETURNING /);
  assert.doesNotMatch(update, /O'Brien/);
  for (const field of ['id', 'chi_nhanh_id', 'nguoi_dung_id', 'tien_dau_ca', 'doanh_thu_ca',
    'tien_mat_ky_vong', 'tien_ck_thuc_te', 'tien_mat_thuc_te', 'tien_chenh_lech']) {
    assert.ok(update.includes(field + '::text AS ' + field));
  }
});

test('Đối soát · Chênh lệch dương và bỏ ghi chú giữ giá trị cũ', async () => {
  doiSoat(await goi({ ...bodyChot, tien_mat_thuc_te: 820000 }), { mat: 820000, chenh: 20000 });
});

test('Đối soát · Chênh lệch 0, ghi chú chỉ whitespace thì lưu NULL', async () => {
  doiSoat(await goi({ ...bodyChot, tien_mat_thuc_te: 800000, ghi_chu: ' \n\t ' }),
    { mat: 800000, chenh: 0, ghiChu: null, guiGhiChu: true });
});

test('Đối soát · Chỉ có đơn tiền mặt và tiền đầu ca bằng 0', async () => {
  ca.tien_dau_ca = '0';
  donHang = [don('DON-TM', 'HOAN_TAT', 'TIEN_MAT', 300000n)];
  doiSoat(await goi({ tien_mat_thuc_te: 0, tien_ck_thuc_te: 0 }, { id: '0021' }),
    { tienDauCa: 0, doanhThu: 300000, matKyVong: 300000, ckKyVong: 0, mat: 0, ck: 0, chenh: -300000 });
});

test('Đối soát · Chỉ có đơn chuyển khoản và tiền mặt kỳ vọng bằng tiền đầu ca', async () => {
  donHang = [don('DON-CK', 'HOAN_TAT', 'CHUYEN_KHOAN', 200000n)];
  doiSoat(await goi(bodyChot), { doanhThu: 200000, matKyVong: 500000, chenh: 280000 });
});

for (const [ten, rows] of [['không có đơn', []], ['chỉ có đơn hủy', [don('DON-HUY', 'HUY', 'TIEN_MAT', 100000n)]]]) {
  test('Đối soát · ' + ten + ', hai khoản thực nhập bằng 0', async () => {
    donHang = rows;
    doiSoat(await goi({ tien_mat_thuc_te: 0, tien_ck_thuc_te: 0 }),
      { doanhThu: 0, matKyVong: 500000, ckKyVong: 0, mat: 0, ck: 0, chenh: -500000 });
  });
}

test('Số nguyên · Hai khoản thực nhập cùng MAX_SAFE_INTEGER', async () => {
  doiSoat(await goi({ tien_mat_thuc_te: max, tien_ck_thuc_te: max }), { mat: max, ck: max, chenh: max - 800000 });
});

test('Số nguyên · Tiền mặt kỳ vọng MAX_SAFE_INTEGER và chênh lệch âm sát biên', async () => {
  const matTuDon = max - 500000;
  donHang = [don('DON-TM', 'HOAN_TAT', 'TIEN_MAT', BigInt(matTuDon))];
  doiSoat(await goi({ tien_mat_thuc_te: 0, tien_ck_thuc_te: 0 }),
    { doanhThu: matTuDon, matKyVong: max, ckKyVong: 0, mat: 0, ck: 0, chenh: -max });
});

test('Số nguyên · Tiền mặt kỳ vọng vượt miền dù từng thành phần hợp lệ', async () => {
  donHang = [don('DON-TM', 'HOAN_TAT', 'TIEN_MAT', BigInt(max))];
  kiemLoi(await goi(bodyChot), 500, 'INTERNAL');
  kiemThuTu([...tongTien, 'ROLLBACK', 'release']);
  assert.deepEqual(ca, caMo);
});

test('Số nguyên · Tiền đầu ca đã lưu vượt miền', async () => {
  ca.tien_dau_ca = '9007199254740993';
  kiemLoi(await goi(bodyChot), 500, 'INTERNAL');
  kiemThuTu([...kiemDon, 'ROLLBACK', 'release']);
  assert.equal(ca.trang_thai, 'DANG_MO');
});

for (const [key, value] of [
  ['doanh_thu_ca', '9007199254740993'], ['tien_ck', '9007199254740993'], ['tien_mat', '9007199254740993'],
  ['tien_mat', '200000.5'], ['doanh_thu_ca', '500001'],
]) {
  test('Số nguyên · Tổng không hợp lệ ' + key + ' = ' + value, async () => {
    chinhTong = { [key]: value };
    kiemLoi(await goi(bodyChot), 500, 'INTERNAL');
    kiemThuTu([...tongTien, 'ROLLBACK', 'release']);
    assert.deepEqual(ca, caMo);
  });
}

for (const [ten, returning] of [
  ['thiếu dòng', () => []],
  ['số tiền vượt miền', row => [{ ...row, tien_mat_thuc_te: '9007199254740993' }]],
  ['chênh lệch âm vượt miền', row => [{ ...row, tien_chenh_lech: '-9007199254740993' }]],
  ['snapshot bất nhất', row => [{ ...row, tien_mat_ky_vong: '800001' }]],
  ['trả sai người mở', row => [{ ...row, nguoi_dung_id: '99' }]],
  ['thời điểm đóng lỗi', row => [{ ...row, dong_luc: new Date(NaN) }]],
  ['thời điểm mở bị đổi', row => [{ ...row, mo_luc: new Date(dongLuc) }]],
  ['không có ghi chú đã lưu', row => [{ ...row, ghi_chu: undefined }]],
]) {
  test('Rollback DTO · ' + ten, async () => {
    chinhReturning = returning;
    kiemLoi(await goi({ ...bodyChot, ghi_chu: 'khac' }), 500, 'INTERNAL');
    kiemThuTu([...ghiCa, 'ROLLBACK', 'release']);
    assert.deepEqual(ca, caMo);
  });
}

for (const [buoc, steps] of [
  ['userLock', khoaNguoi], ['shiftLock', khoaCa], ['pending', kiemDon], ['sum', tongTien], ['UPDATE', ghiCa],
  ['COMMIT', [...ghiCa, 'COMMIT']],
]) {
  test('Rollback · Lỗi ở ' + buoc, async t => {
    const errorLog = t.mock.method(console, 'error', () => {});
    loiTheoBuoc.set(buoc, new Error(marker));
    kiemLoi(await goi({ ...bodyChot, ghi_chu: 'khac' }), 500, 'INTERNAL');
    kiemThuTu([...steps, 'ROLLBACK', 'release']);
    assert.deepEqual(ca, caMo);
    assert.equal(errorLog.mock.callCount(), 0);
  });
}

test('Commit · Không gửi response khi COMMIT còn chờ', async t => {
  let baoCommit, tiepTucCommit;
  const denCommit = new Promise(resolve => { baoCommit = resolve; });
  const doiCommit = new Promise(resolve => { tiepTucCommit = resolve; });
  choCommit = () => { baoCommit('commit'); return doiCommit; };
  const originalEnd = ServerResponse.prototype.end;
  const ketThucHttp = t.mock.method(ServerResponse.prototype, 'end', function (...args) {
    return originalEnd.apply(this, args);
  });

  const r = goi(bodyChot);
  try {
    assert.equal(await Promise.race([denCommit, r.then(() => 'http')]), 'commit');
    kiemThuTu([...ghiCa, 'COMMIT']);
    assert.equal(ketThucHttp.mock.callCount(), 0);
    assert.deepEqual(ca, caMo);
  } finally {
    tiepTucCommit();
  }
  doiSoat(await r);
  assert.equal(ketThucHttp.mock.callCount(), 1);
});
