const express = require('express');
const router = express.Router();
const xacThucController = require('../controllers/xacThucController');

// Trang đăng nhập
router.get('/dang-nhap', xacThucController.hienThiDangNhap);
router.post('/dang-nhap', xacThucController.xuLyDangNhap);

// Trang đăng ký
router.get('/dang-ky', xacThucController.hienThiDangKy);
router.post('/dang-ky', xacThucController.xuLyDangKy);

// Đăng xuất
router.get('/dang-xuat', xacThucController.dangXuat);

module.exports = router;

