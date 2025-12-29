const express = require('express');
const router = express.Router();
const tuVanController = require('../../controllers/admin/tuVanController');
const { chiAdmin } = require('../../middleware/xacThuc');

// Danh sách yêu cầu tư vấn
router.get('/tu-van', chiAdmin, tuVanController.danhSach);

// Chi tiết yêu cầu
router.get('/tu-van/:id', chiAdmin, tuVanController.chiTiet);

// Cập nhật trạng thái
router.post('/tu-van/:id/cap-nhat', chiAdmin, tuVanController.capNhatTrangThai);

// Tạo lịch hẹn từ yêu cầu
router.post('/tu-van/:id/tao-lich-hen', chiAdmin, tuVanController.taoLichHen);

module.exports = router;

