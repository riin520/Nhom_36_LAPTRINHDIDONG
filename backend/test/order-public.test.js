'use strict';

// The C19 names and oracles come from pre-change-orders.cjs. This suite models
// the new text projections and tests the same policy cases against the real app.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { test } = require('node:test');
const { fixture, serve, bearer, deferred, rows } = require('./support/orderHttpMock');
const app = require('../src/app');
const AppError = require('../src/utils/AppError');

const ROOT = '/api/don-hang';
const A = 10;
const B = 11;
const STAFF = 12;
const OPEN = 'CHO_PHA';
const BREW = 'DANG_PHA';
const DONE = 'HOAN_TAT';
const VOID = 'HUY';
const STATES = [OPEN, BREW, DONE, VOID];
const CLOCK = '2026-12-13T03:00:00.000Z';
const REASON = 'QA cancellation';
const MAX = String(Number.MAX_SAFE_INTEGER);
const UNSAFE = '9007199254740992';
const COLLISION = '9007199254740993';
const MONEY = ['tong_tien_hang', 'tien_giam', 'thanh_tien'];
const SIX = ['id', 'ma_don', 'trang_thai', ...MONEY];
const HEADER_NUMBERS = ['id', 'chi_nhanh_id', 'ban_id', 'khach_id', 'ca_lam_id', 'ma_giam_gia_id', ...MONEY];
const LINE_NUMBERS = ['id', 'don_hang_id', 'mon_id', 'don_gia', 'phu_thu', 'thanh_tien'];
const CHOICE_NUMBERS = ['chi_tiet_don_id', 'tuy_chon_id', 'topping_id', 'phu_thu_snapshot'];
const MISS = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy đơn hàng' } };
const INTERNAL = { error: { code: 'INTERNAL', message: 'Lỗi hệ thống' } };

function makeOrder(id, customer, branch = '1') {
  return {
    id, ma_don: 'QA-' + id, ma_client: randomUUID(), chi_nhanh_id: branch,
    ban_id: '41', khach_id: customer, ca_lam_id: '81', ma_giam_gia_id: '91',
    trang_thai: OPEN, tong_tien_hang: '72600', tien_giam: '10000', thanh_tien: '62600',
    phuong_thuc_tt: 'TIEN_MAT', ghi_chu: 'QA note', ly_do_huy: null,
    tao_luc: '2026-12-12T17:00:00.000Z', hoan_tat_luc: null, huy_luc: null,
  };
}

function setState(order, state) {
  order.trang_thai = state;
  order.hoan_tat_luc = state === DONE ? CLOCK : null;
  order.huy_luc = state === VOID ? CLOCK : null;
  order.ly_do_huy = state === VOID ? REASON : null;
}

function asNumbers(row, keys) {
  const copy = { ...row };
  for (const key of keys) if (row[key] !== null) copy[key] = Number(row[key]);
  return copy;
}

// Both reads and mutations explicitly select keys and cast BIGINT as text.
function project(columns, records, exact) {
  const fields = columns.trim().split(', ').map((item) => {
    const match = /^(?:\w+\.)?(\w+)(::text)?(?: AS (\w+))?$/.exec(item);
    assert.ok(match, 'Unsupported explicit projection');
    return { field: match[1], asText: Boolean(match[2]), alias: match[3] || match[1] };
  });
  for (const key of exact) assert.ok(fields.some((f) => f.field === key && f.alias === key && f.asText), key);
  return rows(...records.map((row) => Object.fromEntries(fields.map(({ field, asText, alias }) => {
    assert.ok(Object.hasOwn(row, field), field);
    return [alias, asText && row[field] !== null ? String(row[field]) : row[field]];
  }))));
}

function model() {
  const ctx = fixture();
  const guest = makeOrder('101', null);
  const member = makeOrder('102', String(A));
  const other = makeOrder('103', String(B), '2');
  const orders = [guest, member, other];
  ctx.sample = { guest, member, other };
  ctx.state = {
    orders,
    details: orders.map(({ id }) => ({
      id: String(BigInt(id) + 1000n), don_hang_id: id, mon_id: '51', ten_mon: 'QA snapshot',
      don_gia: '30000', phu_thu: '6300', so_luong: 2, thanh_tien: '72600', ghi_chu: null,
    })),
    choices: orders.flatMap(({ id }) => {
      const line = String(BigInt(id) + 1000n);
      return [
        { chi_tiet_don_id: line, tuy_chon_id: '31', topping_id: null, so_luong_topping: 1, ten_snapshot: 'QA option', phu_thu_snapshot: '5000' },
        { chi_tiet_don_id: line, tuy_chon_id: null, topping_id: '61', so_luong_topping: 1, ten_snapshot: 'QA topping', phu_thu_snapshot: '1300' },
      ];
    }),
    users: {
      [A]: { id: A, vai_tro: 'KHACH', chi_nhanh_id: null, bi_khoa: false, diem_tich_luy: 8 },
      [B]: { id: B, vai_tro: 'KHACH', chi_nhanh_id: null, bi_khoa: false, diem_tich_luy: 9 },
      [STAFF]: { id: STAFF, vai_tro: 'QUAN_LY', chi_nhanh_id: 1, bi_khoa: false, diem_tich_luy: 0 },
    },
    logs: [], ledger: [], voucherUsed: 3,
  };
  ctx.final = [];
  const locks = new Map();
  let nextSession = 0;

  const header = (row) => ({ ...row, ten_ban: 'QA table', ten: 'QA branch' });

  ctx.read = (sql, params) => {
    if (sql.includes('FROM nguoi_dung')) {
      const user = ctx.state.users[params[0]];
      return user ? rows({ ...user }) : rows();
    }
    const columns = /^SELECT (.+?) FROM /.exec(sql)?.[1];
    assert.ok(columns, 'Unexpected model read');
    if (sql.includes('FROM don_hang d JOIN ban b')) {
      let found;
      if (sql.endsWith('WHERE d.id = $1')) {
        found = ctx.state.orders.filter((o) => o.id === String(params[0]));
      } else {
        assert.match(sql, /WHERE d\.ma_client = \$1 AND d\.khach_id IS NULL$/);
        found = ctx.state.orders.filter((o) => o.ma_client === params[0] && o.khach_id === null);
      }
      return project(columns, found.map(header), HEADER_NUMBERS);
    }
    const ids = new Set(params[0].map(String));
    if (sql.includes('FROM chi_tiet_don_tuy_chon')) {
      return project(columns, ctx.state.choices.filter((x) => ids.has(x.chi_tiet_don_id)), CHOICE_NUMBERS);
    }
    assert.match(sql, /FROM chi_tiet_don ct WHERE ct\.don_hang_id = ANY/);
    return project(columns, ctx.state.details.filter((x) => ids.has(x.don_hang_id)), LINE_NUMBERS);
  };

  async function lock(id, tx) {
    while (locks.has(id)) {
      ctx.onWait?.();
      await locks.get(id).promise;
    }
    locks.set(id, deferred());
    tx.lockedId = id;
  }

  function finish(tx, action) {
    if (action === 'COMMIT' && tx.order) {
      const index = ctx.state.orders.findIndex((o) => o.id === tx.lockedId);
      assert.ok(index >= 0);
      ctx.state.orders[index] = tx.order;
      ctx.state.logs.push(...tx.logs);
    }
    if (tx.lockedId !== null) {
      const latch = locks.get(tx.lockedId);
      locks.delete(tx.lockedId);
      latch.resolve();
    }
    tx.active = false;
    ctx.final.push({ action, session: tx.session });
    return rows();
  }

  async function execute(tx, sql, params) {
    if (sql === 'BEGIN') {
      tx.active = true;
      return rows();
    }
    assert.equal(tx.active, true);
    if (sql === 'COMMIT' || sql === 'ROLLBACK') return finish(tx, sql);

    if (sql.endsWith('FROM nguoi_dung WHERE id = $1 FOR SHARE')) {
      return ctx.read(sql, params);
    }

    if (sql.startsWith('SELECT ')) {
      const isPublic = sql.includes('WHERE ma_client = $1');
      const columns = isPublic
        ? /^SELECT (.+?) FROM don_hang WHERE ma_client = \$1 AND khach_id IS NULL FOR UPDATE$/.exec(sql)?.[1]
        : /^SELECT (.+?) FROM don_hang WHERE id = \$1 FOR UPDATE$/.exec(sql)?.[1];
      assert.ok(columns, 'Lookup must select and lock the scoped row in one statement');
      const matches = isPublic
        ? (o) => o.ma_client === params[0] && o.khach_id === null
        : (o) => o.id === String(params[0]);
      const initial = ctx.state.orders.find(matches);
      if (!initial) return rows();
      await lock(initial.id, tx);
      const found = ctx.state.orders.filter(matches);
      const required = isPublic ? ['id', ...MONEY] : ['id', 'chi_nhanh_id', 'khach_id', ...MONEY];
      return project(columns, found, required);
    }

    if (sql.startsWith('UPDATE don_hang SET trang_thai')) {
      const isPublic = sql.startsWith("UPDATE don_hang SET trang_thai = 'HUY'");
      const [state, reason, id, prior] = isPublic ? [VOID, params[0], params[1], OPEN] : params;
      assert.equal(String(id), tx.lockedId, 'The write must target the locked order');
      const order = ctx.state.orders.find((o) => o.id === tx.lockedId && o.trang_thai === prior);
      if (!order || ctx.noUpdate) return rows();
      assert.equal(state, VOID);
      tx.order = { ...order, trang_thai: state, ly_do_huy: reason, huy_luc: CLOCK };
      const columns = isPublic
        ? /WHERE id = \$2 AND trang_thai = 'CHO_PHA' RETURNING (.+)$/.exec(sql)?.[1]
        : /WHERE id = \$3 AND trang_thai = \$4::varchar RETURNING (.+)$/.exec(sql)?.[1];
      assert.ok(columns, 'Expected guarded UPDATE with explicit RETURNING');
      return project(columns, [{ ...tx.order, ...ctx.returningOverride }], ['id', ...MONEY]);
    }

    assert.match(sql, /^INSERT INTO don_hang_log /);
    const isPublic = sql.includes("VALUES ($1, 'CHO_PHA', 'HUY', NULL, $2)");
    const [id, prior, state, actor, reason] = isPublic ? [params[0], OPEN, VOID, null, params[1]] : params;
    assert.equal(String(id), tx.lockedId, 'The log must reference the locked order');
    tx.logs.push({ don_hang_id: id, tu_trang_thai: prior, den_trang_thai: state, nguoi_dung_id: actor, ghi_chu: reason });
    return rows();
  }

  ctx.connect = () => {
    const tx = { session: ++nextSession, lockedId: null, active: false, logs: [] };
    return {
      async query(source, params = []) {
        const query = source.trim().replace(/\s+/g, ' ');
        ctx.calls.push({ query, params, session: tx.session });
        await ctx.before?.(query);
        const result = await execute(tx, query, params);
        await ctx.after?.(query);
        return result;
      },
      release() {
        assert.equal(tx.active, false);
        ctx.final.push({ action: 'RELEASE', session: tx.session });
      },
    };
  };
  return ctx;
}

const pathFor = (order) => ROOT + '/ma-client/' + order.ma_client;
const missingPath = () => ROOT + '/ma-client/' + randomUUID();
const auth = (id) => id === undefined ? {} : { Authorization: bearer(id) };
const read = (id) => ({ method: 'GET', headers: auth(id) });
const cancel = (reason = REASON, id) => ({ method: 'POST', body: { ly_do_huy: reason }, headers: auth(id) });
const patch = () => ({ method: 'PATCH', headers: auth(A), body: { trang_thai: VOID, ly_do_huy: REASON } });

function qa(name, run, modify) {
  test(name, async (t) => {
    const ctx = model();
    modify?.(ctx);
    const before = structuredClone(ctx.state);
    const send = await serve(t, ctx);
    await run({ t, ctx, before, send, ...ctx.sample });
  });
}

function operations(ctx, session) {
  return ctx.calls.filter((call) => call.session === session).map(({ query }) => {
    if (query.endsWith('FROM nguoi_dung WHERE id = $1 FOR SHARE')) return 'SELECT actor FOR SHARE';
    if (query.startsWith('SELECT ')) return query.endsWith('FOR UPDATE') ? 'SELECT FOR UPDATE' : 'SELECT';
    if (query.startsWith('UPDATE ')) return 'UPDATE don_hang';
    if (query.startsWith('INSERT ')) return 'INSERT don_hang_log';
    return query;
  });
}

function actual(t, result, ctx) {
  const tx = [...new Set(ctx.calls.map((x) => x.session).filter(Boolean))];
  t.diagnostic('OBS ' + JSON.stringify({
    status: result.status, code: result.body.error?.code ?? null,
    reads: operations(ctx, null), transactions: tx.map((session) => operations(ctx, session)),
    final: ctx.final.map((x) => x.action),
  }));
}

function expectError(r, n, code) {
  assert.equal(r.status, n);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
  assert.equal(typeof r.body.error.message, 'string');
}

function assertReadOnly(ctx, before) {
  assert.equal(ctx.calls.every((q) => q.session === null && q.query.startsWith('SELECT ')), true);
  assert.deepEqual(ctx.state, before);
  assert.deepEqual(ctx.final, []);
}

function assertNoDetails(ctx) {
  assert.equal(ctx.calls.some(({ query }) => query.includes('FROM chi_tiet_don')), false);
}

function assertNoAuth(ctx) {
  assert.equal(ctx.calls.some(({ query }) => query.includes('FROM nguoi_dung')), false);
}

function requireRollback(ctx, before, sessions = 1, writes = []) {
  assert.deepEqual(ctx.state, before);
  assert.equal(ctx.final.length, sessions * 2);
  for (const session of Array.from({ length: sessions }, (_, i) => i + 1)) {
    const stmts = operations(ctx, session);
    assert.deepEqual(stmts.slice(0, 2), ['BEGIN', 'SELECT FOR UPDATE']);
    assert.equal(stmts.at(-1), 'ROLLBACK');
    assert.deepEqual(stmts.filter((q) => /^(UPDATE|INSERT|DELETE)/.test(q)), writes);
    assert.equal(stmts.includes('COMMIT'), false);
    assert.deepEqual(ctx.final.filter((x) => x.session === session).map((x) => x.action), ['ROLLBACK', 'RELEASE']);
  }
}

function assertDetail(r, order, before, capability) {
  assert.equal(r.status, 200);
  const header = asNumbers(order, HEADER_NUMBERS);
  if (!capability) delete header.ma_client;
  const line = before.details.find((x) => x.don_hang_id === order.id);
  assert.deepEqual(r.body, {
    ...header, ten_ban: 'QA table', chi_nhanh_ten: 'QA branch',
    chi_tiet: [{
      ...asNumbers(line, LINE_NUMBERS),
      tuy_chon: [{ id: 31, ten: 'QA option', phu_thu: 5000 }],
      topping: [{ id: 61, ten: 'QA topping', gia: 1300, so_luong: 1 }],
    }],
  });
}

function expectedCancelled(before, target, actor, reason) {
  const expected = structuredClone(before);
  const order = expected.orders.find((x) => x.id === target.id);
  Object.assign(order, { trang_thai: VOID, huy_luc: CLOCK, ly_do_huy: reason });
  expected.logs.push({ don_hang_id: Number(order.id), tu_trang_thai: OPEN, den_trang_thai: VOID, nguoi_dung_id: actor, ghi_chu: reason });
  return { expected, order };
}

function assertCancelled(r, ctx, before, target, actor = null, reason = REASON) {
  assert.equal(r.status, 200);
  const { expected, order } = expectedCancelled(before, target, actor, reason);
  const numeric = asNumbers(order, ['id', ...MONEY]);
  assert.deepEqual(r.body, Object.fromEntries(SIX.map((k) => [k, numeric[k]])));
  assert.deepEqual(ctx.state, expected);
  assert.deepEqual(operations(ctx, 1), [
    'BEGIN', 'SELECT FOR UPDATE', ...(actor === null ? [] : ['SELECT actor FOR SHARE']),
    'UPDATE don_hang', 'INSERT don_hang_log', 'COMMIT',
  ]);
  assert.deepEqual(ctx.final.filter((x) => x.session === 1).map((x) => x.action), ['COMMIT', 'RELEASE']);
}

function publicGet(name, which, actor, state = OPEN) {
  qa(name, async ({ t, ctx, before, send, ...orders }) => {
    const order = orders[which];
    const r = await send(pathFor(order), read(actor));
    if (order.khach_id === null) {
      assertDetail(r, order, before, true);
    } else {
      const absent = await send(missingPath(), read(actor));
      assert.deepEqual(r, { status: 404, body: MISS });
      assert.deepEqual(r, absent);
      assertNoDetails(ctx);
    }
    assertReadOnly(ctx, before);
    assertNoAuth(ctx);
    actual(t, r, ctx);
  }, (ctx) => setState(ctx.sample[which], state));
}

function publicCancel(name, which, actor, state = OPEN) {
  qa(name, async ({ t, ctx, before, send, ...orders }) => {
    const order = orders[which];
    const r = await send(pathFor(order) + '/huy', cancel(' ' + REASON + ' ', actor));
    if (order.khach_id !== null) {
      const absent = await send(missingPath() + '/huy', cancel(REASON, actor));
      assert.deepEqual(r, { status: 404, body: MISS });
      assert.deepEqual(r, absent);
      requireRollback(ctx, before, 2);
    } else if (state === OPEN) {
      assertCancelled(r, ctx, before, order);
    } else {
      expectError(r, state === BREW ? 400 : 409, state === BREW ? 'TRANSITION_KHONG_HOP_LE' : 'DON_DA_KET_THUC');
      requireRollback(ctx, before);
    }
    assertNoAuth(ctx);
    actual(t, r, ctx);
  }, (ctx) => setState(ctx.sample[which], state));
}

publicGet('C19-01 guest GET capability', 'guest');
publicCancel('C19-02 guest cancel capability', 'guest');
publicGet('C19-03 member capability GET without JWT', 'member');
publicCancel('C19-04 member capability cancel without JWT', 'member');

qa('C19-05 member reads own numeric ID', async ({ t, ctx, before, send, member }) => {
  const r = await send(ROOT + '/' + member.id, read(A));
  assertDetail(r, member, before, false);
  assertReadOnly(ctx, before);
  actual(t, r, ctx);
});

qa('C19-06 member cancels own order by ID', async ({ t, ctx, before, send, member }) => {
  const r = await send(ROOT + '/' + member.id + '/trang-thai', patch());
  assertCancelled(r, ctx, before, member, A);
  actual(t, r, ctx);
});

qa('C19-07 unrelated member cannot read numeric ID', async ({ t, ctx, before, send, other }) => {
  const r = await send(ROOT + '/' + other.id, read(A));
  expectError(r, 403, 'FORBIDDEN');
  assertNoDetails(ctx);
  assertReadOnly(ctx, before);
  actual(t, r, ctx);
});

qa('C19-08 unrelated member cannot cancel numeric ID', async ({ t, ctx, before, send, other }) => {
  const r = await send(ROOT + '/' + other.id + '/trang-thai', patch());
  expectError(r, 403, 'FORBIDDEN');
  requireRollback(ctx, before);
  actual(t, r, ctx);
});

for (const [id, target, status] of [['09', missingPath(), 404], ['10', ROOT + '/ma-client/invalid-fixture-key', 400]]) {
  qa('C19-' + id + ' capability GET invalid or absent', async ({ t, ctx, before, send }) => {
    const r = await send(target, read());
    if (status === 404) assert.deepEqual(r, { status, body: MISS });
    else expectError(r, 400, 'VALIDATION');
    assertReadOnly(ctx, before);
    assertNoDetails(ctx);
    assert.equal(ctx.calls.length, status === 404 ? 1 : 0);
    actual(t, r, ctx);
  });
  qa('C19-' + id + ' capability cancel invalid or absent', async ({ t, ctx, before, send }) => {
    const r = await send(target + '/huy', cancel());
    if (status === 404) {
      assert.deepEqual(r, { status, body: MISS });
      requireRollback(ctx, before);
    } else {
      expectError(r, 400, 'VALIDATION');
      assertReadOnly(ctx, before);
      assert.equal(ctx.calls.length, 0);
    }
    actual(t, r, ctx);
  });
}

for (const state of STATES) {
  for (const [kind, actor] of [['no JWT', undefined], ['owner JWT', A], ['other JWT', B]]) {
    if (state === OPEN && actor === undefined) continue;
    publicGet('C19-X GET member ' + state + ' ' + kind, 'member', actor, state);
    publicCancel('C19-X cancel member ' + state + ' ' + kind, 'member', actor, state);
  }
}
for (const state of [BREW, DONE, VOID]) {
  publicCancel('C19-X guest cancelled from ' + state, 'guest', undefined, state);
}

for (const state of [BREW, DONE, VOID]) {
  publicGet('PUBLIC-A01 guest GET ' + state, 'guest', STAFF, state);
}
for (const state of STATES) {
  publicGet('PUBLIC-A02 staff JWT gives no public GET scope ' + state, 'member', STAFF, state);
  publicCancel('PUBLIC-A03 staff JWT gives no public cancel scope ' + state, 'member', STAFF, state);
}

for (const [label, token] of [['malformed', () => 'not-a-bearer-header'], ['expired', () => bearer(A, '-1s')]]) {
  qa('PUBLIC-A04 ' + label + ' Authorization has no scope or actor', async ({ ctx, before, send, guest, member }) => {
    const headers = { Authorization: token() };
    const req = { method: 'GET', headers };
    const write = { ...cancel(), headers };
    const hiddenGet = await send(pathFor(member), req);
    assert.deepEqual(hiddenGet, { status: 404, body: MISS });
    assertDetail(await send(pathFor(guest), req), guest, before, true);
    const hiddenCancel = await send(pathFor(member) + '/huy', write);
    assert.deepEqual(hiddenCancel, { status: 404, body: MISS });
    requireRollback(ctx, before);
    // Reuse the fixture after the explicitly asserted rollback.
    ctx.calls.length = 0;
    ctx.final.length = 0;
    const r = await send(pathFor(guest) + '/huy', write);
    assert.equal(r.status, 200);
    const { expected } = expectedCancelled(before, guest, null, REASON);
    assert.deepEqual(ctx.state, expected);
    assert.deepEqual(operations(ctx, 2), ['BEGIN', 'SELECT FOR UPDATE', 'UPDATE don_hang', 'INSERT don_hang_log', 'COMMIT']);
    assert.deepEqual(ctx.final.map((x) => x.action), ['COMMIT', 'RELEASE']);
    assertNoAuth(ctx);
  });
}

qa('PUBLIC-A05 UUID trim and lowercase still work for guest', async ({ ctx, send, before, guest }) => {
  const upper = ROOT + '/ma-client/' + encodeURIComponent(' ' + guest.ma_client.toUpperCase() + ' ');
  assertDetail(await send(upper, read()), guest, before, true);
  assertCancelled(await send(upper + '/huy', cancel()), ctx, before, guest);
  assertNoAuth(ctx);
});

for (const [label, raw, headers, n, message] of [
  ['malformed', '{', {}, 400, 'Dữ liệu yêu cầu không hợp lệ'],
  ['null', 'null', {}, 400, 'Dữ liệu yêu cầu không hợp lệ'],
  ['primitive string', '"reason"', {}, 400, 'Dữ liệu yêu cầu không hợp lệ'],
  ['primitive number', '1', {}, 400, 'Dữ liệu yêu cầu không hợp lệ'],
  ['primitive boolean', 'false', {}, 400, 'Dữ liệu yêu cầu không hợp lệ'],
  ['array', '[{"ly_do_huy":"reason"}]', {}, 400, 'Cần cung cấp ly_do_huy khi hủy đơn'],
  ['empty', '', {}, 400, 'Cần cung cấp ly_do_huy khi hủy đơn'],
  ['empty object', '{}', {}, 400, 'Cần cung cấp ly_do_huy khi hủy đơn'],
  ['too large', JSON.stringify({ ly_do_huy: 'a'.repeat(102400) }), {}, 413, 'Dữ liệu yêu cầu không hợp lệ'],
  ['charset', '{}', { 'Content-Type': 'application/json; charset=iso-8859-1' }, 415, 'Dữ liệu yêu cầu không hợp lệ'],
  ['encoding', '{}', { 'Content-Encoding': 'unsupported-encoding' }, 415, 'Dữ liệu yêu cầu không hợp lệ'],
]) {
  qa('PUBLIC-P01 parser and body ' + label, async ({ ctx, before, send, guest }) => {
    const r = await send(pathFor(guest) + '/huy', { method: 'POST', raw, headers });
    assert.deepEqual(r, { status: n, body: { error: { code: 'VALIDATION', message } } });
    assertReadOnly(ctx, before);
    assert.equal(ctx.calls.length, 0);
  });
}

// Node normally closes an aborted client connection. The local transport can
// signal abort while the socket remains writable, or supply mismatched framing
// to the real body-parser stream. No production middleware is replaced.
for (const [label, setup, after, haveContentType, expected] of [
  ['aborted', () => {}, (req) => req.emit('aborted'), true, { status: 400, body: { error: { code: 'VALIDATION', message: 'Dữ liệu yêu cầu không hợp lệ' } } }],
  ['size mismatch', (req) => { req.headers['content-length'] = String(Number(req.headers['content-length']) + 1); },
    () => {}, true, { status: 400, body: { error: { code: 'VALIDATION', message: 'Dữ liệu yêu cầu không hợp lệ' } } }],
  ['unexpected parser error', (req) => req.setEncoding('utf8'), () => {}, true, { status: 500, body: INTERNAL }],
  ['missing Content-Type', () => {}, () => {}, false,
    { status: 400, body: { error: { code: 'VALIDATION', message: 'Cần cung cấp ly_do_huy khi hủy đơn' } } }],
]) {
  test('PUBLIC-P02 transport ' + label, async (t) => {
    const server = createServer((req, res) => {
      setup(req);
      app(req, res);
      after(req);
      // Drain the actual framed body so the local test can close the socket.
      req.resume();
    });
    server.listen(0, '127.0.0.1');
    t.after(() => new Promise((resolve) => server.close(resolve)));
    await once(server, 'listening');
    const res = await fetch('http://127.0.0.1:' + server.address().port + missingPath() + '/huy', {
      method: 'POST', body: new Uint8Array(Buffer.from('{}')), signal: AbortSignal.timeout(5000),
      headers: haveContentType ? { 'Content-Type': 'application/json' } : {},
    });
    assert.deepEqual({ status: res.status, body: await res.json() }, expected);
  });
}

qa('PUBLIC-P03 parser then UUID then reason before lookup', async ({ ctx, before, send }) => {
  const path = ROOT + '/ma-client/invalid-fixture-key/huy';
  const malformed = await send(path, { method: 'POST', raw: '{' });
  const invalidUuid = await send(path, { method: 'POST', body: {} });
  assert.equal(malformed.body.error.message, 'Dữ liệu yêu cầu không hợp lệ');
  assert.equal(invalidUuid.body.error.message, 'ma_client phải là UUID hợp lệ');
  assert.equal(malformed.status, 400);
  assert.equal(invalidUuid.status, 400);
  assertReadOnly(ctx, before);
  assert.equal(ctx.calls.length, 0);
});

for (const [label, reason] of [
  ['null', null], ['boolean', true], ['number', 123], ['array', ['reason']], ['object', { text: 'reason' }],
  ['whitespace', ' \r\n\t '], ['256 BMP', 'a'.repeat(256)], ['256 astral', '😀'.repeat(256)],
  ['256 mixed', 'a'.repeat(128) + '😀'.repeat(128)], ['NUL middle', 'foo\0bar'], ['NUL first', '\0text'], ['NUL last', 'text\0'],
]) {
  qa('PUBLIC-V01 reject reason ' + label, async ({ ctx, before, send, guest }) => {
    expectError(await send(pathFor(guest) + '/huy', cancel(reason)), 400, 'VALIDATION');
    assertReadOnly(ctx, before);
    assert.equal(ctx.calls.length, 0);
  });
}

for (const [label, reason] of [
  ['255 BMP', 'à'.repeat(255)], ['255 astral', '😀'.repeat(255)],
  ['255 mixed with trim', 'a'.repeat(128) + '😀'.repeat(127)],
]) {
  qa('PUBLIC-V02 accept reason ' + label, async ({ ctx, before, send, guest }) => {
    const r = await send(pathFor(guest) + '/huy', {
      method: 'POST', body: { ly_do_huy: ' \t' + reason + '  ', extra_ignored: true },
    });
    assertCancelled(r, ctx, before, guest, null, reason);
  });
}

for (const [label, discount] of [['total and net', '0'], ['total and discount', MAX]]) {
  qa('PUBLIC-N01 safe boundary ' + label, async ({ ctx, before, send, guest }) => {
    const r = await send(pathFor(guest) + '/huy', cancel());
    assertCancelled(r, ctx, before, guest);
    assert.deepEqual([r.body.id, r.body.tong_tien_hang, r.body.tien_giam, r.body.thanh_tien],
      [Number(MAX), Number(MAX), Number(discount), discount === '0' ? Number(MAX) : 0]);
  }, ({ sample }) => {
    Object.assign(sample.guest, {
      id: MAX, tong_tien_hang: MAX, tien_giam: discount, thanh_tien: discount === '0' ? MAX : '0',
    });
  });
}

qa('PUBLIC-N02 colliding BIGINT order IDs are never bound to either write', async ({ ctx, before, send, guest }) => {
  assert.equal(Number(UNSAFE), Number(COLLISION));
  for (const order of [guest, before.orders.at(-1)]) {
    assert.deepEqual(await send(pathFor(order) + '/huy', cancel()), { status: 500, body: INTERNAL });
  }
  requireRollback(ctx, before, 2);
}, ({ sample, state }) => {
  sample.guest.id = UNSAFE;
  state.orders.push(makeOrder(COLLISION, null));
});

for (const field of MONEY) {
  qa('PUBLIC-N03 unsafe lookup ' + field, async ({ ctx, before, send, guest }) => {
    assert.deepEqual(await send(pathFor(guest) + '/huy', cancel()), { status: 500, body: INTERNAL });
    requireRollback(ctx, before);
  }, ({ sample }) => { sample.guest[field] = COLLISION; });
}

for (const field of ['id', ...MONEY]) {
  qa('PUBLIC-N04 unsafe RETURNING ' + field + ' rolls back before log and commit', async ({ ctx, before, send, guest }) => {
    ctx.returningOverride = { [field]: COLLISION };
    assert.deepEqual(await send(pathFor(guest) + '/huy', cancel()), { status: 500, body: INTERNAL });
    requireRollback(ctx, before, 1, ['UPDATE don_hang']);
  });
}

qa('PUBLIC-N05 unsafe member never reaches data or state handling', async ({ ctx, before, send, member }) => {
  const r = await send(pathFor(member), read(A));
  assert.deepEqual(r, { status: 404, body: MISS });
  assert.deepEqual(r, await send(missingPath(), read(A)));
  assertNoDetails(ctx);
  const p = await send(pathFor(member) + '/huy', cancel(REASON, A));
  assert.deepEqual(p, { status: 404, body: MISS });
  assert.deepEqual(p, await send(missingPath() + '/huy', cancel(REASON, A)));
  requireRollback(ctx, before, 2);
}, ({ sample }) => {
  setState(sample.member, DONE);
  Object.assign(sample.member, { id: COLLISION, thanh_tien: COLLISION });
});

for (const [label, stmt, phase, writes] of [
  ['after update', 'UPDATE don_hang', 'after', ['UPDATE don_hang']],
  ['after insert log', 'INSERT INTO don_hang_log', 'after', ['UPDATE don_hang', 'INSERT don_hang_log']],
  ['before commit is submitted', 'COMMIT', 'before', ['UPDATE don_hang', 'INSERT don_hang_log']],
]) {
  qa('PUBLIC-T01 fault ' + label, async ({ ctx, before, send, guest }) => {
    ctx[phase] = (sql) => {
      if (sql.startsWith(stmt)) throw new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
    };
    assert.deepEqual(await send(pathFor(guest) + '/huy', cancel()), { status: 500, body: INTERNAL });
    if (stmt === 'COMMIT') {
      // The harness records the COMMIT attempt at the client boundary, then
      // injects the fault before execute() has applied it to the model.
      assert.deepEqual(operations(ctx, 1), ['BEGIN', 'SELECT FOR UPDATE', ...writes, 'COMMIT', 'ROLLBACK']);
      assert.deepEqual(ctx.final.map((x) => x.action), ['ROLLBACK', 'RELEASE']);
      assert.deepEqual(ctx.state, before);
    } else {
      requireRollback(ctx, before, 1, writes);
    }
  });
}

qa('PUBLIC-T02 conditional UPDATE with no row rolls back before log', async ({ ctx, before, send, guest }) => {
  ctx.noUpdate = true;
  expectError(await send(pathFor(guest) + '/huy', cancel()), 409, 'DON_DA_KET_THUC');
  requireRollback(ctx, before, 1, ['UPDATE don_hang']);
});

function holdCommit(ctx) {
  const reached = deferred();
  const release = deferred();
  ctx.before = async (sql) => {
    if (sql === 'COMMIT') {
      reached.resolve();
      await release.promise;
    }
  };
  return { reached: reached.promise, release: release.resolve };
}

async function untilBlocked(reached, response) {
  await Promise.race([
    reached,
    response.then(() => { throw new Error('Response completed before reaching the expected transaction stage'); }),
  ]);
}

qa('PUBLIC-T03 success waits for COMMIT in the model', async ({ ctx, before, send, guest }) => {
  const gate = holdCommit(ctx);
  let finished = false;
  const pending = send(pathFor(guest) + '/huy', cancel()).then((r) => { finished = true; return r; });
  try {
    await untilBlocked(gate.reached, pending);
    await new Promise((resolve) => setTimeout(resolve, 25));
    assert.equal(finished, false);
    assert.deepEqual(ctx.state, before);
  } finally {
    gate.release();
  }
  assertCancelled(await pending, ctx, before, guest);
});

qa('PUBLIC-T04 two guest cancels produce one write and one log in the lock model', async ({ ctx, before, send, guest }) => {
  const gate = holdCommit(ctx);
  const waiting = deferred();
  ctx.onWait = waiting.resolve;
  const target = pathFor(guest) + '/huy';
  const first = send(target, cancel());
  let second;
  try {
    await untilBlocked(gate.reached, first);
    second = send(target, cancel('second'));
    await untilBlocked(waiting.promise, second);
    assert.deepEqual(ctx.state, before);
  } finally {
    gate.release();
  }
  assertCancelled(await first, ctx, before, guest);
  expectError(await second, 409, 'DON_DA_KET_THUC');
  assert.deepEqual(operations(ctx, 2), ['BEGIN', 'SELECT FOR UPDATE', 'ROLLBACK']);
  assert.deepEqual(ctx.final.filter((x) => x.session === 2).map((x) => x.action), ['ROLLBACK', 'RELEASE']);
});
