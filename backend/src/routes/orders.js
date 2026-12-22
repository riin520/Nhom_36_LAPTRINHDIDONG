const express = require('express');
const router = express.Router();
const routeDatMon = express.Router();
const routeHuyCongKhai = express.Router();
const routeTrangThai = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { xacThuc, xacThucTuyChon, choPhep } = require('../middleware/auth');
const c = require('../controllers/orderController');
const { docJsonDatMon } = require('../utils/orderInput');

routeDatMon.post('/tam-tinh', docJsonDatMon, asyncHandler(c.tamTinh));

function kiemHeaderDatDon(req, res, next) {
  const header = req.headers.authorization;
  if (header !== undefined && !/^Bearer +[^,\s]+$/.test(header)) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Phiên đăng nhập không hợp lệ'));
  }
  next();
}

const chiKhach = choPhep('KHACH');
function kiemVaiTroDatDon(req, res, next) {
  if (req.nguoiDung) return chiKhach(req, res, next);
  next();
}

routeDatMon.post('/', kiemHeaderDatDon, xacThucTuyChon, kiemVaiTroDatDon, docJsonDatMon, asyncHandler(c.taoDon));

// Tra cuu/huy don cho khach vang lai bang UUID khong doan duoc.
router.get('/ma-client/:maClient', asyncHandler(c.layTheoMaClient));
routeHuyCongKhai.post('/ma-client/:maClient/huy', docJsonDatMon, asyncHandler(c.huyTheoMaClient));

router.get(
  '/',
  xacThuc,
  choPhep('QUAN_LY', 'CHU_CHUOI'),
  asyncHandler(c.danhSach)
);

router.get('/:id', xacThuc, asyncHandler(c.layMot));
routeTrangThai.patch('/:id/trang-thai', xacThuc, docJsonDatMon, asyncHandler(c.doiTrangThai));

module.exports = router;
module.exports.routeDatMon = routeDatMon;
module.exports.routeHuyCongKhai = routeHuyCongKhai;
module.exports.routeTrangThai = routeTrangThai;
