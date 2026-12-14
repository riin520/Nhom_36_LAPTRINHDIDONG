'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { fixture, serve, bearer, deferred, rows } = require('./orderHttpMock');
const AppError = require('../../src/utils/AppError');

const ROOT = '/api/don-hang';
const CLOSE = '/api/ca-lam/81/chot';
const OWNER = 1;
const MANAGER = 2;
const A = 5;
const B = 6;
const LOCKED = 7;
const UNKNOWN_ROLE = 8;
const OPEN = 'CHO_PHA';
const BREW = 'DANG_PHA';
const DONE = 'HOAN_TAT';
const VOID = 'HUY';
const CLOCK = '2026-12-13T03:00:00.000Z';
const MAX_POINTS = 2147483647;
const MONEY = ['tong_tien_hang', 'tien_giam', 'thanh_tien'];
const SIX = ['id', 'ma_don', 'trang_thai', ...MONEY];

function order(id, customer, branch, state) {
  return {
    id, khach_id: customer, chi_nhanh_id: branch, ca_lam_id: '81', ma_giam_gia_id: '91',
    ma_client: randomUUID(), ma_don: 'QA-' + id, trang_thai: state,
    tong_tien_hang: '72600', tien_giam: '10000', thanh_tien: '62600',
    phuong_thuc_tt: 'TIEN_MAT', hoan_tat_luc: null, huy_luc: null, ly_do_huy: null,
  };
}

function user(id, role, branch = null, locked = false) {
  return { id, vai_tro: role, chi_nhanh_id: branch, bi_khoa: locked, diem_tich_luy: 8 };
}

function project(columns, record, castFields) {
  const items = columns.trim().split(', ').map((c) => {
    const info = /^(\w+)(::text)?(?: AS (\w+))?$/.exec(c);
    assert.ok(info, 'Unsupported explicit projection');
    return { key: info[1], asText: Boolean(info[2]), name: info[3] ?? info[1] };
  });
  for (const key of castFields) {
    assert.ok(items.some((i) => i.key === key && i.name === key && i.asText), key);
  }
  if (!record) return rows();
  return rows(Object.fromEntries(items.map(({ key, asText, name }) => {
    assert.ok(Object.hasOwn(record, key), key);
    const value = record[key];
    return [name, asText && value !== null ? String(value) : value];
  })));
}

function model() {
  const ctx = fixture();
  const guest = order('101', null, '1', OPEN);
  const member = order('102', String(A), '1', BREW);
  const sibling = order('103', String(A), '1', BREW);
  const foreign = order('104', String(B), '2', OPEN);
  ctx.sample = { guest, member, sibling, foreign };
  ctx.state = {
    orders: [guest, member, sibling, foreign],
    users: {
      [OWNER]: user(OWNER, 'CHU_CHUOI'), [MANAGER]: user(MANAGER, 'QUAN_LY', 1),
      [A]: user(A, 'KHACH'), [B]: user(B, 'KHACH'),
      [LOCKED]: user(LOCKED, 'KHACH', null, true), [UNKNOWN_ROLE]: user(UNKNOWN_ROLE, 'QA_UNKNOWN'),
    },
    shift: {
      id: '81', chi_nhanh_id: '1', nguoi_dung_id: String(MANAGER), tien_dau_ca: '20000',
      trang_thai: 'DANG_MO', mo_luc: new Date('2026-12-12T16:00:00Z'), ghi_chu: 'QA shift',
    },
    log: [],
    ledger: [],
    voucherUsed: 4,
    details: [{ don_hang_id: '102', mon_id: '51', ten_mon: 'QA snapshot', thanh_tien: '72600' }],
    choices: [{ id: '501', ten_snapshot: 'QA option', phu_thu_snapshot: '1000' }],
  };
  ctx.final = [];
  ctx.waits = [];
  let nextSession = 0;
  const locks = new Map();

  ctx.read = (sql, [id]) => {
    assert.match(sql, /FROM nguoi_dung WHERE id = \$1$/);
    return ctx.state.users[id] ? rows({ ...ctx.state.users[id] }) : rows();
  };

  async function lock(tx, table, id) {
    const key = table + ':' + id;
    while (locks.has(key) && !tx.keys.has(key)) {
      ctx.waits.push({ table, holder: locks.get(key).owner, waiter: tx.session });
      ctx.onWait?.(table);
      await locks.get(key).latch.promise;
    }
    if (!locks.has(key)) locks.set(key, { owner: tx.session, latch: deferred() });
    tx.keys.add(key);
  }

  function finish(tx, action) {
    if (action === 'COMMIT') {
      if (tx.order) {
        const index = ctx.state.orders.findIndex((r) => r.id === tx.order.id);
        assert.ok(index >= 0);
        ctx.state.orders[index] = tx.order;
      }
      if (tx.points) ctx.state.users[tx.points.id].diem_tich_luy = tx.points.value;
      if (tx.shift) ctx.state.shift = tx.shift;
      ctx.state.ledger.push(...tx.ledger);
      ctx.state.log.push(...tx.log);
    }
    for (const key of tx.keys) {
      const held = locks.get(key);
      assert.equal(held.owner, tx.session);
      locks.delete(key);
      held.latch.resolve();
    }
    tx.active = false;
    ctx.final.push({ action, session: tx.session });
    return rows();
  }

  function readShiftSummary([shiftId]) {
    const done = ctx.state.orders.filter((r) => r.ca_lam_id === String(shiftId) && r.trang_thai === DONE);
    const cash = done.filter((r) => r.phuong_thuc_tt === 'TIEN_MAT').reduce((sum, r) => sum + BigInt(r.thanh_tien), 0n);
    const wire = done.filter((r) => r.phuong_thuc_tt === 'CHUYEN_KHOAN').reduce((sum, r) => sum + BigInt(r.thanh_tien), 0n);
    return rows({ tien_mat: String(cash), tien_ck: String(wire), doanh_thu_ca: String(cash + wire) });
  }

  async function execute(tx, sql, params) {
    if (sql === 'BEGIN') {
      tx.active = true;
      return rows();
    }
    assert.ok(tx.active, 'SQL outside modeled transaction');
    if (sql === 'COMMIT' || sql === 'ROLLBACK') return finish(tx, sql);

    const orderLock = /^SELECT (.+?) FROM don_hang WHERE (id = \$1|ma_client = \$1 AND khach_id IS NULL) FOR UPDATE$/.exec(sql);
    if (orderLock) {
      const isPublic = orderLock[2].startsWith('ma_client');
      const matches = isPublic
        ? (r) => r.ma_client === params[0] && r.khach_id === null
        : (r) => r.id === String(params[0]);
      const initial = ctx.state.orders.find(matches);
      if (!initial) return rows();
      await lock(tx, 'order', initial.id);
      tx.orderId = initial.id;
      const required = isPublic ? ['id', ...MONEY] : ['id', 'chi_nhanh_id', 'khach_id', ...MONEY];
      const record = ctx.state.orders.find(matches);
      return project(orderLock[1], record && { ...record, ...ctx.lookupOverride }, required);
    }

    if (sql.startsWith('UPDATE don_hang SET trang_thai')) {
      const isPublic = sql.startsWith("UPDATE don_hang SET trang_thai = 'HUY'");
      const marker = isPublic
        ? /WHERE id = \$2 AND trang_thai = 'CHO_PHA' RETURNING (.+)$/
        : /WHERE id = \$3 AND trang_thai = \$4::varchar RETURNING (.+)$/;
      const columns = marker.exec(sql)?.[1];
      assert.ok(columns, 'Status UPDATE must keep old-state guard and project RETURNING');
      const [newState, reason, id, prior] = isPublic ? [VOID, params[0], params[1], OPEN] : params;
      assert.equal(String(id), tx.orderId);
      const order = ctx.state.orders.find((r) => r.id === tx.orderId && r.trang_thai === prior);
      if (!order || ctx.noOrderUpdate) return rows();
      tx.order = {
        ...order, trang_thai: newState,
        hoan_tat_luc: newState === DONE ? CLOCK : order.hoan_tat_luc,
        huy_luc: newState === VOID ? CLOCK : order.huy_luc,
        ly_do_huy: newState === VOID ? reason : order.ly_do_huy,
      };
      return project(columns, { ...tx.order, ...ctx.returningOverride }, ['id', ...MONEY]);
    }

    if (sql.startsWith('UPDATE nguoi_dung ')) {
      assert.match(sql, /^UPDATE nguoi_dung SET diem_tich_luy = diem_tich_luy \+ \$1 WHERE id = \$2 AND diem_tich_luy <= \$3::integer - \$1$/);
      const [increment, id, bound] = params;
      assert.equal(bound, MAX_POINTS);
      assert.ok(Number.isInteger(increment) && increment > 0 && increment <= bound);
      assert.equal(String(id), tx.order?.khach_id);
      await lock(tx, 'points', id);
      const existing = ctx.state.users[id];
      if (!existing || ctx.noPointsUpdate || existing.diem_tich_luy > bound - increment) return rows();
      tx.points = { id, value: existing.diem_tich_luy + increment };
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('INSERT INTO lich_su_diem')) {
      const [khach_id, don_hang_id, thay_doi, ly_do] = params;
      assert.equal(String(don_hang_id), tx.orderId);
      assert.equal(khach_id, tx.points?.id);
      tx.ledger.push({ khach_id, don_hang_id, thay_doi, ly_do });
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('INSERT INTO don_hang_log')) {
      const isPublic = sql.includes("VALUES ($1, 'CHO_PHA', 'HUY', NULL, $2)");
      const [don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id, ghi_chu] =
        isPublic ? [params[0], OPEN, VOID, null, params[1]] : params;
      assert.equal(String(don_hang_id), tx.orderId);
      tx.log.push({ don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id, ghi_chu });
      return { rows: [], rowCount: 1 };
    }

    if (sql === 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED') return rows();
    if (sql.endsWith('FROM nguoi_dung WHERE id = $1 FOR SHARE')) {
      return ctx.read(sql.replace(' FOR SHARE', ''), params);
    }
    if (sql.includes('FROM nguoi_dung WHERE id = $1 FOR UPDATE')) {
      await lock(tx, 'points', params[0]);
      return ctx.read(sql.replace(' FOR UPDATE', ''), params);
    }
    if (sql.includes('FROM ca_lam WHERE id = $1 FOR UPDATE')) {
      if (String(params[0]) !== ctx.state.shift.id) return rows();
      await lock(tx, 'shift', params[0]);
      return rows({ ...ctx.state.shift });
    }
    if (sql.startsWith('SELECT ma_don FROM don_hang')) {
      return rows(...ctx.state.orders.filter((r) => r.ca_lam_id === String(params[0]) &&
        [OPEN, BREW].includes(r.trang_thai)).map(({ ma_don }) => ({ ma_don })));
    }
    if (sql.includes("FROM don_hang WHERE ca_lam_id=$1 AND trang_thai='HOAN_TAT'")) return readShiftSummary(params);
    assert.match(sql, /^UPDATE ca_lam /);
    const [revenue, cashExpected, wire, cash, difference, id, changeNote, note] = params;
    assert.ok(tx.keys.has('shift:' + id));
    tx.shift = {
      ...ctx.state.shift, trang_thai: 'DA_DONG', dong_luc: new Date(CLOCK),
      doanh_thu_ca: String(revenue), tien_mat_ky_vong: String(cashExpected),
      tien_ck_thuc_te: String(wire), tien_mat_thuc_te: String(cash), tien_chenh_lech: String(difference),
      ghi_chu: changeNote ? note : ctx.state.shift.ghi_chu,
    };
    return rows({ ...tx.shift });
  }

  ctx.connect = () => {
    const tx = { session: ++nextSession, keys: new Set(), active: false, log: [], ledger: [] };
    return {
      async query(source, params = []) {
        const query = source.trim().replace(/\s+/g, ' ');
        ctx.calls.push({ query, params, session: tx.session });
        await ctx.before?.(query, tx.session);
        const result = await execute(tx, query, params);
        await ctx.after?.(query, tx.session);
        return result;
      },
      release() {
        assert.equal(tx.active, false);
        ctx.final.push({ action: 'RELEASE', session: tx.session });
      },
    };
  };
  return ctx;
}

const statusPath = (id) => ROOT + '/' + encodeURIComponent(id) + '/trang-thai';
const publicPath = (r) => ROOT + '/ma-client/' + r.ma_client + '/huy';
const header = (id) => id === null ? {} : { Authorization: bearer(id) };
const change = (state, actor = OWNER, reason) => ({
  method: 'PATCH', headers: header(actor), body: { trang_thai: state, ly_do_huy: reason },
});

function steps(ctx, session) {
  return ctx.calls.filter((c) => c.session === session).map(({ query }) => {
    if (query.includes('FOR UPDATE')) return 'SELECT FOR UPDATE';
    if (query.endsWith('FROM nguoi_dung WHERE id = $1 FOR SHARE')) return 'SELECT actor FOR SHARE';
    return /^(UPDATE \w+|INSERT INTO \w+)/.exec(query)?.[1] ?? query;
  });
}

function finalSteps(ctx, session) {
  return ctx.final.filter((x) => x.session === session).map((x) => x.action);
}

function holdCommit(ctx) {
  const reached = deferred();
  const gate = deferred();
  ctx.before = (query, session) => {
    if (query === 'COMMIT' && session === 1) {
      reached.resolve();
      return gate.promise;
    }
  };
  return { reached: reached.promise, release: gate.resolve };
}

async function expectBlocked(checkpoint, request) {
  await Promise.race([
    checkpoint,
    request.then(() => { throw new Error('Request completed before the modeled wait'); }),
  ]);
}

function internalFault() {
  return new AppError(500, 'INTERNAL', 'Loi he thong');
}

module.exports = {
  model, serve, bearer, deferred, internalFault,
  statusPath, publicPath, header, change, steps, finalSteps, holdCommit, expectBlocked,
  ROOT, CLOSE, OWNER, MANAGER, A, B, LOCKED, UNKNOWN_ROLE, OPEN, BREW, DONE, VOID, CLOCK, MAX_POINTS, MONEY, SIX,
};
