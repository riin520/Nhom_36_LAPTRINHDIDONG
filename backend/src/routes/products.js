const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { xacThuc, choPhep } = require('../middleware/auth');
const c = require('../controllers/productController');

// Nhom san pham
const A = ['QUAN_LY', 'CHU_CHUOI'];
const C = ['CHU_CHUOI'];

router.get('/nhom-mon', xacThuc, asyncHandler(c.nhomMonCrud));
router.post('/nhom-mon', xacThuc, choPhep(...A), asyncHandler(c.nhomMonCrud));
router.put('/nhom-mon/:id', xacThuc, choPhep(...A), asyncHandler(c.nhomMonCrud));
router.delete('/nhom-mon/:id', xacThuc, choPhep(...C), asyncHandler(c.nhomMonCrud));

// Mon co so
router.get('/mon', xacThuc, asyncHandler(c.monGet));
router.post('/mon', xacThuc, choPhep(...A), asyncHandler(c.monPost));
router.put('/mon/:id', xacThuc, choPhep(...A), asyncHandler(c.monPut));
router.put('/mon/:id/chi-nhanh/:cnid', xacThuc, choPhep(...A), asyncHandler(c.monPutChiNhanh));
// Bao het hang: nhan vien quay (phuc vu, pha che) cung duoc, chi trong chi nhanh cua minh.
router.patch('/mon/:id/chi-nhanh/:cnid/het-hang', xacThuc, choPhep(...A, 'PHUC_VU', 'PHA_CHE'), asyncHandler(c.monPatchHetHang));
router.put('/mon/:id/tuy-chon', xacThuc, choPhep(...A), asyncHandler(c.monPutTuyChon));
router.put('/mon/:id/topping', xacThuc, choPhep(...A), asyncHandler(c.monPutTopping));
router.delete('/mon/:id', xacThuc, choPhep(...C), asyncHandler(c.monDelete));

// Tu chon, topping
router.get('/nhom-tuy-chon', xacThuc, asyncHandler(c.nhomTuyChonGet));
router.post('/nhom-tuy-chon', xacThuc, choPhep(...A), asyncHandler(c.nhomTuyChonPost));
router.put('/nhom-tuy-chon/:id', xacThuc, choPhep(...A), asyncHandler(c.nhomTuyChonPut));

router.get('/tuy-chon', xacThuc, asyncHandler(c.tuyChonGet));
router.post('/tuy-chon', xacThuc, choPhep(...A), asyncHandler(c.tuyChonPost));
router.put('/tuy-chon/:id', xacThuc, choPhep(...A), asyncHandler(c.tuyChonPut));

router.get('/topping', xacThuc, asyncHandler(c.toppingGet));
router.post('/topping', xacThuc, choPhep(...A), asyncHandler(c.toppingPost));
router.put('/topping/:id', xacThuc, choPhep(...A), asyncHandler(c.toppingPut));

module.exports = router;
