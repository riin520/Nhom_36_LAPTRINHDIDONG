const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { xacThuc, choPhep } = require('../middleware/auth');
const { danhSach, tao, capNhat, datKhoa, datLaiMatKhau } = require('../controllers/employeeController');

const router = express.Router();
const docJson = express.json();
const quyenQuanTri = [xacThuc, choPhep('CHU_CHUOI')];
const STATUS_LOI_JSON = {
  'entity.parse.failed': 400,
  'request.aborted': 400,
  'request.size.invalid': 400,
  'entity.too.large': 413,
  'charset.unsupported': 415,
  'encoding.unsupported': 415,
};

function docJsonQuanTri(req, res, next) {
  docJson(req, res, (err) => {
    const status = err && STATUS_LOI_JSON[err.type];
    if (status) return next(new AppError(status, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ'));
    next(err);
  });
}

router.get('/', ...quyenQuanTri, asyncHandler(danhSach));
router.post('/', ...quyenQuanTri, docJsonQuanTri, asyncHandler(tao));
router.patch('/:id', ...quyenQuanTri, docJsonQuanTri, asyncHandler(capNhat));
router.patch('/:id/khoa', ...quyenQuanTri, docJsonQuanTri, asyncHandler(datKhoa));
router.post('/:id/dat-lai-mat-khau', ...quyenQuanTri, docJsonQuanTri, asyncHandler(datLaiMatKhau));

// Chỉ chuyển lỗi đã chuẩn hóa sang errorHandler vì logger chung có thể in lỗi gốc.
router.use((err, req, res, next) => {
  next(err instanceof AppError ? err : new AppError(500, 'INTERNAL', 'Lỗi hệ thống'));
});

module.exports = router;
