const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');

test('BE-06 HTTP smoke on migrated legacy PostgreSQL', {
  skip: process.env.N36_FINAL_BACKEND_MIGRATION_SMOKE !== '1' && 'requires disposable migration database',
}, async t => {
  const url = new URL(process.env.DATABASE_URL);
  const port = Number(process.env.N36_FINAL_BACKEND_QA_PORT);
  assert.equal(url.host, '127.0.0.1:' + port);
  assert.ok(port >= 49152 && port <= 65535);
  assert.equal(url.username, 'n36_completion_fixture');
  assert.equal(url.pathname, '/n36_completion_migration');

  const { pool } = require('../src/db');
  let server;
  t.after(async () => {
    try {
      if (server) await new Promise(resolve => server.close(resolve));
    } finally {
      await pool.end();
    }
  });
  async function row(sql, args) {
    return (await pool.query(sql, args)).rows[0];
  }
  const identity = await row(
    'SELECT current_database() AS db, current_user AS usr, host(inet_server_addr()) AS host,' +
    ' inet_server_port() AS port, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS superuser'
  );
  assert.deepEqual(identity, { db: 'n36_completion_migration', usr: 'n36_completion_fixture',
    host: '127.0.0.1', port, superuser: false });
  t.diagnostic(JSON.stringify(identity));
  const grants = await row(
    "SELECT has_schema_privilege(current_user,'public','USAGE') AS schema_usage," +
    " has_table_privilege(current_user,'public.ma_giam_gia_chi_nhanh','SELECT') AS can_read," +
    " has_table_privilege(current_user,'public.ma_giam_gia_chi_nhanh','INSERT') AS can_insert," +
    " has_table_privilege(current_user,'public.ma_giam_gia_chi_nhanh','DELETE') AS can_delete," +
    " has_table_privilege(current_user,'public.ma_giam_gia_chi_nhanh','UPDATE') AS can_update," +
    " has_table_privilege(current_user,'public.ma_giam_gia_chi_nhanh','TRUNCATE') AS can_truncate"
  );
  assert.deepEqual(grants, { schema_usage: true, can_read: true, can_insert: true, can_delete: true,
    can_update: false, can_truncate: false });
  t.diagnostic(JSON.stringify({ migrationFixturePrivileges: grants }));

  const { kyToken } = require('../src/middleware/auth');
  const owner = await row(
    "SELECT id, vai_tro, chi_nhanh_id FROM nguoi_dung WHERE vai_tro='CHU_CHUOI' AND NOT bi_khoa ORDER BY id LIMIT 1"
  );
  assert.ok(owner);
  const bearer = kyToken(owner);
  server = require('../src/app').listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  let scope = t;
  async function http(method, path, { body, token, status, code } = {}) {
    const response = await fetch(base + path, {
      method,
      signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json();
    scope.diagnostic(JSON.stringify({ method, path, status: response.status, code: data.error?.code ?? data.loi?.code ?? null }));
    assert.equal(response.status, status ?? 200);
    if (code) assert.equal(data.loi?.code ?? data.error?.code, code);
    return data;
  }

  const voucherPath = '/api/ma-giam-gia';
  const orderPath = '/api/don-hang';
  const legacyGlobal = await row("SELECT * FROM ma_giam_gia WHERE ma='GIAM20K'");
  const legacyScoped = await row("SELECT * FROM ma_giam_gia WHERE ma='QA-LEGACY-SCOPE'");
  assert.ok(legacyGlobal && legacyScoped);
  assert.equal(legacyGlobal.chi_nhanh_id, null);
  assert.ok(legacyScoped.chi_nhanh_id > 0);
  assert.equal(legacyGlobal.phien_ban_cau_hinh, 0);
  assert.equal(legacyScoped.phien_ban_cau_hinh, 0);
  const old = await row(
    'SELECT d.id, d.ma_don, d.trang_thai, d.tong_tien_hang, d.tien_giam, d.thanh_tien,' +
    ' c.mon_id, c.ten_mon, c.don_gia, c.phu_thu, c.so_luong, c.thanh_tien AS tien_dong,' +
    ' l.topping_id, l.ten_snapshot, l.phu_thu_snapshot' +
    ' FROM don_hang d JOIN chi_tiet_don c ON c.don_hang_id=d.id' +
    ' JOIN chi_tiet_don_tuy_chon l ON l.chi_tiet_don_id=c.id' +
    " WHERE d.trang_thai='HOAN_TAT' AND l.topping_id IS NOT NULL" +
    ' ORDER BY d.id,c.id,l.id LIMIT 1'
  );
  assert.ok(old);

  const branchList = (await pool.query(
    'SELECT DISTINCT ON (b.chi_nhanh_id) b.id, b.chi_nhanh_id FROM ban b' +
    ' JOIN chi_nhanh cn ON cn.id=b.chi_nhanh_id' +
    " JOIN ca_lam c ON c.chi_nhanh_id=cn.id AND c.trang_thai='DANG_MO'" +
    ' WHERE b.dang_dung AND cn.dang_hoat_dong ORDER BY b.chi_nhanh_id,b.id'
  )).rows;
  const scoped = branchList.find(ban => ban.chi_nhanh_id === legacyScoped.chi_nhanh_id);
  const other = branchList.find(ban => ban.chi_nhanh_id !== legacyScoped.chi_nhanh_id);
  assert.ok(scoped && other);

  async function cartFor(ban) {
    const product = await row(
      'SELECT m.id, mc.gia_co_ban AS price, t.id AS topping_id, t.gia AS topping_price' +
      ' FROM mon m JOIN mon_chi_nhanh mc ON mc.mon_id=m.id' +
      ' JOIN mon_topping mt ON mt.mon_id=m.id JOIN topping t ON t.id=mt.topping_id' +
      ' WHERE mc.chi_nhanh_id=$1 AND m.dang_ban AND NOT mc.het_hang AND t.dang_dung' +
      ' ORDER BY m.id,t.id LIMIT 1', [ban.chi_nhanh_id]
    );
    assert.ok(product);
    const options = (await pool.query(
      'SELECT g.id AS group_id, tc.id, tc.phu_thu FROM mon_tuy_chon m' +
      ' JOIN nhom_tuy_chon g ON g.id=m.nhom_tuy_chon_id' +
      ' LEFT JOIN LATERAL (SELECT id, phu_thu FROM tuy_chon WHERE nhom_tuy_chon_id=g.id AND dang_dung' +
      ' ORDER BY mac_dinh DESC,id LIMIT 1) tc ON TRUE' +
      ' WHERE m.mon_id=$1 AND g.bat_buoc ORDER BY g.id', [product.id]
    )).rows;
    assert.ok(options.every(option => option.id !== null));
    const unit = product.price + options.reduce((total, option) => total + option.phu_thu, 0) + 2 * product.topping_price;
    assert.ok(unit > 0);
    const quantity = Math.max(1, Math.ceil(legacyGlobal.don_toi_thieu / unit));
    assert.ok(quantity <= 99);
    return {
      unit,
      gross: unit * quantity,
      toppingPrice: product.topping_price,
      body: { ban_id: ban.id, items: [{
        mon_id: product.id, so_luong: quantity, tuy_chon_id: options.map(option => option.id),
        topping: [{ id: product.topping_id, so_luong: 2 }],
      }] },
    };
  }
  const scopedCart = await cartFor(scoped);
  const otherCart = await cartFor(other);

  const check = (cart, ma, code) => http('POST', voucherPath + '/kiem-tra',
    { body: { ...cart.body, ma }, code });

  await t.test('legacy global and branch-scoped vouchers retain scope and usage', async st => {
    scope = st;
    assert.deepEqual(await http('GET', '/health'), { status: 'ok', db: true });
    const vouchers = await http('GET', voucherPath, { token: bearer });
    const globalDto = vouchers.find(v => v.id === legacyGlobal.id);
    const scopedDto = vouchers.find(v => v.id === legacyScoped.id);
    for (const [dto, sql] of [[globalDto, legacyGlobal], [scopedDto, legacyScoped]]) {
      assert.ok(dto);
      assert.equal(dto.ma, sql.ma);
      assert.equal(dto.gia_tri, sql.gia_tri);
      assert.equal(dto.da_dung, sql.da_dung);
      assert.equal(dto.so_luot_toi_da, sql.so_luot_toi_da);
      assert.equal(dto.chi_nhanh_id, sql.chi_nhanh_id);
      assert.ok(!Object.hasOwn(dto, 'phien_ban_cau_hinh'));
    }
    assert.equal(globalDto.pham_vi, 'TOAN_CHUOI');
    assert.deepEqual(globalDto.chi_nhanh_ids, []);
    assert.equal(scopedDto.pham_vi, 'CHI_NHANH');
    assert.deepEqual(scopedDto.chi_nhanh_ids, [scoped.chi_nhanh_id]);
    for (const cart of [scopedCart, otherCart]) {
      assert.deepEqual(await check(cart, legacyGlobal.ma), {
        hop_le: true, so_tien_giam: 20000, thanh_tien: cart.gross - 20000,
      });
    }
    assert.deepEqual(await check(scopedCart, legacyScoped.ma), {
      hop_le: true, so_tien_giam: 1000, thanh_tien: scopedCart.gross - 1000,
    });
    assert.equal((await check(otherCart, legacyScoped.ma, 'MA_KHONG_AP_DUNG')).hop_le, false);
    assert.equal((await row('SELECT da_dung FROM ma_giam_gia WHERE id=$1', [legacyScoped.id])).da_dung, legacyScoped.da_dung);
    st.diagnostic(JSON.stringify({ legacyScopes: [
      { scope: globalDto.pham_vi, branches: globalDto.chi_nhanh_ids },
      { scope: scopedDto.pham_vi, branches: scopedDto.chi_nhanh_ids },
    ] }));
  });

  let oldDetail;
  await t.test('legacy order detail renders existing money and topping snapshot', async st => {
    scope = st;
    const detail = await http('GET', orderPath + '/' + old.id, { token: bearer });
    for (const field of ['id','ma_don','trang_thai','tong_tien_hang','tien_giam','thanh_tien']) {
      assert.equal(detail[field], old[field], field);
    }
    assert.ok(!Object.hasOwn(detail, 'ma_client'));
    const item = detail.chi_tiet.find(x => x.mon_id === old.mon_id && x.thanh_tien === old.tien_dong &&
      x.topping.some(tp => tp.id === old.topping_id && tp.ten === old.ten_snapshot && tp.gia === old.phu_thu_snapshot));
    assert.ok(item);
    assert.equal(item.ten_mon, old.ten_mon);
    assert.equal(item.don_gia, old.don_gia);
    assert.equal(item.phu_thu, old.phu_thu);
    assert.equal(item.so_luong, old.so_luong);
    assert.deepEqual(item.topping.find(tp => tp.id === old.topping_id), {
      id: old.topping_id, ten: old.ten_snapshot, gia: old.phu_thu_snapshot, so_luong: 1,
    });
    oldDetail = detail;
    st.diagnostic(JSON.stringify({ legacyOrder: { id: detail.id, thanh_tien: detail.thanh_tien, oldToppingQuantity: 1 } }));
  });

  await t.test('quote, create and replay on migrated PostgreSQL keep old details intact', async st => {
    scope = st;
    const body = { ...scopedCart.body, ma_giam_gia: legacyScoped.ma };
    const quote = await http('POST', orderPath + '/tam-tinh', { body });
    const expected = { tong_tien_hang: scopedCart.gross, tien_giam: 1000, thanh_tien: scopedCart.gross - 1000 };
    assert.deepEqual(quote.bao_gia_du_kien, expected);
    const orderKey = randomUUID();
    const request = { ...body, ma_client: orderKey, bao_gia_du_kien: quote.bao_gia_du_kien };
    const created = await http('POST', orderPath, { body: request, status: 201 });
    assert.deepEqual(await http('POST', orderPath, { body: request }), created);
    assert.match(created.ma_don, /^HD[0-9]{10,}$/);
    const oracle = await row(
      'SELECT d.tong_tien_hang, d.tien_giam, d.thanh_tien, d.chi_nhanh_id, d.ma_giam_gia_id, v.da_dung,' +
      ' (SELECT count(*)::int FROM don_hang WHERE ma_client=$2) AS order_count,' +
      ' (SELECT count(*)::int FROM don_hang_log WHERE don_hang_id=d.id) AS log_count,' +
      ' (SELECT sum(c.thanh_tien)::bigint FROM chi_tiet_don c WHERE c.don_hang_id=d.id) AS line_total,' +
      ' (SELECT l.so_luong_topping FROM chi_tiet_don_tuy_chon l JOIN chi_tiet_don c ON c.id=l.chi_tiet_don_id' +
      ' WHERE c.don_hang_id=d.id AND l.topping_id IS NOT NULL) AS topping_quantity,' +
      ' (SELECT l.phu_thu_snapshot FROM chi_tiet_don_tuy_chon l JOIN chi_tiet_don c ON c.id=l.chi_tiet_don_id' +
      ' WHERE c.don_hang_id=d.id AND l.topping_id IS NOT NULL) AS topping_price' +
      ' FROM don_hang d JOIN ma_giam_gia v ON v.id=d.ma_giam_gia_id WHERE d.id=$1',
      [created.id, orderKey]
    );
    assert.deepEqual(oracle, {
      ...expected, chi_nhanh_id: scoped.chi_nhanh_id, ma_giam_gia_id: legacyScoped.id,
      da_dung: legacyScoped.da_dung + 1, order_count: 1, log_count: 1, line_total: expected.tong_tien_hang,
      topping_quantity: 2, topping_price: scopedCart.toppingPrice,
    });
    for (const [key, value] of Object.entries(expected)) assert.equal(created[key], value);
    assert.ok(oldDetail);
    assert.deepEqual(await http('GET', orderPath + '/' + old.id, { token: bearer }), oldDetail);
    st.diagnostic(JSON.stringify({ migratedOrderOracle: oracle }));
  });
});
