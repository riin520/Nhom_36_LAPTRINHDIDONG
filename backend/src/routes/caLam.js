const express = require('express');
const router = express.Router();
const routeMoCa = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { choPhep, xacThuc } = require('../middleware/auth');
const c = require('../controllers/caLamController');

const STATUS_LOI_JSON = {
  'entity.parse.failed': 400,
  'request.aborted': 400,
  'request.size.invalid': 400,
  'entity.too.large': 413,
  'charset.unsupported': 415,
  'encoding.unsupported': 415,
};

function chuanHoaLoiMoCa(err) {
  if (err instanceof AppError) return err;
  if (Object.hasOwn(STATUS_LOI_JSON, err.type)) {
    return new AppError(STATUS_LOI_JSON[err.type], 'VALIDATION', 'Dữ liệu yêu cầu không hợp lệ');
  }
  return new AppError(500, 'INTERNAL', 'Lỗi hệ thống');
}

routeMoCa.post('/mo', xacThuc, choPhep('QUAN_LY'), express.json(), asyncHandler(c.moCa),
  (err, req, res, next) => next(chuanHoaLoiMoCa(err)));
routeMoCa.patch('/:id/chot', xacThuc, choPhep('QUAN_LY'), express.json(), asyncHandler(c.chotCa),
  (err, req, res, next) => next(chuanHoaLoiMoCa(err)));

router.get('/hien-tai', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.hienTai));
router.get('/', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.layLichSu));

module.exports = router;
module.exports.routeMoCa = routeMoCa;
module.exports.chuanHoaLoiMoCa = chuanHoaLoiMoCa;
