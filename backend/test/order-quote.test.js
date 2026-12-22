const test = require('node:test');
const assert = require('node:assert/strict');
const { fixture, serve, item, giaGia, code } = require('./support/orderHttpMock');

const quote = '/api/don-hang/tam-tinh';
const check = '/api/ma-giam-gia/kiem-tra';
const input = { ban_id: 1, mon: [item] };

function loi(response, status, error) {
  assert.equal(response.status, status);
  assert.deepEqual(Object.keys(response.body), ['error']);
  assert.equal(response.body.error.code, error);
}

function readOnly(ctx) {
  assert.ok(ctx.calls.every(({ query, session }) => query.startsWith('SELECT ') && session === null));
  assert.ok(!ctx.calls.some(({ query }) => /\bca_lam\b/.test(query)));
}

test('03.03 quote DTO and price oracle, ignores prices and accepts public request', async (t) => {
  const ctx = fixture();
  const post = await serve(t, ctx);
  const expected = {
    ban: { id: 1, ten_ban: 'QA board', chi_nhanh_id: 4, chi_nhanh_ten: 'QA branch' },
    chi_tiet: [{ mon_id: 7, ten_mon: 'QA drink', don_gia: 29000, phu_thu: 7000, so_luong: 2,
      thanh_tien: 72000, ghi_chu: 'note', tuy_chon: [{ id: 2, ten: 'L', phu_thu: 6000 }],
      topping: [{ id: 3, ten: 'QA topping', gia: 1000, so_luong: 1 }] }],
    bao_gia_du_kien: { tong_tien_hang: 72000, tien_giam: 7000, thanh_tien: 65000 },
    tong_tien_hang: 72000, tien_giam: 7000, thanh_tien: 65000,
    ma_giam_gia: { ma: code, loai_giam: 'PHAN_TRAM', gia_tri: 10 },
  };
  const mon = [{ ...item, so_luong: 2 }];
  assert.deepEqual(await post(quote, { body: { ...input, mon, ma_giam_gia: code } }),
    { status: 200, body: expected });
  assert.deepEqual(await post(quote, { body: { ...giaGia, ban_id: 1,
    items: [{ ...mon[0], ...giaGia }], ma_giam_gia: ' AbC ' },
  headers: { Authorization: 'NotBearer qa' } }), { status: 200, body: expected });
  assert.ok(ctx.calls.some(({ query, params }) => query.includes('FROM mon m') &&
    params[0][0] === 7 && params[1] === 4));
  readOnly(ctx);
});

test('03.03 free item is valid and a blank optional voucher creates no lookup', async (t) => {
  const ctx = fixture();
  ctx.product.gia_co_ban = '0';
  const post = await serve(t, ctx);
  const { status, body } = await post(quote, { body: { ...input, mon: [{ mon_id: 7, so_luong: 1 }], ma_giam_gia: '  ' } });
  assert.equal(status, 200);
  assert.equal(body.chi_tiet[0].don_gia, 0);
  assert.equal(body.thanh_tien, 0);
  assert.equal(body.ma_giam_gia, null);
  assert.ok(!ctx.calls.some(({ query }) => query.includes('FROM ma_giam_gia')));
  readOnly(ctx);
});

for (const [variant, values, error] of [
  ['eligible', {}, null],
  ['missing or different case', { ma: 'ABC' }, 'MA_KHONG_TON_TAI'],
  ['disabled', { dang_bat: false }, 'MA_TAT'],
  ['expired', { den_luc: '2000-02-01T00:00:00Z' }, 'MA_HET_HAN'],
  ['depleted', { da_dung: 5 }, 'MA_HET_LUOT'],
  ['under minimum', { don_toi_thieu: '36001' }, 'CHUA_DU_DIEU_KIEN'],
  ['wrong branch', { chi_nhanh_id: '99' }, 'MA_KHONG_AP_DUNG'],
]) {
  test(`03.03 voucher check ${variant}, public and read-only`, async (t) => {
    const ctx = fixture();
    Object.assign(ctx.voucher, values);
    const post = await serve(t, ctx);
    const { status, body } = await post(check, {
      body: { ...giaGia, ma: ' AbC ', ban_id: 1, items: [{ ...item, ...giaGia }] },
      headers: { Authorization: 'NotBearer qa' },
    });
    assert.equal(status, 200);
    if (error) {
      assert.deepEqual(body, { hop_le: false, so_tien_giam: 0, thanh_tien: 36000,
        loi: { code: error, message: body.loi.message } });
      assert.equal(typeof body.loi.message, 'string');
    } else {
      assert.deepEqual(body, { hop_le: true, so_tien_giam: 3000, thanh_tien: 33000 });
    }
    assert.equal(ctx.calls.find(({ query }) => query.includes('FROM ma_giam_gia')).params[0], 'AbC');
    readOnly(ctx);
  });
}

for (const path of [quote, check]) {
  test(`03.03 ${path} preserves business errors for invalid board and cart`, async (t) => {
    const ctx = fixture();
    const post = await serve(t, ctx);
    const body = { ...input, ma: code };
    loi(await post(path, { body: { ...body, ban_id: 2 } }), 400, 'BAN_KHONG_HOP_LE');
    ctx.board.dang_dung = false;
    loi(await post(path, { body }), 400, 'BAN_KHONG_HOP_LE');
    ctx.board.dang_dung = true;
    ctx.board.dang_hoat_dong = false;
    loi(await post(path, { body }), 409, 'CHI_NHANH_TAM_NGHI');
    ctx.board.dang_hoat_dong = true;
    loi(await post(path, { body: { ...body, mon: [{ ...item, topping_id: [99] }] } }), 400, 'TOPPING_KHONG_HOP_LE');
    ctx.product.het_hang = true;
    loi(await post(path, { body }), 400, 'MON_HET_HANG');
    readOnly(ctx);
  });

  test(`03.03 ${path} local parser returns 400, 413 and 415 without DB queries`, async (t) => {
    const ctx = fixture();
    const post = await serve(t, ctx);
    for (const body of [[], { ban_id: 1, mon: [null] }, { ...input, items: [item] }]) {
      loi(await post(path, { body }), 400, 'VALIDATION');
    }
    loi(await post(path, { raw: '{' }), 400, 'VALIDATION');
    loi(await post(path, { body: { padding: 'x'.repeat(105000) } }), 413, 'VALIDATION');
    loi(await post(path, { raw: '{}', headers: { 'Content-Type': 'application/json; charset=iso-8859-1' } }),
      415, 'VALIDATION');
    loi(await post(path, { raw: '{}', headers: { 'Content-Encoding': 'qa-unsupported' } }), 415, 'VALIDATION');
    assert.deepEqual(ctx.calls, []);
  });
}
