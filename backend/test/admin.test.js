const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'chuoi_bi_mat_kiem_thu_toi_thieu_32_ky_tu_nhom36';

// Thay module db bang stub: chi tra nguoi dung cho xac thuc, moi truy van khac la loi
// (cac test duoi day phai bi chan boi phan quyen/validation TRUOC khi cham DB).
const dbPath = require.resolve('../src/db');
const NGUOI_DUNG = {
  1: { id: 1, ho_ten: 'Chu Chuoi', sdt: '0900000001', email: null, vai_tro: 'CHU_CHUOI', chi_nhanh_id: null, diem_tich_luy: 0, bi_khoa: false },
  2: { id: 2, ho_ten: 'Quan Ly 1', sdt: '0900000011', email: null, vai_tro: 'QUAN_LY', chi_nhanh_id: 1, diem_tich_luy: 0, bi_khoa: false },
  5: { id: 5, ho_ten: 'Khach', sdt: '0900000101', email: null, vai_tro: 'KHACH', chi_nhanh_id: null, diem_tich_luy: 0, bi_khoa: false },
  7: { id: 7, ho_ten: 'Phuc Vu 1', sdt: '0900000021', email: null, vai_tro: 'PHUC_VU', chi_nhanh_id: 1, diem_tich_luy: 0, bi_khoa: false },
  8: { id: 8, ho_ten: 'Pha Che 1', sdt: '0900000022', email: null, vai_tro: 'PHA_CHE', chi_nhanh_id: 1, diem_tich_luy: 0, bi_khoa: false },
};
const truyVanGia = async (text, params) => {
  if (/FROM nguoi_dung/.test(text) && /WHERE id = \$1/.test(text) && !/vai_tro = ANY/.test(text)) {
    return { rows: [NGUOI_DUNG[params[0]]] };
  }
  throw new Error('Test khong duoc cham DB: ' + text.slice(0, 60));
};
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    pool: { query: truyVanGia },
    truyVan: truyVanGia,
    trongGiaoDich: async () => {
      throw new Error('Test khong duoc cham DB (giao dich)');
    },
  },
};

const app = require('../src/app');
const { kyToken } = require('../src/middleware/auth');
const ngay = require('../src/utils/ngay');
const caLam = require('../src/controllers/caLamController');
const voucher = require('../src/controllers/voucherController');
const staff = require('../src/controllers/staffController');
const branch = require('../src/controllers/branchController');

let server;
let base;
before(async () => {
  server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

const tokenCua = (id) => kyToken({ id, vai_tro: NGUOI_DUNG[id].vai_tro, chi_nhanh_id: NGUOI_DUNG[id].chi_nhanh_id });
async function goi(method, path, nguoiDungId, body) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(nguoiDungId ? { Authorization: `Bearer ${tokenCua(nguoiDungId)}` } : {}),
    },
    body: body === undefined || method === 'GET' ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const CHU = 1;
const QL = 2;
const KHACH = 5;
const PV = 7;
const PC = 8;

// ---------------------------------------------------------------------------
// utils/ngay
// ---------------------------------------------------------------------------
test('laNgayHopLe: chi nhan YYYY-MM-DD co that', () => {
  assert.equal(ngay.laNgayHopLe('2026-12-11'), true);
  assert.equal(ngay.laNgayHopLe('2028-02-29'), true);
  assert.equal(ngay.laNgayHopLe('2027-02-29'), false);
  assert.equal(ngay.laNgayHopLe('2026-02-31'), false);
  assert.equal(ngay.laNgayHopLe('2026-1-1'), false);
  assert.equal(ngay.laNgayHopLe('11/12/2026'), false);
  assert.equal(ngay.laNgayHopLe(20261211), false);
  assert.equal(ngay.laNgayHopLe(undefined), false);
});

test('docKhoangNgay: bat buoc, thu tu, gioi han so ngay', () => {
  assert.deepEqual(ngay.docKhoangNgay({ tu: '2026-12-01', den: '2026-12-10' }), { tu: '2026-12-01', den: '2026-12-10' });
  assert.throws(() => ngay.docKhoangNgay({ tu: '2026-12-01' }), { code: 'VALIDATION' });
  assert.throws(() => ngay.docKhoangNgay({ tu: '2026-12-10', den: '2026-12-01' }), { code: 'VALIDATION' });
  assert.throws(() => ngay.docKhoangNgay({ tu: 'abc', den: '2026-12-01' }), { code: 'VALIDATION' });
  assert.deepEqual(ngay.docKhoangNgay({}, { batBuoc: false }), { tu: null, den: null });
  // 366 ngay tinh ca hai dau la toi da
  assert.doesNotThrow(() => ngay.docKhoangNgay({ tu: '2026-01-01', den: '2026-12-31' }, { toiDaNgay: 366 }));
  assert.throws(() => ngay.docKhoangNgay({ tu: '2025-12-01', den: '2026-12-31' }, { toiDaNgay: 366 }), { code: 'VALIDATION' });
});

test('soNguyenDuong: tu choi so am, thap phan, chuoi la', () => {
  assert.equal(ngay.soNguyenDuong('12'), 12);
  assert.equal(ngay.soNguyenDuong(7), 7);
  for (const x of ['0', 0, '-1', '1.5', 'abc', '', null, undefined, '12abc']) {
    assert.equal(ngay.soNguyenDuong(x), null, String(x));
  }
});

// ---------------------------------------------------------------------------
// Chot ca
// ---------------------------------------------------------------------------
test('tinhChotCa: chenh lech = tien mat thuc te - ky vong (am = thieu)', () => {
  const r = caLam.tinhChotCa({
    tienDauCa: 1000000, tienMatHeThong: 250000, tienCkHeThong: 80000,
    tienMatThucTe: 1230000, tienCkThucTe: 80000,
  });
  assert.equal(r.tienMatKyVong, 1250000);
  assert.equal(r.tienChenhLech, -20000);
  assert.equal(r.chenhLechCk, 0);
  assert.equal(r.tienCkKyVong, 80000);
});

test('tinhChotCa: khong gui so thuc te thi coi nhu khop ky vong', () => {
  const r = caLam.tinhChotCa({ tienDauCa: 500000, tienMatHeThong: 0, tienCkHeThong: 0 });
  assert.equal(r.tienMatThucTe, 500000);
  assert.equal(r.tienChenhLech, 0);
});

test('tinhChotCa: du tien thi chenh lech duong; chuyen khoan tinh rieng', () => {
  const r = caLam.tinhChotCa({
    tienDauCa: 0, tienMatHeThong: 100000, tienCkHeThong: 50000,
    tienMatThucTe: 105000, tienCkThucTe: 45000,
  });
  assert.equal(r.tienChenhLech, 5000);
  assert.equal(r.chenhLechCk, -5000);
});

test('docTien: chi nhan so nguyen >= 0, khong nhan chuoi/thap phan/am', () => {
  assert.equal(caLam.docTien(0, 'x'), 0);
  assert.equal(caLam.docTien(15000, 'x'), 15000);
  assert.equal(caLam.docTien(undefined, 'x'), null);
  for (const x of [-1, 1.5, '100', NaN, Infinity, 1e15]) {
    assert.throws(() => caLam.docTien(x, 'x'), { code: 'VALIDATION' }, String(x));
  }
  assert.throws(() => caLam.docTien(undefined, 'x', { batBuoc: true }), { code: 'VALIDATION' });
});

test('dinhDangCa: ca dang mo chua co so thuc te, ca da dong lay anh chup luc chot', () => {
  const goc = {
    id: 1, chi_nhanh_id: 1, chi_nhanh_ten: 'CN1', nguoi_dung_id: 2, nhan_vien_ten: 'A',
    tien_dau_ca: 1000000, mo_luc: 't', dong_luc: null, trang_thai: 'DANG_MO', ghi_chu: null,
    doanh_thu_ca: null, tien_mat_ky_vong: null, tien_mat_thuc_te: null, tien_ck_thuc_te: null, tien_chenh_lech: null,
    doanh_thu_he_thong: 150000, tien_mat_he_thong: 100000, tien_ck_he_thong: 50000,
    so_don_hoan_tat: 2, so_don_huy: 1, so_don_dang_xu_ly: 0, tong_tien_giam: 0,
  };
  const mo = caLam.dinhDangCa(goc);
  assert.equal(mo.tien_mat_ky_vong, 1100000);
  assert.equal(mo.doanh_thu_ca, 150000);
  assert.equal(mo.tien_mat_thuc_te, null);
  assert.equal(mo.tien_chenh_lech, null);

  const dong = caLam.dinhDangCa({
    ...goc, trang_thai: 'DA_DONG', dong_luc: 't2',
    doanh_thu_ca: 150000, tien_mat_ky_vong: 1100000, tien_mat_thuc_te: 1090000,
    tien_ck_thuc_te: 50000, tien_chenh_lech: -10000,
  });
  assert.equal(dong.tien_chenh_lech, -10000);
  assert.equal(dong.tien_mat_thuc_te, 1090000);
  assert.equal(dong.chenh_lech_ck, 0);
});

// ---------------------------------------------------------------------------
// Khuyen mai
// ---------------------------------------------------------------------------
const MA_HOP_LE = {
  ma: ' tet2027 ', loai_giam: 'PHAN_TRAM', gia_tri: 15, don_toi_thieu: 50000, giam_toi_da: 30000,
  tu_ngay: '2026-12-20', den_ngay: '2026-12-31', so_luot_toi_da: 100,
};

test('chuanHoaMaGiamGia: chuan hoa ma thanh chu hoa va dien gia tri mac dinh', () => {
  const d = voucher.chuanHoaMaGiamGia(MA_HOP_LE);
  assert.equal(d.ma, 'TET2027');
  assert.equal(d.chi_nhanh_id, null);
  assert.equal(d.dang_bat, true);
  const st = voucher.chuanHoaMaGiamGia({ ...MA_HOP_LE, loai_giam: 'SO_TIEN', gia_tri: 20000 });
  assert.equal(st.giam_toi_da, null, 'giam_toi_da chi co nghia voi PHAN_TRAM');
});

test('chuanHoaMaGiamGia: tu choi du lieu sai', () => {
  const sai = [
    { ma: 'ab' }, { ma: 'co dau cach' }, { ma: 'A'.repeat(21) },
    { loai_giam: 'KHAC' },
    { gia_tri: 0 }, { gia_tri: -5 }, { gia_tri: 101 }, { gia_tri: '10' }, { gia_tri: 1.5 },
    { don_toi_thieu: -1 }, { giam_toi_da: 0 },
    { tu_ngay: '2026-02-31' }, { den_ngay: '20/12/2026' }, { den_ngay: '2026-12-01' },
    { so_luot_toi_da: 0 }, { so_luot_toi_da: 2.5 }, { so_luot_toi_da: 1e9 },
    { chi_nhanh_id: 'abc' }, { chi_nhanh_id: 0 }, { dang_bat: 'true' },
  ];
  for (const thayDoi of sai) {
    assert.throws(() => voucher.chuanHoaMaGiamGia({ ...MA_HOP_LE, ...thayDoi }), { code: 'VALIDATION' }, JSON.stringify(thayDoi));
  }
  assert.throws(() => voucher.chuanHoaMaGiamGia(null), { code: 'VALIDATION' });
});

test('chuanHoaMaGiamGia: SO_TIEN co the lon hon 100', () => {
  assert.equal(voucher.chuanHoaMaGiamGia({ ...MA_HOP_LE, loai_giam: 'SO_TIEN', gia_tri: 20000 }).gia_tri, 20000);
});

test('trangThaiHienThi: thu tu uu tien TAT > chua bat dau > het han > het luot', () => {
  const bayGio = new Date('2026-12-15T05:00:00Z');
  const co = (o) => ({
    dang_bat: true, tu_luc: '2026-12-01T00:00:00Z', den_luc: '2026-12-31T00:00:00Z',
    so_luot_toi_da: 10, da_dung: 3, ...o,
  });
  assert.equal(voucher.trangThaiHienThi(co({}), bayGio), 'DANG_BAT');
  assert.equal(voucher.trangThaiHienThi(co({ dang_bat: false }), bayGio), 'TAT');
  assert.equal(voucher.trangThaiHienThi(co({ tu_luc: '2026-12-20T00:00:00Z' }), bayGio), 'CHUA_BAT_DAU');
  assert.equal(voucher.trangThaiHienThi(co({ den_luc: '2026-12-10T00:00:00Z' }), bayGio), 'HET_HAN');
  assert.equal(voucher.trangThaiHienThi(co({ da_dung: 10 }), bayGio), 'HET_LUOT');
  assert.equal(voucher.trangThaiHienThi(co({ dang_bat: false, den_luc: '2026-12-10T00:00:00Z' }), bayGio), 'TAT');
});

// ---------------------------------------------------------------------------
// Nhan vien / chi nhanh (ham thuan)
// ---------------------------------------------------------------------------
test('docVaiTroVaChiNhanh: khop CHECK cua bang nguoi_dung', () => {
  assert.deepEqual(staff.docVaiTroVaChiNhanh('QUAN_LY', 2), { vaiTro: 'QUAN_LY', chiNhanhId: 2 });
  assert.deepEqual(staff.docVaiTroVaChiNhanh('CHU_CHUOI', null), { vaiTro: 'CHU_CHUOI', chiNhanhId: null });
  assert.throws(() => staff.docVaiTroVaChiNhanh('QUAN_LY', null), { code: 'VALIDATION' });
  assert.throws(() => staff.docVaiTroVaChiNhanh('CHU_CHUOI', 1), { code: 'VALIDATION' });
  assert.throws(() => staff.docVaiTroVaChiNhanh('KHACH', null), { code: 'VALIDATION' });
  assert.throws(() => staff.docVaiTroVaChiNhanh('QUAN_LY', '3'), { code: 'VALIDATION' });
});

test('docVaiTroVaChiNhanh: PHUC_VU va PHA_CHE bat buoc thuoc chi nhanh', () => {
  assert.deepEqual(staff.docVaiTroVaChiNhanh('PHUC_VU', 1), { vaiTro: 'PHUC_VU', chiNhanhId: 1 });
  assert.deepEqual(staff.docVaiTroVaChiNhanh('PHA_CHE', 3), { vaiTro: 'PHA_CHE', chiNhanhId: 3 });
  assert.throws(() => staff.docVaiTroVaChiNhanh('PHUC_VU', null), { code: 'VALIDATION', message: /Phuc vu phai thuoc/ });
  assert.throws(() => staff.docVaiTroVaChiNhanh('PHA_CHE', undefined), { code: 'VALIDATION', message: /Pha che phai thuoc/ });
  assert.throws(() => staff.docVaiTroVaChiNhanh('PHA_CHE', '1'), { code: 'VALIDATION' });
  assert.throws(() => staff.docVaiTroVaChiNhanh('NHAN_VIEN', 1), { code: 'VALIDATION' });
});

test('docMatKhau: 6 den 72 byte; taoMatKhauTam: 8 ky tu va khac nhau moi lan', () => {
  assert.equal(staff.docMatKhau('abcdef'), 'abcdef');
  assert.throws(() => staff.docMatKhau('abc'), { code: 'VALIDATION' });
  assert.throws(() => staff.docMatKhau(123456), { code: 'VALIDATION' });
  assert.throws(() => staff.docMatKhau('a'.repeat(73)), { code: 'VALIDATION' });
  const a = staff.taoMatKhauTam();
  const b = staff.taoMatKhauTam();
  assert.match(a, /^[A-Za-z2-9]{8}$/);
  assert.notEqual(a, b);
  assert.doesNotMatch(a, /[0OIl1]/);
});

test('chuanHoaChiNhanh: gio HH:MM, dong sau mo, sdt dung dinh dang', () => {
  const ok = { ten: 'CN', dia_chi: 'a', quan: 'Q1', sdt: '02838221234', gio_mo: '07:00', gio_dong: '22:00' };
  assert.equal(branch.chuanHoaChiNhanh(ok).gio_dong, '22:00');
  assert.equal(branch.chuanHoaChiNhanh({ ...ok, sdt: '' }).sdt, null);
  for (const thayDoi of [{ ten: ' ' }, { gio_mo: '7:00' }, { gio_dong: '25:00' }, { gio_dong: '06:00' }, { sdt: '123' }, { dang_hoat_dong: 'yes' }]) {
    assert.throws(() => branch.chuanHoaChiNhanh({ ...ok, ...thayDoi }), { code: 'VALIDATION' }, JSON.stringify(thayDoi));
  }
});

// ---------------------------------------------------------------------------
// HTTP: phan quyen + validation (khong cham DB)
// ---------------------------------------------------------------------------
test('API admin: khong token -> 401', async () => {
  for (const [m, p] of [
    ['GET', '/api/nguoi-dung'], ['GET', '/api/chi-nhanh'], ['GET', '/api/ma-giam-gia'],
    ['GET', '/api/ca-lam/hien-tai'], ['GET', '/api/bao-cao/tong-quan'], ['DELETE', '/api/ban/1'],
  ]) {
    const r = await goi(m, p);
    assert.equal(r.status, 401, `${m} ${p}`);
  }
});

test('API admin: KHACH bi 403 o moi endpoint quan tri', async () => {
  for (const [m, p] of [
    ['GET', '/api/nguoi-dung'], ['POST', '/api/nguoi-dung'], ['GET', '/api/chi-nhanh'],
    ['GET', '/api/ma-giam-gia'], ['POST', '/api/ma-giam-gia'], ['DELETE', '/api/ma-giam-gia/1'],
    ['GET', '/api/ca-lam'], ['POST', '/api/ca-lam/mo'], ['PATCH', '/api/ca-lam/1/chot'],
    ['GET', '/api/bao-cao/tong-quan'], ['DELETE', '/api/ban/1'],
  ]) {
    const r = await goi(m, p, KHACH, {});
    assert.equal(r.status, 403, `${m} ${p}`);
    assert.equal(r.body.error.code, 'FORBIDDEN');
  }
});

test('API admin: QUAN_LY khong duoc quan ly nhan vien, chi nhanh, ma giam gia (chi xem)', async () => {
  for (const [m, p] of [
    ['GET', '/api/nguoi-dung'], ['POST', '/api/nguoi-dung'], ['PATCH', '/api/nguoi-dung/3'],
    ['PATCH', '/api/nguoi-dung/3/khoa'], ['POST', '/api/nguoi-dung/3/dat-lai-mat-khau'],
    ['PUT', '/api/chi-nhanh/1'],
    ['POST', '/api/ma-giam-gia'], ['PUT', '/api/ma-giam-gia/1'],
    ['PATCH', '/api/ma-giam-gia/1/bat-tat'], ['DELETE', '/api/ma-giam-gia/1'],
  ]) {
    const r = await goi(m, p, QL, {});
    assert.equal(r.status, 403, `${m} ${p}`);
  }
});

test('API admin: PHUC_VU va PHA_CHE khong vao duoc nhan vien, bao cao, ca, voucher, thuc don, ban', async () => {
  for (const u of [PV, PC]) {
    for (const [m, p] of [
      ['GET', '/api/nguoi-dung'], ['POST', '/api/nguoi-dung'], ['PATCH', '/api/nguoi-dung/3/khoa'],
      ['PUT', '/api/chi-nhanh/1'],
      ['GET', '/api/bao-cao/tong-quan'], ['GET', '/api/bao-cao/doanh-thu?tu=2026-12-01&den=2026-12-02'],
      ['GET', '/api/ca-lam/hien-tai'], ['GET', '/api/ca-lam'], ['POST', '/api/ca-lam/mo'], ['PATCH', '/api/ca-lam/1/chot'],
      ['GET', '/api/ma-giam-gia'], ['POST', '/api/ma-giam-gia'],
      ['POST', '/api/mon'], ['PUT', '/api/mon/1'], ['PUT', '/api/mon/1/chi-nhanh/1'],
      ['GET', '/api/chi-nhanh/1/ban'], ['POST', '/api/chi-nhanh/1/ban'], ['DELETE', '/api/ban/1'],
    ]) {
      const r = await goi(m, p, u, {});
      assert.equal(r.status, 403, `vai tro ${NGUOI_DUNG[u].vai_tro}: ${m} ${p} -> ${r.status}`);
      assert.equal(r.body.error.code, 'FORBIDDEN');
    }
  }
});

test('API admin: PHUC_VU/PHA_CHE qua duoc tang route doi trang thai (id sai -> 400, khong phai 403)', async () => {
  // Phan quyen theo don va chi nhanh nam trong orderState (da co test rieng); o day chi kiem tra route.
  // Du lieu sai bi chan 400 truoc khi cham DB.
  for (const u of [PV, PC]) {
    const r = await goi('PATCH', '/api/don-hang/abc/trang-thai', u, { trang_thai: 'DANG_PHA' });
    assert.equal(r.status, 400, `${NGUOI_DUNG[u].vai_tro}`);
  }
});

test('API doi mat khau: can dang nhap, du lieu sai bi chan 400 truoc khi cham DB', async () => {
  const khongToken = await goi('POST', '/api/auth/doi-mat-khau', null, { mat_khau_cu: '123456', mat_khau_moi: 'abcdef' });
  assert.equal(khongToken.status, 401);
  for (const u of [CHU, QL, PV, PC, KHACH]) {
    for (const body of [
      {},
      { mat_khau_cu: '', mat_khau_moi: 'abcdef' },
      { mat_khau_cu: '123456' },
      { mat_khau_cu: '123456', mat_khau_moi: '12345' },
      { mat_khau_cu: '123456', mat_khau_moi: 'a'.repeat(73) },
      { mat_khau_cu: '123456', mat_khau_moi: 123456 },
      { mat_khau_cu: '123456', mat_khau_moi: '123456' },
    ]) {
      const r = await goi('POST', '/api/auth/doi-mat-khau', u, body);
      assert.equal(r.status, 400, JSON.stringify(body));
      assert.equal(r.body.error.code, 'VALIDATION');
    }
  }
});

test('API bao het hang: 4 vai tro nhan vien qua phan quyen, khach bi chan, chi nhanh khac bi chan', async () => {
  const dich = '/api/mon/1/chi-nhanh/1/het-hang';
  assert.equal((await goi('PATCH', dich, null, { het_hang: true })).status, 401);
  assert.equal((await goi('PATCH', dich, KHACH, { het_hang: true })).status, 403);
  // Dung chi nhanh cua minh nhung body sai -> 400 (da qua phan quyen, chua cham DB)
  for (const u of [QL, PV, PC, CHU]) {
    const r = await goi('PATCH', dich, u, { het_hang: 'co' });
    assert.equal(r.status, 400, `vai tro ${NGUOI_DUNG[u].vai_tro}`);
  }
  // Chi nhanh khac chi nhanh cua minh -> 403
  for (const u of [QL, PV, PC]) {
    const r = await goi('PATCH', '/api/mon/1/chi-nhanh/2/het-hang', u, { het_hang: true });
    assert.equal(r.status, 403, `vai tro ${NGUOI_DUNG[u].vai_tro}`);
  }
});

test('API admin: khach khong vao duoc danh sach don hang cua nhan vien', async () => {
  const r = await goi('GET', '/api/don-hang', KHACH);
  assert.equal(r.status, 403);
});

test('API admin: CHU_CHUOI khong duoc mo/chot ca (chi quan ly)', async () => {
  assert.equal((await goi('POST', '/api/ca-lam/mo', CHU, { tien_dau_ca: 1 })).status, 403);
  assert.equal((await goi('PATCH', '/api/ca-lam/1/chot', CHU, {})).status, 403);
});

test('API admin: du lieu sai bi chan 400 truoc khi cham DB', async () => {
  const cases = [
    ['POST', '/api/ma-giam-gia', CHU, { ma: 'x' }],
    ['POST', '/api/ma-giam-gia', CHU, { ...MA_HOP_LE, gia_tri: 500 }],
    ['PUT', '/api/ma-giam-gia/abc', CHU, MA_HOP_LE],
    ['PATCH', '/api/ma-giam-gia/1/bat-tat', CHU, { dang_bat: 'co' }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: '', sdt: '0900000099', mat_khau: '123456', vai_tro: 'QUAN_LY', chi_nhanh_id: 1 }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: 'A', sdt: '123', mat_khau: '123456', vai_tro: 'QUAN_LY', chi_nhanh_id: 1 }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: 'A', sdt: '0900000099', mat_khau: '123', vai_tro: 'QUAN_LY', chi_nhanh_id: 1 }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: 'A', sdt: '0900000099', mat_khau: '123456', vai_tro: 'QUAN_LY' }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: 'A', sdt: '0900000099', mat_khau: '123456', vai_tro: 'PHUC_VU' }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: 'A', sdt: '0900000099', mat_khau: '123456', vai_tro: 'PHA_CHE' }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: 'A', sdt: '0900000099', mat_khau: '123456', vai_tro: 'PHA_CHE', chi_nhanh_id: '1' }],
    ['POST', '/api/nguoi-dung', CHU, { ho_ten: 'A', sdt: '0900000099', mat_khau: '123456', vai_tro: 'THU_NGAN', chi_nhanh_id: 1 }],
    ['GET', '/api/nguoi-dung?vai_tro=KHACH', CHU],
    ['GET', '/api/nguoi-dung?vai_tro=THU_NGAN', CHU],
    ['PATCH', '/api/nguoi-dung/3/khoa', CHU, { bi_khoa: 'yes' }],
    ['PUT', '/api/chi-nhanh/1', CHU, { ten: 'X' }],
    ['POST', '/api/ca-lam/mo', QL, {}],
    ['POST', '/api/ca-lam/mo', QL, { tien_dau_ca: -5 }],
    ['POST', '/api/ca-lam/mo', QL, { tien_dau_ca: '500000' }],
    ['PATCH', '/api/ca-lam/1/chot', QL, { tien_mat_thuc_te: -1 }],
    ['PATCH', '/api/ca-lam/1/chot', QL, { tien_ck_thuc_te: 'abc' }],
    ['PATCH', '/api/ca-lam/abc/chot', QL, {}],
    ['GET', '/api/ca-lam/hien-tai', CHU],
    ['GET', '/api/ca-lam/hien-tai?chi_nhanh_id=abc', CHU],
    ['GET', '/api/ca-lam?tu=hom-qua', CHU],
    ['GET', '/api/ca-lam?trang_thai=KHAC', CHU],
    ['GET', '/api/ca-lam?limit=9999', CHU],
    ['GET', '/api/bao-cao/doanh-thu?tu=2026-02-31&den=2026-03-01', CHU],
    ['GET', '/api/bao-cao/doanh-thu?tu=2025-01-01&den=2026-12-31', CHU],
    ['GET', '/api/bao-cao/top-mon?tu=2026-12-05&den=2026-12-01', CHU],
  ];
  for (const [m, p, u, body] of cases) {
    const r = await goi(m, p, u, body);
    assert.equal(r.status, 400, `${m} ${p} ${JSON.stringify(body)} -> ${r.status} ${JSON.stringify(r.body)}`);
    assert.equal(r.body.error.code, 'VALIDATION');
  }
});

test('API admin: QUAN_LY xem chi nhanh khac -> 403 (hien-tai, bao cao, ca-lam)', async () => {
  for (const p of [
    '/api/ca-lam/hien-tai?chi_nhanh_id=2',
    '/api/ca-lam?chi_nhanh_id=2',
    '/api/bao-cao/tong-quan?chi_nhanh_id=2',
    '/api/bao-cao/doanh-thu?tu=2026-12-01&den=2026-12-02&chi_nhanh_id=2',
  ]) {
    const r = await goi('GET', p, QL);
    assert.equal(r.status, 403, p);
  }
});
