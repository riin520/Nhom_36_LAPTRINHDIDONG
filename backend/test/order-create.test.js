const test = require('node:test');
const assert = require('node:assert/strict');
const { orderFixture, serve, rows, bearer, deferred, item, giaGia, code } = require('./support/orderHttpMock');

const endpoint = '/api/don-hang';
const uuid = 'aaaaaaaa-1111-4111-8111-111111111111';
const original = { ban_id: 1, mon: [item], ma_client: uuid, ma_giam_gia: code };
const conflict = { error: { code: 'MA_CLIENT_XUNG_DOT', message: 'Mã yêu cầu đặt đơn đã được sử dụng' } };
const write = /^INSERT |^UPDATE /;
const pricing = /FROM (?:mon m|mon_tuy_chon|mon_topping|ma_giam_gia WHERE ma)/;

function expectError(result, status, code) {
  assert.equal(result.status, status);
  assert.deepEqual(Object.keys(result.body), ['error']);
  assert.equal(result.body.error.code, code);
}

test('03.04 G01 fresh UUID returns 201 and ignores price fields in each persisted snapshot', async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  const baseline = await post(endpoint, { body: original });
  const samePrice = await post(endpoint, { body: {
    ...original, ...giaGia, ma_client: 'bbbbbbbb-1111-4111-8111-111111111111',
    mon: [{ ...item, ...giaGia }],
  } });
  for (const r of [baseline, samePrice]) {
    assert.equal(r.status, 201);
    assert.deepEqual(r.body, { id: r.body.id, ma_don: r.body.ma_don, trang_thai: 'CHO_PHA',
      tong_tien_hang: 36000, tien_giam: 3000, thanh_tien: 33000 });
  }
  assert.notEqual(baseline.body.id, samePrice.body.id);
  assert.deepEqual(ctx.state.orders.map((r) => [
    r.chi_nhanh_id, r.ban_id, r.khach_id, r.ca_lam_id, r.ma_giam_gia_id, r.phuong_thuc_tt,
  ]), [[4, 1, null, 13, 5, 'TIEN_MAT'], [4, 1, null, 13, 5, 'TIEN_MAT']]);
  assert.deepEqual(ctx.state.details.map((r) => [r.ten_mon, r.don_gia, r.phu_thu, r.so_luong, r.thanh_tien, r.ghi_chu]),
    [['QA drink', 29000, 7000, 1, 36000, 'note'], ['QA drink', 29000, 7000, 1, 36000, 'note']]);
  assert.deepEqual(ctx.state.choices.map((r) => [r.tuy_chon_id, r.topping_id, r.ten_snapshot, r.phu_thu_snapshot]),
    [[2, null, 'L', 6000], [null, 3, 'QA topping', 1000], [2, null, 'L', 6000], [null, 3, 'QA topping', 1000]]);
  assert.deepEqual(ctx.state.logs, [baseline, samePrice].map((r) => ({
    don_hang_id: r.body.id, nguoi_dung_id: null, den_trang_thai: 'CHO_PHA',
  })));
  assert.equal(ctx.state.used, 2);
});

const replayCases = [
  [2, 'same intent, normalized notes and UUID', (ctx, body) => ({ ...body, ma_client: ' ' + uuid.toUpperCase() + ' ',
    ghi_chu: '', mon: [{ ...item, ghi_chu: 'note' }] }), 200],
  [3, 'different board', (ctx, body) => ({ ...body, ban_id: 2 }), 409],
  [4, 'different branch binding', (ctx, body) => { ctx.board.chi_nhanh_id = '9'; return body; }, 409],
  [5, 'different item or quantity', (ctx, body) => ({ ...body, mon: [{ ...item, so_luong: 2 }] }), 409],
  [6, 'different option and topping', (ctx, body) => ({ ...body, mon: [{ ...item, tuy_chon_id: [], topping_id: [] }] }), 409],
  [7, 'different note', (ctx, body) => ({ ...body, mon: [{ ...item, ghi_chu: 'different note' }] }), 409],
  [8, 'different voucher case', (ctx, body) => ({ ...body, ma_giam_gia: 'ABC' }), 409],
  [9, 'different payment', (ctx, body) => ({ ...body, phuong_thuc_tt: 'CHUYEN_KHOAN' }), 409],
  [10, 'different authenticated customer', (ctx, body) => body, 409, 10, 11],
  [11, 'guest to authenticated customer', (ctx, body) => body, 409, undefined, 10],
  [12, 'customer to guest', (ctx, body) => body, 409, 10],
  [13, 'closed shift', (ctx, body) => { ctx.ca = null; return body; }, 200],
  [14, 'disabled board and inactive branch', (ctx, body) => {
    ctx.board.dang_dung = false; ctx.board.dang_hoat_dong = false; return body;
  }, 200],
  [15, 'sold-out item and changed price', (ctx, body) => {
    ctx.product.het_hang = true; ctx.product.gia_co_ban = '54000'; return body;
  }, 200],
  [16, 'disabled expired and depleted voucher', (ctx, body) => {
    Object.assign(ctx.voucher, { dang_bat: false, den_luc: '2000-02-01T00:00:00Z', so_luot_toi_da: 1 }); return body;
  }, 200],
  [17, 'latest order status', (ctx, body) => { ctx.state.orders[0].trang_thai = 'HOAN_TAT'; return body; }, 200],
];

const headersFor = (id) => id ? { Authorization: bearer(id) } : {};

for (const [number, title, change, status, firstUser, secondUser] of replayCases) {
  test(`03.04 G${String(number).padStart(2, '0')} ${title}`, async (t) => {
    const ctx = orderFixture();
    const post = await serve(t, ctx);
    const first = await post(endpoint, { body: original, headers: headersFor(firstUser) });
    assert.equal(first.status, 201);
    ctx.calls.length = 0;
    const retry = change(ctx, original);
    const committed = structuredClone(ctx.state);
    const r = await post(endpoint, { body: retry, headers: headersFor(secondUser) });
    if (status === 200) {
      assert.deepEqual(r, { status, body: { ...first.body, trang_thai: committed.orders[0].trang_thai } });
    } else {
      assert.deepEqual(r, { status, body: conflict });
    }
    assert.deepEqual(ctx.state, committed);
    assert.ok(!ctx.calls.some(({ query }) => write.test(query) || pricing.test(query) || query.includes('FOR UPDATE')));
    assert.deepEqual(ctx.calls.find(({ query }) => query.includes('WHERE d.ma_client')).params, [uuid]);
  });
}

test('03.04 comparator accepts reordered rows and selections but preserves duplicate row counts', async (t) => {
  const ctx = orderFixture();
  const read = ctx.read.bind(ctx);
  ctx.read = (query, params, session) => {
    const result = read(query, params, session);
    if (query.includes('FROM mon_topping')) {
      return rows(...result.rows, { mon_id: '7', id: '4', ten: 'QA extra', gia: '500', dang_dung: true });
    }
    return result;
  };
  const post = await serve(t, ctx);
  const a = { ...item, topping_id: [3, 4] };
  const b = { ...item, so_luong: 2 };
  const first = await post(endpoint, { body: { ...original, mon: [a, b, a] } });
  assert.equal(first.status, 201);
  ctx.calls.length = 0;
  const valid = await post(endpoint, { body: { ...original, mon: [b, { ...a, topping_id: [4, 3] }, a] } });
  assert.deepEqual(valid, { status: 200, body: first.body });
  for (const mon of [[a, b], [b, { ...a, so_luong: 2 }]]) {
    assert.deepEqual(await post(endpoint, { body: { ...original, mon } }), { status: 409, body: conflict });
  }
  assert.equal(ctx.state.details.length, 3);
  assert.ok(!ctx.calls.some(({ query }) => write.test(query) || pricing.test(query)));
});

test('03.04 comparator checks item, option, topping and root note independently', async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  assert.equal((await post(endpoint, { body: { ...original, ghi_chu: ' order note ' } })).status, 201);
  const stored = structuredClone(ctx.state);
  for (const body of [
    { ...original, ghi_chu: 'order note', mon: [{ ...item, mon_id: 11 }] },
    { ...original, ghi_chu: 'order note', mon: [{ ...item, tuy_chon_id: [] }] },
    { ...original, ghi_chu: 'order note', mon: [{ ...item, topping_id: [] }] },
    { ...original, ghi_chu: 'other' },
  ]) {
    assert.deepEqual(await post(endpoint, { body }), { status: 409, body: conflict });
  }
  assert.deepEqual(ctx.state, stored);
});

test('03.04 missing legacy snapshot or a lost voucher link fails closed', async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  assert.equal((await post(endpoint, { body: original })).status, 201);
  const stored = structuredClone(ctx.state);
  for (const damage of [
    () => { ctx.state.details = []; },
    () => { ctx.state.choices[0].tuy_chon_id = null; },
    () => { ctx.state.orders[0].ma_giam_gia_id = null; },
    () => { ctx.voucher.ma = null; },
  ]) {
    ctx.state = structuredClone(stored);
    ctx.voucher.ma = code;
    damage();
    const damaged = structuredClone(ctx.state);
    assert.deepEqual(await post(endpoint, { body: original }), { status: 409, body: conflict });
    assert.deepEqual(ctx.state, damaged);
  }
});

for (const [title, status, racePoint] of [
  ['G18 same UUID while waiting for shift', 200, 'shift'],
  ['G19 same UUID different intent while waiting for shift', 409, 'shift'],
  ['G18 UUID constraint winner on post-rollback lookup', 200, 'insert'],
  ['G19 UUID constraint winner with mismatched intent', 409, 'insert'],
  ['G18 winner visible when the locked shift is no longer open', 200, 'shift-closed'],
]) {
  test(`03.04 ${title}`, { timeout: 9000 }, async (t) => {
    const ctx = orderFixture();
    const allowCommit = deferred();
    const beforeCommit = deferred();
    const committed = deferred();
    ctx.before = async ({ session, query }) => {
      if (session === 1 && query === 'COMMIT') {
        beforeCommit.resolve();
        await allowCommit.promise;
      }
      const gate = racePoint === 'insert' ? query.startsWith('INSERT INTO don_hang ') : query.includes('FROM ca_lam');
      if (session === 2 && gate) {
        allowCommit.resolve();
        await committed.promise;
        if (racePoint === 'shift-closed') ctx.ca = null;
      }
    };
    ctx.after = ({ session, query }) => {
      if (session === 1 && query === 'COMMIT') committed.resolve();
    };
    const post = await serve(t, ctx);
    const p1 = post(endpoint, { body: original });
    try {
      await Promise.race([
        beforeCommit.promise,
        p1.then(() => assert.fail('First request ended before the COMMIT gate')),
      ]);
      const retry = status === 409 ? { ...original, ghi_chu: 'different order' } : original;
      const [first, second] = await Promise.all([p1, post(endpoint, { body: retry })]);
      assert.equal(first.status, 201);
      assert.deepEqual(second, { status, body: status === 200 ? first.body : conflict });
      assert.equal(ctx.state.orders.length, 1);
      assert.equal(ctx.state.used, 1);
      assert.equal(ctx.state.logs.length, 1);
      if (racePoint === 'insert') {
        const rollback = ctx.calls.findIndex(({ query, session }) => query === 'ROLLBACK' && session === 2);
        const recover = ctx.calls.findIndex(({ query, session }) => query.includes('WHERE d.ma_client') && session === null);
        assert.ok(rollback >= 0 && recover > rollback);
      } else {
        assert.ok(!ctx.calls.some(({ query, session }) => session === 2 && (write.test(query) || pricing.test(query))));
      }
    } finally {
      allowCommit.resolve();
      committed.resolve();
      await p1.catch(() => {});
    }
  });
}

test('03.04 G20 replay after a confirmed rollback creates exactly one order', async (t) => {
  const ctx = orderFixture();
  ctx.guardVoucher = false;
  const post = await serve(t, ctx);
  expectError(await post(endpoint, { body: original }), 400, 'MA_HET_LUOT');
  assert.deepEqual(ctx.state, { orders: [], details: [], choices: [], logs: [], used: 0 });
  assert.equal(ctx.calls.at(-1).query, 'ROLLBACK');
  ctx.guardVoucher = true;
  assert.equal((await post(endpoint, { body: original })).status, 201);
  assert.equal(ctx.state.orders.length, 1);
  assert.equal(ctx.state.used, 1);
});

test('03.04 G21 lost HTTP response with stored commit replays the original UUID', { timeout: 9000 }, async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  const allowCommit = deferred();
  const commitEntered = deferred();
  const receivedCommit = deferred();
  const abort = new AbortController();
  ctx.before = async ({ session, query }) => {
    if (session === 1 && query === 'COMMIT') {
      commitEntered.resolve();
      await allowCommit.promise;
    }
  };
  ctx.after = ({ session, query }) => {
    if (session === 1 && query === 'COMMIT') receivedCommit.resolve();
  };
  const first = post(endpoint, { body: original, signal: abort.signal });
  try {
    await Promise.race([commitEntered.promise, first.then(() => assert.fail('HTTP ended before commit gate'))]);
    abort.abort();
    await assert.rejects(first, { name: 'AbortError' });
  } finally {
    allowCommit.resolve();
  }
  await receivedCommit.promise;
  ctx.ca = null;
  const committed = structuredClone(ctx.state);
  const second = await post(endpoint, { body: original });
  assert.equal(second.status, 200);
  assert.equal(second.body.ma_don, committed.orders[0].ma_don);
  assert.equal(second.body.thanh_tien, 33000);
  assert.deepEqual(ctx.state, committed);
  assert.equal(ctx.state.orders.length, 1);
  assert.equal(ctx.state.used, 1);
});

test('03.04 missing current shift with no matching UUID retains operational error', async (t) => {
  const ctx = orderFixture();
  ctx.ca = null;
  const post = await serve(t, ctx);
  expectError(await post(endpoint, { body: original }), 409, 'CHUA_MO_CA');
  assert.equal(ctx.calls.filter(({ query }) => query.includes('WHERE d.ma_client')).length, 2);
  assert.ok(!ctx.calls.some(({ query }) => write.test(query) || pricing.test(query)));
});

test('03.04 non-UUID unique constraint is not routed through replay fallback', async (t) => {
  const ctx = orderFixture();
  ctx.before = ({ query }) => {
    if (query.startsWith('INSERT INTO don_hang ')) {
      throw Object.assign(new Error('QA other unique'), { code: '23505', constraint: 'uq_don_hang_ma_don' });
    }
  };
  const post = await serve(t, ctx);
  expectError(await post(endpoint, { body: original }), 409, 'DU_LIEU_DA_TON_TAI');
  assert.ok(!ctx.calls.some(({ query, session }) => session === null && query.includes('WHERE d.ma_client')));
  assert.deepEqual(ctx.commits, []);
  assert.deepEqual(ctx.state.orders, []);
});

test('03.04 customer identity comes from JWT and transfer enum is stored', async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  assert.equal((await post(endpoint, { body: { ...original, khach_id: 11, chi_nhanh_id: 18,
    phuong_thuc_tt: 'CHUYEN_KHOAN' }, headers: headersFor(10) })).status, 201);
  assert.equal(ctx.state.orders[0].khach_id, 10);
  assert.equal(ctx.state.orders[0].chi_nhanh_id, 4);
  assert.equal(ctx.state.orders[0].phuong_thuc_tt, 'CHUYEN_KHOAN');
  assert.equal(ctx.state.logs[0].nguoi_dung_id, 10);
});

for (const [title, header, status, code] of [
  ['manager', bearer(12), 403, 'FORBIDDEN'],
  ['owner', bearer(13), 403, 'FORBIDDEN'],
  ['locked customer', bearer(14), 403, 'TAI_KHOAN_BI_KHOA'],
  ['missing customer', bearer(99), 401, 'UNAUTHORIZED'],
  ['expired JWT', bearer(10, -10), 401, 'UNAUTHORIZED'],
  ['wrong JWT', 'Bearer qa.invalid.jwt', 401, 'UNAUTHORIZED'],
  ['wrong Authorization scheme', 'Basic qa', 401, 'UNAUTHORIZED'],
  ['empty Authorization', '', 401, 'UNAUTHORIZED'],
  ['empty Bearer', 'Bearer', 401, 'UNAUTHORIZED'],
]) {
  test(`03.04 auth rejects ${title} before UUID lookup`, async (t) => {
    const ctx = orderFixture();
    const post = await serve(t, ctx);
    expectError(await post(endpoint, { body: original, headers: { Authorization: header } }), status, code);
    assert.ok(ctx.calls.every(({ query, session }) => query.includes('FROM nguoi_dung') && session === null));
    assert.deepEqual(ctx.releases, []);
  });
}

test('03.04 create validates malformed input before UUID lookup', async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  for (const phuong_thuc_tt of [null, false, '', 0, 'OTHER', {}]) {
    expectError(await post(endpoint, { body: { ...original, phuong_thuc_tt } }), 400, 'VALIDATION');
  }
  for (const body of [{ ...original, mon: [null] }, { ...original, ma_client: 'invalid' },
    { ...original, ghi_chu: 'qa\u0000' }, { ...original, ban_id: '1' }]) {
    expectError(await post(endpoint, { body }), 400, 'VALIDATION');
  }
  expectError(await post(endpoint, { raw: '{' }), 400, 'VALIDATION');
  assert.deepEqual(ctx.calls, []);
});
