const express = require('express');
const router = express.Router();
const khachHangController = require('../controllers/khachHangController');
const { xacThucNguoiDung } = require('../middleware/xacThuc');

// Trang "Tài khoản của tôi" - hỗ trợ tab parameter
router.get('/tai-khoan-cua-toi', xacThucNguoiDung, khachHangController.taiKhoanCuaToi);

// Cập nhật thông tin cá nhân
router.post('/tai-khoan-cua-toi/cap-nhat', xacThucNguoiDung, khachHangController.capNhatThongTin);

// Đổi mật khẩu
router.post('/tai-khoan-cua-toi/doi-mat-khau', xacThucNguoiDung, khachHangController.doiMatKhau);

module.exports = router;
