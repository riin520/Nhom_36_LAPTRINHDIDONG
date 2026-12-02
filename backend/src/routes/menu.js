const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const c = require('../controllers/menuController');

router.get('/', asyncHandler(c.layMenu));

module.exports = router;
