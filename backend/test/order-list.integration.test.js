'use strict';

const assert = require('node:assert/strict');
const { appendFileSync } = require('node:fs');
const { isAbsolute } = require('node:path');
const { test, before, after } = require('node:test');
const qa = require('./support/orderStatusIntegration');

const enabled = process.env[qa.ORDER_LIST_FLAG] === '1';
const baseline = process.env.N36_ORDER_LIST_BASELINE === '1';
const evidence = process.env.N36_ORDER_LIST_EVIDENCE;
const listPath = '/api/don-hang';
const countQuery = /^SELECT count\(\*\)::text AS tong FROM don_hang d\b/;
const pageQuery = /ORDER BY d\.tao_luc DESC, d\.id DESC LIMIT /;
const actorLookup = /^SELECT .* FROM nguoi_dung WHERE id = \$1$/;
const actorReadLock = /^SELECT .* FROM nguoi_dung WHERE id = \$1 FOR SHARE$/;
const setEmployeeLock = /^UPDATE nguoi_dung SET bi_khoa = \$2 WHERE id = \$1$/;
let db;
let http;
let cleanupFailed = false;

function record(data) {
  if (evidence) appendFileSync(evidence, JSON.stringify(data) + '\n');
}

before(async () => {
  if (!enabled) return;
  if (evidence) assert.ok(isAbsolute(evidence), 'Evidence path must be absolute');
  db = await qa.startDatabase('order-list');
  record({ type: 'preflight', baseline, ...db.initial, sequence: db.sequence });
  http = await qa.createHttp(db);
});

after(async () => {
  if (!db) return;
  try {
    if (http) await http.stop();
  } finally {
    const result = await db.finish();
    assert.deepEqual(result.sequence, db.sequence);
    record({ type: 'final', ...result, fixturesRemaining: 0 });
  }
});

function scenario(id, name, action) {
  test(id + ' ' + name, { skip: !enabled && qa.ORDER_LIST_FLAG + ' is opt-out', timeout: 45000 }, async () => {
    assert.equal(cleanupFailed, false, 'Previous fixture cleanup failed');
    const fixture = qa.fixture(db, id, record);
    let phase = 'test';
    try {
      try {
        await action(fixture, data => record({ caseId: id, ...data }));
      } finally {
        phase = 'cleanup';
        try {
          await http.drain();
          await fixture.cleanup();
          phase = 'test';
        } catch (error) {
          cleanupFailed = true;
          throw error;
        }
      }
    } catch (error) {
      const point = error.stack?.match(/order-list\.integration\.test\.js:\d+/)?.[0];
      record({ type: 'outcome', id, status: phase === 'cleanup' ? 'BLOCKED' : 'FAIL', point, code: error.code });
      throw new Error(id + ' ' + phase + ' failed at ' + point + ' (' + (error.code || error.name) + ')');
    }
    record({ type: 'outcome', id, status: baseline ? 'BASELINE_CONTROL' : 'PASS' });
  });
}

function call(method, path, actor, body, hook) {
  return http.call(method, path, body, { token: http.token(actor.id), hook });
}

async function expect(request, status, code) {
  const response = await request.promise;
  assert.equal(response.status, status);
  if (code) assert.equal(response.body.error?.code, code);
  return response.body;
}

const requestList = (actor, search, hook) => call('GET', listPath + '?' + search, actor, undefined, hook);
const ids = body => body.don_hang.map(order => String(order.id));

async function matchingIds(branch, day) {
  const { rows } = await db.observer.query(
    `SELECT id::text FROM don_hang
      WHERE chi_nhanh_id=$1 AND trang_thai='CHO_PHA'
        AND (tao_luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=$2::date
      ORDER BY tao_luc DESC, don_hang.id DESC`, [branch, day]
  );
  return rows.map(row => row.id);
}

scenario('R2-PG01', 'count and page share a snapshot across a concurrent commit', async (f, emit) => {
  const { location, owner, target } = await f.write(async client => {
    const location = await f.lane(client);
    const owner = await f.person(client, 'CHU_CHUOI');
    const target = await f.order(client, location);
    await f.order(client, location);
    return { location, owner, target };
  });
  const branch = location.branch.id;
  const day = '2026-12-13';
  const before = await matchingIds(branch, day);
  assert.equal(before.length, 2);
  assert.equal(before[1], target.id);
  const search = `chi_nhanh_id=${branch}&trang_thai=CHO_PHA&tu=${day}&den=${day}&limit=1&offset=1`;
  const gate = http.gate(countQuery);
  const request = requestList(owner, search, gate.hook);
  let after;
  try {
    await gate.reached();
    assert.ok(!request.trace.some(event => pageQuery.test(event.sql)));
    const updated = await db.transaction(client => client.query(
      "UPDATE don_hang SET trang_thai='DANG_PHA' WHERE id=$1 AND chi_nhanh_id=$2 AND trang_thai='CHO_PHA'",
      [target.id, branch]
    ));
    assert.equal(updated.rowCount, 1);
    after = await matchingIds(branch, day);
    assert.deepEqual(after, before.slice(0, 1));
  } finally {
    gate.release();
  }

  const response = await expect(request, 200);
  assert.deepEqual([response.tong, response.limit, response.offset], [before.length, 1, 1]);
  const count = request.trace.find(event => countQuery.test(event.sql));
  const page = request.trace.find(event => pageQuery.test(event.sql));
  const sameSession = count.pid === page.pid;
  if (baseline) {
    assert.deepEqual(ids(response), []);
    assert.equal(sameSession, false);
  } else {
    assert.deepEqual(ids(response), before.slice(1));
    assert.equal(sameSession, true);
    const controls = request.trace.filter(event => event.pid === count.pid).map(event => event.sql);
    assert.deepEqual(controls.slice(0, 2), ['BEGIN', 'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY']);
    assert.ok(controls.some(sql => sql.includes('FROM chi_tiet_don ct')));
    assert.equal(controls.at(-1), 'COMMIT');
  }
  const next = await expect(requestList(owner, search), 200);
  assert.equal(next.tong, after.length);
  assert.deepEqual(ids(next), []);
  emit({ type: 'count-page-oracle', baseline, sameSession, writerCommitted: true,
    beforeMatches: before.length, afterMatches: after.length,
    inFlightTotal: response.tong, inFlightItems: response.don_hang.length, nextTotal: next.tong, nextItems: next.don_hang.length });
});

scenario('R2-PG02', 'pagination beyond the result set keeps the filtered total and manager scope', async (f, emit) => {
  const { a, b, owner, included } = await f.write(async client => {
    const a = await f.lane(client);
    const b = await f.lane(client);
    const owner = await f.person(client, 'CHU_CHUOI');
    const included = [];
    for (const created of ['2026-12-12T17:00:00Z', '2026-12-13T16:59:59.999Z', '2026-12-13T16:59:59.999Z']) {
      included.push((await f.order(client, a, { created })).id);
    }
    for (const created of ['2026-12-12T16:59:59.999Z', '2026-12-13T17:00:00Z']) await f.order(client, a, { created });
    await f.order(client, a, { status: 'DANG_PHA' });
    await f.order(client, b);
    return { a, b, owner, included };
  });
  const day = '2026-12-13';
  const expected = await matchingIds(a.branch.id, day);
  assert.deepEqual(expected, included.reverse());
  for (const offset of [0, 2, 3, Number.MAX_SAFE_INTEGER]) {
    const filter = `tu=${day}&den=${day}&trang_thai=CHO_PHA&limit=2&offset=${offset}`;
    const ownerPage = await expect(requestList(owner, `chi_nhanh_id=${a.branch.id}&${filter}`), 200);
    const managerPage = await expect(requestList(a.manager, `chi_nhanh_id=${b.branch.id}&${filter}`), 200);
    assert.deepEqual(ownerPage, managerPage);
    assert.deepEqual([managerPage.tong, managerPage.limit, managerPage.offset], [expected.length, 2, offset]);
    assert.deepEqual(ids(managerPage), expected.slice(offset, offset + 2));
  }
  emit({ type: 'offset-oracle', total: expected.length, hugeOffsetAccepted: true, managerScopeVerified: true });
});

scenario('R2-PG03', 'employee lock endpoint serializes with authorized order, board and stock requests', async (f, emit) => {
  const { location, staff, owner, food, order } = await f.write(async client => {
    const location = await f.lane(client);
    const staff = await f.person(client, 'QUAN_LY', location.branch.id);
    const owner = await f.person(client, 'CHU_CHUOI');
    const food = await f.catalog(client, location);
    const order = await f.order(client, location);
    return { location, staff, owner, food, order };
  });
  const employeePath = '/api/nguoi-dung/' + staff.id + '/khoa';
  const writes = [
    ['order', `${listPath}/${order.id}/trang-thai`, { trang_thai: 'DANG_PHA' }],
    ['board', `/api/ban/${location.board.id}`, { dang_dung: false }],
    ['stock', `/api/mon/${food.dish.id}/chi-nhanh/${location.branch.id}/het-hang`, { het_hang: true }],
  ];
  for (const [resource, path, body] of writes) {
    const auth = http.gate(actorLookup);
    const request = call('PATCH', path, staff, body, auth.hook);
    const employeeUpdate = http.gate(setEmployeeLock);
    let lockRequest;
    try {
      await auth.reached();
      lockRequest = call('PATCH', employeePath, owner, { bi_khoa: true }, employeeUpdate.hook);
      const holder = await Promise.race([
        employeeUpdate.reached(),
        lockRequest.promise.then(() => { throw new Error('Employee lock response preceded its update barrier'); }),
      ]);
      auth.release();
      const lock = await http.observe(request, holder, actorReadLock);
      emit({ type: 'lock', resource, ...lock });
    } finally {
      auth.release();
      employeeUpdate.release();
    }
    assert.equal((await expect(lockRequest, 200)).bi_khoa, true);
    await expect(request, 403, 'TAI_KHOAN_BI_KHOA');
    assert.ok(!request.trace.some(event => /^UPDATE (don_hang|ban|mon_chi_nhanh)\b/.test(event.sql)));
    assert.equal((await expect(call('PATCH', employeePath, owner, { bi_khoa: false }), 200)).bi_khoa, false);
  }
  const { rows: [state] } = await db.observer.query(
    `SELECT d.trang_thai, b.dang_dung, m.het_hang, m.gia_co_ban::text,
            NOT EXISTS (SELECT 1 FROM don_hang_log l WHERE l.don_hang_id=d.id) AS no_log
       FROM don_hang d JOIN ban b ON b.id=d.ban_id
       JOIN mon_chi_nhanh m ON m.chi_nhanh_id=d.chi_nhanh_id AND m.mon_id=$2
      WHERE d.id=$1`, [order.id, food.dish.id]
  );
  assert.deepEqual(state, { trang_thai: 'CHO_PHA', dang_dung: true, het_hang: false, gia_co_ban: '34000', no_log: true });
  emit({ type: 'employee-lock-oracle', endpointPairs: writes.length, writesDenied: writes.length, stateAndLogVerified: true });
});

scenario('R2-PG04', 'employee transfer ACL is inspected without trying the blocked endpoint', async (_f, emit) => {
  const { rows: [grants] } = await db.tester.query(
    `SELECT has_column_privilege('public.chi_nhanh','id','SELECT') AS select_id,
            has_column_privilege('public.chi_nhanh','ten','SELECT') AS select_name,
            has_column_privilege('public.chi_nhanh','dang_hoat_dong','SELECT') AS select_active,
            has_table_privilege('public.chi_nhanh','UPDATE') AS table_update,
            has_any_column_privilege('public.chi_nhanh','UPDATE') AS any_column_update`
  );
  assert.deepEqual(grants, { select_id: true, select_name: true, select_active: true, table_update: false, any_column_update: false });
  emit({ type: 'employee-transfer-acl', grants, endpointPairStatus: 'BLOCKED' });
});
