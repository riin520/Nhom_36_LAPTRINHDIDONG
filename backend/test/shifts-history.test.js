const { test, before, beforeEach, afterEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');

const secret = randomBytes(32).toString('hex');
process.env.JWT_SECRET = secret;
delete process.env.JWT_EXPIRES_IN;

const chuChuoi = { id: 1, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null };
const quanLy = { id: 7, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 };
const khach = { id: 8, vai_tro: 'KHACH', chi_nhanh_id: null };
const biKhoa = { id: 9, vai_tro: 'QUAN_LY', chi_nhanh_id: 1, bi_khoa: true };
const max = Number.MAX_SAFE_INTEGER;
const mocMo = '2026-12-12T08:00:00.000Z';
const mocCaCu = '2026-12-12T00:00:00.000Z';
const caDong = {
  id: '20', chi_nhanh_id: '1', nguoi_dung_id: '7', tien_dau_ca: '500000',
  mo_luc: mocCaCu, dong_luc: mocMo, trang_thai: 'DA_DONG', ghi_chu: 'Ghi chú cũ của ca',
  doanh_thu_ca: '500000', tien_mat_ky_vong: '800000', tien_mat_thuc_te: '780000',
  tien_ck_thuc_te: '190000', tien_chenh_lech: '-20000',
};
const caMo = {
  ...caDong, id: '21', nguoi_dung_id: '11', mo_luc: mocMo, dong_luc: null,
  trang_thai: 'DANG_MO', ghi_chu: null,
};
const caChiNhanhTamNghi = { ...caDong, id: '30', chi_nhanh_id: '2', dang_hoat_dong: false };
const danhSachSql = /^WITH ca_phu_hop AS \( SELECT .* FROM ca_lam c(?: WHERE (.*?))? ORDER BY c\.mo_luc DESC, c\.id DESC LIMIT 200 \) SELECT /;
const cotDto = ['id', 'chi_nhanh_id', 'nguoi_dung_id', 'tien_dau_ca', 'mo_luc', 'dong_luc', 'trang_thai',
  'ghi_chu', 'doanh_thu_ca', 'tien_mat_ky_vong', 'tien_ck_ky_vong', 'tien_mat_thuc_te', 'tien_ck_thuc_te', 'tien_chenh_lech'].sort();

let users, caLam, donHang, truyVanAuth, truyVanLichSu, thaoTacCam;
let duLieuTraVe, server, endpoint;

function don(ca_lam_id, trang_thai, phuong_thuc_tt, thanh_tien) {
  return { ca_lam_id, trang_thai, phuong_thuc_tt, thanh_tien };
}

function tong(rows) {
  return rows.reduce((acc, row) => acc + row.thanh_tien, 0n);
}

async function query(sql, args = []) {
  const q = sql.replace(/\s+/g, ' ').trim();
  if (q.includes('FROM nguoi_dung WHERE id = $1')) {
    truyVanAuth.push(args);
    const user = users.get(args[0]);
    return { rows: user ? [user] : [] };
  }
  truyVanLichSu.push({ q, args });
  const match = q.match(danhSachSql);
  if (!match) throw new Error('Fixture: SQL lich su khong hop le');
  const dk = match[1] || '';
  const chiNhanh = dk.match(/c\.chi_nhanh_id = \$(\d+)/);
  const trangThai = dk.match(/c\.trang_thai = \$(\d+)/);
  const tu = dk.match(/c\.mo_luc >= \(\$(\d+)::date::timestamp AT TIME ZONE 'Asia\/Ho_Chi_Minh'\)/);
  const den = dk.match(/c\.mo_luc < \(\(\$(\d+)::date \+ 1\)::timestamp AT TIME ZONE 'Asia\/Ho_Chi_Minh'\)/);
  const giaTri = loc => loc && args[Number(loc[1]) - 1];
  // Mo phong fixture ngay hien dai o Viet Nam. Kiem tra SQL rieng, khong chay SQL.
  const dauNgay = day => Date.parse(day + 'T00:00:00+07:00');
  const rows = caLam.filter(row => (!chiNhanh || row.chi_nhanh_id === String(giaTri(chiNhanh))) &&
    (!trangThai || row.trang_thai === giaTri(trangThai)) &&
    (!tu || Date.parse(row.mo_luc) >= dauNgay(giaTri(tu))) &&
    (!den || Date.parse(row.mo_luc) < dauNgay(giaTri(den)) + 86400000));
  rows.sort((a, b) => Date.parse(b.mo_luc) - Date.parse(a.mo_luc) || (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
  return { rows: rows.slice(0, 200).map(ca => {
    if (ca.trang_thai !== 'DANG_MO') return { ...ca, ...duLieuTraVe.get(ca.id) };
    const hoanTat = donHang.filter(row => String(row.ca_lam_id) === ca.id && row.trang_thai === 'HOAN_TAT');
    const mat = tong(hoanTat.filter(row => row.phuong_thuc_tt === 'TIEN_MAT'));
    const ck = tong(hoanTat.filter(row => row.phuong_thuc_tt === 'CHUYEN_KHOAN'));
    return {
      ...ca, doanh_thu_tam_tinh: String(tong(hoanTat)),
      tien_mat_ky_vong_tam_tinh: String(BigInt(ca.tien_dau_ca) + mat), tien_ck_tam_tinh: String(ck),
      ...duLieuTraVe.get(ca.id),
    };
  }) };
}

function cam(ten) {
  return () => {
    thaoTacCam.push(ten);
    throw new Error('Fixture: thao tac khong danh cho lich su');
  };
}

const dbPath = require.resolve('../src/db');
require.cache[dbPath] = {
  id: dbPath, filename: dbPath, loaded: true,
  exports: { truyVan: query, pool: { query: cam('pool.query'), connect: cam('pool.connect') }, trongGiaoDich: cam('trongGiaoDich') },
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
  users = new Map([chuChuoi, quanLy, khach, biKhoa].map(user => [user.id, user]));
  caLam = [{ ...caDong }, { ...caMo }, { ...caChiNhanhTamNghi }];
  donHang = [
    don(21, 'HOAN_TAT', 'TIEN_MAT', 300000n), don(21, 'HOAN_TAT', 'CHUYEN_KHOAN', 200000n),
    don(21, 'HUY', 'TIEN_MAT', 100000n), don(21, 'CHO_PHA', 'TIEN_MAT', 75000n),
    don(21, 'DANG_PHA', 'CHUYEN_KHOAN', 80000n), don(20, 'HOAN_TAT', 'CHUYEN_KHOAN', 900000n),
  ];
  truyVanAuth = [];
  truyVanLichSu = [];
  thaoTacCam = [];
  duLieuTraVe = new Map();
});

afterEach(() => {
  assert.deepEqual(thaoTacCam, []);
  for (const { q } of truyVanLichSu) assert.doesNotMatch(q, /\b(?:INSERT|UPDATE|DELETE|BEGIN|COMMIT|ROLLBACK)\b/i);
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

async function goi(user = chuChuoi, queryString = '') {
  const token = typeof user === 'string' ? user : user && kyToken(user);
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  const r = await fetch(endpoint + queryString, { headers, signal: AbortSignal.timeout(5000) });
  return { status: r.status, body: await r.json() };
}

function kiemLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
  assert.equal(typeof r.body.error.message, 'string');
}

function kiemTruyVan(args, phamVi = '') {
  assert.equal(truyVanLichSu.length, 1);
  const [{ q, args: params }] = truyVanLichSu;
  assert.deepEqual(params, args);
  const match = q.match(danhSachSql);
  assert.ok(match);
  assert.equal(match[1] || '', phamVi);
  assert.match(q, /ORDER BY c\.mo_luc DESC, c\.id DESC$/);
  assert.doesNotMatch(q, /dang_hoat_dong|\bJOIN chi_nhanh\b|mo_luc <=|dong_luc\s*(?:<|>)/i);
  assert.deepEqual([...q.matchAll(/\$(\d+)/g)].map(m => +m[1]), args.map((_, i) => i + 1));
  return q;
}

function kiemMang(r, ids) {
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body));
  assert.deepEqual(r.body.map(row => row.id), ids);
  for (const row of r.body) assert.deepEqual(Object.keys(row).sort(), cotDto);
  return r.body;
}

for (const [ten, user, status, code, authArgs] of [
  ['thiếu token', null, 401, 'UNAUTHORIZED', []],
  ['token sai', 'token-khong-hop-le', 401, 'UNAUTHORIZED', []],
  ['token hết hạn', jwt.sign({ sub: 7 }, secret, { expiresIn: -1 }), 401, 'UNAUTHORIZED', []],
  ['tài khoản không tồn tại', { ...quanLy, id: 99 }, 401, 'UNAUTHORIZED', [[99]]],
  ['tài khoản bị khóa', biKhoa, 403, 'TAI_KHOAN_BI_KHOA', [[biKhoa.id]]],
  ['KHACH', khach, 403, 'FORBIDDEN', [[khach.id]]],
]) {
  test('Auth · ' + ten, async () => {
    kiemLoi(await goi(user), status, code);
    assert.deepEqual(truyVanAuth, authArgs);
    assert.deepEqual(truyVanLichSu, []);
  });
}

for (const [ten, qs, ids, args, cond] of [
  ['chủ chuỗi đọc toàn chuỗi', '', [21, 30, 20], [], ''],
  ['chủ chuỗi lọc CN1', '?chi_nhanh_id=1', [21, 20], [1], 'c.chi_nhanh_id = $1'],
  ['chủ chuỗi lọc CN2 đang tạm nghỉ', '?chi_nhanh_id=2', [30], [2], 'c.chi_nhanh_id = $1'],
  ['chủ chuỗi lọc chi nhánh không có ca', '?chi_nhanh_id=3', [], [3], 'c.chi_nhanh_id = $1'],
  ['chủ chuỗi lọc ID hợp lệ không tồn tại', '?chi_nhanh_id=' + max, [], [max], 'c.chi_nhanh_id = $1'],
]) {
  test('Phạm vi · ' + ten, async () => {
    kiemMang(await goi(chuChuoi, qs), ids);
    kiemTruyVan(args, cond);
  });
}

test('Phạm vi · Quản lý đọc cả ca của người khác trong chi nhánh', async () => {
  const rows = kiemMang(await goi(quanLy), [21, 20]);
  assert.equal(rows[0].nguoi_dung_id, 11);
  kiemTruyVan([1], 'c.chi_nhanh_id = $1');
});

test('Phạm vi · Quản lý gửi đúng chi nhánh', async () => {
  kiemMang(await goi(quanLy, '?chi_nhanh_id=1'), [21, 20]);
  kiemTruyVan([1], 'c.chi_nhanh_id = $1');
});

test('Phạm vi · Quản lý gửi ID chi nhánh khác', async () => {
  kiemLoi(await goi(quanLy, '?chi_nhanh_id=2'), 403, 'FORBIDDEN');
  assert.deepEqual(truyVanLichSu, []);
});

test('Phạm vi · JWT cũ dùng chi nhánh DB, không đọc được ca chi nhánh cũ', async () => {
  const tokenCu = kyToken(quanLy);
  users.set(quanLy.id, { ...quanLy, chi_nhanh_id: 2 });
  kiemMang(await goi(tokenCu), [30]);
  kiemLoi(await goi(tokenCu, '?chi_nhanh_id=1'), 403, 'FORBIDDEN');
  kiemTruyVan([2], 'c.chi_nhanh_id = $1');
});

for (const id of [null, 0, -1, max + 1, undefined]) {
  test('Phạm vi · Quản lý có chi nhánh không hợp lệ ' + id, async () => {
    users.set(quanLy.id, { ...quanLy, chi_nhanh_id: id });
    kiemLoi(await goi(quanLy), 403, 'FORBIDDEN');
    kiemLoi(await goi(quanLy, '?chi_nhanh_id=1'), 403, 'FORBIDDEN');
    assert.deepEqual(truyVanLichSu, []);
  });
}

for (const suffix of ['=0', '=-1', '=', '=1.5', '=1e0', '=%201', '=abc', '=9007199254740993',
  '=1&chi_nhanh_id=1', '%5B%5D=1', '%5Bid%5D=1']) {
  test('Validation chi nhánh · ' + suffix, async () => {
    for (const user of [chuChuoi, quanLy]) kiemLoi(await goi(user, '?chi_nhanh_id' + suffix), 400, 'VALIDATION');
    assert.deepEqual(truyVanLichSu, []);
  });
}

for (const suffix of ['=', '=HUY', '=dang_mo', '=DANG_MO%20', '=DANG_MO&trang_thai=DANG_MO', '%5B%5D=DANG_MO', '%5Bval%5D=DA_DONG']) {
  test('Validation trạng thái · ' + suffix, async () => {
    kiemLoi(await goi(chuChuoi, '?trang_thai' + suffix), 400, 'VALIDATION');
    assert.deepEqual(truyVanLichSu, []);
  });
}

const canDau = i => `c.mo_luc >= ($${i}::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`;
const canCuoi = i => `c.mo_luc < (($${i}::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`;

for (const [qs, ids, args, cond] of [
  ['trang_thai=DANG_MO', [21], ['DANG_MO'], 'c.trang_thai = $1'],
  ['trang_thai=DA_DONG', [30, 20], ['DA_DONG'], 'c.trang_thai = $1'],
  ['tu=2026-12-12', [21, 30, 20], ['2026-12-12'], canDau(1)],
  ['den=2026-12-11', [], ['2026-12-11'], canCuoi(1)],
  ['tu=2024-02-29&den=2026-12-12', [21, 30, 20], ['2024-02-29', '2026-12-12'], canDau(1) + ' AND ' + canCuoi(2)],
  ['tu=2000-02-29', [21, 30, 20], ['2000-02-29'], canDau(1)],
  ['chi_nhanh_id=1&trang_thai=DA_DONG', [20], [1, 'DA_DONG'], 'c.chi_nhanh_id = $1 AND c.trang_thai = $2'],
  ['chi_nhanh_id=2&tu=2026-12-12', [30], [2, '2026-12-12'], 'c.chi_nhanh_id = $1 AND ' + canDau(2)],
  ['trang_thai=DANG_MO&den=2026-12-12', [21], ['DANG_MO', '2026-12-12'], 'c.trang_thai = $1 AND ' + canCuoi(2)],
  ['den=2026-12-12&tu=2026-12-12&trang_thai=DA_DONG&chi_nhanh_id=1', [20], [1, 'DA_DONG', '2026-12-12', '2026-12-12'],
    'c.chi_nhanh_id = $1 AND c.trang_thai = $2 AND ' + canDau(3) + ' AND ' + canCuoi(4)],
]) {
  test('Lọc và tham số · ' + qs, async () => {
    kiemMang(await goi(chuChuoi, '?' + qs), ids);
    kiemTruyVan(args, cond);
  });
}

for (const qs of [
  'tu=2026-02-29', 'tu=2026-02-30', 'den=2026-04-31', 'den=1900-02-29', 'tu=2026-13-01',
  'tu=2026-00-01', 'den=2026-01-00', 'tu=2026-1-1', 'tu=0000-01-01', 'den=2026-12-12T00:00:00Z',
  'tu=', 'den=', 'tu=2026-12-12%20', 'tu=2026-12-12&tu=2026-12-12', 'den=2026-12-12&den=2026-12-12',
  'tu%5B%5D=2026-12-12', 'den%5Bval%5D=2026-12-12', 'tu=2026-12-13&den=2026-12-12',
]) {
  test('Validation ngày · ' + qs, async () => {
    kiemLoi(await goi(chuChuoi, '?' + qs), 400, 'VALIDATION');
    assert.deepEqual(truyVanLichSu, []);
  });
}

test('Lọc ngày · Fixture bốn biên theo mo_luc và khoảng nửa mở', async () => {
  const moc = ['2026-12-11T16:59:59.999Z', '2026-12-11T17:00:00.000Z', '2026-12-12T16:59:59.999Z', '2026-12-12T17:00:00.000Z'];
  caLam = moc.map((mo_luc, i) => ({ ...caDong, id: String(i + 1), mo_luc, dong_luc: '2026-12-13T00:00:00.000Z' }));
  kiemMang(await goi(chuChuoi, '?tu=2026-12-12&den=2026-12-12'), [3, 2]);
  kiemTruyVan(['2026-12-12', '2026-12-12'], canDau(1) + ' AND ' + canCuoi(2));
});

test('Giới hạn · SQL lọc trước LIMIT 200, sắp thứ tự theo ID khi trùng mo_luc', async () => {
  caLam = Array.from({ length: 206 }, (_, i) => ({ ...caDong, id: String(i + 1), chi_nhanh_id: i === 205 ? '2' : '1' }));
  const ids = Array.from({ length: 200 }, (_, i) => 205 - i);
  kiemMang(await goi(chuChuoi, '?chi_nhanh_id=1'), ids);
  kiemTruyVan([1], 'c.chi_nhanh_id = $1');
});

test('DTO · Hai trạng thái dùng hai nguồn tiền và GET giữ nguyên fixture', async () => {
  caLam = [{ ...caMo }, { ...caDong }];
  caLam[0].dong_luc = mocMo; // Mo phong gia tri cu con sot, ca mo van phai tra null.
  const truoc = structuredClone({ caLam, donHang });
  const rows = kiemMang(await goi(quanLy), [21, 20]);
  assert.deepEqual(rows, [{
    id: 21, chi_nhanh_id: 1, nguoi_dung_id: 11, tien_dau_ca: 500000,
    mo_luc: mocMo, dong_luc: null, trang_thai: 'DANG_MO', ghi_chu: null,
    doanh_thu_ca: 500000, tien_mat_ky_vong: 800000, tien_ck_ky_vong: 200000,
    tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null,
  }, {
    id: 20, chi_nhanh_id: 1, nguoi_dung_id: 7, tien_dau_ca: 500000,
    mo_luc: mocCaCu, dong_luc: mocMo, trang_thai: 'DA_DONG', ghi_chu: caDong.ghi_chu,
    doanh_thu_ca: 500000, tien_mat_ky_vong: 800000, tien_ck_ky_vong: 200000,
    tien_mat_thuc_te: 780000, tien_ck_thuc_te: 190000, tien_chenh_lech: -20000,
  }]);
  assert.deepEqual({ caLam, donHang }, truoc);

  const q = kiemTruyVan([1], 'c.chi_nhanh_id = $1');
  assert.match(q, /FROM ca_phu_hop c LEFT JOIN LATERAL \( SELECT COALESCE\(sum\(d\.thanh_tien\), 0\) AS doanh_thu,/);
  assert.match(q, /sum\(d\.thanh_tien\) FILTER \(WHERE d\.phuong_thuc_tt = 'TIEN_MAT'\)/);
  assert.match(q, /sum\(d\.thanh_tien\) FILTER \(WHERE d\.phuong_thuc_tt = 'CHUYEN_KHOAN'\)/);
  assert.match(q, /FROM don_hang d WHERE c\.trang_thai = 'DANG_MO' AND d\.ca_lam_id = c\.id AND d\.trang_thai = 'HOAN_TAT' \) s ON c\.trang_thai = 'DANG_MO'/);
  assert.match(q, /\(c\.tien_dau_ca \+ s\.tien_mat\)::text AS tien_mat_ky_vong_tam_tinh/);
  for (const key of ['id', 'chi_nhanh_id', 'nguoi_dung_id', 'tien_dau_ca', 'doanh_thu_ca', 'tien_mat_ky_vong',
    'tien_mat_thuc_te', 'tien_ck_thuc_te', 'tien_chenh_lech']) {
    assert.ok(q.includes('c.' + key + '::text AS ' + key));
  }
  assert.doesNotMatch(q, /COALESCE\(c\.|tong_tien_hang/);
});

test('DTO · Timestamp kiểu Date từ pg trả ISO-8601 UTC', async () => {
  caLam = [{ ...caDong, mo_luc: new Date(mocCaCu), dong_luc: new Date(mocMo) }];
  const [ca] = kiemMang(await goi(chuChuoi), [20]);
  assert.equal(ca.mo_luc, mocCaCu);
  assert.equal(ca.dong_luc, mocMo);
  kiemTruyVan([]);
});

for (const [ten, rows, doanhThu, matKyVong, ckKyVong] of [
  ['không có đơn', [], 0, 500000, 0],
  ['chỉ tiền mặt', [don(21, 'HOAN_TAT', 'TIEN_MAT', 300000n)], 300000, 800000, 0],
  ['chỉ chuyển khoản', [don(21, 'HOAN_TAT', 'CHUYEN_KHOAN', 200000n)], 200000, 500000, 200000],
  ['chỉ đơn hủy và pending', [don(21, 'HUY', 'TIEN_MAT', 8n), don(21, 'DANG_PHA', 'CHUYEN_KHOAN', 3n)], 0, 500000, 0],
]) {
  test('Ca mở · ' + ten, async () => {
    donHang = rows;
    const [ca] = kiemMang(await goi(chuChuoi, '?trang_thai=DANG_MO'), [21]);
    assert.deepEqual([ca.doanh_thu_ca, ca.tien_mat_ky_vong, ca.tien_ck_ky_vong], [doanhThu, matKyVong, ckKyVong]);
    assert.deepEqual([ca.tien_mat_thuc_te, ca.tien_ck_thuc_te, ca.tien_chenh_lech, ca.dong_luc], [null, null, null, null]);
    kiemTruyVan(['DANG_MO'], 'c.trang_thai = $1');
  });
}

for (const [ten, fields, expected] of [
  ['doanh thu thiếu', { doanh_thu_ca: null }, { doanh_thu_ca: null, tien_ck_ky_vong: null, tien_mat_ky_vong: 800000 }],
  ['mặt kỳ vọng thiếu', { tien_mat_ky_vong: null }, { doanh_thu_ca: 500000, tien_mat_ky_vong: null, tien_ck_ky_vong: null }],
  ['nhiều trường thiếu', { doanh_thu_ca: null, tien_mat_ky_vong: null, tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null },
    { doanh_thu_ca: null, tien_mat_ky_vong: null, tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null, tien_ck_ky_vong: null }],
  ['thực nhập thiếu vẫn suy được CK kỳ vọng', { tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null },
    { tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null, tien_ck_ky_vong: 200000 }],
  ['tiền mặt từ đơn suy ra âm', { tien_mat_ky_vong: '400000', doanh_thu_ca: '300000' },
    { tien_mat_ky_vong: 400000, doanh_thu_ca: 300000, tien_ck_ky_vong: null }],
  ['tiền mặt từ đơn vượt doanh thu', { tien_mat_ky_vong: '900000', doanh_thu_ca: '300000' },
    { tien_mat_ky_vong: 900000, doanh_thu_ca: 300000, tien_ck_ky_vong: null }],
  ['CK kỳ vọng bằng 0', { doanh_thu_ca: '300000' }, { doanh_thu_ca: 300000, tien_ck_ky_vong: 0, tien_ck_thuc_te: 190000 }],
  ['doanh thu và CK bằng 0', { doanh_thu_ca: '0', tien_mat_ky_vong: '500000' },
    { doanh_thu_ca: 0, tien_mat_ky_vong: 500000, tien_ck_ky_vong: 0 }],
  ['ghi chú null, thực nhập và chênh lệch bằng 0', { ghi_chu: null, tien_mat_thuc_te: '0', tien_ck_thuc_te: '0', tien_chenh_lech: '0' },
    { ghi_chu: null, tien_mat_thuc_te: 0, tien_ck_thuc_te: 0, tien_chenh_lech: 0, tien_ck_ky_vong: 200000 }],
  ['chênh lệch dương đã lưu khác phép tính hiện tại', { tien_chenh_lech: '23000' },
    { tien_chenh_lech: 23000, tien_mat_thuc_te: 780000, tien_mat_ky_vong: 800000 }],
  ['chênh lệch âm sát biên', { tien_chenh_lech: String(-max) }, { tien_chenh_lech: -max }],
]) {
  test('Snapshot · ' + ten, async () => {
    caLam = [{ ...caDong, ...fields }];
    const [ca] = kiemMang(await goi(chuChuoi), [20]);
    assert.deepEqual(Object.fromEntries(Object.keys(expected).map(key => [key, ca[key]])), expected);
    kiemTruyVan([]);
  });
}

test('Số nguyên · ID và tiền đầu ca sát biên an toàn', async () => {
  caLam = [{ ...caDong, id: String(max), chi_nhanh_id: String(max), nguoi_dung_id: String(max),
    tien_dau_ca: String(max), doanh_thu_ca: '0', tien_mat_ky_vong: String(max) }];
  const [ca] = kiemMang(await goi(chuChuoi, '?chi_nhanh_id=' + max), [max]);
  assert.deepEqual([ca.chi_nhanh_id, ca.nguoi_dung_id, ca.tien_dau_ca, ca.tien_mat_ky_vong, ca.tien_ck_ky_vong],
    [max, max, max, max, 0]);
  kiemTruyVan([max], 'c.chi_nhanh_id = $1');
});

test('Số nguyên · Tiền mặt kỳ vọng ca mở đúng biên', async () => {
  donHang = [don(21, 'HOAN_TAT', 'TIEN_MAT', BigInt(max) - 500000n)];
  const [ca] = kiemMang(await goi(chuChuoi, '?trang_thai=DANG_MO'), [21]);
  assert.equal(ca.tien_mat_ky_vong, max);
  kiemTruyVan(['DANG_MO'], 'c.trang_thai = $1');
});

test('Số nguyên · Tổng chính xác vượt biên không serialize ca mở', async () => {
  donHang = [don(21, 'HOAN_TAT', 'TIEN_MAT', BigInt(max))];
  kiemLoi(await goi(chuChuoi, '?trang_thai=DANG_MO'), 500, 'INTERNAL');
  kiemTruyVan(['DANG_MO'], 'c.trang_thai = $1');
});

const vuotBien = '9007199254740993';
for (const [id, key, value] of [
  ['20', 'id', vuotBien], ['20', 'id', '0'], ['20', 'chi_nhanh_id', vuotBien], ['20', 'nguoi_dung_id', 'abc'],
  ['20', 'nguoi_dung_id', '0'], ['21', 'tien_dau_ca', vuotBien], ['20', 'tien_dau_ca', null],
  ['21', 'doanh_thu_tam_tinh', vuotBien], ['21', 'tien_ck_tam_tinh', vuotBien],
  ['20', 'doanh_thu_ca', vuotBien], ['20', 'tien_mat_ky_vong', '-1'], ['20', 'tien_ck_thuc_te', '20.5'],
  ['20', 'tien_mat_thuc_te', vuotBien], ['20', 'tien_chenh_lech', '-' + vuotBien],
]) {
  test('Số nguyên · Một dòng lỗi làm cả request lỗi: ' + key + ' = ' + value, async () => {
    duLieuTraVe.set(id, { [key]: value });
    kiemLoi(await goi(chuChuoi), 500, 'INTERNAL');
    kiemTruyVan([]);
  });
}
