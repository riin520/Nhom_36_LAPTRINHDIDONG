const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const dbPath = require.resolve("../src/db");
// Bật N36_REPORT_SQL_TEST=1 để chạy truy vấn thật trên các CTE giả lập, trong transaction chỉ đọc.
const poolSql =
  process.env.N36_REPORT_SQL_TEST === "1" ? require(dbPath).pool : null;
process.env.JWT_SECRET = "n36_reports_test_only_secret_32_chars";
delete process.env.JWT_EXPIRES_IN;

const chuChuoi = { id: 1, vai_tro: "CHU_CHUOI", chi_nhanh_id: null };
const quanLy = { id: 2, vai_tro: "QUAN_LY", chi_nhanh_id: 1 };
const khach = { id: 3, vai_tro: "KHACH", chi_nhanh_id: null };
const quanLyIdMatChinhXac = {
  id: 4,
  vai_tro: "QUAN_LY",
  chi_nhanh_id: 2 ** 53,
};
const nguoiDung = new Map(
  [chuChuoi, quanLy, khach, quanLyIdMatChinhXac].map((u) => [u.id, u]),
);
let clientSql;
const thamSoBaoCao = [];

// CTE cùng tên bảng sẽ che bảng thật trong truy vấn của controller.
const fixtures = [
  "WITH chi_nhanh(id, ten) AS (VALUES (1::bigint, 'Quan 1'), (2, 'Quan 2'), (3, 'Vang')),",
  "don_hang(id, chi_nhanh_id, trang_thai, hoan_tat_luc, tao_luc, thanh_tien) AS (VALUES",
  "  (1::bigint, 1::bigint, 'HOAN_TAT', '2026-11-28 16:59:59.999999+00'::timestamptz, '2026-11-28 16:50:00+00'::timestamptz, 9000::bigint),",
  "  (2, 1, 'HOAN_TAT', '2026-11-28 17:00:00+00', '2026-11-28 16:58:00+00', 10000),",
  "  (3, 1, 'HOAN_TAT', '2026-11-29 16:59:59.999999+00', '2026-11-28 16:57:00+00', 10001),",
  "  (4, 1, 'HOAN_TAT', '2026-11-29 17:00:00+00', '2026-11-29 16:58:00+00', 7000),",
  "  (5, 2, 'HOAN_TAT', '2026-11-29 00:00:00+00', '2026-11-28 23:55:00+00', 17000),",
  "  (6, 1, 'HUY',      '2026-11-29 01:00:00+00', '2026-11-29 00:50:00+00', 9000)),",
  "chi_tiet_don(id, don_hang_id, mon_id, ten_mon, so_luong, thanh_tien) AS (",
  "  SELECT * FROM (VALUES",
  "    (1::bigint, 1::bigint, 1::bigint, 'Ngoai moc dau', 99, 9000::bigint),",
  "    (2, 2, 1, 'Ten moi dau', 1, 6000),",
  "    (3, 2, 1, 'Ten moi', 2, 8000),",
  "    (4, 3, 1, 'Ten cu', 1, 10001),",
  "    (5, 4, 1, 'Ngoai moc cuoi', 9, 7000),",
  "    (6, 5, 2, 'Mon CN2', 1, 17000),",
  "    (7, 6, 1, 'Don huy', 99, 9000)",
  "  ) AS ct(id, don_hang_id, mon_id, ten_mon, so_luong, thanh_tien)",
  "  UNION ALL SELECT id + 100, 2, id, 'Mon ' || id, 1, 1000 FROM generate_series(11, 21) AS g(id)",
  ")",
].join("\n");

require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    async truyVan(sql, params) {
      if (sql.includes("FROM nguoi_dung")) {
        const user = nguoiDung.get(params[0]);
        return { rows: user ? [user] : [] };
      }
      thamSoBaoCao.push(params);
      return clientSql
        ? clientSql.query(fixtures + "\n" + sql, params)
        : { rows: [] };
    },
  },
};

const app = require("../src/app");
const { kyToken } = require("../src/middleware/auth");

const baoCao = ["doanh-thu", "top-mon", "gio-cao-diem"];
const chuNhat = "2026-11-29";
const thuHai = "2026-11-30";
const motNgay = { tu: chuNhat, den: chuNhat };
const caHaiNgay = { tu: chuNhat, den: thuHai };
let server;
let base;

before(async () => {
  if (poolSql) {
    try {
      clientSql = await poolSql.connect();
      await clientSql.query("BEGIN READ ONLY");
      await clientSql.query("SET LOCAL TIME ZONE 'UTC'");
    } catch (err) {
      throw new Error(
        "Khong khoi tao duoc fixture PostgreSQL: " + (err.code || err.name),
      );
    }
  }
  await new Promise((resolve, reject) => {
    server = app.listen(0, "127.0.0.1", resolve);
    server.once("error", reject);
  });
  base = "http://127.0.0.1:" + server.address().port + "/api/bao-cao/";
});

after(async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  if (clientSql) {
    try {
      await clientSql.query("ROLLBACK");
    } finally {
      clientSql.release();
    }
  }
  if (poolSql) await poolSql.end();
});

async function goi(endpoint, query, user = chuChuoi) {
  const headers = user ? { Authorization: "Bearer " + kyToken(user) } : {};
  const response = await fetch(
    base + endpoint + "?" + new URLSearchParams(query),
    { headers },
  );
  return { status: response.status, body: await response.json() };
}

async function kiemTraLoi(endpoint, query, status, code, user) {
  const truoc = thamSoBaoCao.length;
  const r = await goi(endpoint, query, user);
  assert.equal(r.status, status, endpoint + " " + new URLSearchParams(query));
  assert.equal(r.body.error.code, code);
  assert.equal(
    thamSoBaoCao.length,
    truoc,
    "Tu choi truoc khi truy van bao cao",
  );
}

test("Ngày hợp lệ và ngày nhuận đi qua validation trên cả ba API", async () => {
  for (const endpoint of baoCao) {
    assert.equal((await goi(endpoint, motNgay)).status, 200);
    assert.equal(
      (await goi(endpoint, { tu: "2024-02-29", den: "2024-02-29" })).status,
      200,
    );
  }
});

test("Ngày thiếu, sai định dạng, không tồn tại hoặc truyền lặp trả 400", async () => {
  for (const endpoint of baoCao) {
    for (const query of [
      { den: chuNhat },
      { tu: chuNhat },
      { tu: "", den: chuNhat },
    ]) {
      await kiemTraLoi(endpoint, query, 400, "VALIDATION");
    }
    for (const value of [
      "2026-2-03",
      "2026-02-30",
      "2025-02-29",
      "1900-02-29",
      "2026-04-31",
      "0000-01-01",
      "2026-02-03T00:00:00Z",
      "2026-02-03\n",
    ]) {
      await kiemTraLoi(endpoint, { ...motNgay, tu: value }, 400, "VALIDATION");
      await kiemTraLoi(endpoint, { ...motNgay, den: value }, 400, "VALIDATION");
    }
    await kiemTraLoi(
      endpoint,
      [
        ["tu", chuNhat],
        ["tu", chuNhat],
        ["den", chuNhat],
      ],
      400,
      "VALIDATION",
    );
  }
});

test("Khoảng đảo và chênh 367 ngày trả 400, chênh đúng 366 ngày hợp lệ", async () => {
  for (const endpoint of baoCao) {
    await kiemTraLoi(endpoint, { tu: thuHai, den: chuNhat }, 400, "VALIDATION");
    await kiemTraLoi(
      endpoint,
      { tu: "2025-11-29", den: "2026-12-01" },
      400,
      "VALIDATION",
    );
    assert.equal(
      (await goi(endpoint, { tu: "2025-11-29", den: "2026-11-30" })).status,
      200,
    );
  }
});

test("ID rỗng, 0, số âm, số lẻ, sai định dạng, tràn BIGINT hoặc truyền lặp trả 400", async () => {
  for (const endpoint of baoCao) {
    for (const id of [
      "",
      "0",
      "-1",
      "1.5",
      "1e0",
      " 1",
      "1\n",
      "9223372036854775808",
    ]) {
      await kiemTraLoi(
        endpoint,
        { ...motNgay, chi_nhanh_id: id },
        400,
        "VALIDATION",
      );
    }
    await kiemTraLoi(
      endpoint,
      [
        ...Object.entries(motNgay),
        ["chi_nhanh_id", "1"],
        ["chi_nhanh_id", "1"],
      ],
      400,
      "VALIDATION",
    );
  }
});

test("Chủ chuỗi được lọc theo ID BIGINT chính xác, quản lý luôn bị giới hạn vào chi nhánh mình", async () => {
  for (const endpoint of baoCao) {
    await kiemTraLoi(endpoint, motNgay, 401, "UNAUTHORIZED", null);
    await kiemTraLoi(endpoint, motNgay, 403, "FORBIDDEN", khach);
    await kiemTraLoi(
      endpoint,
      { ...motNgay, chi_nhanh_id: "2" },
      403,
      "FORBIDDEN",
      quanLy,
    );
    await kiemTraLoi(
      endpoint,
      { ...motNgay, chi_nhanh_id: "9223372036854775807" },
      403,
      "FORBIDDEN",
      quanLy,
    );
    await kiemTraLoi(endpoint, motNgay, 403, "FORBIDDEN", quanLyIdMatChinhXac);

    const toanChuoi = await goi(endpoint, motNgay);
    assert.equal(toanChuoi.status, 200);
    assert.equal(thamSoBaoCao.at(-1)[2], null);
    const idKhongTonTai = await goi(endpoint, {
      ...motNgay,
      chi_nhanh_id: "9223372036854775807",
    });
    assert.deepEqual(idKhongTonTai, { status: 200, body: [] });
    assert.equal(thamSoBaoCao.at(-1)[2], "9223372036854775807");

    const tuDong = await goi(endpoint, motNgay, quanLy);
    assert.equal(tuDong.status, 200);
    assert.equal(thamSoBaoCao.at(-1)[2], 1);
    assert.deepEqual(
      await goi(endpoint, { ...motNgay, chi_nhanh_id: "1" }, quanLy),
      tuDong,
    );
    assert.equal(thamSoBaoCao.at(-1)[2], 1);
  }
  await kiemTraLoi(
    "doanh-thu",
    { ...motNgay, theo: "chi_nhanh" },
    403,
    "FORBIDDEN",
    quanLy,
  );
  await kiemTraLoi(
    "doanh-thu",
    { ...motNgay, theo: "thang" },
    400,
    "VALIDATION",
  );
});

const sqlTest = (name, fn) =>
  test(name, { skip: !poolSql ? "Đặt N36_REPORT_SQL_TEST=1" : false }, fn);

sqlTest(
  "Doanh thu ngày lấy đúng hai mốc nửa đêm và làm tròn trung bình",
  async () => {
    const query = { ...motNgay, chi_nhanh_id: "1" };
    const expected = {
      status: 200,
      body: [{ ngay: chuNhat, so_don: 2, doanh_thu: 20001, gia_tri_tb: 10001 }],
    };
    assert.deepEqual(await goi("doanh-thu", query), expected);

    await clientSql.query("SET LOCAL TIME ZONE 'America/Los_Angeles'");
    try {
      assert.deepEqual(await goi("doanh-thu", query), expected);
    } finally {
      await clientSql.query("SET LOCAL TIME ZONE 'UTC'");
    }
  },
);

sqlTest("Doanh thu tuần đổi nhóm ở nửa đêm Chủ nhật sang thứ Hai", async () => {
  assert.deepEqual(await goi("doanh-thu", { ...caHaiNgay, theo: "tuan" }), {
    status: 200,
    body: [
      { tuan: "2026-11-23", so_don: 3, doanh_thu: 37001, gia_tri_tb: 12334 },
      { tuan: thuHai, so_don: 1, doanh_thu: 7000, gia_tri_tb: 7000 },
    ],
  });
});

sqlTest(
  "Doanh thu chi nhánh lọc đúng và chỉ trả chi nhánh có đơn hoàn tất",
  async () => {
    const cn1 = {
      chi_nhanh_id: 1,
      chi_nhanh_ten: "Quan 1",
      so_don: 2,
      doanh_thu: 20001,
      gia_tri_tb: 10001,
    };
    const cn2 = {
      chi_nhanh_id: 2,
      chi_nhanh_ten: "Quan 2",
      so_don: 1,
      doanh_thu: 17000,
      gia_tri_tb: 17000,
    };
    const query = { ...motNgay, theo: "chi_nhanh" };
    assert.deepEqual(await goi("doanh-thu", query), {
      status: 200,
      body: [cn1, cn2],
    });
    assert.deepEqual(await goi("doanh-thu", { ...query, chi_nhanh_id: "1" }), {
      status: 200,
      body: [cn1],
    });
    for (const id of ["3", "999"]) {
      assert.deepEqual(await goi("doanh-thu", { ...query, chi_nhanh_id: id }), {
        status: 200,
        body: [],
      });
    }
  },
);

sqlTest(
  "Cả ba API trả mảng rỗng khi khoảng ngày không có đơn hoàn tất",
  async () => {
    const query = { tu: "2026-12-01", den: "2026-12-01" };
    for (const endpoint of baoCao) {
      assert.deepEqual(await goi(endpoint, query), { status: 200, body: [] });
    }
    for (const theo of ["tuan", "chi_nhanh"]) {
      assert.deepEqual(await goi("doanh-thu", { ...query, theo }), {
        status: 200,
        body: [],
      });
    }
  },
);

sqlTest(
  "Top món gộp tên cũ và mới, giữ snapshot gần nhất và xếp đồng hạng theo ID",
  async () => {
    const top = await goi("top-mon", { ...motNgay, chi_nhanh_id: "1" });
    assert.equal(top.status, 200);
    assert.deepEqual(top.body, [
      { mon_id: 1, ten_mon: "Ten moi", so_luong_ban: 4, doanh_thu: 24001 },
      ...Array.from({ length: 9 }, (_, i) => ({
        mon_id: i + 11,
        ten_mon: "Mon " + (i + 11),
        so_luong_ban: 1,
        doanh_thu: 1000,
      })),
    ]);
    assert.deepEqual(
      await goi("top-mon", { tu: thuHai, den: thuHai, chi_nhanh_id: "1" }),
      {
        status: 200,
        body: [
          {
            mon_id: 1,
            ten_mon: "Ngoai moc cuoi",
            so_luong_ban: 9,
            doanh_thu: 7000,
          },
        ],
      },
    );
  },
);

sqlTest(
  "Giờ cao điểm nhóm theo giờ Việt Nam và tổng số đơn khớp doanh thu",
  async () => {
    const whole = await goi("gio-cao-diem", motNgay);
    assert.deepEqual(whole, {
      status: 200,
      body: [
        { gio: 0, so_don: 1 },
        { gio: 7, so_don: 1 },
        { gio: 23, so_don: 1 },
      ],
    });
    const query = { ...motNgay, chi_nhanh_id: "1" };
    const cn1 = await goi("gio-cao-diem", query);
    assert.deepEqual(cn1, {
      status: 200,
      body: [
        { gio: 0, so_don: 1 },
        { gio: 23, so_don: 1 },
      ],
    });
    const doanhThu = await goi("doanh-thu", query);
    assert.equal(
      cn1.body.reduce((sum, row) => sum + row.so_don, 0),
      doanhThu.body[0].so_don,
    );
  },
);
