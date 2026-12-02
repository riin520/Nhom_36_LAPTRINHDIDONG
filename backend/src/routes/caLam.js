const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { choPhep, xacThuc } = require('../middleware/auth');
const c = require('../controllers/caLamController');

router.get('/hien-tai', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.hienTai));
router.post('/mo', xacThuc, choPhep('QUAN_LY'), asyncHandler(c.moCa));
router.patch('/:id/chot', xacThuc, choPhep('QUAN_LY'), asyncHandler(c.chotCa));
router.get('/', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.layLichSu));

module.exports = router;
