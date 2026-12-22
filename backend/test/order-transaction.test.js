const test = require('node:test');
const assert = require('node:assert/strict');
const AppError = require('../src/utils/AppError');
const { orderFixture, serve, bearer, deferred, item, code } = require('./support/orderHttpMock');

const endpoint = '/api/don-hang';
const shiftClose = '/api/ca-lam/13/chot';
const original = { ban_id: 1, mon: [item], ma_client: 'aaaaaaaa-6666-4666-8666-666666666666', ma_giam_gia: code };
const keys = () => ({ orders: [], details: [], choices: [], logs: [], used: 0 });
const fault = () => new AppError(500, 'INTERNAL', 'QA transaction failure');
const write = /^INSERT |^UPDATE /;
const isShiftLock = (query) => query.includes('FROM ca_lam') && query.endsWith('FOR UPDATE');

for (const [label, point] of [
  ['header', /^INSERT INTO don_hang /],
  ['item', /^INSERT INTO chi_tiet_don /],
  ['option snapshot', /^INSERT INTO chi_tiet_don_tuy_chon .*tuy_chon_id,/],
  ['topping snapshot', /^INSERT INTO chi_tiet_don_tuy_chon .*topping_id,/],
  ['log', /^INSERT INTO don_hang_log /],
  ['voucher increment', /^UPDATE ma_giam_gia /],
  ['before commit', /^COMMIT$/],
]) {
  test(`03.05 rollback after ${label}`, async (t) => {
    const ctx = orderFixture();
    const post = await serve(t, ctx);
    const ca = structuredClone(ctx.ca);
    let injected = false;
    const fail = ({ query }) => {
      if (point.test(query)) {
        injected = true;
        throw fault();
      }
    };
    if (label === 'before commit') ctx.before = fail;
    else ctx.after = fail;
    const response = await post(endpoint, { body: original });
    assert.equal(response.status, 500);
    assert.equal(response.body.error.code, 'INTERNAL');
    assert.equal(injected, true);
    assert.deepEqual(ctx.state, keys());
    assert.deepEqual(ctx.ca, ca);
    assert.deepEqual(ctx.commits, []);
    assert.deepEqual(ctx.releases, [1]);
    assert.equal(ctx.calls.at(-1).query, 'ROLLBACK');
    assert.equal(ctx.calls.some(({ query }) => query === 'COMMIT'), label === 'before commit');
    assert.deepEqual(ctx.calls.slice(0, 2).map(({ query }) => query),
      ['BEGIN', 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED']);
    assert.ok(ctx.calls.every(({ session }) => session === 1));

    delete ctx.before;
    delete ctx.after;
    assert.equal((await post(endpoint, { body: original })).status, 201);
    assert.deepEqual(ctx.commits, [2]);
    assert.deepEqual(ctx.releases, [1, 2]);
    assert.deepEqual([ctx.state.orders.length, ctx.state.details.length, ctx.state.choices.length,
      ctx.state.logs.length, ctx.state.used], [1, 1, 2, 1, 1]);
  });
}

test('03.05 does not send 201 while the transaction helper is still committing', { timeout: 9000 }, async (t) => {
  const ctx = orderFixture();
  const gate = deferred();
  const entered = deferred();
  ctx.before = async ({ query }) => {
    if (query === 'COMMIT') {
      entered.resolve();
      await gate.promise;
    }
  };
  const post = await serve(t, ctx);
  let finished = false;
  const create = post(endpoint, { body: original }).then((response) => {
    finished = true;
    return response;
  });
  try {
    await Promise.race([entered.promise, create.then(() => assert.fail('HTTP ended before COMMIT'))]);
    assert.equal(finished, false);
    assert.deepEqual(ctx.state, keys());
    assert.deepEqual(ctx.releases, []);
  } finally {
    gate.resolve();
  }
  assert.equal((await create).status, 201);
  assert.deepEqual(ctx.commits, [1]);
  assert.deepEqual(ctx.releases, [1]);
});

test('03.05 uses the transaction clock in both voucher checks, including a microsecond boundary', async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  ctx.voucher.tu_luc = '2026-12-12T05:00:00.000001Z';
  ctx.voucher.den_luc = '2026-12-12T05:00:00.000002Z';
  ctx.clock = '2026-12-12T05:00:00.000003Z';
  const late = await post(endpoint, { body: original });
  assert.equal(late.status, 400);
  assert.equal(late.body.error.code, 'MA_HET_HAN');
  assert.ok(!ctx.calls.some(({ query }) => write.test(query)));

  ctx.clock = '2026-12-12T05:00:00.000002Z';
  ctx.before = ({ query }) => {
    if (query.startsWith('UPDATE ma_giam_gia ')) ctx.clock = '2026-12-12T05:00:00.000003Z';
  };
  const boundary = await post(endpoint, { body: original });
  assert.equal(boundary.status, 201);
  assert.equal(boundary.body.thanh_tien, 33000);
  const selects = ctx.calls.filter(({ query }) => query.includes('FROM ma_giam_gia WHERE ma = $1'));
  assert.equal(selects.length, 2);
  for (const { query, params } of selects) {
    assert.match(query, /CASE WHEN \$2::boolean THEN now\(\) BETWEEN tu_luc AND den_luc END AS trong_han/);
    assert.deepEqual(params, [code, true]);
  }
  const guard = ctx.calls.find(({ query }) => query.startsWith('UPDATE ma_giam_gia '));
  assert.match(guard.query, /WHERE id = \$1 AND dang_bat AND now\(\) BETWEEN tu_luc AND den_luc AND da_dung < so_luot_toi_da AND phien_ban_cau_hinh = \$2::bigint RETURNING id$/);
  assert.deepEqual(guard.params, [5, '0']);
  assert.equal(ctx.state.used, 1);
});

test('03.05 BE-01 rejects changed configuration and preserves the conditional guard', async (t) => {
  const ctx = orderFixture();
  const post = await serve(t, ctx);
  ctx.before = ({ query }) => {
    if (query.startsWith('UPDATE ma_giam_gia ')) {
      Object.assign(ctx.voucher, { gia_tri: '100', don_toi_thieu: '100000', chi_nhanh_id: '9', phien_ban_cau_hinh: '1' });
    }
  };
  const changed = await post(endpoint, { body: original });
  assert.equal(changed.status, 409);
  assert.equal(changed.body.error.code, 'BAO_GIA_DA_THAY_DOI');
  assert.deepEqual(ctx.state, keys());
  assert.equal(ctx.calls.at(-1).query, 'ROLLBACK');
  Object.assign(ctx.voucher, { gia_tri: '10', don_toi_thieu: '0', chi_nhanh_id: null });
  const stored = structuredClone(ctx.state);
  ctx.before = ({ query }) => {
    if (query.startsWith('UPDATE ma_giam_gia ')) ctx.voucher.dang_bat = false;
  };
  const denied = await post(endpoint, { body: { ...original, ma_client: 'aaaaaaaa-6666-4666-8666-666666666667' } });
  assert.equal(denied.status, 400);
  assert.equal(denied.body.error.code, 'MA_HET_LUOT');
  assert.deepEqual(ctx.state, stored);
  assert.equal(ctx.calls.at(-1).query, 'ROLLBACK');
});

test('03.05 conditional last voucher use leaves a single order and increment in the mock', { timeout: 9000 }, async (t) => {
  const ctx = orderFixture();
  ctx.voucher.so_luot_toi_da = 1;
  const entered = deferred();
  const release = deferred();
  const saved = deferred();
  ctx.before = async ({ query, session }) => {
    if (session === 1 && query === 'COMMIT') {
      entered.resolve();
      await release.promise;
    }
    if (session === 2 && query.startsWith('UPDATE ma_giam_gia ')) {
      release.resolve();
      await saved.promise;
    }
  };
  ctx.after = ({ query, session }) => {
    if (session === 1 && query === 'COMMIT') saved.resolve();
  };
  const post = await serve(t, ctx);
  const p1 = post(endpoint, { body: original });
  try {
    await Promise.race([entered.promise, p1.then(() => assert.fail('First order did not reach the gate'))]);
    const p2 = post(endpoint, { body: { ...original, ma_client: 'bbbbbbbb-6666-4666-8666-666666666666' } });
    const [first, second] = await Promise.all([p1, p2]);
    assert.equal(first.status, 201);
    assert.equal(second.status, 400);
    assert.equal(second.body.error.code, 'MA_HET_LUOT');
    assert.equal(ctx.calls.filter(({ query }) => query.startsWith('UPDATE ma_giam_gia ')).length, 2);
    assert.deepEqual(ctx.commits, [1]);
    assert.deepEqual([ctx.state.orders.length, ctx.state.details.length, ctx.state.choices.length,
      ctx.state.logs.length, ctx.state.used], [1, 1, 2, 1, 1]);
  } finally {
    release.resolve();
    saved.resolve();
    await p1.catch(() => {});
  }
});

for (const [firstKind, outcome] of [
  ['create', 'commit'], ['close', 'commit'], ['create', 'rollback'], ['close', 'rollback'],
]) {
  test(`03.05 create and close mock, ${firstKind} ${outcome} first`, { timeout: 9000 }, async (t) => {
    const ctx = orderFixture();
    const firstWrite = deferred();
    const release = deferred();
    const completed = deferred();
    const lockSql = 'FROM ca_lam';
    ctx.before = async ({ session, query }) => {
      if (session === 2 && isShiftLock(query)) {
        assert.ok(query.includes(lockSql));
        release.resolve();
        await completed.promise;
      }
    };
    ctx.after = async ({ session, query }) => {
      if (session !== 1) return;
      const marker = firstKind === 'create' ? 'INSERT INTO don_hang ' : 'UPDATE ca_lam ';
      if (query.startsWith(marker)) {
        firstWrite.resolve();
        await release.promise;
        if (outcome === 'rollback') throw fault();
      }
      if (query === 'COMMIT' || query === 'ROLLBACK') completed.resolve();
    };
    const post = await serve(t, ctx);
    const create = () => post(endpoint, { body: original });
    const close = () => post(shiftClose, { method: 'PATCH', headers: { Authorization: bearer(12) },
      body: { tien_mat_thuc_te: 5000, tien_ck_thuc_te: 0 } });
    const p1 = firstKind === 'create' ? create() : close();
    try {
      await Promise.race([firstWrite.promise, p1.then(() => assert.fail('First write did not reach its gate'))]);
      const [first, second] = await Promise.all([p1, firstKind === 'create' ? close() : create()]);
      const orders = firstKind === 'create' ? outcome === 'commit' : outcome === 'rollback';
      assert.equal(ctx.state.orders.length, orders ? 1 : 0);
      assert.equal(ctx.state.used, orders ? 1 : 0);
      assert.equal(ctx.ca.trang_thai, orders ? 'DANG_MO' : 'DA_DONG');
      if (outcome === 'rollback') {
        assert.equal(first.status, 500);
        assert.equal(second.status, firstKind === 'create' ? 200 : 201);
        assert.equal(ctx.calls.filter(({ session, query }) => session === 1 && query === 'ROLLBACK').length, 1);
      } else if (firstKind === 'create') {
        assert.equal(first.status, 201);
        assert.equal(second.status, 409);
        assert.equal(second.body.error.code, 'CON_DON_CHUA_KET_THUC');
        assert.deepEqual(second.body.ma_don, [first.body.ma_don]);
      } else {
        assert.equal(first.status, 200);
        assert.equal(second.status, 409);
        assert.equal(second.body.error.code, 'CHUA_MO_CA');
        assert.ok(!ctx.calls.some(({ session, query }) => session === 2 && write.test(query)));
      }
      assert.equal(ctx.calls.filter(({ query }) => isShiftLock(query)).length, 2);
      assert.deepEqual(ctx.releases.sort(), [1, 2]);
    } finally {
      release.resolve();
      completed.resolve();
      await p1.catch(() => {});
    }
  });
}
