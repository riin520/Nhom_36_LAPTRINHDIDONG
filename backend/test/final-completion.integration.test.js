const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');

test('BE-06 HTTP and PostgreSQL isolated acceptance', {
  skip: process.env.N36_FINAL_BACKEND_QA !== '1' && 'requires disposable PostgreSQL runner',
}, async t => {
  const url = new URL(process.env.DATABASE_URL);
  const port = Number(process.env.N36_FINAL_BACKEND_QA_PORT);
  assert.equal(url.host, '127.0.0.1:' + port);
  assert.ok(port >= 49152 && port <= 65535);
  assert.equal(url.username, 'n36_completion_fixture');
  assert.equal(url.pathname, '/n36_completion_qa');

  const db = require('../src/db');
  const { pool } = db;
  t.after(() => pool.end());
  async function row(sql, params) {
    return (await pool.query(sql, params)).rows[0];
  }
  const identity = await row(
    "SELECT current_database() AS db, current_user AS usr, host(inet_server_addr()) AS addr," +
    " inet_server_port() AS port, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS superuser"
  );
  assert.deepEqual(identity, { db: 'n36_completion_qa', usr: 'n36_completion_fixture',
    addr: '127.0.0.1', port, superuser: false });
  t.diagnostic(JSON.stringify(identity));

  // Pause a real create after pricing and before it takes the voucher foreign-key lock in the configuration race.
  const transaction = db.trongGiaoDich;
  let beforeOrderInsert;
  let afterVoucherUpdate;
  db.trongGiaoDich = callback => transaction(client => callback({
    async query(sql, args) {
      const update = /^UPDATE ma_giam_gia\s+SET da_dung/i.test(sql);
      if (beforeOrderInsert && /^INSERT INTO don_hang\s/i.test(sql)) await beforeOrderInsert();
      const result = await client.query(sql, args);
      if (update && afterVoucherUpdate) await afterVoucherUpdate(client, result);
      return result;
    },
  }));
  const server = require('../src/app').listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const endpoint = 'http://127.0.0.1:' + server.address().port;
  const { kyToken } = require('../src/middleware/auth');
  let evidence = t;

  async function http(method, path, body, token, status, code) {
    const response = await fetch(endpoint + path, {
      method, signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json();
    const input = body ? { ...body, ...(body.ma_client && { ma_client: '[fixture key]' }) } : null;
    evidence.diagnostic(JSON.stringify({ method, path, request: input, status: response.status, response: data }));
    assert.equal(response.status, status);
    if (code) assert.equal(data.error?.code ?? data.loi?.code, code);
    return data;
  }

  async function account(name, role, branch, index) {
    return row(
      'INSERT INTO nguoi_dung (ho_ten,sdt,mat_khau_hash,vai_tro,chi_nhanh_id) VALUES($1,$2,$3,$4,$5) RETURNING *',
      [name, '098000010' + index, 'fixture-auth-disabled', role, branch]
    );
  }
  const owner = kyToken(await account('QA owner', 'CHU_CHUOI', null, 0));
  const member = kyToken(await account('QA member', 'KHACH', null, 4));
  const branches = [];
  for (let i = 1; i <= 3; i++) {
    const cn = await row(
      'INSERT INTO chi_nhanh (ten,dia_chi,quan) VALUES($1,$2,$3) RETURNING id', ['QA CN ' + i, 'QA street', 'QA']);
    const manager = await account('QA manager ' + i, 'QUAN_LY', cn.id, i);
    const ban = await row('INSERT INTO ban (chi_nhanh_id,ten_ban) VALUES($1,$2) RETURNING id', [cn.id,'QA ban']);
    await pool.query('INSERT INTO ca_lam (chi_nhanh_id,nguoi_dung_id) VALUES($1,$2)', [cn.id, manager.id]);
    branches.push({ ...cn, ban: ban.id, manager: kyToken(manager) });
  }
  const [a, b, c] = branches;
  const group = await row("INSERT INTO nhom_mon (ten) VALUES ('QA Group') RETURNING id");
  const voucherPath = '/api/ma-giam-gia';
  const orderPath = '/api/don-hang';
  const period = {
    loai_giam: 'SO_TIEN', gia_tri: 20000, don_toi_thieu: 0, giam_toi_da: null,
    tu_luc: '2000-01-01T00:00:00Z', den_luc: '2098-01-01T00:00:00Z', so_luot_toi_da: 20,
  };
  const multi = { pham_vi: 'CHI_NHANH', chi_nhanh_ids: [b.id, a.id] };
  const newVoucher = (name, extra = {}, status = 201, code) =>
    http('POST', voucherPath, { ma: name, ...period, ...extra }, owner, status, code);
  const sqlVoucher = name => row('SELECT id, da_dung, so_luot_toi_da FROM ma_giam_gia WHERE ma=$1', [name]);
  const countOrders = () => row('SELECT count(*)::int AS orders FROM don_hang');
  const order = (body, ma, other = {}) => ({
    ...body, ma_client: randomUUID(), ...(ma && { ma_giam_gia: ma }), ...other,
  });
  let product;
  let tp1, tp2;

  await t.test('BE-04 default, custom and zero prices with atomic scoped catalog operations', async st => {
    evidence = st;
    product = await http('POST', '/api/mon', { ten: 'QA Main', nhom_mon_id: group.id,
      cau_hinh_gia: { pham_vi: 'TOAN_CHUOI', gia_mac_dinh: 100000,
        gia_ngoai_le: [{ chi_nhanh_id: c.id, gia_co_ban: 0 }] } }, owner, 201);
    assert.deepEqual(product.gia_chi_nhanh.map(p => p.gia_co_ban).sort((x,y) => x-y), [0,100000,100000]);
    const subset = await http('POST', '/api/mon', { ten: 'QA Subset', nhom_mon_id: group.id,
      cau_hinh_gia: { ...multi, gia_mac_dinh: 20000 } }, owner, 201);
    assert.equal(subset.gia_chi_nhanh.length, 2);
    await http('POST', '/api/mon', { ten: 'QA Rollback', nhom_mon_id: group.id,
      cau_hinh_gia: { ...multi, gia_mac_dinh: 20000, gia_ngoai_le: [{ chi_nhanh_id: c.id, gia_co_ban: 1 }] } },
      owner, 400, 'VALIDATION');
    assert.equal(await row("SELECT id FROM mon WHERE ten='QA Rollback'"), undefined);
    await http('POST', '/api/mon', { ten: 'QA FK rollback', nhom_mon_id: group.id,
      cau_hinh_gia: { pham_vi: 'CHI_NHANH', chi_nhanh_ids: [a.id,99999], gia_mac_dinh: 20000 } }, owner, 404, 'NOT_FOUND');
    assert.equal(await row("SELECT id FROM mon WHERE ten='QA FK rollback'"), undefined);
    await http('PATCH', '/api/mon/' + subset.id + '/chi-nhanh/' + b.id + '/het-hang', { het_hang: true }, b.manager, 200);
    const bulkPath = '/api/mon/' + subset.id + '/gia-chi-nhanh';
    await http('PUT', bulkPath, { ...multi, gia_mac_dinh: 30000 }, b.manager, 403, 'FORBIDDEN');
    await http('PUT', bulkPath, { pham_vi: 'CHI_NHANH', chi_nhanh_ids: [b.id], gia_mac_dinh: 30000 }, owner, 200);
    const stored = (await pool.query(
      'SELECT chi_nhanh_id, gia_co_ban, het_hang FROM mon_chi_nhanh WHERE mon_id=$1 ORDER BY chi_nhanh_id',
      [subset.id])).rows;
    assert.deepEqual(stored, [
      { chi_nhanh_id: a.id, gia_co_ban: 20000, het_hang: false },
      { chi_nhanh_id: b.id, gia_co_ban: 30000, het_hang: true }]);
    st.diagnostic(JSON.stringify({ catalogOracle: stored }));
    for (const cn of [a,b,c]) {
      const menu = await http('GET', '/api/menu?chi_nhanh_id=' + cn.id, undefined, null, 200);
      const hasSubset = JSON.stringify(menu).includes('QA Subset');
      assert.equal(hasSubset, cn !== c);
    }
    tp1 = await row("INSERT INTO topping (ten,gia) VALUES ('QA extra 1',5000) RETURNING id");
    tp2 = await row("INSERT INTO topping (ten,gia) VALUES ('QA extra 2',7000) RETURNING id");
    await pool.query('INSERT INTO mon_topping VALUES ($1,$2),($1,$3)', [product.id,tp1.id,tp2.id]);
  });

  const cart = (cn, extra = {}) => ({ ban_id: cn.ban, items: [{ mon_id: product.id, so_luong: 1, ...extra }] });
  const check = (cn, ma, code) => http('POST', voucherPath + '/kiem-tra', { ...cart(cn), ma }, null, 200, code);
  const quote = (body, ma, status = 200, code) =>
    http('POST', orderPath + '/tam-tinh', { ...body, ma_giam_gia: ma }, null, status, code);

  await t.test('BE-01/02 scopes, authorization, dashboard, status and validation', async st => {
    evidence = st;
    const global = await newVoucher('QA-GLOBAL');
    assert.equal(global.pham_vi, 'TOAN_CHUOI');
    assert.deepEqual(global.chi_nhanh_ids, []);
    await newVoucher('QA-ONE', { chi_nhanh_id: a.id });
    const scoped = await newVoucher('QA-MULTI', multi);
    assert.deepEqual(scoped.chi_nhanh_ids, [a.id,b.id]);
    assert.equal(scoped.chi_nhanh_id, a.id);
    for (const bad of [[], [a.id,a.id], [a.id,0]]) {
      await newVoucher('QA-BAD', { ...multi, chi_nhanh_ids: bad }, 400, 'VALIDATION');
    }
    await newVoucher('QA-INVALID-CN', { ...multi, chi_nhanh_ids: [a.id,99999] }, 404, 'CHI_NHANH_KHONG_TON_TAI');
    assert.equal(await sqlVoucher('QA-INVALID-CN'), undefined);
    await newVoucher('QA-MIX', { ...multi, chi_nhanh_id: null }, 400, 'VALIDATION');
    assert.equal((await check(b, 'QA-GLOBAL')).hop_le, true);
    assert.equal((await check(b, 'QA-MULTI')).hop_le, true);
    await check(c, 'QA-MULTI', 'MA_KHONG_AP_DUNG');
    await check(b, 'QA-ONE', 'MA_KHONG_AP_DUNG');
    const aList = await http('GET', voucherPath, undefined, a.manager, 200);
    const bList = await http('GET', voucherPath, undefined, b.manager, 200);
    const cList = await http('GET', voucherPath, undefined, c.manager, 200);
    assert.deepEqual(aList.map(x => x.ma).sort(), ['QA-GLOBAL','QA-MULTI','QA-ONE']);
    assert.deepEqual(bList.map(x => x.ma).sort(), ['QA-GLOBAL','QA-MULTI']);
    assert.deepEqual(cList.map(x => x.ma), ['QA-GLOBAL']);
    for (const cn of [a,b,c]) {
      const data = await http('GET', '/api/bao-cao/tong-quan', undefined, cn.manager, 200);
      assert.equal(data.so_ma_dang_ap_dung, cn === a ? 3 : cn === b ? 2 : 1);
    }
    await http('POST', voucherPath, { ma: 'QA-NO', ...period }, b.manager, 403, 'FORBIDDEN');
    const idPath = voucherPath + '/' + scoped.id;
    await http('PUT', idPath, { ...period, ...multi }, b.manager, 403, 'FORBIDDEN');
    await http('PATCH', idPath + '/bat-tat', { dang_bat: false }, b.manager, 403, 'FORBIDDEN');
    await http('PUT', idPath, { ...period, ...multi }, owner, 409, 'MA_DANG_AP_DUNG');
    await http('PATCH', idPath + '/bat-tat', { dang_bat: false }, owner, 200);
    await check(b,'QA-MULTI','MA_TAT');
    await http('PUT', idPath, { ...period, chi_nhanh_id: null }, owner, 400, 'VALIDATION');
    await http('PUT', idPath, { ...period, ...multi }, owner, 200);
    await http('PATCH', idPath + '/bat-tat', { dang_bat: true }, owner, 200);
    for (const [name, times] of [
      ['QA-OLD', { tu_luc: '2000-01-01T00:00:00Z', den_luc: '2001-01-01T00:00:00Z' }],
      ['QA-FUTURE', { tu_luc: '2097-01-01T00:00:00Z', den_luc: '2098-01-01T00:00:00Z' }],
    ]) {
      const v = await newVoucher(name, times);
      await http('PUT', voucherPath + '/' + v.id, { ...period, ...times, chi_nhanh_id: null }, owner, 200);
      await check(b,name,'MA_HET_HAN');
    }
  });

  await t.test('BE-01/03 topping quantity, total, snapshot, guarded price and replay', async st => {
    evidence = st;
    const body = { ...cart(a), items: [{ mon_id: product.id, so_luong: 2,
      topping: [{ id: tp1.id, so_luong: 5 }, { id: tp2.id, so_luong: 2 }] }] };
    const expected = { tong_tien_hang: 278000, tien_giam: 20000, thanh_tien: 258000 };
    const q = await quote(body, 'QA-MULTI');
    assert.deepEqual(q.bao_gia_du_kien, expected);
    const checkResult = await http('POST', voucherPath + '/kiem-tra', { ...body, ma: 'QA-MULTI' }, null, 200);
    assert.equal(checkResult.thanh_tien, 258000);
    const before = await countOrders();
    const pricePath = '/api/mon/' + product.id + '/chi-nhanh/' + a.id;
    await http('PUT', pricePath, { gia_co_ban: 101000 }, owner, 200);
    await http('POST', orderPath, order(body, 'QA-MULTI', { bao_gia_du_kien: q.bao_gia_du_kien }),
      member, 409, 'BAO_GIA_DA_THAY_DOI');
    assert.deepEqual(await countOrders(), before);
    assert.equal((await sqlVoucher('QA-MULTI')).da_dung, 0);
    await http('PUT', pricePath, { gia_co_ban: 100000 }, owner, 200);
    for (const topping of [
      [{ id: tp1.id, so_luong: 0 }], [{ id: tp1.id, so_luong: 6 }], [{ id: tp1.id, so_luong: 1.5 }],
      [{ id: tp1.id, so_luong: '1' }], [{ id: -1, so_luong: 1 }],
      [{ id: tp1.id, so_luong: 1 }, { id: tp1.id, so_luong: 2 }],
    ]) await quote(cart(a,{ topping }), 'QA-MULTI', 400,'TOPPING_KHONG_HOP_LE');
    await quote(cart(a,{ topping: [], topping_id: [] }), null, 400, 'TOPPING_KHONG_HOP_LE');
    for (const so_luong of [1,2,3,4,5]) {
      const priced = await quote(cart(a,{ topping: [{ id: tp1.id, so_luong }] }), null);
      assert.equal(priced.thanh_tien, 100000 + 5000 * so_luong);
    }
    const request = order(body, 'QA-MULTI', { bao_gia_du_kien: expected });
    const created = await http('POST', orderPath, request, member, 201);
    assert.equal(created.thanh_tien, 258000);
    const opts = (await pool.query(
      'SELECT topping_id, ten_snapshot, phu_thu_snapshot, so_luong_topping FROM chi_tiet_don_tuy_chon l ' +
      'JOIN chi_tiet_don d ON d.id=l.chi_tiet_don_id WHERE d.don_hang_id=$1 ORDER BY topping_id', [created.id])).rows;
    assert.deepEqual(opts, [
      { topping_id: tp1.id, so_luong_topping: 5, phu_thu_snapshot: 5000, ten_snapshot: 'QA extra 1' },
      { topping_id: tp2.id, so_luong_topping: 2, phu_thu_snapshot: 7000, ten_snapshot: 'QA extra 2' },
    ]);
    st.diagnostic(JSON.stringify({ snapshotOracle: opts }));
    const detail = await http('GET', orderPath + '/' + created.id, undefined, member, 200);
    assert.deepEqual(detail.chi_tiet[0].topping.map(x => x.so_luong), [5,2]);
    const history = await http('GET', '/api/khach/toi/lich-su-don', undefined, member, 200);
    assert.equal(history.don_hang.find(x => x.id === created.id).thanh_tien, expected.thanh_tien);
    const money = await row(
      'SELECT sum((d.don_gia + (SELECT sum(l.phu_thu_snapshot * l.so_luong_topping) ' +
      'FROM chi_tiet_don_tuy_chon l WHERE l.chi_tiet_don_id=d.id)) * d.so_luong)::int AS gross ' +
      'FROM chi_tiet_don d WHERE d.don_hang_id=$1', [created.id]);
    assert.equal(money.gross, expected.tong_tien_hang);
    st.diagnostic(JSON.stringify({ independentGross: money.gross, persistedPayable: created.thanh_tien }));
    const scoped = await sqlVoucher('QA-MULTI');
    await http('PATCH', voucherPath + '/' + scoped.id + '/bat-tat', { dang_bat: false }, owner, 200);
    assert.deepEqual(await http('POST', orderPath, request, member, 200), created);
    const changed = { ...request, items: [{ ...request.items[0], topping: [{ id: tp1.id, so_luong: 4 }] }] };
    await http('POST', orderPath, changed, member, 409, 'MA_CLIENT_XUNG_DOT');
    const legacy = order(cart(a,{ topping_id: [tp1.id] }));
    const legacyCreated = await http('POST', orderPath, legacy, null, 201);
    const equivalent = { ...legacy, ...cart(a,{ topping: [{ id: tp1.id, so_luong: 1 }] }) };
    assert.deepEqual(await http('POST', orderPath, equivalent, null, 200), legacyCreated);
    await http('PUT', voucherPath + '/' + scoped.id, { ...period, ...multi, so_luot_toi_da: 1 }, owner, 200);
    await http('PATCH', voucherPath + '/' + scoped.id + '/bat-tat', { dang_bat: true }, owner, 200);
    await check(b, 'QA-MULTI', 'MA_HET_LUOT');
    assert.equal((await sqlVoucher('QA-MULTI')).da_dung, 1);
  });

  await t.test('BE-01 last shared use across two shifts and rollback', async st => {
    evidence = st;
    const v = await newVoucher('QA-LAST', { ...multi, so_luot_toi_da: 1 });
    const before = await countOrders();
    const guard = await pool.connect();
    let pending;
    let waits = [];
    try {
      await guard.query('BEGIN');
      await guard.query('SELECT id FROM ma_giam_gia WHERE id=$1 FOR NO KEY UPDATE', [v.id]);
      // Match either winner deterministically through the response rather than request order.
      pending = Promise.allSettled([a,b].map(async cn => {
        const body = order(cart(cn),'QA-LAST');
        const res = await fetch(endpoint + orderPath,{ method:'POST', signal:AbortSignal.timeout(15000),
          headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) });
        return { status: res.status, data: await res.json() };
      }));
      for (let i = 0; i < 100; i++) {
        waits = (await pool.query(
          "SELECT wait_event_type, wait_event, pg_blocking_pids(pid) AS blockers FROM pg_stat_activity " +
          "WHERE application_name='n36_completion_http' AND wait_event_type='Lock' AND query LIKE 'UPDATE ma_giam_gia%'")).rows;
        if (waits.length === 2) break;
        await delay(35);
      }
    } finally {
      await guard.query('ROLLBACK');
      guard.release();
    }
    const settled = await pending;
    const result = settled.map(x => { if (x.status === 'rejected') throw x.reason; return x.value; });
    st.diagnostic(JSON.stringify({ waits, result }));
    assert.equal(waits.length, 2);
    assert.ok(waits.every(x => x.blockers.length));
    assert.deepEqual(result.map(x => x.status).sort(), [201,400]);
    assert.equal(result.find(x => x.status === 400).data.error.code, 'MA_HET_LUOT');
    assert.equal((await countOrders()).orders, before.orders + 1);
    assert.equal((await sqlVoucher('QA-LAST')).da_dung, 1);
    await http('PUT', voucherPath + '/' + v.id, { ...period, ...multi, so_luot_toi_da: 2 }, owner, 200);
    assert.equal((await sqlVoucher('QA-LAST')).da_dung, 1);

    const v2 = await newVoucher('QA-RACE', multi);
    const beforeRace = await countOrders();
    let arrived, release;
    const reached = new Promise(resolve => { arrived = resolve; });
    const allowed = new Promise(resolve => { release = resolve; });
    beforeOrderInsert = async () => { arrived(); await allowed; };
    const create = http('POST', orderPath, order(cart(b),'QA-RACE'), null, 409, 'BAO_GIA_DA_THAY_DOI');
    create.catch(() => {});
    try {
      assert.equal(await Promise.race([reached.then(() => true), delay(3000,false)]), true);
      await http('PATCH', voucherPath + '/' + v2.id + '/bat-tat', { dang_bat:false }, owner, 200);
      await http('PUT', voucherPath + '/' + v2.id, { ...period, pham_vi:'CHI_NHANH', chi_nhanh_ids:[c.id] }, owner, 200);
      await http('PATCH', voucherPath + '/' + v2.id + '/bat-tat', { dang_bat:true }, owner, 200);
    } finally {
      beforeOrderInsert = null;
      release();
      await create;
    }
    assert.deepEqual(await countOrders(), beforeRace);
    assert.equal((await sqlVoucher('QA-RACE')).da_dung, 0);
    await check(b,'QA-RACE','MA_KHONG_AP_DUNG');

    const v3 = await newVoucher('QA-ROLLBACK', multi);
    const beforeFault = await row('SELECT (SELECT count(*)::int FROM don_hang) AS orders,' +
      ' (SELECT count(*)::int FROM chi_tiet_don) AS lines, (SELECT count(*)::int FROM don_hang_log) AS logs');
    afterVoucherUpdate = async (client, result) => {
      assert.equal(result.rowCount, 1);
      assert.equal((await client.query('SELECT da_dung FROM ma_giam_gia WHERE id=$1',[v3.id])).rows[0].da_dung, 1);
      await client.query('SELECT 1 / $1::int', [0]);
    };
    try {
      await http('POST', orderPath, order(cart(a),'QA-ROLLBACK'), null, 500, 'INTERNAL');
    } finally {
      afterVoucherUpdate = null;
    }
    const afterFault = await row('SELECT (SELECT count(*)::int FROM don_hang) AS orders,' +
      ' (SELECT count(*)::int FROM chi_tiet_don) AS lines, (SELECT count(*)::int FROM don_hang_log) AS logs');
    assert.deepEqual(afterFault, beforeFault);
    assert.equal((await sqlVoucher('QA-ROLLBACK')).da_dung, 0);
    st.diagnostic(JSON.stringify({ rollbackOracle: { beforeFault, afterFault, uses: 0 } }));
  });
});
