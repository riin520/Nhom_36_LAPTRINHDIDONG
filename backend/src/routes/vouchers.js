const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/voucherController');

// Khach dung khi dat mon (khong can dang nhap).
router.post('/kiem-tra', asyncHandler(c.kiemTra));

// Admin: QUAN_LY chi xem, CHU_CHUOI day du.
router.get('/', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.danhSach));
router.get('/:id', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.chiTiet));
router.post('/', xacThuc, choPhep('CHU_CHUOI'), asyncHandler(c.tao));
router.put('/:id', xacThuc, choPhep('CHU_CHUOI'), asyncHandler(c.capNhat));
router.patch('/:id/bat-tat', xacThuc, choPhep('CHU_CHUOI'), asyncHandler(c.batTat));
router.delete('/:id', xacThuc, choPhep('CHU_CHUOI'), asyncHandler(c.xoa));

module.exports = router;
