'use strict';

const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { test } = require('node:test');
const bcrypt = require('bcryptjs');
const { fixture, serve, rows, bearer, deferred } = require('./support/orderHttpMock');

const evaluation = '/api/danh-gia';
const ratings = '/api/mon/10/danh-gia';
const registration = '/api/auth/dang-ky';
const review = { don_hang_id: 21, mon_id: 10, so_sao: 4 };
const account = { id: 71, vai_tro: 'KHACH', chi_nhanh_id: null, bi_khoa: false };

async function request(t, read) {
  const ctx = fixture();
  ctx.read = (sql, params) => {
    if (sql.startsWith('SELECT id, ho_ten') && sql.includes('FROM nguoi_dung')) {
      return rows({ ...account, id: params[0], vai_tro: params[0] === 72 ? 'CHU_CHUOI' : 'KHACH',
        bi_khoa: params[0] === 73 });
    }
    return read(sql, params);
  };
  const call = await serve(t, ctx);
  return (path, method, body, user) => call(path, {
    method, body, headers: user ? { Authorization: bearer(user) } : {},
  });
}

function expect(result, status, code) {
  assert.equal(result.status, status);
  if (code) assert.deepEqual([Object.keys(result.body), result.body.error.code], [['error'], code]);
  return result.body;
}

function signup() {
  return { ho_ten: '  Khách kiểm thử  ', sdt: '0990000024',
    mat_khau: randomBytes(12).toString('hex'), email: 'local-test@example.test' };
}

test('F6-M01 registration rejects bad types and strings beyond database or bcrypt limits', async t => {
  const send = await request(t, () => assert.fail('Invalid signup reached SQL'));
  const payload = signup();
  for (const extra of [{ email: [payload.email] }, { email: 'a'.repeat(120) + '@valid.test' },
    { ho_ten: 'a'.repeat(101) }, { ho_ten: 'Tên\u0000' }, { mat_khau: 'à'.repeat(37) }]) {
    expect(await send(registration, 'POST', { ...payload, ...extra }), 400, 'VALIDATION');
  }
});

test('F6-M02 registration keeps KHACH and only maps known unique constraints', async t => {
  const payload = signup();
  let duplicate;
  const send = await request(t, async (sql, params) => {
    if (sql.startsWith('SELECT 1 FROM nguoi_dung')) return rows();
    assert.match(sql, /VALUES \(\$1, \$2, \$3, \$4, 'KHACH'\)/);
    assert.doesNotMatch(sql.split('RETURNING')[1], /mat_khau_hash/);
    assert.deepEqual(params.slice(0, 3), [payload.ho_ten.trim(), payload.sdt, payload.email]);
    assert.ok(await bcrypt.compare(payload.mat_khau, params[3]));
    if (duplicate) throw Object.assign(new Error('fixture unique constraint'), { code: '23505', constraint: duplicate });
    return rows({ id: account.id, vai_tro: account.vai_tro, chi_nhanh_id: null });
  });
  const result = await send(registration, 'POST', { ...payload, vai_tro: 'CHU_CHUOI', chi_nhanh_id: 1 });
  assert.deepEqual(expect(result, 201), { id: account.id, vai_tro: 'KHACH', chi_nhanh_id: null });
  for (const [constraint, code] of [
    ['uq_nguoi_dung_sdt', 'SDT_DA_TON_TAI'],
    ['uq_nguoi_dung_email', 'EMAIL_DA_TON_TAI'],
    ['nguoi_dung_pkey', 'DU_LIEU_DA_TON_TAI'],
  ]) {
    duplicate = constraint;
    expect(await send(registration, 'POST', payload), 409, code);
  }
});

test('F6-M03 review validates IDs, stars and comment before checking an order', async t => {
  const send = await request(t, () => assert.fail('Invalid review reached SQL'));
  for (const extra of [{ nhan_xet: 1 }, { nhan_xet: ['abc'] }, { nhan_xet: 'a'.repeat(501) },
    { nhan_xet: 'No\u0000' }, { don_hang_id: [21] }, { mon_id: true }, { mon_id: Number.MAX_SAFE_INTEGER + 1 },
    { so_sao: true }, { so_sao: 1.5 }, { so_sao: 6 }]) {
    expect(await send(evaluation, 'POST', { ...review, ...extra }, account.id), 400, 'VALIDATION');
  }
});

test('F6-M04 review denies missing role, locked account, wrong owner or state before insert', async t => {
  let order;
  let orderedItem = true;
  const send = await request(t, (sql) => {
    if (sql.includes('FROM don_hang WHERE id=$1')) return order ? rows(order) : rows();
    if (sql.includes('FROM chi_tiet_don')) return orderedItem ? rows({}) : rows();
    assert.fail('Invalid review reached insert');
  });
  expect(await send(evaluation, 'POST', review), 401, 'UNAUTHORIZED');
  expect(await send(evaluation, 'POST', review, 72), 403, 'FORBIDDEN');
  expect(await send(evaluation, 'POST', review, 73), 403, 'TAI_KHOAN_BI_KHOA');
  expect(await send(evaluation, 'POST', review, 71), 404, 'NOT_FOUND');
  order = { id: '21', khach_id: '74', trang_thai: 'HOAN_TAT' };
  expect(await send(evaluation, 'POST', review, 71), 403, 'FORBIDDEN');
  order.khach_id = null;
  expect(await send(evaluation, 'POST', review, 71), 403, 'FORBIDDEN');
  order.khach_id = '71';
  order.trang_thai = 'HUY';
  expect(await send(evaluation, 'POST', review, 71), 400, 'DON_CHUA_HOAN_TAT');
  order.trang_thai = 'HOAN_TAT';
  orderedItem = false;
  expect(await send(evaluation, 'POST', review, 71), 400, 'MON_KHONG_IN_DON');
});

test('F6-M05 overlapping reviews map the named database unique error to DA_DANH_GIA', async t => {
  const both = deferred();
  let arrivals = 0;
  const unique = Object.assign(new Error('fixture unique constraint'), {
    code: '23505', constraint: 'uq_danh_gia_mot_lan',
  });
  const send = await request(t, async (sql, params) => {
    if (sql.includes('FROM don_hang WHERE id=$1')) return rows({ khach_id: '71', trang_thai: 'HOAN_TAT' });
    if (sql.includes('FROM chi_tiet_don') || sql.includes('SELECT id FROM danh_gia')) {
      return sql.includes('FROM chi_tiet_don') ? rows({}) : rows();
    }
    assert.match(sql, /^INSERT INTO danh_gia /);
    assert.deepEqual(params, [21, 71, 10, 4, 'Ổ'.repeat(500)]);
    const slot = ++arrivals;
    if (slot === 2) both.resolve();
    await both.promise;
    if (slot === 2) throw unique;
    return rows({ id: 5, so_sao: 4, nhan_xet: params[4] });
  });
  const data = { ...review, nhan_xet: '  ' + 'Ổ'.repeat(500) + '  ' };
  const requests = await Promise.all([send(evaluation, 'POST', data, 71), send(evaluation, 'POST', data, 71)]);
  const [created, conflict] = requests.sort((a, b) => a.status - b.status);
  assert.deepEqual(expect(created, 201), { id: 5, don_hang_id: 21, mon_id: 10, so_sao: 4, nhan_xet: 'Ổ'.repeat(500) });
  expect(conflict, 409, 'DA_DANH_GIA');
  assert.equal(arrivals, 2);
});

test('F6-M06 refresh reads only aggregate, matches the menu and preserves zero reviews', async t => {
  const stars = [5, 4, 4];
  const send = await request(t, (sql, params) => {
    if (sql.includes('FROM chi_nhanh WHERE id')) return rows({ id: 1 });
    if (sql.includes('FROM nhom_mon WHERE')) return rows({ id: 1, ten: 'QA', thu_tu: 0 });
    if (sql.includes('FROM mon_tuy_chon') || sql.includes('FROM mon_topping')) return rows();
    if (sql.includes('FROM mon WHERE id=$1')) return [10, 11].includes(params[0]) ? rows({ id: params[0] }) : rows();
    if (sql.includes('FROM don_hang WHERE id=$1')) return rows({ khach_id: '71', trang_thai: 'HOAN_TAT' });
    if (sql.includes('FROM chi_tiet_don')) return rows({});
    if (sql.startsWith('INSERT INTO danh_gia')) {
      stars.push(params[3]);
      return rows({ id: 6, so_sao: params[3], nhan_xet: params[4] });
    }
    const mean = Number((stars.reduce((sum, n) => sum + n, 0) / stars.length).toFixed(1));
    if (sql.includes('JOIN mon_chi_nhanh')) {
      return rows({ id: 10, nhom_mon_id: 1, ten: 'Món QA', diem_tb: mean, so_danh_gia: stars.length });
    }
    assert.match(sql, /round\(avg\(so_sao\)/);
    return params[0][0] === 10 ? rows({ mon_id: 10, diem: mean, so_luot: stars.length }) : rows();
  });
  assert.deepEqual(expect(await send(ratings, 'GET'), 200), { id: 10, diem_tb: 4.3, so_luot_danh_gia: 3 });
  const stored = expect(await send(evaluation, 'POST', { ...review, so_sao: 5, nhan_xet: '😀'.repeat(500) }, 71), 201);
  assert.equal([...stored.nhan_xet].length, 500);
  const aggregate = expect(await send(ratings, 'GET'), 200);
  const menu = expect(await send('/api/menu?chi_nhanh_id=1', 'GET'), 200);
  assert.deepEqual(aggregate, { id: 10, diem_tb: 4.5, so_luot_danh_gia: 4 });
  assert.deepEqual([menu.nhom[0].mon[0].diem_tb, menu.nhom[0].mon[0].so_danh_gia], [4.5, 4]);
  assert.deepEqual(expect(await send('/api/mon/11/danh-gia', 'GET'), 200), { id: 11, diem_tb: 0, so_luot_danh_gia: 0 });
  expect(await send('/api/mon/12/danh-gia', 'GET'), 404, 'NOT_FOUND');
});

test('F62-M01 registration observes the bcrypt byte limit and legacy login still works', async t => {
  const atLimit = randomBytes(24).toString('hex') + 'é'.repeat(12);
  const legacy = randomBytes(24).toString('hex') + 'é'.repeat(13);
  assert.equal(Buffer.byteLength(atLimit, 'utf8'), 72);
  assert.equal(Buffer.byteLength(legacy, 'utf8'), 74);
  const legacyHash = await bcrypt.hash(legacy, 4);
  let currentHash;
  const payload = signup();
  const legacyPhone = '0990000025';
  const send = await request(t, (sql, params) => {
    if (sql.startsWith('SELECT 1 FROM nguoi_dung')) return rows();
    if (sql.startsWith('INSERT INTO nguoi_dung')) {
      currentHash = params[3];
      return rows({ id: account.id, vai_tro: 'KHACH', chi_nhanh_id: null });
    }
    assert.match(sql, /^SELECT \* FROM nguoi_dung WHERE sdt = \$1$/);
    const hash = params[0] === legacyPhone ? legacyHash : currentHash;
    return rows({ ...account, ho_ten: 'Fixture', mat_khau_hash: hash });
  });
  expect(await send(registration, 'POST', { ...payload, mat_khau: legacy }), 400, 'VALIDATION');
  assert.equal(currentHash, undefined);
  expect(await send(registration, 'POST', { ...payload, mat_khau: atLimit }), 201);
  for (const [sdt, mat_khau] of [[payload.sdt, atLimit], [legacyPhone, legacy]]) {
    const result = expect(await send('/api/auth/dang-nhap', 'POST', { sdt, mat_khau }), 200);
    assert.equal(result.vai_tro, 'KHACH');
    assert.equal(typeof result.token, 'string');
    assert.ok(!Object.hasOwn(result, 'mat_khau_hash'));
  }
});
