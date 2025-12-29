const express = require('express');
const router = express.Router();
const taiKhoanController = require('../controllers/taiKhoanController');
const { xacThucNguoiDung } = require('../middleware/xacThuc');

// Trang "Tài khoản của tôi"
router.get('/tai-khoan', xacThucNguoiDung, taiKhoanController.index);

// Cập nhật thông tin cá nhân
router.post('/tai-khoan/cap-nhat', xacThucNguoiDung, taiKhoanController.capNhatThongTin);

module.exports = router;

