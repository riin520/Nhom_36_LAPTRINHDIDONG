const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.JWT_SECRET = 'n36_products_rbac_test_only_secret';
delete process.env.JWT_EXPIRES_IN;

const owner = { id: 1, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null };
const manager = { id: 2, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 };
const customer = { id: 3, vai_tro: 'KHACH', chi_nhanh_id: null };
const locked = { id: 4, vai_tro: 'CHU_CHUOI', bi_khoa: true, chi_nhanh_id: null };
const branches = [
  { id: 1, ten: 'CN1', dang_hoat_dong: true },
  { id: 2, ten: 'CN2', dang_hoat_dong: true },
  { id: 3, ten: 'CN3', dang_hoat_dong: false },
];
const items = [
  { id: 10, nhom_mon_id: 1, ten: 'Ca phe', dang_ban: true, mo_ta: 'Nong', anh_url: null },
  { id: 11, nhom_mon_id: 1, ten: 'Tra sua', dang_ban: true, mo_ta: 'Ca phe', anh_url: null },
  { id: 12, nhom_mon_id: 2, ten: 'Ca phe sua', dang_ban: false, mo_ta: null, anh_url: null },
];
const config = (mon_id, chi_nhanh_id, gia_co_ban, het_hang) => ({ mon_id, chi_nhanh_id, gia_co_ban, het_hang });
const pricePath = '/mon/10/chi-nhanh/';
const stockPath = (cn) => pricePath + cn + '/het-hang';
const nhomMon = { id: 1, ten: 'Do uong', thu_tu: 1, dang_hien: true };
let users;
let prices;
let queries;
let rating;
let server;
let url;

function getMon(q, args) {
  const coChiNhanh = q.includes('AND mcn.chi_nhanh_id = $1');
  let i = coChiNhanh ? 1 : 0;
  const checks = [];
  const thamSo = (mau) => {
    i += 1;
    assert.ok(q.includes(mau + '$' + i), 'Sai thứ tự placeholder');
    return args[i - 1];
  };
  if (q.includes('m.nhom_mon_id = ')) {
    const nhom = thamSo('m.nhom_mon_id = ');
    checks.push((m) => m.nhom_mon_id === nhom);
  }
  if (q.includes('m.dang_ban = ')) {
    const dangBan = thamSo('m.dang_ban = ');
    checks.push((m) => m.dang_ban === dangBan);
  }
  if (q.includes('m.ten ILIKE ')) {
    const ten = thamSo('m.ten ILIKE ').slice(1, -1).toLowerCase();
    checks.push((m) => m.ten.toLowerCase().includes(ten));
  }
  assert.equal(args.length, i);
  assert.match(q, /LEFT JOIN mon_chi_nhanh mcn ON mcn.mon_id = m.id/);
  return {
    rows: items.filter((m) => checks.every((check) => check(m))).flatMap((m) => {
      const cuaMon = [...prices.values()].filter((p) => p.mon_id === m.id &&
        (!coChiNhanh || p.chi_nhanh_id === args[0]));
      const matched = cuaMon.length ? cuaMon : [config(m.id, null, null, null)];
      return matched.map(({ gia_co_ban, het_hang, chi_nhanh_id }) => ({ ...m, gia_co_ban, het_hang, chi_nhanh_id }));
    }),
  };
}

function loiKhoaNgoai(constraint) {
  return Object.assign(new Error('fixture FK'), { code: '23503', constraint });
}

async function query(sql, args = []) {
  const q = sql.replace(/\s+/g, ' ').trim();
  if (q.includes('FROM nguoi_dung WHERE id = $1')) {
    const user = users.get(args[0]);
    return { rows: user ? [user] : [] };
  }

  queries.push({ q, args });
  if (q.startsWith('SELECT m.*, mcn.gia_co_ban, mcn.het_hang, mcn.chi_nhanh_id FROM mon m')) {
    return getMon(q, args);
  }
  if (q.startsWith('INSERT INTO mon_chi_nhanh ')) {
    const [mon, cn, gia, het] = args;
    assert.match(q, /VALUES \(\$1, \$2, \$3, COALESCE\(\$4::boolean, FALSE\)\) ON CONFLICT \(mon_id, chi_nhanh_id\) DO UPDATE SET gia_co_ban = EXCLUDED.gia_co_ban, het_hang = COALESCE\(\$4::boolean, mon_chi_nhanh.het_hang\) RETURNING mon_id, chi_nhanh_id, gia_co_ban, het_hang$/);
    if (!items.some((m) => m.id === mon)) throw loiKhoaNgoai('fk_mcn_mon');
    if (!branches.some((b) => b.id === cn)) throw loiKhoaNgoai('fk_mcn_chi_nhanh');
    const key = mon + ':' + cn;
    const row = config(mon, cn, gia, het ?? prices.get(key)?.het_hang ?? false);
    prices.set(key, row);
    return { rows: [row] };
  }
  if (q.startsWith('UPDATE mon_chi_nhanh ')) {
    assert.equal(q, 'UPDATE mon_chi_nhanh SET het_hang = $3 WHERE mon_id = $1 AND chi_nhanh_id = $2 RETURNING mon_id, chi_nhanh_id, gia_co_ban, het_hang');
    const [mon, cn, hetHang] = args;
    const key = mon + ':' + cn;
    if (!prices.has(key)) return { rows: [] };
    const row = { ...prices.get(key), het_hang: hetHang };
    prices.set(key, row);
    return { rows: [row] };
  }

  if (q.includes('FROM chi_nhanh WHERE id = $1')) return { rows: branches.filter((b) => b.id === args[0]) };
  if (q.includes('FROM nhom_mon WHERE dang_hien = TRUE')) return { rows: [nhomMon] };
  if (q.startsWith('SELECT m.id, m.nhom_mon_id, m.ten, m.mo_ta, m.anh_url,')) {
    assert.match(q, /JOIN mon_chi_nhanh mcn ON mcn.mon_id = m.id AND mcn.chi_nhanh_id = \$1 WHERE m.dang_ban = TRUE/);
    return {
      rows: items.filter((m) => m.dang_ban && prices.has(m.id + ':' + args[0]))
        .map((m) => ({ ...m, gia: prices.get(m.id + ':' + args[0]).gia_co_ban, ...rating })),
    };
  }
  if (/FROM (danh_gia|mon_tuy_chon|mon_topping)\b/.test(q)) return { rows: [] };
  // Các controller CRUD của P1 được gọi thật qua router. Các ca gán rỗng
  // kiểm tra quyền xóa liên kết; bộ test này không nghiệm thu gán danh sách mới.
  if (/^(?:SELECT |INSERT INTO |UPDATE |DELETE FROM )/.test(q) &&
      /\b(nhom_mon|mon|nhom_tuy_chon|tuy_chon|topping|mon_tuy_chon|mon_topping)\b/.test(q)) {
    return { rows: [{ ...nhomMon, ...items[0] }], rowCount: 1 };
  }
  assert.fail('Truy vấn ngoài DB stub: ' + q);
}

const dbPath = require.resolve('../src/db');
require.cache[dbPath] = {
  id: dbPath, filename: dbPath, loaded: true,
  exports: { pool: { query }, truyVan: query, trongGiaoDich: (run) => run({ query }) },
};
const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');
const AppError = require('../src/utils/AppError');
const { chuanHoaLoiJsonCauHinh } = require('../src/routes/products');

before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  url = 'http://127.0.0.1:' + server.address().port + '/api';
});

beforeEach(() => {
  users = new Map([owner, manager, customer, locked].map((user) => [user.id, user]));
  prices = new Map([
    ['10:1', config(10, 1, 30000, true)],
    ['10:2', config(10, 2, 42000, false)],
    ['11:2', config(11, 2, 48000, true)],
  ]);
  queries = [];
  rating = {};
});

after(async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
});

async function goi(method, path, user = owner, data) {
  const token = typeof user === 'string' ? user : user && kyToken(user);
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  const body = data === undefined ? undefined : JSON.stringify(data);
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  // Fetch không cho GET có body. Kiểm ca server bỏ qua body qua HTTP thực.
  if (method === 'GET' && body !== undefined) {
    headers['Content-Length'] = Buffer.byteLength(body);
    return new Promise((resolve, reject) => {
      const req = http.request(url + path, { method, headers, signal: AbortSignal.timeout(5000) }, async (res) => {
        try {
          res.setEncoding('utf8');
          let raw = '';
          for await (const chunk of res) raw += chunk;
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch (err) {
          reject(err);
        }
      });
      req.once('error', reject);
      req.end(body);
    });
  }

  const r = await fetch(url + path, { method, headers, body, signal: AbortSignal.timeout(5000) });
  return { status: r.status, body: await r.json() };
}

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.equal(r.body.error?.code, code);
}

function kiemTraConfig(r, expected) {
  assert.deepEqual(r, { status: 200, body: expected });
}

const writeRoutes = [
  ['POST', '/nhom-mon', { ten: 'Nhom moi' }, 201],
  ['PUT', '/nhom-mon/1', { ten: 'Nhom moi', thu_tu: 1, dang_hien: true }, 200],
  ['DELETE', '/nhom-mon/1', undefined, 200],
  ['POST', '/mon', { ten: 'Mon moi', nhom_mon_id: 1 }, 201],
  ['PUT', '/mon/10', { ten: 'Mon moi', nhom_mon_id: 1 }, 200],
  ['DELETE', '/mon/10', undefined, 200],
  ['PUT', '/mon/10/tuy-chon', { nhom_tuy_chon_ids: [] }, 200],
  ['PUT', '/mon/10/topping', { topping_ids: [] }, 200],
  ['POST', '/nhom-tuy-chon', { ten: 'Size' }, 201],
  ['PUT', '/nhom-tuy-chon/1', { ten: 'Size' }, 200],
  ['POST', '/tuy-chon', { ten: 'Vua', nhom_tuy_chon_id: 1 }, 201],
  ['PUT', '/tuy-chon/1', { ten: 'Vua', nhom_tuy_chon_id: 1 }, 200],
  ['POST', '/topping', { ten: 'Tran chau', gia: 5000 }, 201],
  ['PUT', '/topping/1', { ten: 'Tran chau', gia: 5000 }, 200],
];
const readRoutes = ['/nhom-mon', '/mon', '/nhom-tuy-chon', '/tuy-chon', '/topping'];

test('C14-01 · 14 route ghi dữ liệu dùng chung, gồm hai DELETE, chỉ cho chủ chuỗi', async () => {
  for (const [method, path, body, status] of writeRoutes) {
    queries = [];
    for (const denied of [manager, customer]) {
      kiemTraLoi(await goi(method, path, denied, body), 403, 'FORBIDDEN');
    }
    assert.deepEqual(queries, [], path);
    assert.equal((await goi(method, path, owner, body)).status, status, path);
    assert.ok(queries.length > 0, path);
  }
});

test('C14-02 · Năm GET quản trị chỉ cho chủ chuỗi và quản lý', async () => {
  for (const path of readRoutes) {
    queries = [];
    kiemTraLoi(await goi('GET', path, customer), 403, 'FORBIDDEN');
    assert.deepEqual(queries, [], path);
    for (const allowed of [owner, manager]) {
      assert.equal((await goi('GET', path, allowed)).status, 200, path);
    }
    assert.equal(queries.length, 2, path);
  }
});

test('C14-03 · GET/PUT/PATCH từ chối token thiếu, sai hoặc tài khoản khóa trước truy vấn', async () => {
  for (const [method, path, body] of [
    ['GET', '/mon'], ['PUT', pricePath + '1', { gia_co_ban: 35000 }],
    ['PATCH', stockPath(1), { het_hang: true }],
  ]) {
    kiemTraLoi(await goi(method, path, null, body), 401, 'UNAUTHORIZED');
    kiemTraLoi(await goi(method, path, 'invalid', body), 401, 'UNAUTHORIZED');
    kiemTraLoi(await goi(method, path, locked, body), 403, 'TAI_KHOAN_BI_KHOA');
  }
  assert.deepEqual(queries, []);
});

test('C14-04 · GET menu công khai vẫn trả giá theo chi nhánh và chỉ món được thiết lập', async () => {
  const r = await goi('GET', '/menu?chi_nhanh_id=1', null);
  assert.equal(r.status, 200);
  assert.equal(r.body.chi_nhanh.id, 1);
  assert.deepEqual(r.body.nhom.flatMap(({ mon }) => mon.map(({ id, gia }) => ({ id, gia }))), [
    { id: 10, gia: 30000 },
  ]);
});

test('C14-05 · GET quản lý bỏ tham số hoặc gửi đúng chi nhánh đều dùng phạm vi DB', async () => {
  const macDinh = await goi('GET', '/mon', manager);
  const tuongMinh = await goi('GET', '/mon?chi_nhanh_id=1', manager);
  assert.equal(macDinh.status, 200);
  assert.deepEqual(tuongMinh, macDinh);
  assert.equal(macDinh.body.find((m) => m.id === 10).gia_co_ban, 30000);
  assert.deepEqual(queries.map(({ args }) => args), [[1], [1]]);
});

test('C14-06 · GET quản lý gửi chi nhánh khác nhận 403 trước SQL', async () => {
  kiemTraLoi(await goi('GET', '/mon?chi_nhanh_id=2', manager), 403, 'FORBIDDEN');
  assert.deepEqual(queries, []);
});

test('C14-07 · GET và PATCH dùng chi nhánh mới trong DB dù token mang chi nhánh cũ', async () => {
  const tokenCu = kyToken(manager);
  users.set(manager.id, { ...manager, chi_nhanh_id: 2 });
  const r = await goi('GET', '/mon', tokenCu);
  assert.equal(r.status, 200);
  assert.equal(r.body.find((m) => m.id === 10).gia_co_ban, 42000);
  kiemTraLoi(await goi('GET', '/mon?chi_nhanh_id=1', tokenCu), 403, 'FORBIDDEN');
  kiemTraLoi(await goi('PATCH', stockPath(1), tokenCu, { het_hang: false }), 403, 'FORBIDDEN');
  kiemTraConfig(await goi('PATCH', stockPath(2), tokenCu, { het_hang: true }), config(10, 2, 42000, true));
  assert.deepEqual(queries.map(({ args }) => args), [[2], [10, 2, true]]);
});

test('C14-08 · GET và PATCH fail-closed khi quản lý thiếu ngữ cảnh chi nhánh hợp lệ', async () => {
  for (const chi_nhanh_id of [null, undefined, 0, '1', NaN, Number.MAX_SAFE_INTEGER + 1]) {
    users.set(manager.id, { ...manager, chi_nhanh_id });
    kiemTraLoi(await goi('GET', '/mon?chi_nhanh_id=1', manager), 403, 'FORBIDDEN');
    kiemTraLoi(await goi('PATCH', stockPath(1), manager, { het_hang: true }), 403, 'FORBIDDEN');
  }
  assert.deepEqual(queries, []);
});

test('C14-09 · Chủ chuỗi giữ danh sách toàn chuỗi và có thể chọn một chi nhánh', async () => {
  const all = await goi('GET', '/mon');
  const scoped = await goi('GET', '/mon?chi_nhanh_id=2');
  assert.equal(all.status, 200);
  assert.equal(scoped.status, 200);
  assert.deepEqual(all.body.filter((m) => m.id === 10).map((m) => m.chi_nhanh_id), [1, 2]);
  assert.deepEqual(scoped.body.filter((m) => m.id === 10).map((m) => m.chi_nhanh_id), [2]);
  assert.deepEqual(queries.map(({ args }) => args), [[], [2]]);
});

test('C14-10 · GET dùng đúng placeholder với tất cả bộ lọc và chỉ tìm theo tên', async () => {
  const r = await goi('GET', '/mon?chi_nhanh_id=1&nhom_mon_id=1&dang_ban=true&q=' + encodeURIComponent('Ca phe'), manager);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.map((m) => m.id), [10]);
  assert.deepEqual(queries[0].args, [1, 1, true, '%Ca phe%']);
  assert.match(queries[0].q, /mcn.chi_nhanh_id = \$1 WHERE m.nhom_mon_id = \$2 AND m.dang_ban = \$3 AND m.ten ILIKE \$4$/);
  const all = await goi('GET', '/mon?nhom_mon_id=2&dang_ban=false&q=Ca');
  assert.equal(all.status, 200);
  assert.deepEqual(all.body.map((m) => m.id), [12]);
  assert.deepEqual(queries[1].args, [2, false, '%Ca%']);
});

test('C14-11 · GET lấy dang_ban từ query dù body gửi giá trị khác', async () => {
  const r = await goi('GET', '/mon?dang_ban=true', manager, { dang_ban: false });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.map((m) => m.id), [10, 11]);
  assert.deepEqual(queries[0].args, [1, true]);
});

test('C14-12 · GET giữ món chưa cấu hình và không mượn giá chi nhánh khác', async () => {
  const r = await goi('GET', '/mon', manager);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.find((m) => m.id === 11), {
    ...items[1], gia_co_ban: null, het_hang: null, chi_nhanh_id: null,
  });
});

test('C14-13 · GET từ chối ID chi nhánh sai hoặc truyền lặp', async () => {
  for (const queryString of ['0', '-1', '', '1.5', '1e0', 'a', '9007199254740992', '1&chi_nhanh_id=2']) {
    kiemTraLoi(await goi('GET', '/mon?chi_nhanh_id=' + queryString, manager), 400, 'VALIDATION');
  }
  assert.deepEqual(queries, []);
});

test('C14-14 · Chủ chuỗi tạo cấu hình giá, cả tại chi nhánh tạm nghỉ', async () => {
  kiemTraConfig(await goi('PUT', pricePath + '3', owner, { gia_co_ban: 0 }), config(10, 3, 0, false));
  kiemTraConfig(await goi('PUT', '/mon/12/chi-nhanh/1', owner,
    { gia_co_ban: 10000000, het_hang: true }), config(12, 1, 10000000, true));
  assert.deepEqual(queries.map(({ args }) => args), [[10, 3, 0, null], [12, 1, 10000000, true]]);
});

test('C14-15 · PUT chỉ sửa giá giữ cờ hiện có bằng một UPSERT', async () => {
  kiemTraConfig(await goi('PUT', pricePath + '1', owner, { gia_co_ban: 35000 }), config(10, 1, 35000, true));
  assert.equal(queries.length, 1);
  assert.deepEqual(queries[0].args, [10, 1, 35000, null]);
});

test('C14-16 · PUT có thể chủ động sửa giá và cờ false hoặc true', async () => {
  kiemTraConfig(await goi('PUT', pricePath + '1', owner,
    { gia_co_ban: 35000, het_hang: false }), config(10, 1, 35000, false));
  kiemTraConfig(await goi('PUT', pricePath + '1', owner,
    { gia_co_ban: 36000, het_hang: true }), config(10, 1, 36000, true));
});

test('C14-17 · Quản lý và khách bị chặn PUT ở mọi chi nhánh', async () => {
  for (const user of [manager, customer]) {
    for (const id of [1, 2]) {
      kiemTraLoi(await goi('PUT', pricePath + id, user, { gia_co_ban: 30000 }), 403, 'FORBIDDEN');
      kiemTraLoi(await goi('PUT', pricePath + id, user, { het_hang: false }), 403, 'FORBIDDEN');
    }
  }
  assert.deepEqual(queries, []);
});

test('C14-18 · PUT ánh xạ FK món hoặc chi nhánh thiếu thành 404', async () => {
  kiemTraLoi(await goi('PUT', '/mon/99/chi-nhanh/1', owner, { gia_co_ban: 1 }), 404, 'NOT_FOUND');
  kiemTraLoi(await goi('PUT', pricePath + '99', owner, { gia_co_ban: 1 }), 404, 'NOT_FOUND');
  assert.equal(prices.size, 3);
});

test('C14-19 · PUT và PATCH từ chối ID món hoặc chi nhánh sai', async () => {
  for (const id of ['0', '-1', '1.2', 'x', '1e1', '9007199254740992']) {
    for (const path of ['/mon/' + id + '/chi-nhanh/1', pricePath + id]) {
      kiemTraLoi(await goi('PUT', path, owner, { gia_co_ban: 35000 }), 400, 'VALIDATION');
      kiemTraLoi(await goi('PATCH', path + '/het-hang', owner, { het_hang: true }), 400, 'VALIDATION');
    }
  }
  assert.deepEqual(queries, []);
});

test('C14-20 · PUT kiểm kiểu body, giá và cờ tùy chọn', async () => {
  for (const body of [undefined, null, [], {}, { het_hang: true },
    { gia_co_ban: '35000' }, { gia_co_ban: null }, { gia_co_ban: 2.1 },
    { gia_co_ban: 35000, het_hang: null }, { gia_co_ban: 35000, het_hang: 'false' },
    { gia_co_ban: 35000, gia: 1 }]) {
    kiemTraLoi(await goi('PUT', pricePath + '1', owner, body), 400, 'VALIDATION');
  }
  for (const gia_co_ban of [-1, 10000001]) {
    kiemTraLoi(await goi('PUT', pricePath + '1', owner, { gia_co_ban }), 400, 'GIA_KHONG_HOP_LE');
  }
  assert.deepEqual(queries, []);
});

test('C14-21 · Quản lý PATCH đúng chi nhánh, false và gửi lặp đều giữ nguyên giá', async () => {
  for (const flag of [false, false, true]) {
    kiemTraConfig(await goi('PATCH', stockPath(1), manager, { het_hang: flag }), config(10, 1, 30000, flag));
  }
  assert.equal(queries.length, 3);
  assert.deepEqual(prices.get('10:2'), config(10, 2, 42000, false));
});

test('C14-22 · PATCH cho chủ chuỗi ở cả hai chi nhánh, chặn quản lý khác chi nhánh và khách', async () => {
  kiemTraLoi(await goi('PATCH', stockPath(2), manager, { het_hang: true }), 403, 'FORBIDDEN');
  kiemTraLoi(await goi('PATCH', stockPath(1), customer, { het_hang: true }), 403, 'FORBIDDEN');
  assert.deepEqual(queries, []);
  kiemTraConfig(await goi('PATCH', stockPath(1), owner, { het_hang: false }), config(10, 1, 30000, false));
  kiemTraConfig(await goi('PATCH', stockPath(2), owner, { het_hang: true }), config(10, 2, 42000, true));
});

test('C14-23 · PATCH chỉ chấp nhận boolean và từ chối cả giá cũ gửi kèm', async () => {
  for (const body of [undefined, null, [], {}, { het_hang: 'false' }, { het_hang: 0 },
    { het_hang: null }, { het_hang: true, gia_co_ban: 30000 }, { het_hang: true, extra: true }]) {
    kiemTraLoi(await goi('PATCH', stockPath(1), manager, body), 400, 'VALIDATION');
  }
  assert.deepEqual(queries, []);
});

test('C14-24 · PATCH dòng không tồn tại trả 404 và không tạo cấu hình', async () => {
  kiemTraLoi(await goi('PATCH', '/mon/11/chi-nhanh/1/het-hang', manager,
    { het_hang: true }), 404, 'NOT_FOUND');
  assert.equal(prices.has('11:1'), false);
  assert.equal(queries.length, 1);
  assert.match(queries[0].q, /^UPDATE mon_chi_nhanh SET het_hang = \$3 WHERE mon_id = \$1 AND chi_nhanh_id = \$2/);
});

const routeParser = [
  { method: 'PUT', path: pricePath + '1', user: owner, denied: manager },
  { method: 'PATCH', path: stockPath(1), user: manager, denied: customer },
];
const markerParser = 'C14_FIXTURE_RAW_BODY';
const malformed = '{"marker":"' + markerParser;
const oversized = JSON.stringify({ marker: markerParser, text: 'x'.repeat(101 * 1024) });

async function guiRaw(route, body, { type = 'application/json', encoding, user = route.user } = {}) {
  const headers = {};
  if (type) headers['Content-Type'] = type;
  if (encoding) headers['Content-Encoding'] = encoding;
  if (user) headers.Authorization = 'Bearer ' + kyToken(user);
  const r = await fetch(url + route.path, { method: route.method, body, headers, signal: AbortSignal.timeout(5000) });
  return { status: r.status, body: await r.json() };
}

const loiParserHttp = [
  ['C14-25 · JSON sai cú pháp', malformed, {}, 400],
  ['C14-26 · Body vượt giới hạn parser', oversized, {}, 413],
  ['C14-27 · Charset không hỗ trợ', '{}', { type: 'application/json; charset=latin1' }, 415],
  ['C14-28 · Content-Encoding không hỗ trợ', '{}', { encoding: 'n36-unsupported' }, 415],
];
for (const [name, body, headers, status] of loiParserHttp) {
  test(name + ' trên cả PUT và PATCH, không lộ dữ liệu thô', async (t) => {
    const logger = t.mock.method(console, 'error', () => {});
    for (const route of routeParser) {
      const r = await guiRaw(route, body, headers);
      kiemTraLoi(r, status, 'VALIDATION');
      assert.deepEqual(r.body, { error: { code: 'VALIDATION', message: 'Dữ liệu yêu cầu không hợp lệ' } });
      assert.equal(JSON.stringify(r.body).includes(markerParser), false);
    }
    assert.equal(logger.mock.callCount(), 0);
    assert.deepEqual(queries, []);
  });
}

test('C14-29 · Body rỗng, null, không phải object hoặc không phải JSON trả 400', async () => {
  for (const route of routeParser) {
    for (const [body, headers] of [['', {}], ['null', {}], ['[]', {}], ['{}', { type: 'text/plain' }],
      [undefined, { type: null }]]) {
      kiemTraLoi(await guiRaw(route, body, headers), 400, 'VALIDATION');
    }
  }
  assert.deepEqual(queries, []);
});

test('C14-30 · Auth và vai trò ưu tiên trước parser trên cả PUT và PATCH', async () => {
  for (const route of routeParser) {
    for (const body of [malformed, oversized]) {
      kiemTraLoi(await guiRaw(route, body, { user: null }), 401, 'UNAUTHORIZED');
      kiemTraLoi(await guiRaw(route, body, { user: route.denied }), 403, 'FORBIDDEN');
    }
  }
  // Cùng vai trò được gọi PATCH, phạm vi chi nhánh kiểm trong controller.
  const cross = { method: 'PATCH', path: stockPath(2), user: manager };
  kiemTraLoi(await guiRaw(cross, malformed), 400, 'VALIDATION');
  kiemTraLoi(await guiRaw(cross, '{"het_hang":true}'), 403, 'FORBIDDEN');
  assert.deepEqual(queries, []);
});

test('C14-31 · Mapping nội bộ lỗi transport và sanitize lỗi parser ngoài dự kiến', () => {
  for (const type of ['request.aborted', 'request.size.invalid', 'unexpected']) {
    const err = Object.assign(new Error(markerParser), { type, body: malformed, detail: markerParser });
    const safe = chuanHoaLoiJsonCauHinh(err);
    assert.ok(safe instanceof AppError);
    assert.equal(safe.status, type === 'unexpected' ? 500 : 400);
    assert.equal(safe.code, type === 'unexpected' ? 'INTERNAL' : 'VALIDATION');
    assert.equal(safe.stack.includes(markerParser), false);
    assert.equal(safe.body, undefined);
    assert.equal(safe.detail, undefined);
  }
  const existing = new AppError(400, 'VALIDATION', 'Loi da duoc chuan hoa');
  assert.equal(chuanHoaLoiJsonCauHinh(existing), existing);
});

test('05.01-M01 · Điểm và cả hai tên trường số lượt đánh giá dùng cùng dữ liệu', async () => {
  rating = { diem_tb: '4.5', so_danh_gia: '2' };
  const r = await goi('GET', '/menu?chi_nhanh_id=1', null);
  assert.equal(r.status, 200);
  const [item] = r.body.nhom.flatMap((group) => group.mon);
  assert.deepEqual([item.diem_tb, item.so_danh_gia, item.so_luot_danh_gia], [4.5, 2, 2]);
});

test('05.02-M01 · JSON sai cú pháp ở danh mục hoặc bàn trả 400 trước truy vấn ghi', async () => {
  for (const [path, method] of [['/mon', 'POST'], ['/mon/10/topping', 'PUT'], ['/ban/1', 'PATCH']]) {
    const response = await fetch(url + path, {
      method,
      headers: { Authorization: 'Bearer ' + kyToken(owner), 'Content-Type': 'application/json' },
      body: '{',
    });
    kiemTraLoi({ status: response.status, body: await response.json() }, 400, 'VALIDATION');
  }
  assert.deepEqual(queries, []);
});
