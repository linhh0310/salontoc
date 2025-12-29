const express = require('express');
const router = express.Router();
const hoaDonController = require('../controllers/hoaDonController');
const { xacThucNguoiDung } = require('../middleware/xacThuc');

// Danh sách hóa đơn
router.get('/hoa-don', xacThucNguoiDung, hoaDonController.danhSach);

// Chi tiết hóa đơn
router.get('/hoa-don/:id', xacThucNguoiDung, hoaDonController.chiTiet);

// Tải PDF
router.get('/hoa-don/:id/pdf', xacThucNguoiDung, hoaDonController.taiPDF);

module.exports = router;

