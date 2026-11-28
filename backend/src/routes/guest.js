const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/reviewController');

router.post('/danh-gia', xacThuc, choPhep('KHACH'), asyncHandler(c.danhGia));
router.get('/khach/toi/lich-su-don', xacThuc, choPhep('KHACH'), asyncHandler(c.lichSuDon));
router.get('/khach/toi/diem', xacThuc, choPhep('KHACH'), asyncHandler(c.diemCuaKhach));
router.get('/mon/:id/danh-gia', asyncHandler(c.layDiemTb));

module.exports = router;
