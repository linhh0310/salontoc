const express = require('express');
const router = express.Router();
const stylistController = require('../controllers/stylistController');

// Danh sách stylist (public)
router.get('/stylist', stylistController.danhSach);

// Chi tiết stylist (public)
router.get('/stylist/:id', stylistController.chiTiet);

module.exports = router;

