const assert = require('node:assert/strict');
const { randomBytes, randomInt, createHash } = require('node:crypto');
const { createServer } = require('node:http');
const { setTimeout: doi } = require('node:timers/promises');
const { caiDatDbKiemThu } = require('./integrationDatabase');

const BANG = ['nguoi_dung', 'chi_nhanh', 'ca_lam', 'don_hang', 'ma_giam_gia'];
const TRUONG = ['bi_khoa', 'chi_nhanh_id', 'chi_nhanh_ten', 'email', 'ho_ten', 'id', 'sdt', 'so_ca_da_lam', 'tao_luc', 'vai_tro'];

function bam(data) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
}

function kiemTraNhanVien(row) {
  // Chỉ báo trường ngoài contract, không in giá trị nếu API lỡ trả trường nhạy cảm.
  assert.deepEqual(Object.keys(row).sort(), TRUONG);
  assert.equal(row.vai_tro, 'QUAN_LY');
  for (const x of [row.id, row.chi_nhanh_id]) assert.ok(Number.isSafeInteger(x) && x > 0);
  assert.ok(Number.isSafeInteger(row.so_ca_da_lam) && row.so_ca_da_lam >= 0);
  assert.equal(typeof row.bi_khoa, 'boolean');
  assert.equal(typeof row.ho_ten, 'string');
  assert.match(row.sdt, /^0[0-9]{9,10}$/);
  assert.equal(typeof row.chi_nhanh_ten, 'string');
  assert.ok(row.email === null || typeof row.email === 'string');
  assert.match(row.tao_luc, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
}

function taoMoiTruong() {
  const adapter = caiDatDbKiemThu();
  const db = { ...adapter };
  const ma = 'W13NV-' + randomBytes(8).toString('hex');
  const matKhau = randomBytes(16).toString('hex');
  const tenDaDat = new Set();
  const sdtDaDat = new Set();
  const idDaTao = new Set();
  const taiKhoanNgoaiPhamVi = new Set();
  const chiNhanhDaTao = new Map();
  const caDaTao = new Set();
  const pending = new Set();
  let soThuTu = 0;
  let mo = true;
  let server;
  let origin;
  let truoc;
  let auth;
  let logGoc;
  const duongDanRieng = '/' + randomBytes(24).toString('hex');

  async function chup() {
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

  function theoDoi(fn) {
    return (...args) => {
      if (!mo) return Promise.reject(new Error('Phiên HTTP kiểm thử đã đóng'));
      const task = fn(...args);
      pending.add(task);
      task.then(() => pending.delete(task), () => pending.delete(task));
      return task;
    };
  }

  async function batDau() {
    // Lần đọc đầu xác minh guard trước mọi fixture hoặc HTTP listener.
    truoc = await chup();
    const { rows: [owner] } = await db.truyVan(
      "SELECT id, vai_tro, chi_nhanh_id FROM nguoi_dung WHERE vai_tro = 'CHU_CHUOI' AND NOT bi_khoa ORDER BY id LIMIT 1"
    );
    assert.ok(owner, 'Cần chủ chuỗi hoạt động để cấp JWT QA');
    const { rowCount } = await db.truyVan(
      'SELECT id FROM nguoi_dung WHERE ho_ten LIKE $1 UNION ALL SELECT id FROM chi_nhanh WHERE ten LIKE $1',
      [ma + '%']
    );
    assert.equal(rowCount, 0, 'Mã nhận diện fixture phải mới');
    adapter.truyVan = theoDoi(db.truyVan);
    adapter.trongGiaoDich = theoDoi(db.trongGiaoDich);
    adapter.pool = { query: adapter.truyVan };
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    delete process.env.JWT_EXPIRES_IN;
    const app = require('../../src/app');
    const { kyToken } = require('../../src/middleware/auth');
    auth = kyToken(owner);
    server = createServer((req, res) => {
      if (!req.url.startsWith(duongDanRieng + '/')) {
        res.writeHead(404).end();
        return;
      }
      req.url = req.url.slice(duongDanRieng.length);
      app(req, res);
    });
    server.requestTimeout = 20000;
    logGoc = console.error;
    console.error = () => {};
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    origin = 'http://127.0.0.1:' + server.address().port + duongDanRieng;
  }

  async function goi(method, path, body, token = auth) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const r = await fetch(origin + path, {
      method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(18000),
    });
    return { status: r.status, body: await r.json() };
  }

  function tenMoi() {
    const ten = ma + '-' + (++soThuTu);
    tenDaDat.add(ten);
    return ten;
  }

  async function sdtMoi() {
    for (let i = 0; i < 20; i++) {
      const sdt = '09' + randomInt(100000000).toString().padStart(8, '0');
      if (sdtDaDat.has(sdt)) continue;
      const { rowCount } = await db.truyVan('SELECT id FROM nguoi_dung WHERE sdt = $1', [sdt]);
      if (rowCount === 0) {
        sdtDaDat.add(sdt);
        return sdt;
      }
    }
    throw new Error('Không cấp được số điện thoại fixture riêng');
  }

  function emailMoi() {
    return ma + '-' + (++soThuTu) + '@example.test';
  }

  async function bodyMoi(chiNhanhId) {
    return { ho_ten: tenMoi(), sdt: await sdtMoi(), mat_khau: matKhau, chi_nhanh_id: chiNhanhId };
  }

  async function taoChiNhanh(hoatDong = true) {
    const ten = ma + '-CN-' + (++soThuTu);
    const { rows: [row] } = await db.truyVan(
      'INSERT INTO chi_nhanh (ten, dia_chi, quan, dang_hoat_dong) VALUES ($1, $2, $3, $4) RETURNING id, ten',
      [ten, 'Fixture kiểm thử local', 'Fixture', hoatDong]
    );
    chiNhanhDaTao.set(row.id, row.ten);
    return row;
  }

  async function taoNhanVien(body) {
    const r = await goi('POST', '/api/nguoi-dung', body);
    assert.equal(r.status, 201);
    kiemTraNhanVien(r.body);
    idDaTao.add(r.body.id);
    return r.body;
  }

  async function taoTaiKhoanNgoaiPhamVi(vaiTro, hash) {
    assert.ok(['KHACH', 'CHU_CHUOI'].includes(vaiTro));
    const { rows: [row] } = await db.truyVan(
      `INSERT INTO nguoi_dung (ho_ten, sdt, email, mat_khau_hash, vai_tro)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, sdt, email`,
      [tenMoi(), await sdtMoi(), emailMoi(), hash, vaiTro]
    );
    taiKhoanNgoaiPhamVi.add(row.id);
    return row;
  }

  async function taoCa(client, nhanVien, chiNhanhId, trangThai) {
    assert.ok(idDaTao.has(nhanVien) && chiNhanhDaTao.has(chiNhanhId), 'Ca chỉ được gắn với fixture');
    const { rows: [row] } = await client.query(
      `INSERT INTO ca_lam (nguoi_dung_id, chi_nhanh_id, trang_thai, dong_luc, ghi_chu)
       VALUES ($1, $2, $3::varchar(10), CASE WHEN $3::varchar(10) = 'DA_DONG' THEN now() END, $4) RETURNING id`,
      [nhanVien, chiNhanhId, trangThai, ma]
    );
    caDaTao.add(row.id);
    return row.id;
  }

  async function docNhanVien(id) {
    assert.ok(idDaTao.has(id), 'Chỉ đọc hash bằng hàm này đối với tài khoản fixture');
    const { rows: [row] } = await db.truyVan('SELECT * FROM nguoi_dung WHERE id = $1', [id]);
    assert.ok(row, 'Thiếu nhân viên fixture');
    return row;
  }

  async function demSdt(sdt) {
    const { rows: [row] } = await db.truyVan('SELECT count(*) AS n FROM nguoi_dung WHERE sdt = ANY($1::text[])', [sdt]);
    return row.n;
  }

  async function doiKhoa(blockers, mauSql, loaiTru = []) {
    return db.voiQuanSat(async (observer) => {
      const han = performance.now() + 3300;
      while (performance.now() < han) {
        // Mỗi lần đọc nằm ngoài transaction để thấy trạng thái hoạt động mới nhất.
        const { rows: [row] } = await observer.query(
          `SELECT pid FROM pg_stat_activity
            WHERE datname = current_database() AND wait_event_type = 'Lock'
              AND query LIKE $2 AND NOT (pid = ANY($3::int[]))
              AND pg_blocking_pids(pid) && $1::int[]
            ORDER BY pid LIMIT 1`,
          [blockers, mauSql, loaiTru]
        );
        if (row) return row.pid;
        await doi(20);
      }
      assert.fail('Không quan sát được phiên PostgreSQL chờ khóa theo thứ tự yêu cầu');
    });
  }

  async function pid(client) {
    const { rows: [row] } = await client.query('SELECT pg_backend_pid() AS pid');
    return row.pid;
  }

  async function ketThuc() {
    mo = false;
    try {
      if (server?.listening) await new Promise((resolve) => server.close(resolve));
    } finally {
      await Promise.allSettled([...pending]);
      if (logGoc) console.error = logGoc;
    }
    if (!truoc) return;
    const branches = [...chiNhanhDaTao.keys()];
    // Dùng đồng thời giá trị đã giữ chỗ và ID chi nhánh fixture để nhận diện POST
    // đã commit dù HTTP bị ngắt. PATCH chỉ dùng tên và SĐT thuộc fixture đã giữ chỗ.
    const owners = [branches, [...tenDaDat], [...sdtDaDat]];
    const where = "vai_tro = 'QUAN_LY' AND chi_nhanh_id = ANY($1::bigint[]) AND ho_ten = ANY($2::text[]) AND sdt = ANY($3::text[])";
    try {
      if (branches.length || taiKhoanNgoaiPhamVi.size) {
        await db.donDepFixture(async (client) => {
          const { rows } = await client.query('SELECT id FROM nguoi_dung WHERE ' + where, owners);
          const users = rows.map((u) => u.id);
          await client.query(
            'DELETE FROM ca_lam WHERE id = ANY($1::bigint[]) AND ghi_chu = $2 AND chi_nhanh_id = ANY($3::bigint[]) AND nguoi_dung_id = ANY($4::bigint[])',
            [[...caDaTao], ma, branches, users]
          );
          await client.query('DELETE FROM nguoi_dung WHERE id = ANY($4::bigint[]) AND ' + where, [...owners, users]);
          await client.query(
            "DELETE FROM nguoi_dung WHERE id = ANY($1::bigint[]) AND vai_tro IN ('KHACH', 'CHU_CHUOI') AND ho_ten = ANY($2::text[]) AND sdt = ANY($3::text[])",
            [[...taiKhoanNgoaiPhamVi], owners[1], owners[2]]
          );
          await client.query('DELETE FROM chi_nhanh WHERE id = ANY($1::bigint[]) AND ten = ANY($2::text[])',
            [branches, [...chiNhanhDaTao.values()]]);
        });
      }
    } finally {
      const sau = await chup();
      const { rows: [con] } = await db.truyVan(
        `SELECT (SELECT count(*) FROM nguoi_dung WHERE id = ANY($1::bigint[]) OR ho_ten LIKE $4) AS nguoi_dung,
                (SELECT count(*) FROM chi_nhanh WHERE id = ANY($2::bigint[]) OR ten LIKE $4) AS chi_nhanh,
                (SELECT count(*) FROM ca_lam WHERE id = ANY($3::bigint[]) OR ghi_chu = $5) AS ca_lam`,
        [[...idDaTao, ...taiKhoanNgoaiPhamVi], branches, [...caDaTao], ma + '%', ma]
      );
      const bangDoi = BANG.filter((bang) => truoc[bang].sha256 !== sau[bang].sha256);
      console.log(JSON.stringify({
        snapshot: Object.fromEntries(BANG.map((bang) => [bang, {
          truoc: truoc[bang].soDong, sau: sau[bang].soDong, sha256Trung: !bangDoi.includes(bang),
        }])),
        fixtureCon: con,
      }));
      assert.deepEqual(bangDoi, [], 'Snapshot có bảng thay đổi');
      assert.deepEqual({ ...con }, { nguoi_dung: 0, chi_nhanh: 0, ca_lam: 0 }, 'Còn fixture sau cleanup');
    }
  }

  return {
    db, matKhau, batDau, ketThuc, goi, tenMoi, sdtMoi, emailMoi, bodyMoi, taoChiNhanh,
    taoNhanVien, taoTaiKhoanNgoaiPhamVi, taoCa, docNhanVien, demSdt, doiKhoa, pid, idDaTao,
  };
}

module.exports = { taoMoiTruong, bam, kiemTraLoi, kiemTraNhanVien };
