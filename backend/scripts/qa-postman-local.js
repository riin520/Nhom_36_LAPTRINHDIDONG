const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { caiDatDbKiemThu } = require('../test/support/integrationDatabase');

const root = path.resolve(__dirname, '../..');
const host = '127.0.0.1';
const port = 3100;
const origin = 'http://' + host + ':' + port;
const voucherPath = '/api/ma-giam-gia';
const reportPath = '/api/bao-cao';
const seedCodes = ['N36GIAM10', 'GIAM20K', 'CHAOHE15K'];
const readGet = new Set(['/health', '/api/menu', voucherPath, ...[
  '/doanh-thu', '/top-mon', '/gio-cao-diem',
].map((part) => reportPath + part)]);
const readPost = new Set(['/api/auth/dang-nhap', voucherPath + '/kiem-tra']);

class Blocked extends Error {}

function loadNewman() {
  const candidates = [];
  if (process.env.N36_NEWMAN_MODULE) candidates.push(process.env.N36_NEWMAN_MODULE);
  try { candidates.push(require.resolve('newman/package.json')); } catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND') throw err;
  }
  const caches = [process.env.npm_config_cache,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'npm-cache')];
  for (const dir of new Set(caches.filter(Boolean))) {
    const cache = path.join(dir, '_npx');
    if (!fs.existsSync(cache)) continue;
    for (const item of fs.readdirSync(cache)) {
      candidates.push(path.join(cache, item, 'node_modules', 'newman'));
    }
  }
  for (const candidate of candidates) {
    const dir = path.resolve(candidate.endsWith('package.json') ? path.dirname(candidate) : candidate);
    const manifest = path.join(dir, 'package.json');
    if (!fs.existsSync(manifest)) continue;
    if (JSON.parse(fs.readFileSync(manifest, 'utf8')).version === '6.2.3') return require(dir);
  }
  throw new Blocked('Cần Newman 6.2.3 có sẵn hoặc N36_NEWMAN_MODULE trỏ tới thư mục Newman local');
}

function readCollection(file) {
  return JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
}

function hash(rows) {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}

function readOnly(db, work) {
  return db.voiClient(async (client) => {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    try {
      return await work(async (sql, params) => (await client.query(sql, params)).rows);
    } finally {
      await client.query('ROLLBACK');
    }
  });
}

async function snapshot(q) {
  const vouchers = (await q('SELECT to_jsonb(v) AS data FROM ma_giam_gia v ORDER BY id')).map((r) => r.data);
  const orders = await q('SELECT to_jsonb(d) AS data FROM don_hang d ORDER BY id');
  return {
    vouchers,
    orders: orders.length,
    voucherSha256: hash(vouchers),
    orderSha256: hash(orders),
    fixtureVouchers: vouchers.filter((r) => /^W12QA[0-9a-f]{12}[PF]$/.test(r.ma)).length,
    fixtureOrders: orders.filter((r) => /^W12QA[0-9a-f]{12}/.test(r.data.ma_don)).length,
  };
}

async function demoPassword(account, key) {
  const source = fs.readFileSync(path.join(root, 'backend/db/seed.sql'), 'utf8');
  const demo = [...source.matchAll(/'(0[0-9]{9,10})',\s*'[^']*',\s*crypt\('([^']*)',/g)]
    .find((match) => match[1] === account.sdt);
  const password = process.env[key] || demo?.[2];
  if (!password || !(await bcrypt.compare(password, account.mat_khau_hash))) {
    throw new Blocked('Thiếu mật khẩu demo phù hợp cho ' + key);
  }
  return password;
}

const LOCATED_ORDERS = `WITH completed AS (
    SELECT id, tao_luc, thanh_tien, timezone('Asia/Ho_Chi_Minh', hoan_tat_luc) AS local_time
      FROM don_hang WHERE trang_thai = 'HOAN_TAT' AND chi_nhanh_id = $3
  ), chosen AS (
    SELECT *, local_time::date AS ngay
      FROM completed WHERE local_time::date BETWEEN $1::date AND $2::date
  )`;

async function reportOracle(q, dates, branchId, branchName) {
  const args = [dates.tu, dates.den, branchId];
  const aggregate = 'count(*) AS so_don, sum(thanh_tien) AS doanh_thu, round(avg(thanh_tien)) AS gia_tri_tb';
  const days = await q(LOCATED_ORDERS + ' SELECT to_char(ngay, \'YYYY-MM-DD\') AS ngay, ' + aggregate +
    ' FROM chosen GROUP BY chosen.ngay ORDER BY chosen.ngay', args);
  const weeks = await q(LOCATED_ORDERS + `, by_week AS (
      SELECT *, ngay - (extract(isodow FROM ngay)::int - 1) AS thu_hai FROM chosen
    ) SELECT to_char(thu_hai, 'YYYY-MM-DD') AS tuan, ` + aggregate +
    ' FROM by_week GROUP BY thu_hai ORDER BY thu_hai', args);
  const branches = await q(LOCATED_ORDERS + ' SELECT ' + aggregate + ' FROM chosen HAVING count(*) > 0', args);
  const hours = await q(LOCATED_ORDERS + ` SELECT to_char(local_time, 'HH24')::int AS gio, count(*) AS so_don
    FROM chosen GROUP BY gio ORDER BY gio`, args);
  const top = await q(LOCATED_ORDERS + `, detail AS (
      SELECT i.mon_id, i.id, i.ten_mon, i.so_luong, i.thanh_tien, c.tao_luc
        FROM chosen c JOIN chi_tiet_don i ON i.don_hang_id = c.id
    ), latest AS (
      SELECT DISTINCT ON (mon_id) mon_id, ten_mon FROM detail ORDER BY mon_id, tao_luc DESC, id DESC
    ), totals AS (
      SELECT mon_id, sum(so_luong) AS so_luong_ban, sum(thanh_tien) AS doanh_thu FROM detail GROUP BY mon_id
    )
    SELECT mon_id, ten_mon, so_luong_ban, doanh_thu
      FROM totals JOIN latest USING (mon_id)
     ORDER BY so_luong_ban DESC, mon_id LIMIT 10`, args);
  if (!days.length || !top.length || !hours.length) throw new Blocked('Thiếu đơn hoàn tất cho phạm vi thử báo cáo');
  return { days, weeks, branches: branches.map((row) => ({ chi_nhanh_id: branchId, chi_nhanh_ten: branchName, ...row })), hours, top };
}

async function prepare(q, codes) {
  const data = await snapshot(q);
  const codesById = data.vouchers.filter((r) => r.id >= 1 && r.id <= 3).map((r) => r.ma);
  if (JSON.stringify(codesById) !== JSON.stringify(seedCodes) || data.orders !== 66 ||
      data.fixtureVouchers || data.fixtureOrders) {
    throw new Blocked('Baseline local cần 3 mã seed, 66 đơn và không có fixture QA còn lại');
  }
  const accounts = await q(`SELECT DISTINCT ON (vai_tro) sdt, mat_khau_hash, vai_tro, chi_nhanh_id
      FROM nguoi_dung WHERE NOT bi_khoa AND vai_tro IN ('CHU_CHUOI', 'QUAN_LY') ORDER BY vai_tro, id`);
  const owner = accounts.find((u) => u.vai_tro === 'CHU_CHUOI');
  const manager = accounts.find((u) => u.vai_tro === 'QUAN_LY');
  if (!owner || !manager) throw new Blocked('Thiếu tài khoản demo chủ chuỗi hoặc quản lý');
  const [fixture] = await q(`SELECT b.id AS table_id, b.ma_qr, c.ten AS branch_name, m.id AS item_id, mc.gia_co_ban
      FROM chi_nhanh c JOIN ban b ON b.chi_nhanh_id = c.id
      JOIN mon_chi_nhanh mc ON mc.chi_nhanh_id = c.id JOIN mon m ON m.id = mc.mon_id
     WHERE c.id = $1 AND c.dang_hoat_dong AND b.dang_dung AND m.dang_ban AND NOT mc.het_hang
       AND mc.gia_co_ban >= 5000 AND NOT EXISTS (
         SELECT 1 FROM mon_tuy_chon mt JOIN nhom_tuy_chon nt ON nt.id = mt.nhom_tuy_chon_id
          WHERE mt.mon_id = m.id AND nt.bat_buoc
       ) ORDER BY b.id, m.id LIMIT 1`, [manager.chi_nhanh_id]);
  const [otherBranch] = await q('SELECT id FROM chi_nhanh WHERE id <> $1 ORDER BY id LIMIT 1', [manager.chi_nhanh_id]);
  if (!fixture || !otherBranch || !/^[0-9a-f]{32}$/i.test(fixture.ma_qr)) {
    throw new Blocked('Thiếu bàn, món bán được hoặc chi nhánh dùng cho QA');
  }
  const [dates] = await q(`WITH days AS (
      SELECT timezone('Asia/Ho_Chi_Minh', hoan_tat_luc)::date AS ngay
        FROM don_hang WHERE trang_thai = 'HOAN_TAT'
    )
    SELECT to_char(greatest(min(ngay), max(ngay) - 366), 'YYYY-MM-DD') AS tu,
           to_char(max(ngay), 'YYYY-MM-DD') AS den, to_char(max(ngay) + 1, 'YYYY-MM-DD') AS empty
      FROM days`);
  if (!dates.tu || !dates.den) throw new Blocked('Thiếu khoảng có đơn hoàn tất');
  if (data.vouchers.some(({ ma }) => Object.values(codes).includes(ma))) throw new Blocked('Mã fixture đã tồn tại');
  const reports = await reportOracle(q, dates, manager.chi_nhanh_id, fixture.branch_name);
  const vars = {
    base: origin, ...codes, tu: dates.tu, den: dates.den, emptyDay: dates.empty,
    branchId: manager.chi_nhanh_id, otherBranchId: otherBranch.id, basePrice: fixture.gia_co_ban,
    tableId: fixture.table_id, itemId: fixture.item_id, maQr: fixture.ma_qr,
    ownerPhoneJson: JSON.stringify(owner.sdt),
    managerPhoneJson: JSON.stringify(manager.sdt),
    ownerPasswordJson: JSON.stringify(await demoPassword(owner, 'N36_QA_OWNER_PASSWORD')),
    managerPasswordJson: JSON.stringify(await demoPassword(manager, 'N36_QA_MANAGER_PASSWORD')),
    expectedDays: JSON.stringify(reports.days), expectedWeeks: JSON.stringify(reports.weeks),
    expectedBranches: JSON.stringify(reports.branches), expectedTop: JSON.stringify(reports.top),
    expectedHours: JSON.stringify(reports.hours),
    expectedVouchers: JSON.stringify([...data.vouchers].reverse().map((row) => ({
      ...row, tu_luc: new Date(row.tu_luc).toISOString(),
      den_luc: new Date(row.den_luc).toISOString(), tao_luc: new Date(row.tao_luc).toISOString(),
    }))),
    voucherFrom: new Date(Date.now() - 86400000).toISOString(),
    voucherTo: new Date(Date.now() + 86400000).toISOString(),
  };
  return { data, vars };
}

function resolveVariables(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(vars, key)) throw new Blocked('Thiếu biến runtime ' + key);
    return String(vars[key]);
  });
}

function prepareRequests(collection, vars, prefix, allowWrite) {
  const items = structuredClone(collection.item);
  for (const item of items) {
    const { request } = item;
    if (typeof request.url !== 'string') throw new Blocked('Collection cần URL dạng chuỗi');
    if (allowWrite && !request.url.startsWith(origin + '/__n36_qa/{{qa_session}}/')) {
      throw new Blocked('Collection ghi phải dùng URL loopback với đường dẫn phiên');
    }
    const url = new URL(resolveVariables(request.url, vars));
    if (url.origin !== origin || url.username || url.password || url.hash) throw new Blocked('URL ngoài phiên QA local');
    if (!allowWrite) url.pathname = prefix + url.pathname;
    if (!url.pathname.startsWith(prefix + '/')) throw new Blocked('Sai đường dẫn phiên QA');
    const route = url.pathname.slice(prefix.length);
    const method = request.method;
    let ok = (method === 'GET' && (readGet.has(route) || route === '/api/ban/' + vars.maQr)) ||
      (method === 'POST' && readPost.has(route));
    if (allowWrite && method === 'POST' && route === voucherPath) {
      const body = JSON.parse(resolveVariables(request.body.raw, vars));
      ok = [vars.percentCode, vars.fixedCode].includes(body.ma);
    }
    if (allowWrite && Number.isSafeInteger(vars.fixtureId) && vars.fixtureId > 0) {
      if (method === 'PUT' && route === voucherPath + '/' + vars.fixtureId) ok = true;
      if (method === 'PATCH' && route === voucherPath + '/' + vars.fixtureId + '/bat-tat') ok = true;
    }
    if (!ok) throw new Blocked('Request nằm ngoài phạm vi QA đã duyệt');
    request.url = url.href;
    if (request.body?.raw) request.body.raw = resolveVariables(request.body.raw, vars);
  }
  return { ...collection, item: items };
}

async function runNewman(newman, group, collection, vars, prefix, allowed, write = false) {
  const prepared = prepareRequests(collection, vars, prefix, write);
  for (const { request } of prepared.item) {
    const url = new URL(request.url);
    allowed.add(request.method + ' ' + url.pathname + url.search);
  }
  let summary;
  try {
    summary = await new Promise((resolve, reject) => {
      newman.run({
        collection: prepared, ignoreRedirects: true, reporters: [],
        environment: { values: Object.entries(vars).map(([key, value]) => ({ key, value: String(value) })) },
        iterationCount: 1, timeoutRequest: 30000, timeoutScript: 5000,
      }, (err, result) => err ? reject(err) : resolve(result));
    });
  } finally {
    allowed.clear();
  }
  const stats = summary.run.stats;
  const results = summary.run.executions.map((entry) => ({
    name: entry.item.name, status: entry.response?.code,
    assertions: (entry.assertions || []).map((a) => ({
      name: a.assertion, result: a.skipped ? 'SKIP' : a.error ? 'FAIL' : 'PASS',
    })),
  }));
  const passed = results.filter((r) => r.status && r.assertions.length &&
    r.assertions.every((a) => a.result === 'PASS')).length;
  const skipped = prepared.item.length - results.length;
  console.log(JSON.stringify({
    group, requests: stats.requests.total, requestPass: passed,
    requestFail: results.length - passed, requestSkip: skipped,
    assertions: stats.assertions.total,
    assertionPass: stats.assertions.total - stats.assertions.failed - (stats.assertions.skipped || 0),
    assertionFail: stats.assertions.failed, assertionSkip: stats.assertions.skipped || 0,
    results,
  }));
  if (summary.run.failures.length || passed !== prepared.item.length) throw new Error('Newman ' + group + ' không đạt');
  for (const { key, value } of summary.environment.toJSON().values) {
    if (value != null) vars[key] = value;
  }
}

async function main() {
  const extra = process.argv.slice(2);
  if (extra.length > 1 || (extra.length && extra[0] !== '--write')) throw new Blocked('Chỉ chấp nhận cờ --write');
  const write = extra.length === 1;
  for (const key of ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'all_proxy']) {
    delete process.env[key];
  }
  process.env.NO_PROXY = host;
  process.env.no_proxy = host;
  const newman = loadNewman();
  const db = caiDatDbKiemThu();
  const randomCode = 'W12QA' + randomBytes(6).toString('hex');
  const codes = { percentCode: randomCode + 'P', fixedCode: randomCode + 'F', missingCode: randomCode + 'N' };
  const { data: before, vars } = await readOnly(db, (q) => prepare(q, codes));
  vars.qa_session = randomBytes(24).toString('hex');
  const prefix = '/__n36_qa/' + vars.qa_session;
  const allowed = new Set();
  const pending = new Set();
  const cleanupQuery = db.truyVan;
  let acceptingQueries = true;
  const track = (fn) => (...args) => {
    if (!acceptingQueries) return Promise.reject(new Error('Phiên HTTP QA đã đóng'));
    const task = fn(...args);
    pending.add(task);
    task.then(() => pending.delete(task), () => pending.delete(task));
    return task;
  };
  db.pool.query = track(db.pool.query);
  db.truyVan = track(db.truyVan);
  db.trongGiaoDich = track(db.trongGiaoDich);
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  delete process.env.JWT_EXPIRES_IN;
  const app = require('../src/app');
  const server = http.createServer((req, res) => {
    if (req.headers.host !== host + ':' + port || !allowed.has(req.method + ' ' + req.url)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end('{"error":{"code":"QA_SESSION_REQUIRED","message":"Invalid QA session"}}');
      return;
    }
    req.url = req.url.slice(prefix.length);
    app(req, res);
  });
  let cleanupNeeded = false;
  // Handler ứng dụng có thể ghi chi tiết lỗi. Chỉ phát kết quả Newman đã lọc trong tiến trình QA.
  const logError = console.error;
  console.error = () => {};
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, host, resolve);
    });
    console.log(JSON.stringify({ qa: 'local', origin, write, branchId: vars.branchId, tu: vars.tu, den: vars.den,
      orders: JSON.parse(vars.expectedDays).reduce((sum, row) => sum + row.so_don, 0),
      revenue: JSON.parse(vars.expectedDays).reduce((sum, row) => sum + row.doanh_thu, 0) }));
    await runNewman(newman, 'read', readCollection('postman_collection.json'), vars, prefix, allowed);
    if (write) {
      const collection = readCollection('postman/week12-voucher-write.postman_collection.json');
      cleanupNeeded = true;
      await runNewman(newman, 'write-create', { ...collection, item: collection.item.slice(0, 3) }, vars, prefix, allowed, true);
      const created = JSON.parse(vars.createdFixed);
      assert.ok(Number.isSafeInteger(created.id) && created.id > 0 && created.ma === codes.fixedCode);
      const [verified] = await readOnly(db, (q) =>
        q('SELECT id FROM ma_giam_gia WHERE id = $1 AND ma = $2', [created.id, codes.fixedCode]));
      assert.equal(verified?.id, created.id);
      vars.fixtureId = created.id;
      await runNewman(newman, 'write-update', { ...collection, item: collection.item.slice(3) }, vars, prefix, allowed, true);
    }
  } finally {
    try {
      allowed.clear();
      // Request bị ngắt socket có thể còn handler async. Chặn truy vấn mới và đợi truy vấn đang chạy.
      acceptingQueries = false;
      try {
        if (server.listening) await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
      } finally {
        while (pending.size) await Promise.allSettled([...pending]);
        try {
          if (cleanupNeeded) {
            await cleanupQuery('DELETE FROM ma_giam_gia WHERE ma = ANY($1::text[])', [[codes.percentCode, codes.fixedCode]]);
          }
        } finally {
          const after = await readOnly(db, snapshot);
          const same = before.voucherSha256 === after.voucherSha256 && before.orderSha256 === after.orderSha256;
          const summarize = ({ vouchers, ...data }) => ({ vouchers: vouchers.length, ...data });
          console.log(JSON.stringify({ snapshot: { before: summarize(before), after: summarize(after), same } }));
          assert.ok(same && !after.fixtureVouchers && !after.fixtureOrders, 'Snapshot sau cleanup không khớp');
        }
      }
    } finally {
      console.error = logError;
    }
  }
}

main().catch((err) => {
  const blocked = err instanceof Blocked || err.code === 'EADDRINUSE';
  const reason = err instanceof Blocked ? err.message : err.code === 'EADDRINUSE'
    ? 'Cổng QA đã bị chiếm' : /^Newman (read|write-create|write-update) không đạt$/.test(err.message)
      ? err.message : 'Lỗi launcher, guard, dữ liệu hoặc cleanup';
  console.log(JSON.stringify({ outcome: blocked ? 'BLOCKED' : 'FAIL', reason }));
  process.exitCode = 1;
});
