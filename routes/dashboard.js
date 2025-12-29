const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { xacThucNguoiDung, chiAdmin, adminHoacNhanVien } = require('../middleware/xacThuc');

// Trang chủ
router.get('/', dashboardController.trangChu);

// Dashboard Admin - Single Page Application
router.get('/admin/dashboard', xacThucNguoiDung, chiAdmin, (req, res) => {
    res.render('admin/index', {
        title: 'Admin - Quản lý Salon',
        nguoiDung: req.session.nguoiDung
    });
});

// Dashboard Nhân viên
router.get('/nhan-vien/dashboard', xacThucNguoiDung, adminHoacNhanVien, dashboardController.dashboardNhanVien);

module.exports = router;

