const express = require('express');
const router = express.Router();
const sanPhamController = require('../controllers/sanPhamController');
const { xacThucNguoiDung, adminHoacNhanVien } = require('../middleware/xacThuc');

// Danh sách sản phẩm (public)
router.get('/san-pham', sanPhamController.layDanhSach);

// Chi tiết sản phẩm (public)
router.get('/san-pham/:id', sanPhamController.chiTiet);

// Tạo sản phẩm (Admin/Nhân viên)
router.get('/san-pham/tao', xacThucNguoiDung, adminHoacNhanVien, sanPhamController.formTao);
router.post('/san-pham/tao', xacThucNguoiDung, adminHoacNhanVien, sanPhamController.tao);

// Sửa sản phẩm (Admin/Nhân viên)
router.get('/san-pham/:id/sua', xacThucNguoiDung, adminHoacNhanVien, sanPhamController.formSua);
router.post('/san-pham/:id/sua', xacThucNguoiDung, adminHoacNhanVien, sanPhamController.capNhat);

// Xóa sản phẩm (Admin/Nhân viên)
router.post('/san-pham/:id/xoa', xacThucNguoiDung, adminHoacNhanVien, sanPhamController.xoa);

module.exports = router;

