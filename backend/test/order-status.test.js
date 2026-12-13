'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  model, serve, bearer, deferred, internalFault, statusPath, publicPath, header, change,
  steps, finalSteps, holdCommit, expectBlocked, CLOSE, OWNER, MANAGER, A, B, LOCKED, UNKNOWN_ROLE,
  OPEN, BREW, DONE, VOID, CLOCK, MAX_POINTS, MONEY, SIX,
} = require('./support/orderStatusHttp');
const { kyToken } = require('../src/middleware/auth');
const app = require('../src/app');

const SAFE = '9007199254740991';
const UNSAFE = '9007199254740992';
const COLLISION = '9007199254740993';
const INTERNAL = { error: { code: 'INTERNAL', message: 'Loi he thong' } };
const REASON = 'QA reason';

function qa(name, run, setup) {
  test(name, async (t) => {
    const ctx = model();
    setup?.(ctx);
    const before = structuredClone(ctx.state);
    const send = await serve(t, ctx);
    await run({ t, ctx, before, send, ...ctx.sample });
  });
}

function err(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
  assert.equal(typeof r.body.error.message, 'string');
}

function unchanged(ctx, before) {
  assert.deepEqual(ctx.state, before);
}

function authOnly(ctx, before, reads = 1) {
  unchanged(ctx, before);
  assert.equal(ctx.calls.length, reads);
  assert.equal(ctx.calls.every(({ query, session }) => query.includes('FROM nguoi_dung') && session === null), true);
  assert.deepEqual(ctx.final, []);
}

function rolledBack(ctx, before, writes = [], session = 1) {
  unchanged(ctx, before);
  const trace = steps(ctx, session);
  assert.deepEqual(trace.slice(0, 2), ['BEGIN', 'SELECT FOR UPDATE']);
  assert.deepEqual(trace.filter((step) => /UPDATE |INSERT /.test(step)), writes);
  assert.deepEqual(finalSteps(ctx, session), ['ROLLBACK', 'RELEASE']);
  assert.equal(trace.at(-1), 'ROLLBACK');
}

function expectedBody(order, state) {
  const numeric = ['id', ...MONEY];
  return Object.fromEntries(SIX.map((field) => [field, field === 'trang_thai' ? state :
    numeric.includes(field) ? Number(order[field]) : order[field]]));
}

function applyExpected(state, order, newState, actor, reason, points) {
  const saved = state.orders.find((r) => r.id === order.id);
  saved.trang_thai = newState;
  if (newState === DONE) saved.hoan_tat_luc = CLOCK;
  if (newState === VOID) {
    saved.huy_luc = CLOCK;
    saved.ly_do_huy = reason;
  }
  if (points) {
    const customer = Number(order.khach_id);
    state.users[customer].diem_tich_luy += points;
    state.ledger.push({
      khach_id: customer, don_hang_id: Number(order.id), thay_doi: points, ly_do: 'Hoan tat don',
    });
  }
  state.log.push({
    don_hang_id: Number(order.id), tu_trang_thai: order.trang_thai,
    den_trang_thai: newState, nguoi_dung_id: actor, ghi_chu: reason,
  });
}

function committed(r, ctx, before, order, state, { actor = OWNER, reason = null, points = 0 } = {}) {
  assert.deepEqual(r, { status: 200, body: expectedBody(order, state) });
  const expected = structuredClone(before);
  applyExpected(expected, order, state, actor, reason, points);
  assert.deepEqual(ctx.state, expected);
  const writes = points ? ['UPDATE nguoi_dung', 'INSERT INTO lich_su_diem'] : [];
  assert.deepEqual(steps(ctx, 1), [
    'BEGIN', 'SELECT FOR UPDATE', ...(actor === null ? [] : ['SELECT actor FOR SHARE']), 'UPDATE don_hang',
    ...writes, 'INSERT INTO don_hang_log', 'COMMIT',
  ]);
  assert.deepEqual(finalSteps(ctx, 1), ['COMMIT', 'RELEASE']);
}

function price(order, total, discount = '0') {
  Object.assign(order, { tong_tien_hang: total, tien_giam: discount, thanh_tien: String(BigInt(total) - BigInt(discount)) });
}

qa('PATCH-A01 owner may update an order in another branch', async ({ ctx, before, send, foreign }) => {
  committed(await send(statusPath(foreign.id), change(BREW)), ctx, before, foreign, BREW);
});

qa('PATCH-A02 manager starts a guest order in their current branch', async ({ ctx, before, send, guest }) => {
  committed(await send(statusPath(guest.id), change(BREW, MANAGER)), ctx, before, guest, BREW, { actor: MANAGER });
});

for (const [label, state] of [['pending', OPEN], ['terminal', DONE]]) {
  qa('PATCH-A03 cross branch ' + label + ' exposes neither state nor money', async ({ ctx, before, send, foreign }) => {
    err(await send(statusPath(foreign.id), change(VOID, MANAGER)), 403, 'FORBIDDEN');
    rolledBack(ctx, before);
  }, ({ sample }) => { sample.foreign.trang_thai = state; sample.foreign.thanh_tien = COLLISION; });
}

qa('PATCH-A04 stale JWT uses current branch in database', async ({ ctx, before, send, foreign }) => {
  const token = kyToken({ id: MANAGER, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 });
  const req = change(BREW, MANAGER);
  req.headers.Authorization = 'Bearer ' + token;
  committed(await send(statusPath(foreign.id), req), ctx, before, foreign, BREW, { actor: MANAGER });
}, ({ state }) => { state.users[MANAGER].chi_nhanh_id = 2; });

for (const [label, actor, key, value] of [
  ['missing manager branch', MANAGER, 'chi_nhanh_id', null],
  ['zero manager branch', MANAGER, 'chi_nhanh_id', 0],
  ['unsafe manager branch', MANAGER, 'chi_nhanh_id', Number(UNSAFE)],
  ['unsafe actor ID', OWNER, 'id', Number(UNSAFE)],
  ['unsafe member ID', A, 'id', Number(UNSAFE)],
]) {
  qa('PATCH-A05 ' + label + ' fails closed before looking up an order', async ({ ctx, before, send, member }) => {
    err(await send(statusPath(member.id), change(VOID, actor, REASON)), 403, 'FORBIDDEN');
    authOnly(ctx, before);
  }, ({ state }) => { state.users[actor][key] = value; });
}

qa('PATCH-A06 customer cancels own CHO_PHA and cannot supply log actor', async ({ ctx, before, send, member }) => {
  const req = change(VOID, A, '  ' + REASON + '  ');
  req.body.nguoi_dung_id = OWNER;
  committed(await send(statusPath(member.id), req), ctx, before, member, VOID, { actor: A, reason: REASON });
}, ({ sample }) => { sample.member.trang_thai = OPEN; });

for (const [label, order, role, from, to] of [
  ['cancel own DANG_PHA', 'member', A, BREW, VOID],
  ['cancel another customer', 'foreign', A, OPEN, VOID],
  ['read terminal from another customer', 'foreign', A, DONE, VOID],
  ['cancel guest order as customer', 'guest', A, OPEN, VOID],
  ['start own order', 'member', A, OPEN, BREW],
  ['complete own order', 'member', A, BREW, DONE],
  ['invalid role', 'member', UNKNOWN_ROLE, BREW, DONE],
]) {
  qa('PATCH-A07 denies ' + label + ' before mutation', async ({ ctx, before, send, ...orders }) => {
    err(await send(statusPath(orders[order].id), change(to, role, REASON)), 403, 'FORBIDDEN');
    rolledBack(ctx, before);
  }, (ctx) => { ctx.sample[order].trang_thai = from; });
}

for (const [label, from, to, status, error] of [
  ['skip start', OPEN, DONE, 400, 'TRANSITION_KHONG_HOP_LE'],
  ['repeat prep', BREW, BREW, 400, 'TRANSITION_KHONG_HOP_LE'],
  ['complete terminal', DONE, DONE, 409, 'DON_DA_KET_THUC'],
  ['cancel terminal before inspecting reason', VOID, VOID, 409, 'DON_DA_KET_THUC'],
]) {
  qa('PATCH-A08 ' + label, async ({ ctx, before, send, member }) => {
    err(await send(statusPath(member.id), change(to)), status, error);
    rolledBack(ctx, before);
  }, ({ sample }) => { sample.member.trang_thai = from; });
}

qa('PATCH-A09 staff cancels DANG_PHA and preserves money and voucher', async ({ ctx, before, send, member }) => {
  committed(await send(statusPath(member.id), change(VOID, MANAGER, REASON)), ctx, before, member, VOID, { actor: MANAGER, reason: REASON });
});

qa('PATCH-A10 valid ID with missing order returns NOT_FOUND', async ({ ctx, before, send }) => {
  err(await send(statusPath('999'), change(BREW)), 404, 'NOT_FOUND');
  rolledBack(ctx, before);
});

for (const [label, credential, count, status, error] of [
  ['guest', () => ({}), 0, 401, 'UNAUTHORIZED'],
  ['invalid JWT', () => ({ Authorization: 'Bearer synthetic-invalid' }), 0, 401, 'UNAUTHORIZED'],
  ['expired JWT', () => ({ Authorization: bearer(OWNER, '-1s') }), 0, 401, 'UNAUTHORIZED'],
  ['missing user', () => header(999), 1, 401, 'UNAUTHORIZED'],
  ['locked user', () => header(LOCKED), 1, 403, 'TAI_KHOAN_BI_KHOA'],
]) {
  qa('PATCH-A11 auth before malformed parser for ' + label, async ({ ctx, before, send, guest }) => {
    err(await send(statusPath(guest.id), { method: 'PATCH', headers: credential(), raw: '{' }), status, error);
    authOnly(ctx, before, count);
  });
}

for (const [label, raw, headers, status] of [
  ['malformed', '{', {}, 400], ['null', 'null', {}, 400], ['array', '[{"trang_thai":"HUY"}]', {}, 400],
  ['primitive', '42', {}, 400], ['empty', '', {}, 400], ['empty object', '{}', {}, 400],
  ['over limit', JSON.stringify({ ly_do_huy: 'a'.repeat(102400) }), {}, 413],
  ['charset', '{}', { 'Content-Type': 'application/json; charset=iso-8859-1' }, 415],
  ['encoding', '{}', { 'Content-Encoding': 'unsupported' }, 415],
]) {
  qa('PATCH-P01 parser handles ' + label + ' after auth', async ({ ctx, before, send, guest }) => {
    err(await send(statusPath(guest.id), { method: 'PATCH', headers: { ...header(OWNER), ...headers }, raw }), status, 'VALIDATION');
    authOnly(ctx, before);
  });
}

for (const [label, adjust, status, code] of [
  ['abort on writable socket', (req) => {
    const add = req.on;
    req.on = function addListener(event, listener) {
      const result = add.call(this, event, listener);
      if (event === 'aborted') queueMicrotask(() => req.emit('aborted'));
      return result;
    };
  }, 400, 'VALIDATION'],
  ['size mismatch', (req) => { req.headers['content-length'] = String(Number(req.headers['content-length']) + 1); }, 400, 'VALIDATION'],
  ['unexpected stream encoding', (req) => req.setEncoding('utf8'), 500, 'INTERNAL'],
  ['missing Content-Type', (req) => { delete req.headers['content-type']; }, 400, 'VALIDATION'],
]) {
  qa('PATCH-P02 transport ' + label, async ({ t, ctx, before, send, guest }) => {
    const handle = app.handle;
    t.mock.method(app, 'handle', function handleIncoming(req, res, next) {
      adjust(req);
      return handle.call(this, req, res, next);
    });
    const r = await send(statusPath(guest.id), { method: 'PATCH', headers: header(OWNER), raw: '{}' });
    err(r, status, code);
    authOnly(ctx, before);
  });
}

for (const [label, state] of [['number', 2], ['object', { type: DONE }], ['null', null], ['enum', 'CHO_PHA']]) {
  qa('PATCH-V01 rejects target ' + label, async ({ ctx, before, send, member }) => {
    err(await send(statusPath(member.id), change(state)), 400, 'VALIDATION');
    authOnly(ctx, before);
  });
}

for (const [label, reason] of [
  ['missing', undefined], ['null', null], ['number', 123], ['boolean', false], ['array', ['a']], ['object', { x: 'a' }],
  ['whitespace', '\t \r\n'], ['256 BMP', 'à'.repeat(256)], ['256 astral', '😀'.repeat(256)],
  ['256 mixed', 'a'.repeat(128) + '😀'.repeat(128)], ['NUL first', '\0a'],
  ['NUL inside', 'a\0b'], ['NUL last', 'b\0'],
]) {
  qa('PATCH-V02 rejects reason ' + label, async ({ ctx, before, send, member }) => {
    err(await send(statusPath(member.id), change(VOID, OWNER, reason)), 400, 'VALIDATION');
    rolledBack(ctx, before);
  });
}

for (const [label, reason] of [
  ['255 BMP', 'à'.repeat(255)], ['255 astral', '😀'.repeat(255)],
  ['255 mixed and trim', 'a'.repeat(128) + '😀'.repeat(127)],
]) {
  qa('PATCH-V03 accepts reason ' + label, async ({ ctx, before, send, member }) => {
    const req = change(VOID, OWNER, '  ' + reason + '\t  ');
    req.body.extra = 'ignored';
    committed(await send(statusPath(member.id), req), ctx, before, member, VOID, { reason });
  });
}

qa('PATCH-V04 reason supplied for non-HUY remains ignored', async ({ ctx, before, send, guest }) => {
  const req = change(BREW, OWNER, { invalid: '\0' });
  committed(await send(statusPath(guest.id), req), ctx, before, guest, BREW);
});

for (const id of ['0', '-10', '102.5', UNSAFE, COLLISION, '102.00000000000000001']) {
  qa('PATCH-N01 rejects invalid or inexact URL ID ' + id, async ({ ctx, before, send }) => {
    err(await send(statusPath(id), change(DONE)), 400, 'VALIDATION');
    authOnly(ctx, before);
  });
}

for (const id of ['1.02e2', '0x66', '+102', ' 102 ']) {
  qa('PATCH-N02 keeps exact URL ID representation ' + id.trim(), async ({ ctx, before, send, member }) => {
    committed(await send(statusPath(id), change(DONE)), ctx, before, member, DONE, { points: 6 });
  });
}

qa('PATCH-N03 binds safe boundary IDs for actor order and customer', async ({ ctx, before, send, member }) => {
  const token = kyToken({ id: Number(SAFE), vai_tro: 'CHU_CHUOI', chi_nhanh_id: null });
  const req = change(DONE);
  req.headers.Authorization = 'Bearer ' + token;
  committed(await send(statusPath(SAFE), req), ctx, before, member, DONE, { actor: Number(SAFE), points: 6 });
}, ({ state, sample }) => {
  const safe = Number(SAFE);
  state.users[safe] = { ...state.users[OWNER], id: safe };
  sample.member.id = SAFE;
  sample.member.khach_id = String(safe - 1);
  state.users[safe - 1] = { ...state.users[A], id: safe - 1 };
});

qa('PATCH-N04 nullable customer and safe maximum money can complete with zero points', async ({ ctx, before, send, member }) => {
  committed(await send(statusPath(member.id), change(DONE)), ctx, before, member, DONE);
}, ({ sample }) => {
  sample.member.khach_id = null;
  price(sample.member, SAFE);
});

for (const [key, value, actor] of [
  ['id', UNSAFE, OWNER], ['khach_id', COLLISION, A], ['khach_id', COLLISION, OWNER],
  ['chi_nhanh_id', UNSAFE, MANAGER], ['tong_tien_hang', COLLISION, OWNER],
  ['tien_giam', UNSAFE, OWNER], ['thanh_tien', COLLISION, OWNER],
]) {
  qa('PATCH-N05 lookup exact guard ' + key + ' actor ' + actor, async ({ ctx, before, send, member }) => {
    assert.deepEqual(await send(statusPath(member.id), change(VOID, actor, REASON)), { status: 500, body: INTERNAL });
    rolledBack(ctx, before);
  }, (ctx) => { ctx.lookupOverride = { [key]: value }; });
}

qa('PATCH-N06 two BIGINT values colliding in Number still fail closed', async ({ ctx, before, send, member }) => {
  assert.equal(Number(UNSAFE), Number(COLLISION));
  assert.deepEqual(await send(statusPath(member.id), change(VOID, A, REASON)), { status: 500, body: INTERNAL });
  rolledBack(ctx, before);
}, (ctx) => { ctx.lookupOverride = { khach_id: COLLISION }; });

for (const [key, value] of [['id', COLLISION], ['id', '103'], ...MONEY.map((field) => [field, COLLISION])]) {
  qa('PATCH-N07 RETURNING rejects ' + key + (value === '103' ? ' with mismatched safe ID' : ' outside safe range'),
    async ({ ctx, before, send, member }) => {
      assert.deepEqual(await send(statusPath(member.id), change(DONE)), { status: 500, body: INTERNAL });
      rolledBack(ctx, before, ['UPDATE don_hang']);
    }, (ctx) => { ctx.returningOverride = { [key]: value }; });
}

qa('PATCH-N08 zero rows from conditional update keep terminal conflict', async ({ ctx, before, send, member }) => {
  err(await send(statusPath(member.id), change(DONE)), 409, 'DON_DA_KET_THUC');
  rolledBack(ctx, before, ['UPDATE don_hang']);
}, (ctx) => { ctx.noOrderUpdate = true; });

for (const [label, total, discount, points] of [
  ['0', '0', '0', 0], ['9999', '9999', '0', 0], ['10000', '10000', '0', 1],
  ['47000', '47000', '0', 4], ['62600 after voucher', '72600', '10000', 6],
  ['105000', '105000', '0', 10],
  ['INTEGER max', '21474836479999', '0', MAX_POINTS],
]) {
  qa('PATCH-D01 member award from net money ' + label, async ({ ctx, before, send, member }) => {
    committed(await send(statusPath(member.id), change(DONE)), ctx, before, member, DONE, { points });
  }, ({ sample, state }) => {
    price(sample.member, total, discount);
    state.users[A].diem_tich_luy = 0;
  });
}

qa('PATCH-D02 award beyond INTEGER never writes status or points', async ({ ctx, before, send, member }) => {
  assert.deepEqual(await send(statusPath(member.id), change(DONE)), { status: 500, body: INTERNAL });
  rolledBack(ctx, before);
}, ({ sample }) => { price(sample.member, '21474836480000'); });

qa('PATCH-D03 accumulated balance may reach INTEGER max exactly', async ({ ctx, before, send, member }) => {
  committed(await send(statusPath(member.id), change(DONE)), ctx, before, member, DONE, { points: 6 });
  assert.equal(ctx.state.users[A].diem_tich_luy, MAX_POINTS);
}, ({ state }) => { state.users[A].diem_tich_luy = MAX_POINTS - 6; });

for (const [label, setup] of [
  ['balance overflow', ({ state }) => { state.users[A].diem_tich_luy = MAX_POINTS - 5; }],
  ['missing points update', (ctx) => { ctx.noPointsUpdate = true; }],
]) {
  qa('PATCH-D04 ' + label + ' rolls back status and blocks ledger and log', async ({ ctx, before, send, member }) => {
    assert.deepEqual(await send(statusPath(member.id), change(DONE)), { status: 500, body: INTERNAL });
    rolledBack(ctx, before, ['UPDATE don_hang', 'UPDATE nguoi_dung']);
  }, setup);
}

for (const [label, prefix, phase, writes] of [
  ['after status UPDATE', 'UPDATE don_hang ', 'after', ['UPDATE don_hang']],
  ['after points UPDATE', 'UPDATE nguoi_dung ', 'after', ['UPDATE don_hang', 'UPDATE nguoi_dung']],
  ['after ledger INSERT', 'INSERT INTO lich_su_diem ', 'after', ['UPDATE don_hang', 'UPDATE nguoi_dung', 'INSERT INTO lich_su_diem']],
  ['after log INSERT', 'INSERT INTO don_hang_log ', 'after', ['UPDATE don_hang', 'UPDATE nguoi_dung', 'INSERT INTO lich_su_diem', 'INSERT INTO don_hang_log']],
  ['before model applies COMMIT', 'COMMIT', 'before', ['UPDATE don_hang', 'UPDATE nguoi_dung', 'INSERT INTO lich_su_diem', 'INSERT INTO don_hang_log']],
]) {
  qa('PATCH-T01 fault ' + label, async ({ ctx, before, send, member }) => {
    ctx[phase] = (sql) => { if (sql.startsWith(prefix)) throw internalFault(); };
    assert.deepEqual(await send(statusPath(member.id), change(DONE)), { status: 500, body: INTERNAL });
    rolledBack(ctx, before, writes);
    assert.equal(steps(ctx, 1).includes('COMMIT'), prefix === 'COMMIT');
  });
}

qa('PATCH-T02 HTTP waits for commit while no state or points are visible', async ({ ctx, before, send, member }) => {
  const gate = holdCommit(ctx);
  let replied = false;
  const request = send(statusPath(member.id), change(DONE)).then((r) => { replied = true; return r; });
  try {
    await expectBlocked(gate.reached, request);
    await new Promise((resolve) => setTimeout(resolve, 25));
    assert.equal(replied, false);
    unchanged(ctx, before);
  } finally {
    gate.release();
  }
  committed(await request, ctx, before, member, DONE, { points: 6 });
});

async function race(ctx, left, right, table) {
  const gate = holdCommit(ctx);
  const wait = deferred();
  ctx.onWait = (kind) => { if (kind === table) wait.resolve(); };
  const first = left();
  let second;
  try {
    await expectBlocked(gate.reached, first);
    second = right();
    await expectBlocked(wait.promise, second);
    assert.deepEqual(ctx.waits, [{ table, holder: 1, waiter: 2 }]);
  } finally {
    gate.release();
  }
  return Promise.all([first, second]);
}

for (const [label, orderName, target, reason, points] of [
  ['duplicate complete', 'member', DONE, null, 6], ['duplicate PATCH cancel', 'guest', VOID, REASON, 0],
]) {
  qa('PATCH-T03 ' + label + ' logs one transition', async ({ ctx, before, send, ...sample }) => {
    const order = sample[orderName];
    const call = () => send(statusPath(order.id), change(target, OWNER, reason));
    const [one, two] = await race(ctx, call, call, 'order');
    committed(one, ctx, before, order, target, { reason, points });
    err(two, 409, 'DON_DA_KET_THUC');
    rolledBack(ctx, ctx.state, [], 2);
  });
}

for (const direction of ['start first', 'cancel first']) {
  qa('PATCH-T04 start versus customer cancel ' + direction, async ({ ctx, before, send, member }) => {
    const start = () => send(statusPath(member.id), change(BREW));
    const cancel = () => send(statusPath(member.id), change(VOID, A, REASON));
    const startFirst = direction === 'start first';
    const [first, second] = await race(ctx, startFirst ? start : cancel, startFirst ? cancel : start, 'order');
    committed(first, ctx, before, member, startFirst ? BREW : VOID, {
      actor: startFirst ? OWNER : A, reason: startFirst ? null : REASON,
    });
    err(second, startFirst ? 403 : 409, startFirst ? 'FORBIDDEN' : 'DON_DA_KET_THUC');
    rolledBack(ctx, ctx.state, [], 2);
  }, ({ sample }) => { sample.member.trang_thai = OPEN; });
}

for (const publicFirst of [true, false]) {
  qa('PATCH-T05 public and staff cancel a guest ' + (publicFirst ? 'public first' : 'staff first'), async ({ ctx, before, send, guest }) => {
    const pub = () => send(publicPath(guest), { method: 'POST', body: { ly_do_huy: REASON } });
    const staff = () => send(statusPath(guest.id), change(VOID, OWNER, REASON));
    const [one, two] = await race(ctx, publicFirst ? pub : staff, publicFirst ? staff : pub, 'order');
    committed(one, ctx, before, guest, VOID, { actor: publicFirst ? null : OWNER, reason: REASON });
    err(two, 409, 'DON_DA_KET_THUC');
    rolledBack(ctx, ctx.state, [], 2);
  });
}

qa('PATCH-T06 public UUID cannot cancel a member while owner PATCH holds the order', async ({ ctx, before, send, member }) => {
  const held = holdCommit(ctx);
  const pending = send(statusPath(member.id), change(VOID, A, REASON));
  try {
    await expectBlocked(held.reached, pending);
    const pub = await send(publicPath(member), { method: 'POST', headers: header(A), body: { ly_do_huy: REASON } });
    assert.deepEqual(pub, { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Khong tim thay don hang' } } });
    assert.deepEqual(ctx.waits, []);
    rolledBack(ctx, before, [], 2);
  } finally {
    held.release();
  }
  committed(await pending, ctx, before, member, VOID, { actor: A, reason: REASON });
}, ({ sample }) => { sample.member.trang_thai = OPEN; });

qa('PATCH-T07 two different orders add both awards to one customer', async ({ ctx, before, send, member, sibling }) => {
  const first = () => send(statusPath(member.id), change(DONE));
  const second = () => send(statusPath(sibling.id), change(DONE, MANAGER));
  const [a, b] = await race(ctx, first, second, 'points');
  assert.deepEqual(a, { status: 200, body: expectedBody(member, DONE) });
  assert.deepEqual(b, { status: 200, body: expectedBody(sibling, DONE) });
  const expected = structuredClone(before);
  applyExpected(expected, member, DONE, OWNER, null, 6);
  applyExpected(expected, sibling, DONE, MANAGER, null, 4);
  assert.deepEqual(ctx.state, expected);
  const trace = [
    'BEGIN', 'SELECT FOR UPDATE', 'SELECT actor FOR SHARE', 'UPDATE don_hang', 'UPDATE nguoi_dung',
    'INSERT INTO lich_su_diem', 'INSERT INTO don_hang_log', 'COMMIT',
  ];
  for (const session of [1, 2]) {
    assert.deepEqual(steps(ctx, session), trace);
    assert.deepEqual(finalSteps(ctx, session), ['COMMIT', 'RELEASE']);
  }
}, ({ sample }) => { price(sample.sibling, '47000'); });

for (const goal of [DONE, VOID]) {
  qa('PATCH-T08 shift close before and after ' + goal + ' commit uses terminal totals', async ({ ctx, before, send, member }) => {
    const gate = holdCommit(ctx);
    const request = send(statusPath(member.id), change(goal, OWNER, REASON));
    const cash = goal === DONE ? 82600 : 20000;
    const close = () => send(CLOSE, { method: 'PATCH', headers: header(MANAGER), body: {
      tien_mat_thuc_te: cash, tien_ck_thuc_te: 20000,
    } });
    try {
      await expectBlocked(gate.reached, request);
      const pending = await close();
      assert.equal(pending.status, 409);
      assert.equal(pending.body.error.code, 'CON_DON_CHUA_KET_THUC');
      assert.deepEqual(pending.body.ma_don, [member.ma_don]);
      unchanged(ctx, before);
      assert.deepEqual(finalSteps(ctx, 2), ['ROLLBACK', 'RELEASE']);
    } finally {
      gate.release();
    }
    committed(await request, ctx, before, member, goal, {
      points: goal === DONE ? 6 : 0, reason: goal === VOID ? REASON : null,
    });
    const terminal = structuredClone(ctx.state);
    const closed = await close();
    assert.equal(closed.status, 200);
    const revenue = goal === DONE ? 82600 : 20000;
    assert.deepEqual([
      closed.body.doanh_thu_ca, closed.body.tien_mat_ky_vong, closed.body.tien_ck_ky_vong,
      closed.body.tien_ck_thuc_te, closed.body.tien_chenh_lech,
    ], [revenue, cash, 20000, 20000, 0]);
    assert.deepEqual(ctx.state, { ...terminal, shift: {
      ...terminal.shift, trang_thai: 'DA_DONG', dong_luc: new Date(CLOCK),
      doanh_thu_ca: String(revenue), tien_mat_ky_vong: String(cash), tien_mat_thuc_te: String(cash),
      tien_ck_thuc_te: '20000', tien_chenh_lech: '0',
    } });
    assert.deepEqual(finalSteps(ctx, 3), ['COMMIT', 'RELEASE']);
  }, ({ sample }) => {
    sample.guest.ca_lam_id = '82';
    sample.foreign.ca_lam_id = '82';
    sample.sibling.trang_thai = DONE;
    sample.sibling.hoan_tat_luc = CLOCK;
    sample.sibling.phuong_thuc_tt = 'CHUYEN_KHOAN';
    price(sample.sibling, '20000');
  });
}
