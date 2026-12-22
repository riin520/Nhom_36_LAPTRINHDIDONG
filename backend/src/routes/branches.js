const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const { danhSach, capNhat } = require('../controllers/branchController');

const router = express.Router();

router.get('/', xacThuc, choPhep('CHU_CHUOI', 'QUAN_LY'), asyncHandler(danhSach));

router.put('/:id', xacThuc, choPhep('CHU_CHUOI'), asyncHandler(capNhat));

module.exports = router;
