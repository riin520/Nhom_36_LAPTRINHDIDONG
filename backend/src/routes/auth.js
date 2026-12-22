const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { xacThuc } = require('../middleware/auth');
const c = require('../controllers/authController');

router.post('/dang-ky', asyncHandler(c.dangKy));
router.post('/dang-nhap', asyncHandler(c.dangNhap));
router.get('/toi', xacThuc, asyncHandler(c.toi));

const routeDoiMatKhau = express.Router();
const docJson = express.json();

routeDoiMatKhau.post('/doi-mat-khau', xacThuc, (req, res, next) => {
  docJson(req, res, err => {
    if (err) return next(new AppError(err.status || 400, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ'));
    next();
  });
}, asyncHandler(c.doiMatKhau), (err, req, res, next) => {
  next(err instanceof AppError ? err : new AppError(500, 'INTERNAL', 'Lỗi hệ thống'));
});

module.exports = router;
module.exports.routeDoiMatKhau = routeDoiMatKhau;
