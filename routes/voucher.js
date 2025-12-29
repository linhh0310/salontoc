const express = require('express');
const router = express.Router();
const voucherController = require('../controllers/voucherController');
const { xacThucNguoiDung } = require('../middleware/xacThuc');

// Danh sách voucher
router.get('/voucher', xacThucNguoiDung, voucherController.danhSachVoucher);

// Đổi điểm thành voucher (AJAX)
router.post('/voucher/doi-diem', xacThucNguoiDung, voucherController.doiDiemThanhVoucher);

// Kiểm tra voucher (AJAX)
router.post('/voucher/kiem-tra', xacThucNguoiDung, voucherController.kiemTraVoucher);

module.exports = router;

