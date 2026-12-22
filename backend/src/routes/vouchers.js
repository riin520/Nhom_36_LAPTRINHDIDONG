const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/voucherController');
const quanTri = require('../controllers/voucherAdminController');
const { docJsonDatMon } = require('../utils/orderInput');

const docJson = express.json();
router.post('/kiem-tra', docJsonDatMon, asyncHandler(c.kiemTra));

function docJsonQuanTri(req, res, next) {
  docJson(req, res, (err) => {
    if (err?.type === 'entity.parse.failed') {
      return next(new AppError(400, 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ'));
    }
    next(err);
  });
}

const quyenQuanTri = [xacThuc, choPhep('CHU_CHUOI')];
router.get('/', xacThuc, choPhep('CHU_CHUOI', 'QUAN_LY'), asyncHandler(quanTri.danhSach));
router.post('/', ...quyenQuanTri, docJsonQuanTri, asyncHandler(quanTri.tao));
router.put('/:id', ...quyenQuanTri, docJsonQuanTri, asyncHandler(quanTri.capNhat));
router.patch('/:id/bat-tat', ...quyenQuanTri, docJsonQuanTri, asyncHandler(quanTri.batTat));

module.exports = router;
