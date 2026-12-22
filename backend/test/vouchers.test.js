const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'n36_voucher_test_only_secret_32_chars';
delete process.env.JWT_EXPIRES_IN;

const cauHinhMau = {
  loai_giam: 'PHAN_TRAM',
  gia_tri: 10,
  don_toi_thieu: 0,
  giam_toi_da: null,
  tu_luc: '2000-01-01T00:00:00.000Z',
  den_luc: '2099-01-01T00:00:00.000Z',
  so_luot_toi_da: 10,
  chi_nhanh_id: null,
};
const nguoiDung = [
  { id: 1, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null },
  { id: 2, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 },
  { id: 3, vai_tro: 'KHACH', chi_nhanh_id: null },
  { id: 4, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null, bi_khoa: true },
];
const chuChuoi = nguoiDung[0];
let khoMa;
let truyVanMa;
let idTiepTheo;
let server;
let url;

function dongMa(id, ma, boSung = {}) {
  const row = { id, ma, ...cauHinhMau, da_dung: 0, dang_bat: true, tao_luc: cauHinhMau.tu_luc, ...boSung };
  return { ...row, pham_vi: row.chi_nhanh_id === null ? 'TOAN_CHUOI' : 'CHI_NHANH',
    chi_nhanh_ids: row.chi_nhanh_id === null ? [] : [row.chi_nhanh_id] };
}

function cauHinhTuThamSo(thamSo) {
  const cot = Object.keys(cauHinhMau);
  return Object.fromEntries(cot.map((ten, i) => [
    ten, ['tu_luc', 'den_luc'].includes(ten) ? new Date(thamSo[i]).toISOString() : thamSo[i],
  ]));
}

function kiemTraFk(cauHinh) {
  // CN2 là chi nhánh đã tồn tại, kể cả khi đang tạm nghỉ.
  if (![null, 1, 2].includes(cauHinh.chi_nhanh_id)) {
    throw Object.assign(new Error('fixture FK'), {
      code: '23503', constraint: 'fk_ma_giam_gia_chi_nhanh',
    });
  }
}

async function query(sql, args = [], giaoDich) {
  const q = sql.replace(/\s+/g, ' ').trim();
  if (q.includes('FROM nguoi_dung')) return { rows: nguoiDung.filter((u) => u.id === args[0]) };
  if (q.includes('FROM ban b')) return { rows: [{ id: 1, chi_nhanh_id: 1, dang_dung: true, dang_hoat_dong: true }] };
  if (q.includes('FROM mon m')) return { rows: [{ id: 1, ten: 'Ca phe', dang_ban: true, gia_co_ban: 50000, het_hang: false }] };
  if (/FROM mon_(tuy_chon|topping)\b/.test(q)) return { rows: [] };
  truyVanMa.push({ q, args });

  const [id] = args;
  if (q.endsWith('ORDER BY id DESC') && q.includes('FROM ma_giam_gia WHERE')) {
    return { rows: Array.from(khoMa.values()).filter(row => id === null || row.chi_nhanh_id === null || row.chi_nhanh_id === id).sort((a, b) => b.id - a.id) };
  }
  if (q.endsWith('FROM ma_giam_gia WHERE ma = $1')) {
    return { rows: Array.from(khoMa.values()).filter((row) => row.ma === args[0]) };
  }
  if (q.startsWith('INSERT INTO ma_giam_gia ')) {
    assert.match(q, /^INSERT INTO ma_giam_gia \(ma, loai_giam, gia_tri, don_toi_thieu, giam_toi_da, tu_luc, den_luc, so_luot_toi_da, chi_nhanh_id, dang_bat\) VALUES \(\$1, \$2, \$3, \$4, \$5, \$6, \$7, \$8, \$9, \$10\) RETURNING \*$/);
    const [ma, ...thamSo] = args;
    if (Array.from(khoMa.values()).some((row) => row.ma === ma)) {
      throw Object.assign(new Error('fixture UNIQUE'), { code: '23505', constraint: 'uq_ma_giam_gia_ma' });
    }
    const cauHinh = cauHinhTuThamSo(thamSo);
    kiemTraFk(cauHinh);
    const row = dongMa(idTiepTheo++, ma, { ...cauHinh, dang_bat: args[9] });
    khoMa.set(row.id, row);
    return { rows: [row] };
  }
  if (q === 'SELECT da_dung FROM ma_giam_gia WHERE id = $1 FOR UPDATE') {
    assert.ok(giaoDich);
    giaoDich.idDaKhoa = id;
    return { rows: khoMa.has(id) ? [{ da_dung: khoMa.get(id).da_dung }] : [] };
  }
  if (q.startsWith('SELECT dang_bat AND clock_timestamp()')) {
    const row = khoMa.get(id);
    const now = new Date().toISOString();
    assert.equal(giaoDich?.idDaKhoa, id);
    return { rows: [{ dang_ap_dung: row.dang_bat && now >= row.tu_luc &&
      now <= row.den_luc && row.da_dung < row.so_luot_toi_da, chi_nhanh_bo_sung: [] }] };
  }
  if (q.startsWith('SELECT ma_giam_gia.*,') && q.endsWith('WHERE id = $1')) {
    return { rows: khoMa.has(id) ? [khoMa.get(id)] : [] };
  }
  if (q.startsWith('UPDATE ma_giam_gia SET loai_giam')) {
    assert.equal(giaoDich?.idDaKhoa, id);
    assert.match(q, /^UPDATE ma_giam_gia SET loai_giam = \$2, gia_tri = \$3, don_toi_thieu = \$4, giam_toi_da = \$5, tu_luc = \$6, den_luc = \$7, so_luot_toi_da = \$8, chi_nhanh_id = \$9, phien_ban_cau_hinh = phien_ban_cau_hinh \+ 1 WHERE id = \$1 RETURNING \*$/);
    const cauHinh = cauHinhTuThamSo(args.slice(1));
    kiemTraFk(cauHinh);
    const cu = khoMa.get(id);
    const row = dongMa(id, cu.ma, { ...cu, ...cauHinh });
    khoMa.set(id, row);
    return { rows: [row] };
  }
  if (q.startsWith('UPDATE ma_giam_gia SET dang_bat = $2,')) {
    if (!khoMa.has(id)) return { rows: [] };
    const row = { ...khoMa.get(id), dang_bat: args[1] };
    khoMa.set(id, row);
    return { rows: [row] };
  }
  assert.fail('Truy vấn ngoài DB stub: ' + q);
}

// Thay cả db trước khi nạp app, gồm cả kết nối của auth và endpoint công khai.
const dbPath = require.resolve('../src/db');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    pool: { query },
    truyVan: query,
    trongGiaoDich: async (run) => {
      const giaoDich = {};
      return run({ query: (sql, args) => query(sql, args, giaoDich) });
    },
  },
};

const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');

before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  url = 'http://127.0.0.1:' + server.address().port + '/api/ma-giam-gia';
});

beforeEach(() => {
  const hetHan = dongMa(1, 'HETHAN', { den_luc: '2001-01-01T00:00:00.000Z', dang_bat: false });
  const hetLuot = dongMa(2, 'HETLUOT', { da_dung: 10, dang_bat: false });
  const conLuot = dongMa(3, 'CONLUOT', { da_dung: 4 });
  const sapBatDau = dongMa(4, 'SAPCO', { tu_luc: '2098-01-01T00:00:00.000Z' });
  khoMa = new Map([hetHan, hetLuot, conLuot, sapBatDau].map((row) => [row.id, row]));
  idTiepTheo = 5;
  truyVanMa = [];
});

after(async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
});

async function goi(method, path = '', body, user = chuChuoi) {
  const headers = {};
  if (user) headers.Authorization = 'Bearer ' + (typeof user === 'string' ? user : kyToken(user));
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const r = await fetch(url + path, { method, headers, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.equal(r.body.error?.code, code);
}

const bodyTao = { ma: 'MOI', ...cauHinhMau };
const bodyBat = { dang_bat: true };
const routes = [
  ['GET', '', undefined], ['POST', '', bodyTao],
  ['PUT', '/3', cauHinhMau], ['PATCH', '/3/bat-tat', bodyBat],
];

test('Ba route ghi chỉ cho phép CHU_CHUOI và GET cho quản lý đọc', async () => {
  for (const [method, path, body] of routes) {
    kiemTraLoi(await goi(method, path, body, null), 401, 'UNAUTHORIZED');
    kiemTraLoi(await goi(method, path, body, 'invalid'), 401, 'UNAUTHORIZED');
    for (const user of nguoiDung.slice(1, 3)) {
      if (method === 'GET' && user.vai_tro === 'QUAN_LY') {
        khoMa.set(99, dongMa(99, 'CN_KHAC', { chi_nhanh_id: 2 }));
        const result = await goi(method, path, body, user);
        assert.deepEqual(result, { status: 200, body: [4, 3, 2, 1].map(id => khoMa.get(id)) });
        assert.deepEqual(truyVanMa.pop().args, [1]);
      } else {
        kiemTraLoi(await goi(method, path, body, user), 403, 'FORBIDDEN');
      }
    }
    kiemTraLoi(await goi(method, path, body, nguoiDung[3]), 403, 'TAI_KHOAN_BI_KHOA');
  }
  assert.equal(truyVanMa.length, 0);
});

test('GET bao gồm cả mã tắt, hết hạn, chưa hiệu lực, hết lượt và sắp ID giảm dần', async () => {
  const expected = [4, 3, 2, 1].map((id) => khoMa.get(id));
  assert.deepEqual(await goi('GET'), { status: 200, body: expected });
  khoMa.clear();
  assert.deepEqual(await goi('GET'), { status: 200, body: [] });
});

test('POST mã phần trăm trim mã, giữ hoa/thường và áp dụng giá trị mặc định', async () => {
  const { loai_giam, gia_tri, tu_luc, den_luc, so_luot_toi_da } = cauHinhMau;
  const payload = { ma: '  MoI  ', loai_giam, gia_tri, tu_luc, den_luc, so_luot_toi_da };
  assert.deepEqual(await goi('POST', '', payload), { status: 201, body: dongMa(5, 'MoI') });
  assert.deepEqual(await goi('POST', '', { ...payload, ma: 'moi' }), { status: 201, body: dongMa(6, 'moi') });
});

test('POST số tiền cố định gán CN2 tạm nghỉ, nhận cờ false và lịch trong quá khứ', async () => {
  const body = {
    ...bodyTao, loai_giam: 'SO_TIEN', gia_tri: 20000, don_toi_thieu: 50000,
    chi_nhanh_id: 2, dang_bat: false, den_luc: '2001-01-01T07:00:00+07:00',
  };
  const r = await goi('POST', '', body);
  assert.deepEqual(r, {
    status: 201, body: dongMa(5, 'MOI', { ...body, den_luc: '2001-01-01T00:00:00.000Z' }),
  });
  const { giam_toi_da, ...boTran } = body;
  assert.equal((await goi('POST', '', { ...boTran, ma: 'BOTRAN' })).status, 201);
});

test('POST chấp nhận ngày nhuận và hai mốc cách nhau đúng một millisecond', async () => {
  const r = await goi('POST', '', {
    ...bodyTao, tu_luc: '2024-02-29T07:00:00.001+07:00', den_luc: '2024-02-29T00:00:00.002Z',
  });
  assert.equal(r.status, 201);
  assert.deepEqual(truyVanMa[0].args.slice(5, 7), [
    '2024-02-29T00:00:00.001Z', '2024-02-29T00:00:00.002Z',
  ]);
});

test('Dùng timestamp UTC từ response POST và GET để PUT thành công', async () => {
  const moi = await goi('POST', '', {
    ...bodyTao, tu_luc: '2024-02-29T07:00:00.01+07', den_luc: '2024-02-29T07:00:00.011+0700',
  });
  assert.equal(moi.status, 201);
  assert.equal(moi.body.tu_luc, '2024-02-29T00:00:00.010Z');
  assert.equal(moi.body.den_luc, '2024-02-29T00:00:00.011Z');
  const ds = await goi('GET');
  assert.equal(ds.status, 200);
  const { tu_luc, den_luc } = ds.body.find((row) => row.id === moi.body.id);
  assert.deepEqual(await goi('PUT', '/' + moi.body.id, { ...cauHinhMau, tu_luc, den_luc }), {
    status: 200, body: moi.body,
  });
});

test('POST và PUT từ chối phần giây vượt millisecond ở cả hai mốc', async () => {
  for (const value of ['2024-02-29T07:00:00.0001+07:00', '2024-02-29T00:00:00.123456Z']) {
    for (const truong of ['tu_luc', 'den_luc']) {
      kiemTraLoi(await goi('POST', '', { ...bodyTao, [truong]: value }), 400, 'VALIDATION');
      kiemTraLoi(await goi('PUT', '/3', { ...cauHinhMau, [truong]: value }), 400, 'VALIDATION');
    }
  }
  assert.equal(truyVanMa.length, 0);
});

test('POST và PUT từ chối hai mốc cùng thời điểm dù ghi khác múi giờ', async () => {
  const khoang = { tu_luc: '2024-02-29T00:00:00.01Z', den_luc: '2024-02-29T07:00:00.010+07:00' };
  kiemTraLoi(await goi('POST', '', { ...bodyTao, ...khoang }), 400, 'VALIDATION');
  kiemTraLoi(await goi('PUT', '/3', { ...cauHinhMau, ...khoang }), 400, 'VALIDATION');
  assert.equal(truyVanMa.length, 0);
});

test('POST nhận cấu hình phần trăm với mã 20 ký tự, trần giảm và giới hạn tối đa', async () => {
  const body = {
    ...bodyTao, ma: 'C'.repeat(20), gia_tri: 100, giam_toi_da: 25000,
    so_luot_toi_da: 2147483647,
  };
  assert.deepEqual(await goi('POST', '', body), { status: 201, body: dongMa(5, body.ma, body) });
});

test('POST trùng mã cùng chuỗi trả 409, kể cả khi hai request cùng tạo', async () => {
  kiemTraLoi(await goi('POST', '', { ...bodyTao, ma: ' CONLUOT ' }), 409, 'DU_LIEU_DA_TON_TAI');
  const results = await Promise.all([goi('POST', '', bodyTao), goi('POST', '', bodyTao)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  kiemTraLoi(results.find((r) => r.status === 409), 409, 'DU_LIEU_DA_TON_TAI');
  assert.equal(Array.from(khoMa.values()).filter((row) => row.ma === bodyTao.ma).length, 1);
});

test('POST và PUT trả 404 khi FK chi nhánh không tồn tại', async () => {
  khoMa.get(3).dang_bat = false;
  const code = 'CHI_NHANH_KHONG_TON_TAI';
  kiemTraLoi(await goi('POST', '', { ...bodyTao, chi_nhanh_id: 99 }), 404, code);
  kiemTraLoi(await goi('PUT', '/3', { ...cauHinhMau, chi_nhanh_id: 99 }), 404, code);
  assert.deepEqual(khoMa.get(3), dongMa(3, 'CONLUOT', { da_dung: 4, dang_bat: false }));
});

test('PUT đổi đầy đủ cấu hình và giữ mã, số lượt đã dùng, cờ bật và thời điểm tạo', async () => {
  kiemTraLoi(await goi('PUT', '/3', cauHinhMau), 409, 'MA_DANG_AP_DUNG');
  khoMa.get(3).dang_bat = false;
  const cauHinh = {
    ...cauHinhMau, loai_giam: 'SO_TIEN', gia_tri: 24000,
    don_toi_thieu: 20000, chi_nhanh_id: 2, so_luot_toi_da: 6,
  };
  assert.deepEqual(await goi('PUT', '/3', cauHinh), {
    status: 200, body: dongMa(3, 'CONLUOT', { ...cauHinh, da_dung: 4, dang_bat: false }),
  });
});

test('PUT kiểm tra lượt trên dòng khóa, chặn giới hạn nhỏ hơn và cho giới hạn bằng', async () => {
  kiemTraLoi(await goi('PUT', '/3', { ...cauHinhMau, so_luot_toi_da: 3 }), 409, 'SO_LUOT_NHO_HON_DA_DUNG');
  assert.equal(truyVanMa.length, 1);
  assert.match(truyVanMa[0].q, /FOR UPDATE$/);
  khoMa.get(3).dang_bat = false;
  assert.deepEqual(await goi('PUT', '/3', { ...cauHinhMau, so_luot_toi_da: 4 }), {
    status: 200, body: dongMa(3, 'CONLUOT', { da_dung: 4, so_luot_toi_da: 4, dang_bat: false }),
  });
});

test('PUT yêu cầu mọi trường cấu hình, kể cả hai trường nullable', async () => {
  for (const key of Object.keys(cauHinhMau)) {
    const thieu = { ...cauHinhMau };
    delete thieu[key];
    kiemTraLoi(await goi('PUT', '/3', thieu), 400, 'VALIDATION');
  }
  assert.equal(truyVanMa.length, 0);
});

test('PUT từ chối trường bất biến, cờ bật và cả ma của mã chưa dùng', async () => {
  for (const [key, value] of Object.entries({ ma: 'KHAC', id: 1, tao_luc: cauHinhMau.tu_luc, da_dung: 0, dang_bat: false })) {
    kiemTraLoi(await goi('PUT', '/1', { ...cauHinhMau, [key]: value }), 400, 'VALIDATION');
  }
  kiemTraLoi(await goi('PUT', '/1', { ...cauHinhMau, ma: 'HETHAN' }), 400, 'VALIDATION');
  assert.equal(khoMa.get(1).da_dung, 0);
  assert.equal(truyVanMa.length, 0);
});

test('PATCH có thể bật mã hết hạn hoặc hết lượt, lặp lại an toàn và chỉ đổi cờ', async () => {
  for (const id of [1, 2]) {
    const truoc = khoMa.get(id);
    const path = '/' + id + '/bat-tat';
    for (const dang_bat of [true, true, false]) {
      assert.deepEqual(await goi('PATCH', path, { dang_bat }), {
        status: 200, body: { ...truoc, dang_bat },
      });
    }
  }
});

test('PUT và PATCH trả 404 cho ID không tồn tại, 400 cho ID không hợp lệ', async () => {
  kiemTraLoi(await goi('PUT', '/999', cauHinhMau), 404, 'NOT_FOUND');
  kiemTraLoi(await goi('PATCH', '/999/bat-tat', bodyBat), 404, 'NOT_FOUND');
  for (const id of ['0', '-1', '1.5', '1e0', '%201', '9007199254740992']) {
    kiemTraLoi(await goi('PUT', '/' + id, cauHinhMau), 400, 'VALIDATION');
    kiemTraLoi(await goi('PATCH', '/' + id + '/bat-tat', bodyBat), 400, 'VALIDATION');
  }
});

test('POST và PATCH từ chối body sai kiểu hoặc các trường ngoài danh sách', async () => {
  for (const body of [undefined, [], {}, { ...bodyTao, da_dung: 1 }, { ...bodyTao, id: 3 },
    { ...bodyTao, tao_luc: cauHinhMau.tu_luc }, { ...bodyTao, dang_bat: 'false' }]) {
    kiemTraLoi(await goi('POST', '', body), 400, 'VALIDATION');
  }
  for (const body of [undefined, [], {}, { dang_bat: 'true' }, { dang_bat: 1 }, { dang_bat: null },
    { dang_bat: true, da_dung: 0 }, { dang_bat: true, ma: 'KHAC' }]) {
    kiemTraLoi(await goi('PATCH', '/3/bat-tat', body), 400, 'VALIDATION');
  }
  assert.equal(truyVanMa.length, 0);
});

test('Các route ghi quản trị trả 400 VALIDATION cho JSON sai cú pháp hoặc JSON nguyên thủy', async () => {
  const headers = { Authorization: 'Bearer ' + kyToken(chuChuoi), 'Content-Type': 'application/json' };
  for (const [method, path] of routes.slice(1)) {
    for (const body of ['{"dang_bat":', 'true']) {
      const r = await fetch(url + path, { method, headers, body });
      kiemTraLoi({ status: r.status, body: await r.json() }, 400, 'VALIDATION');
    }
  }
  assert.equal(truyVanMa.length, 0);
});

test('POST và PUT kiểm loại giảm, mức tiền, ngưỡng, trần, giới hạn và chi nhánh', async () => {
  for (const ma of ['', '   ', 'a'.repeat(21), 123, 'A\0B']) {
    kiemTraLoi(await goi('POST', '', { ...bodyTao, ma }), 400, 'VALIDATION');
  }
  const khongHopLe = [
    { loai_giam: 'KHAC' }, { gia_tri: 0 }, { gia_tri: 101 }, { gia_tri: 2.5 }, { gia_tri: '10' },
    { loai_giam: 'SO_TIEN', gia_tri: -1 }, { loai_giam: 'SO_TIEN', gia_tri: 9007199254740992 },
    { loai_giam: 'SO_TIEN', giam_toi_da: 1000 }, { giam_toi_da: 0 }, { giam_toi_da: 1.5 },
    { don_toi_thieu: -1 }, { don_toi_thieu: null }, { don_toi_thieu: 9007199254740992 },
    { so_luot_toi_da: 0 }, { so_luot_toi_da: 1.5 }, { so_luot_toi_da: 2147483648 },
    { chi_nhanh_id: 0 }, { chi_nhanh_id: '1' }, { chi_nhanh_id: 1.5 }, { chi_nhanh_id: 9007199254740992 },
  ];
  for (const thayDoi of khongHopLe) {
    kiemTraLoi(await goi('POST', '', { ...bodyTao, ...thayDoi }), 400, 'VALIDATION');
    kiemTraLoi(await goi('PUT', '/3', { ...cauHinhMau, ...thayDoi }), 400, 'VALIDATION');
  }
  assert.equal(truyVanMa.length, 0);
});

test('POST và PUT từ chối ngày giờ không tồn tại hoặc hai mốc không tăng', async () => {
  const ngaySai = ['2026-02-30T00:00Z', '2025-02-29T00:00:00Z', '2026-04-31T00:00:00Z',
    '0000-01-01T00:00Z', '2026-01-01T24:00Z', '2026-01-01T00:60Z',
    '2026-01-01T00:00:00+07:60', '2026-01-01T00:00', '2026-01-01', '2026-01-01T00:00Z\n'];
  for (const ngay of ngaySai) {
    for (const truong of ['tu_luc', 'den_luc']) {
      kiemTraLoi(await goi('POST', '', { ...bodyTao, [truong]: ngay }), 400, 'VALIDATION');
      kiemTraLoi(await goi('PUT', '/3', { ...cauHinhMau, [truong]: ngay }), 400, 'VALIDATION');
    }
  }
  for (const den_luc of ['1999-12-31T23:59:59Z', '2000-01-01T07:00:00+0700']) {
    kiemTraLoi(await goi('POST', '', { ...bodyTao, den_luc }), 400, 'VALIDATION');
    kiemTraLoi(await goi('PUT', '/3', { ...cauHinhMau, den_luc }), 400, 'VALIDATION');
  }
  assert.equal(truyVanMa.length, 0);
});

test('POST kiem-tra công khai giữ kết quả báo giá và lỗi mã sau khi quản trị bật cờ', async () => {
  const baoGia = (ma) => goi('POST', '/kiem-tra', { ma, ban_id: 1, mon: [{ mon_id: 1, so_luong: 1 }] }, null);
  assert.deepEqual(await baoGia(' CONLUOT '), {
    status: 200, body: { hop_le: true, so_tien_giam: 5000, thanh_tien: 45000 },
  });
  for (const [id, ma, code] of [[1, 'HETHAN', 'MA_HET_HAN'], [2, 'HETLUOT', 'MA_HET_LUOT']]) {
    assert.equal((await goi('PATCH', '/' + id + '/bat-tat', bodyBat)).status, 200);
    const r = await baoGia(ma);
    assert.equal(r.status, 200);
    assert.equal(r.body.hop_le, false);
    assert.equal(r.body.so_tien_giam, 0);
    assert.equal(r.body.thanh_tien, 50000);
    assert.equal(r.body.loi.code, code);
  }
  assert.equal(khoMa.get(3).da_dung, 4);
});
