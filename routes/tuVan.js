const express = require('express');
const router = express.Router();
const tuVanController = require('../controllers/tuVanController');

// Xử lý đặt lịch tư vấn (từ form hero section)
router.post('/dat-lich-tu-van', tuVanController.datLichTuVan);

module.exports = router;

