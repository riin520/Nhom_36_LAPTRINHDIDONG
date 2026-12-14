const assert = require('node:assert/strict');
const { randomBytes, randomInt, createHash } = require('node:crypto');
const { createServer } = require('node:http');
const { setTimeout: doi } = require('node:timers/promises');
const bcrypt = require('bcryptjs');
const { caiDatDbKiemThu } = require('./integrationDatabase');

const BANG = [
  'chi_nhanh', 'nguoi_dung', 'ban', 'ca_lam', 'don_hang', 'ma_giam_gia',
  'nhom_mon', 'mon', 'mon_chi_nhanh', 'nhom_tuy_chon', 'tuy_chon',
  'mon_tuy_chon', 'topping', 'mon_topping', 'chi_tiet_don', 'chi_tiet_don_tuy_chon',
  'danh_gia', 'lich_su_diem', 'don_hang_log',
];
const BANG_DANH_MUC = ['nhom_mon', 'mon', 'mon_chi_nhanh', 'nhom_tuy_chon', 'tuy_chon', 'mon_tuy_chon', 'topping', 'mon_topping'];

// Xóa bảng con có marker trước bảng cha. Các bảng nối theo fixture món
// được FK ON DELETE CASCADE dọn khi xóa món hoặc dữ liệu danh mục fixture.
const BANG_FIXTURE = [
  ['mon', 'ten'], ['tuy_chon', 'ten'], ['nhom_mon', 'ten'], ['nhom_tuy_chon', 'ten'],
  ['topping', 'ten'], ['nguoi_dung', 'ho_ten'], ['chi_nhanh', 'ten'],
];

function bam(data) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

function taoMoiTruong() {
  const adapter = caiDatDbKiemThu();
  const db = { ...adapter };
  const marker = 'W13C14-' + randomBytes(8).toString('hex');
  const prefix = '/' + randomBytes(24).toString('hex');
  const allowed = new Set();
  const pending = new Set();
  let server;
  let url;
  let snapshotTruoc;
  let donFixture = false;
  let dangMo = true;
  let logGoc;
  let soLoiLog = 0;

  async function chupSnapshot(bang = BANG) {
    return db.voiClient(async (client) => {
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      try {
        const snapshot = {};
        for (const table of bang) {
          assert.ok(BANG.includes(table));
          // Text JSONB theo collation C cũng dùng được cho bảng khóa ghép.
          const { rows } = await client.query('SELECT to_jsonb(t)::text AS data FROM ' + table + ' t ORDER BY to_jsonb(t)::text COLLATE "C"');
          snapshot[table] = { soDong: rows.length, sha256: bam(rows) };
        }
        return snapshot;
      } finally {
        await client.query('ROLLBACK');
      }
    });
  }

  async function demFixture() {
    return db.voiClient(async (client) => {
      const counts = {};
      for (const [table, column] of BANG_FIXTURE) {
        const { rows: [row] } = await client.query(
          'SELECT count(*) AS n FROM ' + table + ' WHERE ' + column + ' LIKE $1',
          [marker + '%']
        );
        counts[table] = row.n;
      }
      return counts;
    });
  }

  function theoDoi(fn) {
    return (...args) => {
      if (!dangMo) return Promise.reject(new Error('Phiên HTTP C14 đã kết thúc'));
      const task = fn(...args);
      pending.add(task);
      task.then(() => pending.delete(task), () => pending.delete(task));
      return task;
    };
  }

  async function taoFixture(client, hash) {
    const one = async (sql, args) => (await client.query(sql, args)).rows[0];
    const taoChiNhanh = async (suffix, active) => (await one(
      'INSERT INTO chi_nhanh (ten, dia_chi, quan, dang_hoat_dong) VALUES ($1, $2, $3, $4) RETURNING id',
      [marker + suffix, 'Fixture local', 'Fixture', active]
    )).id;
    const a = await taoChiNhanh('-A', true);
    const b = await taoChiNhanh('-B', false);
    // Schema bắt buộc quản lý có FK chi nhánh. Dùng BIGINT hợp lệ với DB nhưng
    // vượt safe integer để kiểm chứng API fail-closed mà không đổi schema.
    const idKhongAnToan = (9007199254740992n + BigInt(randomInt(10000) * 2)).toString();
    const { id: unsafeBranch } = await one(
      'INSERT INTO chi_nhanh (id, ten, dia_chi, quan) VALUES ($1, $2, $3, $4) RETURNING id',
      [idKhongAnToan, marker + '-unsafe', 'Fixture local', 'Fixture']
    );

    const user = async (suffix, role, cn, locked = false) => {
      for (let attempt = 0; attempt < 20; attempt++) {
        const sdt = '09' + randomInt(100000000).toString().padStart(8, '0');
        const { rowCount } = await client.query('SELECT 1 FROM nguoi_dung WHERE sdt = $1', [sdt]);
        if (!rowCount) {
          return one(
            'INSERT INTO nguoi_dung (ho_ten, sdt, mat_khau_hash, vai_tro, chi_nhanh_id, bi_khoa) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, ho_ten, vai_tro, chi_nhanh_id',
            [marker + suffix, sdt, hash, role, cn, locked]
          );
        }
      }
      throw new Error('Không cấp được SĐT fixture chưa sử dụng');
    };

    const group = async (suffix) => (await one('INSERT INTO nhom_mon (ten) VALUES ($1) RETURNING id', [marker + suffix])).id;
    const g = await group('-G1');
    const g2 = await group('-G2');
    // Tách nhóm chỉ dùng để thử DELETE; nếu RBAC sai, FK của món không che lỗi.
    const emptyGroup = await group('-EmptyG');
    const item = (suffix, nhom, selling, description = null) => one(
      'INSERT INTO mon (ten, nhom_mon_id, dang_ban, mo_ta) VALUES ($1,$2,$3,$4) RETURNING id, ten, nhom_mon_id, dang_ban, mo_ta, anh_url, tao_luc',
      [marker + suffix, nhom, selling, description]
    );
    const match = await item('-Keyword-match', g, true, 'Mô tả khác');
    const onlyB = await item('-OnlyB', g, true, 'Keyword chỉ ở mô tả');
    const otherGroup = await item('-Keyword-otherGroup', g2, true);
    const stopped = await item('-Keyword-stopped', g, false);
    const fresh = await item('-Fresh', g, true);
    const race = await item('-Race', g, true);

    const configs = [
      [match.id, a, 30000, true], [match.id, b, 42000, false],
      [onlyB.id, b, 48000, false], [otherGroup.id, a, 25000, false],
      [stopped.id, a, 20000, false], [race.id, a, 30000, false],
    ];
    for (const config of configs) {
      await client.query('INSERT INTO mon_chi_nhanh (mon_id, chi_nhanh_id, gia_co_ban, het_hang) VALUES ($1,$2,$3,$4)', config);
    }
    const optionGroup = await one('INSERT INTO nhom_tuy_chon (ten) VALUES ($1) RETURNING id', [marker + '-Options']);
    const option = await one(
      'INSERT INTO tuy_chon (nhom_tuy_chon_id, ten) VALUES ($1,$2) RETURNING id',
      [optionGroup.id, marker + '-Option']
    );
    const topping = await one('INSERT INTO topping (ten, gia) VALUES ($1,$2) RETURNING id', [marker + '-Topping', 1000]);
    await client.query('INSERT INTO mon_tuy_chon (mon_id, nhom_tuy_chon_id) VALUES ($1,$2)', [match.id, optionGroup.id]);
    await client.query('INSERT INTO mon_topping (mon_id, topping_id) VALUES ($1,$2)', [match.id, topping.id]);
    return {
      a, b, g, g2, emptyGroup, match, onlyB, otherGroup, stopped, fresh, race, optionGroup, option, topping,
      managerA: await user('-ManagerA', 'QUAN_LY', a),
      managerB: await user('-ManagerB', 'QUAN_LY', b),
      moving: await user('-Moving', 'QUAN_LY', a),
      managerUnsafe: await user('-ManagerUnsafe', 'QUAN_LY', unsafeBranch),
      locked: await user('-Locked', 'QUAN_LY', a, true),
      customer: await user('-Customer', 'KHACH', null),
    };
  }

  async function batDau() {
    const { rows: [identity] } = await db.truyVan(
      "SELECT current_setting('server_version') AS version, (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS ssl"
    );
    assert.equal(identity.ssl, false);
    console.log(JSON.stringify({ guardC14: 'PASS', ...identity }));
    snapshotTruoc = await chupSnapshot();
    const { rows: [owner] } = await db.truyVan(
      "SELECT id, vai_tro, chi_nhanh_id FROM nguoi_dung WHERE vai_tro = 'CHU_CHUOI' AND NOT bi_khoa ORDER BY id LIMIT 1"
    );
    assert.ok(owner, 'Cần chủ chuỗi hoạt động cho JWT QA');
    assert.ok(Object.values(await demFixture()).every((n) => n === 0), 'Marker fixture phải mới');
    donFixture = true;
    const hash = await bcrypt.hash(randomBytes(24).toString('hex'), 10);
    const fixture = await db.trongGiaoDich((client) => taoFixture(client, hash));

    adapter.truyVan = theoDoi(db.truyVan);
    adapter.trongGiaoDich = theoDoi(db.trongGiaoDich);
    adapter.pool = { query: adapter.truyVan };
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    delete process.env.JWT_EXPIRES_IN;
    const app = require('../../src/app');
    const { kyToken } = require('../../src/middleware/auth');
    server = createServer((req, res) => {
      if (!allowed.has(req.method + ' ' + req.url)) {
        res.writeHead(404).end();
        return;
      }
      req.url = req.url.slice(prefix.length);
      app(req, res);
    });
    server.setTimeout(15000);
    logGoc = console.error;
    console.error = () => { soLoiLog++; };
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    url = 'http://127.0.0.1:' + server.address().port;
    return { ...fixture, owner, kyToken };
  }

  async function goi(method, path, token, data) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    const duongDan = prefix + path;
    const requestKey = method + ' ' + duongDan;
    allowed.add(requestKey);
    try {
      const r = await fetch(url + duongDan, {
        method, headers, body: JSON.stringify(data), signal: AbortSignal.timeout(13000),
      });
      return { status: r.status, body: await r.json() };
    } finally {
      allowed.delete(requestKey);
    }
  }

  async function doiKhoa(blockers, mauSql, boQua = []) {
    return db.voiQuanSat(async (observer) => {
      const han = performance.now() + 1850;
      while (performance.now() < han) {
        const { rows: [row] } = await observer.query(
          'SELECT pid, pg_blocking_pids(pid) AS blockers FROM pg_stat_activity ' +
          "WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE $2 " +
          'AND pg_blocking_pids(pid) && $1::int[] AND NOT (pid = ANY($3::int[])) ORDER BY pid LIMIT 1',
          [blockers, mauSql, boQua]
        );
        if (row) return row;
        await doi(20);
      }
      assert.fail('Không quan sát được session C14 chờ khóa PostgreSQL theo thứ tự yêu cầu');
    });
  }

  async function ketThuc() {
    dangMo = false;
    allowed.clear();
    try {
      if (server?.listening) await new Promise((resolve) => server.close(resolve));
    } finally {
      await Promise.allSettled([...pending]);
      if (logGoc) console.error = logGoc;
    }
    if (!snapshotTruoc) return;
    try {
      if (donFixture) {
        await db.donDepFixture(async (client) => {
          for (const [table, column] of BANG_FIXTURE) {
            await client.query('DELETE FROM ' + table + ' WHERE ' + column + ' LIKE $1', [marker + '%']);
          }
        });
      }
    } finally {
      const sau = await chupSnapshot();
      const con = await demFixture();
      const daDoi = BANG.filter((table) => snapshotTruoc[table].sha256 !== sau[table].sha256 ||
        snapshotTruoc[table].soDong !== sau[table].soDong);
      console.log(JSON.stringify({
        snapshot: Object.fromEntries(BANG.map((table) => [table, {
          truoc: snapshotTruoc[table].soDong, sau: sau[table].soDong, sha256Trung: !daDoi.includes(table),
        }])),
        fixtureCon: con,
        soLoiUngDungDaAn: soLoiLog,
      }));
      assert.deepEqual(daDoi, [], 'Snapshot các bảng phải trùng sau cleanup');
      assert.ok(Object.values(con).every((n) => n === 0), 'Còn fixture C14 sau cleanup');
    }
  }

  return { db, marker, batDau, ketThuc, goi, doiKhoa, chupSnapshot };
}

module.exports = { taoMoiTruong, BANG_DANH_MUC, bam };
