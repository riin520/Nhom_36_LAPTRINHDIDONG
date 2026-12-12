const assert = require('node:assert/strict');
const { after, before, describe, test } = require('node:test');

const enabled = process.env.N36_SHIFT_SQL_TEST === '1';

describe('PostgreSQL ca làm', () => {
  // Opt-out registers the cases without importing the adapter or app.
  const {
    createEnvironment, snapshot, within, USER_LOCK, BRANCH_LOCK, SHIFT_INSERT,
    SHIFT_UPDATE, USER_UPDATE, BRANCH_UPDATE,
  } = enabled ? require('./support/shiftIntegration') : {};
  const env = enabled ? createEnvironment() : undefined;
  let owner;
  let guest;
  let locked;
  let paused;
  let lastFailure;
  const current = '/api/ca-lam/hien-tai';
  const history = '/api/ca-lam';
  const open = '/api/ca-lam/mo';
  const max = '9007199254740991';
  const over = '9007199254740992';
  const fields = [
    'id', 'chi_nhanh_id', 'nguoi_dung_id', 'tien_dau_ca', 'mo_luc', 'dong_luc',
    'trang_thai', 'ghi_chu', 'doanh_thu_ca', 'tien_mat_ky_vong', 'tien_ck_ky_vong',
    'tien_mat_thuc_te', 'tien_ck_thuc_te', 'tien_chenh_lech',
  ];
  const ucFields = ['so_don_hoan_tat', 'so_don_huy', 'tong_tien_giam'];

  if (enabled) {
    before(async () => {
      await env.start();
      owner = await env.user('CHU_CHUOI');
      guest = await env.user('KHACH');
      paused = await env.branch(false);
      locked = await env.user('QUAN_LY', paused, true);
    });
    after(() => env.finish());
  }

  function scenario(name, run) {
    test(name, { skip: !enabled, timeout: 45000 }, async () => {
      // Quarantine the remaining cases on failure until the suite's teardown verifies cleanup.
      if (lastFailure) throw new Error('Blocked after ' + lastFailure);
      try {
        await run();
      } catch (error) {
        lastFailure = name;
        throw error;
      }
    });
  }

  const go = (method, path, who, body) => env.startRequest(method, path, who, body).done;
  const get = (path, who, query = '') => go('GET', path + query, who);
  const branchQuery = (id) => '?chi_nhanh_id=' + id;
  const close = (id) => '/api/ca-lam/' + id + '/chot';
  const staff = (id, kind) => '/api/nguoi-dung/' + id + (kind === 'lock' ? '/khoa' : '');
  const openBody = (id, cash = 0) => ({ chi_nhanh_id: id, tien_dau_ca: cash });
  const closeBody = (cash = 0, transfer = 0) => ({ tien_mat_thuc_te: cash, tien_ck_thuc_te: transfer });
  const record = (code, details) => console.log('SHIFT_CASE ' + JSON.stringify({ code, ...details }));

  function ok(result) {
    assert.equal(result.status, 200, result.body?.error?.code);
    return result.body;
  }

  function error(result, status, code) {
    assert.equal(result.status, status, result.body?.error?.code);
    assert.equal(result.body.error?.code, code);
  }

  async function manager(branchId) {
    return env.user('QUAN_LY', branchId ?? await env.branch());
  }

  async function shiftsOf(actor) {
    return env.read('SELECT id::text AS id, trang_thai FROM ca_lam WHERE nguoi_dung_id = $1 ORDER BY id', [actor.id]);
  }

  async function rowOf(id) {
    const [row] = await env.read(`
      SELECT id::text AS id, chi_nhanh_id::text AS chi_nhanh_id, nguoi_dung_id::text AS nguoi_dung_id,
             tien_dau_ca::text AS tien_dau_ca, mo_luc, dong_luc, trang_thai, ghi_chu,
             doanh_thu_ca::text AS doanh_thu_ca, tien_mat_ky_vong::text AS tien_mat_ky_vong,
             tien_mat_thuc_te::text AS tien_mat_thuc_te, tien_ck_thuc_te::text AS tien_ck_thuc_te,
             tien_chenh_lech::text AS tien_chenh_lech
        FROM ca_lam WHERE id = $1
    `, [id]);
    return row;
  }

  async function userOf(actor) {
    const [row] = await env.read('SELECT ho_ten, bi_khoa, chi_nhanh_id FROM nguoi_dung WHERE id = $1', [actor.id]);
    return row;
  }

  async function totals(id, beginning) {
    const orders = await env.read(`
      SELECT trang_thai, phuong_thuc_tt, thanh_tien::text AS amount, tien_giam::text AS discount
        FROM don_hang WHERE ca_lam_id = $1
    `, [id]);
    let cash = 0n;
    let transfer = 0n;
    let discount = 0n;
    let done = 0;
    let cancelled = 0;
    for (const order of orders) {
      if (order.trang_thai === 'HUY') cancelled++;
      if (order.trang_thai !== 'HOAN_TAT') continue;
      done++;
      discount += BigInt(order.discount);
      if (order.phuong_thuc_tt === 'TIEN_MAT') cash += BigInt(order.amount);
      if (order.phuong_thuc_tt === 'CHUYEN_KHOAN') transfer += BigInt(order.amount);
    }
    return { revenue: cash + transfer, expected: BigInt(beginning) + cash, transfer, done, cancelled, discount };
  }

  function safe(value) {
    if (value === null) return null;
    const number = Number(value);
    assert.ok(Number.isSafeInteger(number));
    return number;
  }

  async function oracle(id, includeCounts = false) {
    const row = await rowOf(id);
    const opened = row.trang_thai === 'DANG_MO';
    const sum = opened || includeCounts ? await totals(id, row.tien_dau_ca) : undefined;
    let transfer = null;
    if (!opened && row.doanh_thu_ca !== null && row.tien_mat_ky_vong !== null) {
      const revenue = BigInt(row.doanh_thu_ca);
      const cash = BigInt(row.tien_mat_ky_vong) - BigInt(row.tien_dau_ca);
      if (cash >= 0n && cash <= revenue) transfer = revenue - cash;
    }
    const dto = {
      id: safe(row.id),
      chi_nhanh_id: safe(row.chi_nhanh_id),
      nguoi_dung_id: safe(row.nguoi_dung_id),
      tien_dau_ca: safe(row.tien_dau_ca),
      mo_luc: row.mo_luc.toISOString(),
      dong_luc: opened ? null : row.dong_luc.toISOString(),
      trang_thai: row.trang_thai,
      ghi_chu: row.ghi_chu,
      doanh_thu_ca: safe(opened ? sum.revenue : row.doanh_thu_ca),
      tien_mat_ky_vong: safe(opened ? sum.expected : row.tien_mat_ky_vong),
      tien_ck_ky_vong: safe(opened ? sum.transfer : transfer),
      tien_mat_thuc_te: opened ? null : safe(row.tien_mat_thuc_te),
      tien_ck_thuc_te: opened ? null : safe(row.tien_ck_thuc_te),
      tien_chenh_lech: opened ? null : safe(row.tien_chenh_lech),
    };
    if (includeCounts) Object.assign(dto, {
      so_don_hoan_tat: sum.done,
      so_don_huy: sum.cancelled,
      tong_tien_giam: safe(sum.discount),
    });
    return dto;
  }

  async function sameDto(body, id, counts = false) {
    assert.deepEqual(Object.keys(body).sort(), (counts ? [...fields, ...ucFields] : [...fields]).sort());
    assert.deepEqual(body, await oracle(id, counts));
  }

  async function fixtureOrders(actor, id, orders) {
    const branch = actor.chi_nhanh_id;
    const board = await env.board(branch);
    const codes = [];
    for (const args of orders) codes.push(await env.order(branch, board, id, ...args));
    return codes;
  }

  async function compete(first, makeSecond, waiting, rollback = false) {
    let second;
    let lock;
    try {
      const pid = await within(first.reached.promise, 3000, 'Holding SQL did not complete');
      second = makeSecond();
      lock = await env.blocked(pid, second, waiting);
    } finally {
      first.release.resolve(rollback);
    }
    return { lock, first: await first.done, second: await second.done, secondScope: second };
  }

  scenario('CURRENT quyền, tổng theo ca, số liệu UC-04 và GET chỉ đọc', async () => {
    const a = await manager();
    const b = await manager();
    const stopped = await manager(paused);
    const id = await env.shift(a, { cash: '500000' });
    const previous = await env.shift(a, { status: 'DA_DONG' });
    const stoppedShift = await env.shift(stopped);
    await fixtureOrders(a, id, [
      ['HOAN_TAT', '300000', 'TIEN_MAT', '10000'], ['HOAN_TAT', '200000', 'CHUYEN_KHOAN', '20000'],
      ['HUY', '100000', 'TIEN_MAT', '1000'], ['CHO_PHA', '15000'], ['DANG_PHA', '45000'],
    ]);
    await fixtureOrders(a, previous, [['HOAN_TAT', '900000']]);
    const beforeGet = await snapshot();
    for (const actor of [null, 'invalid.jwt']) error(await get(current, actor), 401, 'UNAUTHORIZED');
    error(await get(current, locked), 403, 'TAI_KHOAN_BI_KHOA');
    error(await get(current, guest), 403, 'FORBIDDEN');
    error(await get(current, owner), 400, 'VALIDATION');
    error(await get(current, a, branchQuery(b.chi_nhanh_id)), 403, 'FORBIDDEN');
    error(await get(current, b), 404, 'NOT_FOUND');
    for (const [actor, query] of [[owner, branchQuery(a.chi_nhanh_id)], [a, ''], [a, branchQuery(a.chi_nhanh_id)]]) {
      const dto = ok(await get(current, actor, query));
      await sameDto(dto, id, true);
      assert.deepEqual([dto.doanh_thu_ca, dto.tien_mat_ky_vong, dto.tien_ck_ky_vong,
        dto.so_don_hoan_tat, dto.so_don_huy, dto.tong_tien_giam], [500000, 800000, 200000, 2, 1, 30000]);
    }
    const empty = ok(await get(current, stopped));
    await sameDto(empty, stoppedShift, true);
    assert.deepEqual([empty.doanh_thu_ca, empty.tien_mat_ky_vong, empty.tien_ck_ky_vong], [0, 0, 0]);
    assert.deepEqual(await snapshot(), beforeGet);
    record('CURRENT', { revenue: 500000, cash: 800000, transfer: 200000, complete: 2, cancelled: 1, discount: 30000 });
  });

  scenario('CURRENT token cũ và aggregate ngoài miền an toàn', async () => {
    const actor = await manager();
    const other = await manager();
    const old = env.token(actor);
    const id = await env.shift(other);
    ok(await go('PATCH', staff(actor.id, 'move'), owner, { chi_nhanh_id: other.chi_nhanh_id }));
    error(await get(current, old, branchQuery(actor.chi_nhanh_id)), 403, 'FORBIDDEN');
    await sameDto(ok(await get(current, old)), id, true);
    await fixtureOrders(other, id, [['HOAN_TAT', max], ['HOAN_TAT', '1', 'CHUYEN_KHOAN']]);
    assert.equal((await totals(id, '0')).revenue, BigInt(over));
    error(await get(current, old), 500, 'INTERNAL');
    await env.removeShift(other, id);
  });

  scenario('OPEN quyền, ngữ cảnh, dữ liệu sai, MAX_SAFE_INTEGER và bản ghi thực tế', async () => {
    const a = await manager();
    const b = await manager();
    const stopped = await manager(paused);
    const body = openBody(a.chi_nhanh_id);
    const baseline = await snapshot();
    for (const actor of [owner, guest]) error(await go('POST', open, actor, body), 403, 'FORBIDDEN');
    error(await go('POST', open, locked, openBody(paused)), 403, 'TAI_KHOAN_BI_KHOA');
    error(await go('POST', open, a, openBody(b.chi_nhanh_id)), 409, 'CHI_NHANH_DA_THAY_DOI');
    error(await go('POST', open, stopped, openBody(paused)), 409, 'CHI_NHANH_TAM_NGHI');
    for (const invalid of [{}, { ...body, tien_dau_ca: -1 }, { ...body, chi_nhanh_id: '1' },
      { ...body, tien_dau_ca: Number(over) }, { ...body, ghi_chu: null }, { ...body, them: true }]) {
      error(await go('POST', open, a, invalid), 400, 'VALIDATION');
    }
    assert.deepEqual(await snapshot(), baseline);
    const c = await manager();
    const [{ stamp: earliest }] = await env.read('SELECT clock_timestamp() AS stamp');
    for (const [actor, cash, note, expected] of [[a, 0, '  QA open  ', 'QA open'], [b, Number(max), undefined, null], [c, 9, '  ', null]]) {
      const request = openBody(actor.chi_nhanh_id, cash);
      if (note !== undefined) request.ghi_chu = note;
      const dto = ok(await go('POST', open, actor, request));
      await sameDto(dto, dto.id);
      const row = await rowOf(dto.id);
      const [{ stamp: latest }] = await env.read('SELECT clock_timestamp() AS stamp');
      assert.ok(row.mo_luc >= earliest && row.mo_luc <= latest);
      assert.deepEqual([dto.chi_nhanh_id, dto.nguoi_dung_id, dto.tien_dau_ca, dto.ghi_chu, dto.trang_thai],
        [actor.chi_nhanh_id, actor.id, cash, expected, 'DANG_MO']);
      for (const key of ['dong_luc', 'doanh_thu_ca', 'tien_mat_ky_vong', 'tien_mat_thuc_te', 'tien_ck_thuc_te', 'tien_chenh_lech']) {
        assert.equal(row[key], null);
      }
    }
  });

  function changeRequest(actor, kind, destination) {
    return kind === 'lock' ? { bi_khoa: true } : {
      chi_nhanh_id: destination, ho_ten: env.marker + '-moved-' + actor.id,
    };
  }

  function updateStaff(actor, kind, destination, gate) {
    return env.startRequest('PATCH', staff(actor.id, kind), owner, changeRequest(actor, kind, destination), { gate });
  }

  for (const [code, kind, order] of [
    ['C16-01', 'lock', 'open'], ['C16-02', 'move', 'open'], ['C16-03', 'lock', 'staff'],
    ['C16-04', 'move', 'staff'], ['C16-05', 'lock', 'rollback'], ['C16-06', 'move', 'rollback'],
  ]) {
    scenario(code + ' ' + kind + ' ' + order, async () => {
      const actor = await manager();
      const destination = await env.branch();
      const oldUser = await userOf(actor);
      const oldShift = await env.shift(actor, { status: 'DA_DONG' });
      const saved = await rowOf(oldShift);
      const create = (gate) => env.startRequest('POST', open, actor, openBody(actor.chi_nhanh_id), { gate, captureAuth: true });
      const patch = (gate) => updateStaff(actor, kind, destination, gate);
      const staffFirst = order === 'staff';
      const pair = staffFirst
        ? await compete(patch(USER_UPDATE), () => create(), USER_LOCK)
        : await compete(create(SHIFT_INSERT), () => patch(), USER_LOCK, order === 'rollback');
      const [post, employee] = staffFirst ? [pair.second, pair.first] : [pair.first, pair.second];
      if (order === 'open') {
        ok(post);
        error(employee, 409, 'NHAN_VIEN_DANG_CO_CA_MO');
        assert.deepEqual(await userOf(actor), oldUser);
      } else {
        ok(employee);
        if (order === 'rollback') error(post, 500, 'INTERNAL');
        if (staffFirst) {
          assert.deepEqual(pair.secondScope.auth, { locked: false, branch: actor.chi_nhanh_id });
          if (kind === 'lock') error(post, 403, 'TAI_KHOAN_BI_KHOA');
          else error(post, 409, 'CHI_NHANH_DA_THAY_DOI');
        }
        assert.deepEqual(await userOf(actor), { ...oldUser, ...changeRequest(actor, kind, destination) });
      }
      const live = (await shiftsOf(actor)).filter((row) => row.trang_thai === 'DANG_MO');
      assert.deepEqual(live, order === 'open' ? [{ id: String(post.body.id), trang_thai: 'DANG_MO' }] : []);
      if (order === 'open') await sameDto(post.body, post.body.id);
      assert.deepEqual(await rowOf(oldShift), saved);
      record(code, {
        ...pair.lock, statement: 'nguoi_dung FOR UPDATE', post: post.status, patch: employee.status,
        postCode: post.body.error?.code, patchCode: employee.body.error?.code,
        postTxn: order === 'open' ? 'COMMIT' : 'ROLLBACK', patchTxn: order === 'open' ? 'ROLLBACK' : 'COMMIT',
        authBeforePatchCommit: staffFirst ? pair.secondScope.auth : undefined, openRows: live.length, historyUnchanged: true,
      });
    });
  }

  for (const [code, sameManager] of [['C16-07', true], ['C16-08', false]]) {
    scenario(code + ' hai POST mở ca cạnh tranh', async () => {
      const actor = await manager();
      const other = sameManager ? actor : await manager(actor.chi_nhanh_id);
      const body = openBody(actor.chi_nhanh_id);
      const first = env.startRequest('POST', open, actor, body, { gate: SHIFT_INSERT });
      const pair = await compete(first, () => env.startRequest('POST', open, other, body), sameManager ? USER_LOCK : SHIFT_INSERT);
      const dto = ok(pair.first);
      error(pair.second, 409, 'DA_CO_CA_MO');
      if (!sameManager) assert.deepEqual(pair.secondScope.sqlError, {
        state: '23505', constraint: 'ux_ca_lam_mo_theo_chi_nhanh',
      });
      await sameDto(dto, dto.id);
      const rows = await env.read("SELECT id::text AS id, nguoi_dung_id FROM ca_lam WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO'",
        [actor.chi_nhanh_id]);
      assert.deepEqual(rows, [{ id: String(dto.id), nguoi_dung_id: actor.id }]);
      assert.deepEqual(await shiftsOf(other), sameManager ? [{ id: String(dto.id), trang_thai: 'DANG_MO' }] : []);
      record(code, {
        ...pair.lock, statement: sameManager ? 'nguoi_dung FOR UPDATE' : 'INSERT ca_lam', post: 200, secondPost: 409,
        codeSecond: 'DA_CO_CA_MO', sql: pair.secondScope.sqlError, txns: ['COMMIT', 'ROLLBACK'], openRows: rows.length,
      });
    });
  }

  scenario('INDEX người dùng cô lập theo hai chi nhánh, cho phép nhiều ca đóng', async () => {
    const actor = await manager();
    const other = await env.branch();
    await assert.rejects(env.db.trongGiaoDich(async (client) => {
      await env.shift(actor, {}, client);
      await env.shift(actor, { branchId: other }, client);
    }), { code: '23505', constraint: 'ux_ca_lam_mo_theo_nguoi_dung' });
    assert.deepEqual(await shiftsOf(actor), []);
    for (let i = 0; i < 2; i++) await env.shift(actor, { status: 'DA_DONG' });
    assert.deepEqual((await shiftsOf(actor)).map((row) => row.trang_thai), ['DA_DONG', 'DA_DONG']);
    record('INDEX', { state: '23505', constraint: 'ux_ca_lam_mo_theo_nguoi_dung', rollback: true, closedRows: 2 });
  });

  scenario('C17-01 UPDATE tạm nghỉ giữ khóa trước POST', async () => {
    const actor = await manager();
    let post;
    const lock = await env.db.trongGiaoDich(async (client) => {
      await client.query('UPDATE chi_nhanh SET dang_hoat_dong = false WHERE id = $1', [actor.chi_nhanh_id]);
      post = env.startRequest('POST', open, actor, openBody(actor.chi_nhanh_id));
      return env.blocked(client.processID, post, BRANCH_LOCK);
    });
    error(await post.done, 409, 'CHI_NHANH_TAM_NGHI');
    assert.deepEqual(await shiftsOf(actor), []);
    record('C17-01', { ...lock, statement: 'chi_nhanh FOR SHARE', fixtureUpdate: 'COMMIT', post: 409, openRows: 0 });
  });

  scenario('C17-02 POST giữ khóa chia sẻ trước UPDATE tạm nghỉ', async () => {
    const actor = await manager();
    const first = env.startRequest('POST', open, actor, openBody(actor.chi_nhanh_id), { gate: SHIFT_INSERT });
    let update;
    let lock;
    try {
      const holder = await within(first.reached.promise, 3000, 'POST did not hold the branch lock');
      await env.db.trongGiaoDich(async (client) => {
        update = client.query('UPDATE chi_nhanh SET dang_hoat_dong = false WHERE id = $1', [actor.chi_nhanh_id]);
        update.catch(() => {});
        try {
          lock = await env.blocked(holder, client.processID, BRANCH_UPDATE);
        } finally {
          first.release.resolve(false);
          await update;
        }
      });
    } finally {
      first.release.resolve(true);
    }
    const dto = ok(await first.done);
    await sameDto(dto, dto.id);
    const [branch] = await env.read('SELECT dang_hoat_dong FROM chi_nhanh WHERE id = $1', [actor.chi_nhanh_id]);
    assert.equal(branch.dang_hoat_dong, false);
    record('C17-02', { ...lock, statement: 'UPDATE chi_nhanh', fixtureUpdate: 'COMMIT', post: 200, openRows: 1 });
  });

  scenario('CLOSE quyền và không lộ đơn pending hoặc trạng thái ca ngoài quyền', async () => {
    const a = await manager();
    const b = await manager();
    const peer = await manager(a.chi_nhanh_id);
    const stopped = await manager(await env.branch(false));
    const id = await env.shift(a);
    const previous = await env.shift(a, { status: 'DA_DONG' });
    await fixtureOrders(a, id, [['CHO_PHA', '1']]);
    const baseline = await snapshot();
    for (const actor of [b, peer, owner, guest]) {
      for (const ca of [id, previous]) {
        const result = await go('PATCH', close(ca), actor, closeBody());
        error(result, 403, 'FORBIDDEN');
        assert.equal(Object.hasOwn(result.body, 'ma_don'), false);
      }
    }
    error(await go('PATCH', close(max), a, closeBody()), 404, 'NOT_FOUND');
    error(await go('PATCH', close(previous), a, closeBody()), 409, 'CA_DA_DONG');
    for (const invalid of [{}, { ...closeBody(), tien_mat_thuc_te: '0' }, closeBody(-1), closeBody(0, Number(over))]) {
      error(await go('PATCH', close(id), a, invalid), 400, 'VALIDATION');
    }
    assert.deepEqual(await snapshot(), baseline);
    const pausedId = await env.shift(stopped);
    await sameDto(ok(await go('PATCH', close(pausedId), stopped, closeBody())), pausedId);
  });

  scenario('CLOSE pending CHO_PHA, DANG_PHA, cả hai và cách ly theo ca', async () => {
    for (const statuses of [['CHO_PHA'], ['DANG_PHA'], ['DANG_PHA', 'CHO_PHA']]) {
      const actor = await manager();
      const id = await env.shift(actor);
      const other = await env.shift(actor, { status: 'DA_DONG' });
      const codes = await fixtureOrders(actor, id, statuses.map((status) => [status, '42000']));
      await fixtureOrders(actor, other, [['CHO_PHA', '99000']]);
      const initial = await rowOf(id);
      const result = await go('PATCH', close(id), actor, { ...closeBody(500, 600), ghi_chu: 'must not persist' });
      error(result, 409, 'CON_DON_CHUA_KET_THUC');
      assert.deepEqual(result.body.ma_don, codes.sort());
      assert.equal(Object.hasOwn(result.body.error, 'ma_don'), false);
      assert.deepEqual(await rowOf(id), initial);
    }
    const actor = await manager();
    const id = await env.shift(actor);
    const other = await env.shift(actor, { status: 'DA_DONG' });
    await fixtureOrders(actor, other, [['DANG_PHA', '99000']]);
    await sameDto(ok(await go('PATCH', close(id), actor, closeBody())), id);
  });

  async function checkSettlement(actor, id, body, note, expected) {
    const beforeClose = await rowOf(id);
    const sum = await totals(id, beforeClose.tien_dau_ca);
    const dto = ok(await go('PATCH', close(id), actor, body));
    await sameDto(dto, id);
    const settled = await rowOf(id);
    assert.equal(settled.trang_thai, 'DA_DONG');
    assert.equal(settled.mo_luc.getTime(), beforeClose.mo_luc.getTime());
    assert.ok(settled.dong_luc >= settled.mo_luc);
    assert.equal(settled.ghi_chu, note);
    assert.equal(settled.doanh_thu_ca, String(sum.revenue));
    assert.equal(settled.tien_mat_ky_vong, String(sum.expected));
    assert.equal(settled.tien_mat_thuc_te, String(body.tien_mat_thuc_te));
    assert.equal(settled.tien_ck_thuc_te, String(body.tien_ck_thuc_te));
    assert.equal(settled.tien_chenh_lech, String(BigInt(body.tien_mat_thuc_te) - sum.expected));
    assert.deepEqual([dto.doanh_thu_ca, dto.tien_mat_ky_vong, dto.tien_ck_ky_vong, dto.tien_chenh_lech], expected);
    return dto;
  }

  scenario('CLOSE oracle số tiền sau giảm, chênh lệch âm/dương/0 và ghi chú', async () => {
    const acceptance = await manager();
    const id = await env.shift(acceptance, { cash: '500000', note: 'note before close' });
    await fixtureOrders(acceptance, id, [
      ['HOAN_TAT', '300000', 'TIEN_MAT', '10000'], ['HOAN_TAT', '200000', 'CHUYEN_KHOAN', '3000'],
      ['HUY', '100000'],
    ]);
    const dto = await checkSettlement(acceptance, id, closeBody(780000, 190000), 'note before close',
      [500000, 800000, 200000, -20000]);
    record('CLOSE-ORACLE', {
      revenue: dto.doanh_thu_ca, cashExpected: dto.tien_mat_ky_vong, transferExpected: dto.tien_ck_ky_vong,
      cashActual: dto.tien_mat_thuc_te, transferActual: dto.tien_ck_thuc_te, difference: dto.tien_chenh_lech,
    });
    for (const [orders, cash, transfer, note, normalized, expected] of [
      [[['HOAN_TAT', '25']], 140, 0, '  trimmed  ', 'trimmed', [25, 125, 0, 15]],
      [[['HOAN_TAT', '30', 'CHUYEN_KHOAN']], 100, 35, '   ', null, [30, 100, 30, 0]],
      [[], 100, 0, undefined, env.marker, [0, 100, 0, 0]],
    ]) {
      const actor = await manager();
      const shift = await env.shift(actor, { cash: '100' });
      await fixtureOrders(actor, shift, orders);
      const body = closeBody(cash, transfer);
      if (note !== undefined) body.ghi_chu = note;
      await checkSettlement(actor, shift, body, normalized, expected);
    }
  });

  scenario('CLOSE tiền đúng biên, aggregate và snapshot ngoài miền không commit', async () => {
    const safeActor = await manager();
    const id = await env.shift(safeActor, { cash: String(BigInt(max) - 1n) });
    await fixtureOrders(safeActor, id, [['HOAN_TAT', '1']]);
    await checkSettlement(safeActor, id, closeBody(0, Number(max)), env.marker, [1, Number(max), 0, -Number(max)]);
    for (const [cash, orders] of [[max, [['HOAN_TAT', '1']]], ['0', [['HOAN_TAT', max], ['HOAN_TAT', '1']]],
      [over, []]]) {
      const actor = await manager();
      const shift = await env.shift(actor, { cash });
      await fixtureOrders(actor, shift, orders);
      const baseline = await rowOf(shift);
      const sum = await totals(shift, cash);
      assert.equal(sum.expected, BigInt(over));
      error(await go('PATCH', close(shift), actor, { ...closeBody(), ghi_chu: 'must roll back' }), 500, 'INTERNAL');
      assert.deepEqual(await rowOf(shift), baseline);
      await env.removeShift(actor, shift);
    }
  });

  scenario('CLOSE hai PATCH cùng ca, snapshot chỉ chứa lần chốt thắng', async () => {
    const actor = await manager();
    const id = await env.shift(actor, { cash: '60' });
    const request = (cash, note, gate) => env.startRequest(
      'PATCH', close(id), actor, { ...closeBody(cash, 21), ghi_chu: note }, { gate }
    );
    const pair = await compete(request(42, 'winner', SHIFT_UPDATE), () => request(66, 'loser'), USER_LOCK);
    const dto = ok(pair.first);
    error(pair.second, 409, 'CA_DA_DONG');
    await sameDto(dto, id);
    assert.deepEqual([dto.tien_mat_thuc_te, dto.tien_ck_thuc_te, dto.tien_chenh_lech, dto.ghi_chu], [42, 21, -18, 'winner']);
    record('CLOSE-DOUBLE', { ...pair.lock, statement: 'nguoi_dung FOR UPDATE', first: 200, second: 409,
      secondCode: 'CA_DA_DONG', txns: ['COMMIT', 'ROLLBACK'], cashActual: 42, difference: -18 });
  });

  for (const kind of ['lock', 'move']) {
    for (const order of ['close', 'staff', 'rollback']) {
      const code = 'CLOSE-' + kind.toUpperCase() + '-' + order.toUpperCase();
      scenario(code + ' hai PATCH chốt ca và nhân viên', async () => {
        const actor = await manager();
        const destination = await env.branch();
        const id = await env.shift(actor, { cash: '100', note: 'original note' });
        const beforeClose = await rowOf(id);
        const beforeStaff = await userOf(actor);
        const closeShift = (gate) => env.startRequest('PATCH', close(id), actor, {
          ...closeBody(85, 9), ghi_chu: 'new note',
        }, { gate });
        const change = (gate) => updateStaff(actor, kind, destination, gate);
        const staffFirst = order === 'staff';
        const pair = staffFirst
          ? await compete(change(USER_LOCK), () => closeShift(), USER_LOCK)
          : await compete(closeShift(SHIFT_UPDATE), () => change(), USER_LOCK, order === 'rollback');
        const [closed, employee] = staffFirst ? [pair.second, pair.first] : [pair.first, pair.second];
        if (order === 'close') {
          ok(employee);
          assert.deepEqual(await userOf(actor), { ...beforeStaff, ...changeRequest(actor, kind, destination) });
        } else {
          error(employee, 409, 'NHAN_VIEN_DANG_CO_CA_MO');
          assert.deepEqual(await userOf(actor), beforeStaff);
        }
        if (order === 'rollback') {
          error(closed, 500, 'INTERNAL');
          assert.deepEqual(await rowOf(id), beforeClose);
        } else {
          const dto = ok(closed);
          await sameDto(dto, id);
          assert.deepEqual([dto.chi_nhanh_id, dto.trang_thai, dto.tien_mat_thuc_te, dto.tien_ck_thuc_te,
            dto.tien_chenh_lech, dto.ghi_chu], [actor.chi_nhanh_id, 'DA_DONG', 85, 9, -15, 'new note']);
        }
        record(code, { ...pair.lock, statement: 'nguoi_dung FOR UPDATE', close: closed.status,
          employee: employee.status, closeCode: closed.body.error?.code, employeeCode: employee.body.error?.code,
          closeTxn: order === 'rollback' ? 'ROLLBACK' : 'COMMIT', staffTxn: order === 'close' ? 'COMMIT' : 'ROLLBACK',
          shiftState: order === 'rollback' ? 'DANG_MO' : 'DA_DONG', snapshotUnchanged: order === 'rollback' });
      });
    }
  }

  async function historyIds({ branches, status, from, until } = {}) {
    // Fetch all candidates without production predicates, sort SQL, timezone conversion or LIMIT.
    const rows = await env.read('SELECT id::text AS id, chi_nhanh_id, trang_thai, mo_luc FROM ca_lam');
    return rows.filter((row) => (!branches || branches.includes(row.chi_nhanh_id))
      && (!status || row.trang_thai === status)
      && (!from || row.mo_luc.getTime() >= Date.parse(from))
      && (!until || row.mo_luc.getTime() < Date.parse(until)))
      .sort((a, b) => b.mo_luc - a.mo_luc || (BigInt(a.id) < BigInt(b.id) ? 1 : -1))
      .map((row) => row.id);
  }

  async function checkHistory(result, filter, { allDtos = false } = {}) {
    const rows = ok(result);
    const ids = await historyIds(filter);
    assert.deepEqual(rows.map((dto) => String(dto.id)), ids.slice(0, 200));
    if (allDtos) {
      for (const dto of rows) await sameDto(dto, dto.id);
    }
    return rows;
  }

  scenario('HISTORY quyền, điều chuyển, snapshot ca đóng và tạm tính ca mở chỉ đọc', async () => {
    const a = await manager();
    const b = await manager();
    const peer = await manager(a.chi_nhanh_id);
    const old = env.token(peer);
    const id = await env.shift(a, { opened: '2026-08-10T07:00:00Z', cash: '100' });
    const previous = await env.shift(a, { status: 'DA_DONG', opened: '2026-08-10T06:00:00Z',
      cash: '500', revenue: '250', expected: '650', actual: '670', transfer: '80', difference: '444' });
    await fixtureOrders(a, id, [['HOAN_TAT', '300'], ['HOAN_TAT', '200', 'CHUYEN_KHOAN'],
      ['HUY', '650'], ['CHO_PHA', '650'], ['DANG_PHA', '650']]);
    await fixtureOrders(a, previous, [['HOAN_TAT', '999']]);
    const onlyA = { branches: [a.chi_nhanh_id] };
    const qa = branchQuery(a.chi_nhanh_id);
    const beforeGet = await snapshot();
    error(await get(history, null), 401, 'UNAUTHORIZED');
    error(await get(history, guest), 403, 'FORBIDDEN');
    error(await get(history, locked), 403, 'TAI_KHOAN_BI_KHOA');
    await checkHistory(await get(history, owner));
    await checkHistory(await get(history, owner, qa), onlyA, { allDtos: true });
    assert.deepEqual(ok(await get(history, owner, branchQuery(max))), []);
    const active = await checkHistory(await get(history, peer), onlyA, { allDtos: true });
    assert.deepEqual(active.map((row) => [String(row.id), row.doanh_thu_ca, row.tien_ck_ky_vong, row.tien_chenh_lech]),
      [[id, 500, 200, null], [previous, 250, 100, 444]]);
    error(await get(history, peer, branchQuery(b.chi_nhanh_id)), 403, 'FORBIDDEN');
    await checkHistory(await get(history, owner, branchQuery(paused)), { branches: [paused] }, { allDtos: true });
    for (const status of ['DANG_MO', 'DA_DONG']) {
      await checkHistory(await get(history, owner, qa + '&trang_thai=' + status), { ...onlyA, status }, { allDtos: true });
    }
    assert.deepEqual(await snapshot(), beforeGet, 'Current and historical fixture data are read-only');
    ok(await go('PATCH', staff(peer.id, 'move'), owner, { chi_nhanh_id: b.chi_nhanh_id }));
    const afterMove = await snapshot();
    error(await get(history, old, qa), 403, 'FORBIDDEN');
    await checkHistory(await get(history, old), { branches: [b.chi_nhanh_id] });
    await checkHistory(await get(history, owner, qa), onlyA, { allDtos: true });
    assert.deepEqual(await snapshot(), afterMove);
    record('HISTORY-DTO', { open: { revenue: 500, cash: 400, transfer: 200 },
      closed: { revenue: 250, cash: 650, transfer: 100, savedDifference: 444 }, readOnly: true });
  });

  scenario('HISTORY snapshot nullable, không nhất quán, lưu nguyên chênh lệch và số 0', async () => {
    const actor = await manager();
    const expected = [];
    for (const [values, transferExpected] of [
      [{ cash: '100', expected: '150' }, null],
      [{ cash: '100', revenue: '90' }, null],
      [{ cash: '100', revenue: '90', expected: '99', transfer: '28' }, null],
      [{ cash: '100', revenue: '90', expected: '191', transfer: '29' }, null],
      [{ cash: '100', revenue: '90', expected: '190', actual: '195', transfer: '41', difference: '72' }, 0],
      [{ cash: '0', revenue: '0', expected: '0', actual: '0', transfer: '0', difference: '0', note: null }, 0],
    ]) {
      const id = await env.shift(actor, { status: 'DA_DONG', ...values });
      expected.push([id, transferExpected]);
    }
    const beforeGet = await snapshot();
    const rows = await checkHistory(await get(history, actor), { branches: [actor.chi_nhanh_id] }, { allDtos: true });
    assert.deepEqual(rows.map((row) => [String(row.id), row.tien_ck_ky_vong]), expected.reverse());
    assert.deepEqual(await snapshot(), beforeGet);
  });

  scenario('HISTORY biên ngày Việt Nam, session SQL UTC, lọc mo_luc và ngày lịch', async () => {
    const actor = await manager();
    const times = ['2026-12-11T16:59:59.999Z', '2026-12-11T17:00:00.000Z',
      '2026-12-12T16:59:59.999Z', '2026-12-12T17:00:00.000Z'];
    const ids = [];
    for (const opened of times) {
      ids.push(await env.shift(actor, { status: 'DA_DONG', opened, closed: '2026-12-15T00:00:00Z' }));
    }
    const baseline = await snapshot();
    const branch = branchQuery(actor.chi_nhanh_id) + '&trang_thai=DA_DONG';
    const filter = { branches: [actor.chi_nhanh_id], status: 'DA_DONG' };
    const start = '2026-12-11T17:00:00.000Z';
    const end = '2026-12-12T17:00:00.000Z';
    const request = env.startRequest('GET', history + branch + '&tu=2026-12-12&den=2026-12-12', owner);
    const rows = await checkHistory(await request.done, { ...filter, from: start, until: end }, { allDtos: true });
    assert.equal(request.historyZone, 'UTC');
    assert.deepEqual(rows.map((row) => String(row.id)), [ids[2], ids[1]]);
    await checkHistory(await get(history, owner, branch + '&tu=2026-12-12'), { ...filter, from: start });
    await checkHistory(await get(history, owner, branch + '&den=2026-12-12'), { ...filter, until: end });
    assert.deepEqual(ok(await get(history, owner, branch + '&tu=2024-02-29&den=2024-02-29')), []);
    for (const invalid of ['&tu=2026-02-29', '&den=2026-02-30', '&tu=2026-12-13&den=2026-12-12']) {
      error(await get(history, owner, branch + invalid), 400, 'VALIDATION');
    }
    assert.deepEqual(await snapshot(), baseline);
    record('HISTORY-TIMEZONE', { session: request.historyZone, UTC: times, included: [false, true, true, false], readOnly: true });
  });

  scenario('HISTORY lọc trước LIMIT 200, thứ tự và ID không trùng', async () => {
    const actor = await manager();
    const other = await manager();
    await env.read(`
      INSERT INTO ca_lam (chi_nhanh_id, nguoi_dung_id, trang_thai, mo_luc, dong_luc, ghi_chu)
      SELECT $1, $2, 'DA_DONG', stamp, stamp, $3
        FROM (SELECT '2026-09-12T01:00:00Z'::timestamptz + (n % 5) * interval '1 minute' AS stamp
                FROM generate_series(1, 205) n) times
    `, [actor.chi_nhanh_id, actor.id, env.marker]);
    await env.shift(other, { status: 'DA_DONG', opened: '2026-09-12T06:00:00Z' });
    await env.shift(actor, { opened: '2026-09-12T06:00:00Z' });
    const filter = { branches: [actor.chi_nhanh_id], status: 'DA_DONG',
      from: '2026-09-11T17:00:00Z', until: '2026-09-12T17:00:00Z' };
    const baseline = await snapshot();
    const eligible = await historyIds(filter);
    assert.equal(eligible.length, 205);
    const rows = await checkHistory(await get(history, owner, branchQuery(actor.chi_nhanh_id)
      + '&trang_thai=DA_DONG&tu=2026-09-12&den=2026-09-12'), filter);
    assert.equal(rows.length, 200);
    assert.equal(new Set(rows.map((row) => row.id)).size, 200);
    assert.ok(rows.every((row) => row.chi_nhanh_id === actor.chi_nhanh_id));
    await checkHistory(await get(history, owner, branchQuery(other.chi_nhanh_id)), { branches: [other.chi_nhanh_id] });
    assert.deepEqual(await snapshot(), baseline);
    record('HISTORY-LIMIT', { eligible: 205, returned: 200, tiedTimestamps: true, uniqueIds: 200, readOnly: true });
  });

  scenario('HISTORY BIGINT sát biên, quá biên gây 500 cho toàn bộ tập', async () => {
    const edge = await manager();
    const near = await env.shift(edge, { id: max, status: 'DA_DONG', cash: max, revenue: max, expected: max, difference: '-' + max });
    const [dto] = await checkHistory(await get(history, edge), { branches: [edge.chi_nhanh_id] }, { allDtos: true });
    assert.deepEqual([String(dto.id), String(dto.tien_dau_ca), String(dto.tien_chenh_lech)], [near, max, '-' + max]);
    for (const values of [{ id: over }, { cash: over }, { revenue: over }, { actual: over }]) {
      const actor = await manager();
      await env.shift(actor, { status: 'DA_DONG' });
      const affected = await env.shift(actor, { status: 'DA_DONG', ...values });
      assert.ok(Object.values(await rowOf(affected)).includes(over));
      error(await get(history, actor), 500, 'INTERNAL');
    }
    const live = await manager();
    const id = await env.shift(live);
    await fixtureOrders(live, id, [['HOAN_TAT', max], ['HOAN_TAT', '1', 'CHUYEN_KHOAN']]);
    assert.equal((await totals(id, '0')).revenue, BigInt(over));
    error(await get(history, live), 500, 'INTERNAL');
  });

  scenario('EMPLOYEE hồi quy sửa hồ sơ, gửi lại chi nhánh, mở khóa và đếm ca đóng xuyên chi nhánh', async () => {
    const actor = await manager();
    const destination = await env.branch();
    const first = await env.shift(actor, { status: 'DA_DONG' });
    const old = await rowOf(first);
    const live = await env.shift(actor);
    ok(await go('PATCH', staff(actor.id, 'move'), owner, {
      ho_ten: env.marker + '-profile', chi_nhanh_id: actor.chi_nhanh_id,
    }));
    for (const kind of ['move', 'lock']) {
      error(await updateStaff(actor, kind, destination).done, 409, 'NHAN_VIEN_DANG_CO_CA_MO');
    }
    ok(await go('PATCH', close(live), actor, closeBody()));
    ok(await updateStaff(actor, 'lock', destination).done);
    ok(await go('PATCH', staff(actor.id, 'lock'), owner, { bi_khoa: false }));
    const updated = ok(await updateStaff(actor, 'move', destination).done);
    assert.equal(updated.so_ca_da_lam, 2);
    assert.equal(updated.chi_nhanh_id, destination);
    await env.shift(actor, { branchId: destination, status: 'DA_DONG' });
    const found = ok(await get('/api/nguoi-dung', owner)).find((row) => row.id === actor.id);
    assert.equal(found?.so_ca_da_lam, 3);
    assert.equal(found?.bi_khoa, false);
    assert.deepEqual(await rowOf(first), old);
  });
});
