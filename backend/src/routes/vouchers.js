const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const c = require('../controllers/voucherController');

router.post('/kiem-tra', asyncHandler(c.kiemTra));

module.exports = router;
