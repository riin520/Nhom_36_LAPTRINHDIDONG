'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { run } = require('node:test');
const { tap } = require('node:test/reporters');
const { setTimeout: delay } = require('node:timers/promises');
const { snapshot } = require('../test/support/orderStatusIntegration');

const guardPath = 'D:/Development/N36-QA-PG/scripts/qa-guard.cjs';
const guardHash = 'ca06c6cd8ddf0ff208a4527b84ca7657a6c9335aeba8bbf33b3159a3d0cedccc';
const baselineDigest = 'f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a';
const testerRole = 'n36_qa_tester';
const observerRole = 'n36_qa_observer';
const suites = {
  branch: { file: 'branches', leaves: 6 },
  product: { file: 'products', leaves: 12 },
  voucher: { file: 'vouchers', leaves: 11 },
  employee: { file: 'employees', leaves: 15, branchWrite: true },
  shift: { file: 'shifts', leaves: 31, branchWrite: true },
  order: { file: 'orders', leaves: 50, branchWrite: true },
};
const evidence = (event, data) => process.stderr.write(JSON.stringify({ event, ...data }) + '\n');
const sessionKey = ({ pid, started }) => `${pid}:${started}`;
const sessionColumns = 'pid, extract(epoch FROM backend_start)::text AS started, backend_type, usename';

async function ownSession(client, role) {
  const { rows: [row] } = await client.query(
    `SELECT ${sessionColumns} FROM pg_stat_activity WHERE pid = pg_backend_pid()`
  );
  assert.equal(row.pid, client.processID);
  assert.match(row.started, /^\d+\.\d+$/);
  assert.equal(row.backend_type, 'client backend');
  assert.equal(row.usename, role);
  return row;
}

async function runSuite(name) {
  assert.ok(Object.hasOwn(suites, name) && process.argv.length === 3, 'Choose one explicit 55432 suite');
  assert.ok(typeof run === 'function' && Number(process.versions.node.split('.')[0]) >= 24, 'Use Node.js 24 for the QA runner');
  const suite = suites[name];
  assert.equal(createHash('sha256').update(readFileSync(guardPath)).digest('hex'), guardHash, 'Unexpected QA guard');
  const guard = require(guardPath);
  const connect = (role) => guard.connect(guard.loadConfig(role));
  const { client: observer, row: observerIdentity, privileges: observerAcl } = await connect(observerRole);
  const observerSocket = observer.connection.stream;
  const queryObserver = observer.query.bind(observer);
  let streamingTap = false;
  let observerQueries = 0;
  observer.query = async (...args) => {
    observerQueries += 1;
    observerSocket.ref();
    try {
      return await queryObserver(...args);
    } finally {
      observerQueries -= 1;
      if (streamingTap && !observerQueries) observerSocket.unref();
    }
  };
  const ledger = new Map();
  let baseline;
  let sequencesBefore;
  let orderSequenceBefore;
  let testerAclBefore;
  let initialBranchAcl;
  let phase = 'preflight';

  async function sessions() {
    await observer.query('SELECT pg_stat_clear_snapshot()');
    const { rows } = await observer.query(`
      SELECT ${sessionColumns} FROM pg_stat_activity
       WHERE datname = current_database() OR (datname IS NULL AND backend_type IS NULL)
    `);
    return rows;
  }

  async function admission(allowed = []) {
    const keys = new Set(allowed);
    const rows = await sessions();
    assert.ok(rows.some((row) => sessionKey(row) === observerKey && row.usename === observerRole));
    for (const row of rows) {
      const key = sessionKey(row);
      if (key === observerKey || row.backend_type === 'autovacuum worker') continue;
      assert.ok(keys.has(key) && row.backend_type === 'client backend' && row.usename === testerRole,
        'Outside or unverified PostgreSQL session');
    }
    const { rowCount } = await observer.query('SELECT 1 FROM pg_prepared_xacts WHERE database = current_database()');
    assert.equal(rowCount, 0, 'Prepared transaction present');
  }

  async function testerConnection() {
    const { client, row, privileges } = await connect(testerRole);
    try {
      const session = await ownSession(client, testerRole);
      const key = sessionKey(session);
      assert.ok(!ledger.has(key));
      ledger.set(key, session);
      evidence('session-open', { role: testerRole, ...session });
      const end = client.end.bind(client);
      client.end = async () => {
        await end();
        const deadline = Date.now() + 2500;
        while ((await sessions()).some((item) => sessionKey(item) === key)) {
          assert.ok(Date.now() < deadline, 'Fixture session did not exit');
          await delay(15);
        }
        ledger.delete(key);
        evidence('session-exit', { role: testerRole, ...session });
      };
      return { client, row, privileges, key };
    } catch (error) {
      await client.end();
      throw error;
    }
  }

  const orderSequence = async () => (await observer.query('SELECT last_value::text, is_called FROM public.seq_ma_don')).rows[0];
  const sequenceMetadata = async (client) => (await client.query(`
    SELECT sequencename, last_value::text FROM pg_sequences WHERE schemaname = 'public' ORDER BY sequencename
  `)).rows;
  const branchAcl = async (client) => (await client.query(`
    SELECT has_column_privilege('public.chi_nhanh', 'dang_hoat_dong', 'UPDATE') AS status_update,
           has_any_column_privilege('public.chi_nhanh', 'UPDATE') AS any_update
  `)).rows[0];

  const observerSession = await ownSession(observer, observerRole).catch(async (error) => {
    await observer.end();
    throw error;
  });
  const observerKey = sessionKey(observerSession);
  evidence('session-open', { role: observerRole, ...observerSession });

  try {
    await admission();
    baseline = await snapshot(observer);
    assert.equal(baseline.digest, baselineDigest, 'Baseline 19-table digest differs');
    orderSequenceBefore = await orderSequence();
    evidence('before', { name, ...baseline, orderSequence: orderSequenceBefore, observerAcl, observerIdentity });
    const probe = await testerConnection();
    let environment;
    try {
      environment = probe.row;
      testerAclBefore = probe.privileges;
      initialBranchAcl = await branchAcl(probe.client);
      sequencesBefore = await sequenceMetadata(probe.client);
      evidence('preflight', { name, identity: environment, acl: testerAclBefore, branch: initialBranchAcl, sequences: sequencesBefore });
    } finally {
      await probe.client.end();
    }
    if (suite.branchWrite && !initialBranchAcl.status_update) {
      evidence('blocked', { name, leaves: suite.leaves, permission: 'UPDATE (dang_hoat_dong) ON public.chi_nhanh' });
      return 2;
    }

    const transport = require.resolve('../test/support/testDatabase');
    assert.ok(!require.cache[transport] && !require.cache[require.resolve('../src/db')]);
    const voiQuanSat = (read) => read({ query: observer.query.bind(observer) });
    async function donDepFixture(remove) {
      const { client, key } = await testerConnection();
      try {
        await admission([key]);
        await client.query('BEGIN');
        // The guarded table list is fixed and covers every table with tester DELETE permission.
        const tables = testerAclBefore.tables.filter((row) => row.allowed.includes('DELETE')).map(({ name: table }) => {
          assert.match(table, /^[a-z][a-z_0-9]*$/);
          return `public.${table}`;
        });
        await client.query(`LOCK TABLE ${tables.join(', ')} IN SHARE ROW EXCLUSIVE MODE NOWAIT`);
        await remove(client);
        await admission([key]);
        const beforeCommit = await snapshot(client, true);
        assert.deepEqual(beforeCommit, baseline, 'Fixture cleanup differs before COMMIT');
        await client.query('COMMIT');
        const afterCommit = await snapshot(observer);
        assert.deepEqual(afterCommit, baseline, 'Observer sees data drift after cleanup');
        evidence('cleanup', { name, beforeCommit: beforeCommit.digest, afterCommit: afterCommit.digest, tables: 19 });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        await client.end();
      }
    }
    require.cache[transport] = { id: transport, filename: transport, loaded: true, exports: {
      ketNoiCSDLKiemThu: async () => (await testerConnection()).client,
      moiTruong: Object.freeze(environment), voiQuanSat, donDepFixture,
    } };
    for (const key of Object.keys(process.env).filter((key) => /^N36_.*SQL_TEST$/.test(key))) delete process.env[key];
    process.env[`N36_${name.toUpperCase()}_SQL_TEST`] = '1';
    phase = 'test';
    // Node emits the in-process TAP summary at beforeExit. Only an idle observer may be unref'd.
    streamingTap = true;
    observerSocket.unref();
    const stream = run({ files: [resolve(__dirname, `../test/${suite.file}.integration.test.js`)], isolation: 'none' });
    let failed = false;
    stream.on('test:fail', () => { failed = true; });
    for await (const chunk of stream.compose(tap)) process.stdout.write(chunk);
    return failed ? 1 : 0;
  } finally {
    streamingTap = false;
    observerSocket.ref();
    try {
      assert.equal(ledger.size, 0, 'Fixture session ledger is not empty');
      await admission();
      if (baseline) {
        const after = await snapshot(observer);
        const sequence = await orderSequence();
        evidence('after', { name, phase, ...after, orderSequence: sequence, remainingTesterSessions: ledger.size });
        assert.deepEqual(after, baseline, 'Final observer snapshot differs');
        if (testerAclBefore) {
          const probe = await testerConnection();
          try {
            assert.deepEqual(probe.privileges, testerAclBefore, 'Tester ACL changed');
            assert.deepEqual(await branchAcl(probe.client), initialBranchAcl, 'Branch column ACL changed');
            evidence('final-acl-and-sequences', { name, aclUnchanged: true, before: sequencesBefore, after: await sequenceMetadata(probe.client) });
          } finally {
            await probe.client.end();
          }
          await admission();
        }
      }
    } finally {
      await observer.end();
      evidence('observer-ended', { ...observerSession });
    }
  }
}

runSuite(process.argv[2]).then((code) => { process.exitCode = code; }, (error) => {
  evidence('verification-error', { name: error.name, code: error.code || null,
    location: error.stack?.split('\n').find((line) => line.includes('legacy-qa-55432.cjs:'))?.trim() });
  process.exitCode = 1;
});
