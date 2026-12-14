const assert = require('node:assert/strict');
const { AsyncLocalStorage } = require('node:async_hooks');
const { createHash, randomBytes, randomInt, randomUUID } = require('node:crypto');
const { createServer } = require('node:http');
const { setTimeout: delay } = require('node:timers/promises');
const jwt = require('jsonwebtoken');
const testDatabase = require('./testDatabase');
const { caiDatDbKiemThu } = require('./integrationDatabase');
const AppError = require('../../src/utils/AppError');

const connect = testDatabase.ketNoiCSDLKiemThu;
const sessions = new Map();
const maintenanceEvents = [];
const SESSION_EXIT_LIMIT_MS = 10000;
const TABLES = [
  'chi_nhanh', 'nguoi_dung', 'ban', 'ca_lam', 'ma_giam_gia', 'nhom_mon', 'mon', 'mon_chi_nhanh',
  'nhom_tuy_chon', 'tuy_chon', 'mon_tuy_chon', 'topping', 'mon_topping', 'don_hang', 'chi_tiet_don',
  'chi_tiet_don_tuy_chon', 'danh_gia', 'lich_su_diem', 'don_hang_log',
];
const ORDER_SEQUENCE_READS = new Set([
  'SELECT last_value, is_called FROM seq_ma_don',
  "SELECT 'HD' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh','YYMMDD') || " +
    "lpad((last_value + CASE WHEN is_called THEN 1 ELSE 0 END)::text,4,'0') AS code FROM seq_ma_don",
]);
let opening = 0;
const SQL = {
  header: /^INSERT INTO don_hang /,
  detail: /^INSERT INTO chi_tiet_don /,
  option: /^INSERT INTO chi_tiet_don_tuy_chon \(chi_tiet_don_id, tuy_chon_id,/,
  topping: /^INSERT INTO chi_tiet_don_tuy_chon \(chi_tiet_don_id, topping_id,/,
  log: /^INSERT INTO don_hang_log /,
  voucherUse: /^UPDATE ma_giam_gia SET da_dung = da_dung \+ 1/,
  voucherRead: /FROM ma_giam_gia WHERE ma = \$1$/,
  voucherLock: /^SELECT da_dung FROM ma_giam_gia WHERE id = \$1 FOR UPDATE$/,
  openShift: /FROM ca_lam WHERE chi_nhanh_id = \$1 .* FOR UPDATE$/,
  closeShift: /FROM ca_lam WHERE id = \$1 FOR UPDATE$/,
  shiftUpdate: /^UPDATE ca_lam /,
  replay: /WHERE d.ma_client = \$1$/,
};
const FAULT = () => new AppError(500, 'INTERNAL', 'QA fault');

function invariant(ok, phase, name, observed = {}) {
  if (ok) return;
  const diagnostic = { phase, invariant: name, ...observed };
  throw Object.assign(new Error(JSON.stringify(diagnostic)), { diagnostic });
}

function count(actual, expected, phase, name, table) {
  invariant(actual === expected, phase, name, { table, expected, actual });
}

async function openClient() {
  opening += 1;
  let client;
  try {
    client = await connect();
    const { rows: [identity] } = await client.query(`
      SELECT pid, extract(epoch FROM backend_start)::text AS started, backend_type
        FROM pg_stat_activity WHERE pid=pg_backend_pid()
    `);
    invariant(identity?.pid === client.processID && typeof identity.started === 'string' &&
      identity.backend_type === 'client backend',
      'session-open', 'postgres-backend-identity');
    const key = sessionKey(identity);
    const entry = { ...identity, phase: 'open' };
    sessions.set(key, entry);
    const end = client.end.bind(client);
    client.end = async () => {
      await end();
      entry.phase = 'client-ended';
    };
    return client;
  } catch (error) {
    if (client) await client.end();
    throw error;
  } finally {
    opening -= 1;
  }
}

function sessionKey({ pid, started }) {
  return pid + ':' + started;
}

async function otherSessions(client) {
  const observe = testDatabase.voiQuanSat || ((read) => read(client));
  return observe(async (reader) => {
    await reader.query('SELECT pg_stat_clear_snapshot()');
    return (await reader.query(`
      SELECT pid, extract(epoch FROM backend_start)::text AS started, backend_type,
             state, wait_event_type, wait_event, xact_start::text AS xact_start
        FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND pid<>$1
    `, [client.processID])).rows;
  });
}

function classifyBackend(row, ledger) {
  if (row.backend_type === 'autovacuum worker') return 'autovacuum-worker';
  if (!row.backend_type) return 'unclassified-backend';
  if (row.backend_type !== 'client backend') return 'other-backend';
  if (/^idle in transaction/.test(row.state || '')) return 'idle-in-transaction';
  if (!Number.isInteger(row.pid) || typeof row.started !== 'string') return 'unclassified-backend';
  const owned = ledger.get(sessionKey(row));
  if (!owned) {
    return Array.from(ledger.values()).some(({ pid }) => pid === row.pid) ? 'identity-mismatch' : 'unknown-client';
  }
  if (owned.phase !== 'client-ended') return 'owned-active-client';
  if (!['idle', 'active', 'fastpath function call'].includes(row.state) || row.xact_start === undefined) {
    return 'unclassified-backend';
  }
  if (row.xact_start !== null) return 'owned-client-with-transaction';
  return 'owned-ended-client';
}

function describeBackend(row, classification) {
  return { classification, pid: row.pid, backend_start_epoch: row.started, backend_type: row.backend_type,
    state: row.state, wait_event_type: row.wait_event_type, wait_event: row.wait_event, xact_start: row.xact_start };
}

function takeMaintenanceEvents() {
  return maintenanceEvents.splice(0);
}

async function waitForSessionExit(client, phase, { limitMs = SESSION_EXIT_LIMIT_MS, ledger = sessions } = {}) {
  const deadline = performance.now() + Math.min(limitMs, SESSION_EXIT_LIMIT_MS);
  const closing = new Set();
  const maintenance = new Map();
  for (;;) {
    const rows = await otherSessions(client);
    const observed = new Set(rows.map(sessionKey));
    const backends = rows.map((row) => describeBackend(row, classifyBackend(row, ledger)));
    const checkedAt = performance.now();
    for (const [key, entry] of maintenance) {
      if (entry.goneAt === undefined && !observed.has(key)) entry.goneAt = checkedAt;
    }
    const blockers = backends.filter(({ classification }) =>
      classification !== 'autovacuum-worker' && classification !== 'owned-ended-client');
    const evidence = { expected_other_sessions: 0, actual_other_sessions: rows.length, backends };
    invariant(!blockers.length, phase, 'only-owned-ended-clients-and-autovacuum-workers-may-be-awaited', evidence);
    for (const [key, entry] of ledger) {
      if (entry.phase === 'client-ended' && !observed.has(key)) ledger.delete(key);
    }
    invariant(checkedAt < deadline, phase, 'postgres-backend-exit-deadline', evidence);
    if (!rows.length) {
      for (const { seenAt, goneAt, backend } of maintenance.values()) {
        maintenanceEvents.push({ phase, backend, policy: 'wait-for-worker-exit',
          wait_ms: Math.round(goneAt - seenAt), result: 'exited', other_sessions: 0 });
      }
      return closing.size;
    }
    for (const [index, row] of rows.entries()) {
      const key = sessionKey(row);
      const backend = backends[index];
      if (backend.classification === 'owned-ended-client') closing.add(key);
      else if (!maintenance.has(key)) maintenance.set(key, { backend, seenAt: checkedAt });
    }
    await delay(Math.min(15, Math.max(0, deadline - checkedAt)));
  }
}

async function useClient(run) {
  const client = await openClient();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

function query(sql, params = []) {
  if (testDatabase.voiQuanSat && ORDER_SEQUENCE_READS.has(sql.trim().replace(/\s+/g, ' '))) {
    return testDatabase.voiQuanSat((observer) => observer.query(sql, params));
  }
  return useClient((client) => client.query(sql, params));
}

async function inTransaction(run, before) {
  return useClient(async (client) => {
    const sql = client.query.bind(client);
    const preparation = await before?.(client);
    await sql('BEGIN');
    let result;
    try {
      result = await run(sql, preparation, client);
    } catch (error) {
      try {
        await sql('ROLLBACK');
      } catch (rollbackError) {
        const combined = new AggregateError([error, rollbackError], 'Fixture operation and rollback failed');
        combined.diagnostic = { phase: 'fixture-rollback', invariant: 'rollback-outcome-unverified',
          original: error.diagnostic || { code: error.code || error.name },
          code: rollbackError.code || rollbackError.name };
        throw combined;
      }
      throw error;
    }
    try {
      await sql('COMMIT');
    } catch (error) {
      invariant(false, 'fixture-commit', 'commit-outcome-unverified', { code: error.code || error.name });
    }
    return result;
  });
}

const one = async (sql, params) => (await query(sql, params)).rows[0];
const compact = (sql) => sql.trim().replace(/\s+/g, ' ');

async function snapshotTables(sql) {
  await sql("SET LOCAL TIME ZONE 'UTC'");
  const tables = {};
  for (const table of TABLES) {
    const { rows } = await sql(
      'SELECT to_jsonb(t)::text AS data FROM ' + table + ' t ORDER BY (to_jsonb(t)::text) COLLATE "C"'
    );
    const hash = createHash('sha256');
    for (const { data } of rows) hash.update(data).update('\n');
    tables[table] = { count: rows.length, sha256: hash.digest('hex') };
  }
  return tables;
}

function assertSnapshot(actual, expected, phase = 'snapshot') {
  const changes = TABLES.filter((table) => actual[table]?.count !== expected?.[table]?.count ||
    actual[table]?.sha256 !== expected?.[table]?.sha256)
    .map((table) => ({ table, expected: expected?.[table], actual: actual[table] }));
  invariant(Object.keys(actual).length === TABLES.length && Object.keys(expected || {}).length === TABLES.length &&
    !changes.length, phase, 'all-table-counts-and-hashes-match', { actual_tables: Object.keys(actual).length, changes });
}

function snapshot(phase = 'snapshot-session-check') {
  return useClient(async (client) => {
    await waitForSessionExit(client, phase);
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const tables = await snapshotTables(client.query.bind(client));
    await client.query('ROLLBACK');
    await waitForSessionExit(client, phase + '-after-read');
    return tables;
  });
}

async function preflight() {
  const info = await useClient(async (client) => {
    await waitForSessionExit(client, 'preflight-session-check');
    return (await client.query(`
    SELECT current_database() AS db, current_user AS username, session_user AS session_user,
           host(inet_server_addr()) AS host, inet_server_port() AS port,
           current_setting('server_version_num') AS version,
           (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) AS superuser,
           (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS ssl,
           (SELECT count(*)::int FROM pg_tables WHERE schemaname='public') AS tables
    `)).rows[0];
  });
  assert.match(info.version, /^15[0-9]{4}$/);
  const environment = testDatabase.moiTruong || { db: 'nhom36_test', usr: 'nhom36_tester', port: 5432 };
  assert.deepEqual({ ...info, version: undefined }, {
    db: environment.db, username: environment.usr, session_user: environment.usr,
    host: '127.0.0.1', port: environment.port, ssl: false, superuser: false,
    tables: 19, version: undefined,
  });
  const constraints = await query(`
    SELECT conname AS name, pg_get_constraintdef(oid) AS definition
      FROM pg_constraint WHERE connamespace = 'public'::regnamespace
    UNION ALL SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public'
      AND indexname IN ('ux_ca_lam_mo_theo_chi_nhanh', 'ux_ca_lam_mo_theo_nguoi_dung',
                        'ux_ctdtc_tuy_chon', 'ux_ctdtc_topping')
  `);
  const definitions = new Map(constraints.rows.map(({ name, definition }) => [name, definition]));
  const required = {
    uq_don_hang_ma_client: /^UNIQUE \(ma_client\)$/,
    uq_don_hang_ma_don: /^UNIQUE \(ma_don\)$/,
    ux_ca_lam_mo_theo_chi_nhanh: /UNIQUE INDEX .*\(chi_nhanh_id\) WHERE .*DANG_MO/,
    ux_ca_lam_mo_theo_nguoi_dung: /UNIQUE INDEX .*\(nguoi_dung_id\) WHERE .*DANG_MO/,
    ux_ctdtc_tuy_chon: /UNIQUE INDEX .*\(chi_tiet_don_id, tuy_chon_id\) WHERE .*IS NOT NULL/,
    ux_ctdtc_topping: /UNIQUE INDEX .*\(chi_tiet_don_id, topping_id\) WHERE .*IS NOT NULL/,
    ck_ctdtc_xor: /CHECK .*tuy_chon_id.*topping_id/,
    ck_ctdtc_phu_thu: /CHECK .*phu_thu_snapshot/,
    ck_chi_tiet_don_thanh_tien: /CHECK .*thanh_tien.*don_gia.*phu_thu.*so_luong/,
    ck_don_hang_tien: /CHECK .*thanh_tien.*tong_tien_hang.*tien_giam/,
    ck_ma_giam_gia_loai: /CHECK .*loai_giam.*PHAN_TRAM.*SO_TIEN/,
    ck_ma_giam_gia_gia_tri: /CHECK .*gia_tri.*100/,
    ck_ma_giam_gia_thoi_gian: /CHECK .*den_luc > tu_luc/,
    ck_ma_giam_gia_luot: /CHECK .*da_dung <= so_luot_toi_da/,
    ck_ma_giam_gia_don_toi_thieu: /CHECK .*don_toi_thieu/,
    ck_ma_giam_gia_giam_toi_da: /CHECK .*giam_toi_da/,
  };
  for (const [name, pattern] of Object.entries(required)) {
    assert.match(definitions.get(name) || '', pattern, name);
  }
  const sequence = await one('SELECT last_value, is_called FROM seq_ma_don');
  assert.ok(Number(sequence.last_value) <= 9800, 'Sequence space for the order QA run');
  await useClient((client) => waitForSessionExit(client, 'preflight-final-session-check'));
  return { ...info, other_sessions: 0, sequence };
}

function relay() {
  let release;
  const promise = new Promise((resolve) => { release = resolve; });
  return { promise, release };
}

async function until(lookup, message, ms = 3500) {
  const deadline = Date.now() + ms;
  do {
    const found = await lookup();
    if (found) return found;
    await delay(15);
  } while (Date.now() < deadline);
  assert.fail(message);
}

async function createHttp() {
  const scope = new AsyncLocalStorage();
  const requests = new Map();
  const active = new Set();
  const pending = new Set();
  const serverRequests = new Set();
  const gates = new Set();
  let lateConnections = 0;
  const secret = randomBytes(48).toString('hex');
  const previousSecret = process.env.JWT_SECRET;
  const previousError = console.error;
  const asyncPath = require.resolve('../../src/utils/asyncHandler');
  const asyncHandler = require(asyncPath);
  process.env.JWT_SECRET = secret;
  // Query traces preserve SQLSTATE and constraint names. App stack logging can include row values.
  console.error = () => {};
  testDatabase.ketNoiCSDLKiemThu = async () => {
    const context = scope.getStore();
    if (!serverRequests.has(context)) {
      lateConnections += 1;
      invariant(false, 'http-lifecycle', 'database-access-requires-an-active-server-request');
    }
    const client = await openClient();
    active.add(client);
    const end = client.end.bind(client);
    client.end = async () => {
      try {
        await end();
      } finally {
        active.delete(client);
      }
    };
    const raw = client.query.bind(client);
    client.query = async (sql, params) => {
      const event = { sql: compact(sql), pid: client.processID };
      context.trace.push(event);
      try {
        await context.hook?.('before', event, raw);
        const result = await raw(sql, params);
        event.rows = result.rowCount;
        event.command = result.command;
        await context.hook?.('after', event, raw);
        return result;
      } catch (error) {
        event.error = error.code;
        event.constraint = error.constraint;
        throw error;
      }
    };
    return client;
  };

  function settleRequest(context) {
    if (context.ended && context.transportFinished && context.handlers === 0) serverRequests.delete(context);
  }

  // Express 4 does not return the handler promise from app(req, res). Keep it in the
  // fixture scope, including handlers that finish after the HTTP client aborts.
  function track(handler) {
    return async function tracked(req, res, next) {
      const context = scope.getStore();
      invariant(serverRequests.has(context), 'http-lifecycle', 'tracked-handler-requires-an-active-server-request');
      context.handlers += 1;
      try {
        return await handler.call(this, req, res, next);
      } finally {
        context.handlers -= 1;
        settleRequest(context);
      }
    };
  }

  let server;
  let auth;
  let previousAuth;
  const restore = () => {
    testDatabase.ketNoiCSDLKiemThu = connect;
    require.cache[asyncPath].exports = asyncHandler;
    if (previousAuth) Object.assign(auth, previousAuth);
    console.error = previousError;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  };
  try {
    caiDatDbKiemThu();
    require.cache[asyncPath].exports = (handler) => asyncHandler(track(handler));
    auth = require('../../src/middleware/auth');
    previousAuth = { xacThuc: auth.xacThuc, xacThucTuyChon: auth.xacThucTuyChon };
    for (const name of Object.keys(previousAuth)) auth[name] = track(previousAuth[name]);
    const app = require('../../src/app');
    server = createServer((req, res) => {
      const context = requests.get(req.headers['x-n36-qa']);
      if (!context || req.url !== context.path || req.method !== context.method) {
        res.writeHead(404).end();
        return;
      }
      serverRequests.add(context);
      const end = res.end.bind(res);
      res.end = (...args) => {
        context.ended = true;
        try {
          return end(...args);
        } finally {
          settleRequest(context);
        }
      };
      function transportFinished() {
        context.transportFinished = true;
        settleRequest(context);
      }
      res.once('finish', transportFinished);
      res.once('close', transportFinished);
      scope.run(context, () => app(req, res));
    });
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
  } catch (error) {
    restore();
    throw error;
  }

  function call(method, path, body, options = {}) {
    const key = randomBytes(16).toString('hex');
    const controller = new AbortController();
    const context = { method, path, hook: options.hook, trace: [], handlers: 0, ended: false, transportFinished: false };
    requests.set(key, context);
    const headers = { 'x-n36-qa': key, 'content-type': 'application/json' };
    if (options.token) headers.authorization = 'Bearer ' + options.token;
    const promise = fetch('http://127.0.0.1:' + server.address().port + path, {
      method, headers, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]),
      body: options.raw ? body : JSON.stringify(body),
    }).then(async (response) => ({ status: response.status, body: await response.json() }));
    pending.add(promise);
    const settled = () => {
      pending.delete(promise);
      requests.delete(key);
    };
    promise.then(settled, settled);
    return { ...context, promise, abort: () => controller.abort() };
  }

  function gate(pattern, { phase = 'after', fail = false } = {}) {
    // A test can release a gate even when an assertion fails before it is reached.
    const latch = relay();
    const state = { event: null, release: latch.release };
    gates.add(state);
    state.hook = async (stage, event) => {
      if (state.event || stage !== phase || !pattern.test(event.sql)) return;
      if (stage === 'after' && event.rows !== null) assert.ok(event.rows > 0);
      state.event = event;
      await latch.promise;
      if (fail) throw FAULT();
    };
    state.reached = () => until(() => state.event, 'HTTP transaction did not reach its SQL gate');
    return state;
  }

  async function observe(waiter, holder, pattern) {
    const read = testDatabase.voiQuanSat || useClient;
    return read((client) => until(async () => {
      const event = waiter.trace.find(({ sql }) => pattern.test(sql));
      if (!event) return undefined;
      const { rows } = await client.query(`
        SELECT pid, extract(epoch FROM backend_start)::text AS started, backend_type,
               wait_event_type, wait_event, query, pg_blocking_pids(pid) AS blocking
          FROM pg_stat_activity WHERE pid IN ($1, $2)
      `, [event.pid, holder.pid]);
      const row = rows.find(({ pid }) => pid === event.pid);
      const blockingSession = rows.find(({ pid }) => pid === holder.pid);
      if (row?.wait_event_type !== 'Lock' || !row.blocking.includes(holder.pid)) return undefined;
      invariant(blockingSession?.backend_type === 'client backend' && row.backend_type === 'client backend' &&
        sessions.get(sessionKey(blockingSession))?.phase === 'open' && sessions.get(sessionKey(row))?.phase === 'open',
      'lock-observer', 'blocker-and-waiter-owned-by-harness');
      assert.notEqual(row.pid, holder.pid);
      assert.match(compact(row.query), pattern);
      return { holder: holder.pid, waiter: row.pid, type: row.wait_event_type,
        event: row.wait_event, sql: compact(row.query) };
    }, 'PostgreSQL did not observe the expected waiter and blocker'));
  }

  async function drain() {
    gates.forEach((gate) => gate.release());
    await Promise.allSettled([...pending]);
    const deadline = Date.now() + 6000;
    while (serverRequests.size || opening || active.size) {
      invariant(Date.now() < deadline, 'drain', 'server-requests-and-clients-finished', {
        server_requests: serverRequests.size, connecting: opening, active: active.size,
      });
      await delay(15);
    }
    count(lateConnections, 0, 'drain', 'late-database-connections');
    const waited = await useClient((client) => waitForSessionExit(client, 'drain-session-check'));
    gates.clear();
    return waited;
  }

  async function close() {
    try {
      await drain();
    } finally {
      try {
        const done = new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
        server.closeAllConnections();
        await done;
      } finally {
        restore();
      }
    }
  }
  const token = (id, options = {}) => jwt.sign({ sub: id }, secret, { expiresIn: '10m', ...options });
  return { call, gate, observe, close, drain, token };
}

// Fixed identifiers for fixture ownership and SQL mutations, never read from an HTTP request.
const fixtureColumns = {
  chi_nhanh: ['ten', 'dia_chi', 'quan', 'dang_hoat_dong'],
  nguoi_dung: ['ho_ten', 'sdt', 'mat_khau_hash', 'vai_tro', 'chi_nhanh_id', 'bi_khoa'],
  ban: ['ten_ban', 'chi_nhanh_id', 'dang_dung'],
  ca_lam: ['chi_nhanh_id', 'nguoi_dung_id', 'tien_dau_ca', 'trang_thai', 'dong_luc'],
  nhom_mon: ['ten'],
  mon: ['nhom_mon_id', 'ten', 'dang_ban'],
  mon_chi_nhanh: ['mon_id', 'chi_nhanh_id', 'gia_co_ban', 'het_hang'],
  nhom_tuy_chon: ['ten', 'bat_buoc', 'chon_nhieu'],
  tuy_chon: ['nhom_tuy_chon_id', 'ten', 'phu_thu', 'dang_dung'],
  mon_tuy_chon: ['mon_id', 'nhom_tuy_chon_id'],
  topping: ['ten', 'gia', 'dang_dung'],
  mon_topping: ['mon_id', 'topping_id'],
  ma_giam_gia: ['ma', 'loai_giam', 'gia_tri', 'don_toi_thieu', 'giam_toi_da', 'tu_luc', 'den_luc',
    'so_luot_toi_da', 'da_dung', 'chi_nhanh_id', 'dang_bat'],
};
const noId = new Set(['mon_chi_nhanh', 'mon_tuy_chon', 'mon_topping']);
const dateRange = { tu_luc: '2000-01-01T00:00:00.000Z', den_luc: '2100-01-01T00:00:00.000Z' };
const voucherDefaults = {
  loai_giam: 'PHAN_TRAM', gia_tri: 15, don_toi_thieu: 0, giam_toi_da: null,
  ...dateRange, so_luot_toi_da: 10, chi_nhanh_id: null,
};

function fields(table, values) {
  const keys = Object.keys(values);
  assert.ok(Object.hasOwn(fixtureColumns, table));
  assert.ok(keys.length && keys.every((key) => fixtureColumns[table].includes(key)));
  return keys;
}

async function createFixture() {
  const marker = 'N36Q' + randomBytes(5).toString('hex');
  const owned = new Map();
  const uuids = new Set();
  const idOf = (table, id) => owned.get(table)?.some((row) => row.id === Number(id)) || false;
  let voucherSuffix = 0;

  async function add(sql, table, values, by = {}) {
    const keys = fields(table, values);
    const { rows } = await sql(`INSERT INTO ${table} (${keys.join(', ')})
      VALUES (${keys.map((_, i) => '$' + (i + 1)).join(', ')}) RETURNING ${noId.has(table) ? '1' : 'id'}`,
    Object.values(values));
    if (noId.has(table)) return undefined;
    const id = Number(rows[0].id);
    assert.ok(Number.isSafeInteger(id) && id > 0);
    if (!owned.has(table)) owned.set(table, []);
    owned.get(table).push({ id, by });
    return id;
  }

  async function addVoucher(sql, overrides) {
    if (overrides.chi_nhanh_id != null) assert.ok(idOf('chi_nhanh', overrides.chi_nhanh_id));
    const ma = marker + (voucherSuffix++).toString(16);
    const id = await add(sql, 'ma_giam_gia', { ...voucherDefaults, ...overrides, ma }, { ma });
    return { id, ma };
  }

  const fixture = await inTransaction(async (sql) => {
    function named(table, column, suffix, values = {}, by = {}) {
      const name = marker + '-' + suffix;
      return add(sql, table, { ...values, [column]: name }, { ...by, [column]: name });
    }
    function user(suffix, role, branch = null, locked = false) {
      return named('nguoi_dung', 'ho_ten', suffix, {
        sdt: '0' + randomInt(1000000000, 9999999999), mat_khau_hash: 'qa fixture',
        vai_tro: role, chi_nhanh_id: branch, bi_khoa: locked,
      }, { chi_nhanh_id: branch, vai_tro: role });
    }
    const sites = [];
    for (const suffix of ['A', 'B']) {
      const branch = await named('chi_nhanh', 'ten', suffix, { dia_chi: marker, quan: marker });
      const manager = await user('manager-' + suffix, 'QUAN_LY', branch);
      const board = await named('ban', 'ten_ban', suffix, { chi_nhanh_id: branch }, { chi_nhanh_id: branch });
      const spare = await named('ban', 'ten_ban', 'spare-' + suffix, { chi_nhanh_id: branch }, { chi_nhanh_id: branch });
      const shift = await add(sql, 'ca_lam', { chi_nhanh_id: branch, nguoi_dung_id: manager, tien_dau_ca: 20000 },
        { chi_nhanh_id: branch, nguoi_dung_id: manager });
      sites.push({ branch, board, spare, shift, manager });
    }
    const owner = await user('owner', 'CHU_CHUOI');
    const customers = [await user('customer-A', 'KHACH'), await user('customer-B', 'KHACH'), await user('locked', 'KHACH', null, true)];
    const list = await named('nhom_mon', 'ten', 'menu');
    const dish = await named('mon', 'ten', 'dish', { nhom_mon_id: list }, { nhom_mon_id: list });
    const zero = await named('mon', 'ten', 'zero', { nhom_mon_id: list }, { nhom_mon_id: list });
    const unavailable = await named('mon', 'ten', 'unavailable', { nhom_mon_id: list }, { nhom_mon_id: list });
    for (const [i, site] of sites.entries()) {
      await add(sql, 'mon_chi_nhanh', { mon_id: dish, chi_nhanh_id: site.branch, gia_co_ban: [29000, 41000][i] });
      await add(sql, 'mon_chi_nhanh', { mon_id: zero, chi_nhanh_id: site.branch, gia_co_ban: 0 });
    }
    const group = await named('nhom_tuy_chon', 'ten', 'options', { bat_buoc: false, chon_nhieu: true });
    const other = await named('nhom_tuy_chon', 'ten', 'other');
    const options = [];
    for (const [index, price] of [6000, 1700, 5000, 2500].entries()) {
      const groupId = index === 3 ? other : group;
      options.push(await named('tuy_chon', 'ten', 'option-' + index,
        { nhom_tuy_chon_id: groupId, phu_thu: price, dang_dung: index !== 2 }, { nhom_tuy_chon_id: groupId }));
    }
    const toppings = [];
    for (const [index, price] of [1300, 3400, 1000, 2000].entries()) {
      toppings.push(await named('topping', 'ten', 'topping-' + index, { gia: price, dang_dung: index !== 2 }));
    }
    for (const mon_id of [dish, zero]) {
      await add(sql, 'mon_tuy_chon', { mon_id, nhom_tuy_chon_id: group });
      for (const topping_id of toppings.slice(0, 3)) await add(sql, 'mon_topping', { mon_id, topping_id });
    }
    const voucher = await addVoucher(sql, {});
    const localVoucher = await addVoucher(sql, { chi_nhanh_id: sites[0].branch, loai_giam: 'SO_TIEN', gia_tri: 6500 });
    return { sites, owner, customers, dish, zero, unavailable, group, options, toppings, voucher, localVoucher };
  });

  function uuid() {
    const value = randomUUID();
    uuids.add(value);
    return value;
  }

  function change(table, id, values) {
    assert.ok(idOf(table, id), 'Only change rows registered to this fixture');
    const keys = fields(table, values);
    return inTransaction(async (sql) => {
      const { rowCount } = await sql(`UPDATE ${table} SET ${keys.map((key, i) => key + ' = $' + (i + 2)).join(', ')}
        WHERE id = $1`, [id, ...Object.values(values)]);
      assert.equal(rowCount, 1);
      const row = owned.get(table).find((entry) => entry.id === id);
      for (const key of keys) if (Object.hasOwn(row.by, key)) row.by[key] = values[key];
    });
  }

  async function dropVoucher(id) {
    const row = owned.get('ma_giam_gia').find((entry) => entry.id === id);
    assert.ok(row);
    await inTransaction(async (sql) => {
      const { rows } = await sql('SELECT ma_client, chi_nhanh_id, ban_id FROM don_hang WHERE ma_giam_gia_id=$1', [id]);
      for (const order of rows) {
        assert.ok(uuids.has(order.ma_client) && idOf('chi_nhanh', order.chi_nhanh_id) && idOf('ban', order.ban_id));
      }
      const { rowCount } = await sql('DELETE FROM ma_giam_gia WHERE id = $1 AND ma = $2', [id, row.by.ma]);
      assert.equal(rowCount, 1);
    });
    row.deleted = true;
  }

  async function price(dish, branch, amount, soldOut = false) {
    assert.ok(idOf('mon', dish) && idOf('chi_nhanh', branch));
    const { rowCount } = await query('UPDATE mon_chi_nhanh SET gia_co_ban=$3, het_hang=$4 WHERE mon_id=$1 AND chi_nhanh_id=$2',
      [dish, branch, amount, soldOut]);
    assert.equal(rowCount, 1);
  }

  async function voucherTime(id, instant, start, end) {
    assert.ok(idOf('ma_giam_gia', id));
    const { rowCount } = await query(`
      UPDATE ma_giam_gia SET tu_luc=$2::timestamptz + $3::int * interval '1 microsecond',
                            den_luc=$2::timestamptz + $4::int * interval '1 microsecond' WHERE id=$1
    `, [id, instant, start, end]);
    assert.equal(rowCount, 1);
  }

  async function cleanup(baseline) {
    return inTransaction(async (sql, waited, client) => {
      const atStart = await waitForSessionExit(client, 'cleanup-transaction-session-check');
      for (const [table, rows] of owned) {
        for (const { id, by, deleted } of rows) {
          const keys = fields(table, by);
          const { rowCount } = await sql(`SELECT id FROM ${table} WHERE id = $1
            AND ${keys.map((key, i) => key + ' IS NOT DISTINCT FROM $' + (i + 2)).join(' AND ')} FOR UPDATE`,
          [id, ...Object.values(by)]);
          count(rowCount, deleted ? 0 : 1, 'cleanup-ownership', 'locked-rows-match-ledger', table);
        }
      }
      const orders = (await sql(`
        SELECT id, ma_client, chi_nhanh_id, ban_id, ca_lam_id, khach_id, ma_giam_gia_id
          FROM don_hang WHERE ma_client = ANY($1::uuid[]) FOR UPDATE
      `, [[...uuids]])).rows;
      for (const order of orders) {
        invariant(uuids.has(order.ma_client), 'cleanup-ownership', 'order-uuid-registered', { table: 'don_hang' });
        invariant(idOf('chi_nhanh', order.chi_nhanh_id) && idOf('ban', order.ban_id),
          'cleanup-ownership', 'order-branch-and-table-owned', { table: 'don_hang' });
        for (const [column, table] of [['ca_lam_id', 'ca_lam'], ['khach_id', 'nguoi_dung'], ['ma_giam_gia_id', 'ma_giam_gia']]) {
          invariant(order[column] === null || idOf(table, order[column]), 'cleanup-ownership',
            'order-foreign-key-owned', { table: 'don_hang', column });
        }
        const details = await sql(`
          SELECT c.mon_id, l.tuy_chon_id, l.topping_id
            FROM chi_tiet_don c LEFT JOIN chi_tiet_don_tuy_chon l ON l.chi_tiet_don_id = c.id
           WHERE c.don_hang_id = $1
        `, [order.id]);
        for (const detail of details.rows) {
          invariant(idOf('mon', detail.mon_id) && (detail.tuy_chon_id === null || idOf('tuy_chon', detail.tuy_chon_id)) &&
            (detail.topping_id === null || idOf('topping', detail.topping_id)), 'cleanup-ownership',
          'detail-and-snapshot-foreign-keys-owned', { table: 'chi_tiet_don' });
        }
      }
      const orderIds = orders.map((row) => row.id);
      const ids = (table) => (owned.get(table) || []).map(({ id }) => id);
      const { rowCount: foreign } = await sql(`
        SELECT id FROM don_hang WHERE (ma_client IS NULL OR NOT (ma_client = ANY($1::uuid[])))
          AND (chi_nhanh_id = ANY($2::bigint[]) OR ban_id = ANY($3::bigint[])
               OR ca_lam_id = ANY($4::bigint[]) OR khach_id = ANY($5::bigint[])
               OR ma_giam_gia_id = ANY($6::bigint[]))
      `, [[...uuids], ids('chi_nhanh'), ids('ban'), ids('ca_lam'), ids('nguoi_dung'), ids('ma_giam_gia')]);
      count(foreign, 0, 'cleanup-ownership', 'unregistered-orders-referencing-fixtures', 'don_hang');
      const { rows: [references] } = await sql(`
        SELECT count(*)::int AS unexpected FROM (
          SELECT 1 FROM mon_chi_nhanh WHERE (mon_id=ANY($1::bigint[])) <> (chi_nhanh_id=ANY($2::bigint[]))
          UNION ALL SELECT 1 FROM mon_tuy_chon WHERE (mon_id=ANY($1::bigint[])) <> (nhom_tuy_chon_id=ANY($3::bigint[]))
          UNION ALL SELECT 1 FROM mon_topping WHERE (mon_id=ANY($1::bigint[])) <> (topping_id=ANY($4::bigint[]))
          UNION ALL SELECT 1 FROM danh_gia
            WHERE mon_id=ANY($1::bigint[]) OR khach_id=ANY($5::bigint[]) OR don_hang_id=ANY($6::bigint[])
          UNION ALL SELECT 1 FROM lich_su_diem WHERE khach_id=ANY($5::bigint[]) OR don_hang_id=ANY($6::bigint[])
          UNION ALL SELECT 1 FROM don_hang_log
            WHERE nguoi_dung_id=ANY($5::bigint[]) AND NOT (don_hang_id=ANY($6::bigint[]))
          UNION ALL SELECT 1 FROM ma_giam_gia WHERE chi_nhanh_id=ANY($2::bigint[]) AND NOT (id=ANY($7::bigint[]))
        ) AS cascading_references
      `, [ids('mon'), ids('chi_nhanh'), ids('nhom_tuy_chon'), ids('topping'), ids('nguoi_dung'), orderIds, ids('ma_giam_gia')]);
      count(references.unexpected, 0, 'cleanup-ownership', 'unregistered-cascading-references');
      const beforeDelete = await waitForSessionExit(client, 'cleanup-before-delete-session-check');
      const deletion = await sql('DELETE FROM don_hang WHERE id=ANY($1::bigint[]) AND ma_client=ANY($2::uuid[])',
        [orderIds, [...uuids]]);
      count(deletion.rowCount, orders.length, 'cleanup-sql', 'deleted-order-count', 'don_hang');
      for (const table of ['ma_giam_gia', 'ca_lam', 'ban', 'nguoi_dung', 'mon', 'tuy_chon',
        'topping', 'nhom_tuy_chon', 'nhom_mon', 'chi_nhanh']) {
        const rows = (owned.get(table) || []).filter((row) => !row.deleted);
        const { rowCount } = await sql(`DELETE FROM ${table} WHERE id=ANY($1::bigint[])`, [rows.map((row) => row.id)]);
        count(rowCount, rows.length, 'cleanup-sql', 'deleted-fixture-count', table);
      }
      const { rowCount } = await sql('SELECT id FROM don_hang WHERE ma_client=ANY($1::uuid[])', [[...uuids]]);
      count(rowCount, 0, 'cleanup-sql', 'remaining-fixture-orders', 'don_hang');
      for (const [table, rows] of owned) {
        const { rowCount: remaining } = await sql(`SELECT id FROM ${table} WHERE id=ANY($1::bigint[])`,
          [rows.map(({ id }) => id)]);
        count(remaining, 0, 'cleanup-sql', 'remaining-fixture-ledger', table);
      }
      assertSnapshot(await snapshotTables(sql), baseline, 'cleanup-precommit-snapshot');
      const beforeCommit = await waitForSessionExit(client, 'cleanup-precommit-session-check');
      return waited + atStart + beforeDelete + beforeCommit;
    }, (client) => waitForSessionExit(client, 'cleanup-before-transaction-session-check'));
  }

  return { ...fixture, uuid, change, price, cleanup, dropVoucher, voucherTime,
    addVoucher: (overrides = {}) => inTransaction((sql) => addVoucher(sql, overrides)) };
}

module.exports = { SQL, FAULT, createHttp, createFixture, query, one, inTransaction, snapshot, preflight,
  until, invariant, voucherDefaults, assertSnapshot, classifyBackend, waitForSessionExit, takeMaintenanceEvents };
