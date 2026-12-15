const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/branchController');

router.get('/', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI', 'PHUC_VU', 'PHA_CHE'), asyncHandler(c.danhSach));
router.put('/:id', xacThuc, choPhep('CHU_CHUOI'), asyncHandler(c.capNhat));

module.exports = router;
