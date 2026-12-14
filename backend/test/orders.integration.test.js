const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');

const enabled = process.env.N36_ORDER_SQL_TEST === '1';
let db;
let http;
let baseline;
let failed = false;

before(async () => {
  if (!enabled) return;
  db = require('./support/orderIntegration');
  try {
    await db.preflight();
    baseline = await db.snapshot('suite-baseline-session-check');
    http = await db.createHttp();
  } catch (error) {
    throw failure('suite-setup', error);
  }
});

after(async (t) => {
  if (!http) return;
  let phase = 'suite-close';
  try {
    await http.close();
    phase = 'suite-final-preflight';
    await db.preflight();
    phase = 'suite-final-snapshot';
    assertSameSnapshot(await db.snapshot('suite-final-snapshot-session-check'), baseline);
  } catch (error) {
    throw failure(phase, error);
  } finally {
    reportMaintenance(t);
  }
});

function assertSameSnapshot(actual, expected) {
  db.assertSnapshot(actual, expected);
}

function reportMaintenance(t) {
  for (const event of db.takeMaintenanceEvents()) t.diagnostic('PG maintenance ' + JSON.stringify(event));
}

function failure(phase, error) {
  // PostgreSQL details and assertion messages may include raw IDs, keys or values.
  const site = error.stack?.match(/(?:orders\.integration\.test|orderIntegration)\.js:\d+:\d+/)?.[0];
  const diagnostic = error.diagnostic || {
    invariant: 'operation-completed', code: error.code || error.name, constraint: error.constraint, site,
  };
  return new Error(JSON.stringify({ stage: phase, ...diagnostic, phase: diagnostic.phase || phase }));
}

function scenario(name, run, { fixture = true } = {}) {
  test(name, { skip: !enabled && 'N36_ORDER_SQL_TEST=1' }, async (t) => {
    if (failed) {
      t.skip('Stopped after a preceding failure');
      return;
    }
    let f;
    let phase = 'fixture-setup';
    const errors = [];
    try {
      if (fixture) f = await db.createFixture();
      phase = 'test-body';
      await run(f, t);
    } catch (error) {
      errors.push(failure(phase, error));
    }
    try {
      phase = 'drain';
      const drainWaited = await http.drain();
      phase = 'cleanup-sql';
      const cleanupWaited = f ? await f.cleanup(baseline) : 0;
      phase = 'after-cleanup-snapshot';
      assertSameSnapshot(await db.snapshot('after-cleanup-snapshot-session-check'), baseline);
      if (f) t.diagnostic('Fixture cleanup ' + JSON.stringify({ precommit_tables: 19, postcommit_tables: 19,
        fixture_remaining: 0, other_sessions: 0 }));
      if (drainWaited || cleanupWaited) {
        t.diagnostic('Session exit ' + JSON.stringify({ drainWaited, cleanupWaited, remaining: 0 }));
      }
    } catch (error) {
      errors.push(failure(phase, error));
    } finally {
      reportMaintenance(t);
    }
    if (!errors.length) return;
    failed = true;
    for (const error of errors) t.diagnostic(JSON.stringify({ case: name, ...JSON.parse(error.message) }));
    if (errors.length === 1) throw errors[0];
    throw new AggregateError(errors, 'Test and teardown both failed');
  });
}

function item(f, changes = {}) {
  return { mon_id: f.dish, so_luong: 2, tuy_chon_id: [f.options[0]], topping_id: [f.toppings[0]], ...changes };
}

function cart(f, changes = {}, site = 0) {
  return { ban_id: f.sites[site].board, mon: [item(f)], ...changes };
}

function order(f, changes = {}, site = 0) {
  return { ma_client: f.uuid(), ...cart(f, changes, site) };
}

function post(path, body, options) {
  return http.call('POST', '/api/' + path, body, options);
}

const submit = (body, options) => post('don-hang', body, options);
const quote = (body, options) => post('don-hang/tam-tinh', body, options).promise;
const check = (body, options) => post('ma-giam-gia/kiem-tra', body, options).promise;

function result(response, status, code, additionalKeys = []) {
  assert.equal(response.status, status, 'HTTP status, observed business code ' + (response.body?.error?.code || 'none'));
  if (!code) return response.body;
  assert.deepEqual(Object.keys(response.body).sort(), ['error', ...additionalKeys].sort());
  assert.deepEqual(Object.keys(response.body.error).sort(), ['code', 'message']);
  assert.equal(response.body.error.code, code);
  assert.equal(typeof response.body.error.message, 'string');
  return response.body;
}

function money(dto) {
  return [dto.tong_tien_hang, dto.tien_giam, dto.thanh_tien];
}

function dto(response, status) {
  const body = result(response, status);
  assert.deepEqual(Object.keys(body).sort(), ['id', 'ma_don', 'thanh_tien', 'tien_giam', 'tong_tien_hang', 'trang_thai']);
  assert.ok(Number.isSafeInteger(body.id) && body.id > 0);
  assert.equal(typeof body.ma_don, 'string');
  return body;
}

async function expectedPrice(body) {
  const site = await db.one('SELECT chi_nhanh_id FROM ban WHERE id=$1', [body.ban_id]);
  const lines = [];
  for (const line of body.mon || body.items) {
    const dish = await db.one(`
      SELECT m.ten, p.gia_co_ban::text AS base_price
        FROM mon m JOIN mon_chi_nhanh p ON p.mon_id=m.id
       WHERE m.id=$1 AND p.chi_nhanh_id=$2
    `, [line.mon_id, site.chi_nhanh_id]);
    const { rows: options } = await db.query(
      'SELECT id, ten, phu_thu::text AS price FROM tuy_chon WHERE id=ANY($1::bigint[]) ORDER BY id',
      [line.tuy_chon_id || []]);
    const { rows: toppings } = await db.query(
      'SELECT id, ten, gia::text AS price FROM topping WHERE id=ANY($1::bigint[]) ORDER BY id',
      [line.topping_id || []]);
    const base = BigInt(dish.base_price);
    const fee = [...options, ...toppings].reduce((sum, entry) => sum + BigInt(entry.price), 0n);
    lines.push({ line, dish, options, toppings, base, fee, total: (base + fee) * BigInt(line.so_luong) });
  }
  const sum = lines.reduce((current, line) => current + line.total, 0n);
  const code = body.ma_giam_gia?.trim();
  const voucher = code ? await db.one('SELECT id, loai_giam, gia_tri::text, giam_toi_da::text FROM ma_giam_gia WHERE ma=$1', [code]) : null;
  let discount = 0n;
  if (voucher) {
    const value = BigInt(voucher.gia_tri);
    let raw = voucher.loai_giam === 'PHAN_TRAM' ? sum * value / 100n : value;
    if (voucher.giam_toi_da !== null && BigInt(voucher.giam_toi_da) < raw) raw = BigInt(voucher.giam_toi_da);
    const rounded = raw - raw % 1000n;
    discount = rounded > sum ? sum : rounded;
  }
  return { site, lines, voucher, numbers: [sum, discount, sum - discount].map(Number) };
}

async function stored(uuid) {
  const header = await db.one('SELECT * FROM don_hang WHERE ma_client=$1', [uuid]);
  if (!header) return null;
  const { rows: detail } = await db.query('SELECT * FROM chi_tiet_don WHERE don_hang_id=$1 ORDER BY id', [header.id]);
  const { rows: picks } = await db.query(`
    SELECT s.* FROM chi_tiet_don_tuy_chon s JOIN chi_tiet_don d ON d.id=s.chi_tiet_don_id
      WHERE d.don_hang_id=$1 ORDER BY s.id
  `, [header.id]);
  const { rows: logs } = await db.query('SELECT * FROM don_hang_log WHERE don_hang_id=$1 ORDER BY id', [header.id]);
  // The UUID is a guest capability and must never be disclosed by assertion output.
  delete header.ma_client;
  return { header, detail, picks, logs };
}

async function verifyStored(payload, body, f, price, principal = null, { legacy = false } = {}) {
  const found = await stored(payload.ma_client);
  assert.ok(found, 'The committed order is visible to a separate PostgreSQL session');
  const { header, detail, picks, logs } = found;
  const site = f.sites.find((site) => site.branch === price.site.chi_nhanh_id);
  assert.deepEqual(money(header), price.numbers);
  assert.deepEqual(money(body), price.numbers);
  assert.deepEqual([header.id, header.ma_don, header.trang_thai], [body.id, body.ma_don, 'CHO_PHA']);
  assert.deepEqual([header.chi_nhanh_id, header.ban_id, header.ca_lam_id, header.khach_id, header.ma_giam_gia_id,
    header.phuong_thuc_tt, header.ghi_chu], [site.branch, payload.ban_id, legacy ? null : site.shift, principal,
    price.voucher?.id ?? null, payload.phuong_thuc_tt ?? 'TIEN_MAT', payload.ghi_chu?.trim() || null]);
  assert.equal(detail.length, price.lines.length);
  assert.equal(logs.length, 1);
  assert.deepEqual([logs[0].tu_trang_thai, logs[0].den_trang_thai, logs[0].nguoi_dung_id], [null, 'CHO_PHA', principal]);
  for (const [i, expected] of price.lines.entries()) {
    const line = detail[i];
    assert.deepEqual([line.mon_id, line.ten_mon, line.don_gia, line.phu_thu,
      line.so_luong, line.thanh_tien, line.ghi_chu], [expected.line.mon_id, expected.dish.ten,
      Number(expected.base), Number(expected.fee), expected.line.so_luong, Number(expected.total),
      expected.line.ghi_chu?.trim() || null]);
    const actualPicks = picks.filter((pick) => pick.chi_tiet_don_id === line.id)
      .map((pick) => [pick.tuy_chon_id, pick.topping_id, pick.ten_snapshot, pick.phu_thu_snapshot]).sort();
    const expectedPicks = [...expected.options.map((o) => [o.id, null, o.ten, Number(o.price)]),
      ...expected.toppings.map((t) => [null, t.id, t.ten, Number(t.price)])].sort();
    assert.deepEqual(actualPicks, expectedPicks);
  }
  return found;
}

const uses = async (voucher) => (await db.one('SELECT da_dung FROM ma_giam_gia WHERE id=$1', [voucher.id])).da_dung;

function verifyQuote(actual, expected) {
  assert.equal(actual.ban.chi_nhanh_id, expected.site.chi_nhanh_id);
  assert.deepEqual(money(actual), expected.numbers);
  assert.deepEqual(actual.chi_tiet.map((line) =>
    [line.mon_id, line.ten_mon, line.don_gia, line.phu_thu, line.so_luong, line.thanh_tien]),
  expected.lines.map((entry) => [entry.line.mon_id, entry.dish.ten, Number(entry.base),
    Number(entry.fee), entry.line.so_luong, Number(entry.total)]));
}

function falsePrices() {
  return { gia: {}, don_gia: '1', gia_co_ban: -1, phu_thu: false, thanh_tien: 1,
    tong_tien: null, tong_tien_hang: [], tien_giam: 'free' };
}

scenario('A01 branch price is selected by table on real quote', async (f) => {
  const prices = [];
  for (const [i, site] of f.sites.entries()) {
    const body = cart(f, { chi_nhanh_id: f.sites[1 - i].branch }, i);
    assert.equal(body.ban_id, site.board);
    const expected = await expectedPrice(body);
    verifyQuote(result(await quote(body), 200), expected);
    prices.push(expected.numbers[0]);
  }
  assert.deepEqual(prices, [72600, 96600]);
});

scenario('A02 two real orders ignore eight client prices and persist exact snapshots', async (f) => {
  const principal = f.customers[0];
  const clean = order(f, { ma_giam_gia: f.voucher.ma });
  const forged = order(f, { ...falsePrices(), ma_giam_gia: f.voucher.ma, mon: [item(f, falsePrices())] });
  const expected = await expectedPrice(clean);
  assert.deepEqual(expected.numbers, [72600, 10000, 62600]);
  for (const body of [clean, forged]) {
    const actual = dto(await submit(body, { token: http.token(principal) }).promise, 201);
    await verifyStored(body, actual, f, expected, principal);
  }
  assert.equal(await uses(f.voucher), 2);
});

scenario('A03 zero base price, duplicates, quantities and both payment methods', async (f) => {
  const free = item(f, { mon_id: f.zero, so_luong: 5, tuy_chon_id: [], topping_id: [] });
  const withFee = item(f, { mon_id: f.zero, so_luong: 99 });
  for (const payment of ['TIEN_MAT', 'CHUYEN_KHOAN']) {
    const body = order(f, { phuong_thuc_tt: payment, mon: [free, withFee, withFee, item(f)] });
    const expected = await expectedPrice(body);
    assert.deepEqual(expected.lines.map((line) => Number(line.total)), [0, 722700, 722700, 72600]);
    await verifyStored(body, dto(await submit(body).promise, 201), f, expected);
  }
});

scenario('A04 required and multiple groups with invalid options and toppings', async (f) => {
  for (const bat_buoc of [false, true]) {
    for (const chon_nhieu of [false, true]) {
      await f.change('nhom_tuy_chon', f.group, { bat_buoc, chon_nhieu });
      for (const ids of [[], f.options.slice(0, 1), f.options.slice(0, 2)]) {
        const body = cart(f, { mon: [item(f, { tuy_chon_id: ids })] });
        if ((bat_buoc && ids.length === 0) || (!chon_nhieu && ids.length > 1)) {
          result(await quote(body), 400, 'TUY_CHON_KHONG_HOP_LE');
        } else {
          verifyQuote(result(await quote(body), 200), await expectedPrice(body));
        }
      }
    }
  }
  for (const ids of [[f.options[2]], [f.options[3]], [f.options[0], f.options[0]]]) {
    result(await quote(cart(f, { mon: [item(f, { tuy_chon_id: ids })] })), 400, 'TUY_CHON_KHONG_HOP_LE');
  }
  for (const ids of [[f.toppings[2]], [f.toppings[3]], [f.toppings[0], f.toppings[0]]]) {
    result(await quote(cart(f, { mon: [item(f, { topping_id: ids })] })), 400, 'TOPPING_KHONG_HOP_LE');
  }
});

scenario('A05 invalid catalog and operating conditions, quote and check without a shift', async (f) => {
  const site = f.sites[0];
  async function denied(status, code, mon_id = f.dish) {
    const body = order(f, { mon: [item(f, { mon_id })] });
    result(await quote(body), status, code);
    result(await submit(body).promise, status, code);
    assert.equal(await stored(body.ma_client), null);
  }
  await denied(400, 'MON_KHONG_BAN_TAI_CN', f.unavailable);
  await f.change('mon', f.dish, { dang_ban: false });
  await denied(400, 'MON_KHONG_BAN_TAI_CN');
  await f.change('mon', f.dish, { dang_ban: true });
  await f.price(f.dish, site.branch, 29000, true);
  await denied(400, 'MON_HET_HANG');
  await f.price(f.dish, site.branch, 29000);
  await f.change('ban', site.board, { dang_dung: false });
  await denied(400, 'BAN_KHONG_HOP_LE');
  await f.change('ban', site.board, { dang_dung: true });
  await f.change('chi_nhanh', site.branch, { dang_hoat_dong: false });
  await denied(409, 'CHI_NHANH_TAM_NGHI');
  await f.change('chi_nhanh', site.branch, { dang_hoat_dong: true });
  await f.change('ca_lam', site.shift, { trang_thai: 'DA_DONG', dong_luc: new Date() });
  result(await quote(cart(f)), 200);
  assert.equal(result(await check(cart(f, { ma: f.voucher.ma })), 200).hop_le, true);
  const body = order(f);
  result(await submit(body).promise, 409, 'CHUA_MO_CA');
  assert.equal(await stored(body.ma_client), null);
});

scenario('A06 real create recalculates after price changes between quote and submit', async (f) => {
  const body = order(f);
  assert.deepEqual(money(result(await quote(body), 200)), [72600, 0, 72600]);
  await f.price(f.dish, f.sites[0].branch, 37000);
  const oracle = await expectedPrice(body);
  assert.deepEqual(oracle.numbers, [88600, 0, 88600]);
  await verifyStored(body, dto(await submit(body).promise, 201), f, oracle);
});

scenario('A07 catalog and voucher changes leave historical snapshots unchanged', async (f) => {
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const oracle = await expectedPrice(body);
  const actual = dto(await submit(body).promise, 201);
  const history = await verifyStored(body, actual, f, oracle);
  await f.change('mon', f.dish, { ten: history.detail[0].ten_mon + '-updated' });
  await f.price(f.dish, f.sites[0].branch, 50000);
  await f.change('tuy_chon', f.options[0], { ten: oracle.lines[0].options[0].ten + '-updated', phu_thu: 9200 });
  await f.change('topping', f.toppings[0], { ten: oracle.lines[0].toppings[0].ten + '-updated', gia: 4800 });
  await f.change('ma_giam_gia', f.voucher.id, { gia_tri: 40 });
  assert.notDeepEqual((await expectedPrice(body)).numbers, oracle.numbers);
  assert.deepEqual(dto(await submit(body).promise, 200), actual);
  assert.deepEqual(await stored(body.ma_client), history);
  assert.equal(await uses(f.voucher), 1);
});

scenario('A08 money boundary allowed by schema and out-of-range BIGINT voucher', async (f) => {
  await f.price(f.dish, f.sites[0].branch, 10000000);
  await f.change('tuy_chon', f.options[0], { phu_thu: 1000000 });
  await f.change('topping', f.toppings[0], { gia: 1000000 });
  const input = order(f, { mon: [item(f, { so_luong: 99 })] });
  const oracle = await expectedPrice(input);
  assert.deepEqual(oracle.numbers, [1188000000, 0, 1188000000]);
  await verifyStored(input, dto(await submit(input).promise, 201), f, oracle);
  const big = await f.addVoucher({ loai_giam: 'SO_TIEN', gia_tri: '9007199254740993' });
  assert.equal((await db.one('SELECT gia_tri::text FROM ma_giam_gia WHERE id=$1', [big.id])).gia_tri, '9007199254740993');
  const body = order(f, { ma_giam_gia: big.ma });
  const before = await db.snapshot();
  result(await check({ ...body, ma: big.ma }), 500, 'INTERNAL');
  result(await quote(body), 500, 'INTERNAL');
  result(await submit(body).promise, 500, 'INTERNAL');
  assertSameSnapshot(await db.snapshot(), before);
});

scenario('B01 B02 six business voucher outcomes, trim and case sensitivity', async (f) => {
  const off = await f.addVoucher({ dang_bat: false });
  const expired = await f.addVoucher({ den_luc: '2001-01-01T00:00:00.000Z' });
  const exhausted = await f.addVoucher({ so_luot_toi_da: 1, da_dung: 1 });
  const minimum = await f.addVoucher({ don_toi_thieu: 100000 });
  const body = cart(f, { ma: ' ' + f.voucher.ma + ' ', ma_giam_gia: ' ' + f.voucher.ma + ' ' });
  const oracle = await expectedPrice(body);
  assert.deepEqual(result(await check(body), 200), { hop_le: true, so_tien_giam: oracle.numbers[1], thanh_tien: oracle.numbers[2] });
  const cases = [
    [f.voucher.ma.toLowerCase(), 0, 'MA_KHONG_TON_TAI'], [off.ma, 0, 'MA_TAT'],
    [expired.ma, 0, 'MA_HET_HAN'], [exhausted.ma, 0, 'MA_HET_LUOT'],
    [minimum.ma, 0, 'CHUA_DU_DIEU_KIEN'], [f.localVoucher.ma, 1, 'MA_KHONG_AP_DUNG'],
  ];
  const initial = await db.snapshot();
  for (const [code, site, error] of cases) {
    const candidate = order(f, { ma: code, ma_giam_gia: code }, site);
    const json = result(await check(candidate), 200);
    assert.deepEqual([json.hop_le, json.so_tien_giam, json.thanh_tien, json.loi.code],
      [false, 0, [72600, 96600][site], error]);
    assert.deepEqual(Object.keys(json.loi).sort(), ['code', 'message']);
    result(await quote(candidate), 400, error);
    result(await submit(candidate).promise, 400, error);
  }
  assertSameSnapshot(await db.snapshot(), initial);
});

scenario('B03 B04 percentage, cap, floor, clamp and quote/check read-only on all 19 tables', async (f) => {
  const cap = await f.addVoucher({ gia_tri: 55, giam_toi_da: 7500, don_toi_thieu: 72600 });
  const clamp = await f.addVoucher({ loai_giam: 'SO_TIEN', gia_tri: 99900 });
  const zero = await f.addVoucher({ loai_giam: 'SO_TIEN', gia_tri: 999 });
  const cases = [[f.voucher, 10000], [f.localVoucher, 6000], [cap, 7000], [clamp, 72600], [zero, 0]];
  const initial = await db.snapshot();
  for (const [voucher, discount] of cases) {
    const body = cart(f, { ma: voucher.ma, ma_giam_gia: voucher.ma });
    const oracle = await expectedPrice(body);
    assert.equal(oracle.numbers[1], discount);
    verifyQuote(result(await quote(body), 200), oracle);
    assert.deepEqual(result(await check(body), 200),
      { hop_le: true, so_tien_giam: discount, thanh_tien: oracle.numbers[2] });
    assert.equal(await uses(voucher), 0);
  }
  assertSameSnapshot(await db.snapshot(), initial);
});

scenario('B05 input aliases, malformed JSON, payment and real JWT roles', async (f) => {
  const { mon, ...body } = cart(f, { ma: f.voucher.ma, ...falsePrices() });
  const alias = { ...body, items: mon };
  assert.deepEqual(money(result(await quote(alias), 200)), money(result(await quote({ ...body, mon }), 200)));
  assert.equal(result(await check(alias), 200).hop_le, true);
  for (const bad of [{ ...alias, mon }, { ...alias, ban_id: String(body.ban_id) }, { ...alias, items: [null] }]) {
    for (const request of [quote(bad), check(bad), submit({ ma_client: f.uuid(), ...bad }).promise]) {
      result(await request, 400, 'VALIDATION');
    }
  }
  for (const request of [quote('{', { raw: true }), check('{', { raw: true }), submit('{', { raw: true }).promise]) {
    result(await request, 400, 'VALIDATION');
  }
  const candidate = { ...alias, ma_client: f.uuid() };
  const cases = [
    [http.token(f.owner), 403, 'FORBIDDEN'], [http.token(f.sites[0].manager), 403, 'FORBIDDEN'],
    ['invalid', 401, 'UNAUTHORIZED'], [http.token(f.customers[0], { expiresIn: -1 }), 401, 'UNAUTHORIZED'],
    [http.token(f.customers[2]), 403, 'TAI_KHOAN_BI_KHOA'],
  ];
  const before = await db.snapshot();
  for (const [token, status, code] of cases) {
    const request = submit(candidate, { token });
    result(await request.promise, status, code);
    assert.ok(!request.trace.some(({ sql }) => db.SQL.replay.test(sql)), 'JWT gate precedes UUID lookup');
  }
  result(await submit({ ...candidate, phuong_thuc_tt: 'INVALID' }).promise, 400, 'VALIDATION');
  assertSameSnapshot(await db.snapshot(), before);
  await verifyStored(candidate, dto(await submit(candidate).promise, 201), f, await expectedPrice(candidate));
  const signed = { ...candidate, ma_client: f.uuid(), khach_id: f.customers[1] };
  await verifyStored(signed, dto(await submit(signed, { token: http.token(f.customers[0]) }).promise, 201),
    f, await expectedPrice(signed), f.customers[0]);
});

function shiftCall(f, options = {}) {
  const site = f.sites[0];
  return http.call('PATCH', '/api/ca-lam/' + site.shift + '/chot',
    { tien_mat_thuc_te: 20000, tien_ck_thuc_te: 0 }, { token: http.token(site.manager), ...options });
}

async function closeFixtureOrder(f, body) {
  const { rowCount } = await db.query(`
    UPDATE don_hang SET trang_thai='HOAN_TAT', hoan_tat_luc=now()
      WHERE ma_client=$1 AND ban_id=$2 AND chi_nhanh_id=$3 AND ca_lam_id=$4
  `, [body.ma_client, f.sites[0].board, f.sites[0].branch, f.sites[0].shift]);
  assert.equal(rowCount, 1);
}

function verifyRollback(request, pattern, { before = false, constraint } = {}) {
  const fault = request.trace.find(({ sql, error }) => pattern.test(sql) && error);
  assert.ok(fault, 'A real transaction reached the failure point');
  if (constraint) assert.deepEqual([fault.error, fault.constraint], ['23505', constraint]);
  else assert.equal(fault.error, 'INTERNAL');
  if (before) assert.equal(fault.command, undefined);
  const transaction = request.trace.filter(({ pid }) => pid === fault.pid);
  assert.equal(transaction[0].command, 'BEGIN');
  assert.equal(transaction.at(-1).command, 'ROLLBACK');
  assert.ok(!transaction.some(({ command }) => command === 'COMMIT'));
  return fault;
}

function verifyCommit(request) {
  const commit = request.trace.find(({ command }) => command === 'COMMIT');
  assert.ok(commit, 'The adapter awaited a real COMMIT');
  assert.ok(request.trace.some(({ pid, command }) => pid === commit.pid && command === 'BEGIN'));
  return commit;
}

scenario('C01 C02 exact six-field DTO and normalized multiset replay', async (f) => {
  const line = item(f, { tuy_chon_id: f.options.slice(0, 2), topping_id: f.toppings.slice(0, 2), ghi_chu: '  ice  ' });
  const zero = item(f, { mon_id: f.zero, ghi_chu: null });
  const body = order(f, { ma_giam_gia: f.voucher.ma, ghi_chu: '  take away  ', mon: [line, line, zero] });
  const token = http.token(f.customers[0]);
  const initial = dto(await submit(body, { token }).promise, 201);
  await verifyStored(body, initial, f, await expectedPrice(body), f.customers[0]);
  const before = await db.snapshot();
  const differentOrder = { ...line, ...falsePrices(), ghi_chu: 'ice',
    tuy_chon_id: [...line.tuy_chon_id].reverse(), topping_id: [...line.topping_id].reverse() };
  const replay = { ...body, ...falsePrices(), ma_client: ' ' + body.ma_client.toUpperCase() + ' ',
    mon: [{ ...zero, ghi_chu: '  ' }, differentOrder, differentOrder],
    ghi_chu: 'take away', phuong_thuc_tt: 'TIEN_MAT', ma_giam_gia: ' ' + f.voucher.ma + ' ' };
  assert.deepEqual(dto(await submit(replay, { token: http.token(f.customers[0]) }).promise, 200), initial);
  result(await submit({ ...replay, mon: replay.mon.slice(0, 2) }, { token }).promise, 409, 'MA_CLIENT_XUNG_DOT');
  assertSameSnapshot(await db.snapshot(), before);
  assert.equal(await uses(f.voucher), 1);
});

scenario('C03 changed table, branch, cart, notes, voucher and payment never disclose the old order', async (f) => {
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  dto(await submit(body).promise, 201);
  const before = await db.snapshot();
  const overrides = [{ ban_id: f.sites[0].spare }, { ban_id: f.sites[1].board },
    { ghi_chu: 'different order note' }, { ma_giam_gia: f.localVoucher.ma }, { phuong_thuc_tt: 'CHUYEN_KHOAN' }];
  for (const detail of [{ mon_id: f.zero }, { so_luong: 3 }, { tuy_chon_id: [f.options[1]] },
    { topping_id: [f.toppings[1]] }, { ghi_chu: 'different line note' }]) {
    overrides.push({ mon: [item(f, detail)] });
  }
  for (const change of overrides) result(await submit({ ...body, ...change }).promise, 409, 'MA_CLIENT_XUNG_DOT');
  assertSameSnapshot(await db.snapshot(), before);
});

scenario('C04 guest and customer principals are bound before replay', async (f) => {
  const [customer, other] = f.customers;
  const signed = order(f, { khach_id: other, ma_giam_gia: f.voucher.ma });
  const guest = order(f, { khach_id: customer });
  const signedDto = dto(await submit(signed, { token: http.token(customer) }).promise, 201);
  const guestDto = dto(await submit(guest).promise, 201);
  await verifyStored(signed, signedDto, f, await expectedPrice(signed), customer);
  await verifyStored(guest, guestDto, f, await expectedPrice(guest));
  const before = await db.snapshot();
  result(await submit(signed).promise, 409, 'MA_CLIENT_XUNG_DOT');
  result(await submit(signed, { token: http.token(other) }).promise, 409, 'MA_CLIENT_XUNG_DOT');
  result(await submit(guest, { token: http.token(customer) }).promise, 409, 'MA_CLIENT_XUNG_DOT');
  const invalid = submit(signed, { token: 'invalid' });
  result(await invalid.promise, 401, 'UNAUTHORIZED');
  assert.ok(!invalid.trace.some(({ sql }) => db.SQL.replay.test(sql)));
  assert.deepEqual(dto(await submit(signed, { token: http.token(customer) }).promise, 200), signedDto);
  assert.deepEqual(dto(await submit({ ...guest, khach_id: other, ghi_chu: '  ' }).promise, 200), guestDto);
  assertSameSnapshot(await db.snapshot(), before);
});

scenario('C05 replay survives closed shift, inactive branch/table, stock, pricing and voucher changes', async (f) => {
  const site = f.sites[0];
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const initial = dto(await submit(body).promise, 201);
  const terminal = { ...initial, trang_thai: 'HOAN_TAT' };
  await closeFixtureOrder(f, body);
  assert.deepEqual(dto(await submit(body).promise, 200), terminal);
  const actions = [
    async () => result(await shiftCall(f).promise, 200),
    () => f.change('ban', site.board, { dang_dung: false }),
    () => f.change('chi_nhanh', site.branch, { dang_hoat_dong: false }),
    () => f.price(f.dish, site.branch, 30000, true),
    () => f.change('ma_giam_gia', f.voucher.id, { dang_bat: false }),
    () => f.change('ma_giam_gia', f.voucher.id, { dang_bat: true, den_luc: '2001-01-01T00:00:00.000Z' }),
    () => f.change('ma_giam_gia', f.voucher.id, { ...db.voucherDefaults, so_luot_toi_da: 1 }),
  ];
  for (const action of actions) {
    await action();
    const before = await db.snapshot();
    assert.deepEqual(dto(await submit(body).promise, 200), terminal);
    assertSameSnapshot(await db.snapshot(), before);
  }
  assert.equal(await uses(f.voucher), 1);
});

scenario('C06 schema-allowed legacy detail, voucher and branch inconsistencies fail closed', async (f) => {
  const withoutDetail = order(f);
  const lostVoucher = order(f, { ma_giam_gia: f.voucher.ma });
  const movedTable = order(f, { ban_id: f.sites[0].spare });
  const detailOrder = dto(await submit(withoutDetail).promise, 201);
  dto(await submit(lostVoucher).promise, 201);
  dto(await submit(movedTable).promise, 201);
  const removed = await db.query(`
    DELETE FROM chi_tiet_don WHERE don_hang_id IN
      (SELECT id FROM don_hang WHERE id=$1 AND ma_client=$2 AND ban_id=$3)
  `, [detailOrder.id, withoutDetail.ma_client, withoutDetail.ban_id]);
  assert.equal(removed.rowCount, 1);
  await f.dropVoucher(f.voucher.id);
  const previous = await stored(lostVoucher.ma_client);
  assert.equal(previous.header.ma_giam_gia_id, null);
  assert.ok(previous.header.tien_giam > 0);
  await f.change('ban', movedTable.ban_id, { chi_nhanh_id: f.sites[1].branch });
  const before = await db.snapshot();
  for (const body of [withoutDetail, lostVoucher, { ...lostVoucher, ma_giam_gia: null }, movedTable]) {
    result(await submit(body).promise, 409, 'MA_CLIENT_XUNG_DOT');
  }
  assertSameSnapshot(await db.snapshot(), before);
});

scenario('C07 HTTP response aborted before commit, replay after durable order', async (f) => {
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const oracle = await expectedPrice(body);
  const token = http.token(f.customers[0]);
  const gate = http.gate(/^COMMIT$/, { phase: 'before' });
  const request = submit(body, { token, hook: gate.hook });
  await gate.reached();
  assert.equal(await stored(body.ma_client), null);
  try {
    request.abort();
    await assert.rejects(request.promise, { name: 'AbortError' });
  } finally {
    gate.release();
  }
  await db.until(() => request.trace.some(({ command }) => command === 'COMMIT'), 'Request did not commit after HTTP abort');
  const replay = dto(await submit(body, { token }).promise, 200);
  await verifyStored(body, replay, f, oracle, f.customers[0]);
  assert.equal(await uses(f.voucher), 1);
});

async function usingRace(t, { start, next, held, wait, phase = 'after', fail = false }) {
  const gate = http.gate(held, { phase, fail });
  const first = start(gate.hook);
  const holder = await gate.reached();
  const second = next();
  try {
    t.diagnostic('SQL lock ' + JSON.stringify(await http.observe(second, holder, wait)));
  } finally {
    gate.release();
  }
  const responses = await Promise.all([first.promise, second.promise]);
  return { first, second, responses };
}

for (const [caseId, differentSite, conflicting, abort] of [
  ['DQ-01', false, false, false], ['DQ-02', false, true, false],
  ['DQ-03', true, true, false], ['DQ-04', true, true, true],
]) {
  scenario(caseId + ' concurrent UUID with ' + (differentSite ? 'distinct shifts' : 'one shift'), async (f, t) => {
    const firstBody = order(f, { ma_giam_gia: f.voucher.ma });
    const secondBody = cart(f, {
      ma_client: firstBody.ma_client, ma_giam_gia: differentSite ? null : f.voucher.ma,
      mon: [item(f, { so_luong: conflicting ? 3 : 2 })],
    }, differentSite ? 1 : 0);
    const [firstPrice, secondPrice] = await Promise.all([expectedPrice(firstBody), expectedPrice(secondBody)]);
    const race = await usingRace(t, {
      start: (hook) => submit(firstBody, { hook }),
      next: () => submit(secondBody),
      held: db.SQL.header, wait: differentSite ? db.SQL.header : db.SQL.openShift, fail: abort,
    });
    const [first, second] = race.responses;
    if (abort) {
      result(first, 500, 'INTERNAL');
      verifyRollback(race.first, db.SQL.header);
      verifyCommit(race.second);
      await verifyStored(secondBody, dto(second, 201), f, secondPrice);
    } else {
      const initial = dto(first, 201);
      verifyCommit(race.first);
      if (conflicting) result(second, 409, 'MA_CLIENT_XUNG_DOT');
      else assert.deepEqual(dto(second, 200), initial);
      if (differentSite) {
        const fault = verifyRollback(race.second, db.SQL.header, { constraint: 'uq_don_hang_ma_client' });
        const rollback = race.second.trace.findIndex(({ command }) => command === 'ROLLBACK');
        assert.ok(race.second.trace.slice(rollback + 1).some(({ pid, sql }) => pid !== fault.pid && db.SQL.replay.test(sql)));
      }
      await verifyStored(firstBody, initial, f, firstPrice);
    }
    assert.equal(await uses(f.voucher), abort ? 0 : 1);
  });
}

scenario('DQ-05 exact UNIQUE catch replays HTTP against a schema-valid SQL competitor', async (f, t) => {
  // Same-table HTTP requests normally contend on the shift before reaching the constraint.
  // A legacy order with a nullable shift avoids the FK lock, while preserving the compared intent.
  const body = order(f, { mon: [item(f, { tuy_chon_id: [], topping_id: [] })] });
  const oracle = await expectedPrice(body);
  const gate = http.gate(db.SQL.header, { phase: 'before' });
  const candidate = submit(body, { hook: gate.hook });
  await gate.reached();
  let holder;
  let release;
  const hold = new Promise((resolve) => { release = resolve; });
  const competing = db.inTransaction(async (sql) => {
    const { rows: [header] } = await sql(`
      INSERT INTO don_hang (ma_don, ma_client, chi_nhanh_id, ban_id, tong_tien_hang, thanh_tien, phuong_thuc_tt)
      VALUES ($1,$2,$3,$4,$5,$5,'TIEN_MAT') RETURNING id, pg_backend_pid() AS pid
    `, ['QA-' + f.voucher.ma, body.ma_client, f.sites[0].branch, body.ban_id, oracle.numbers[0]]);
    await sql(`
      INSERT INTO chi_tiet_don (don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien)
      VALUES ($1,$2,$3,$4,0,$5,$6)
    `, [header.id, f.dish, oracle.lines[0].dish.ten, String(oracle.lines[0].base), body.mon[0].so_luong, oracle.numbers[0]]);
    await sql("INSERT INTO don_hang_log (don_hang_id, den_trang_thai) VALUES ($1,'CHO_PHA')", [header.id]);
    holder = header;
    await hold;
  });
  competing.catch(() => {});
  try {
    await db.until(() => holder, 'SQL competitor did not reach its gate');
    gate.release();
    t.diagnostic('SQL competitor lock ' + JSON.stringify(await http.observe(candidate, holder, db.SQL.header)));
  } finally {
    release();
    gate.release();
    await competing;
  }
  const replay = dto(await candidate.promise, 200);
  verifyRollback(candidate, db.SQL.header, { constraint: 'uq_don_hang_ma_client' });
  assert.equal(replay.id, holder.id);
  await verifyStored(body, replay, f, oracle, null, { legacy: true });
});

scenario('DQ-06 early UUID lookup misses, then close commits and recovery finds the order', async (f) => {
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const gate = http.gate(db.SQL.openShift, { phase: 'before' });
  const waiter = submit(body, { hook: gate.hook });
  await gate.reached();
  assert.equal(waiter.trace.find(({ sql }) => db.SQL.replay.test(sql)).rows, 0);
  try {
    const first = submit(body);
    const created = dto(await first.promise, 201);
    verifyCommit(first);
    await closeFixtureOrder(f, body);
    const close = shiftCall(f);
    result(await close.promise, 200);
    verifyCommit(close);
    gate.release();
    assert.deepEqual(dto(await waiter.promise, 200), { ...created, trang_thai: 'HOAN_TAT' });
    assert.equal(waiter.trace.find(({ sql }) => db.SQL.openShift.test(sql)).rows, 0);
    assert.deepEqual(waiter.trace.filter(({ sql }) => db.SQL.replay.test(sql)).map(({ rows }) => rows), [0, 1]);
  } finally {
    gate.release();
  }
  const found = await stored(body.ma_client);
  assert.deepEqual([found.detail.length, found.picks.length, found.logs.length, await uses(f.voucher)], [1, 2, 1, 1]);
});

scenario('DQ-07 a real order-code UNIQUE violation is not misclassified as UUID replay', async (f) => {
  const sequence = await db.one(`
    SELECT 'HD' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh','YYMMDD') ||
      lpad((last_value + CASE WHEN is_called THEN 1 ELSE 0 END)::text,4,'0') AS code FROM seq_ma_don
  `);
  // A separate fixture row reserves exactly the upcoming generated code. No sequence is changed by setup.
  const legacyUuid = f.uuid();
  await db.query(`
    INSERT INTO don_hang (ma_don, ma_client, chi_nhanh_id, ban_id, tong_tien_hang, thanh_tien, phuong_thuc_tt)
    VALUES ($1,$2,$3,$4,0,0,'TIEN_MAT')
  `, [sequence.code, legacyUuid, f.sites[0].branch, f.sites[0].board]);
  const body = order(f);
  const initial = await db.snapshot();
  const request = submit(body);
  result(await request.promise, 409, 'DU_LIEU_DA_TON_TAI');
  verifyRollback(request, db.SQL.header, { constraint: 'uq_don_hang_ma_don' });
  assertSameSnapshot(await db.snapshot(), initial);
});

for (const [name, createFirst, abort] of [
  ['E01', true, false], ['E02', false, false], ['E03', true, true], ['E04', false, true],
]) {
  scenario(name + ' real create and close serialize on the shift row', async (f, t) => {
    const body = order(f, { ma_giam_gia: f.voucher.ma });
    const oracle = await expectedPrice(body);
    const race = await usingRace(t, {
      start: (hook) => createFirst ? submit(body, { hook }) : shiftCall(f, { hook }),
      next: () => createFirst ? shiftCall(f) : submit(body),
      held: /^COMMIT$/, phase: 'before', fail: abort, wait: createFirst ? db.SQL.closeShift : db.SQL.openShift,
    });
    const initial = race.responses[0];
    const next = race.responses[1];
    const [create, close] = createFirst ? [initial, next] : [next, initial];
    assert.ok(race.first.trace.some(({ sql, command }) =>
      (createFirst ? db.SQL.header : db.SQL.shiftUpdate).test(sql) && command === (createFirst ? 'INSERT' : 'UPDATE')));
    if (abort) verifyRollback(race.first, /^COMMIT$/, { before: true });
    else verifyCommit(race.first);
    const site = f.sites[0];
    const shift = await db.one(`
      SELECT trang_thai, dong_luc IS NOT NULL AS closed, doanh_thu_ca, tien_mat_ky_vong,
             tien_mat_thuc_te, tien_ck_thuc_te, tien_chenh_lech FROM ca_lam WHERE id=$1
    `, [site.shift]);
    if (createFirst !== abort) {
      const created = dto(create, 201);
      await verifyStored(body, created, f, oracle);
      if (createFirst) {
        assert.deepEqual(result(close, 409, 'CON_DON_CHUA_KET_THUC', ['ma_don']).ma_don, [created.ma_don]);
      } else {
        result(close, 500, 'INTERNAL');
      }
      assert.deepEqual(shift, { trang_thai: 'DANG_MO', closed: false, doanh_thu_ca: null, tien_mat_ky_vong: null,
        tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null });
      assert.equal(await uses(f.voucher), 1);
    } else {
      const closed = result(close, 200);
      assert.deepEqual([closed.trang_thai, closed.id, closed.tien_mat_ky_vong], ['DA_DONG', site.shift, 20000]);
      result(create, createFirst ? 500 : 409, createFirst ? 'INTERNAL' : 'CHUA_MO_CA');
      assert.deepEqual(shift, { trang_thai: 'DA_DONG', closed: true, doanh_thu_ca: 0, tien_mat_ky_vong: 20000,
        tien_mat_thuc_te: 20000, tien_ck_thuc_te: 0, tien_chenh_lech: 0 });
      assert.equal(await stored(body.ma_client), null);
      assert.equal(await uses(f.voucher), 0);
    }
  });
}

function updateVoucher(f, voucher, fields, hook) {
  return http.call('PUT', '/api/ma-giam-gia/' + voucher.id,
    { ...db.voucherDefaults, ...fields }, { token: http.token(f.owner), hook });
}

function toggleVoucher(f, voucher, active) {
  return http.call('PATCH', '/api/ma-giam-gia/' + voucher.id + '/bat-tat', { dang_bat: active },
    { token: http.token(f.owner) });
}

for (const [id, abort] of [['FQ-01', false], ['FQ-02', true]]) {
  scenario(id + ' two shifts contend for the last voucher use', async (f, t) => {
    await f.change('ma_giam_gia', f.voucher.id, { so_luot_toi_da: 1 });
    const [a, b] = [0, 1].map((site) => order(f, { ma_giam_gia: f.voucher.ma }, site));
    const oracles = await Promise.all([expectedPrice(a), expectedPrice(b)]);
    const race = await usingRace(t, {
      start: (hook) => submit(a, { hook, token: http.token(f.customers[0]) }),
      next: () => submit(b, { token: http.token(f.customers[1]) }),
      held: db.SQL.voucherUse, wait: db.SQL.voucherUse, fail: abort,
    });
    for (const request of [race.first, race.second]) {
      const read = request.trace.findIndex(({ sql }) => db.SQL.voucherRead.test(sql));
      const write = request.trace.findIndex(({ sql }) => db.SQL.voucherUse.test(sql));
      assert.ok(read >= 0 && write > read && request.trace[read].rows === 1);
    }
    const winner = abort ? 1 : 0;
    const [won, lost] = [winner, 1 - winner];
    const requests = [race.first, race.second];
    const orders = [a, b];
    const actual = dto(race.responses[won], 201);
    verifyCommit(requests[won]);
    result(race.responses[lost], abort ? 500 : 400, abort ? 'INTERNAL' : 'MA_HET_LUOT');
    if (abort) verifyRollback(requests[lost], db.SQL.voucherUse);
    else assert.ok(requests[lost].trace.some(({ command }) => command === 'ROLLBACK'));
    assert.equal(requests[lost].trace.find(({ sql }) => db.SQL.voucherUse.test(sql)).rows, abort ? 1 : 0);
    await verifyStored(orders[won], actual, f, oracles[won], f.customers[won]);
    assert.equal(await stored(orders[lost].ma_client), null);
    assert.deepEqual(await db.one('SELECT da_dung, so_luot_toi_da FROM ma_giam_gia WHERE id=$1', [f.voucher.id]),
      { da_dung: 1, so_luot_toi_da: 1 });
  });
}

async function editAfterVoucherRead(f, edit, { passes = false, previousUses = 0, inspect } = {}) {
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const oracle = await expectedPrice(body);
  const gate = http.gate(db.SQL.voucherRead);
  let tx;
  const request = submit(body, {
    hook: async (phase, event, sql) => {
      if (phase === 'after' && db.SQL.voucherRead.test(event.sql)) {
        tx = (await sql('SELECT transaction_timestamp()::text AS started')).rows[0].started;
      }
      await gate.hook(phase, event);
    },
  });
  await gate.reached();
  try {
    assert.ok(!request.trace.some(({ sql }) => db.SQL.header.test(sql)));
    const admin = edit(tx);
    const response = result(await admin.promise, 200);
    await inspect?.(response, tx);
    assert.ok(!request.trace.some(({ sql }) => db.SQL.voucherUse.test(sql)));
    gate.release();
    if (passes) {
      const actual = dto(await request.promise, 201);
      await verifyStored(body, actual, f, oracle);
      verifyCommit(request);
      assert.equal(await uses(f.voucher), previousUses + 1);
    } else {
      result(await request.promise, 400, 'MA_HET_LUOT');
      assert.equal(request.trace.find(({ sql }) => db.SQL.voucherUse.test(sql)).rows, 0);
      assert.ok(request.trace.some(({ command }) => command === 'ROLLBACK'));
      assert.equal(await stored(body.ma_client), null);
      assert.equal(await uses(f.voucher), previousUses);
    }
  } finally {
    gate.release();
  }
}

scenario('FQ-03 admin disables a voucher after the real create read', async (f) => {
  await editAfterVoucherRead(f, () => toggleVoucher(f, f.voucher, false), {
    inspect: async (response) => {
      assert.equal(response.dang_bat, false);
      assert.equal((await db.one('SELECT dang_bat FROM ma_giam_gia WHERE id=$1', [f.voucher.id])).dang_bat, false);
    },
  });
  result(await submit(order(f, { ma_giam_gia: f.voucher.ma })).promise, 400, 'MA_TAT');
});

scenario('FQ-04a admin reduces the cap before create evaluates its final guard', async (f) => {
  await f.change('ma_giam_gia', f.voucher.id, { da_dung: 1, so_luot_toi_da: 2 });
  await editAfterVoucherRead(f, () => updateVoucher(f, f.voucher, { so_luot_toi_da: 1 }), {
    previousUses: 1, inspect: async (response) => assert.deepEqual([response.da_dung, response.so_luot_toi_da], [1, 1]),
  });
});

scenario('FQ-04b admin waits on the voucher and rejects a cap below the newest count', async (f, t) => {
  await f.change('ma_giam_gia', f.voucher.id, { da_dung: 1, so_luot_toi_da: 2 });
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const oracle = await expectedPrice(body);
  const race = await usingRace(t, {
    start: (hook) => submit(body, { hook }),
    next: () => updateVoucher(f, f.voucher, { so_luot_toi_da: 1 }),
    held: db.SQL.voucherUse, wait: db.SQL.voucherLock,
  });
  await verifyStored(body, dto(race.responses[0], 201), f, oracle);
  result(race.responses[1], 409, 'SO_LUOT_NHO_HON_DA_DUNG');
  assert.deepEqual(await db.one('SELECT da_dung, so_luot_toi_da FROM ma_giam_gia WHERE id=$1', [f.voucher.id]),
    { da_dung: 2, so_luot_toi_da: 2 });
});

for (const [id, valid] of [['FQ-05a', true], ['FQ-05b', false]]) {
  scenario(id + ' updated validity is evaluated against the create transaction time', async (f) => {
    const period = valid ? { tu_luc: '1999-01-01T00:00:00.000Z', den_luc: '2099-01-01T00:00:00.000Z' }
      : { tu_luc: '1999-01-01T00:00:00.000Z', den_luc: '2000-01-01T00:00:00.000Z' };
    await editAfterVoucherRead(f, () => updateVoucher(f, f.voucher, period), {
      passes: valid, inspect: async (_, tx) => {
        const actual = await db.one(`
          SELECT $2::timestamptz BETWEEN tu_luc AND den_luc AS contains_create_start
            FROM ma_giam_gia WHERE id=$1
        `, [f.voucher.id, tx]);
        assert.equal(actual.contains_create_start, valid);
      },
    });
  });
}

scenario('FQ-06 changed commercial terms do not reprice the already-read order', async (f) => {
  const changes = { gia_tri: 80, giam_toi_da: 28000, don_toi_thieu: 100000 };
  await editAfterVoucherRead(f, () => updateVoucher(f, f.voucher, changes), {
    passes: true, inspect: async (response) => {
      assert.deepEqual([response.gia_tri, response.giam_toi_da, response.don_toi_thieu], [80, 28000, 100000]);
    },
  });
  result(await submit(order(f, { ma_giam_gia: f.voucher.ma })).promise, 400, 'CHUA_DU_DIEU_KIEN');
});

scenario('FQ-07 changed voucher branch scope does not alter an already-read order', async (f) => {
  const branch = f.sites[1].branch;
  await editAfterVoucherRead(f, () => updateVoucher(f, f.voucher, { chi_nhanh_id: branch }), {
    passes: true, inspect: async (admin) => assert.equal(admin.chi_nhanh_id, branch),
  });
  result(await submit(order(f, { ma_giam_gia: f.voucher.ma })).promise, 400, 'MA_KHONG_AP_DUNG');
});

scenario('FQ-08 replay does not spend a use after the cap is reached or the voucher is disabled', async (f) => {
  await f.change('ma_giam_gia', f.voucher.id, { so_luot_toi_da: 1 });
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const original = dto(await submit(body).promise, 201);
  await verifyStored(body, original, f, await expectedPrice(body));
  const fresh = order(f, { ma_giam_gia: f.voucher.ma });
  for (const [active, code] of [[true, 'MA_HET_LUOT'], [false, 'MA_TAT']]) {
    if (!active) result(await toggleVoucher(f, f.voucher, false).promise, 200);
    const initial = await db.snapshot();
    assert.deepEqual(dto(await submit(body).promise, 200), original);
    result(await submit(fresh).promise, 400, code);
    assertSameSnapshot(await db.snapshot(), initial);
    assert.equal(await uses(f.voucher), 1);
  }
});

scenario('G01 both inclusive TIMESTAMPTZ bounds and one microsecond outside each bound', async (f, t) => {
  const cases = [[0, 1, true], [1, 2, false], [-1, 0, true], [-2, -1, false]];
  for (const [start, end, expected] of cases) {
    const body = order(f, { ma_giam_gia: f.voucher.ma });
    const previousUses = await uses(f.voucher);
    const oracle = await expectedPrice(body);
    const request = submit(body, {
      hook: async (phase, event, sql) => {
        if (phase !== 'before' || !db.SQL.voucherRead.test(event.sql)) return;
        const { rows: [{ started }] } = await sql('SELECT transaction_timestamp()::text AS started');
        await f.voucherTime(f.voucher.id, started, start, end);
        const bounds = await db.one(`
          SELECT (EXTRACT(EPOCH FROM tu_luc - $2::timestamptz)*1000000)::int AS start_us,
                 (EXTRACT(EPOCH FROM den_luc - $2::timestamptz)*1000000)::int AS end_us
            FROM ma_giam_gia WHERE id=$1
        `, [f.voucher.id, started]);
        assert.deepEqual(bounds, { start_us: start, end_us: end });
      },
    });
    const response = await request.promise;
    t.diagnostic('PG microseconds ' + JSON.stringify({ start, end, status: response.status }));
    if (expected) await verifyStored(body, dto(response, 201), f, oracle);
    else {
      result(response, 400, 'MA_HET_HAN');
      assert.equal(await stored(body.ma_client), null);
      assert.ok(!request.trace.some(({ sql }) => db.SQL.header.test(sql)));
    }
    assert.equal(await uses(f.voucher), previousUses + Number(expected));
  }
});

scenario('G02 wall clock passes expiry while PostgreSQL transaction time remains eligible', async (f, t) => {
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const oracle = await expectedPrice(body);
  let proof;
  const request = submit(body, {
    hook: async (phase, event, sql) => {
      if (phase !== 'before') return;
      if (db.SQL.voucherRead.test(event.sql)) {
        const { rows: [{ started }] } = await sql('SELECT transaction_timestamp()::text AS started');
        await f.voucherTime(f.voucher.id, started, -1000000, 250000);
      }
      if (db.SQL.voucherUse.test(event.sql)) {
        proof = await db.until(async () => {
          const { rows: [point] } = await sql(`
            SELECT transaction_timestamp()::text AS started, den_luc::text AS expires,
                   clock_timestamp()::text AS observed,
                   transaction_timestamp() BETWEEN tu_luc AND den_luc AS tx_eligible,
                   clock_timestamp() > den_luc AS wall_expired
              FROM ma_giam_gia WHERE id=$1
          `, [f.voucher.id]);
          return point.wall_expired && point;
        }, 'PostgreSQL wall clock did not pass expiration');
        assert.equal(proof.tx_eligible, true);
      }
    },
  });
  await verifyStored(body, dto(await request.promise, 201), f, oracle);
  assert.equal(await uses(f.voucher), 1);
  assert.ok(proof);
  t.diagnostic('PG clock ' + JSON.stringify(proof));
});

scenario('G03 a transaction that starts after expiration rejects before INSERT', async (f) => {
  await f.change('ma_giam_gia', f.voucher.id, { den_luc: '2001-01-01T00:00:00.000Z' });
  let expired;
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const request = submit(body, {
    hook: async (phase, event, sql) => {
      if (phase === 'before' && db.SQL.voucherRead.test(event.sql)) {
        expired = (await sql('SELECT transaction_timestamp() > den_luc AS expired FROM ma_giam_gia WHERE id=$1',
          [f.voucher.id])).rows[0].expired;
      }
    },
  });
  result(await request.promise, 400, 'MA_HET_HAN');
  assert.equal(expired, true);
  assert.ok(!request.trace.some(({ sql }) => db.SQL.header.test(sql)));
  assert.equal(await stored(body.ma_client), null);
  assert.equal(await uses(f.voucher), 0);
});

for (const [i, step] of ['header', 'detail', 'option', 'topping', 'log', 'voucherUse', 'commit'].entries()) {
  scenario('H0' + (i + 1) + ' C08 real rollback and same UUID retry at ' + step, async (f, t) => {
    const body = order(f, { ma_giam_gia: f.voucher.ma });
    const oracle = await expectedPrice(body);
    const initial = await db.snapshot();
    const before = step === 'commit';
    const pattern = before ? /^COMMIT$/ : db.SQL[step];
    const request = submit(body, {
      hook: (phase, event) => {
        if (phase !== (before ? 'before' : 'after') || !pattern.test(event.sql)) return;
        if (!before) assert.equal(event.rows, 1);
        throw db.FAULT();
      },
    });
    result(await request.promise, 500, 'INTERNAL');
    const fault = verifyRollback(request, pattern, { before });
    await http.drain();
    assertSameSnapshot(await db.snapshot(), initial);
    assert.equal(await stored(body.ma_client), null);
    assert.equal(await uses(f.voucher), 0);
    const retry = submit(body);
    await verifyStored(body, dto(await retry.promise, 201), f, oracle);
    assert.notEqual(verifyCommit(retry).pid, fault.pid);
    assert.equal(await uses(f.voucher), 1);
    t.diagnostic('SQL rollback ' + JSON.stringify({ step, rows: fault.rows ?? null, beforeCommit: before, status: [500, 201] }));
  });
}

scenario('H08 HTTP remains pending and PostgreSQL hides data until real COMMIT', async (f) => {
  const body = order(f, { ma_giam_gia: f.voucher.ma });
  const gate = http.gate(/^COMMIT$/, { phase: 'before' });
  const request = submit(body, { hook: gate.hook });
  let finished = false;
  const observe = request.promise.finally(() => { finished = true; });
  observe.catch(() => {});
  await gate.reached();
  try {
    assert.equal(await stored(body.ma_client), null);
    assert.equal(await uses(f.voucher), 0);
    assert.equal(finished, false);
  } finally {
    gate.release();
  }
  const actual = dto(await observe, 201);
  verifyCommit(request);
  await verifyStored(body, actual, f, await expectedPrice(body));
  assert.equal(await uses(f.voucher), 1);
});

scenario('I01 LPAD suffix collisions past 9999 using read-only SQL', async (_, t) => {
  const { rows } = await db.query(`
    SELECT n, lpad(n::text, 4, '0') AS suffix
      FROM (VALUES(1),(999),(1000),(9999),(10000),(10001)) AS v(n) ORDER BY n
  `);
  assert.deepEqual(rows.map(({ suffix }) => suffix), ['0001', '0999', '1000', '9999', '1000', '1000']);
  t.diagnostic('SQL LPAD ' + JSON.stringify(rows));
}, { fixture: false });
