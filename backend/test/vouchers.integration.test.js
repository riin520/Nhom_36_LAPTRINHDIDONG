const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { setTimeout: doi } = require('node:timers/promises');
const { caiDatDbKiemThu } = require('./support/integrationDatabase');

const cauHinhMau = {
  loai_giam: 'PHAN_TRAM',
  gia_tri: 10,
  don_toi_thieu: 0,
  giam_toi_da: 20000,
  tu_luc: '2000-01-01T00:00:00.000Z',
  den_luc: '2099-01-01T00:00:00.000Z',
  so_luot_toi_da: 10,
  chi_nhanh_id: null,
};
const maSeed = ['N36GIAM10', 'GIAM20K', 'CHAOHE15K'];
const vaiTro = ['CHU_CHUOI', 'QUAN_LY', 'KHACH'];
const idChiNhanhKhongTonTai = Number.MAX_SAFE_INTEGER;
const optIn = process.env.N36_VOUCHER_SQL_TEST === '1';
const skip = optIn ? false : 'Chỉ bật N36_VOUCHER_SQL_TEST=1 sau khi được duyệt chạy ghi local';

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.equal(r.body.error?.code, code);
}

function layCauHinh(row) {
  return Object.fromEntries(Object.keys(cauHinhMau).map((key) => [key, row[key]]));
}

describe('API quản trị khuyến mãi với PostgreSQL local', () => {
  const tienTo = 'W12V' + randomBytes(7).toString('hex');
  let soThuTu = 0;
  let db;
  let server;
  let url;
  let seed;
  let tokenTheoVaiTro;

  async function chupDuLieu() {
    const ma = await db.truyVan('SELECT * FROM ma_giam_gia ORDER BY id');
    const don = await db.truyVan(
      `SELECT id, ma_giam_gia_id, tong_tien_hang, tien_giam, thanh_tien
         FROM don_hang ORDER BY id`,
    );
    return { ma: ma.rows, don: don.rows };
  }

  before(async () => {
    if (!optIn) return;
    db = caiDatDbKiemThu();
    seed = await chupDuLieu();
    assert.deepEqual(seed.ma.filter((row) => row.id >= 1 && row.id <= 3).map((row) => row.ma), maSeed);
    assert.ok(seed.don.some((don) => don.ma_giam_gia_id !== null && don.tien_giam > 0));
    const { rows } = await db.truyVan(
      `SELECT DISTINCT ON (vai_tro) id, vai_tro, chi_nhanh_id
         FROM nguoi_dung
        WHERE vai_tro = ANY($1::text[]) AND NOT bi_khoa
        ORDER BY vai_tro, id`,
      [vaiTro],
    );
    assert.equal(rows.length, vaiTro.length, 'Cần đủ ba vai trò seed đang hoạt động');
    const chiNhanh = await db.truyVan('SELECT id FROM chi_nhanh WHERE id = $1', [idChiNhanhKhongTonTai]);
    assert.equal(chiNhanh.rowCount, 0);

    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    delete process.env.JWT_EXPIRES_IN;
    const app = require('../src/app');
    const { kyToken } = require('../src/middleware/auth');
    tokenTheoVaiTro = new Map(rows.map((user) => [user.vai_tro, kyToken(user)]));
    await new Promise((resolve, reject) => {
      server = app.listen(0, '127.0.0.1', resolve);
      server.once('error', reject);
    });
    url = 'http://127.0.0.1:' + server.address().port + '/api/ma-giam-gia';
  });

  after(async () => {
    try {
      if (seed) assert.deepEqual(await chupDuLieu(), seed, 'Dữ liệu ban đầu phải giữ nguyên sau khi dọn fixture');
    } finally {
      if (server?.listening) await new Promise((resolve) => server.close(resolve));
    }
  });

  async function goi(method, path = '', body, role = 'CHU_CHUOI') {
    const headers = {};
    if (role !== null) headers.Authorization = 'Bearer ' + tokenTheoVaiTro.get(role);
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const r = await fetch(url + path, {
      method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
    });
    return { status: r.status, body: await r.json() };
  }

  async function taoMa(ma, thayDoi = {}) {
    const r = await goi('POST', '', { ...cauHinhMau, ...thayDoi, ma });
    assert.equal(r.status, 201);
    return r.body;
  }

  async function docMa(id) {
    const { rows } = await db.truyVan('SELECT * FROM ma_giam_gia WHERE id = $1', [id]);
    assert.equal(rows.length, 1);
    return JSON.parse(JSON.stringify(rows[0]));
  }

  function testFixture(ten, thucHien) {
    test(ten, { skip }, async () => {
      const cacMa = [];
      const cacMaClient = [];
      const maTiepTheo = () => tienTo + (++soThuTu).toString(36).padStart(2, '0');
      const fixture = {
        maMoi() {
          const ma = maTiepTheo();
          assert.ok(!seed.ma.some((row) => row.ma === ma), 'Mã fixture trùng dữ liệu ban đầu');
          cacMa.push(ma);
          return ma;
        },
        donMoi() {
          const ma_client = randomUUID();
          cacMaClient.push(ma_client);
          return { ma_client, ma_don: maTiepTheo() };
        },
      };
      try {
        await thucHien(fixture);
      } finally {
        if (cacMa.length || cacMaClient.length) {
          await db.donDepFixture(async (client) => {
            if (cacMaClient.length) {
              await client.query('DELETE FROM don_hang WHERE ma_client = ANY($1::uuid[])', [cacMaClient]);
            }
            if (cacMa.length) {
              await client.query('DELETE FROM ma_giam_gia WHERE ma = ANY($1::varchar[])', [cacMa]);
            }
          });
        }
      }
    });
  }

  testFixture('GET có mã seed và hai loại mã mới, sắp xếp ID giảm dần', async ({ maMoi }) => {
    const phanTram = await taoMa(maMoi());
    const tien = await taoMa(maMoi(), { loai_giam: 'SO_TIEN', gia_tri: 5000, giam_toi_da: null, chi_nhanh_id: 1 });
    assert.equal(phanTram.gia_tri, 10);
    assert.equal(phanTram.da_dung, 0);
    assert.equal(tien.gia_tri, 5000);
    assert.equal(tien.chi_nhanh_id, 1);
    assert.equal(tien.giam_toi_da, null);
    const danhSach = await goi('GET');
    assert.equal(danhSach.status, 200);
    const ids = danhSach.body.map((row) => row.id);
    assert.deepEqual(ids, [...ids].sort((a, b) => b - a));
    for (const row of [phanTram, tien]) assert.deepEqual(danhSach.body.find((m) => m.id === row.id), row);
    for (const ma of maSeed) assert.ok(danhSach.body.some((row) => row.ma === ma));
  });

  testFixture('PUT đổi cấu hình và giữ ID, mã, thời điểm tạo, lượt dùng, cờ bật', async ({ maMoi }) => {
    const moi = await taoMa(maMoi(), { dang_bat: false });
    await db.truyVan('UPDATE ma_giam_gia SET da_dung = 1 WHERE id = $1', [moi.id]);
    const cauHinh = { ...layCauHinh(moi), gia_tri: 20, giam_toi_da: 30000, chi_nhanh_id: 2 };
    const path = '/' + moi.id;
    kiemTraLoi(await goi('PUT', path, { ...cauHinh, ma: moi.ma }), 400, 'VALIDATION');
    kiemTraLoi(await goi('PUT', path, { ...cauHinh, da_dung: 0 }), 400, 'VALIDATION');
    const expected = { ...moi, ...cauHinh, da_dung: 1 };
    assert.deepEqual(await goi('PUT', path, cauHinh), { status: 200, body: expected });
    assert.deepEqual(await docMa(moi.id), expected);
  });

  testFixture('PATCH lặp lại và chỉ đổi cờ, kể cả mã vừa hết hạn vừa hết lượt', async ({ maMoi }) => {
    const moi = await taoMa(maMoi(), { dang_bat: false, den_luc: '2001-01-01T00:00:00.000Z', so_luot_toi_da: 1 });
    await db.truyVan('UPDATE ma_giam_gia SET da_dung = 1 WHERE id = $1', [moi.id]);
    for (const dang_bat of [true, true, false]) {
      const expected = { ...moi, da_dung: 1, dang_bat };
      assert.deepEqual(await goi('PATCH', '/' + moi.id + '/bat-tat', { dang_bat }), { status: 200, body: expected });
      assert.deepEqual(await docMa(moi.id), expected);
    }
  });

  testFixture('Bốn route dùng quyền của người dùng thật trong DB local', async ({ maMoi }) => {
    const moi = await taoMa(maMoi());
    const path = '/' + moi.id;
    const maKhongDuocTao = maMoi();
    const requests = [
      ['GET', '', undefined],
      ['POST', '', { ...cauHinhMau, ma: maKhongDuocTao }],
      ['PUT', path, { ...cauHinhMau, gia_tri: 20 }],
      ['PATCH', path + '/bat-tat', { dang_bat: false }],
    ];
    for (const [method, suffix, body] of requests) {
      kiemTraLoi(await goi(method, suffix, body, null), 401, 'UNAUTHORIZED');
      for (const role of ['QUAN_LY', 'KHACH']) {
        kiemTraLoi(await goi(method, suffix, body, role), 403, 'FORBIDDEN');
      }
    }
    assert.deepEqual(await docMa(moi.id), moi);
    assert.equal((await db.truyVan('SELECT id FROM ma_giam_gia WHERE ma = $1', [maKhongDuocTao])).rowCount, 0);
  });

  testFixture('UNIQUE chặn hai POST cùng mã trên các client riêng', async ({ maMoi }) => {
    const ma = maMoi();
    const payload = { ...cauHinhMau, ma };
    const results = await Promise.allSettled([goi('POST', '', payload), goi('POST', '', payload)]);
    const responses = results.map((r) => {
      if (r.status === 'rejected') throw r.reason;
      return r.value;
    });
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    kiemTraLoi(responses.find((r) => r.status === 409), 409, 'DU_LIEU_DA_TON_TAI');
    const { rowCount } = await db.truyVan('SELECT id FROM ma_giam_gia WHERE ma = $1', [ma]);
    assert.equal(rowCount, 1);
  });

  testFixture('FK chi nhánh sai trả 404 và transaction thất bại rollback', async ({ maMoi }) => {
    const chiNhanhSai = { chi_nhanh_id: idChiNhanhKhongTonTai };
    kiemTraLoi(await goi('POST', '', { ...cauHinhMau, ...chiNhanhSai, ma: maMoi() }), 404, 'CHI_NHANH_KHONG_TON_TAI');
    const moi = await taoMa(maMoi());
    const path = '/' + moi.id;
    kiemTraLoi(await goi('PUT', path, { ...cauHinhMau, ...chiNhanhSai, gia_tri: 25 }), 404, 'CHI_NHANH_KHONG_TON_TAI');
    assert.deepEqual(await docMa(moi.id), moi);

    const loi = new Error('fixture rollback');
    await assert.rejects(db.trongGiaoDich(async (client) => {
      await client.query('UPDATE ma_giam_gia SET dang_bat = false WHERE id = $1', [moi.id]);
      throw loi;
    }), (err) => err === loi);
    assert.deepEqual(await docMa(moi.id), moi);
    assert.equal((await goi('PUT', path, { ...cauHinhMau, gia_tri: 25 })).status, 200);
  });

  testFixture('PUT chặn giới hạn nhỏ hơn và chấp nhận giới hạn bằng lượt dùng', async ({ maMoi }) => {
    const moi = await taoMa(maMoi());
    await db.truyVan('UPDATE ma_giam_gia SET da_dung = 2 WHERE id = $1', [moi.id]);
    const path = '/' + moi.id;
    kiemTraLoi(await goi('PUT', path, { ...cauHinhMau, so_luot_toi_da: 1 }), 409, 'SO_LUOT_NHO_HON_DA_DUNG');
    assert.deepEqual(await docMa(moi.id), { ...moi, da_dung: 2 });
    const expected = { ...moi, da_dung: 2, so_luot_toi_da: 2 };
    assert.deepEqual(await goi('PUT', path, { ...cauHinhMau, so_luot_toi_da: 2 }), {
      status: 200, body: expected,
    });
    assert.deepEqual(await docMa(moi.id), expected);
  });

  async function doiPutChoKhoa(pid) {
    await db.voiQuanSat(async (client) => {
      const hetHan = performance.now() + 3000;
      while (performance.now() < hetHan) {
        const { rows: [row] } = await client.query(
          `SELECT EXISTS (
             SELECT 1 FROM pg_catalog.pg_stat_activity
              WHERE datname = current_database() AND $1::int = ANY(pg_catalog.pg_blocking_pids(pid))
                AND query = 'SELECT da_dung FROM ma_giam_gia WHERE id = $1 FOR UPDATE'
           ) AS dang_cho`,
          [pid],
        );
        if (row.dang_cho) return;
        await doi(25);
      }
      assert.fail('Không quan sát được PUT chờ khóa từ client tăng lượt');
    });
  }

  testFixture('Tranh chấp mức SQL: PUT chờ tăng lượt rồi kiểm tra bộ đếm mới', async ({ maMoi }) => {
    const moi = await taoMa(maMoi());
    await db.truyVan('UPDATE ma_giam_gia SET da_dung = 1 WHERE id = $1', [moi.id]);
    let request;
    try {
      await db.trongGiaoDich(async (client) => {
        const { rows: [{ pid }] } = await client.query('SELECT pg_backend_pid() AS pid');
        // Mô phỏng câu tăng lượt của P1, không gọi luồng tạo đơn.
        const tang = await client.query(
          `UPDATE ma_giam_gia SET da_dung = da_dung + 1
            WHERE id = $1 AND dang_bat AND now() BETWEEN tu_luc AND den_luc
              AND da_dung < so_luot_toi_da
            RETURNING da_dung`,
          [moi.id],
        );
        assert.equal(tang.rows[0].da_dung, 2);
        request = goi('PUT', '/' + moi.id, { ...cauHinhMau, so_luot_toi_da: 1 });
        request.catch(() => {});
        await doiPutChoKhoa(pid);
      });
    } finally {
      if (request) await Promise.allSettled([request]);
    }
    kiemTraLoi(await request, 409, 'SO_LUOT_NHO_HON_DA_DUNG');
    assert.deepEqual(await docMa(moi.id), { ...moi, da_dung: 2 });
  });

  testFixture('Kiểm tra mã công khai đọc giá món và trạng thái mã thật', async ({ maMoi }) => {
    const ma = maMoi();
    const { rows: [gia] } = await db.truyVan(
      'SELECT gia_co_ban FROM mon_chi_nhanh WHERE mon_id = $1 AND chi_nhanh_id = $2',
      [26, 1],
    );
    assert.ok(gia.gia_co_ban >= 5000, 'Giá món seed phải đủ để kiểm thử mức giảm 5000');
    const moi = await taoMa(ma, { loai_giam: 'SO_TIEN', gia_tri: 5000, giam_toi_da: null, chi_nhanh_id: 1 });
    const body = { ma, ban_id: 1, mon: [{ mon_id: 26, so_luong: 1 }] };
    assert.deepEqual(await goi('POST', '/kiem-tra', body, null), {
      status: 200, body: { hop_le: true, so_tien_giam: 5000, thanh_tien: gia.gia_co_ban - 5000 },
    });
    assert.equal((await goi('PATCH', '/' + moi.id + '/bat-tat', { dang_bat: false })).status, 200);
    const r = await goi('POST', '/kiem-tra', body, null);
    assert.equal(r.status, 200);
    assert.equal(r.body.hop_le, false);
    assert.equal(r.body.so_tien_giam, 0);
    assert.equal(r.body.thanh_tien, gia.gia_co_ban);
    assert.equal(r.body.loi.code, 'MA_TAT');
    assert.equal((await docMa(moi.id)).da_dung, 0);
  });

  testFixture('Timestamp cách một millisecond giữ nguyên qua POST, GET và PUT', async ({ maMoi }) => {
    const moi = await taoMa(maMoi(), {
      tu_luc: '2024-02-29T07:00:00.01+07:00', den_luc: '2024-02-29T00:00:00.011Z',
    });
    assert.equal(moi.tu_luc, '2024-02-29T00:00:00.010Z');
    assert.equal(moi.den_luc, '2024-02-29T00:00:00.011Z');
    const ds = await goi('GET');
    assert.equal(ds.status, 200);
    const row = ds.body.find((m) => m.id === moi.id);
    assert.deepEqual(row, moi);
    assert.deepEqual(await goi('PUT', '/' + moi.id, layCauHinh(row)), { status: 200, body: moi });
  });

  testFixture('Sửa và tắt mã giữ số tiền của đơn lịch sử gắn với mã fixture', async ({ maMoi, donMoi }) => {
    const ma = await taoMa(maMoi());
    const { ma_client, ma_don } = donMoi();
    const { rows: [don] } = await db.truyVan(
      `INSERT INTO don_hang
         (ma_client, ma_don, chi_nhanh_id, ban_id, ma_giam_gia_id, trang_thai,
          tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, hoan_tat_luc)
       VALUES ($1, $2, 1, 1, $3, 'HOAN_TAT', 50000, 5000, 45000, 'TIEN_MAT', now())
       RETURNING id, ma_giam_gia_id, tong_tien_hang, tien_giam, thanh_tien`,
      [ma_client, ma_don, ma.id],
    );
    const path = '/' + ma.id;
    assert.equal((await goi('PUT', path, { ...layCauHinh(ma), gia_tri: 25 })).status, 200);
    assert.equal((await goi('PATCH', path + '/bat-tat', { dang_bat: false })).status, 200);
    const { rows } = await db.truyVan(
      'SELECT id, ma_giam_gia_id, tong_tien_hang, tien_giam, thanh_tien FROM don_hang WHERE ma_client = $1',
      [ma_client],
    );
    assert.deepEqual(rows, [don]);
  });
});
