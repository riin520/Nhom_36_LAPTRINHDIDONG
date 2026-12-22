const express = require('express');
const router = express.Router();
const branchWrites = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/productController');

// Nhom san pham
const A = ['QUAN_LY', 'CHU_CHUOI'];
const C = ['CHU_CHUOI'];

// Các route ghi thực đơn xác thực trước parser cục bộ để chuẩn hóa lỗi body.
const docJson = express.json();
const STATUS_LOI_JSON = {
  'entity.parse.failed': 400,
  'request.aborted': 400,
  'request.size.invalid': 400,
  'entity.too.large': 413,
  'charset.unsupported': 415,
  'encoding.unsupported': 415,
};

function chuanHoaLoiJsonCauHinh(err) {
  if (err instanceof AppError) return err;
  if (Object.hasOwn(STATUS_LOI_JSON, err.type)) {
    return new AppError(STATUS_LOI_JSON[err.type], 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ');
  }
  return new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
}

function docJsonCauHinh(req, res, next) {
  docJson(req, res, (err) => {
    // Giữ lỗi gốc của parser ngoài error handler chung, nơi lỗi có thể được ghi log.
    next(err ? chuanHoaLoiJsonCauHinh(err) : undefined);
  });
}

branchWrites.put('/mon/:id/gia-chi-nhanh', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.monPutGiaHangLoat));
branchWrites.put('/mon/:id/chi-nhanh/:cnid', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.monPutChiNhanh));
branchWrites.patch('/mon/:id/chi-nhanh/:cnid/het-hang', xacThuc, choPhep(...A), docJsonCauHinh, asyncHandler(c.monPatchHetHang));

router.get('/nhom-mon', xacThuc, choPhep(...A), asyncHandler(c.nhomMonCrud));
router.post('/nhom-mon', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.nhomMonCrud));
router.put('/nhom-mon/:id', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.nhomMonCrud));
router.delete('/nhom-mon/:id', xacThuc, choPhep(...C), asyncHandler(c.nhomMonCrud));

// Mon co so
router.get('/mon', xacThuc, choPhep(...A), asyncHandler(c.monGet));
router.post('/mon', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.monPost));
router.put('/mon/:id', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.monPut));
router.put('/mon/:id/tuy-chon', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.monPutTuyChon));
router.put('/mon/:id/topping', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.monPutTopping));
router.delete('/mon/:id', xacThuc, choPhep(...C), asyncHandler(c.monDelete));

// Tu chon, topping
router.get('/nhom-tuy-chon', xacThuc, choPhep(...A), asyncHandler(c.nhomTuyChonGet));
router.post('/nhom-tuy-chon', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.nhomTuyChonPost));
router.put('/nhom-tuy-chon/:id', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.nhomTuyChonPut));

router.get('/tuy-chon', xacThuc, choPhep(...A), asyncHandler(c.tuyChonGet));
router.post('/tuy-chon', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.tuyChonPost));
router.put('/tuy-chon/:id', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.tuyChonPut));

router.get('/topping', xacThuc, choPhep(...A), asyncHandler(c.toppingGet));
router.post('/topping', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.toppingPost));
router.put('/topping/:id', xacThuc, choPhep(...C), docJsonCauHinh, asyncHandler(c.toppingPut));

module.exports = router;
module.exports.branchWrites = branchWrites;
module.exports.chuanHoaLoiJsonCauHinh = chuanHoaLoiJsonCauHinh;
