const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, xacThucTuyChon, choPhep } = require('../middleware/auth');
const c = require('../controllers/orderController');

router.post('/tam-tinh', asyncHandler(c.tamTinh));

// Tra cuu/huy don cho khach vang lai bang UUID khong doan duoc.
router.get('/ma-client/:maClient', asyncHandler(c.layTheoMaClient));
router.post('/ma-client/:maClient/huy', asyncHandler(c.huyTheoMaClient));

router.get(
  '/',
  xacThuc,
  choPhep('QUAN_LY', 'CHU_CHUOI', 'PHUC_VU', 'PHA_CHE'),
  asyncHandler(c.danhSach)
);

router.post('/', xacThucTuyChon, asyncHandler(c.taoDon));

router.get('/:id', xacThuc, asyncHandler(c.layMot));
router.patch('/:id/trang-thai', xacThuc, asyncHandler(c.doiTrangThai));

module.exports = router;
