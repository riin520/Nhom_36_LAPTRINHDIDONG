'use strict';

const assert = require('node:assert/strict');
const { AsyncLocalStorage } = require('node:async_hooks');
const { createHash, randomBytes, randomInt, randomUUID } = require('node:crypto');
const { createServer } = require('node:http');
const { setTimeout: sleep } = require('node:timers/promises');

const QA = 'D:/Development/N36-QA-PG/scripts/';
const FLAG = 'N36_ORDER_STATUS_SQL_TEST';
const CATALOG_FLAG = 'N36_CATALOG_SQL_TEST';
const ORDER_LIST_FLAG = 'N36_ORDER_LIST_SQL_TEST';
const CUSTOMER_FLAG = 'N36_CUSTOMER_SQL_TEST';
const CUSTOMER_POINTS_FLAG = 'N36_CUSTOMER_POINTS_SQL_TEST';
const profiles = {
  'order-status': { flag: FLAG, sequence: '2' },
  catalog: { flag: CATALOG_FLAG, sequence: '4' },
  'order-list': { flag: ORDER_LIST_FLAG, sequence: '5' },
  customer: { flag: CUSTOMER_FLAG, sequence: '5' },
  'customer-points': { flag: CUSTOMER_POINTS_FLAG, sequence: '5', admissionProbes: false },
};
const BASELINE = 'f0d87eccc5b9f22d5224b5b17fd06344a6a2e83204906005e617f3b10c784e0a';
const tables = [
  'chi_nhanh','nguoi_dung','ban','ca_lam','ma_giam_gia','nhom_mon','mon','mon_chi_nhanh',
  'nhom_tuy_chon','tuy_chon','mon_tuy_chon','topping','mon_topping','don_hang','chi_tiet_don',
  'chi_tiet_don_tuy_chon','danh_gia','lich_su_diem','don_hang_log',
];
const writable = tables.filter(table => table !== 'danh_gia');
const owners = {
  chi_nhanh: [], nguoi_dung: ['chi_nhanh_id:chi_nhanh'], ban: ['chi_nhanh_id:chi_nhanh'],
  ca_lam: ['chi_nhanh_id:chi_nhanh','nguoi_dung_id:nguoi_dung'],
  ma_giam_gia: ['chi_nhanh_id:chi_nhanh'], nhom_mon: [], mon: ['nhom_mon_id:nhom_mon'],
  mon_chi_nhanh: ['mon_id:mon','chi_nhanh_id:chi_nhanh'],
  nhom_tuy_chon: [], tuy_chon: ['nhom_tuy_chon_id:nhom_tuy_chon'],
  mon_tuy_chon: ['mon_id:mon','nhom_tuy_chon_id:nhom_tuy_chon'], topping: [],
  mon_topping: ['mon_id:mon','topping_id:topping'],
  don_hang: ['chi_nhanh_id:chi_nhanh','ban_id:ban','khach_id:nguoi_dung','ca_lam_id:ca_lam','ma_giam_gia_id:ma_giam_gia'],
  chi_tiet_don: ['don_hang_id:don_hang','mon_id:mon'],
  chi_tiet_don_tuy_chon: ['chi_tiet_don_id:chi_tiet_don','tuy_chon_id:tuy_chon','topping_id:topping'],
  danh_gia: ['don_hang_id:don_hang','mon_id:mon','khach_id:nguoi_dung'],
  lich_su_diem: ['don_hang_id:don_hang','khach_id:nguoi_dung'],
  don_hang_log: ['don_hang_id:don_hang','nguoi_dung_id:nguoi_dung'],
};
const joins = {
  mon_chi_nhanh: ['mon_id','chi_nhanh_id'],
  mon_tuy_chon: ['mon_id','nhom_tuy_chon_id'],
  mon_topping: ['mon_id','topping_id'],
};
const locks = 'LOCK TABLE ' + writable.map(t => 'public.' + t).join(', ') + ' IN SHARE ROW EXCLUSIVE MODE NOWAIT';
const maxPoint = 2147483647;
const normalize = sql => sql.trim().replace(/\s+/g, ' ');
const sessionKey = row => row.pid + ':' + row.started;
const digest = value => createHash('sha256').update(value).digest('hex');
const qname = name => {
  assert.match(name, /^[a-z][a-z_0-9]*$/);
  return '"' + name + '"';
};
const tableName = name => 'public.' + qname(name);

function checkEnabled(flag = FLAG) {
  if (process.env[flag] !== '1') throw new Error('PostgreSQL QA is disabled');
}

async function until(check, label, ms = 3200) {
  const deadline = performance.now() + ms;
  do {
    const result = await check();
    if (result) return result;
    await sleep(20);
  } while (performance.now() < deadline);
  throw new Error(label);
}

async function activity(client, pids = null) {
  await client.query('SELECT pg_stat_clear_snapshot()');
  const { rows } = await client.query(
    "SELECT pid, extract(epoch FROM backend_start)::text AS started, backend_type AS kind, " +
    "usename AS role, application_name AS app, state, xact_start::text AS xact, " +
    "wait_event_type AS type, wait_event AS event, query, pg_blocking_pids(pid) AS blockers " +
    "FROM pg_stat_activity WHERE (datname=current_database() OR (datname IS NULL AND backend_type IS NULL)) " +
    "AND ($1::int[] IS NULL OR pid=ANY($1::int[]))", [pids]
  );
  return rows;
}

async function snapshot(client, alreadyInTransaction = false) {
  if (!alreadyInTransaction) await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  try {
    await client.query("SET LOCAL TIME ZONE 'UTC'");
    const summary = {};
    for (const table of tables) {
      const { rows } = await client.query(
        'SELECT to_jsonb(t)::text AS data FROM ' + tableName(table) + ' t ORDER BY (to_jsonb(t)::text) COLLATE "C"'
      );
      const hash = createHash('sha256');
      for (const row of rows) hash.update(row.data).update('\n');
      summary[table] = { count: rows.length, sha256: hash.digest('hex') };
    }
    return { digest: digest(JSON.stringify(summary)), summary };
  } finally {
    if (!alreadyInTransaction) await client.query('ROLLBACK');
  }
}

async function startDatabase(profile = 'order-status') {
  assert.ok(Object.hasOwn(profiles, profile), 'Unknown PostgreSQL QA profile');
  const { flag, sequence: historicalSequence, admissionProbes: historicalAdmissionProbes = true } = profiles[profile];
  // Release Gate B02: explicit opt-in for the verified, current QA checkpoint.
  // Keep historical defaults and all guard/identity/ACL/snapshot checks intact.
  const releaseGate = process.env.N36_RELEASE_GATE_B02 === '1';
  const initialSequence = releaseGate
    ? process.env.N36_B02_EXPECTED_SEQUENCE
    : historicalSequence;
  assert.ok(/^[1-9][0-9]*$/.test(initialSequence || ''),
    'Expected sequence must be explicitly provided');
  const admissionProbes = releaseGate ? false : historicalAdmissionProbes;
  if (releaseGate && historicalAdmissionProbes) {
    console.log(JSON.stringify({ type: 'admission-probes', profile, status: 'NOT RUN', reason: 'Release Gate uses only approved tester/observer connections; historical live negative-login probes are excluded' }));
  }
  checkEnabled(flag);
  const c = require(QA + 'qa-settings.cjs');
  const guard = require(QA + 'qa-guard.cjs');
  const ledger = new Map();
  const clients = new Set();
  let observer;
  let tester;
  let failures = 0;

  async function connect(role, applicationQueries = false) {
    checkEnabled(flag);
    const { client, row } = await guard.connect(guard.loadConfig(role));
    try {
      assert.equal(row.id, '7718766425688974576');
      assert.equal(row.port, 55432);
      assert.equal(row.db_oid, '16391');
      assert.equal(row.ssl, false);
      assert.equal(row.rolsuper, false);
      const info = (await activity(client, [client.processID]))[0];
      assert.ok(info && /^\d+\.\d{6}$/.test(info.started));
      assert.deepEqual([info.role, info.kind, info.app], [role, 'client backend', c.name]);
      ledger.set(sessionKey(info), info);
      clients.add(client);
      if (applicationQueries) {
        // Mirror the application's connection parsers without loading db.js or mutating pg globally.
        for (const oid of [20, 1700]) client.setTypeParser(oid, Number);
      }
      return client;
    } catch (error) {
      await client.end();
      throw error;
    }
  }

  async function close(client, checkExit = true) {
    if (!clients.has(client)) return;
    const info = [...ledger.values()].find(row => row.pid === client.processID);
    assert.ok(info);
    try {
      await client.end();
      if (checkExit && observer && observer !== client) {
        await until(async () => !(await activity(observer, [info.pid])).some(row => sessionKey(row) === sessionKey(info)),
          'PostgreSQL session exit was not observed');
      }
      ledger.delete(sessionKey(info));
    } catch (error) {
      failures++;
      throw error;
    } finally {
      clients.delete(client);
    }
  }

  async function knownSessions({ only = null } = {}) {
    assert.equal(failures, 0, 'An owned session did not close safely');
    const rows = await activity(observer);
    const observed = [];
    for (const row of rows) {
      if (row.kind === 'autovacuum worker' && row.started && row.state) continue;
      assert.ok(row.kind === 'client backend' && row.state && row.started && row.role && row.app &&
        row.xact !== undefined && Array.isArray(row.blockers), 'Incomplete PostgreSQL session metadata');
      const known = ledger.get(sessionKey(row));
      assert.ok(known && known.role === row.role && known.app === row.app, 'Session outside ownership ledger');
      observed.push(row.pid);
    }
    if (only) assert.deepEqual(observed.sort(), only.map(c => c.processID).sort());
    const { rows: [result] } = await observer.query('SELECT count(*)::int AS prepared FROM pg_prepared_xacts');
    assert.equal(result.prepared, 0, 'Unexpected prepared transaction');
    return observed.length;
  }

  async function transaction(run, lockTables = false) {
    await tester.query('BEGIN');
    try {
      if (lockTables) {
        await tester.query(locks);
        await tester.query('LOCK TABLE public.danh_gia IN ACCESS SHARE MODE NOWAIT');
        await knownSessions({ only: [observer, tester] });
      }
      const result = await run(tester);
      await tester.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await tester.query('ROLLBACK');
      } catch {
        failures++;
      }
      throw error;
    }
  }

  async function reject(spec, sqlstate) {
    const client = c.clientFor(spec);
    try {
      await assert.rejects(client.connect(), { code: sqlstate });
    } finally {
      await client.end();
    }
  }

  try {
    const cfg = guard.loadConfig(c.tester);
    for (const override of [{ host: 'localhost' }, { port: 5432 }, { database: 'postgres' },
      { role: c.admin }, { systemIdentifier: '0' }, { databaseOID: undefined }]) {
      await assert.rejects(guard.connect({ ...cfg, ...override }, () => assert.fail('Dialed unsafe input')), {
        code: 'ERR_ASSERTION', message: /outside the allowlist/,
      });
    }
    if (admissionProbes) {
      await reject({ user: c.admin, password: c.passwordFor(c.admin) }, '28000');
      await reject({ database: 'postgres', password: c.passwordFor(c.tester) }, '28000');
      await reject({ password: randomBytes(32).toString('hex') }, '28P01');
    }
    observer = await connect(c.observer);
    tester = await connect(c.tester);
    await knownSessions({ only: [observer, tester] });
    assert.ok((await activity(observer, [tester.processID]))[0]?.state, 'Observer cannot read across roles');
    const initial = await snapshot(observer);
    assert.equal(initial.digest, BASELINE);
    assert.deepEqual(await snapshot(tester), initial);
    const { rows: [sequence] } = await observer.query('SELECT last_value::text, is_called FROM public.seq_ma_don');
    assert.deepEqual(sequence, { last_value: initialSequence, is_called: true });
    const sql = "SELECT current_setting('listen_addresses') AS listen, current_setting('password_encryption') AS encryption, " +
      "current_setting('autovacuum') AS autovacuum, current_setting('fsync') AS fsync";
    assert.deepEqual((await observer.query(sql)).rows[0], {
      listen: '127.0.0.1', encryption: 'scram-sha-256', autovacuum: 'on', fsync: 'on',
    });
    await transaction(async client => {
      assert.equal((await client.query('SELECT count(*)::int AS n FROM danh_gia')).rows[0].n, 0);
      const { rows: [grants] } = await client.query(
        "SELECT has_table_privilege('public.danh_gia','SELECT') AS read, " +
        "has_table_privilege('public.danh_gia','INSERT, UPDATE, DELETE, TRUNCATE') AS write"
      );
      assert.deepEqual(grants, { read: true, write: false });
    }, true);
    async function finish() {
      try {
        await knownSessions({ only: [observer, tester] });
        const final = await snapshot(observer);
        assert.deepEqual(final, initial);
        return { final, sequence: (await observer.query('SELECT last_value::text, is_called FROM public.seq_ma_don')).rows[0] };
      } finally {
        await close(tester);
        await close(observer, false);
      }
    }
    return { observer, tester, connect: () => connect(c.tester, true), close, ledger, knownSessions,
      initial, sequence, transaction, finish };
  } catch (error) {
    for (const client of [...clients].reverse()) await close(client, false).catch(() => {});
    throw error;
  }
}

async function createHttp(db) {
  const jwt = require('jsonwebtoken');
  const scope = new AsyncLocalStorage();
  const handles = new Map();
  const running = new Set();
  const pending = new Set();
  const gates = new Set();
  const secret = randomBytes(48).toString('hex');
  const dbPath = require.resolve('../../src/db');
  const asyncPath = require.resolve('../../src/utils/asyncHandler');
  const previousSecret = process.env.JWT_SECRET;
  const originalLog = console.error;
  assert.ok(!require.cache[dbPath], 'Production DB was loaded before adapter installation');
  const asyncHandler = require(asyncPath);
  process.env.JWT_SECRET = secret;
  console.error = () => {};
  let workerFailures = 0;
  const auth = {};
  const track = handler => async function tracked(req, res, next) {
    const context = scope.getStore();
    assert.ok(context && running.has(context), 'Handler outside QA request scope');
    context.handlers++;
    try { return await handler(req, res, next); }
    finally { context.handlers--; settle(context); }
  };
  function settle(c) {
    if (c.finished && c.handlers === 0) running.delete(c);
  }
  async function withClient(run) {
    const context = scope.getStore();
    assert.ok(context && running.has(context), 'DB outside owned QA request');
    const client = await db.connect();
    try {
      const query = async (sql, params = []) => {
        const event = { sql: normalize(sql), pid: client.processID, sent: false };
        context.trace.push(event);
        try {
          const simulated = await context.hook?.('before', event);
          if (simulated) {
            event.simulated = true;
            return simulated;
          }
          event.sent = true;
          const result = await client.query(sql, params);
          event.rows = result.rowCount;
          await context.hook?.('after', event);
          return result;
        } catch (error) {
          event.code = error.code || error.name;
          throw error;
        }
      };
      return await run({ query });
    } finally {
      try { await db.close(client); }
      catch (error) { workerFailures++; throw error; }
    }
  }
  const truyVan = (sql, params) => withClient(client => client.query(sql, params));
  const trongGiaoDich = callback => withClient(async client => {
    await client.query('BEGIN');
    try {
      const value = await callback(client);
      await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  });
  require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true,
    exports: { truyVan, trongGiaoDich, pool: { query: truyVan } } };
  require.cache[asyncPath].exports = handler => asyncHandler(track(handler));
  Object.assign(auth, require('../../src/middleware/auth'));
  const liveAuth = require('../../src/middleware/auth');
  for (const name of ['xacThuc','xacThucTuyChon']) liveAuth[name] = track(liveAuth[name]);
  const app = require('../../src/app');
  const server = createServer((req, res) => {
    const context = handles.get(req.headers['x-n36-qa']);
    if (!context || req.url !== context.path || req.method !== context.method) {
      res.writeHead(404).end();
      return;
    }
    running.add(context);
    for (const event of ['finish','close']) res.once(event, () => { context.finished = true; settle(context); });
    scope.run(context, () => app(req, res));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  function call(method, path, body, { token, hook } = {}) {
    const key = randomBytes(16).toString('hex');
    const context = { method, path, trace: [], hook, handlers: 0, finished: false, responded: false };
    const headers = { 'x-n36-qa': key, 'content-type': 'application/json' };
    if (token) headers.authorization = 'Bearer ' + token;
    handles.set(key, context);
    const promise = fetch('http://127.0.0.1:' + server.address().port + path, {
      method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
    }).then(async response => {
      context.responded = true;
      return { status: response.status, body: await response.json() };
    });
    pending.add(promise);
    const settle = () => { pending.delete(promise); handles.delete(key); };
    promise.then(settle, settle);
    return { context, trace: context.trace, promise };
  }
  function gate(pattern, phase = 'after') {
    let release, event;
    const latch = new Promise(resolve => { release = resolve; });
    const gate = { release, reached: () => until(() => event, 'SQL barrier was not reached') };
    gate.hook = async (stage, item) => {
      if (event || stage !== phase || !pattern.test(item.sql)) return;
      event = item;
      await Promise.race([latch, sleep(6200, 'timeout', { ref: false })]).then(result => {
        if (result === 'timeout') throw new Error('QA barrier expired');
      });
    };
    gates.add(gate);
    return gate;
  }
  async function observe(waiter, holder, pattern) {
    return until(async () => {
      const event = waiter.trace.find(e => e.sent && pattern.test(e.sql));
      if (!event) return undefined;
      const rows = await activity(db.observer, [holder.pid, event.pid]);
      const w = rows.find(row => row.pid === event.pid);
      const h = rows.find(row => row.pid === holder.pid);
      if (w?.type !== 'Lock' || !w.blockers.includes(holder.pid)) return undefined;
      assert.ok(db.ledger.has(sessionKey(w)) && h && db.ledger.has(sessionKey(h)));
      assert.ok(pattern.test(normalize(w.query)));
      const { rows: locks } = await db.observer.query(
        'SELECT w.locktype,w.mode,h.mode AS holder_mode FROM pg_locks w JOIN pg_locks h ' +
        'ON w.locktype=h.locktype AND w.transactionid IS NOT DISTINCT FROM h.transactionid ' +
        'AND w.relation IS NOT DISTINCT FROM h.relation AND w.page IS NOT DISTINCT FROM h.page ' +
        'AND w.tuple IS NOT DISTINCT FROM h.tuple WHERE w.pid=$1 AND NOT w.granted AND h.pid=$2 AND h.granted',
        [w.pid, h.pid]
      );
      assert.ok(locks.length > 0);
      return { holder: h.pid, holderStart: h.started, waiter: w.pid, waiterStart: w.started,
        waitType: w.type, waitEvent: w.event, lock: locks };
    }, 'Real PostgreSQL waiter/blocker was not observed');
  }
  async function drain() {
    gates.forEach(g => g.release());
    await Promise.allSettled([...pending]);
    await until(() => !running.size, 'QA HTTP handlers did not drain', 7200);
    gates.clear();
    assert.equal(workerFailures, 0);
    await db.knownSessions({ only: [db.observer, db.tester] });
  }
  async function stop() {
    try { await drain(); }
    finally {
      await new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
        server.closeAllConnections();
      });
      require.cache[asyncPath].exports = asyncHandler;
      Object.assign(liveAuth, auth);
      console.error = originalLog;
      if (previousSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = previousSecret;
    }
  }
  const token = (id, options = {}) => jwt.sign({ sub: id, ...options.claims }, secret, { expiresIn: options.expires ?? '10m' });
  return { call, gate, observe, drain, stop, token };
}

function fixture(db, caseId, evidence) {
  const stamp = randomBytes(5).toString('hex');
  const prefix = 'R1' + stamp;
  let next = BigInt(randomInt(100000000, 900000000)) * 1000n;
  let symbols = 0;
  const ledger = Object.fromEntries(tables.map(t => [t, new Map()]));
  const confirmed = Object.fromEntries(tables.map(t => [t, new Set()]));
  const attemptedCreates = new Map();
  let committedMutations = false;
  const fresh = () => (++next).toString();
  const keyFor = (table, row) => (joins[table] || ['id']).map(c => String(row[c]));
  const has = (table, id) => ledger[table].has(String(id));

  function remember(table, key) {
    ledger[table].set(key.join(':'), key);
    evidence({ type: 'fixture-key', caseId, table, key });
  }

  async function add(client, table, fields) {
    assert.ok(writable.includes(table));
    const row = joins[table] ? fields : { id: fresh(), ...fields };
    for (const relation of owners[table]) {
      const [column, parent] = relation.split(':');
      if (row[column] !== undefined && row[column] !== null) assert.ok(has(parent, row[column]), 'Fixture references an unowned parent');
    }
    const key = keyFor(table, row);
    const columns = Object.keys(row);
    const keyNames = joins[table] || ['id'];
    const where = keyNames.map((col, i) => qname(col) + '=$' + (i + 1)).join(' AND ');
    assert.equal((await client.query('SELECT 1 FROM ' + tableName(table) + ' WHERE ' + where, key)).rowCount, 0);
    remember(table, key);
    const params = Object.values(row);
    await client.query('INSERT INTO ' + tableName(table) + ' (' + columns.map(qname).join(', ') + ') VALUES (' +
      params.map((_, idx) => '$' + (idx + 1)).join(', ') + ')', params);
    return row;
  }

  async function write(run) {
    const added = {};
    for (const name of tables) added[name] = new Set(ledger[name].keys());
    const value = await db.transaction(run, true);
    for (const name of tables) {
      for (const key of ledger[name].keys()) if (!added[name].has(key)) confirmed[name].add(key);
    }
    committedMutations = true;
    return value;
  }

  async function person(client, role, branchId = null, points = 0) {
    const sdt = '0' + String(randomInt(1000000000, 9999999999));
    return add(client, 'nguoi_dung', { ho_ten: prefix, sdt, mat_khau_hash: 'QA-inactive-credential',
      vai_tro: role, chi_nhanh_id: branchId, diem_tich_luy: points });
  }

  async function lane(client) {
    const name = prefix + (++symbols);
    const branch = await add(client, 'chi_nhanh', { ten: name, dia_chi: 'QA', quan: 'QA',
      sdt: '0900000000', gio_mo: '07:00', gio_dong: '22:00' });
    const manager = await person(client, 'QUAN_LY', branch.id);
    const board = await add(client, 'ban', { chi_nhanh_id: branch.id, ten_ban: 'QA', dang_dung: true });
    const shift = await add(client, 'ca_lam', { chi_nhanh_id: branch.id, nguoi_dung_id: manager.id,
      tien_dau_ca: '20000', mo_luc: '2026-01-01T00:00:00Z', trang_thai: 'DANG_MO' });
    return { branch, manager, board, shift };
  }

  async function voucher(client, location, used = 4) {
    return add(client, 'ma_giam_gia', { ma: prefix + (++symbols), chi_nhanh_id: location.branch.id,
      loai_giam: 'SO_TIEN', gia_tri: '10000', tu_luc: '2000-01-01T00:00:00Z', den_luc: '2100-01-01T00:00:00Z',
      so_luot_toi_da: 20, da_dung: used, dang_bat: true });
  }

  async function catalog(client, location) {
    const name = prefix + (++symbols);
    const group = await add(client, 'nhom_mon', { ten: name });
    const dish = await add(client, 'mon', { nhom_mon_id: group.id, ten: name, dang_ban: true });
    const price = await add(client, 'mon_chi_nhanh', { mon_id: dish.id, chi_nhanh_id: location.branch.id,
      gia_co_ban: '34000' });
    const optGroup = await add(client, 'nhom_tuy_chon', { ten: name, bat_buoc: true, chon_nhieu: false });
    const choice = await add(client, 'tuy_chon', { nhom_tuy_chon_id: optGroup.id, ten: name, phu_thu: '1000' });
    await add(client, 'mon_tuy_chon', { mon_id: dish.id, nhom_tuy_chon_id: optGroup.id });
    const topping = await add(client, 'topping', { ten: name, gia: '1300' });
    await add(client, 'mon_topping', { mon_id: dish.id, topping_id: topping.id });
    return { dish, price, choice, topping };
  }

  async function order(client, location, data = {}) {
    const { owner = null, status = 'CHO_PHA', total = '72600', discount = '0', promo = null,
      method = 'TIEN_MAT', created = '2026-12-13T02:30:00Z', blankOptional = false, id = fresh() } = data;
    return add(client, 'don_hang', {
      id, ma_don: prefix + (++symbols), ma_client: randomUUID(), chi_nhanh_id: location.branch.id,
      ban_id: location.board.id, ca_lam_id: blankOptional ? null : location.shift.id, khach_id: owner?.id ?? null,
      ma_giam_gia_id: promo?.id ?? null, trang_thai: status, tong_tien_hang: total, tien_giam: discount,
      thanh_tien: String(BigInt(total) - BigInt(discount)), phuong_thuc_tt: method, tao_luc: created,
      hoan_tat_luc: status === 'HOAN_TAT' ? created : null, huy_luc: status === 'HUY' ? created : null,
      ly_do_huy: status === 'HUY' ? 'QA seed terminal' : null,
    });
  }

  async function details(client, order, food, label = 'QA snapshot', overrides = {}) {
    const row = await add(client, 'chi_tiet_don', { don_hang_id: order.id, mon_id: food.dish.id, ten_mon: label,
      don_gia: '34000', phu_thu: '2300', so_luong: 2, thanh_tien: '72600', ...overrides });
    for (const [key, value, name, fee] of [
      ['tuy_chon_id', food.choice.id, 'QA option ' + label, '1000'],
      ['topping_id', food.topping.id, 'QA topping ' + label, '1300'],
    ]) {
      await add(client, 'chi_tiet_don_tuy_chon', { chi_tiet_don_id: row.id, [key]: value, ten_snapshot: name, phu_thu_snapshot: fee });
    }
    return row;
  }

  async function baselineRows(client) {
    const orderKeys = [...ledger.don_hang.keys()];
    for (const [uuid, inputs] of attemptedCreates) {
      const { rows } = await client.query(
        'SELECT id::text,chi_nhanh_id::text,ban_id::text,khach_id::text,ca_lam_id::text,ma_giam_gia_id::text ' +
        'FROM don_hang WHERE ma_client=$1::uuid', [uuid]
      );
      assert.ok(rows.length <= 1);
      if (!rows.length) continue;
      const row = rows[0];
      for (const [col,val] of Object.entries(inputs)) assert.equal(row[col], val);
      if (!orderKeys.includes(row.id)) {
        remember('don_hang', [row.id]);
        confirmed.don_hang.add(row.id);
        orderKeys.push(row.id);
      }
    }
    for (const table of ['chi_tiet_don','lich_su_diem','don_hang_log']) {
      const { rows } = await client.query('SELECT id::text FROM ' + tableName(table) +
        ' WHERE don_hang_id=ANY($1::bigint[]) ORDER BY id', [orderKeys]);
      for (const row of rows) {
        if (!has(table, row.id)) {
          remember(table, [row.id]);
          confirmed[table].add(row.id);
        }
      }
    }
    const { rows: choices } = await client.query(
      'SELECT id::text FROM chi_tiet_don_tuy_chon WHERE chi_tiet_don_id=ANY($1::bigint[]) ORDER BY id',
      [[...ledger.chi_tiet_don.keys()]]
    );
    for (const row of choices) if (!has('chi_tiet_don_tuy_chon', row.id)) {
      remember('chi_tiet_don_tuy_chon', [row.id]);
      confirmed.chi_tiet_don_tuy_chon.add(row.id);
    }
  }

  async function planHttpCreate(uuid, expected) {
    for (const [col,parent] of owners.don_hang.map(field => field.split(':'))) {
      if (expected[col] !== null) assert.ok(has(parent, expected[col]));
    }
    assert.ok(!attemptedCreates.has(uuid));
    assert.equal((await db.observer.query('SELECT 1 FROM don_hang WHERE ma_client=$1::uuid', [uuid])).rowCount, 0);
    attemptedCreates.set(uuid, expected);
    evidence({ type: 'create-plan', caseId, capabilitySha256: digest(uuid), references: expected });
  }

  async function verifyReferences(client) {
    for (const child of tables) {
      for (const relation of owners[child]) {
        const [column,parent] = relation.split(':');
        const parentIds = [...ledger[parent].keys()];
        if (!parentIds.length) continue;
        const childKeys = joins[child] || ['id'];
        const { rows } = await client.query(
          'SELECT ' + childKeys.map(k => qname(k) + '::text').join(',') + ' FROM ' +
          tableName(child) + ' WHERE ' + qname(column) + '=ANY($1::bigint[])', [parentIds]
        );
        assert.ok(rows.every(r => ledger[child].has(keyFor(child, r).join(':'))), 'External FK reference to fixture');
      }
    }
  }

  const reconciliation = {
    created(table, key) {
      assert.ok(writable.includes(table));
      assert.equal(key.length, (joins[table] || ['id']).length);
      assert.ok(key.every(id => typeof id === 'string' && /^[1-9]\d*$/.test(id)));
      if (!ledger[table].has(key.join(':'))) remember(table, key);
      confirmed[table].add(key.join(':'));
    },
    deleted(table, key) {
      assert.ok(confirmed[table].delete(key.join(':')), 'Deleted row was outside fixture ledger');
    },
  };

  async function cleanup(reconcile) {
    if (!committedMutations && attemptedCreates.size === 0 && !reconcile) {
      assert.deepEqual(await snapshot(db.observer), db.initial);
      return;
    }
    const counts = await db.transaction(async client => {
      if (reconcile) await reconcile(client, reconciliation);
      await baselineRows(client);
      await verifyReferences(client);
      const counts = {};
      for (const name of [...writable].reverse()) {
        const keys = [...ledger[name].values()];
        if (!keys.length) continue;
        const keyNames = joins[name] || ['id'];
        for (const key of keys) {
          const predicate = keyNames.map((field, i) => qname(field) + '=$' + (i + 1)).join(' AND ');
          const expected = confirmed[name].has(key.join(':')) ? 1 : 0;
          assert.equal((await client.query('SELECT 1 FROM ' + tableName(name) + ' WHERE ' + predicate, key)).rowCount,
            expected, 'Fixture ledger does not match the committed rows');
          if (!expected) continue;
          const deleted = (await client.query('DELETE FROM ' + tableName(name) + ' WHERE ' + predicate, key)).rowCount;
          assert.equal(deleted, expected, 'Fixture DELETE count did not match PK check');
          counts[name] = (counts[name] || 0) + deleted;
        }
      }
      assert.deepEqual(await snapshot(client, true), db.initial, 'Tester pre-COMMIT snapshot mismatch');
      await db.knownSessions({ only: [db.observer, db.tester] });
      return counts;
    }, true);
    assert.deepEqual(await snapshot(db.observer), db.initial, 'Observer post-COMMIT snapshot mismatch');
    evidence({ type: 'cleanup', caseId, counts, beforeCommit: BASELINE, afterCommit: BASELINE, fixtureRemaining: 0 });
  }

  return { write, add, lane, catalog, person, order, details, voucher, planHttpCreate, cleanup };
}

module.exports = {
  FLAG, CATALOG_FLAG, ORDER_LIST_FLAG, CUSTOMER_FLAG, CUSTOMER_POINTS_FLAG, BASELINE,
  maxPoint, checkEnabled, snapshot, startDatabase, createHttp, fixture,
};
