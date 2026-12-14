const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/productBoardController');
const { docJsonDatMon } = require('../utils/orderInput');

router.get('/chi-nhanh/:id/ban', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.chiNhanhBan));
router.get('/ban/:maQr', asyncHandler(c.banQrGet));
router.post('/chi-nhanh/:id/ban', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), docJsonDatMon, asyncHandler(c.chiNhanhBan));
router.patch('/ban/:id', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), docJsonDatMon, asyncHandler(c.banPatch));
router.post('/ban/:id/doi-qr', xacThuc, choPhep('QUAN_LY', 'CHU_CHUOI'), asyncHandler(c.banDoiQr));

module.exports = router;
