'use strict';

const assert = require('node:assert/strict');
const { appendFileSync, openSync, closeSync } = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { test, before, after } = require('node:test');
const qa = require('./support/orderStatusIntegration');

const enabled = process.env[qa.FLAG] === '1';
const Q = '/api/don-hang';
const OPEN = 'CHO_PHA', BREW = 'DANG_PHA', DONE = 'HOAN_TAT', VOID = 'HUY';
const terminal = 'DON_DA_KET_THUC', transition = 'TRANSITION_KHONG_HOP_LE';
const max = String(Number.MAX_SAFE_INTEGER);
const six = ['id','ma_don','thanh_tien','tien_giam','tong_tien_hang','trang_thai'];
const header = ['id','ma_don','chi_nhanh_id','ban_id','khach_id','ca_lam_id','ma_giam_gia_id','trang_thai',
  'tong_tien_hang','tien_giam','thanh_tien','phuong_thuc_tt','ghi_chu','ly_do_huy','tao_luc','hoan_tat_luc','huy_luc',
  'ten_ban','chi_nhanh_ten'];
const patterns = {
  lock: /^SELECT .* FROM don_hang WHERE .* FOR UPDATE$/,
  status: /^UPDATE don_hang SET trang_thai/,
  points: /^UPDATE nguoi_dung SET diem_tich_luy/,
  ledger: /^INSERT INTO lich_su_diem/,
  log: /^INSERT INTO don_hang_log/,
  commit: /^COMMIT$/,
};
let db, http, reportFile, blocked, fixtureCount = 0;

function emit(row) {
  appendFileSync(reportFile, JSON.stringify(row) + '\n', 'utf8');
}

function failure(error) {
  const frame = error.stack?.split('\n').find(line => /orderStatusIntegration\.js|order-status\.integration\.test\.js/.test(line));
  const at = frame?.match(/([\w-]+\.js:\d+:\d+)/)?.[1];
  return { name: error.code || error.name, at, ...(error.qa || {}) };
}

function response(r, status, code) {
  if (r.status !== status || (code && r.body?.error?.code !== code)) {
    const e = new Error('Unexpected HTTP status or error code');
    e.qa = { expectedStatus: status, expectedCode: code, actualStatus: r.status,
      actualCode: r.body?.error?.code };
    throw e;
  }
  if (code) assert.deepEqual(Object.keys(r.body).sort(), ['error']);
  return r.body;
}

function keys(value, expected) {
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort());
}

function success(r, order, state) {
  const dto = response(r, 200);
  keys(dto, six);
  assert.equal(String(dto.id), order.id);
  assert.equal(dto.trang_thai, state);
  for (const field of ['tong_tien_hang','tien_giam','thanh_tien']) {
    assert.equal(String(dto[field]), order[field]);
    assert.ok(Number.isSafeInteger(dto[field]));
  }
  return dto;
}

const statusPath = order => Q + '/' + order.id + '/trang-thai';
const publicPath = order => Q + '/ma-client/' + order.ma_client;
const missingPublic = () => publicPath({ ma_client: randomUUID() });
const get = (route, token) => http.call('GET', route, undefined, { token });
const detail = (order, token) => get(Q + '/' + order.id, token);
const patch = (order, state, actor, opts = {}) => http.call('PATCH', statusPath(order),
  { trang_thai: state, ...(state === VOID ? { ly_do_huy: opts.reason ?? 'QA hủy' } : {}) },
  { token: actor ? jwt(actor) : undefined, ...opts });
const cancel = (order, opts = {}) => http.call('POST', publicPath(order) + '/huy',
  { ly_do_huy: opts.reason ?? 'QA hủy' }, opts);
const list = (token, filters = {}) => get(Q + '?' + new URLSearchParams(filters), token);
const jwt = (user, options) => http.token(user.id, options);
const closeShift = (loc, form = {}) => http.call('PATCH', '/api/ca-lam/' + loc.shift.id + '/chot',
  { tien_mat_thuc_te: 90400, tien_ck_thuc_te: 49700, ghi_chu: 'QA đối soát', ...form },
  { token: jwt(loc.manager) });

async function read(sql, params = []) {
  return (await db.observer.query(sql, params)).rows;
}
async function one(sql, params = []) {
  const rows = await read(sql, params);
  assert.equal(rows.length, 1);
  return rows[0];
}

async function orderState(order) {
  return one('SELECT id::text, trang_thai, hoan_tat_luc::text, huy_luc::text, ly_do_huy, ' +
    'tong_tien_hang::text, tien_giam::text, thanh_tien::text, phuong_thuc_tt ' +
    'FROM don_hang WHERE id=$1', [order.id]);
}

async function oracle(order) {
  const [row, logs, points, totals, voucher, details, choices] = await Promise.all([
    orderState(order),
    read('SELECT tu_trang_thai, den_trang_thai, nguoi_dung_id::text AS actor, ghi_chu ' +
      'FROM don_hang_log WHERE don_hang_id=$1 ORDER BY id', [order.id]),
    read('SELECT khach_id::text, thay_doi FROM lich_su_diem WHERE don_hang_id=$1 ORDER BY id', [order.id]),
    order.khach_id === null ? null : one('SELECT diem_tich_luy AS points FROM nguoi_dung WHERE id=$1', [order.khach_id]),
    order.ma_giam_gia_id === null ? null : one('SELECT da_dung FROM ma_giam_gia WHERE id=$1', [order.ma_giam_gia_id]),
    read('SELECT id::text, mon_id::text, ten_mon, don_gia::text, phu_thu::text, so_luong, thanh_tien::text ' +
      'FROM chi_tiet_don WHERE don_hang_id=$1 ORDER BY id', [order.id]),
    read('SELECT o.ten_snapshot, o.phu_thu_snapshot::text, o.tuy_chon_id::text, o.topping_id::text ' +
      'FROM chi_tiet_don_tuy_chon o JOIN chi_tiet_don d ON d.id=o.chi_tiet_don_id WHERE d.don_hang_id=$1 ' +
      'ORDER BY o.id', [order.id]),
  ]);
  return { row, logs, points, totals, voucher, details, choices };
}

function unchanged(request) {
  assert.ok(!request.trace.some(event => event.sent && /^(UPDATE|INSERT|DELETE)\b/.test(event.sql)));
}

function rolledBack(request) {
  assert.ok(request.trace.some(event => event.sql === 'ROLLBACK' && event.sent));
  assert.ok(!request.trace.some(event => event.sql === 'COMMIT' && event.sent));
}

function noDetail(request) {
  assert.ok(!request.trace.some(event => /FROM chi_tiet_don\b/.test(event.sql)));
}

function verifyDetail(dto, order, o, capability) {
  keys(dto, [...header,'chi_tiet', ...(capability ? ['ma_client'] : [])]);
  assert.equal(String(dto.id), order.id);
  assert.equal(dto.trang_thai, o.row.trang_thai);
  if (capability) assert.ok(dto.ma_client === order.ma_client);
  for (const field of ['tong_tien_hang','tien_giam','thanh_tien','phuong_thuc_tt']) {
    assert.equal(String(dto[field]), o.row[field]);
  }
  for (const field of ['khach_id','ca_lam_id','ma_giam_gia_id']) {
    assert.equal(dto[field] === null ? null : String(dto[field]), order[field]);
  }
  assert.equal(dto.chi_tiet.length, o.details.length);
  for (const [i,line] of dto.chi_tiet.entries()) {
    keys(line, ['id','don_hang_id','mon_id','ten_mon','don_gia','phu_thu','so_luong','thanh_tien','ghi_chu','tuy_chon','topping']);
    for (const field of ['id','mon_id','ten_mon','don_gia','phu_thu','so_luong','thanh_tien']) {
      assert.equal(String(line[field]), String(o.details[i][field]));
    }
    assert.equal(String(line.don_hang_id), order.id);
  }
  if (dto.chi_tiet.length === 1) {
    const line = dto.chi_tiet[0];
    assert.deepEqual(line.tuy_chon, o.choices.filter(c => c.tuy_chon_id).map(c => ({
      id: Number(c.tuy_chon_id), ten: c.ten_snapshot, phu_thu: Number(c.phu_thu_snapshot),
    })));
    assert.deepEqual(line.topping, o.choices.filter(c => c.topping_id).map(c => ({
      id: Number(c.topping_id), ten: c.ten_snapshot, gia: Number(c.phu_thu_snapshot),
    })));
  }
}

function changes(before, after, state, actor, delta = 0, reason = null) {
  assert.equal(after.row.trang_thai, state);
  assert.deepEqual(after.logs.slice(0, before.logs.length), before.logs);
  assert.deepEqual(after.logs.slice(before.logs.length), [{
    tu_trang_thai: before.row.trang_thai, den_trang_thai: state, actor, ghi_chu: reason,
  }]);
  assert.deepEqual(after.voucher, before.voucher);
  assert.deepEqual(after.details, before.details);
  assert.deepEqual(after.choices, before.choices);
  for (const field of ['tong_tien_hang','tien_giam','thanh_tien','phuong_thuc_tt']) {
    assert.equal(after.row[field], before.row[field]);
  }
  if (state === VOID) {
    assert.ok(after.row.huy_luc);
    assert.equal(after.row.ly_do_huy, reason);
  }
  if (state === DONE) assert.ok(after.row.hoan_tat_luc);
  if (delta > 0) {
    assert.equal(after.totals.points - before.totals.points, delta);
    assert.equal(after.points.length - before.points.length, 1);
    assert.equal(after.points.at(-1).thay_doi, delta);
    assert.equal(delta, Number(BigInt(after.row.thanh_tien) / 10000n));
  } else {
    assert.deepEqual(after.totals, before.totals);
    assert.deepEqual(after.points, before.points);
  }
}

async function base(f, setup = async () => ({})) {
  return f.write(async client => {
    const loc = await f.lane(client);
    const staff = await f.person(client, 'CHU_CHUOI');
    const customer = await f.person(client, 'KHACH', null, 8);
    const promo = await f.voucher(client, loc);
    return { loc, staff, customer, promo, ...(await setup(client, loc, staff, customer, promo)) };
  });
}

function scenario(id, name, fn, aliases = []) {
  test(id + ' ' + name, { skip: !enabled && qa.FLAG + ' is opt-out', timeout: 55000 }, async t => {
    if (blocked) {
      emit({ type: 'outcome', id, aliases, status: 'BLOCKED', prerequisite: blocked });
      throw new Error('SQL writes blocked by earlier integrity failure');
    }
    const f = qa.fixture(db, id, emit);
    let issue;
    try {
      await fn(f, opts => emit({ caseId: id, ...opts }));
    } catch (error) {
      issue = failure(error);
      emit({ type: 'case-failure', id, ...issue });
    }
    try {
      await http.drain();
      await f.cleanup();
      fixtureCount++;
    } catch (error) {
      blocked = 'fixture integrity or session ownership';
      const evidence = failure(error);
      emit({ type: 'cleanup-failure', id, ...evidence });
      throw new Error('Cleanup blocked at ' + (evidence.at || 'unavailable source'));
    }
    emit({ type: 'outcome', id, aliases, status: issue ? 'FAIL' : 'PASS', ...(issue ? { issue } : {}) });
    if (issue) {
      t.diagnostic(JSON.stringify(issue));
      throw new Error('Acceptance assertion failed at ' + (issue.at || 'unavailable source'));
    }
  });
}

if (!enabled) {
  test('opt-out rejects before loading the QA guard or production database', async () => {
    await assert.rejects(qa.startDatabase(), /QA is disabled/);
    assert.ok(!Object.keys(require.cache).some(file => /[\\/]qa-guard\.cjs$|[\\/]src[\\/]db\.js$/.test(file)));
  });
}

before(async () => {
  if (!enabled) return;
  const provided = process.env.N36_ORDER_STATUS_EVIDENCE;
  assert.ok(provided && path.isAbsolute(provided) && path.basename(provided) === 'runtime-evidence.ndjson');
  reportFile = provided;
  closeSync(openSync(reportFile, 'wx'));
  try {
    db = await qa.startDatabase();
    http = await qa.createHttp(db);
    emit({ type: 'preflight', digest: db.initial.digest, sequence: db.sequence, noOutsideSessions: true,
      testerSelectAll19: true, cleanupLockTest: true, runtimeAdmissionRejectedAdmin: true });
  } catch (error) {
    const issue = failure(error);
    emit({ type: 'preflight-failure', ...issue });
    throw new Error('QA preflight failed at ' + (issue.at || 'unavailable source'));
  }
});

after(async () => {
  if (!enabled || !db) return;
  try {
    if (http) await http.stop();
    const result = await db.finish();
    emit({ type: 'final', ...result, cleanedCases: fixtureCount, fixtureRemaining: 0 });
  } catch (error) {
    const issue = failure(error);
    emit({ type: 'final-failure', ...issue });
    throw new Error('Final integrity failed at ' + (issue.at || 'unavailable source'));
  }
});

scenario('PG19-01', 'guest UUID detail and exact snapshots in all four states', async f => {
  const { orders } = await base(f, async (c, loc) => {
    const food = await f.catalog(c, loc);
    const orders = [];
    for (const status of [OPEN,BREW,DONE,VOID]) {
      const order = await f.order(c, loc, { status });
      await f.details(c, order, food, status);
      orders.push(order);
    }
    return { orders };
  });
  for (const order of orders) {
    const o = await oracle(order);
    const req = get(publicPath(order));
    verifyDetail(response(await req.promise, 200), order, o, true);
    unchanged(req);
    assert.deepEqual(await oracle(order), o);
  }
});

scenario('PG19-02', 'guest cancellation records one audit row with a null actor', async f => {
  const { order } = await base(f, async (c, loc, _staff, _customer, promo) => {
    const order = await f.order(c, loc, { promo, discount: '10000' });
    await f.details(c, order, await f.catalog(c, loc));
    return { order };
  });
  const before = await oracle(order);
  const low = await one('SELECT clock_timestamp()::text AS t');
  const req = cancel(order, { reason: '  QA hủy  ' });
  success(await req.promise, order, VOID);
  const after = await oracle(order);
  changes(before, after, VOID, null, 0, 'QA hủy');
  assert.equal((await one('SELECT huy_luc BETWEEN $2::timestamptz AND clock_timestamp() AS ok FROM don_hang WHERE id=$1',
    [order.id, low.t])).ok, true);
  assert.equal(req.trace.filter(e => e.sent && patterns.status.test(e.sql)).length, 1);
});

scenario('PG19-03', 'guest DANG_PHA and terminal cancellation reject without writes', async f => {
  const { orders } = await base(f, async (c, loc, _staff, _customer, promo) => ({
    orders: await Promise.all([BREW,DONE,VOID].map(status => f.order(c, loc, { status, promo }))),
  }));
  for (const order of orders) {
    const o = await oracle(order);
    const req = cancel(order);
    const brewing = order.trang_thai === BREW;
    response(await req.promise, brewing ? 400 : 409, brewing ? transition : terminal);
    unchanged(req);
    rolledBack(req);
    assert.deepEqual(await oracle(order), o);
  }
});

scenario('PG19-04', 'member UUID has the identical not-found envelope as absent UUID', async f => {
  const { orders } = await base(f, async (c, loc, _staff, owner, promo) => {
    const orders = [];
    const food = await f.catalog(c, loc);
    for (const status of [OPEN,BREW,DONE,VOID]) {
      const order = await f.order(c, loc, { status, owner, promo });
      await f.details(c, order, food);
      orders.push(order);
    }
    return { orders };
  });
  const unknown = missingPublic();
  const missingGet = response(await get(unknown).promise, 404, 'NOT_FOUND');
  const missingPost = response(await http.call('POST', unknown + '/huy', { ly_do_huy: 'QA' }).promise, 404, 'NOT_FOUND');
  for (const order of orders) {
    const old = await oracle(order);
    const lookup = get(publicPath(order));
    const remove = cancel(order);
    assert.deepEqual(response(await lookup.promise, 404, 'NOT_FOUND'), missingGet);
    assert.deepEqual(response(await remove.promise, 404, 'NOT_FOUND'), missingPost);
    noDetail(lookup);
    unchanged(remove);
    assert.deepEqual(await oracle(order), old);
  }
});

scenario('PG19-05', 'public capability remains independent of valid, invalid, and expired JWT', async f => {
  const { member, guest, staff, customer } = await base(f, async (c, loc, _staff, owner, promo) => ({
    member: await f.order(c, loc, { owner, promo }), guest: await f.order(c, loc, { promo }),
  }));
  const snapshot = await oracle(member);
  const guestBefore = await oracle(guest);
  for (const token of [jwt(customer), jwt(staff), 'invalid', jwt(customer, { expires: -60 })]) {
    const requests = [get(publicPath(member), token), cancel(member, { token }), get(publicPath(guest), token)];
    response(await requests[0].promise, 404, 'NOT_FOUND');
    response(await requests[1].promise, 404, 'NOT_FOUND');
    response(await requests[2].promise, 200);
    assert.ok(requests.every(r => r.trace.every(event => !/FROM nguoi_dung\b/.test(event.sql))));
  }
  const request = cancel(guest, { token: 'invalid' });
  success(await request.promise, guest, VOID);
  assert.ok(request.trace.every(event => !/FROM nguoi_dung\b/.test(event.sql)));
  changes(guestBefore, await oracle(guest), VOID, null, 0, 'QA hủy');
  assert.deepEqual(await oracle(member), snapshot);
});

scenario('PG19-06', 'member uses JWT and ID to read and cancel own pending order', async f => {
  const { order, customer } = await base(f, async (c, loc, _staff, owner, promo) => ({
    order: await f.order(c, loc, { owner, promo, discount: '10000' }),
  }));
  const old = await oracle(order);
  verifyDetail(response(await detail(order, jwt(customer)).promise, 200), order, old, false);
  const r = await patch(order, VOID, customer, { token: jwt(customer) }).promise;
  success(r, order, VOID);
  changes(old, await oracle(order), VOID, customer.id, 0, 'QA hủy');
});

scenario('PG20-01', 'owner sees the whole chain or selected branch and manager uses current branch', async f => {
  const { loc, second, staff } = await base(f, async (c, loc) => {
    const second = await f.lane(c);
    await f.order(c, loc);
    await f.order(c, second);
    return { second };
  });
  for (const [token, requested, effective] of [
    [jwt(staff), null, null], [jwt(staff), loc.branch.id, loc.branch.id],
    [jwt(loc.manager), second.branch.id, loc.branch.id],
  ]) {
    const r = response(await list(token, { limit: 200, ...(requested ? { chi_nhanh_id: requested } : {}) }).promise, 200);
    keys(r, ['don_hang','tong','limit','offset']);
    const expected = await read('SELECT id::text FROM don_hang WHERE ($1::bigint IS NULL OR chi_nhanh_id=$1) ' +
      'ORDER BY tao_luc DESC,id DESC', [effective]);
    assert.equal(r.tong, expected.length);
    assert.deepEqual(r.don_hang.map(row => String(row.id)), expected.map(row => row.id));
    for (const row of r.don_hang) keys(row, [...header,'mon']);
  }
});

scenario('PG20-02', 'stale manager JWT follows current DB branch on list, detail and PATCH', async f => {
  const { loc, second, a, b } = await base(f, async (c, loc) => {
    const second = await f.lane(c);
    return { second, a: await f.order(c, loc), b: await f.order(c, second) };
  });
  const token = jwt(loc.manager, { claims: { vai_tro: 'QUAN_LY', chi_nhanh_id: Number(loc.branch.id) } });
  await f.write(c => c.query('UPDATE nguoi_dung SET chi_nhanh_id=$1 WHERE id=$2', [second.branch.id, loc.manager.id]));
  const current = await one('SELECT chi_nhanh_id::text FROM nguoi_dung WHERE id=$1', [loc.manager.id]);
  assert.equal(current.chi_nhanh_id, second.branch.id);
  assert.deepEqual(response(await list(token, { chi_nhanh_id: loc.branch.id }).promise, 200).don_hang.map(row => String(row.id)), [b.id]);
  response(await detail(b, token).promise, 200);
  response(await detail(a, token).promise, 403, 'FORBIDDEN');
  response(await patch(a, BREW, loc.manager, { token }).promise, 403, 'FORBIDDEN');
  const old = await oracle(b);
  success(await patch(b, BREW, loc.manager, { token }).promise, b, BREW);
  changes(old, await oracle(b), BREW, loc.manager.id);
});

scenario('PG21-01', 'out-of-scope detail and status mask the order and snapshot', async f => {
  const { loc, member, customer } = await base(f, async (c, loc) => {
    const second = await f.lane(c);
    const other = await f.person(c, 'KHACH');
    return { member: await f.order(c, second, { owner: other, status: DONE }) };
  });
  const saved = await oracle(member);
  for (const user of [loc.manager, customer]) {
    const token = jwt(user);
    const lookup = detail(member, token);
    const change = patch(member, VOID, user, { token });
    response(await lookup.promise, 403, 'FORBIDDEN');
    response(await change.promise, 403, 'FORBIDDEN');
    noDetail(lookup);
    unchanged(change);
  }
  assert.deepEqual(await oracle(member), saved);
});

scenario('PG21-02', 'staff and member transitions follow the agreed state machine', async f => {
  const { a, b, c, loc, staff, customer } = await base(f, async (sql, loc, _staff, owner) => ({
    a: await f.order(sql, loc, { owner }), b: await f.order(sql, loc, { owner }),
    c: await f.order(sql, loc, { owner, status: BREW }),
  }));
  const oldC = await oracle(c);
  response(await patch(c, VOID, customer, { token: jwt(customer) }).promise, 403, 'FORBIDDEN');
  assert.deepEqual(await oracle(c), oldC);
  const oldB = await oracle(b);
  success(await patch(b, VOID, customer, { token: jwt(customer) }).promise, b, VOID);
  changes(oldB, await oracle(b), VOID, customer.id, 0, 'QA hủy');
  const oldA = await oracle(a);
  response(await patch(a, DONE, staff, { token: jwt(staff) }).promise, 400, transition);
  assert.deepEqual(await oracle(a), oldA);
  success(await patch(a, BREW, loc.manager, { token: jwt(loc.manager) }).promise, a, BREW);
  const brew = await oracle(a);
  changes(oldA, brew, BREW, loc.manager.id);
  success(await patch(a, DONE, staff, { token: jwt(staff) }).promise, a, DONE);
  const done = await oracle(a);
  changes(brew, done, DONE, staff.id, 7);
  response(await patch(a, DONE, staff, { token: jwt(staff) }).promise, 409, terminal);
  assert.deepEqual(await oracle(a), done);
});

scenario('PG22-01', 'real pg BIGINT type parser and ::text oracle', async (_f, record) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const { rows: [r] } = await client.query(
      'SELECT $1::bigint AS a,$2::bigint AS b,$1::bigint::text AS x,$2::bigint::text AS y',
      ['9007199254740992','9007199254740993']
    );
    assert.deepEqual([r.x,r.y], ['9007199254740992','9007199254740993']);
    assert.equal(typeof r.a, 'number');
    assert.equal(r.a,r.b);
    record({ type: 'driver', oid: 20, rawParser: typeof r.a, rawCollision: r.a === r.b, textDistinct: r.x !== r.y });
  } finally {
    await client.query('ROLLBACK');
    await db.close(client);
  }
});

scenario('PG22-02', 'MAX_SAFE and neighbor keep distinct projections, sort and FK binds', async f => {
  const { loc, staff, a, b } = await base(f, async (c, loc) => {
    const food = await f.catalog(c, loc);
    const a = await f.order(c, loc, { id: max });
    const b = await f.order(c, loc, { id: String(BigInt(max) - 1n) });
    await f.details(c, a, food, 'MAX');
    await f.details(c, b, food, 'neighbor');
    return { a,b };
  });
  const token = jwt(staff);
  const rows = response(await list(token, { chi_nhanh_id: loc.branch.id }).promise, 200).don_hang;
  assert.deepEqual(rows.map(r => [String(r.id),r.mon[0].ten_mon]), [[a.id,'MAX'],[b.id,'neighbor']]);
  for (const order of [a,b]) verifyDetail(response(await detail(order, token).promise, 200), order, await oracle(order), false);
  const before = await oracle(a);
  const other = await oracle(b);
  success(await patch(a, BREW, staff, { token }).promise, a, BREW);
  changes(before, await oracle(a), BREW, staff.id);
  assert.deepEqual(await oracle(b), other);
});

scenario('PG22-03', 'unsafe adjacent IDs fail before lookup and poison the whole page', async f => {
  const { loc, staff, a, b } = await base(f, async (c, loc) => ({
    a: await f.order(c, loc, { id: '9007199254740992' }), b: await f.order(c, loc, { id: '9007199254740993' }),
  }));
  const token = jwt(staff);
  const old = await oracle(a);
  assert.notEqual(old.row.id, (await oracle(b)).row.id);
  for (const order of [a,b]) {
    for (const request of [detail(order,token),patch(order,VOID,staff,{token})]) {
      response(await request.promise, 400, 'VALIDATION');
      assert.ok(request.trace.every(e => !/FROM don_hang\b/.test(e.sql)));
      unchanged(request);
    }
  }
  const page = list(token,{ chi_nhanh_id:loc.branch.id });
  response(await page.promise, 500, 'INTERNAL');
  noDetail(page);
  assert.deepEqual(await oracle(a), old);
});

scenario('PG22-04', 'zero, max safe money, nullable FKs and authenticated/public DTOs', async f => {
  const { loc, staff, a, b, c } = await base(f, async (s, loc, _owner, customer, promo) => ({
    a: await f.order(s,loc,{ total:'0',blankOptional:true }),
    b: await f.order(s,loc,{ total:max,promo }),
    c: await f.order(s,loc,{ total:max,discount:max,owner:customer,promo }),
  }));
  const token = jwt(staff);
  const page = response(await list(token,{ chi_nhanh_id:loc.branch.id }).promise,200);
  for (const order of [a,b,c]) {
    const old = await oracle(order);
    const item = page.don_hang.find(d => String(d.id) === order.id);
    keys(item,[...header,'mon']);
    assert.equal(String(item.thanh_tien),order.thanh_tien);
    verifyDetail(response(await detail(order,token).promise,200),order,old,false);
    if (order.khach_id === null) verifyDetail(response(await get(publicPath(order)).promise,200),order,old,true);
  }
  const old = await oracle(b);
  success(await patch(b,VOID,staff,{token}).promise,b,VOID);
  changes(old,await oracle(b),VOID,staff.id,0,'QA hủy');
});

scenario('PG22-05', 'unsafe numeric projection returns generic INTERNAL without a partial DTO or write', async f => {
  const unsafe = '9007199254740992';
  const { loc, staff, rows, member } = await base(f, async (c, loc, _staff, owner) => {
    const food = await f.catalog(c,loc);
    const head = await f.order(c,loc,{total:unsafe});
    const line = await f.order(c,loc);
    const option = await f.order(c,loc);
    const topping = await f.order(c,loc);
    const member = await f.order(c,loc,{owner,total:unsafe});
    await f.details(c,line,food,'unsafe line',{don_gia:unsafe,phu_thu:'0',so_luong:1,thanh_tien:unsafe});
    const choice = await f.add(c,'tuy_chon',{nhom_tuy_chon_id:food.choice.nhom_tuy_chon_id,ten:'QA extra option'});
    const extra = await f.add(c,'topping',{ten:'QA extra topping',gia:'0'});
    for (const [order, field, value] of [[option,'tuy_chon_id',choice.id],[topping,'topping_id',extra.id]]) {
      const d = await f.details(c,order,food);
      await f.add(c,'chi_tiet_don_tuy_chon',{chi_tiet_don_id:d.id,[field]:value,
        ten_snapshot:'unsafe',phu_thu_snapshot:unsafe});
    }
    return { rows:[head,line,option,topping],member };
  });
  const token = jwt(staff);
  response(await list(token,{chi_nhanh_id:loc.branch.id}).promise,500,'INTERNAL');
  for (const order of rows) {
    const before = await oracle(order);
    response(await detail(order,token).promise,500,'INTERNAL');
    response(await get(publicPath(order)).promise,500,'INTERNAL');
    assert.deepEqual(await oracle(order),before);
  }
  response(await get(publicPath(member)).promise,404,'NOT_FOUND');
  const result = patch(rows[0],VOID,staff,{token});
  response(await result.promise,500,'INTERNAL');
  unchanged(result);
  rolledBack(result);
});

scenario('PG22-06', 'historic detail survives catalog edits and guest cancel', async f => {
  const { order, food, loc } = await base(f, async (c,loc) => {
    const food = await f.catalog(c,loc);
    const order = await f.order(c,loc);
    await f.details(c,order,food);
    return {order,food};
  });
  const old = await oracle(order);
  const dto = response(await get(publicPath(order)).promise,200);
  await f.write(async c => {
    assert.equal((await c.query("UPDATE mon SET ten='QA renamed' WHERE id=$1",[food.dish.id])).rowCount,1);
    assert.equal((await c.query('UPDATE mon_chi_nhanh SET gia_co_ban=80000 WHERE mon_id=$1 AND chi_nhanh_id=$2',
      [food.dish.id,loc.branch.id])).rowCount,1);
    assert.equal((await c.query("UPDATE tuy_chon SET ten='QA new option',phu_thu=5000 WHERE id=$1",[food.choice.id])).rowCount,1);
  });
  assert.equal((await one('SELECT gia_co_ban::text FROM mon_chi_nhanh WHERE mon_id=$1 AND chi_nhanh_id=$2',
    [food.dish.id,loc.branch.id])).gia_co_ban,'80000');
  assert.deepEqual(response(await get(publicPath(order)).promise,200),dto);
  success(await cancel(order).promise,order,VOID);
  changes(old,await oracle(order),VOID,null,0,'QA hủy');
});

scenario('PG22-07', 'Vietnam calendar boundaries, filter, count and ID tie-break paging', async f => {
  const { loc, staff } = await base(f, async (c,loc) => {
    for (const [created,status] of [
      ['2026-12-12T16:59:59.999Z',OPEN],['2026-12-12T17:00:00Z',OPEN],
      ['2026-12-13T16:59:59.999Z',OPEN],['2026-12-13T16:59:59.999Z',OPEN],
      ['2026-12-13T17:00:00Z',OPEN],['2026-12-13T15:00:00Z',BREW],
    ]) await f.order(c,loc,{created,status});
    return {};
  });
  const expected = await read('SELECT id::text FROM don_hang WHERE chi_nhanh_id=$1 AND trang_thai=$2 ' +
    'AND tao_luc >= $3::timestamptz AND tao_luc < $4::timestamptz ORDER BY tao_luc DESC,id DESC',
  [loc.branch.id,OPEN,'2026-12-12T17:00:00Z','2026-12-13T17:00:00Z']);
  assert.equal(expected.length,3);
  for (const offset of [0,2,4]) {
    const result = response(await list(jwt(staff),{chi_nhanh_id:loc.branch.id,trang_thai:OPEN,
      tu:'2026-12-13',den:'2026-12-13',limit:2,offset}).promise,200);
    assert.deepEqual([result.tong,result.limit,result.offset],[3,2,offset]);
    assert.deepEqual(result.don_hang.map(o=>String(o.id)),expected.slice(offset,offset+2).map(o=>o.id));
  }
});

scenario('PG22-08', '255 and 256 Unicode code points, trim, and NUL rejection in both routes', async f => {
  const reasons = ['m'.repeat(254)+'☕️','m'.repeat(254)+'😀','m'.repeat(255)+'😀',
    '\u0000QA','Q\u0000A','QA\u0000'];
  const { cases, customer } = await base(f, async (c,loc,_staff,owner) => {
    const cases = [];
    for (const member of [false,true]) {
      for (const reason of reasons) cases.push({
        member,reason,order:await f.order(c,loc,{owner:member?owner:null}),
      });
    }
    return { cases };
  });
  for (const { member,reason,order } of cases) {
    const old = await oracle(order);
    const opts = { token:member?jwt(customer):undefined,reason:'  '+reason+'  ' };
    const request = member?patch(order,VOID,customer,opts):cancel(order,opts);
    const r = await request.promise;
    if ([...reason].length === 255 && !reason.includes('\u0000')) {
      success(r,order,VOID);
      changes(old,await oracle(order),VOID,member?customer.id:null,0,reason);
      assert.equal((await one('SELECT char_length(ly_do_huy) AS n FROM don_hang WHERE id=$1',[order.id])).n,255);
    } else {
      response(r,400,'VALIDATION');
      unchanged(request);
      assert.deepEqual(await oracle(order),old);
    }
  }
});

scenario('PG22-09', 'real driver NUL bind is independently observed in read-only SQL', async (_f, record) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN READ ONLY');
    let state;
    try { await client.query('SELECT $1::text AS value',['A\u0000B']); }
    catch (error) { state = error.code; }
    assert.equal(state,'22021');
    record({type:'driver',statement:'SELECT $1::text',sqlstate:state});
  } finally {
    await client.query('ROLLBACK');
    await db.close(client);
  }
});

for (const [id,name,amounts] of [
  ['PG23-01','guest and sub-threshold member completion are zero-credit',[
    {total:'72600',guest:true},{total:'0'},{total:'9999'},
  ]],
  ['PG23-02','completed member earns floor of the net total',[
    {total:'10000',delta:1},{total:'47000',delta:4},{total:'105000',delta:10},{total:'72600',discount:'10000',delta:6},
  ]],
  ['PG23-03','PostgreSQL INTEGER max and above-max credit',[
    {total:String(BigInt(qa.maxPoint)*10000n), points:0, delta:qa.maxPoint},
    {total:String((BigInt(qa.maxPoint)+1n)*10000n),points:0,fail:true},
  ]],
  ['PG23-04','at-limit and over-limit accumulated point balances',[
    {total:'62600',points:qa.maxPoint-6,delta:6},{total:'62600',points:qa.maxPoint-5,fail:true,zeroUpdate:true},
  ]],
]) scenario(id,name,async (f,record)=>{
  const { staff, orders } = await base(f,async(c,loc,_staff,_owner,promo)=>{
    const orders=[];
    for (const a of amounts) {
      const owner=a.guest?null:await f.person(c,'KHACH',null,a.points??8);
      const order=await f.order(c,loc,{owner,promo,status:BREW,total:a.total,discount:a.discount??'0'});
      orders.push([a,order]);
    }
    return {orders};
  });
  for (const [a,order] of orders) {
    const before=await oracle(order);
    const request=patch(order,DONE,staff,{token:jwt(staff)});
    if(a.fail){
      response(await request.promise,500,'INTERNAL');
      rolledBack(request);
      if(a.zeroUpdate) assert.equal(request.trace.find(e=>patterns.points.test(e.sql))?.rows,0);
      else unchanged(request);
      assert.deepEqual(await oracle(order),before);
    } else {
      success(await request.promise,order,DONE);
      changes(before,await oracle(order),DONE,staff.id,a.delta??0);
    }
  }
  record({type:'points-oracle',checked:orders.length});
});

scenario('PG23-06','test-only rowCount zero is distinct from PostgreSQL overflow',async(f,record)=>{
  const {staff,order}=await base(f,async(c,loc,_staff,owner,promo)=>({
    order:await f.order(c,loc,{owner,promo,status:BREW}),
  }));
  const before=await oracle(order);
  const req=patch(order,DONE,staff,{token:jwt(staff),hook:(stage,e)=>{
    if(stage==='before'&&patterns.points.test(e.sql))return {rowCount:0,rows:[]};
    return undefined;
  }});
  response(await req.promise,500,'INTERNAL');
  assert.ok(req.trace.some(e=>e.sent&&patterns.status.test(e.sql)&&e.rows===1));
  assert.ok(req.trace.some(e=>e.simulated&&!e.sent&&patterns.points.test(e.sql)));
  rolledBack(req);
  assert.deepEqual(await oracle(order),before);
  record({type:'fault',at:'UPDATE points',executed:false,priorStatusUpdateExecuted:true,rollback:true});
});

scenario('PG24-01','cancel keeps voucher use, points, payment, and monetary snapshots',async f=>{
  const {customer, orders}=await base(f,async(c,loc,_staff,owner,promo)=>{
    const food=await f.catalog(c,loc);
    const a=await f.order(c,loc,{promo,discount:'10000'});
    const b=await f.order(c,loc,{owner,promo,discount:'10000',method:'CHUYEN_KHOAN'});
    await f.details(c,a,food); await f.details(c,b,food);
    return {orders:[a,b]};
  });
  for(const order of orders){
    const before=await oracle(order);
    const request=order.khach_id?patch(order,VOID,customer,{token:jwt(customer)}):cancel(order);
    success(await request.promise,order,VOID);
    changes(before,await oracle(order),VOID,order.khach_id,0,'QA hủy');
  }
});

const races=[
  ['PG25-01',BREW,DONE,DONE,'staff','staff',409,terminal],
  ['PG25-02',OPEN,VOID,VOID,'staff','staff',409,terminal],
  ['PG25-03',OPEN,BREW,VOID,'staff','customer',403,'FORBIDDEN'],
  ['PG25-04',OPEN,VOID,BREW,'customer','staff',409,terminal],
  ['PG25-05',OPEN,VOID,VOID,'public','staff',409,terminal],
  ['PG25-06',OPEN,VOID,VOID,'staff','public',409,terminal],
  ['PG25-08',BREW,DONE,DONE,'staff','staff',200,null],
];
for(const [id,initial,dst,next,first,second,expected,code] of races){
  scenario(id,'real row lock and serialized outcome',async(f,record)=>{
    const isGuest=[first,second].includes('public');
    const {staff,customer,order}=await base(f,async(c,loc,_staff,owner,promo)=>({
      order:await f.order(c,loc,{owner:isGuest?null:owner,promo,status:initial,discount:'10000'}),
    }));
    const before=await oracle(order);
    const doing=actor=>actor==='customer'?customer:staff;
    const run=(actor,state,hook)=>actor==='public'?cancel(order,{hook}):
      patch(order,state,doing(actor),{token:jwt(doing(actor)),hook});
    const gate=http.gate(patterns.status);
    const inject=id==='PG25-08';
    const holder=run(first,dst,async(stage,event)=>{
      await gate.hook(stage,event);
      if(inject&&stage==='before'&&event.sql==='COMMIT')throw new Error('before COMMIT fault');
    });
    let waiter;
    try{
      const point=await gate.reached();
      assert.equal(point.rows,1);
      waiter=run(second,next);
      record({type:'lock',...await http.observe(waiter,point,patterns.lock)});
      assert.equal(holder.context.responded,false);
      assert.equal(waiter.context.responded,false);
    }finally{gate.release();}
    if(inject){
      response(await holder.promise,500,'INTERNAL');
      rolledBack(holder);
      record({type:'fault',at:'before COMMIT',commitSent:false,rollback:true});
    }else success(await holder.promise,order,dst);
    if(expected===200)success(await waiter.promise,order,next);
    else response(await waiter.promise,expected,code);
    const actor=inject?second:first;
    changes(before,await oracle(order),dst,actor==='public'?null:doing(actor).id,dst===DONE?6:0,dst===VOID?'QA hủy':null);
  },id==='PG25-05'||id==='PG25-06'?['PG19-07']:id==='PG25-01'?['PG23-05']:[]);
}

scenario('PG25-07','different orders on the same customer serialize credit without lost updates',async(f,record)=>{
  const {staff,customer,a,b}=await base(f,async(c,loc,_staff,owner,promo)=>({
    a:await f.order(c,loc,{owner,promo,status:BREW,discount:'10000'}),
    b:await f.order(c,loc,{owner,promo,status:BREW,total:'47000'}),
  }));
  const oldA=await oracle(a),oldB=await oracle(b);
  const gate=http.gate(patterns.points);
  const holder=patch(a,DONE,staff,{token:jwt(staff),hook:gate.hook});
  let waiter;
  try{
    const point=await gate.reached();
    waiter=patch(b,DONE,staff,{token:jwt(staff)});
    record({type:'lock',...await http.observe(waiter,point,patterns.points)});
    assert.equal(waiter.context.responded,false);
  }finally{gate.release();}
  success(await holder.promise,a,DONE);
  success(await waiter.promise,b,DONE);
  const afterA=await oracle(a),afterB=await oracle(b);
  assert.equal(afterA.totals.points-oldA.totals.points,10);
  assert.equal(afterA.points[0].khach_id,customer.id);
  assert.equal(afterB.points[0].khach_id,customer.id);
  changes({...oldA,totals:{points:afterA.totals.points-6}},afterA,DONE,staff.id,6);
  changes({...oldB,totals:{points:afterB.totals.points-4}},afterB,DONE,staff.id,4);
},['PG23-05']);

async function shiftOracle(loc) {
  const shift=await one('SELECT trang_thai, dong_luc::text, tien_dau_ca::text,doanh_thu_ca::text,tien_mat_ky_vong::text,'+
    'tien_mat_thuc_te::text,tien_ck_thuc_te::text,tien_chenh_lech::text,ghi_chu FROM ca_lam WHERE id=$1',[loc.shift.id]);
  const orders=await read('SELECT ma_don,trang_thai, phuong_thuc_tt, thanh_tien::text FROM don_hang WHERE ca_lam_id=$1',
    [loc.shift.id]);
  return {shift,orders};
}
async function assertClose(loc, before, body = {}) {
  const request=closeShift(loc,body);
  const dto=response(await request.promise,200);
  const expected={ TIEN_MAT:0n,CHUYEN_KHOAN:0n };
  for(const o of before.orders)if(o.trang_thai===DONE)expected[o.phuong_thuc_tt]+=BigInt(o.thanh_tien);
  const cash=Number(BigInt(before.shift.tien_dau_ca)+expected.TIEN_MAT);
  const total=Number(expected.TIEN_MAT+expected.CHUYEN_KHOAN);
  const wire=Number(expected.CHUYEN_KHOAN);
  const receivedCash=body.tien_mat_thuc_te??90400,receivedWire=body.tien_ck_thuc_te??49700;
  assert.deepEqual([dto.trang_thai,dto.doanh_thu_ca,dto.tien_mat_ky_vong,dto.tien_ck_ky_vong,
    dto.tien_mat_thuc_te,dto.tien_ck_thuc_te,dto.tien_chenh_lech],
  ['DA_DONG',total,cash,wire,receivedCash,receivedWire,receivedCash-cash]);
  const closed=(await shiftOracle(loc)).shift;
  assert.deepEqual([closed.trang_thai,Number(closed.doanh_thu_ca),Number(closed.tien_mat_ky_vong),
    Number(closed.tien_mat_thuc_te),Number(closed.tien_ck_thuc_te),Number(closed.tien_chenh_lech)],
  ['DA_DONG',total,cash,receivedCash,receivedWire,receivedCash-cash]);
  assert.ok(closed.dong_luc);
  assert.equal(closed.ghi_chu,body.ghi_chu??'QA đối soát');
  return { revenue:total,cashExpected:cash,wireExpected:wire,difference:receivedCash-cash };
}

scenario('PG18X-01','C18 denies a close with mixed pending orders in only the target shift',async f=>{
  const {loc, second}=await base(f,async(c,loc)=>{
    await f.order(c,loc,{status:OPEN});await f.order(c,loc,{status:BREW});
    const second=await f.lane(c);await f.order(c,second,{status:OPEN});
    return {second};
  });
  const a=await shiftOracle(loc),b=await shiftOracle(second);
  const req=closeShift(loc);
  const result=await req.promise;
  assert.equal(result.status,409);
  assert.equal(result.body.error.code,'CON_DON_CHUA_KET_THUC');
  assert.deepEqual([...result.body.ma_don].sort(),a.orders.map(o=>o.ma_don).sort());
  unchanged(req);
  assert.deepEqual(await shiftOracle(loc),a);
  assert.deepEqual(await shiftOracle(second),b);
});

scenario('PG18X-02','C18 reads committed pending state before the terminal transition commits',async(f,record)=>{
  const {loc,staff,order}=await base(f,async(c,loc,_staff,owner,promo)=>({
    order:await f.order(c,loc,{status:BREW,owner,promo,discount:'10000'}),
  }));
  const before=await shiftOracle(loc);
  const o=await oracle(order);
  const gate=http.gate(patterns.status);
  const pending=patch(order,DONE,staff,{token:jwt(staff),hook:gate.hook});
  try{
    await gate.reached();
    const req=closeShift(loc);
    const result=await req.promise;
    assert.equal(result.status,409);
    assert.equal(result.body.error.code,'CON_DON_CHUA_KET_THUC');
    assert.deepEqual(result.body.ma_don,[order.ma_don]);
    assert.equal(pending.context.responded,false);
    assert.deepEqual(await shiftOracle(loc),before);
    assert.ok(req.trace.some(e=>/^SELECT ma_don FROM don_hang/.test(e.sql)&&e.rows===1));
    record({type:'timeline',pendingReadBeforeCommit:true,pendingCount:1,shiftCloseRespondedWhileHeld:true});
  }finally{gate.release();}
  success(await pending.promise,order,DONE);
  changes(o,await oracle(order),DONE,staff.id,6);
  record({type:'shift-oracle',...await assertClose(loc,await shiftOracle(loc))});
});

for(const [id,next] of [['PG18X-03',DONE],['PG18X-04',VOID]])scenario(id,'C18 shift totals after a committed '+next,async(f,record)=>{
  const {loc,staff,order,other}=await base(f,async(c,loc,_staff,owner,promo)=>{
    await f.order(c,loc,{status:DONE,total:'49700',method:'CHUYEN_KHOAN'});
    await f.order(c,loc,{status:VOID,total:'60000',promo});
    const other=await f.lane(c);
    return {other,order:await f.order(c,loc,{status:next===DONE?BREW:OPEN,total:'72600',discount:'10000',owner,promo})};
  });
  const old=await oracle(order),otherBefore=await shiftOracle(other);
  success(await patch(order,next,staff,{token:jwt(staff)}).promise,order,next);
  changes(old,await oracle(order),next,staff.id,next===DONE?6:0,next===VOID?'QA hủy':null);
  const after=await oracle(order);
  record({type:'shift-oracle',...await assertClose(loc,await shiftOracle(loc))});
  assert.deepEqual(await shiftOracle(other),otherBefore);
  assert.deepEqual(await oracle(order),after);
},['PG24-02']);

scenario('PG18X-05','rolled back order is still pending and stops shift close',async(f,record)=>{
  const {loc,staff,order}=await base(f,async(c,loc,_staff,owner,promo)=>({
    order:await f.order(c,loc,{status:BREW,owner,promo,discount:'10000'}),
  }));
  const baseline=await shiftOracle(loc),old=await oracle(order);
  const request=patch(order,DONE,staff,{token:jwt(staff),hook:(stage,e)=>{
    if(stage==='before'&&e.sql==='COMMIT')throw new Error('pre-commit fault');
  }});
  response(await request.promise,500,'INTERNAL');
  rolledBack(request);
  const close=await closeShift(loc).promise;
  assert.equal(close.status,409);
  assert.equal(close.body.error.code,'CON_DON_CHUA_KET_THUC');
  assert.deepEqual(close.body.ma_don,[order.ma_don]);
  assert.deepEqual(await oracle(order),old);
  assert.deepEqual(await shiftOracle(loc),baseline);
  record({type:'fault',at:'pre-COMMIT',commitSent:false,rollback:true});
});

scenario('PG18X-06','quote, voucher, create, retry, complete and close under real pricing SQL',async(f,record)=>{
  const {loc,staff,customer,promo,food}=await base(f,async(c,loc)=>({food:await f.catalog(c,loc)}));
  const token=jwt(customer);
  const uuid=randomUUID();
  const body={ban_id:Number(loc.board.id),ma_giam_gia:promo.ma,ma_client:uuid,phuong_thuc_tt:'TIEN_MAT',mon:[{
    mon_id:Number(food.dish.id),tuy_chon_id:[Number(food.choice.id)],topping_id:[Number(food.topping.id)],so_luong:2,gia:1,
  }],thanh_tien:1};
  const pricing=await one('SELECT mc.gia_co_ban::text,t.phu_thu::text,p.gia::text,v.gia_tri::text,v.da_dung '+
    'FROM mon_chi_nhanh mc CROSS JOIN tuy_chon t CROSS JOIN topping p CROSS JOIN ma_giam_gia v '+
    'WHERE mc.mon_id=$1 AND mc.chi_nhanh_id=$2 AND t.id=$3 AND p.id=$4 AND v.id=$5',
  [food.dish.id,loc.branch.id,food.choice.id,food.topping.id,promo.id]);
  const total=(BigInt(pricing.gia_co_ban)+BigInt(pricing.phu_thu)+BigInt(pricing.gia))*2n;
  const expected=[Number(total),Number(pricing.gia_tri),Number(total-BigInt(pricing.gia_tri))];
  const money=d=>[d.tong_tien_hang,d.tien_giam,d.thanh_tien];
  const quote=response(await http.call('POST',Q+'/tam-tinh',body).promise,200);
  assert.deepEqual(money(quote),expected);
  const check=response(await http.call('POST','/api/ma-giam-gia/kiem-tra',{...body,ma:promo.ma}).promise,200);
  assert.equal(check.hop_le,true);
  assert.equal(check.so_tien_giam,expected[1]);
  assert.equal(check.thanh_tien,expected[2]);
  assert.equal((await one('SELECT da_dung FROM ma_giam_gia WHERE id=$1',[promo.id])).da_dung,pricing.da_dung);
  await f.planHttpCreate(uuid,{chi_nhanh_id:loc.branch.id,ban_id:loc.board.id,khach_id:customer.id,ca_lam_id:loc.shift.id,
    ma_giam_gia_id:promo.id});
  const create=response(await http.call('POST',Q,body,{token}).promise,201);
  keys(create,six);
  assert.deepEqual(money(create),expected);
  const row=await one('SELECT id::text, khach_id::text,chi_nhanh_id::text, ban_id::text, ca_lam_id::text,'+
    'ma_giam_gia_id::text,trang_thai,tong_tien_hang::text,tien_giam::text,thanh_tien::text FROM don_hang WHERE ma_client=$1',
  [uuid]);
  assert.equal(String(create.id),row.id);
  assert.deepEqual([row.ban_id,row.ca_lam_id,row.khach_id],[loc.board.id,loc.shift.id,customer.id]);
  const replay=response(await http.call('POST',Q,body,{token}).promise,200);
  assert.deepEqual(replay,create);
  const start=await oracle(row);
  assert.equal(start.voucher.da_dung,pricing.da_dung+1);
  assert.equal(start.logs.length,1);
  assert.equal(start.logs[0].den_trang_thai,OPEN);
  assert.deepEqual(start.details.map(d=>d.thanh_tien),[String(total)]);
  assert.equal(start.choices.length,2);
  const member=response(await detail(row,token).promise,200);
  assert.ok(!Object.hasOwn(member,'ma_client'));
  response(await get(publicPath({ma_client:uuid})).promise,404,'NOT_FOUND');
  success(await patch(row,BREW,staff,{token:jwt(staff)}).promise,row,BREW);
  const brewing=await oracle(row);
  changes(start,brewing,BREW,staff.id);
  success(await patch(row,DONE,staff,{token:jwt(staff)}).promise,row,DONE);
  changes(brewing,await oracle(row),DONE,staff.id,Number(BigInt(expected[2])/10000n));
  record({type:'cross-module-oracle',amounts:expected,voucherDelta:1,
    ...await assertClose(loc,await shiftOracle(loc),{tien_mat_thuc_te:82600,tien_ck_thuc_te:0})});
});

const faults=[
  ['PGF-01',patterns.status,'after',false],['PGF-02',patterns.points,'after',false],
  ['PGF-03',patterns.ledger,'after',false],['PGF-04',patterns.log,'after',false],
  ['PGF-05',patterns.commit,'before',false],['PGF-06',patterns.status,'after',true],
  ['PGF-07',patterns.log,'after',true],['PGF-08',patterns.commit,'before',true],
];
for(const [id,pattern,phase,isGuest] of faults)scenario(id,'rollback after fault at '+phase+' SQL barrier',async(f,record)=>{
  const {staff,order}=await base(f,async(c,loc,_staff,owner,promo)=>({
    order:await f.order(c,loc,{owner:isGuest?null:owner,status:isGuest?OPEN:BREW,promo,discount:'10000'}),
  }));
  const old=await oracle(order);
  const gate=http.gate(pattern,phase);
  const hook=async(stage,e)=>{
    await gate.hook(stage,e);
    if(stage===phase&&pattern.test(e.sql))throw new Error('Injected QA fault');
  };
  const request=isGuest?cancel(order,{hook}):patch(order,DONE,staff,{token:jwt(staff),hook});
  let point;
  try{
    point=await gate.reached();
    assert.equal(point.sent,phase==='after');
    if(phase==='after')assert.equal(point.rows,1);
    assert.equal(request.context.responded,false);
    assert.deepEqual(await oracle(order),old);
  }finally{gate.release();}
  response(await request.promise,500,'INTERNAL');
  rolledBack(request);
  assert.deepEqual(await oracle(order),old);
  record({type:'fault',phase,sent:point.sent,affected:point.rows??null,statement:point.sql,
    responseBeforeRelease:false,rollback:true,oracleUnchanged:true});
});

scenario('REG-VOUCHER-01','editing and disabling a fixture code preserve historical order money',async(f,record)=>{
  const {staff,order,promo,loc}=await base(f,async(c,loc,_staff,owner,promo)=>{
    const order=await f.order(c,loc,{promo,owner,status:DONE,discount:'10000'});
    await f.details(c,order,await f.catalog(c,loc));
    return {order};
  });
  const old=await oracle(order);
  const token=jwt(staff),url='/api/ma-giam-gia/'+promo.id;
  const dto=response(await http.call('PUT',url,{
    loai_giam:'SO_TIEN',gia_tri:20000,don_toi_thieu:0,giam_toi_da:null,
    tu_luc:promo.tu_luc,den_luc:promo.den_luc,so_luot_toi_da:20,chi_nhanh_id:Number(loc.branch.id),
  },{token}).promise,200);
  assert.equal(dto.gia_tri,20000);
  const toggled=response(await http.call('PATCH',url+'/bat-tat',{dang_bat:false},{token}).promise,200);
  assert.equal(toggled.dang_bat,false);
  assert.deepEqual(await oracle(order),old);
  record({type:'voucher-regression',historyPreserved:true});
});

scenario('REG-CREATE-01','create, voucher and child writes roll back together before COMMIT',async(f,record)=>{
  const {loc,customer,promo,food}=await base(f,async(c,loc)=>({food:await f.catalog(c,loc)}));
  const uuid=randomUUID();
  const body={ban_id:Number(loc.board.id),ma_giam_gia:promo.ma,ma_client:uuid,phuong_thuc_tt:'TIEN_MAT',mon:[{
    mon_id:Number(food.dish.id),tuy_chon_id:[Number(food.choice.id)],topping_id:[Number(food.topping.id)],so_luong:1,
  }]};
  const initial=await qa.snapshot(db.observer);
  await f.planHttpCreate(uuid,{chi_nhanh_id:loc.branch.id,ban_id:loc.board.id,khach_id:customer.id,ca_lam_id:loc.shift.id,
    ma_giam_gia_id:promo.id});
  const request=http.call('POST',Q,body,{token:jwt(customer),hook:(stage,e)=>{
    if(stage==='before'&&e.sql==='COMMIT')throw new Error('Pre-COMMIT create fault');
  }});
  response(await request.promise,500,'INTERNAL');
  rolledBack(request);
  for(const pattern of [/^INSERT INTO don_hang /,/^INSERT INTO chi_tiet_don /,/^INSERT INTO chi_tiet_don_tuy_chon /,
    patterns.log,/^UPDATE ma_giam_gia SET da_dung/]){
    assert.ok(request.trace.some(e=>e.sent&&e.rows===1&&pattern.test(e.sql)));
  }
  assert.deepEqual(await qa.snapshot(db.observer),initial);
  assert.equal((await one('SELECT count(*)::int AS n FROM don_hang WHERE ma_client=$1',[uuid])).n,0);
  record({type:'fault',at:'pre-COMMIT create',commitSent:false,fixtureSnapshotUnchanged:true});
});

scenario('COMPAT-04.06','authenticated error distinctions and refresh after terminal conflict',async(f,record)=>{
  const {loc,staff,customer,guest}=await base(f,async(c,loc)=>({guest:await f.order(c,loc)}));
  const token=jwt(staff);
  for (const bearer of [undefined,'invalid',jwt(staff,{expires:-60})]){
    response(await detail(guest,bearer).promise,401,'UNAUTHORIZED');
  }
  response(await list(jwt(customer),{chi_nhanh_id:loc.branch.id}).promise,403,'FORBIDDEN');
  response(await detail({id:'9999999999999'},token).promise,404,'NOT_FOUND');
  response(await detail({id:'0'},token).promise,400,'VALIDATION');
  const first=response(await list(token,{chi_nhanh_id:loc.branch.id,trang_thai:OPEN}).promise,200);
  assert.deepEqual(first.don_hang.map(o=>String(o.id)),[guest.id]);
  success(await cancel(guest).promise,guest,VOID);
  response(await patch(guest,VOID,staff,{token}).promise,409,terminal);
  const fresh=response(await detail(guest,token).promise,200);
  assert.equal(fresh.trang_thai,VOID);
  assert.ok(!Object.hasOwn(fresh,'ma_client'));
  const second=response(await list(token,{chi_nhanh_id:loc.branch.id,trang_thai:OPEN}).promise,200);
  assert.deepEqual(second.don_hang,[]);
  assert.equal(second.tong,0);
  record({type:'compatibility',httpErrors:[400,401,403,404,409],refetchedTerminal:true,queueRefreshed:true});
});

