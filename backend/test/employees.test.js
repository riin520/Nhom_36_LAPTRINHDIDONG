const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'n36_employee_test_only_secret_32_chars';
delete process.env.JWT_EXPIRES_IN;

const mocTao = new Date('2026-12-06T09:30:00.000+07:00');
const chiNhanh = new Map([
  [1, { ten: 'Chi nhánh 1', dang_hoat_dong: true }],
  [2, { ten: 'Chi nhánh 2', dang_hoat_dong: false }],
  [3, { ten: 'Chi nhánh 3', dang_hoat_dong: true }],
]);
const taiKhoan = [
  { id: 1, sdt: '0900000001', email: 'Owner@example.com', vai_tro: 'CHU_CHUOI', chi_nhanh_id: null },
  { id: 2, sdt: '0900000002', email: 'Guest@example.com', vai_tro: 'KHACH', chi_nhanh_id: null },
  { id: 3, sdt: '0900000003', email: null, vai_tro: 'QUAN_LY', chi_nhanh_id: 1 },
  { id: 4, sdt: '0900000004', email: null, vai_tro: 'QUAN_LY', chi_nhanh_id: 2, bi_khoa: true },
  { id: 5, sdt: '0900000005', email: null, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null, bi_khoa: true },
].map((u) => ({ ho_ten: 'Tài khoản ' + u.id, bi_khoa: false, tao_luc: mocTao, ...u }));
const caLamMau = [
  { nguoi_dung_id: 3, chi_nhanh_id: 1, trang_thai: 'DA_DONG' },
  { nguoi_dung_id: 3, chi_nhanh_id: 2, trang_thai: 'DA_DONG' },
  { nguoi_dung_id: 3, chi_nhanh_id: 1, trang_thai: 'DANG_MO' },
  { nguoi_dung_id: 2, chi_nhanh_id: 2, trang_thai: 'DA_DONG' },
];
const chuChuoi = taiKhoan[0];
const bodyTao = { ho_ten: '  Nguyễn Minh An  ', sdt: '0912345678', mat_khau: '  mat khau mau  ', chi_nhanh_id: 1 };
const dauVetNhayCam = 'N36_FIXTURE_PRIVATE_VALUE';
let khoNguoiDung;
let caLam;
let suKien;
let loiGhi;
let loiDocKetQua;
let hashVuaTruyen;
let server;
let url;

function dongNhanVien(u, trangThai = 'DA_DONG') {
  return {
    ...u,
    chi_nhanh_ten: chiNhanh.get(u.chi_nhanh_id).ten,
    so_ca_da_lam: caLam.filter((c) => c.nguoi_dung_id === u.id && c.trang_thai === trangThai).length,
  };
}

async function truyVan(sql, args = []) {
  const q = sql.replace(/\s+/g, ' ').trim();
  if (q.includes('FROM nguoi_dung WHERE id = $1')) {
    return { rows: khoNguoiDung.filter((u) => u.id === args[0]) };
  }

  suKien.push('danhSach');
  assert.match(q, /^SELECT nd.id, nd.ho_ten, nd.sdt, nd.email, nd.vai_tro, nd.chi_nhanh_id, cn.ten AS chi_nhanh_ten, nd.bi_khoa, COUNT\(c.id\) AS so_ca_da_lam, nd.tao_luc FROM nguoi_dung nd /);
  assert.match(q, /JOIN chi_nhanh cn ON cn.id = nd.chi_nhanh_id LEFT JOIN ca_lam c ON c.nguoi_dung_id = nd.id AND c.trang_thai = \$2 WHERE nd.vai_tro = \$1 GROUP BY nd.id, cn.ten ORDER BY nd.id DESC$/);
  assert.deepEqual(args, ['QUAN_LY', 'DA_DONG']);
  const [vaiTro, trangThai] = args;

  // Fixture mô phỏng kết quả của câu SQL, không thực thi SQL.
  return {
    rows: khoNguoiDung.filter((u) => u.vai_tro === vaiTro)
      .sort((a, b) => b.id - a.id)
      .map((u) => dongNhanVien(u, trangThai)),
  };
}

function loiUnique(constraint) {
  return Object.assign(new Error(dauVetNhayCam), { code: '23505', constraint, detail: dauVetNhayCam });
}

function kiemTraUnique(row) {
  const nguoiKhac = khoNguoiDung.filter((u) => u.id !== row.id);
  if (nguoiKhac.some((u) => u.sdt === row.sdt)) throw loiUnique('uq_nguoi_dung_sdt');
  if (row.email !== null && nguoiKhac.some((u) => u.email === row.email)) {
    throw loiUnique('uq_nguoi_dung_email');
  }
}

async function trongGiaoDich(run) {
  suKien.push('begin');
  let idChiNhanhDaKhoa;
  let nhanVienDaKhoa;
  let hangCapNhat;
  let moi;
  try {
    const ketQua = await run({
      async query(sql, args = []) {
        const q = sql.replace(/\s+/g, ' ').trim();
        if (q === 'SET TRANSACTION ISOLATION LEVEL READ COMMITTED') {
          assert.equal(suKien.at(-1), 'begin');
          assert.deepEqual(args, []);
          suKien.push('readCommitted');
          return { rows: [] };
        }
        if (q === 'SELECT vai_tro, bi_khoa, chi_nhanh_id FROM nguoi_dung WHERE id = $1 AND vai_tro = $2 FOR UPDATE') {
          assert.equal(suKien.at(-1), 'readCommitted');
          const [id, vaiTro] = args;
          assert.equal(vaiTro, 'QUAN_LY');
          suKien.push('khoaNhanVien');
          nhanVienDaKhoa = khoNguoiDung.find((u) => u.id === id && u.vai_tro === vaiTro);
          if (!nhanVienDaKhoa) return { rows: [] };
          const { vai_tro, bi_khoa, chi_nhanh_id } = nhanVienDaKhoa;
          return { rows: [{ vai_tro, bi_khoa, chi_nhanh_id }] };
        }
        if (q === "SELECT 1 FROM ca_lam WHERE nguoi_dung_id = $1 AND trang_thai = 'DANG_MO' LIMIT 1") {
          assert.equal(suKien.at(-1), 'khoaNhanVien');
          assert.deepEqual(args, [nhanVienDaKhoa.id]);
          suKien.push('kiemTraCa');
          return { rows: caLam.some((c) => c.nguoi_dung_id === args[0] && c.trang_thai === 'DANG_MO') ? [{}] : [] };
        }
        if (q === 'SELECT ten, dang_hoat_dong FROM chi_nhanh WHERE id = $1 FOR SHARE') {
          [idChiNhanhDaKhoa] = args;
          assert.equal(suKien.at(-1), nhanVienDaKhoa ? 'kiemTraCa' : 'begin');
          suKien.push('khoaChiNhanh');
          return { rows: chiNhanh.has(idChiNhanhDaKhoa) ? [chiNhanh.get(idChiNhanhDaKhoa)] : [] };
        }
        if (q.startsWith('UPDATE nguoi_dung SET ')) {
          assert.equal(args[0], nhanVienDaKhoa.id);
          assert.match(q, /^UPDATE nguoi_dung SET (?:ho_ten|sdt|email|chi_nhanh_id|bi_khoa) = \$\d+(?:, (?:ho_ten|sdt|email|chi_nhanh_id|bi_khoa) = \$\d+)* WHERE id = \$1$/);
          const cotCapNhat = [...q.matchAll(/(\w+) = \$(\d+)/g)].slice(0, -1);
          assert.deepEqual(cotCapNhat.map(([, , i]) => Number(i)), args.slice(1).map((_, i) => i + 2));
          const thayDoi = Object.fromEntries(cotCapNhat.map(([, cot, i]) => [cot, args[Number(i) - 1]]));
          assert.equal(Object.keys(thayDoi).length, cotCapNhat.length);
          if (thayDoi.chi_nhanh_id !== undefined && thayDoi.chi_nhanh_id !== nhanVienDaKhoa.chi_nhanh_id) {
            assert.equal(suKien.at(-1), 'khoaChiNhanh');
            assert.equal(thayDoi.chi_nhanh_id, idChiNhanhDaKhoa);
          } else {
            assert.equal(suKien.at(-1), thayDoi.bi_khoa === true ? 'kiemTraCa' : 'khoaNhanVien');
          }
          suKien.push('update:' + Object.keys(thayDoi).join(','));
          const row = { ...nhanVienDaKhoa, ...thayDoi };
          kiemTraUnique(row);
          hangCapNhat = row;
          return { rowCount: 1 };
        }
        if (q.startsWith('SELECT nd.id, ')) {
          assert.ok(hangCapNhat);
          assert.deepEqual(args, ['QUAN_LY', 'DA_DONG', hangCapNhat.id]);
          assert.match(q, /LEFT JOIN ca_lam c ON c.nguoi_dung_id = nd.id AND c.trang_thai = \$2 WHERE nd.vai_tro = \$1 AND nd.id = \$3 GROUP BY nd.id, cn.ten$/);
          suKien.push('docKetQua');
          if (loiDocKetQua) throw new Error('fixture loi truy van ket qua');
          return { rows: [dongNhanVien(hangCapNhat, args[1])] };
        }

        suKien.push('insert');
        assert.match(q, /^INSERT INTO nguoi_dung \(ho_ten, sdt, email, mat_khau_hash, vai_tro, chi_nhanh_id, bi_khoa, diem_tich_luy\) VALUES \(\$1, \$2, \$3, \$4, 'QUAN_LY', \$5, FALSE, 0\) RETURNING id, ho_ten, sdt, email, vai_tro, chi_nhanh_id, bi_khoa, tao_luc$/);
        const [ho_ten, sdt, email, mat_khau_hash, chi_nhanh_id] = args;
        assert.equal(chi_nhanh_id, idChiNhanhDaKhoa);
        assert.equal(chiNhanh.get(idChiNhanhDaKhoa).dang_hoat_dong, true);
        hashVuaTruyen = mat_khau_hash;
        if (loiGhi) throw loiGhi(mat_khau_hash);
        const row = {
          id: khoNguoiDung.length + 1, ho_ten, sdt, email, vai_tro: 'QUAN_LY',
          chi_nhanh_id, bi_khoa: false, tao_luc: mocTao,
        };
        kiemTraUnique(row);
        moi = row;
        return { rows: [row] };
      },
    });
    if (moi) khoNguoiDung.push(moi);
    if (hangCapNhat) khoNguoiDung = khoNguoiDung.map((u) => u.id === hangCapNhat.id ? hangCapNhat : u);
    suKien.push('commit');
    return ketQua;
  } catch (err) {
    suKien.push('rollback');
    throw err;
  }
}

const dbPath = require.resolve('../src/db');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: { truyVan, trongGiaoDich },
};

const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');

before(async () => {
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  url = 'http://127.0.0.1:' + server.address().port + '/api/nguoi-dung';
});

beforeEach(() => {
  khoNguoiDung = [...taiKhoan];
  caLam = [...caLamMau];
  suKien = [];
  loiGhi = null;
  loiDocKetQua = false;
  hashVuaTruyen = null;
});

after(async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
});

async function goi(method, { body, raw, user = chuChuoi, headers = {}, path = '', endpoint = url } = {}) {
  const token = typeof user === 'string' ? user : user && kyToken(user);
  const payload = raw ?? JSON.stringify(body);
  const r = await fetch(endpoint + path, {
    method,
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: payload,
  });
  return { status: r.status, body: await r.json() };
}

function kiemTraLoi(r, status, code) {
  assert.equal(r.status, status);
  assert.deepEqual(Object.keys(r.body), ['error']);
  assert.deepEqual(Object.keys(r.body.error).sort(), ['code', 'message']);
  assert.equal(r.body.error.code, code);
  assert.equal(typeof r.body.error.message, 'string');
}

test('GET chỉ trả quản lý theo ID giảm dần, cả tài khoản bị khóa và chi nhánh tạm nghỉ', async () => {
  const { status, body } = await goi('GET');
  assert.equal(status, 200);
  assert.deepEqual(body, [
    { ...taiKhoan[3], chi_nhanh_ten: 'Chi nhánh 2', so_ca_da_lam: 0, tao_luc: mocTao.toISOString() },
    { ...taiKhoan[2], chi_nhanh_ten: 'Chi nhánh 1', so_ca_da_lam: 2, tao_luc: mocTao.toISOString() },
  ]);
  assert.deepEqual(suKien, ['danhSach']);
});

test('GET không có quản lý trả trực tiếp mảng rỗng', async () => {
  khoNguoiDung = khoNguoiDung.filter((u) => u.vai_tro !== 'QUAN_LY');
  assert.deepEqual(await goi('GET'), { status: 200, body: [] });
});

test('GET và POST từ chối token thiếu, sai, hết hạn hoặc không còn tài khoản', async () => {
  const hetHan = jwt.sign({ sub: chuChuoi.id }, process.env.JWT_SECRET, { expiresIn: -1 });
  const khongCon = kyToken({ ...chuChuoi, id: 99 });
  for (const [method, body] of [['GET', undefined], ['POST', bodyTao]]) {
    for (const user of [null, 'invalid', hetHan, khongCon]) {
      kiemTraLoi(await goi(method, { body, user }), 401, 'UNAUTHORIZED');
    }
  }
  assert.deepEqual(suKien, []);
});

test('GET và POST từ chối quản lý, khách và chủ chuỗi bị khóa', async () => {
  for (const [method, body] of [['GET', undefined], ['POST', bodyTao]]) {
    for (const user of [taiKhoan[1], taiKhoan[2]]) {
      kiemTraLoi(await goi(method, { body, user }), 403, 'FORBIDDEN');
    }
    kiemTraLoi(await goi(method, { body, user: taiKhoan[4] }), 403, 'TAI_KHOAN_BI_KHOA');
  }
  assert.deepEqual(suKien, []);
});

test('POST trả 201 với đúng 10 trường, băm cost 10 và giữ nguyên nội dung mật khẩu', async () => {
  assert.deepEqual(await goi('POST', { body: bodyTao }), {
    status: 201,
    body: {
      id: 6, ho_ten: 'Nguyễn Minh An', sdt: bodyTao.sdt, email: null, vai_tro: 'QUAN_LY',
      chi_nhanh_id: 1, chi_nhanh_ten: 'Chi nhánh 1', bi_khoa: false, so_ca_da_lam: 0,
      tao_luc: mocTao.toISOString(),
    },
  });
  assert.deepEqual(suKien, ['begin', 'khoaChiNhanh', 'insert', 'commit']);
  assert.ok(khoNguoiDung.some((u) => u.id === 3 && u.chi_nhanh_id === 1));
  assert.equal(bcrypt.getRounds(hashVuaTruyen), 10);
  assert.equal(await bcrypt.compare(bodyTao.mat_khau, hashVuaTruyen), true);
  assert.equal(await bcrypt.compare(bodyTao.mat_khau.trim(), hashVuaTruyen), false);
});

test('POST lưu email null, trim email hợp lệ và giữ cách viết hoa/thường', async () => {
  const khongCo = await goi('POST', { body: { ...bodyTao, email: null } });
  assert.equal(khongCo.status, 201);
  assert.equal(khongCo.body.email, null);
  const coEmail = await goi('POST', {
    body: { ...bodyTao, sdt: '0912345679', email: '  owner@example.com  ' },
  });
  assert.equal(coEmail.status, 201);
  assert.equal(coEmail.body.email, 'owner@example.com');
  const emailHoaThuong = await goi('POST', {
    body: { ...bodyTao, sdt: '0912345680', email: '  Minh.An@Example.com  ' },
  });
  assert.equal(emailHoaThuong.status, 201);
  assert.equal(emailHoaThuong.body.email, 'Minh.An@Example.com');
});

test('POST nhận Unicode ở giới hạn độ dài tên và giới hạn 72 byte mật khẩu', async () => {
  const body = {
    ...bodyTao, ho_ten: '𐐀'.repeat(100), mat_khau: 'ấ'.repeat(24),
    email: 'a'.repeat(108) + '@example.com', sdt: '09123456780',
  };
  const r = await goi('POST', { body });
  assert.equal(r.status, 201);
  assert.equal(r.body.ho_ten, body.ho_ten);
  assert.equal(r.body.email, body.email);
  assert.equal(await bcrypt.compare(body.mat_khau, hashVuaTruyen), true);
});

test('POST từ chối body thiếu, không phải object hoặc thiếu trường bắt buộc', async () => {
  for (const body of [undefined, null, [], 42, 'text', {}]) {
    kiemTraLoi(await goi('POST', { body }), 400, 'VALIDATION');
  }
  for (const key of ['ho_ten', 'sdt', 'mat_khau', 'chi_nhanh_id']) {
    const body = { ...bodyTao };
    delete body[key];
    kiemTraLoi(await goi('POST', { body }), 400, 'VALIDATION');
  }
  assert.deepEqual(suKien, []);
});

const giaTriSai = {
  ho_ten: [null, 1, '  ', 'ấ'.repeat(101), 'An\0'],
  sdt: [null, 912345678, '9123456789', '091234567', '091234567890', ' 0912345678 ', '0912345678\n'],
  email: [false, ['An@example.com'], '', '   ', 'wrong.example.com', 'a b@example.com', 'a'.repeat(109) + '@example.com'],
  mat_khau: [null, 123456, '12345', '🙂'.repeat(5), 'a'.repeat(73), 'ấ'.repeat(25)],
  chi_nhanh_id: [null, true, '1', 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1],
};

for (const [truong, giaTri] of Object.entries(giaTriSai)) {
  test('POST từ chối kiểu hoặc giá trị không hợp lệ của ' + truong, async () => {
    for (const value of giaTri) {
      kiemTraLoi(await goi('POST', { body: { ...bodyTao, [truong]: value } }), 400, 'VALIDATION');
    }
    assert.deepEqual(suKien, []);
  });
}

test('POST từ chối trường ngoài whitelist', async () => {
  for (const key of ['vai_tro', 'bi_khoa', 'mat_khau_hash', 'diem_tich_luy', 'id', 'extra']) {
    kiemTraLoi(await goi('POST', { body: { ...bodyTao, [key]: true } }), 400, 'VALIDATION');
  }
  assert.deepEqual(suKien, []);
});

test('POST ánh xạ unique constraint SĐT của khách và email của chủ chuỗi', async () => {
  kiemTraLoi(await goi('POST', { body: { ...bodyTao, sdt: taiKhoan[1].sdt } }), 409, 'SDT_DA_TON_TAI');
  kiemTraLoi(await goi('POST', { body: { ...bodyTao, email: ' ' + chuChuoi.email + ' ' } }), 409, 'EMAIL_DA_TON_TAI');
  assert.deepEqual(suKien, ['begin', 'khoaChiNhanh', 'insert', 'rollback', 'begin', 'khoaChiNhanh', 'insert', 'rollback']);
  assert.equal(khoNguoiDung.length, taiKhoan.length);
});

test('POST phân biệt chi nhánh không tồn tại với chi nhánh tạm nghỉ, không INSERT', async () => {
  kiemTraLoi(await goi('POST', { body: { ...bodyTao, chi_nhanh_id: Number.MAX_SAFE_INTEGER } }),
    404, 'CHI_NHANH_KHONG_TON_TAI');
  kiemTraLoi(await goi('POST', { body: { ...bodyTao, chi_nhanh_id: 2 } }), 409, 'CHI_NHANH_TAM_NGHI');
  assert.deepEqual(suKien, ['begin', 'khoaChiNhanh', 'rollback', 'begin', 'khoaChiNhanh', 'rollback']);
});

test('POST kiểm tra token và quyền trước khi đọc JSON sai cú pháp', async () => {
  const raw = '{"mat_khau":"' + dauVetNhayCam;
  for (const [user, status, code] of [
    [null, 401, 'UNAUTHORIZED'], ['invalid', 401, 'UNAUTHORIZED'],
    [taiKhoan[2], 403, 'FORBIDDEN'], [taiKhoan[4], 403, 'TAI_KHOAN_BI_KHOA'],
    [chuChuoi, 400, 'VALIDATION'],
  ]) {
    kiemTraLoi(await goi('POST', { user, raw }), status, code);
  }
  assert.deepEqual(suKien, []);
});

test('POST chuẩn hóa lỗi body quá lớn, charset và encoding không được hỗ trợ', async () => {
  kiemTraLoi(await goi('POST', { body: { mat_khau: 'a'.repeat(101 * 1024) } }), 413, 'VALIDATION');
  kiemTraLoi(await goi('POST', { body: bodyTao, headers: { 'Content-Type': 'application/json; charset=ascii' } }),
    415, 'VALIDATION');
  kiemTraLoi(await goi('POST', { body: bodyTao, headers: { 'Content-Encoding': 'n36-invalid' } }),
    415, 'VALIDATION');
  assert.deepEqual(suKien, []);
});

test('POST giữ raw body, mật khẩu, token và lỗi ghi gốc ngoài response và logger', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const token = kyToken(chuChuoi);
  const r1 = await goi('POST', { user: token, raw: '{"mat_khau":"' + dauVetNhayCam });
  kiemTraLoi(r1, 400, 'VALIDATION');
  loiGhi = (hash) => new Error(dauVetNhayCam + ' ' + hash);
  const r2 = await goi('POST', { user: token, body: bodyTao });
  kiemTraLoi(r2, 500, 'INTERNAL');
  const hashInsertLoi = hashVuaTruyen;
  assert.equal(await bcrypt.compare(bodyTao.mat_khau, hashInsertLoi), true);
  loiGhi = () => loiUnique('uq_nguoi_dung_email');
  const r3 = await goi('POST', { user: token, body: bodyTao });
  kiemTraLoi(r3, 409, 'EMAIL_DA_TON_TAI');

  const responses = JSON.stringify([r1, r2, r3]);
  for (const value of [dauVetNhayCam, bodyTao.mat_khau, token, hashInsertLoi, 'mat_khau_hash', 'diem_tich_luy']) {
    assert.equal(responses.includes(value), false);
  }
  assert.equal(log.mock.callCount(), 0);
});


const PATCH_TIEN_TO = ['begin', 'readCommitted', 'khoaNhanVien'];

test('Cả hai PATCH kiểm tra JWT và quyền trước khi parse JSON sai cú pháp', async () => {
  const hetHan = jwt.sign({ sub: chuChuoi.id }, process.env.JWT_SECRET, { expiresIn: -1 });
  for (const path of ['/3', '/3/khoa']) {
    for (const [user, status, code] of [
      [null, 401, 'UNAUTHORIZED'], ['invalid', 401, 'UNAUTHORIZED'], [hetHan, 401, 'UNAUTHORIZED'],
      [taiKhoan[1], 403, 'FORBIDDEN'], [taiKhoan[2], 403, 'FORBIDDEN'],
      [taiKhoan[4], 403, 'TAI_KHOAN_BI_KHOA'], [chuChuoi, 400, 'VALIDATION'],
    ]) {
      kiemTraLoi(await goi('PATCH', { path, user, raw: '{"private":"' + dauVetNhayCam }), status, code);
    }
  }
  assert.deepEqual(suKien, []);
});

test('Cả hai PATCH trả 400 cho ID sai định dạng hoặc vượt safe integer', async () => {
  for (const suffix of ['', '/khoa']) {
    const body = suffix ? { bi_khoa: false } : { ho_ten: 'An' };
    for (const id of ['0', '-3', '1.5', '1e1', 'x', '%2B3', '3%0A', '9007199254740992']) {
      kiemTraLoi(await goi('PATCH', { path: '/' + id + suffix, body }), 400, 'VALIDATION');
    }
  }
  assert.deepEqual(suKien, []);
});

test('Cả hai PATCH trả 404 cho ID không tồn tại hoặc thuộc vai trò ngoài phạm vi', async () => {
  for (const suffix of ['', '/khoa']) {
    const body = suffix ? { bi_khoa: false } : { ho_ten: 'An' };
    for (const id of [1, 2, 5, Number.MAX_SAFE_INTEGER]) {
      suKien = [];
      kiemTraLoi(await goi('PATCH', { path: '/' + id + suffix, body }), 404, 'NOT_FOUND');
      assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'rollback']);
    }
  }
});

test('PATCH cập nhật từ chối body sai kiểu, rỗng, trường không được phép và giá trị sai', async () => {
  for (const body of [undefined, null, [], 42, 'text', {}]) {
    kiemTraLoi(await goi('PATCH', { path: '/3', body }), 400, 'VALIDATION');
  }
  for (const key of ['id', 'vai_tro', 'mat_khau', 'mat_khau_hash', 'diem_tich_luy', 'bi_khoa', 'so_ca_da_lam']) {
    kiemTraLoi(await goi('PATCH', { path: '/3', body: { ho_ten: 'An', [key]: true } }), 400, 'VALIDATION');
  }
  for (const truong of ['ho_ten', 'sdt', 'email', 'chi_nhanh_id']) {
    for (const value of giaTriSai[truong]) {
      kiemTraLoi(await goi('PATCH', { path: '/3', body: { [truong]: value } }), 400, 'VALIDATION');
    }
  }
  assert.deepEqual(suKien, []);
});

test('PATCH cập nhật từng trường giữ các trường còn lại và cho sửa hồ sơ khi đang mở ca', async () => {
  let expected = { ...dongNhanVien(taiKhoan[2]), tao_luc: mocTao.toISOString() };
  for (const [truong, value, chuanHoa] of [
    ['ho_ten', '  Nguyễn An  ', 'Nguyễn An'],
    ['sdt', '0912345678', '0912345678'],
    ['email', '  An.ViDu@example.com  ', 'An.ViDu@example.com'],
    ['email', null, null],
  ]) {
    suKien = [];
    expected = { ...expected, [truong]: chuanHoa };
    assert.deepEqual(await goi('PATCH', { path: '/003', body: { [truong]: value } }), {
      status: 200, body: expected,
    });
    assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'update:' + truong, 'docKetQua', 'commit']);
  }
});

test('PATCH nhiều trường và điều chuyển giữ nguyên lịch sử ca xuyên chi nhánh', async () => {
  caLam = caLam.filter((c) => c.trang_thai !== 'DANG_MO');
  const lichSu = structuredClone(caLam);
  const body = { chi_nhanh_id: 3, ho_ten: '  Nguyễn An ', sdt: '0912345678', email: ' An@example.com ' };
  assert.deepEqual(await goi('PATCH', { path: '/3', body }), {
    status: 200,
    body: {
      ...taiKhoan[2], ho_ten: 'Nguyễn An', sdt: '0912345678', email: 'An@example.com',
      chi_nhanh_id: 3, chi_nhanh_ten: 'Chi nhánh 3', so_ca_da_lam: 2, tao_luc: mocTao.toISOString(),
    },
  });
  assert.deepEqual(suKien, [
    ...PATCH_TIEN_TO, 'kiemTraCa', 'khoaChiNhanh', 'update:ho_ten,sdt,email,chi_nhanh_id', 'docKetQua', 'commit',
  ]);
  assert.deepEqual(caLam, lichSu);
});

test('PATCH gửi lại chi nhánh hiện tại không kiểm tra điều chuyển dù tạm nghỉ hoặc có ca mở', async () => {
  for (const user of [taiKhoan[2], taiKhoan[3]]) {
    suKien = [];
    assert.deepEqual(await goi('PATCH', {
      path: '/' + user.id, body: { chi_nhanh_id: user.chi_nhanh_id, ho_ten: 'Nguyễn An' },
    }), {
      status: 200,
      body: { ...dongNhanVien(user), ho_ten: 'Nguyễn An', tao_luc: mocTao.toISOString() },
    });
    assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'update:ho_ten,chi_nhanh_id', 'docKetQua', 'commit']);
  }
});

test('PATCH điều chuyển đến chi nhánh thiếu hoặc tạm nghỉ rollback cả tên được gửi kèm', async () => {
  for (const [id, status, code] of [
    [99, 404, 'CHI_NHANH_KHONG_TON_TAI'], [2, 409, 'CHI_NHANH_TAM_NGHI'],
  ]) {
    caLam = caLamMau.filter((c) => c.trang_thai !== 'DANG_MO');
    suKien = [];
    kiemTraLoi(await goi('PATCH', { path: '/3', body: { chi_nhanh_id: id, ho_ten: 'Nguyễn An' } }), status, code);
    assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'kiemTraCa', 'khoaChiNhanh', 'rollback']);
    assert.deepEqual(khoNguoiDung, taiKhoan);
  }
});

test('PATCH từ chối điều chuyển khi nhân viên có ca mở ở chi nhánh khác', async () => {
  caLam = caLamMau.map((c) => c.trang_thai === 'DANG_MO' ? { ...c, chi_nhanh_id: 2 } : c);
  kiemTraLoi(await goi('PATCH', {
    path: '/3', body: { chi_nhanh_id: 3, email: 'An@example.com' },
  }), 409, 'NHAN_VIEN_DANG_CO_CA_MO');
  assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'kiemTraCa', 'rollback']);
  assert.deepEqual(khoNguoiDung, taiKhoan);
});

test('PATCH ánh xạ unique constraint và rollback toàn bộ cập nhật', async () => {
  for (const [truong, value, code] of [
    ['sdt', taiKhoan[1].sdt, 'SDT_DA_TON_TAI'], ['email', chuChuoi.email, 'EMAIL_DA_TON_TAI'],
  ]) {
    suKien = [];
    kiemTraLoi(await goi('PATCH', { path: '/3', body: { ho_ten: 'Nguyễn An', [truong]: value } }), 409, code);
    assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'update:ho_ten,' + truong, 'rollback']);
    assert.deepEqual(khoNguoiDung, taiKhoan);
  }
});

test('PATCH rollback cả UPDATE khi truy vấn response thất bại', async () => {
  loiDocKetQua = true;
  kiemTraLoi(await goi('PATCH', { path: '/3', body: { ho_ten: 'Nguyễn An' } }), 500, 'INTERNAL');
  assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'update:ho_ten', 'docKetQua', 'rollback']);
  assert.deepEqual(khoNguoiDung, taiKhoan);
});

test('PATCH khóa/mở từ chối body sai hoặc giá trị không phải boolean JSON', async () => {
  for (const body of [undefined, null, [], 'true', {}, { bi_khoa: true, ho_ten: 'An' }]) {
    kiemTraLoi(await goi('PATCH', { path: '/3/khoa', body }), 400, 'VALIDATION');
  }
  for (const bi_khoa of [0, 1, 'true', 'false', null, [], {}]) {
    kiemTraLoi(await goi('PATCH', { path: '/3/khoa', body: { bi_khoa } }), 400, 'VALIDATION');
  }
  assert.deepEqual(suKien, []);
});

test('PATCH khóa/mở nhận trạng thái tường minh, gửi lặp không đảo cờ và JWT cũ hoạt động lại sau mở', async () => {
  caLam = caLamMau.filter((c) => c.trang_thai !== 'DANG_MO');
  const user = taiKhoan[2];
  const token = kyToken(user);
  const endpoint = new URL('/api/auth/toi', url).href;
  assert.equal((await goi('GET', { endpoint, user: token })).status, 200);
  for (const bi_khoa of [true, true, false, false]) {
    suKien = [];
    assert.deepEqual(await goi('PATCH', { path: '/3/khoa', body: { bi_khoa } }), {
      status: 200, body: { ...dongNhanVien(user), bi_khoa, tao_luc: mocTao.toISOString() },
    });
    const thuTuKiemTra = bi_khoa ? ['kiemTraCa'] : [];
    assert.deepEqual(suKien, [...PATCH_TIEN_TO, ...thuTuKiemTra, 'update:bi_khoa', 'docKetQua', 'commit']);
    const r = await goi('GET', { endpoint, user: token });
    if (bi_khoa) {
      kiemTraLoi(r, 403, 'TAI_KHOAN_BI_KHOA');
    } else {
      assert.equal(r.status, 200);
      assert.equal(r.body.id, user.id);
    }
  }
  assert.deepEqual(caLam, caLamMau.filter((c) => c.trang_thai !== 'DANG_MO'));
});

test('PATCH từ chối khóa khi có ca mở kể cả nếu đã khóa, nhưng cho mở khóa', async () => {
  caLam.push({ nguoi_dung_id: 4, chi_nhanh_id: 1, trang_thai: 'DANG_MO' });
  for (const id of [3, 4]) {
    suKien = [];
    kiemTraLoi(await goi('PATCH', { path: '/' + id + '/khoa', body: { bi_khoa: true } }), 409, 'NHAN_VIEN_DANG_CO_CA_MO');
    assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'kiemTraCa', 'rollback']);
    assert.deepEqual(khoNguoiDung, taiKhoan);
  }
  suKien = [];
  assert.deepEqual(await goi('PATCH', { path: '/4/khoa', body: { bi_khoa: false } }), {
    status: 200, body: { ...dongNhanVien(taiKhoan[3]), bi_khoa: false, tao_luc: mocTao.toISOString() },
  });
  assert.deepEqual(suKien, [...PATCH_TIEN_TO, 'update:bi_khoa', 'docKetQua', 'commit']);
});
