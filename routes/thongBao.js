const express = require('express');
const router = express.Router();
const thongBaoController = require('../controllers/thongBaoController');
const { xacThucNguoiDung } = require('../middleware/xacThuc');

// Tất cả routes đều yêu cầu đăng nhập
router.use(xacThucNguoiDung);

router.get('/', thongBaoController.layDanhSach);
router.post('/:id/danh-dau-da-doc', thongBaoController.danhDauDaDoc);
router.post('/danh-dau-tat-ca-da-doc', thongBaoController.danhDauTatCaDaDoc);
router.delete('/:id', thongBaoController.xoa);
router.get('/api/so-luong-chua-doc', thongBaoController.laySoLuongChuaDoc);
router.get('/api/moi-nhat', thongBaoController.layMoiNhat);

module.exports = router;

