const { AsyncLocalStorage } = require('node:async_hooks');
const { randomBytes } = require('node:crypto');
const { createServer } = require('node:http');
const { once } = require('node:events');

const scope = new AsyncLocalStorage();
const jwtSecret = randomBytes(32).toString('hex');

function mockModule(name, exports) {
  const id = require.resolve(name);
  require.cache[id] = { id, filename: id, loaded: true, exports };
}

// Keep the real db.js transaction helper. Neither this Pool nor dotenv can reach
// an actual database or load connection settings.
mockModule('dotenv', { config: () => ({}) });
mockModule('pg', {
  types: { setTypeParser() {} },
  Pool: class {
    on() {}
    query(sql, params) {
      return scope.getStore().run(sql, params);
    }
    async connect() {
      return scope.getStore().connect();
    }
  },
});
process.env.JWT_SECRET = jwtSecret;
const app = require('../../src/app');

const code = 'AbC';
const item = { mon_id: 7, so_luong: 1, tuy_chon_id: [2], topping_id: [3], ghi_chu: ' note ' };
const giaGia = Object.fromEntries([
  'gia', 'don_gia', 'gia_co_ban', 'phu_thu', 'thanh_tien', 'tong_tien', 'tong_tien_hang',
  'tien_giam', 'chi_nhanh_id', 'khach_id',
].map((key) => [key, { gia: 1 }]));

function rows(...values) {
  return { rows: values, rowCount: values.length };
}

function fixture() {
  const ctx = {
    calls: [],
    board: { id: '1', ten_ban: 'QA board', chi_nhanh_id: '4', chi_nhanh_ten: 'QA branch',
      dang_dung: true, dang_hoat_dong: true },
    product: { id: '7', ten: 'QA drink', dang_ban: true, gia_co_ban: '29000', het_hang: false },
    voucher: { id: '5', ma: code, loai_giam: 'PHAN_TRAM', gia_tri: '10', giam_toi_da: null,
      don_toi_thieu: '0', dang_bat: true, chi_nhanh_id: null, da_dung: 0,
      so_luot_toi_da: 5, phien_ban_cau_hinh: '0', tu_luc: '2000-01-01T00:00:00Z', den_luc: '2100-01-01T00:00:00Z' },
    read(query, params) {
      if (query.includes('FROM ban b')) return ctx.board && params[0] === 1 ? rows(ctx.board) : rows();
      if (query.includes('FROM mon m')) return ctx.product && params[0].includes(7) ? rows(ctx.product) : rows();
      if (query.includes('FROM mon_tuy_chon')) return rows({
        mon_id: '7', nhom_id: '1', nhom_ten: 'Size', bat_buoc: false, chon_nhieu: false,
        tc_id: '2', tc_ten: 'L', phu_thu: '6000', dang_dung: true,
      });
      if (query.includes('FROM mon_topping')) {
        return rows({ mon_id: '7', id: '3', ten: 'QA topping', gia: '1000', dang_dung: true });
      }
      if (query.includes('FROM ma_giam_gia WHERE ma = $1')) {
        return ctx.voucher?.ma === params[0] ? rows(ctx.voucher) : rows();
      }
      if (query.startsWith('SELECT phien_ban_cau_hinh::text')) {
        return ctx.voucher ? rows({ phien_ban_cau_hinh: ctx.voucher.phien_ban_cau_hinh }) : rows();
      }
      throw new Error('Unexpected mock SQL operation');
    },
    async run(sql, params = [], session = null) {
      const query = sql.trim().replace(/\s+/g, ' ');
      this.calls.push({ query, params, session });
      return this.read(query, params, session);
    },
    connect() {
      throw new Error('Unexpected write transaction');
    },
  };
  return ctx;
}

async function serve(t, ctx) {
  const server = createServer((req, res) => scope.run(ctx, () => app(req, res)));
  server.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  return async (path, { method = 'POST', body, raw, headers, signal } = {}) => {
    const resp = await fetch(origin + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: raw ?? JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000),
    });
    return { status: resp.status, body: await resp.json() };
  };
}

function bearer(id, expiresIn = '1h') {
  return 'Bearer ' + require('jsonwebtoken').sign({ sub: id }, jwtSecret, { expiresIn });
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function orderFixture() {
  const ctx = fixture();
  const publicRead = ctx.read.bind(ctx);
  ctx.state = { orders: [], details: [], choices: [], logs: [], used: 0 };
  ctx.ca = { id: '13', trang_thai: 'DANG_MO', chi_nhanh_id: '4', nguoi_dung_id: '12',
    tien_dau_ca: '5000', mo_luc: new Date('2026-12-12T04:00:00.000Z'), ghi_chu: null };
  ctx.clock = '2026-12-12T05:00:00.000001Z';
  ctx.users = new Map([
    [10, { id: 10, vai_tro: 'KHACH', bi_khoa: false }],
    [11, { id: 11, vai_tro: 'KHACH', bi_khoa: false }],
    [12, { id: 12, vai_tro: 'QUAN_LY', chi_nhanh_id: 4, bi_khoa: false }],
    [13, { id: 13, vai_tro: 'CHU_CHUOI', bi_khoa: false }],
    [14, { id: 14, vai_tro: 'KHACH', bi_khoa: true }],
  ]);
  ctx.commits = [];
  ctx.releases = [];
  let clientId = 0;
  let recordId = 20;
  const mocGiaoDich = new Map();
  const trongHan = (voucher, moc) => voucher.tu_luc <= moc && moc <= voucher.den_luc;

  function read(query, params, session) {
    if (query.includes('FROM nguoi_dung')) return ctx.users.has(params[0]) ? rows(ctx.users.get(params[0])) : rows();
    if (query.includes('WHERE d.ma_client = $1')) {
      const don = ctx.state.orders.find((row) => row.ma_client === params[0]);
      if (!don) return rows();
      return rows({
        ...don,
        chi_nhanh_ban_id: ctx.board?.chi_nhanh_id ?? null,
        ma_giam_gia: don.ma_giam_gia_id === null ? null : ctx.voucher?.ma ?? null,
      });
    }
    if (query.includes('WHERE c.don_hang_id = $1')) {
      return rows(...ctx.state.details.filter((detail) => detail.don_hang_id === params[0]).flatMap((detail) => {
        const choices = ctx.state.choices.filter((choice) => choice.chi_tiet_don_id === Number(detail.id));
        return (choices.length ? choices : [{ lua_chon_id: null, tuy_chon_id: null, topping_id: null }])
          .map((choice) => ({ ...detail, ...choice }));
      }));
    }
    if (query.includes('FROM ca_lam WHERE id = $1 FOR UPDATE')) {
      return Number(ctx.ca?.id) === params[0] ? rows(ctx.ca) : rows();
    }
    if (query.includes('FROM ca_lam')) return ctx.ca?.trang_thai === 'DANG_MO' ? rows(ctx.ca) : rows();
    if (query.startsWith('SELECT ma_don FROM don_hang')) {
      return rows(...ctx.state.orders.filter((don) => don.ca_lam_id === params[0] &&
        ['CHO_PHA', 'DANG_PHA'].includes(don.trang_thai)));
    }
    if (query.includes("FROM don_hang WHERE ca_lam_id=$1 AND trang_thai='HOAN_TAT'")) {
      return rows({ tien_mat: '0', tien_ck: '0', doanh_thu_ca: '0' });
    }
    if (query.includes('FROM ma_giam_gia WHERE ma = $1')) {
      if (ctx.voucher?.ma !== params[0]) return rows();
      const voucher = { ...ctx.voucher, da_dung: ctx.state.used };
      if (query.includes('AS trong_han') && params[1] === true) {
        voucher.trong_han = trongHan(voucher, mocGiaoDich.get(session));
      }
      return rows(voucher);
    }
    return publicRead(query, params);
  }

  ctx.read = read;
  ctx.connect = () => {
    const session = ++clientId;
    let pending;
    let caDaCapNhat;
    let dirty = false;
    return {
      async query(sql, params = []) {
        const query = sql.trim().replace(/\s+/g, ' ');
        ctx.calls.push({ query, params, session });
        await ctx.before?.({ query, params, session });
        let result;
        if (query === 'BEGIN') {
          pending = structuredClone(ctx.state);
          mocGiaoDich.set(session, ctx.clock);
          result = rows();
        } else if (query === 'COMMIT') {
          if (dirty) ctx.state = pending;
          if (caDaCapNhat) ctx.ca = caDaCapNhat;
          pending = undefined;
          ctx.commits.push(session);
          result = rows();
        } else if (query === 'ROLLBACK') {
          pending = undefined;
          result = rows();
        } else if (query.startsWith('UPDATE ca_lam ')) {
          const [revenue, expected, transfer, actual, diff, caId, hasNote, note] = params;
          if (ctx.ca?.trang_thai !== 'DANG_MO' || Number(ctx.ca.id) !== caId) return rows();
          caDaCapNhat = { ...ctx.ca, trang_thai: 'DA_DONG', dong_luc: new Date(ctx.clock),
            doanh_thu_ca: String(revenue), tien_mat_ky_vong: String(expected), tien_ck_thuc_te: String(transfer),
            tien_mat_thuc_te: String(actual), tien_chenh_lech: String(diff), ghi_chu: hasNote ? note : ctx.ca.ghi_chu };
          result = rows(caDaCapNhat);
        } else if (/^INSERT |^UPDATE /.test(query)) {
          if (!pending) throw new Error('Write outside transaction');
          dirty = true;
          result = write(pending, query, params, mocGiaoDich.get(session));
        } else if (query === 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED') {
          if (!pending) throw new Error('Isolation outside transaction');
          result = rows();
        } else {
          result = ctx.read(query, params, session);
        }
        await ctx.after?.({ query, params, session, result });
        return result;
      },
      release() {
        ctx.releases.push(session);
        mocGiaoDich.delete(session);
      },
    };
  };

  function write(state, query, params, moc) {
    if (query.startsWith('INSERT INTO don_hang ')) {
      const [chi_nhanh_id, ban_id, khach_id, ca_lam_id, ma_giam_gia_id, tong, giam, thanh,
        phuong_thuc_tt, ghi_chu, ma_client] = params;
      if (ctx.state.orders.some((row) => row.ma_client === ma_client)) {
        throw Object.assign(new Error('QA unique'), { code: '23505', constraint: 'uq_don_hang_ma_client' });
      }
      const id = String(++recordId);
      const don = { id, ma_don: 'HDQA' + id, trang_thai: 'CHO_PHA', chi_nhanh_id, ban_id, khach_id, ca_lam_id,
        ma_giam_gia_id, tong_tien_hang: String(tong), tien_giam: String(giam), thanh_tien: String(thanh),
        phuong_thuc_tt, ghi_chu, ma_client };
      state.orders.push(don);
      return rows(don);
    }
    if (query.startsWith('INSERT INTO chi_tiet_don ')) {
      const [don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien, ghi_chu] = params;
      const id = String(++recordId);
      state.details.push({ id, don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien, ghi_chu });
      return rows({ id });
    }
    if (query.startsWith('INSERT INTO chi_tiet_don_tuy_chon ')) {
      const [chi_tiet_don_id, chosen, ten_snapshot, phu_thu_snapshot, so_luong_topping = 1] = params;
      const option = query.includes(', tuy_chon_id,');
      state.choices.push({ lua_chon_id: String(++recordId), chi_tiet_don_id,
        tuy_chon_id: option ? chosen : null, topping_id: option ? null : chosen, ten_snapshot, phu_thu_snapshot, so_luong_topping });
      return rows();
    }
    if (query.startsWith('INSERT INTO don_hang_log ')) {
      state.logs.push({ don_hang_id: params[0], nguoi_dung_id: params[1], den_trang_thai: 'CHO_PHA' });
      return rows();
    }
    if (query.startsWith('UPDATE ma_giam_gia ')) {
      if (ctx.guardVoucher === false || !ctx.voucher?.dang_bat || !trongHan(ctx.voucher, moc) ||
          ctx.state.used >= ctx.voucher.so_luot_toi_da || params[1] !== ctx.voucher.phien_ban_cau_hinh) return rows();
      state.used = ctx.state.used + 1;
      return rows({ id: params[0] });
    }
    throw new Error('Unexpected mock write');
  }
  return ctx;
}

module.exports = { fixture, orderFixture, serve, rows, bearer, deferred, item, giaGia, code };
