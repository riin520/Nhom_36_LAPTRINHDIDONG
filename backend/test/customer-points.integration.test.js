'use strict';

const assert = require('node:assert/strict');
const { appendFileSync } = require('node:fs');
const { isAbsolute } = require('node:path');
const { test } = require('node:test');
const qa = require('./support/orderStatusIntegration');

const enabled = process.env[qa.CUSTOMER_POINTS_FLAG] === '1';
const beforeFix = process.env.N36_CUSTOMER_POINTS_BASELINE === '1';
const evidence = process.env.N36_CUSTOMER_POINTS_EVIDENCE;
const balanceSql = /^SELECT id, diem_tich_luy FROM nguoi_dung WHERE id=\$1$/;
const historySql = /FROM lich_su_diem WHERE khach_id=\$1 ORDER BY tao_luc DESC LIMIT 50$/;
const pointsPath = '/api/khach/toi/diem';

function record(event) {
  if (evidence) appendFileSync(evidence, JSON.stringify(event) + '\n');
}

async function sequenceValues(client) {
  const { rows } = await client.query(
    `SELECT sequencename,last_value::text FROM pg_sequences
      WHERE schemaname='public' AND sequencename=ANY($1::text[]) ORDER BY sequencename`,
    [['don_hang_log_id_seq', 'lich_su_diem_id_seq', 'seq_ma_don']]
  );
  return Object.fromEntries(rows.map(r => [r.sequencename, r.last_value]));
}

async function readOracle(db, customer, order) {
  const { rows: [result] } = await db.observer.query(
    `SELECT u.diem_tich_luy AS balance, o.trang_thai AS status,
            (SELECT count(*)::int FROM lich_su_diem l
              WHERE l.khach_id=u.id AND l.don_hang_id=o.id) AS entries,
            (SELECT COALESCE(sum(l.thay_doi),0)::int FROM lich_su_diem l
              WHERE l.khach_id=u.id AND l.don_hang_id=o.id) AS delta
       FROM nguoi_dung u JOIN don_hang o ON o.khach_id=u.id
      WHERE u.id=$1 AND o.id=$2`, [customer.id, order.id]
  );
  return result;
}

test('F62-PG01 points balance and ledger share a snapshot across completion', {
  skip: !enabled && qa.CUSTOMER_POINTS_FLAG + ' is opt-out', timeout: 45000,
}, async () => {
  if (evidence) assert.ok(isAbsolute(evidence), 'Evidence path must be absolute');
  const db = await qa.startDatabase('customer-points');
  const fixture = qa.fixture(db, 'F62-PG01', record);
  let http;
  let order;
  let member;
  try {
    record({ type: 'preflight', beforeFix, ...db.initial, sequences: await sequenceValues(db.tester) });
    http = await qa.createHttp(db);
    const owned = await fixture.write(async client => {
      const lane = await fixture.lane(client);
      const owner = await fixture.person(client, 'CHU_CHUOI');
      const actor = await fixture.person(client, 'KHACH');
      const promo = await fixture.voucher(client, lane);
      const pending = await fixture.order(client, lane, {
        owner: actor, status: 'DANG_PHA', total: '29999', discount: '10000', promo,
      });
      return { owner, actor, pending };
    });
    order = owned.pending;
    member = owned.actor;
    const headers = { token: http.token(member.id) };
    const initial = await readOracle(db, member, order);
    assert.deepEqual(initial, { balance: 0, status: 'DANG_PHA', entries: 0, delta: 0 });
    const gate = http.gate(balanceSql);
    const inFlight = http.call('GET', pointsPath, undefined, { ...headers, hook: gate.hook });
    let committed;
    try {
      await gate.reached();
      assert.ok(!inFlight.trace.some(event => historySql.test(event.sql)));
      const completion = await http.call('PATCH', '/api/don-hang/' + order.id + '/trang-thai',
        { trang_thai: 'HOAN_TAT' }, { token: http.token(owned.owner.id) }).promise;
      assert.equal(completion.status, 200);
      committed = await readOracle(db, member, order);
      assert.deepEqual(committed, { balance: 1, status: 'HOAN_TAT', entries: 1, delta: 1 });
    } finally {
      gate.release();
    }
    const first = await inFlight.promise;
    assert.equal(first.status, 200);
    assert.deepEqual(Object.keys(first.body).sort(), ['diem_tich_luy', 'id', 'lich_su_diem']);
    const balance = inFlight.trace.find(event => balanceSql.test(event.sql));
    const history = inFlight.trace.find(event => historySql.test(event.sql));
    assert.ok(balance && history);
    const sameSession = balance.pid === history.pid;
    assert.equal(sameSession, !beforeFix);
    if (!beforeFix) {
      const steps = inFlight.trace.filter(event => event.pid === balance.pid).map(event => event.sql);
      assert.deepEqual(steps.slice(0, 2), ['BEGIN', 'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY']);
      assert.equal(steps.at(-1), 'COMMIT');
    }
    assert.deepEqual([first.body.diem_tich_luy, first.body.lich_su_diem.length],
      [initial.balance, beforeFix ? committed.entries : initial.entries]);
    const next = await http.call('GET', pointsPath, undefined, headers).promise;
    assert.equal(next.status, 200);
    assert.deepEqual([next.body.diem_tich_luy, next.body.lich_su_diem.length], [committed.balance, committed.entries]);
    assert.equal(next.body.lich_su_diem[0].thay_doi, committed.delta);
    assert.equal(String(next.body.lich_su_diem[0].don_hang_id), order.id);
    record({ type: 'points-snapshot-oracle', beforeFix, sameSession, initial, committed,
      inFlight: { balance: first.body.diem_tich_luy, entries: first.body.lich_su_diem.length },
      next: { balance: next.body.diem_tich_luy, entries: next.body.lich_su_diem.length } });
  } finally {
    try {
      if (http) await http.drain();
      await fixture.cleanup(order && (async (client, ledger) => {
        const logs = await client.query('SELECT id::text FROM don_hang_log WHERE don_hang_id=$1', [order.id]);
        const credits = await client.query(
          'SELECT id::text FROM lich_su_diem WHERE don_hang_id=$1 AND khach_id=$2', [order.id, member.id]);
        for (const row of logs.rows) ledger.created('don_hang_log', [row.id]);
        for (const row of credits.rows) ledger.created('lich_su_diem', [row.id]);
      }));
      record({ type: 'sequences-after', values: await sequenceValues(db.tester) });
    } finally {
      try { if (http) await http.stop(); }
      finally {
        const outcome = await db.finish();
        assert.deepEqual(outcome.sequence, db.sequence);
        record({ type: 'final', ...outcome, fixturesRemaining: 0 });
      }
    }
  }
});
