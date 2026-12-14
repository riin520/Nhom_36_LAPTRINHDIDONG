const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const { danhSach } = require('../controllers/branchController');

const router = express.Router();

router.get('/', xacThuc, choPhep('CHU_CHUOI', 'QUAN_LY'), asyncHandler(danhSach));

module.exports = router;
