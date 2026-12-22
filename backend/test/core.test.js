const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'chuoi_bi_mat_kiem_thu_toi_thieu_32_ky_tu_nhom36';
delete process.env.JWT_EXPIRES_IN;

const AppError = require('../src/utils/AppError');
const asyncHandler = require('../src/utils/asyncHandler');
const { errorHandler } = require('../src/middleware/errorHandler');
const { kiemTraChiNhanh, kyToken } = require('../src/middleware/auth');
const { lamTronNghin } = require('../src/services/pricingService');
const jwt = require('jsonwebtoken');

function taoRes() {
  return {
    statusCode: 200,
    body: null,
    headersSent: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function chayErrorHandler(err) {
  const res = taoRes();
  const loiGoc = console.error;
  console.error = () => {};
  try {
    errorHandler(err, {}, res, () => {});
  } finally {
    console.error = loiGoc;
  }
  return res;
}

test('AppError giu status, code, message', () => {
  const err = new AppError(409, 'CHUA_MO_CA', 'Chua mo ca');
  assert.equal(err.status, 409);
  assert.equal(err.code, 'CHUA_MO_CA');
  assert.equal(err.message, 'Chua mo ca');
  assert.equal(err.laAppError, true);
});

test('asyncHandler chuyen loi bi reject sang next', async () => {
  const loi = new Error('boom');
  const handler = asyncHandler(async () => {
    throw loi;
  });

  await new Promise((resolve) => {
    handler({}, {}, (err) => {
      assert.equal(err, loi);
      resolve();
    });
  });
});

test('errorHandler tra dung dinh dang {error:{code,message}}', () => {
  const res = chayErrorHandler(new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này'));
  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.body, {
    error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này' },
  });
});

test('errorHandler map loi PostgreSQL', () => {
  const ca = [
    ['23505', 409],
    ['23503', 409],
    ['23514', 400],
    ['22P02', 400],
  ];
  for (const [maLoi, status] of ca) {
    const res = chayErrorHandler(Object.assign(new Error('pg'), { code: maLoi }));
    assert.equal(res.statusCode, status, `ma ${maLoi}`);
    assert.ok(res.body.error.code);
  }
});

test('errorHandler khong lo stack voi loi la', () => {
  const res = chayErrorHandler(new Error('bi mat ket noi'));
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, {
    error: { code: 'INTERNAL', message: 'Lỗi hệ thống' },
  });
  assert.equal(JSON.stringify(res.body).includes('bi mat ket noi'), false);
});

test('kiemTraChiNhanh: QUAN_LY bi chan khi khac chi nhanh', () => {
  const req = { nguoiDung: { vai_tro: 'QUAN_LY', chi_nhanh_id: 1 } };
  assert.equal(kiemTraChiNhanh(req, 1), true);
  assert.throws(
    () => kiemTraChiNhanh(req, 2),
    (err) => err.status === 403 && err.code === 'FORBIDDEN'
  );
});

test('kiemTraChiNhanh: CHU_CHUOI di qua moi chi nhanh', () => {
  const req = { nguoiDung: { vai_tro: 'CHU_CHUOI', chi_nhanh_id: null } };
  assert.equal(kiemTraChiNhanh(req, 99), true);
});

test('lamTronNghin lam tron xuong boi so 1.000d', () => {
  assert.equal(lamTronNghin(12345), 12000);
  assert.equal(lamTronNghin(999), 0);
  assert.equal(lamTronNghin(5000), 5000);
});

test('kyToken dung payload {sub, vai_tro, chi_nhanh_id} va han 12 gio', () => {
  const token = kyToken({ id: 7, vai_tro: 'QUAN_LY', chi_nhanh_id: 3 });
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(payload.sub, 7);
  assert.equal(payload.vai_tro, 'QUAN_LY');
  assert.equal(payload.chi_nhanh_id, 3);
  assert.equal(payload.exp - payload.iat, 12 * 60 * 60);
});
