const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc } = require('../middleware/auth');
const c = require('../controllers/authController');

router.post('/dang-ky', asyncHandler(c.dangKy));
router.post('/dang-nhap', asyncHandler(c.dangNhap));
router.get('/toi', xacThuc, asyncHandler(c.toi));
router.post('/doi-mat-khau', xacThuc, asyncHandler(c.doiMatKhau));

module.exports = router;
