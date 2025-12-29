const express = require('express');
const router = express.Router();
const donHangController = require('../controllers/donHangController');
const { xacThucNguoiDung, adminHoacNhanVien } = require('../middleware/xacThuc');

// Danh sách đơn hàng
router.get('/don-hang', xacThucNguoiDung, donHangController.layDanhSach);

// Chi tiết đơn hàng
router.get('/don-hang/:id', xacThucNguoiDung, donHangController.chiTiet);

// Tạo đơn hàng (Admin/Nhân viên)
router.get('/don-hang/tao', xacThucNguoiDung, adminHoacNhanVien, donHangController.formTao);
router.post('/don-hang/tao', xacThucNguoiDung, adminHoacNhanVien, donHangController.tao);

// Cập nhật trạng thái đơn hàng (Admin/Nhân viên)
router.post('/don-hang/:id/trang-thai', xacThucNguoiDung, adminHoacNhanVien, donHangController.capNhatTrangThai);

module.exports = router;

