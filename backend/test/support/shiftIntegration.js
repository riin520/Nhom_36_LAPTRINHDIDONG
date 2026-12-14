const assert = require('node:assert/strict');
const { AsyncLocalStorage } = require('node:async_hooks');
const { createHash, randomBytes, randomInt } = require('node:crypto');
const { createServer } = require('node:http');
const { setTimeout: delay } = require('node:timers/promises');
const { caiDatDbKiemThu } = require('./integrationDatabase');
const { ketNoiCSDLKiemThu, voiQuanSat, moiTruong } = require('./testDatabase');

const TABLES = [
  'chi_nhanh', 'nguoi_dung', 'ban', 'ca_lam', 'ma_giam_gia',
  'nhom_mon', 'mon', 'mon_chi_nhanh', 'nhom_tuy_chon', 'tuy_chon',
  'mon_tuy_chon', 'topping', 'mon_topping', 'don_hang', 'chi_tiet_don',
  'chi_tiet_don_tuy_chon', 'danh_gia', 'lich_su_diem', 'don_hang_log',
];
const INDEXES = {
  ux_ca_lam_mo_theo_chi_nhanh: 'chi_nhanh_id',
  ux_ca_lam_mo_theo_nguoi_dung: 'nguoi_dung_id',
};
const USER_LOCK = /FROM nguoi_dung .*FOR UPDATE/i;
const BRANCH_LOCK = /FROM chi_nhanh .*FOR SHARE/i;
const SHIFT_INSERT = /^INSERT INTO ca_lam /i;
const SHIFT_UPDATE = /^UPDATE ca_lam /i;
const USER_UPDATE = /^UPDATE nguoi_dung /i;
const BRANCH_UPDATE = /^UPDATE chi_nhanh /i;

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

async function within(promise, ms, message) {
  const timer = new AbortController();
  try {
    return await Promise.race([
      promise,
      delay(ms, undefined, { signal: timer.signal }).then(() => assert.fail(message)),
    ]);
  } finally {
    timer.abort();
  }
}

async function snapshot() {
  const client = await ketNoiCSDLKiemThu();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await client.query("SET LOCAL TIME ZONE 'UTC'");
    const tables = {};
    for (const table of TABLES) {
      // TABLES is a fixed identifier allowlist. PostgreSQL serializes exact values before pg parses rows.
      const { rows } = await client.query(
        'SELECT to_jsonb(t)::text AS data FROM ' + table + ' t ORDER BY (to_jsonb(t)::text) COLLATE "C"'
      );
      const hash = createHash('sha256');
      for (const { data } of rows) hash.update(data).update('\n');
      tables[table] = { count: rows.length, sha256: hash.digest('hex') };
    }
    await client.query('ROLLBACK');
    return tables;
  } finally {
    await client.end();
  }
}

async function otherSessions(client) {
  const observe = voiQuanSat || ((read) => read(client));
  const { rows: [row] } = await observe((reader) => reader.query(`
    SELECT count(*)::int AS other_sessions FROM pg_stat_activity
     WHERE datname = current_database() AND pid <> pg_backend_pid() AND pid <> $1
  `, [client.processID]));
  return row.other_sessions;
}

async function preflight(useClient) {
  return useClient(async (client) => {
    const { rows: [info] } = await client.query(`
      SELECT current_database() AS db, current_user AS username, session_user AS session_user,
             host(inet_server_addr()) AS host, inet_server_port() AS port,
             current_setting('server_version_num') AS version,
             (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) AS superuser,
             (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS ssl
    `);
    info.other_sessions = await otherSessions(client);
    assert.match(info.version, /^15[0-9]{4}$/);
    const environment = moiTruong || { db: 'nhom36_test', usr: 'nhom36_tester', port: 5432 };
    assert.deepEqual({ ...info, version: undefined }, {
      db: environment.db, username: environment.usr, session_user: environment.usr,
      host: '127.0.0.1', port: environment.port, superuser: false, ssl: false, other_sessions: 0, version: undefined,
    });
    const { rows: tables } = await client.query(`
      SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `);
    assert.deepEqual(tables.map((r) => r.table_name).sort(), [...TABLES].sort());
    const { rows: indexes } = await client.query(`
      SELECT idx.relname AS name, i.indisunique, i.indisvalid,
             pg_get_indexdef(i.indexrelid, 1, true) AS column_name,
             pg_get_expr(i.indpred, i.indrelid) AS predicate
        FROM pg_index i JOIN pg_class idx ON idx.oid = i.indexrelid
       WHERE i.indrelid = 'public.ca_lam'::regclass AND idx.relname = ANY($1::text[])
    `, [Object.keys(INDEXES)]);
    assert.equal(indexes.length, 2);
    for (const index of indexes) {
      assert.equal(index.column_name, INDEXES[index.name]);
      assert.equal(index.indisunique && index.indisvalid, true);
      assert.match(index.predicate, /^\(\(trang_thai\)::text = 'DANG_MO'::text\)$/);
    }
    return info;
  });
}

function createEnvironment() {
  const adapter = caiDatDbKiemThu();
  const db = { ...adapter };
  const scope = new AsyncLocalStorage();
  const handles = new Map();
  const pending = new Set();
  const branches = [];
  const users = [];
  const marker = 'W13CA-' + randomBytes(5).toString('hex');
  const prefix = '/' + randomBytes(24).toString('hex');
  let before;
  let server;
  let origin;
  let sign;
  let serial = 0;
  let stopped = false;

  function tracked(task) {
    pending.add(task);
    task.then(() => pending.delete(task), () => pending.delete(task));
    return task;
  }

  async function query(client, handle, sql, params) {
    const statement = sql.trim().replace(/\s+/g, ' ');
    if (handle) handle.pid = client.processID;
    let result;
    try {
      result = await client.query(sql, params);
    } catch (error) {
      if (handle && error.code) handle.sqlError = { state: error.code, constraint: error.constraint };
      throw error;
    }
    if (handle?.captureAuth && /SELECT id, ho_ten, sdt, email/.test(statement)) {
      const row = result.rows[0];
      handle.auth = row && { locked: row.bi_khoa, branch: row.chi_nhanh_id };
    }
    if (handle?.gate?.test(statement)) {
      handle.reached.resolve(client.processID);
      if (await handle.release.promise) throw new Error('QA rollback after successful SQL');
    }
    return result;
  }

  async function start() {
    const info = await preflight(db.voiClient);
    before = await snapshot();
    console.log('SHIFT_GUARD ' + JSON.stringify({ ...info, marker }));
    adapter.trongGiaoDich = (work) => {
      const handle = scope.getStore();
      return tracked(db.trongGiaoDich((client) => work({ query: (sql, params) => query(client, handle, sql, params) })));
    };
    adapter.truyVan = (sql, params) => {
      const handle = scope.getStore();
      return tracked(db.voiClient(async (client) => {
        await client.query("SET TIME ZONE 'UTC'");
        if (handle && /WITH ca_phu_hop/.test(sql)) {
          const { rows: [session] } = await client.query("SELECT current_setting('TimeZone') AS zone");
          handle.historyZone = session.zone;
        }
        return query(client, handle, sql, params);
      }));
    };
    adapter.pool = { query: adapter.truyVan };
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    delete process.env.JWT_EXPIRES_IN;
    const app = require('../../src/app');
    sign = require('../../src/middleware/auth').kyToken;
    const allowed = {
      GET: /^\/api\/(?:ca-lam(?:\/hien-tai)?|nguoi-dung)$/,
      POST: /^\/api\/ca-lam\/mo$/,
      PATCH: /^\/api\/(?:ca-lam\/\d+\/chot|nguoi-dung\/\d+(?:\/khoa)?)$/,
    };
    server = createServer((req, res) => {
      const path = req.url.slice(prefix.length);
      const handle = handles.get(req.headers['x-shift-test']);
      if (stopped || !req.url.startsWith(prefix + '/') || !handle || !allowed[req.method]?.test(path.split('?')[0])) {
        res.writeHead(404).end();
        return;
      }
      req.url = path;
      scope.run(handle, () => app(req, res));
    });
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    origin = 'http://127.0.0.1:' + server.address().port + prefix;
  }

  function startRequest(method, path, actor, body, { gate, captureAuth } = {}) {
    assert.ok(!stopped && origin, 'HTTP harness is ready');
    const id = String(++serial);
    const handle = { gate, captureAuth, reached: deferred(), release: deferred() };
    handles.set(id, handle);
    const headers = { 'x-shift-test': id };
    if (actor) headers.Authorization = 'Bearer ' + (typeof actor === 'string' ? actor : sign(actor));
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    handle.done = tracked((async () => {
      const response = await fetch(origin + path, {
        method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
      });
      return { status: response.status, body: await response.json() };
    })());
    // Keep the handle only until the request settles, and keep it reachable for gates during teardown.
    handle.done.then(() => handles.delete(id), () => handles.delete(id));
    return handle;
  }

  async function blocked(holder, waiter, statement) {
    return db.voiQuanSat(async (observer) => {
      const limit = Date.now() + 3500;
      while (Date.now() < limit) {
        const pid = typeof waiter === 'number' ? waiter : waiter.pid;
        if (pid) {
          const { rows: [row] } = await observer.query(`
            SELECT pid, wait_event_type, wait_event, query, pg_blocking_pids(pid) AS blockers
              FROM pg_stat_activity WHERE datname = current_database() AND pid = $1
          `, [pid]);
          if (row?.wait_event_type === 'Lock' && row.blockers.includes(holder)) {
            assert.notEqual(pid, holder);
            assert.match(row.query.trim().replace(/\s+/g, ' '), statement);
            return { holder, waiter: pid, wait: row.wait_event, blockers: row.blockers };
          }
        }
        await delay(20);
      }
      assert.fail('Expected PostgreSQL blocker and waiting statement were not observed');
    });
  }

  function token(user) { return sign(user); }
  const read = async (sql, params) => (await db.truyVan(sql, params)).rows;

  async function branch(active = true) {
    const name = marker + '-b' + (++serial);
    const [row] = await read(
      "INSERT INTO chi_nhanh (ten, dia_chi, quan, dang_hoat_dong) VALUES ($1, $1, 'QA', $2) RETURNING id",
      [name, active]
    );
    branches.push(row.id);
    return row.id;
  }

  async function user(role, branchId = null, locked = false) {
    const name = marker + '-u' + (++serial);
    const phone = '09' + randomInt(100000000).toString().padStart(8, '0');
    const [row] = await read(`
      INSERT INTO nguoi_dung (ho_ten, sdt, mat_khau_hash, vai_tro, chi_nhanh_id, bi_khoa)
      VALUES ($1, $2, 'unused-jwt-only-fixture', $3, $4, $5)
      RETURNING id, vai_tro, chi_nhanh_id
    `, [name, phone, role, branchId, locked]);
    users.push(row.id);
    return row;
  }

  async function shift(actor, options = {}, client) {
    const {
      id = null, branchId = actor.chi_nhanh_id, status = 'DANG_MO', opened = '2020-01-01T00:00:00Z',
      closed = opened, cash = '0', note = marker, revenue = null, expected = null,
      actual = null, transfer = null, difference = null,
    } = options;
    assert.ok(users.includes(actor.id) && branches.includes(branchId));
    const sql = `
      INSERT INTO ca_lam (id, chi_nhanh_id, nguoi_dung_id, trang_thai, mo_luc, dong_luc,
                          tien_dau_ca, ghi_chu, doanh_thu_ca, tien_mat_ky_vong,
                          tien_mat_thuc_te, tien_ck_thuc_te, tien_chenh_lech)
      VALUES (COALESCE($1::bigint, nextval('ca_lam_id_seq')), $2, $3, $4::varchar, $5::timestamptz,
              CASE WHEN $4 = 'DA_DONG' THEN $6::timestamptz END, $7, $8, $9, $10, $11, $12, $13)
      RETURNING id::text AS id
    `;
    const params = [id, branchId, actor.id, status, opened, closed, cash, note, revenue, expected, actual, transfer, difference];
    const [row] = client ? (await client.query(sql, params)).rows : await read(sql, params);
    return row.id;
  }

  async function board(branchId) {
    assert.ok(branches.includes(branchId));
    const [row] = await read('INSERT INTO ban (chi_nhanh_id, ten_ban) VALUES ($1, $2) RETURNING id',
      [branchId, marker + '-' + (++serial)]);
    return row.id;
  }

  async function order(branchId, boardId, shiftId, status, amount, method = 'TIEN_MAT', discount = '0') {
    assert.ok(branches.includes(branchId));
    const [row] = await read(`
      INSERT INTO don_hang (ma_don, chi_nhanh_id, ban_id, ca_lam_id, trang_thai,
                            tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt,
                            hoan_tat_luc, huy_luc, ly_do_huy)
      SELECT $1, $2, b.id, c.id, $5::varchar, $6::bigint + $8::bigint, $8, $6, $7,
             CASE WHEN $5 = 'HOAN_TAT' THEN now() END,
             CASE WHEN $5 = 'HUY' THEN now() END,
             CASE WHEN $5 = 'HUY' THEN 'QA' END
        FROM ban b JOIN ca_lam c ON c.chi_nhanh_id = b.chi_nhanh_id
       WHERE b.id = $3 AND c.id = $4 AND b.chi_nhanh_id = $2
      RETURNING ma_don
    `, [marker.slice(6) + '-' + (++serial), branchId, boardId, shiftId, status, amount, method, discount]);
    assert.ok(row, 'The order must reference a board and shift inside the fixture branch');
    return row.ma_don;
  }

  function removeShift(actor, id) {
    const branchId = actor.chi_nhanh_id;
    assert.ok(users.includes(actor.id) && branches.includes(branchId));
    return db.trongGiaoDich(async (client) => {
      const params = [id, branchId, actor.id];
      await client.query(`
        DELETE FROM don_hang d USING ca_lam c
         WHERE c.id = $1 AND c.chi_nhanh_id = $2 AND c.nguoi_dung_id = $3
           AND d.ca_lam_id = c.id AND d.chi_nhanh_id = $2 AND starts_with(d.ma_don, $4)
      `, [...params, marker.slice(6) + '-']);
      const { rowCount } = await client.query(
        'DELETE FROM ca_lam WHERE id = $1 AND chi_nhanh_id = $2 AND nguoi_dung_id = $3', params
      );
      assert.equal(rowCount, 1);
    });
  }

  async function finish() {
    stopped = true;
    for (const handle of handles.values()) handle.release.resolve(true);
    await within(Promise.allSettled([...pending]), 18000, 'Requests or transactions still active during cleanup');
    if (server?.listening) {
      await within(new Promise((resolve) => server.close(resolve)), 2000, 'HTTP listener did not close');
    }
    if (!before) return;
    try {
      if (branches.length || users.length) {
        await db.donDepFixture(async (client) => {
          const { rows: ownedBranches } = await client.query(
            'SELECT id FROM chi_nhanh WHERE id = ANY($1::bigint[]) AND starts_with(ten, $2)',
            [branches, marker + '-']
          );
          const { rows: ownedUsers } = await client.query(
            'SELECT id FROM nguoi_dung WHERE id = ANY($1::bigint[]) AND starts_with(ho_ten, $2)',
            [users, marker + '-']
          );
          assert.equal(ownedBranches.length, branches.length);
          assert.equal(ownedUsers.length, users.length);
          // Recover any committed shift even if its HTTP response never arrived.
          const { rows: shifts } = await client.query(
            'SELECT id::text AS id FROM ca_lam WHERE chi_nhanh_id = ANY($1::bigint[]) AND nguoi_dung_id = ANY($2::bigint[])',
            [branches, users]
          );
          const ids = shifts.map((row) => row.id);
          await client.query(`
            DELETE FROM don_hang WHERE chi_nhanh_id = ANY($1::bigint[])
             AND ca_lam_id = ANY($2::bigint[]) AND starts_with(ma_don, $3)
          `, [branches, ids, marker.slice(6) + '-']);
          await client.query('DELETE FROM ban WHERE chi_nhanh_id = ANY($1::bigint[]) AND starts_with(ten_ban, $2)',
            [branches, marker + '-']);
          await client.query('DELETE FROM ca_lam WHERE id = ANY($1::bigint[]) AND chi_nhanh_id = ANY($2::bigint[]) AND nguoi_dung_id = ANY($3::bigint[])',
            [ids, branches, users]);
          await client.query('DELETE FROM nguoi_dung WHERE id = ANY($1::bigint[]) AND starts_with(ho_ten, $2)',
            [users, marker + '-']);
          await client.query('DELETE FROM chi_nhanh WHERE id = ANY($1::bigint[]) AND starts_with(ten, $2)',
            [branches, marker + '-']);
        });
      }
    } finally {
      const after = await snapshot();
      const left = await db.voiClient(async (client) => {
        const { rows: [row] } = await client.query(`
        SELECT (SELECT count(*)::int FROM chi_nhanh WHERE id = ANY($1::bigint[]) OR starts_with(ten, $3)) AS branches,
               (SELECT count(*)::int FROM nguoi_dung WHERE id = ANY($2::bigint[]) OR starts_with(ho_ten, $3)) AS users,
               (SELECT count(*)::int FROM ban WHERE chi_nhanh_id = ANY($1::bigint[]) OR starts_with(ten_ban, $3)) AS boards,
               (SELECT count(*)::int FROM ca_lam WHERE chi_nhanh_id = ANY($1::bigint[]) OR nguoi_dung_id = ANY($2::bigint[])) AS shifts,
               (SELECT count(*)::int FROM don_hang WHERE chi_nhanh_id = ANY($1::bigint[]) OR starts_with(ma_don, $4)) AS orders
        `, [branches, users, marker + '-', marker.slice(6) + '-']);
        return { ...row, other_sessions: await otherSessions(client) };
      });
      console.log('SHIFT_CLEANUP ' + JSON.stringify({ marker, before, after, left }));
      assert.deepEqual(left, { branches: 0, users: 0, boards: 0, shifts: 0, orders: 0, other_sessions: 0 });
      assert.deepEqual(after, before, 'Full dataset changed after fixture cleanup');
    }
  }

  return { db, start, finish, startRequest, blocked, token, read, branch, user, shift, board, order, removeShift, marker };
}

module.exports = {
  createEnvironment, snapshot, within, USER_LOCK, BRANCH_LOCK, SHIFT_INSERT, SHIFT_UPDATE, USER_UPDATE, BRANCH_UPDATE,
};
