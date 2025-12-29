const express = require('express');
const router = express.Router();
const gioHangController = require('../controllers/gioHangController');
const { xacThucNguoiDung } = require('../middleware/xacThuc');

// Xem giỏ hàng
router.get('/gio-hang', xacThucNguoiDung, gioHangController.hienThiGioHang);

// Thêm vào giỏ hàng (AJAX)
router.post('/gio-hang/them', xacThucNguoiDung, gioHangController.themVaoGioHang);

// Cập nhật số lượng (AJAX)
router.post('/gio-hang/cap-nhat', xacThucNguoiDung, gioHangController.capNhatSoLuong);

// Xóa sản phẩm (AJAX)
router.post('/gio-hang/xoa', xacThucNguoiDung, gioHangController.xoaKhoiGioHang);

// Xóa toàn bộ giỏ hàng
router.post('/gio-hang/xoa-tat-ca', xacThucNguoiDung, gioHangController.xoaTatCa);

// Đặt hàng
router.post('/gio-hang/dat-hang', xacThucNguoiDung, gioHangController.datHang);

module.exports = router;

