const express = require('express');
const router = express.Router();
const lichHenController = require('../controllers/lichHenController');
const { xacThucNguoiDung, adminHoacNhanVien } = require('../middleware/xacThuc');

// Chi tiết lịch hẹn
router.get('/lich-hen/:id', xacThucNguoiDung, lichHenController.chiTiet);

// Xác nhận lịch hẹn (Admin/Nhân viên)
router.post('/lich-hen/:id/xac-nhan', xacThucNguoiDung, adminHoacNhanVien, lichHenController.xacNhan);

// Hủy lịch hẹn
router.post('/lich-hen/:id/huy', xacThucNguoiDung, lichHenController.huy);

// Hoàn thành lịch hẹn (Admin/Nhân viên)
router.post('/lich-hen/:id/hoan-thanh', xacThucNguoiDung, adminHoacNhanVien, lichHenController.hoanThanh);

module.exports = router;

