const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomBytes, randomInt } = require('node:crypto');
const { createServer } = require('node:http');
const bcrypt = require('bcryptjs');
const { caiDatDbKiemThu } = require('./support/integrationDatabase');

const batSql = process.env.N36_BRANCH_SQL_TEST === '1';
const api = '/api/chi-nhanh';
const BANG = ['chi_nhanh', 'nguoi_dung', 'ban', 'ca_lam', 'don_hang', 'ma_giam_gia'];
const TRUONG = ['dang_hoat_dong', 'dia_chi', 'gio_dong', 'gio_mo', 'id', 'quan', 'sdt', 'ten'];
const marker = 'W13CN-' + randomBytes(8).toString('hex');
const tenChiNhanh = ['A', 'B'].map((suffix) => marker + '-' + suffix);
const tenNguoiDung = ['quanLyA', 'quanLyB', 'quanLyChuyen', 'quanLyKhoa', 'khach']
  .map((suffix) => marker + '-' + suffix);
let db;
let fixture;
let truoc;
let choPhepDon;
let server;
let origin;
let kyToken;
let ownerToken;

function bam(data) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

async function chupSnapshot() {
  return db.voiClient(async (client) => {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    try {
      const snapshot = {};
      for (const bang of BANG) {
        const { rows } = await client.query('SELECT to_jsonb(t)::text AS data FROM ' + bang + ' t ORDER BY id');
        snapshot[bang] = { soDong: rows.length, sha256: bam(rows) };
      }
      return snapshot;
    } finally {
      await client.query('ROLLBACK');
    }
  });
}

async function demFixture() {
  const { rows: [row] } = await db.truyVan(
    `SELECT (SELECT count(*) FROM chi_nhanh WHERE ten LIKE $1) AS chi_nhanh,
            (SELECT count(*) FROM nguoi_dung WHERE ho_ten LIKE $1) AS nguoi_dung`,
    [marker + '%']
  );
  return row;
}

async function taoChiNhanh(client, ten, sdt, gioDong, hoatDong) {
  const { rows: [row] } = await client.query(
    `INSERT INTO chi_nhanh (ten, dia_chi, quan, sdt, gio_mo, gio_dong, dang_hoat_dong)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [ten, 'Địa chỉ fixture local', 'Quận fixture', sdt, '07:00:00', gioDong, hoatDong]
  );
  return row.id;
}

async function taoNguoiDung(client, ten, vaiTro, chiNhanhId, hash) {
  for (let lan = 0; lan < 20; lan++) {
    const sdt = '09' + randomInt(100000000).toString().padStart(8, '0');
    const { rowCount } = await client.query('SELECT 1 FROM nguoi_dung WHERE sdt = $1', [sdt]);
    if (!rowCount) {
      const { rows: [row] } = await client.query(
        `INSERT INTO nguoi_dung (ho_ten, sdt, mat_khau_hash, vai_tro, chi_nhanh_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING id, ho_ten, vai_tro, chi_nhanh_id`,
        [ten, sdt, hash, vaiTro, chiNhanhId]
      );
      return row;
    }
  }
  throw new Error('Không cấp được SĐT fixture chưa sử dụng');
}

async function taoFixture() {
  const hash = await bcrypt.hash(randomBytes(24).toString('hex'), 10);
  return db.trongGiaoDich(async (client) => {
    const a = await taoChiNhanh(client, tenChiNhanh[0], null, '22:00:00', true);
    const b = await taoChiNhanh(client, tenChiNhanh[1], '0901234567', '21:45:59.999999', false);
    const quanLyA = await taoNguoiDung(client, tenNguoiDung[0], 'QUAN_LY', a, hash);
    const quanLyB = await taoNguoiDung(client, tenNguoiDung[1], 'QUAN_LY', b, hash);
    const quanLyChuyen = await taoNguoiDung(client, tenNguoiDung[2], 'QUAN_LY', a, hash);
    const quanLyKhoa = await taoNguoiDung(client, tenNguoiDung[3], 'QUAN_LY', a, hash);
    const khach = await taoNguoiDung(client, tenNguoiDung[4], 'KHACH', null, hash);
    return { a, b, quanLyA, quanLyB, quanLyChuyen, quanLyKhoa, khach };
  });
}

before(async () => {
  if (!batSql) return;
  db = caiDatDbKiemThu();
  // Mỗi client của adapter qua guard. Xác minh cả SSL trước fixture và listener.
  const { rows: [identity] } = await db.truyVan(
    "SELECT current_setting('server_version') AS version, (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS ssl"
  );
  assert.equal(identity.ssl, false, 'Phiên kiểm thử phải tắt SSL');
  console.log(JSON.stringify({ guardLocal: 'PASS', ...identity }));
  truoc = await chupSnapshot();
  const { rows: [owner] } = await db.truyVan(
    "SELECT id, vai_tro, chi_nhanh_id FROM nguoi_dung WHERE vai_tro = 'CHU_CHUOI' AND NOT bi_khoa ORDER BY id LIMIT 1"
  );
  assert.ok(owner, 'Cần chủ chuỗi đang hoạt động để cấp JWT kiểm thử');
  assert.deepEqual(await demFixture(), { chi_nhanh: 0, nguoi_dung: 0 }, 'Marker fixture đã tồn tại');
  choPhepDon = true;
  fixture = await taoFixture();

  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  delete process.env.JWT_EXPIRES_IN;
  const app = require('../src/app');
  ({ kyToken } = require('../src/middleware/auth'));
  ownerToken = kyToken(owner);
  server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    if (req.method !== 'GET' || !/^\/api\/chi-nhanh(?:\/\d+\/ban)?$/.test(path)) {
      res.writeHead(404).end();
      return;
    }
    app(req, res);
  });
  server.setTimeout(10000);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  origin = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  try {
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
  } finally {
    if (truoc) {
      try {
        if (choPhepDon) {
          await db.trongGiaoDich(async (client) => {
            const { a, b, ...taiKhoan } = fixture ?? {};
            const idsNguoiDung = Object.values(taiKhoan).map(({ id }) => id);
            await client.query(
              'DELETE FROM nguoi_dung WHERE ho_ten = ANY($1::text[]) AND ($2::bigint[] IS NULL OR id = ANY($2::bigint[]))',
              [tenNguoiDung, fixture ? idsNguoiDung : null]
            );
            await client.query(
              'DELETE FROM chi_nhanh WHERE ten = ANY($1::text[]) AND ($2::bigint[] IS NULL OR id = ANY($2::bigint[]))',
              [tenChiNhanh, fixture ? [a, b] : null]
            );
          });
        }
      } finally {
        const sau = await chupSnapshot();
        const con = await demFixture();
        console.log(JSON.stringify({
          snapshot: Object.fromEntries(BANG.map((bang) => [bang, {
            truoc: truoc[bang].soDong, sau: sau[bang].soDong, sha256Trung: truoc[bang].sha256 === sau[bang].sha256,
          }])),
          fixtureCon: con,
        }));
        assert.deepEqual(sau, truoc, 'Snapshot sáu bảng phải trùng sau cleanup');
        assert.deepEqual(con, { chi_nhanh: 0, nguoi_dung: 0 }, 'Còn fixture sau cleanup');
      }
    }
  }
});

function ca(name, run) {
  test(name, { skip: !batSql && 'Chỉ chạy khi N36_BRANCH_SQL_TEST=1' }, async () => {
    try {
      await run();
    } catch (err) {
      if (!/^[0-9A-Z]{5}$/.test(err.code ?? '')) throw err;
      throw new Error('PostgreSQL integration thất bại, SQLSTATE=' + err.code);
    }
  });
}

async function get(path = api, token = ownerToken) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  const r = await fetch(origin + path, { headers, signal: AbortSignal.timeout(10000) });
  return { status: r.status, body: await r.json() };
}

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
}

function kiemTraId(r, ids) {
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body));
  assert.deepEqual(r.body.map(({ id }) => id), ids);
}

function chuanHoaGio(gio) {
  const khop = /^(\d{2}:\d{2}:\d{2})(?:\.\d+)?$/.exec(gio);
  assert.ok(khop, 'Oracle cần giờ PostgreSQL hợp lệ');
  return khop[1];
}

ca('CN-SQL-01 · Chủ chuỗi và oracle SQL độc lập', async () => {
  const { rows } = await db.truyVan(
    'SELECT id::text AS id, ten, dia_chi, quan, sdt, gio_mo, gio_dong, dang_hoat_dong FROM chi_nhanh'
  );
  const oracle = rows.map((cn) => ({
    ...cn, id: Number(cn.id), gio_mo: chuanHoaGio(cn.gio_mo), gio_dong: chuanHoaGio(cn.gio_dong),
  })).sort((a, b) => a.id - b.id);
  const r = await get();
  kiemTraId(r, oracle.map((cn) => cn.id));
  for (const cn of r.body) {
    assert.deepEqual(Object.keys(cn).sort(), TRUONG);
    assert.ok(Number.isSafeInteger(cn.id) && cn.id > 0);
    for (const key of ['ten', 'dia_chi', 'quan']) assert.equal(typeof cn[key], 'string');
    assert.ok(cn.sdt === null || typeof cn.sdt === 'string');
    assert.equal(typeof cn.dang_hoat_dong, 'boolean');
    assert.match(cn.gio_mo, /^\d{2}:\d{2}:\d{2}$/);
    assert.match(cn.gio_dong, /^\d{2}:\d{2}:\d{2}$/);
  }
  const chuanHoa = (list) => list.map((cn) => TRUONG.map((key) => cn[key]));
  assert.equal(bam(chuanHoa(r.body)), bam(chuanHoa(oracle)), 'Danh sách HTTP khác oracle');
  console.log(JSON.stringify({ oracleChiNhanh: oracle.length, truong: TRUONG.length }));
});

ca('CN-SQL-02 · Quản lý A chỉ thấy A, kể cả khi query chi nhánh B hoặc trạng thái', async () => {
  const token = kyToken(fixture.quanLyA);
  kiemTraId(await get(api, token), [fixture.a]);
  kiemTraId(await get(api + '?chi_nhanh_id=' + fixture.b + '&id=' + fixture.b + '&dang_hoat_dong=false', token), [fixture.a]);
});

ca('CN-SQL-03 · JWT cũ chỉ thấy B sau khi điều chuyển fixture bằng SQL', async () => {
  const user = fixture.quanLyChuyen;
  const tokenCu = kyToken(user);
  kiemTraId(await get(api, tokenCu), [fixture.a]);
  const { rowCount } = await db.truyVan(
    "UPDATE nguoi_dung SET chi_nhanh_id = $1 WHERE id = $2 AND ho_ten = $3 AND vai_tro = 'QUAN_LY'",
    [fixture.b, user.id, user.ho_ten]
  );
  assert.equal(rowCount, 1);
  kiemTraId(await get(api + '?chi_nhanh_id=' + fixture.a, tokenCu), [fixture.b]);
});

ca('CN-SQL-04 · Chi nhánh tạm nghỉ, giờ thập phân và SĐT nullable', async () => {
  const { rows: [gio] } = await db.truyVan('SELECT gio_dong FROM chi_nhanh WHERE id = $1', [fixture.b]);
  assert.equal(gio.gio_dong, '21:45:59.999999');
  const owner = await get();
  assert.equal(owner.status, 200);
  assert.equal(owner.body.find((cn) => cn.id === fixture.a).sdt, null);
  const b = owner.body.find((cn) => cn.id === fixture.b);
  assert.equal(b.dang_hoat_dong, false);
  assert.equal(b.gio_dong, '21:45:59');
  assert.equal(b.sdt, '0901234567');
  const manager = await get(api + '?dang_hoat_dong=true', kyToken(fixture.quanLyB));
  kiemTraId(manager, [fixture.b]);
  assert.deepEqual(manager.body[0], b);
});

ca('CN-SQL-05 · RBAC, JWT cũ sau khóa và tài khoản không tồn tại', async () => {
  kiemTraLoi(await get(api, kyToken(fixture.khach)), 403, 'FORBIDDEN');
  kiemTraLoi(await get(api, null), 401, 'UNAUTHORIZED');
  const idThieu = Number.MAX_SAFE_INTEGER;
  const khongCo = await db.truyVan('SELECT 1 FROM nguoi_dung WHERE id = $1', [idThieu]);
  assert.equal(khongCo.rowCount, 0);
  kiemTraLoi(await get(api, kyToken({ id: idThieu, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null })), 401, 'UNAUTHORIZED');
  const user = fixture.quanLyKhoa;
  const tokenCu = kyToken(user);
  kiemTraId(await get(api, tokenCu), [fixture.a]);
  const { rowCount } = await db.truyVan(
    "UPDATE nguoi_dung SET bi_khoa = true WHERE id = $1 AND ho_ten = $2 AND vai_tro = 'QUAN_LY'",
    [user.id, user.ho_ten]
  );
  assert.equal(rowCount, 1);
  kiemTraLoi(await get(api, tokenCu), 403, 'TAI_KHOAN_BI_KHOA');
});

ca('CN-SQL-06 · Route bàn cũ khớp SQL, trả rỗng và giữ quyền theo chi nhánh', async () => {
  const { rows: [seed] } = await db.truyVan('SELECT chi_nhanh_id FROM ban ORDER BY chi_nhanh_id, id LIMIT 1');
  assert.ok(seed, 'Cần một chi nhánh đã có bàn để đối chiếu route cũ');
  const { rows } = await db.truyVan(
    'SELECT id, chi_nhanh_id, ten_ban, ma_qr, dang_dung, tao_luc FROM ban WHERE chi_nhanh_id = $1', [seed.chi_nhanh_id]
  );
  const fields = ['id', 'chi_nhanh_id', 'ten_ban', 'ma_qr', 'dang_dung', 'tao_luc'];
  const expected = rows.sort((a, b) => a.id - b.id).map((b) => ({ ...b, tao_luc: b.tao_luc.toISOString() }));
  const r = await get(api + '/' + seed.chi_nhanh_id + '/ban');
  kiemTraId(r, expected.map((b) => b.id));
  for (const b of r.body) assert.deepEqual(Object.keys(b).sort(), [...fields].sort());
  const chuanHoa = (list) => list.map((b) => fields.map((key) => b[key]));
  assert.equal(bam(chuanHoa(r.body)), bam(chuanHoa(expected)), 'Danh sách bàn HTTP khác SQL');

  const token = kyToken(fixture.quanLyA);
  const empty = await db.truyVan('SELECT 1 FROM ban WHERE chi_nhanh_id = $1', [fixture.a]);
  assert.equal(empty.rowCount, 0);
  assert.deepEqual(await get(api + '/' + fixture.a + '/ban', token), { status: 200, body: [] });
  kiemTraLoi(await get(api + '/' + seed.chi_nhanh_id + '/ban', token), 403, 'FORBIDDEN');
  console.log(JSON.stringify({ oracleBan: expected.length, soBanChiNhanhFixture: empty.rowCount }));
});
