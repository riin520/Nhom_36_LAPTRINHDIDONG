'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { fixture, serve, bearer, rows } = require('./support/orderHttpMock');
const { kyToken } = require('../src/middleware/auth');

const ROOT = '/api/don-hang';
const OWNER = 10;
const MANAGER = 11;
const CUSTOMER = 12;
const OTHER_CUSTOMER = 13;
const LOCKED = 14;
const MAX = Number.MAX_SAFE_INTEGER;
const UNSAFE = '9007199254740992';
const COLLISION = '9007199254740993';
const READ_ISOLATION = 'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY';

const HEADER_KEYS = [
  'id', 'ma_don', 'chi_nhanh_id', 'ban_id', 'khach_id', 'ca_lam_id', 'ma_giam_gia_id',
  'trang_thai', 'tong_tien_hang', 'tien_giam', 'thanh_tien', 'phuong_thuc_tt',
  'ghi_chu', 'ly_do_huy', 'tao_luc', 'hoan_tat_luc', 'huy_luc', 'ten_ban', 'chi_nhanh_ten',
];
const HEADER_BIGINT = [
  'id', 'chi_nhanh_id', 'ban_id', 'khach_id', 'ca_lam_id', 'ma_giam_gia_id',
  'tong_tien_hang', 'tien_giam', 'thanh_tien',
];
const DETAIL_BIGINT = ['id', 'don_hang_id', 'mon_id', 'don_gia', 'phu_thu', 'thanh_tien'];
const CHOICE_BIGINT = ['chi_tiet_don_id', 'tuy_chon_id', 'topping_id', 'phu_thu_snapshot'];

function don(id, branch, member, status, timestamp) {
  return {
    id: String(id), ma_don: 'QA-' + id, ma_client: randomUUID(),
    chi_nhanh_id: String(branch), ban_id: '41', khach_id: member, ca_lam_id: '90',
    ma_giam_gia_id: '91', trang_thai: status, tong_tien_hang: '7000', tien_giam: '1000',
    thanh_tien: '6000', phuong_thuc_tt: 'CHUYEN_KHOAN', ghi_chu: 'Giao tại bàn',
    ly_do_huy: null, tao_luc: timestamp, hoan_tat_luc: null, huy_luc: null,
    ten_ban: 'Bàn QA', ten: 'Chi nhánh ' + branch,
  };
}

function chiTiet(id, donId, tenMon, amount) {
  return {
    id: String(id), don_hang_id: String(donId), mon_id: '71', ten_mon: tenMon,
    don_gia: amount, phu_thu: '0', so_luong: 1, thanh_tien: amount, ghi_chu: null,
  };
}

function taiKhoan(id, vaiTro, chiNhanhId = null, locked = false) {
  return { id, vai_tro: vaiTro, chi_nhanh_id: chiNhanhId, bi_khoa: locked };
}

// Return PostgreSQL-shaped rows based on the actual SELECT list. All protected
// numeric columns must explicitly opt out of the common Number type parser.
function project(sql, tableRows, exactFields) {
  const list = /^SELECT (.+?) FROM /.exec(sql)?.[1];
  assert.ok(list);
  assert.doesNotMatch(list, /\*/);
  const columns = list.split(', ').map((column) => {
    const m = /^(?:\w+\.)?(\w+)(::text)?(?: AS (\w+))?$/.exec(column);
    assert.ok(m, column);
    return { field: m[1], text: Boolean(m[2]), alias: m[3] || m[1] };
  });

  for (const field of exactFields) {
    assert.ok(columns.some((c) => c.field === field && c.alias === field && c.text), field);
  }
  return rows(...tableRows.map((row) => Object.fromEntries(columns.map(({ field, alias, text }) => {
    assert.ok(Object.hasOwn(row, field), field);
    const value = row[field];
    return [alias, text && value !== null ? String(value) : value];
  }))));
}

function model() {
  const ctx = fixture();
  const transitions = {
    BEGIN: ['idle', 'begun'],
    [READ_ISOLATION]: ['begun', 'reading'],
    COMMIT: ['reading', 'idle'],
    ROLLBACK: ['reading', 'idle'],
  };
  let connections = 0;
  ctx.data = {
    users: {
      [OWNER]: taiKhoan(OWNER, 'CHU_CHUOI'),
      [MANAGER]: taiKhoan(MANAGER, 'QUAN_LY', 1),
      [CUSTOMER]: taiKhoan(CUSTOMER, 'KHACH'),
      [OTHER_CUSTOMER]: taiKhoan(OTHER_CUSTOMER, 'KHACH'),
      [LOCKED]: taiKhoan(LOCKED, 'QUAN_LY', 1, true),
    },
    orders: [
      don(6, 1, null, 'CHO_PHA', '2026-12-12T16:59:59.999Z'),
      don(7, 1, String(CUSTOMER), 'CHO_PHA', '2026-12-12T17:00:00.000Z'),
      don(12, 2, String(OTHER_CUSTOMER), 'CHO_PHA', '2026-12-12T17:00:00.000Z'),
      don(13, 1, null, 'DANG_PHA', '2026-12-13T16:59:59.999Z'),
      don(14, 2, null, 'HOAN_TAT', '2026-12-13T17:00:00.000Z'),
    ],
    details: [
      chiTiet(2, 7, 'Món cũ không tính phí', '0'),
      chiTiet(10, 7, 'Món cũ có topping', '7000'),
      chiTiet(20, 12, 'Tên riêng của đơn khác', '7000'),
    ],
    choices: [
      { chi_tiet_don_id: '2', tuy_chon_id: '51', topping_id: null, so_luong_topping: 1, ten_snapshot: 'Size cũ', phu_thu_snapshot: '0' },
      { chi_tiet_don_id: '10', tuy_chon_id: null, topping_id: '61', so_luong_topping: 1, ten_snapshot: 'Topping cũ', phu_thu_snapshot: '1000' },
    ],
  };
  ctx.data.orders[0].ca_lam_id = null;
  ctx.data.orders[0].ma_giam_gia_id = null;
  ctx.data.orders[4].hoan_tat_luc = '2026-12-13T18:00:00.000Z';
  ctx.data.details[1].don_gia = '6000';
  ctx.data.details[1].phu_thu = '1000';

  function loc(sql, params) {
    const dung = (regex, compare) => {
      const m = regex.exec(sql);
      if (!m) return () => true;
      const value = params[Number(m[1]) - 1];
      return (r) => compare(r, value);
    };
    const filters = [
      dung(/d\.chi_nhanh_id = \$(\d+)/, (r, v) => r.chi_nhanh_id === String(v)),
      dung(/d\.trang_thai = \$(\d+)/, (r, v) => r.trang_thai === v),
      dung(/d\.tao_luc >= \(\$(\d+)/, (r, v) => Date.parse(r.tao_luc) >= Date.parse(v + 'T00:00:00+07:00')),
      dung(/d\.tao_luc < \(\(\(\$(\d+)/, (r, v) => Date.parse(r.tao_luc) < Date.parse(v + 'T00:00:00+07:00') + 86400000),
    ];
    return ctx.data.orders.filter((r) => filters.every((accept) => accept(r)));
  }

  function cmpId(a, b) {
    const x = BigInt(a);
    const y = BigInt(b);
    return x > y ? 1 : x < y ? -1 : 0;
  }

  ctx.connect = () => {
    const session = ++connections;
    let state = 'idle';
    return {
      query(sql, params) {
        const transition = transitions[sql];
        if (transition) {
          assert.equal(state, transition[0]);
          state = transition[1];
        } else {
          assert.equal(state, 'reading');
          assert.match(sql.trim().replace(/\s+/g, ' '), /^SELECT .+ FROM (don_hang d|chi_tiet_don ct)\b/);
        }
        return ctx.run(sql, params, session);
      },
      release: () => assert.equal(state, 'idle'),
    };
  };

  ctx.read = (sql, params, session) => {
    if (session !== null && Object.hasOwn(transitions, sql)) return rows();
    if (sql.includes('FROM nguoi_dung')) {
      const user = ctx.data.users[params[0]];
      return user ? rows({ ...user }) : rows();
    }
    if (sql.includes('FROM don_hang d')) {
      if (sql.includes('count(*)')) {
        assert.match(sql, /SELECT count\(\*\)::text AS tong/);
        return rows({ tong: ctx.countText ?? String(loc(sql, params).length) });
      }
      if (sql.includes('WHERE d.id = $1')) {
        return project(sql, ctx.data.orders.filter((r) => r.id === String(params[0])), HEADER_BIGINT);
      }
      if (sql.includes('WHERE d.ma_client = $1')) {
        assert.match(sql, /WHERE d\.ma_client = \$1 AND d\.khach_id IS NULL$/);
        return project(sql, ctx.data.orders.filter((r) => r.ma_client === params[0] && r.khach_id === null), HEADER_BIGINT);
      }
      const [limit, offset] = params.slice(-2);
      const sorted = loc(sql, params)
        .sort((a, b) => b.tao_luc.localeCompare(a.tao_luc) || cmpId(b.id, a.id));
      return project(sql, sorted.slice(offset, offset + limit), HEADER_BIGINT);
    }
    if (sql.includes('FROM chi_tiet_don ct')) {
      const ids = new Set(params[0].map(String));
      const selected = ctx.data.details.filter((r) => ids.has(r.don_hang_id))
        .sort((a, b) => cmpId(a.don_hang_id, b.don_hang_id) || cmpId(a.id, b.id));
      return project(sql, selected, DETAIL_BIGINT);
    }
    if (sql.includes('FROM chi_tiet_don_tuy_chon')) {
      const ids = new Set(params[0].map(String));
      const selected = ctx.data.choices.filter((r) => ids.has(r.chi_tiet_don_id));
      return project(sql, selected, CHOICE_BIGINT);
    }
    throw new Error('Unexpected SQL in GET order mock');
  };
  return ctx;
}

async function mo(t, ctx = model()) {
  const before = structuredClone(ctx.data);
  const call = await serve(t, ctx);
  t.after(() => {
    assert.deepEqual(ctx.data, before);
    assert.ok(ctx.calls.every(({ query }) => query.startsWith('SELECT ') ||
      ['BEGIN', READ_ISOLATION, 'COMMIT', 'ROLLBACK'].includes(query)));
  });
  const get = (path = ROOT, authorization = bearer(OWNER)) => call(path, {
    method: 'GET', headers: authorization ? { Authorization: authorization } : {},
  });
  return { ctx, get };
}

function keys(value, expected) {
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort());
}

function expectError(res, status, code) {
  assert.equal(res.status, status);
  keys(res.body, ['error']);
  keys(res.body.error, ['code', 'message']);
  assert.equal(res.body.error.code, code);
}

function onlyAuth(ctx) {
  assert.equal(ctx.calls.every(({ query }) => query.includes('FROM nguoi_dung')), true);
}

function noDetails(ctx) {
  assert.equal(ctx.calls.some(({ query }) => query.includes('FROM chi_tiet_don')), false);
}

function dsId(res, expected) {
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.don_hang.map((r) => r.id), expected);
}

for (const [key, label, auth, status, error] of [
  ['A01', 'thiếu token', () => null, 401, 'UNAUTHORIZED'],
  ['A02', 'token sai', () => 'Bearer invalid-signed-value', 401, 'UNAUTHORIZED'],
  ['A03', 'token hết hạn', () => bearer(OWNER, '-1s'), 401, 'UNAUTHORIZED'],
  ['A04', 'tài khoản khóa', () => bearer(LOCKED), 403, 'TAI_KHOAN_BI_KHOA'],
]) {
  test('GET-' + key + ' ' + label + ' trên cả hai GET', async (t) => {
    const { ctx, get } = await mo(t);
    for (const path of [ROOT, ROOT + '/7']) expectError(await get(path, auth()), status, error);
    onlyAuth(ctx);
  });
}

test('GET-A05 chủ chuỗi thấy toàn chuỗi hoặc lọc chi nhánh', async (t) => {
  const { get } = await mo(t);
  dsId(await get(), [14, 13, 12, 7, 6]);
  dsId(await get(ROOT + '?chi_nhanh_id=2'), [14, 12]);
  assert.equal((await get(ROOT + '/12')).status, 200);
});

test('GET-A06 quản lý luôn dùng chi nhánh DB cho count và page', async (t) => {
  const { ctx, get } = await mo(t);
  for (const query of ['', '?chi_nhanh_id=1', '?chi_nhanh_id=2', '?chi_nhanh_id=invalid']) {
    const res = await get(ROOT + query, bearer(MANAGER));
    dsId(res, [13, 7, 6]);
    assert.equal(res.body.tong, 3);
  }
  const ds = ctx.calls.filter(({ query }) => query.includes('FROM don_hang d'));
  assert.equal(ds.length, 8);
  for (const { query, params } of ds) {
    assert.match(query, /d\.chi_nhanh_id = \$1/);
    assert.equal(params[0], 1);
  }
});

test('GET-A07 JWT ghi chi nhánh cũ, DB đã chuyển chi nhánh', async (t) => {
  const ctx = model();
  ctx.data.users[MANAGER].chi_nhanh_id = 2;
  const { get } = await mo(t, ctx);
  const token = 'Bearer ' + kyToken(taiKhoan(MANAGER, 'QUAN_LY', 1));
  dsId(await get(ROOT + '?chi_nhanh_id=1', token), [14, 12]);
  assert.equal((await get(ROOT + '/12', token)).status, 200);
  expectError(await get(ROOT + '/7', token), 403, 'FORBIDDEN');
});

for (const [index, value] of [null, 0, -1, 1.5, Number(UNSAFE)].entries()) {
  test('GET-A08.' + (index + 1) + ' ngữ cảnh chi nhánh không hợp lệ bị từ chối', async (t) => {
    const ctx = model();
    ctx.data.users[MANAGER].chi_nhanh_id = value;
    const { get } = await mo(t, ctx);
    expectError(await get(ROOT, bearer(MANAGER)), 403, 'FORBIDDEN');
    expectError(await get(ROOT + '/7', bearer(MANAGER)), 403, 'FORBIDDEN');
    onlyAuth(ctx);
  });
}

test('GET-A09 khách không đọc danh sách Admin', async (t) => {
  const { ctx, get } = await mo(t);
  expectError(await get(ROOT, bearer(CUSTOMER)), 403, 'FORBIDDEN');
  onlyAuth(ctx);
});

test('GET-A10 khách đọc ID đơn của mình', async (t) => {
  const { get } = await mo(t);
  const res = await get(ROOT + '/7', bearer(CUSTOMER));
  assert.equal(res.status, 200);
  assert.equal(res.body.khach_id, CUSTOMER);
  assert.equal(res.body.id, 7);
});

test('GET-A11 khách khác hoặc quản lý khác chi nhánh bị chặn trước snapshot', async (t) => {
  const { ctx, get } = await mo(t);
  expectError(await get(ROOT + '/12', bearer(CUSTOMER)), 403, 'FORBIDDEN');
  expectError(await get(ROOT + '/12', bearer(MANAGER)), 403, 'FORBIDDEN');
  expectError(await get(ROOT + '/6', bearer(CUSTOMER)), 403, 'FORBIDDEN');
  noDetails(ctx);
});

test('GET-A12 tài khoản DB đã mất độ chính xác bị chặn trước lookup đơn', async (t) => {
  const ctx = model();
  ctx.data.users[CUSTOMER].id = Number(UNSAFE);
  ctx.data.users[MANAGER].id = Number(UNSAFE);
  ctx.data.users[OWNER].id = Number(UNSAFE);
  const { get } = await mo(t, ctx);
  expectError(await get(ROOT + '/7', bearer(CUSTOMER)), 403, 'FORBIDDEN');
  expectError(await get(ROOT, bearer(MANAGER)), 403, 'FORBIDDEN');
  expectError(await get(), 403, 'FORBIDDEN');
  onlyAuth(ctx);
});

test('GET-A13 ID hợp lệ chưa có đơn trả 404 trước snapshot', async (t) => {
  const { ctx, get } = await mo(t);
  expectError(await get(ROOT + '/999'), 404, 'NOT_FOUND');
  noDetails(ctx);
});

for (const [index, input] of ['0', '-7', '7.2', UNSAFE, COLLISION, '7.00000000000000001', '7000000000000000001e-18'].entries()) {
  test('GET-V01.' + (index + 1) + ' ID đọc không hợp lệ trả 400 trước query đơn', async (t) => {
    const { ctx, get } = await mo(t);
    expectError(await get(ROOT + '/' + encodeURIComponent(input)), 400, 'VALIDATION');
    onlyAuth(ctx);
  });
}

test('GET-V02 ID và offset ở biên safe integer không mất chính xác', async (t) => {
  const ctx = model();
  ctx.data.orders.push(don(MAX, MAX, null, 'CHO_PHA', '2026-12-13T17:00:00.000Z'));
  const { get } = await mo(t, ctx);
  const item = await get(ROOT + '/' + MAX);
  assert.equal(item.status, 200);
  assert.equal(item.body.id, MAX);
  assert.deepEqual(ctx.calls.find(({ query }) => query.includes('WHERE d.id = $1')).params, [MAX]);
  dsId(await get(ROOT + '?chi_nhanh_id=' + MAX), [MAX]);
  const res = await get(ROOT + '?offset=' + MAX);
  dsId(res, []);
  assert.equal(res.body.offset, MAX);
  assert.equal(ctx.calls.findLast(({ query }) => query.includes(' OFFSET ')).params.at(-1), MAX);
});

test('GET-V03 giữ biểu diễn số chính xác đã được P1 chấp nhận', async (t) => {
  const { get } = await mo(t);
  for (const input of ['7e0', '0x7', '0b111', '0o7', '+7', ' 7 ', '0.0700e2', '700e-2']) {
    const res = await get(ROOT + '/' + encodeURIComponent(input));
    assert.equal(res.status, 200);
    assert.equal(res.body.id, 7);
  }
  const res = await get(ROOT + '?chi_nhanh_id[]=0x1&limit[]=2e0&offset=%2B1');
  dsId(res, [7, 6]);
  assert.equal(res.body.limit, 2);
  assert.equal(res.body.offset, 1);
});

for (const [key, query] of [
  ['V04', 'offset=-1'], ['V05', 'offset=' + UNSAFE], ['V06', 'offset=1.0000000000000000001'],
  ['V07', 'offset=1e-999'], ['V08', 'limit=10.0000000000000000001'], ['V09', 'limit=0'],
  ['V10', 'limit=1e309'], ['V11', 'chi_nhanh_id=' + COLLISION], ['V12', 'chi_nhanh_id=1.00000000000000001'],
  ['V13', 'limit=1&limit=2'], ['V14', 'offset[wrong]=1'], ['V15', 'chi_nhanh_id=1&chi_nhanh_id=2'],
  ['V16', 'trang_thai=NO'], ['V17', 'trang_thai[]=CHO_PHA'], ['V18', 'tu=2026-02-30'],
  ['V19', 'tu=2026-12-14&den=2026-12-13'], ['V20', 'tu=2026-12-13&tu=2026-12-14'],
]) {
  test('GET-' + key + ' query ngoài contract dừng trước query đơn', async (t) => {
    const { ctx, get } = await mo(t);
    expectError(await get(ROOT + '?' + query), 400, 'VALIDATION');
    onlyAuth(ctx);
  });
}

test('GET-V21 query rỗng, mặc định, cap và không thêm giới hạn ngày', async (t) => {
  const { get } = await mo(t);
  const res = await get(ROOT + '?chi_nhanh_id=&trang_thai=&tu=&den=&limit=&offset=');
  dsId(res, [14, 13, 12, 7, 6]);
  assert.deepEqual([res.body.limit, res.body.offset, res.body.tong], [50, 0, 5]);
  for (const limit of ['201', '9007199254740993', '1e100']) {
    const capped = await get(ROOT + '?limit=' + limit + '&tu=2020-01-01&den=2026-12-13');
    dsId(capped, [13, 12, 7, 6]);
    assert.equal(capped.body.limit, 200);
  }
});

test('GET-V22 count/page dùng tham số, nửa đêm VN, sort số và kết quả cùng mốc', async (t) => {
  const { ctx, get } = await mo(t);
  const res = await get(ROOT + '?trang_thai=CHO_PHA&tu=2026-12-13&den=2026-12-13&limit=1&offset=1');
  dsId(res, [7]);
  assert.equal(res.body.tong, 2);
  const cohort = ctx.calls.slice(1);
  const [begin, isolation, count, page, details, commit] = cohort;
  assert.deepEqual([begin.query, isolation.query, commit.query], ['BEGIN', READ_ISOLATION, 'COMMIT']);
  assert.notEqual(begin.session, null);
  assert.ok(cohort.every(({ session }) => session === begin.session));
  for (const { query } of [count, page]) {
    assert.match(query, /d\.trang_thai = \$1/);
    assert.ok(query.includes("d.tao_luc >= ($2::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')"));
    assert.ok(query.includes("d.tao_luc < ((($3::date + 1)::timestamp) AT TIME ZONE 'Asia/Ho_Chi_Minh')"));
    assert.doesNotMatch(query, /2026-12-13|CHO_PHA/);
  }
  assert.match(page.query, /ORDER BY d\.tao_luc DESC, d\.id DESC LIMIT \$4 OFFSET \$5/);
  assert.deepEqual(count.params, ['CHO_PHA', '2026-12-13', '2026-12-13']);
  assert.deepEqual(page.params, [...count.params, 1, 1]);
  assert.match(details.query, /WHERE ct\.don_hang_id = ANY\(\$1::bigint\[\]\) ORDER BY ct\.don_hang_id, ct\.id/);
  assert.deepEqual(details.params, [[7]]);
});

test('GET-D01 envelope, projection không ma_client và snapshot rút gọn', async (t) => {
  const { ctx, get } = await mo(t);
  const res = await get();
  dsId(res, [14, 13, 12, 7, 6]);
  keys(res.body, ['don_hang', 'tong', 'limit', 'offset']);
  for (const order of res.body.don_hang) keys(order, [...HEADER_KEYS, 'mon']);
  const order = res.body.don_hang.find(({ id }) => id === 7);
  const guest = res.body.don_hang.find(({ id }) => id === 6);
  assert.deepEqual([order.ban_id, order.ca_lam_id, order.ma_giam_gia_id, order.khach_id], [41, 90, 91, CUSTOMER]);
  assert.deepEqual([guest.ca_lam_id, guest.ma_giam_gia_id, guest.khach_id], [null, null, null]);
  assert.deepEqual([order.tong_tien_hang, order.tien_giam, order.thanh_tien], [7000, 1000, 6000]);
  assert.deepEqual(order.mon, [
    { mon_id: 71, ten_mon: 'Món cũ không tính phí', so_luong: 1, thanh_tien: 0 },
    { mon_id: 71, ten_mon: 'Món cũ có topping', so_luong: 1, thanh_tien: 7000 },
  ]);
  assert.equal(res.body.don_hang.find(({ id }) => id === 12).mon[0].ten_mon, 'Tên riêng của đơn khác');
  const selects = ctx.calls.filter(({ query }) => query.startsWith('SELECT '));
  assert.doesNotMatch(selects[2].query, /ma_client/);
  assert.equal(selects.length, 4);
});

test('GET-D02 chi tiết object, snapshot đầy đủ và không ma_client ở SQL', async (t) => {
  const { ctx, get } = await mo(t);
  const res = await get(ROOT + '/7');
  assert.equal(res.status, 200);
  keys(res.body, [...HEADER_KEYS, 'chi_tiet']);
  assert.equal(res.body.ten_ban, 'Bàn QA');
  assert.equal(res.body.chi_nhanh_ten, 'Chi nhánh 1');
  assert.equal(res.body.ghi_chu, 'Giao tại bàn');
  assert.equal(res.body.hoan_tat_luc, null);
  assert.equal(res.body.huy_luc, null);
  assert.equal(res.body.ly_do_huy, null);
  assert.deepEqual(res.body.chi_tiet, [
    {
      id: 2, don_hang_id: 7, mon_id: 71, ten_mon: 'Món cũ không tính phí', don_gia: 0,
      phu_thu: 0, so_luong: 1, thanh_tien: 0, ghi_chu: null,
      tuy_chon: [{ id: 51, ten: 'Size cũ', phu_thu: 0 }], topping: [],
    },
    {
      id: 10, don_hang_id: 7, mon_id: 71, ten_mon: 'Món cũ có topping', don_gia: 6000,
      phu_thu: 1000, so_luong: 1, thanh_tien: 7000, ghi_chu: null,
      tuy_chon: [], topping: [{ id: 61, ten: 'Topping cũ', gia: 1000, so_luong: 1 }],
    },
  ]);
  assert.doesNotMatch(ctx.calls[1].query, /ma_client/);
  assert.match(ctx.calls[3].query, /WHERE chi_tiet_don_id = ANY\(\$1::bigint\[\]\) ORDER BY id/);
  assert.deepEqual(ctx.calls[3].params, [[2, 10]]);
});

test('GET-D03 danh sách rỗng và đơn cũ không có chi tiết giữ cấu trúc', async (t) => {
  const { ctx, get } = await mo(t);
  assert.deepEqual(await get(ROOT + '?chi_nhanh_id=99'), {
    status: 200, body: { don_hang: [], tong: 0, limit: 50, offset: 0 },
  });
  noDetails(ctx);
  const res = await get(ROOT + '/6');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.chi_tiet, []);
  assert.equal(res.body.ca_lam_id, null);
  assert.equal(res.body.ma_giam_gia_id, null);
  assert.equal(res.body.khach_id, null);
});

test('GET-D04 tiền 0 và số ở biên safe integer vẫn là JSON number', async (t) => {
  const ctx = model();
  const order = ctx.data.orders[1];
  order.tong_tien_hang = String(MAX);
  order.thanh_tien = '0';
  order.tien_giam = String(MAX);
  const { get } = await mo(t, ctx);
  const res = await get(ROOT + '/7');
  assert.equal(res.status, 200);
  assert.deepEqual([res.body.tong_tien_hang, res.body.tien_giam, res.body.thanh_tien], [MAX, MAX, 0]);
});

test('GET-N01 cả page trả INTERNAL khi hai ID DB trùng nếu ép Number', async (t) => {
  const ctx = model();
  assert.equal(Number(UNSAFE), Number(COLLISION));
  ctx.data.orders.push(
    don(UNSAFE, 2, null, 'CHO_PHA', '2026-12-13T17:00:00.000Z'),
    don(COLLISION, 2, null, 'CHO_PHA', '2026-12-13T17:00:00.000Z')
  );
  const { get } = await mo(t, ctx);
  expectError(await get(), 500, 'INTERNAL');
  noDetails(ctx);
});

for (const [key, field, data] of [
  ['N02', 'ban_id', COLLISION], ['N03', 'ca_lam_id', COLLISION], ['N04', 'ma_giam_gia_id', '0'],
  ['N05', 'tong_tien_hang', COLLISION], ['N06', 'tien_giam', COLLISION], ['N07', 'thanh_tien', COLLISION],
]) {
  test('GET-' + key + ' header unsafe không trả DTO một phần', async (t) => {
    const ctx = model();
    ctx.data.orders[1][field] = data;
    const { get } = await mo(t, ctx);
    expectError(await get(), 500, 'INTERNAL');
    expectError(await get(ROOT + '/7'), 500, 'INTERNAL');
    noDetails(ctx);
  });
}

test('GET-N08 khach_id và chi_nhanh_id unsafe không được dùng để kiểm quyền', async (t) => {
  const ctx = model();
  const order = ctx.data.orders[1];
  order.khach_id = COLLISION;
  order.chi_nhanh_id = UNSAFE;
  const { get } = await mo(t, ctx);
  expectError(await get(ROOT + '/7', bearer(CUSTOMER)), 500, 'INTERNAL');
  expectError(await get(ROOT + '/7', bearer(MANAGER)), 500, 'INTERNAL');
  noDetails(ctx);
});

for (const [key, field] of [['N09', 'id'], ['N10', 'mon_id'], ['N11', 'don_gia'], ['N12', 'phu_thu'], ['N13', 'thanh_tien']]) {
  test('GET-' + key + ' số của chi tiết unsafe dừng trước truy vấn lựa chọn', async (t) => {
    const ctx = model();
    ctx.data.details[1][field] = COLLISION;
    const { get } = await mo(t, ctx);
    expectError(await get(), 500, 'INTERNAL');
    expectError(await get(ROOT + '/7'), 500, 'INTERNAL');
    assert.equal(ctx.calls.some(({ query }) => query.includes('FROM chi_tiet_don_tuy_chon')), false);
  });
}

for (const [key, index, field] of [
  ['N14', 0, 'tuy_chon_id'], ['N15', 1, 'topping_id'], ['N16', 0, 'phu_thu_snapshot'],
]) {
  test('GET-' + key + ' snapshot lựa chọn unsafe không bị trả về', async (t) => {
    const ctx = model();
    ctx.data.choices[index][field] = COLLISION;
    const { get } = await mo(t, ctx);
    expectError(await get(ROOT + '/7'), 500, 'INTERNAL');
  });
}

test('GET-N17 count phải là số JSON an toàn', async (t) => {
  const ctx = model();
  ctx.countText = COLLISION;
  const { get } = await mo(t, ctx);
  expectError(await get(), 500, 'INTERNAL');
  assert.equal(ctx.calls.filter(({ query }) => query.startsWith('SELECT ')).length, 2);
  assert.equal(ctx.calls.at(-1).query, 'ROLLBACK');
  noDetails(ctx);
});

test('GET-N18 hai ID sát biên an toàn vẫn ghép đúng snapshot riêng', async (t) => {
  const ctx = model();
  const date = '2026-12-13T17:00:00.000Z';
  ctx.data.orders.push(don(MAX - 1, 2, null, 'CHO_PHA', date), don(MAX, 2, null, 'CHO_PHA', date));
  ctx.data.details.push(chiTiet(MAX - 1, MAX - 1, 'Snapshot A', '1000'), chiTiet(MAX, MAX, 'Snapshot B', '2000'));
  const { get } = await mo(t, ctx);
  const res = await get(ROOT + '?limit=2');
  dsId(res, [MAX, MAX - 1]);
  assert.deepEqual(res.body.don_hang.map(({ mon }) => mon.map(({ ten_mon }) => ten_mon)), [['Snapshot B'], ['Snapshot A']]);
});

test('GET-P01 public UUID giữ DTO guest và trả 404 chung cho đơn thành viên', async (t) => {
  const { ctx, get } = await mo(t);
  const missing = await get(ROOT + '/ma-client/' + randomUUID(), null);
  expectError(missing, 404, 'NOT_FOUND');
  for (const order of ctx.data.orders) {
    const res = await get(ROOT + '/ma-client/' + order.ma_client, null);
    if (order.khach_id !== null) {
      assert.deepEqual(res, missing);
      continue;
    }
    assert.equal(res.status, 200);
    keys(res.body, [...HEADER_KEYS, 'ma_client', 'chi_tiet']);
    assert.equal(res.body.ma_client, order.ma_client);
    assert.equal(res.body.id, Number(order.id));
  }
  assert.equal(ctx.calls.some(({ query }) => query.includes('FROM nguoi_dung')), false);
  const publicReads = ctx.calls.filter(({ query }) => query.includes('FROM don_hang d'));
  assert.equal(publicReads.length, ctx.data.orders.length + 1);
  for (const { query } of publicReads) assert.match(query, /, d\.ma_client FROM .* WHERE d\.ma_client = \$1 AND d\.khach_id IS NULL$/);
});

test('GET-P02 public UUID giữ 400, chặn guest unsafe và ẩn đơn thành viên unsafe', async (t) => {
  const ctx = model();
  ctx.data.orders[0].thanh_tien = COLLISION;
  ctx.data.orders[1].thanh_tien = COLLISION;
  const { get } = await mo(t, ctx);
  expectError(await get(ROOT + '/ma-client/invalid', null), 400, 'VALIDATION');
  const missing = await get(ROOT + '/ma-client/' + randomUUID(), null);
  expectError(missing, 404, 'NOT_FOUND');
  expectError(await get(ROOT + '/ma-client/' + ctx.data.orders[0].ma_client, null), 500, 'INTERNAL');
  assert.deepEqual(await get(ROOT + '/ma-client/' + ctx.data.orders[1].ma_client, null), missing);
  noDetails(ctx);
});
