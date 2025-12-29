const express = require('express');
const router = express.Router();
const dichVuController = require('../controllers/dichVuController');
const { xacThucNguoiDung, adminHoacNhanVien } = require('../middleware/xacThuc');

// Danh sách dịch vụ (public)
router.get('/dich-vu', dichVuController.layDanhSach);

// Chi tiết dịch vụ (public)
router.get('/dich-vu/:id', dichVuController.chiTiet);

// Tạo dịch vụ (Admin/Nhân viên)
router.get('/dich-vu/tao', xacThucNguoiDung, adminHoacNhanVien, dichVuController.formTao);
router.post('/dich-vu/tao', xacThucNguoiDung, adminHoacNhanVien, dichVuController.tao);

// Sửa dịch vụ (Admin/Nhân viên)
router.get('/dich-vu/:id/sua', xacThucNguoiDung, adminHoacNhanVien, dichVuController.formSua);
router.post('/dich-vu/:id/sua', xacThucNguoiDung, adminHoacNhanVien, dichVuController.capNhat);

// Xóa dịch vụ (Admin/Nhân viên)
router.post('/dich-vu/:id/xoa', xacThucNguoiDung, adminHoacNhanVien, dichVuController.xoa);

module.exports = router;

