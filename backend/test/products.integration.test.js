const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { taoMoiTruong, BANG_DANH_MUC, bam } = require('./support/productIntegration');

const batSql = process.env.N36_PRODUCT_SQL_TEST === '1';
const mon = '/api/mon';
const thieu = Number.MAX_SAFE_INTEGER;
let qa;
let f;
let owner;
let managerA;
let managerB;
let customer;

before(async () => {
  if (!batSql) return;
  qa = taoMoiTruong();
  f = await qa.batDau();
  owner = f.kyToken(f.owner);
  managerA = f.kyToken(f.managerA);
  managerB = f.kyToken(f.managerB);
  customer = f.kyToken(f.customer);
  const { rowCount } = await qa.db.truyVan(
    'SELECT id FROM mon WHERE id = $1 UNION ALL SELECT id FROM chi_nhanh WHERE id = $1 UNION ALL SELECT id FROM nguoi_dung WHERE id = $1',
    [thieu]
  );
  assert.equal(rowCount, 0, 'Cần một ID hợp lệ chưa tồn tại để kiểm thử');
});

after(async () => {
  await qa?.ketThuc();
});

function ca(name, run) {
  test(name, { skip: !batSql && 'Chỉ chạy khi N36_PRODUCT_SQL_TEST=1' }, async () => {
    try {
      await run();
    } catch (err) {
      if (!/^[0-9A-Z]{5}$/.test(err.code ?? '')) throw err;
      throw new Error('PostgreSQL integration thất bại, SQLSTATE=' + err.code);
    }
  });
}

function get(path = mon, token = owner) {
  return qa.goi('GET', path, token);
}

function duongDan(id, cn) {
  return mon + '/' + id + '/chi-nhanh/' + cn;
}

function put(id, cn, body, token = owner) {
  return qa.goi('PUT', duongDan(id, cn), token, body);
}

function patch(id, cn, body, token = managerA) {
  return qa.goi('PATCH', duongDan(id, cn) + '/het-hang', token, body);
}

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.equal(r.body.error.code, code);
}

function cauHinh(mon_id, chi_nhanh_id, gia_co_ban, het_hang) {
  return { mon_id, chi_nhanh_id, gia_co_ban, het_hang };
}

function kiemTraConfig(r, expected) {
  assert.deepEqual(r, { status: 200, body: expected });
}

async function docCauHinh(id, cn) {
  return (await qa.db.truyVan(
    'SELECT mon_id, chi_nhanh_id, gia_co_ban, het_hang FROM mon_chi_nhanh WHERE mon_id = $1 AND chi_nhanh_id = $2',
    [id, cn]
  )).rows;
}

// Oracle đọc hai bảng độc lập trong một snapshot ổn định. Việc ghép phạm vi,
// lọc danh mục và sắp thứ tự để so sánh được thực hiện bằng JavaScript.
async function oracle(cn, filter = {}) {
  const { rows: items, prices } = await qa.db.voiClient(async (client) => {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    try {
      const { rows } = await client.query('SELECT * FROM mon WHERE ten LIKE $1', [qa.marker + '%']);
      const { rows: prices } = await client.query(
        'SELECT mon_id, chi_nhanh_id, gia_co_ban, het_hang FROM mon_chi_nhanh WHERE mon_id = ANY($1::bigint[])',
        [rows.map((m) => m.id)]
      );
      return { rows, prices };
    } finally {
      await client.query('ROLLBACK');
    }
  });
  return items.filter((m) =>
    (filter.nhom === undefined || m.nhom_mon_id === filter.nhom) &&
    (filter.ban === undefined || m.dang_ban === filter.ban) &&
    (filter.ten === undefined || m.ten.toLowerCase().includes(filter.ten.toLowerCase()))
  ).flatMap((m) => {
    const cuaMon = prices.filter((p) => p.mon_id === m.id && (cn === null || p.chi_nhanh_id === cn));
    return (cuaMon.length ? cuaMon : [cauHinh(m.id, null, null, null)])
      .map(({ chi_nhanh_id, gia_co_ban, het_hang }) => ({
        ...m, tao_luc: m.tao_luc.toISOString(), chi_nhanh_id, gia_co_ban, het_hang,
      }));
  });
}

function kiemTraDanhSach(r, expected) {
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body));
  const chuanHoa = (rows) => rows.map((m) => Object.fromEntries(Object.entries(m).sort(([a], [b]) => a.localeCompare(b))))
    .sort((a, b) => a.id - b.id || (a.chi_nhanh_id ?? 0) - (b.chi_nhanh_id ?? 0));
  const fixtureRows = r.body.filter((m) => m.ten.startsWith(qa.marker));
  assert.equal(bam(chuanHoa(fixtureRows)), bam(chuanHoa(expected)), 'GET món khác oracle fixture');
  return fixtureRows;
}

ca('C14-SQL-01 · GET chủ chuỗi toàn chuỗi/chỉ định, quản lý tự giới hạn và query sai', async () => {
  const a = await oracle(f.a);
  const b = await oracle(f.b);
  const all = kiemTraDanhSach(await get(), await oracle(null));
  assert.deepEqual(all.filter((m) => m.id === f.match.id).map((m) => m.chi_nhanh_id).sort((x, y) => x - y), [f.a, f.b]);
  kiemTraDanhSach(await get(mon + '?chi_nhanh_id=' + f.b), b);
  for (const path of [mon, mon + '?chi_nhanh_id=' + f.a]) {
    const r = await get(path, managerA);
    kiemTraDanhSach(r, a);
    assert.ok(r.body.every((m) => m.chi_nhanh_id === f.a || m.chi_nhanh_id === null));
  }
  kiemTraDanhSach(await get(mon, managerB), b);
  kiemTraLoi(await get(mon + '?chi_nhanh_id=' + f.b, managerA), 403, 'FORBIDDEN');
  const unsafe = f.kyToken(f.managerUnsafe);
  kiemTraLoi(await get(mon, unsafe), 403, 'FORBIDDEN');
  kiemTraLoi(await patch(f.match.id, f.a, { het_hang: true }, unsafe), 403, 'FORBIDDEN');
  for (const query of ['0', '-1', '1.5', '', '9007199254740992', '1&chi_nhanh_id=2']) {
    kiemTraLoi(await get(mon + '?chi_nhanh_id=' + query, managerA), 400, 'VALIDATION');
  }
});

ca('C14-SQL-02 · Bộ lọc kết hợp, chỉ tìm tên và LEFT JOIN không lấy giá chi nhánh khác', async () => {
  const path = mon + '?chi_nhanh_id=' + f.a + '&nhom_mon_id=' + f.g + '&dang_ban=true&q=kEyWoRd';
  const filtered = kiemTraDanhSach(await get(path, managerA), await oracle(f.a, { nhom: f.g, ban: true, ten: 'keyword' }));
  assert.deepEqual(filtered.map((m) => m.id), [f.match.id]);
  const all = kiemTraDanhSach(await get(mon, managerA), await oracle(f.a));
  const unconfigured = all.find((m) => m.id === f.onlyB.id);
  assert.deepEqual([unconfigured.gia_co_ban, unconfigured.het_hang, unconfigured.chi_nhanh_id], [null, null, null]);
  assert.equal((await docCauHinh(f.onlyB.id, f.b))[0].gia_co_ban, 48000);
});

ca('C14-SQL-03 · JWT cũ sau điều chuyển SQL fixture dùng chi nhánh mới', async () => {
  const tokenCu = f.kyToken(f.moving);
  kiemTraDanhSach(await get(mon, tokenCu), await oracle(f.a));
  const move = await qa.db.truyVan(
    "UPDATE nguoi_dung SET chi_nhanh_id = $1 WHERE id = $2 AND ho_ten = $3 AND vai_tro = 'QUAN_LY'",
    [f.b, f.moving.id, f.moving.ho_ten]
  );
  assert.equal(move.rowCount, 1);
  kiemTraDanhSach(await get(mon, tokenCu), await oracle(f.b));
  kiemTraLoi(await get(mon + '?chi_nhanh_id=' + f.a, tokenCu), 403, 'FORBIDDEN');
  kiemTraLoi(await patch(f.match.id, f.a, { het_hang: true }, tokenCu), 403, 'FORBIDDEN');
  kiemTraConfig(await patch(f.match.id, f.b, { het_hang: true }, tokenCu), cauHinh(f.match.id, f.b, 42000, true));
  assert.deepEqual(await docCauHinh(f.match.id, f.b), [cauHinh(f.match.id, f.b, 42000, true)]);
});

ca('C14-SQL-04 · Năm GET quản trị, quyền vai trò và trạng thái token', async () => {
  for (const path of ['/api/nhom-mon', mon, '/api/nhom-tuy-chon', '/api/tuy-chon', '/api/topping']) {
    assert.equal((await get(path, owner)).status, 200);
    assert.equal((await get(path, managerA)).status, 200);
    kiemTraLoi(await get(path, customer), 403, 'FORBIDDEN');
  }
  const hetHan = jwt.sign({ sub: f.owner.id }, process.env.JWT_SECRET, { expiresIn: -1 });
  const khongCon = f.kyToken({ id: thieu, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null });
  for (const token of [null, 'invalid', hetHan, khongCon]) {
    kiemTraLoi(await get(mon, token), 401, 'UNAUTHORIZED');
  }
  kiemTraLoi(await get(mon, f.kyToken(f.locked)), 403, 'TAI_KHOAN_BI_KHOA');
});

ca('C14-SQL-05 · Quản lý và khách bị chặn cả 14 route ghi, snapshot danh mục giữ nguyên', async () => {
  const datTen = (suffix) => qa.marker + '-Denied-' + suffix;
  const routes = [
    ['POST', '/api/nhom-mon', { ten: datTen('G') }],
    ['PUT', '/api/nhom-mon/' + f.g, { ten: datTen('G-edit'), thu_tu: 1, dang_hien: true }],
    ['DELETE', '/api/nhom-mon/' + f.emptyGroup],
    ['POST', mon, { ten: datTen('M'), nhom_mon_id: f.g, dang_ban: true }],
    ['PUT', mon + '/' + f.match.id, { ten: datTen('M-edit'), nhom_mon_id: f.g }],
    ['DELETE', mon + '/' + f.fresh.id],
    ['POST', '/api/nhom-tuy-chon', { ten: datTen('OG') }],
    ['PUT', '/api/nhom-tuy-chon/' + f.optionGroup.id, { ten: datTen('OG-edit') }],
    ['POST', '/api/tuy-chon', { ten: datTen('O'), nhom_tuy_chon_id: f.optionGroup.id, phu_thu: 1000 }],
    ['PUT', '/api/tuy-chon/' + f.option.id, { ten: datTen('O-edit'), nhom_tuy_chon_id: f.optionGroup.id, phu_thu: 1500 }],
    ['POST', '/api/topping', { ten: datTen('T'), gia: 1000 }],
    ['PUT', '/api/topping/' + f.topping.id, { ten: datTen('T-edit'), gia: 2000 }],
    ['PUT', mon + '/' + f.match.id + '/tuy-chon', { nhom_tuy_chon_ids: [f.optionGroup.id] }],
    ['PUT', mon + '/' + f.match.id + '/topping', { topping_ids: [f.topping.id] }],
  ];
  const truoc = await qa.chupSnapshot(BANG_DANH_MUC);
  for (const [method, path, body] of routes) {
    for (const token of [managerA, customer]) {
      kiemTraLoi(await qa.goi(method, path, token, body), 403, 'FORBIDDEN');
    }
  }
  assert.deepEqual(await qa.chupSnapshot(BANG_DANH_MUC), truoc, 'Các request bị từ chối không được ghi dữ liệu');
  console.log('C14 RBAC: 28 request ghi bị chặn; snapshot 8 bảng danh mục trùng');
});

ca('C14-SQL-06 · PUT tạo/cập nhật giá, biên, mặc định và cờ tường minh trên PostgreSQL', async () => {
  const id = f.fresh.id;
  for (const cn of [f.a, f.b]) assert.deepEqual(await docCauHinh(id, cn), []);
  const cases = [
    [id, f.a, { gia_co_ban: 0 }, 0, false],
    [id, f.b, { gia_co_ban: 10000000, het_hang: true }, 10000000, true],
    [id, f.a, { gia_co_ban: 35000 }, 35000, false],
    [id, f.b, { gia_co_ban: 36000 }, 36000, true],
    [id, f.b, { gia_co_ban: 37000, het_hang: false }, 37000, false],
    [id, f.b, { gia_co_ban: 38000, het_hang: true }, 38000, true],
  ];
  for (const [monId, cn, body, gia, het] of cases) {
    const expected = cauHinh(monId, cn, gia, het);
    kiemTraConfig(await put(monId, cn, body), expected);
    assert.deepEqual(await docCauHinh(monId, cn), [expected]);
  }
});

ca('C14-SQL-07 · PUT FK thật, giới hạn quyền và validation không làm đổi dữ liệu', async () => {
  const { rows } = await qa.db.truyVan(
    "SELECT conname FROM pg_constraint WHERE conrelid = 'mon_chi_nhanh'::regclass AND contype = 'f' ORDER BY conname"
  );
  assert.deepEqual(rows.map((row) => row.conname), ['fk_mcn_chi_nhanh', 'fk_mcn_mon']);
  const missingMon = await put(thieu, f.a, { gia_co_ban: 30000 });
  const missingBranch = await put(f.match.id, thieu, { gia_co_ban: 30000 });
  kiemTraLoi(missingMon, 404, 'NOT_FOUND');
  assert.equal(missingMon.body.error.message, 'Mon khong ton tai');
  kiemTraLoi(missingBranch, 404, 'NOT_FOUND');
  assert.equal(missingBranch.body.error.message, 'Chi nhanh khong ton tai');
  const truoc = await docCauHinh(f.match.id, f.a);
  for (const token of [managerA, customer]) {
    for (const cn of [f.a, f.b]) kiemTraLoi(await put(f.match.id, cn, { gia_co_ban: 30000 }, token), 403, 'FORBIDDEN');
  }
  for (const body of [{}, { gia_co_ban: '12' }, { gia_co_ban: null }, { gia_co_ban: 1.5 },
    { gia_co_ban: 12, het_hang: 'true' }, { gia_co_ban: 12, extra: 1 }]) {
    kiemTraLoi(await put(f.match.id, f.a, body), 400, 'VALIDATION');
  }
  for (const gia_co_ban of [-1, 10000001]) {
    kiemTraLoi(await put(f.match.id, f.a, { gia_co_ban }), 400, 'GIA_KHONG_HOP_LE');
  }
  kiemTraLoi(await put('9007199254740992', f.a, { gia_co_ban: 1 }), 400, 'VALIDATION');
  kiemTraLoi(await put(f.match.id, '0', { gia_co_ban: 1 }), 400, 'VALIDATION');
  assert.deepEqual(await docCauHinh(f.match.id, f.a), truoc);
  assert.deepEqual(await docCauHinh(thieu, f.a), []);
  assert.deepEqual(await docCauHinh(f.match.id, thieu), []);
});

ca('C14-SQL-08 · PATCH quyền, idempotent, payload sai, không tạo dòng và không sửa giá', async () => {
  const id = f.match.id;
  assert.deepEqual(await docCauHinh(id, f.a), [cauHinh(id, f.a, 30000, true)]);
  for (const [cn, gia, flag, token] of [
    [f.a, 30000, false, managerA], [f.a, 30000, false, managerA],
    [f.a, 30000, true, owner], [f.b, 42000, false, owner], [f.b, 42000, true, managerB],
  ]) {
    const expected = cauHinh(id, cn, gia, flag);
    kiemTraConfig(await patch(id, cn, { het_hang: flag }, token), expected);
    assert.deepEqual(await docCauHinh(id, cn), [expected]);
  }
  for (const token of [managerA, customer]) kiemTraLoi(await patch(id, f.b, { het_hang: false }, token), 403, 'FORBIDDEN');
  for (const body of [{}, { het_hang: 'false' }, { het_hang: null }, { het_hang: false, gia_co_ban: 30000 },
    { het_hang: false, extra: 1 }]) {
    kiemTraLoi(await patch(id, f.a, body), 400, 'VALIDATION');
  }
  kiemTraLoi(await patch(f.onlyB.id, f.a, { het_hang: true }), 404, 'NOT_FOUND');
  assert.deepEqual(await docCauHinh(f.onlyB.id, f.a), []);
  assert.deepEqual(await docCauHinh(id, f.a), [cauHinh(id, f.a, 30000, true)]);
  assert.deepEqual(await docCauHinh(id, f.b), [cauHinh(id, f.b, 42000, true)]);
});

ca('C14-SQL-09 · Menu công khai đúng giá/cờ và mount không ảnh hưởng API chi nhánh/bàn', async () => {
  for (const cn of [f.a, f.b]) {
    const r = await get('/api/menu?chi_nhanh_id=' + cn, null);
    assert.equal(r.status, 200);
    assert.equal(r.body.chi_nhanh.id, cn);
    const actual = r.body.nhom.flatMap((g) => g.mon).map(({ id, gia, het_hang }) => ({ id, gia, het_hang }))
      .sort((a, b) => a.id - b.id);
    const expected = (await oracle(cn)).filter((m) => m.dang_ban && m.chi_nhanh_id === cn)
      .map((m) => ({ id: m.id, gia: m.gia_co_ban, het_hang: m.het_hang })).sort((a, b) => a.id - b.id);
    assert.deepEqual(actual, expected);
    assert.equal(actual.find((m) => m.id === f.match.id).het_hang, true);
    assert.ok(!actual.some((m) => m.id === f.stopped.id));
  }
  const branches = await get('/api/chi-nhanh', managerA);
  assert.equal(branches.status, 200);
  assert.deepEqual(branches.body.map(({ id }) => id), [f.a]);
  assert.deepEqual(await get('/api/chi-nhanh/' + f.a + '/ban', managerA), { status: 200, body: [] });
});

const MAU_SQL = {
  PUT: 'INSERT INTO mon_chi_nhanh (mon_id%',
  PATCH: 'UPDATE mon_chi_nhanh SET het_hang = $3%',
};

function guiVaGiu(tasks, method) {
  const task = method === 'PUT'
    ? put(f.race.id, f.a, { gia_co_ban: 35000 })
    : patch(f.race.id, f.a, { het_hang: true });
  tasks.push(task);
  task.catch(() => {});
}

for (const methods of [['PUT', 'PATCH'], ['PATCH', 'PUT']]) {
  const [first, second] = methods;
  const idCa = first === 'PUT' ? 'C14-SQL-10' : 'C14-SQL-11';
  ca(idCa + ' · Khóa thật ' + first + ' ghi trước ' + second, async () => {
    const id = f.race.id;
    const cn = f.a;
    const reset = await qa.db.truyVan(
      'UPDATE mon_chi_nhanh SET gia_co_ban = 30000, het_hang = FALSE WHERE mon_id = $1 AND chi_nhanh_id = $2',
      [id, cn]
    );
    assert.equal(reset.rowCount, 1);
    assert.deepEqual(await docCauHinh(id, cn), [cauHinh(id, cn, 30000, false)]);
    const tasks = [];
    let bangChung;
    try {
      await qa.db.trongGiaoDich(async (gate) => {
        const { rows: [{ pid }] } = await gate.query('SELECT pg_backend_pid() AS pid');
        await gate.query('SELECT mon_id FROM mon_chi_nhanh WHERE mon_id = $1 AND chi_nhanh_id = $2 FOR UPDATE', [id, cn]);
        guiVaGiu(tasks, first);
        const waiter1 = await qa.doiKhoa([pid], MAU_SQL[first]);
        guiVaGiu(tasks, second);
        const waiter2 = await qa.doiKhoa([pid, waiter1.pid], MAU_SQL[second], [waiter1.pid]);
        assert.equal(new Set([pid, waiter1.pid, waiter2.pid]).size, 3);
        bangChung = { gatePid: pid, [first]: waiter1, [second]: waiter2 };
      });
      const [r1, r2] = await Promise.all(tasks);
      const trungGian = first === 'PUT' ? cauHinh(id, cn, 35000, false) : cauHinh(id, cn, 30000, true);
      const cuoi = cauHinh(id, cn, 35000, true);
      kiemTraConfig(r1, trungGian);
      kiemTraConfig(r2, cuoi);
      assert.deepEqual(await docCauHinh(id, cn), [cuoi]);
      console.log(JSON.stringify({
        ca: idCa, thuTuGhi: methods, ...bangChung,
        response: [r1, r2].map(({ status, body }) => ({ status, gia: body.gia_co_ban, hetHang: body.het_hang })),
        cuoi: { gia: cuoi.gia_co_ban, hetHang: cuoi.het_hang }, soDong: 1,
      }));
    } finally {
      // Transaction giữ gate đã commit hoặc rollback trước khi đợi HTTP.
      await Promise.allSettled(tasks);
    }
  });
}

ca('C14-SQL-12 · PUT tuần tự sau PATCH giữ cờ mới nhất', async () => {
  const id = f.race.id;
  const cn = f.a;
  kiemTraConfig(await put(id, cn, { gia_co_ban: 30000, het_hang: false }), cauHinh(id, cn, 30000, false));
  kiemTraConfig(await patch(id, cn, { het_hang: true }), cauHinh(id, cn, 30000, true));
  kiemTraConfig(await put(id, cn, { gia_co_ban: 35000 }), cauHinh(id, cn, 35000, true));
  assert.deepEqual(await docCauHinh(id, cn), [cauHinh(id, cn, 35000, true)]);
});
