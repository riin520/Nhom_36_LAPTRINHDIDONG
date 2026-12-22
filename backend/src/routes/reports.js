const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/reportController');

router.use(xacThuc, choPhep('CHU_CHUOI', 'QUAN_LY'));

router.get('/doanh-thu', asyncHandler(c.doanhThu));
router.get('/top-mon', asyncHandler(c.topMon));
router.get('/gio-cao-diem', asyncHandler(c.gioCaoDiem));

router.get('/tong-quan', asyncHandler(c.tongQuan));

module.exports = router;
