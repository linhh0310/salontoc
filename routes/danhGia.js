const express = require('express');
const router = express.Router();
const danhGiaController = require('../controllers/danhGiaController');
const { xacThucNguoiDung } = require('../middleware/xacThuc');

// Form tạo đánh giá dịch vụ
router.get('/danh-gia/tao-dich-vu', xacThucNguoiDung, danhGiaController.formDanhGiaDichVu);

// Tạo đánh giá dịch vụ
router.post('/danh-gia/tao-dich-vu', xacThucNguoiDung, danhGiaController.taoDanhGiaDichVu);

// Form tạo đánh giá stylist
router.get('/danh-gia/tao-stylist', xacThucNguoiDung, danhGiaController.formDanhGiaStylist);

// Tạo đánh giá stylist
router.post('/danh-gia/tao-stylist', xacThucNguoiDung, danhGiaController.taoDanhGiaStylist);

// Form sửa đánh giá
router.get('/danh-gia/sua/:id', xacThucNguoiDung, danhGiaController.formSuaDanhGia);

// Cập nhật đánh giá
router.post('/danh-gia/sua/:id', xacThucNguoiDung, danhGiaController.capNhatDanhGia);

// Xóa đánh giá
router.post('/danh-gia/xoa/:id', xacThucNguoiDung, danhGiaController.xoaDanhGia);

module.exports = router;

