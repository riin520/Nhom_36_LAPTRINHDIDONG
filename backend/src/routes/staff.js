const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/staffController');

// Chi CHU_CHUOI duoc quan ly nhan vien.
router.use(xacThuc, choPhep('CHU_CHUOI'));

router.get('/', asyncHandler(c.danhSach));
router.post('/', asyncHandler(c.tao));
router.get('/:id', asyncHandler(c.chiTiet));
router.patch('/:id', asyncHandler(c.capNhat));
router.patch('/:id/khoa', asyncHandler(c.khoa));
router.post('/:id/dat-lai-mat-khau', asyncHandler(c.datLaiMatKhau));

module.exports = router;
