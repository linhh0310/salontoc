const express = require('express');
const router = express.Router();
const { xacThucNguoiDung, chiAdmin, adminHoacNhanVien } = require('../../middleware/xacThuc');
const dashboardController = require('../../controllers/dashboardController');
const dichVuController = require('../../controllers/dichVuController');
const sanPhamController = require('../../controllers/sanPhamController');
const tuVanController = require('../../controllers/admin/tuVanController');
const donHangController = require('../../controllers/donHangController');

// Middleware: Tất cả routes đều yêu cầu admin
router.use(xacThucNguoiDung);
router.use(chiAdmin);

// API Dashboard
router.get('/dashboard', async (req, res) => {
    try {
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const DonHang = require('../../models/DonHang');
        const LichHen = require('../../models/LichHen');
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        
        // Thống kê tổng quan
        const [tongKhachHang] = await thucThiQuery('SELECT COUNT(*) as total FROM KhachHang');
        const [tongNhanVien] = await thucThiQuery('SELECT COUNT(*) as total FROM NhanVien WHERE TrangThaiLamViec = 1');
        const [tongDonHang] = await thucThiQuery('SELECT COUNT(*) as total FROM DonHang');
        const [tongLichHen] = await thucThiQuery('SELECT COUNT(*) as total FROM LichHen WHERE TrangThai != "Hủy"');
        
        // Đảm bảo các giá trị là số hợp lệ
        const tongKhachHangValue = parseInt(tongKhachHang?.total) || 0;
        const tongNhanVienValue = parseInt(tongNhanVien?.total) || 0;
        const tongDonHangValue = parseInt(tongDonHang?.total) || 0;
        const tongLichHenValue = parseInt(tongLichHen?.total) || 0;
        
        // Doanh thu hôm nay (từ đơn hàng)
        // Lấy cả các đơn hàng chưa hoàn thành nhưng đã có thanh tiền > 0
        const [doanhThuHomNayDH] = await thucThiQuery(
            `SELECT COALESCE(SUM(ThanhTien), 0) as total 
             FROM DonHang 
             WHERE DATE(NgayDat) = CURDATE() 
             AND (TrangThai = "Hoàn thành" OR (ThanhTien > 0 AND TrangThai != "Hủy"))`
        );
        
        // Doanh thu hôm nay (từ hóa đơn dịch vụ)
        // Lấy cả các hóa đơn chưa thanh toán nhưng đã có thanh tiền > 0
        const [doanhThuHomNayHD] = await thucThiQuery(
            `SELECT COALESCE(SUM(ThanhTien), 0) as total 
             FROM HoaDonDichVu 
             WHERE DATE(NgayLap) = CURDATE() 
             AND (TrangThai = "Đã thanh toán" OR (ThanhTien > 0 AND TrangThai != "Đã hủy"))`
        );
        
        // Log để debug
        console.log('🔍 Debug doanh thu hôm nay:');
        console.log('  - CURDATE():', new Date().toISOString().split('T')[0]);
        console.log('  - Doanh thu từ đơn hàng:', doanhThuHomNayDH?.total || 0);
        console.log('  - Doanh thu từ hóa đơn:', doanhThuHomNayHD?.total || 0);
        
        // Kiểm tra có đơn hàng/hóa đơn nào trong ngày hôm nay không
        const [checkDonHangHomNay] = await thucThiQuery(
            `SELECT COUNT(*) as count, SUM(ThanhTien) as tongTien 
             FROM DonHang 
             WHERE DATE(NgayDat) = CURDATE()`
        );
        const [checkHoaDonHomNay] = await thucThiQuery(
            `SELECT COUNT(*) as count, SUM(ThanhTien) as tongTien 
             FROM HoaDonDichVu 
             WHERE DATE(NgayLap) = CURDATE()`
        );
        console.log('  - Số đơn hàng hôm nay:', checkDonHangHomNay?.count || 0, '| Tổng tiền:', checkDonHangHomNay?.tongTien || 0);
        console.log('  - Số hóa đơn hôm nay:', checkHoaDonHomNay?.count || 0, '| Tổng tiền:', checkHoaDonHomNay?.tongTien || 0);
        
        const doanhThuHomNay = (parseFloat(doanhThuHomNayDH?.total) || 0) + (parseFloat(doanhThuHomNayHD?.total) || 0);
        console.log('  - Tổng doanh thu hôm nay:', doanhThuHomNay);
        
        // Doanh thu tháng này (từ đơn hàng)
        const [doanhThuThangNayDH] = await thucThiQuery(
            'SELECT COALESCE(SUM(ThanhTien), 0) as total FROM DonHang WHERE MONTH(NgayDat) = MONTH(CURDATE()) AND YEAR(NgayDat) = YEAR(CURDATE()) AND TrangThai = "Hoàn thành"'
        );
        
        // Doanh thu tháng này (từ hóa đơn dịch vụ)
        const [doanhThuThangNayHD] = await thucThiQuery(
            'SELECT COALESCE(SUM(ThanhTien), 0) as total FROM HoaDonDichVu WHERE MONTH(NgayLap) = MONTH(CURDATE()) AND YEAR(NgayLap) = YEAR(CURDATE()) AND TrangThai = "Đã thanh toán"'
        );
        const doanhThuThangNay = (parseFloat(doanhThuThangNayDH?.total) || 0) + (parseFloat(doanhThuThangNayHD?.total) || 0);
        
        // Doanh thu 30 ngày gần nhất (cho biểu đồ) - gộp cả đơn hàng và hóa đơn dịch vụ
        // Tạo bảng 30 ngày và LEFT JOIN với dữ liệu doanh thu
        const doanhThu30NgayGop = await thucThiQuery(`
            SELECT 
                dates.ngay as ngay,
                COALESCE(SUM(dh.ThanhTien), 0) + COALESCE(SUM(hd.ThanhTien), 0) as tongDoanhThu
            FROM (
                SELECT DATE(CURDATE() - INTERVAL 29 DAY) as ngay
                UNION SELECT DATE(CURDATE() - INTERVAL 28 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 27 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 26 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 25 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 24 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 23 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 22 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 21 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 20 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 19 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 18 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 17 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 16 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 15 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 14 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 13 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 12 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 11 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 10 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 9 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 8 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 7 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 6 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 5 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 4 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 3 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 2 DAY)
                UNION SELECT DATE(CURDATE() - INTERVAL 1 DAY)
                UNION SELECT DATE(CURDATE())
            ) as dates
            LEFT JOIN DonHang dh ON DATE(dh.NgayDat) = dates.ngay AND dh.TrangThai = 'Hoàn thành'
            LEFT JOIN HoaDonDichVu hd ON DATE(hd.NgayLap) = dates.ngay AND hd.TrangThai = 'Đã thanh toán'
            GROUP BY dates.ngay
            ORDER BY dates.ngay ASC
        `);
        
        // Tạo mảng 30 ngày đảm bảo đủ 30 ngày
        const allDates = [];
        for (let i = 29; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            const dateStr = date.toISOString().split('T')[0];
            allDates.push(dateStr);
        }
        
        // Map dữ liệu từ query vào 30 ngày, đảm bảo đủ 30 ngày
        const doanhThu1ThangFinal = allDates.map(dateStr => {
            // Tìm dữ liệu tương ứng với ngày này
            const item = doanhThu30NgayGop.find(d => {
                if (!d.ngay) return false;
                // Chuyển đổi ngày từ database sang string để so sánh
                let dbDate;
                if (d.ngay instanceof Date) {
                    dbDate = d.ngay.toISOString().split('T')[0];
                } else if (typeof d.ngay === 'string') {
                    // Nếu là string, parse và format lại
                    const parsed = new Date(d.ngay);
                    dbDate = parsed.toISOString().split('T')[0];
                } else {
                    return false;
                }
                return dbDate === dateStr;
            });
            
            return {
                ngay: dateStr,
                tongDoanhThu: item ? parseFloat(item.tongDoanhThu) || 0 : 0
            };
        });
        
        // Đơn hàng gần đây (10 đơn mới nhất)
        const donHangGanDay = await thucThiQuery(`
            SELECT dh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM DonHang dh
            LEFT JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON dh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            ORDER BY dh.NgayDat DESC
            LIMIT 10
        `);
        
        // Top sản phẩm bán chạy (5 sản phẩm)
        const topSanPham = await thucThiQuery(`
            SELECT sp.MaSanPham, sp.TenSanPham, sp.HinhAnh,
                   SUM(ct.SoLuong) as tongSoLuong,
                   SUM(ct.ThanhTien) as tongDoanhThu
            FROM ChiTietDonHang ct
            JOIN SanPham sp ON ct.MaSanPham = sp.MaSanPham
            JOIN DonHang dh ON ct.MaDonHang = dh.MaDonHang
            WHERE dh.TrangThai = 'Hoàn thành'
            GROUP BY sp.MaSanPham, sp.TenSanPham, sp.HinhAnh
            ORDER BY tongSoLuong DESC
            LIMIT 5
        `);
        
        // Top dịch vụ bán chạy (5 dịch vụ) - lấy từ cả lịch hẹn hoàn thành và hóa đơn dịch vụ
        const topDichVu = await thucThiQuery(`
            SELECT 
                MaDichVu,
                TenDichVu,
                HinhAnh,
                SUM(soLanSuDung) as soLanSuDung,
                SUM(tongDoanhThu) as tongDoanhThu
            FROM (
                -- Dịch vụ từ lịch hẹn đã hoàn thành
                SELECT 
                    dv.MaDichVu,
                    dv.TenDichVu,
                    dv.HinhAnh,
                    COUNT(ctlh.MaChiTiet) as soLanSuDung,
                    COALESCE(SUM(ctlh.GiaTien), 0) as tongDoanhThu
                FROM ChiTietLichHen ctlh
                JOIN DichVu dv ON ctlh.MaDichVu = dv.MaDichVu
                JOIN LichHen lh ON ctlh.MaLichHen = lh.MaLichHen
                WHERE lh.TrangThai = 'Hoàn thành'
                GROUP BY dv.MaDichVu, dv.TenDichVu, dv.HinhAnh
                
                UNION ALL
                
                -- Dịch vụ từ hóa đơn dịch vụ đã thanh toán
                SELECT 
                    dv.MaDichVu,
                    dv.TenDichVu,
                    dv.HinhAnh,
                    COUNT(cthd.MaChiTiet) as soLanSuDung,
                    COALESCE(SUM(cthd.GiaTien), 0) as tongDoanhThu
                FROM ChiTietHoaDonDichVu cthd
                JOIN DichVu dv ON cthd.MaDichVu = dv.MaDichVu
                JOIN HoaDonDichVu hd ON cthd.MaHoaDon = hd.MaHoaDon
                WHERE hd.TrangThai = 'Đã thanh toán'
                GROUP BY dv.MaDichVu, dv.TenDichVu, dv.HinhAnh
            ) as combined
            GROUP BY MaDichVu, TenDichVu, HinhAnh
            ORDER BY soLanSuDung DESC, tongDoanhThu DESC
            LIMIT 5
        `);
        
        // Khách hàng mới trong tháng
        const [khachHangMoiThang] = await thucThiQuery(`
            SELECT COUNT(*) as total 
            FROM KhachHang k
            JOIN NguoiDung nd ON k.MaNguoiDung = nd.MaNguoiDung
            WHERE MONTH(nd.NgayTao) = MONTH(CURDATE()) 
            AND YEAR(nd.NgayTao) = YEAR(CURDATE())
        `);
        
        // Đơn hàng chờ xử lý
        const [donHangChoXuLy] = await thucThiQuery(`
            SELECT COUNT(*) as total 
            FROM DonHang 
            WHERE TrangThai = 'Chờ xử lý'
        `);
        
        // Lịch hẹn hôm nay
        const ngayHomNay = new Date().toISOString().split('T')[0];
        const lichHenHomNay = await LichHen.layTheoNgay(ngayHomNay);
        
        // Lịch hẹn sắp tới (7 ngày tiếp theo)
        const lichHenSapToi = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE lh.NgayHen >= CURDATE() 
            AND lh.NgayHen <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
            AND lh.TrangThai != 'Hủy'
            ORDER BY lh.NgayHen ASC, lh.GioHen ASC
            LIMIT 10
        `);

        res.render('admin/partials/dashboard', {
            thongKe: {
                tongKhachHang: tongKhachHangValue,
                tongNhanVien: tongNhanVienValue,
                tongDonHang: tongDonHangValue,
                tongLichHen: tongLichHenValue,
                doanhThuHomNay: doanhThuHomNay || 0,
                doanhThuThangNay: doanhThuThangNay || 0,
                khachHangMoiThang: parseInt(khachHangMoiThang?.total) || 0,
                donHangChoXuLy: parseInt(donHangChoXuLy?.total) || 0
            },
            doanhThu1Thang: doanhThu1ThangFinal,
            donHangGanDay: donHangGanDay || [],
            topSanPham: topSanPham || [],
            topDichVu: topDichVu || [],
            lichHenHomNay: lichHenHomNay || [],
            lichHenSapToi: lichHenSapToi || []
        });
    } catch (error) {
        console.error('Lỗi API dashboard:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải dashboard</div>');
    }
});

// ============================================
// API QUẢN LÝ DANH MỤC DỊCH VỤ (PHẢI ĐẶT TRƯỚC /dich-vu/:id)
// ============================================

// API Lấy danh sách danh mục dịch vụ
router.get('/dich-vu/danh-muc', async (req, res) => {
    try {
        const DanhMucDichVu = require('../../models/DanhMucDichVu');
        const danhMuc = await DanhMucDichVu.layTatCa(true); // Bao gồm cả vô hiệu
        
        // Đếm số dịch vụ trong mỗi danh mục
        for (const dm of danhMuc) {
            dm.SoDichVu = await DanhMucDichVu.demSoDichVu(dm.MaDanhMuc);
        }
        
        res.json({ success: true, danhMuc: danhMuc || [] });
    } catch (error) {
        console.error('Lỗi API danh sách danh mục dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra', danhMuc: [] });
    }
});

// API Lấy chi tiết danh mục dịch vụ
router.get('/dich-vu/danh-muc/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DanhMucDichVu = require('../../models/DanhMucDichVu');
        const danhMuc = await DanhMucDichVu.layTheoId(id);
        
        if (!danhMuc) {
            return res.json({ success: false, message: 'Không tìm thấy danh mục' });
        }
        
        res.json({ success: true, danhMuc });
    } catch (error) {
        console.error('Lỗi API chi tiết danh mục dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Tạo danh mục dịch vụ mới
router.post('/dich-vu/danh-muc', async (req, res) => {
    try {
        const { TenDanhMuc, MoTa, TrangThai } = req.body;
        
        if (!TenDanhMuc) {
            return res.json({ success: false, message: 'Vui lòng nhập tên danh mục' });
        }
        
        const DanhMucDichVu = require('../../models/DanhMucDichVu');
        await DanhMucDichVu.tao({
            TenDanhMuc,
            MoTa: MoTa || null,
            TrangThai: TrangThai !== undefined ? TrangThai : 1
        });
        
        res.json({ success: true, message: 'Thêm danh mục thành công!' });
    } catch (error) {
        console.error('Lỗi API tạo danh mục dịch vụ:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi tạo danh mục' });
    }
});

// API Cập nhật danh mục dịch vụ
router.put('/dich-vu/danh-muc/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { TenDanhMuc, MoTa, TrangThai } = req.body;
        
        if (!TenDanhMuc) {
            return res.json({ success: false, message: 'Vui lòng nhập tên danh mục' });
        }
        
        const DanhMucDichVu = require('../../models/DanhMucDichVu');
        await DanhMucDichVu.capNhat(id, {
            TenDanhMuc,
            MoTa: MoTa || null,
            TrangThai: TrangThai !== undefined ? TrangThai : 1
        });
        
        res.json({ success: true, message: 'Cập nhật danh mục thành công!' });
    } catch (error) {
        console.error('Lỗi API cập nhật danh mục dịch vụ:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi cập nhật danh mục' });
    }
});

// API Xóa danh mục dịch vụ
router.delete('/dich-vu/danh-muc/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DanhMucDichVu = require('../../models/DanhMucDichVu');
        await DanhMucDichVu.xoa(id);
        
        res.json({ success: true, message: 'Xóa danh mục thành công!' });
    } catch (error) {
        console.error('Lỗi API xóa danh mục dịch vụ:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi xóa danh mục' });
    }
});

// ============================================
// API QUẢN LÝ DỊCH VỤ
// ============================================

// API Dịch vụ
router.get('/dich-vu', async (req, res) => {
    try {
        const { maDanhMuc, timKiem, sapXep, giaMin, giaMax } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const DichVu = require('../../models/DichVu');
        
        let sql = `
            SELECT dv.*, dm.TenDanhMuc
            FROM DichVu dv
            LEFT JOIN DanhMucDichVu dm ON dv.MaDanhMuc = dm.MaDanhMuc
            WHERE 1=1
        `;
        const params = [];
        
        if (maDanhMuc && maDanhMuc !== 'all') {
            sql += ' AND dv.MaDanhMuc = ?';
            params.push(parseInt(maDanhMuc));
        }
        
        if (timKiem) {
            sql += ' AND (dv.TenDichVu LIKE ? OR dv.MoTa LIKE ?)';
            const searchTerm = `%${timKiem}%`;
            params.push(searchTerm, searchTerm);
        }
        
        if (giaMin) {
            sql += ' AND dv.GiaTien >= ?';
            params.push(parseFloat(giaMin));
        }
        if (giaMax) {
            sql += ' AND dv.GiaTien <= ?';
            params.push(parseFloat(giaMax));
        }
        
        if (sapXep === 'gia-tang') {
            sql += ' ORDER BY dv.GiaTien ASC';
        } else if (sapXep === 'gia-giam') {
            sql += ' ORDER BY dv.GiaTien DESC';
        } else if (sapXep === 'ten-az') {
            sql += ' ORDER BY dv.TenDichVu ASC';
        } else if (sapXep === 'ten-za') {
            sql += ' ORDER BY dv.TenDichVu DESC';
        } else {
            sql += ' ORDER BY dv.MaDichVu DESC';
        }
        
        const dichVu = await thucThiQuery(sql, params);
        const danhMuc = await DichVu.layDanhMuc();
        
        // Tính thống kê
        const tongDichVu = await thucThiQuery('SELECT COUNT(*) as count FROM DichVu', []);
        const dichVuDangHoatDong = await thucThiQuery('SELECT COUNT(*) as count FROM DichVu WHERE TrangThai = 1', []);
        const tongDanhMuc = await thucThiQuery('SELECT COUNT(*) as count FROM DanhMucDichVu WHERE TrangThai = 1', []);
        
        res.render('admin/partials/dichVu', {
            dichVu: dichVu || [],
            danhMuc: danhMuc || [],
            stats: {
                tongDichVu: tongDichVu[0]?.count || 0,
                dichVuDangHoatDong: dichVuDangHoatDong[0]?.count || 0,
                tongDanhMuc: tongDanhMuc[0]?.count || 0
            },
            filters: {
                maDanhMuc: maDanhMuc || 'all',
                timKiem: timKiem || '',
                sapXep: sapXep || 'moi-nhat',
                giaMin: giaMin || '',
                giaMax: giaMax || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API dịch vụ:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách dịch vụ</div>');
    }
});

// API Lấy danh sách dịch vụ (cho dropdown tạo lịch hẹn) - PHẢI ĐẶT TRƯỚC /dich-vu/:id
router.get('/dich-vu/list', async (req, res) => {
    try {
        const DichVu = require('../../models/DichVu');
        const dichVu = await DichVu.layTatCa();
        
        console.log('API /dich-vu/list: Found', dichVu ? dichVu.length : 0, 'services');
        
        // Đảm bảo trả về đúng format
        if (!Array.isArray(dichVu)) {
            console.error('DichVu.layTatCa() không trả về array:', typeof dichVu);
            return res.json({ success: false, message: 'Dữ liệu không hợp lệ', dichVu: [] });
        }
        
        // Lọc chỉ lấy các dịch vụ có MaDichVu hợp lệ
        const validDichVu = dichVu.filter(dv => dv && dv.MaDichVu);
        
        res.json({ 
            success: true, 
            dichVu: validDichVu || [],
            count: validDichVu ? validDichVu.length : 0
        });
    } catch (error) {
        console.error('Lỗi API danh sách dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra: ' + error.message, dichVu: [] });
    }
});

// API Lấy chi tiết dịch vụ (cho modal sửa)
router.get('/dich-vu/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DichVu = require('../../models/DichVu');
        const dichVu = await DichVu.layTheoId(id);
        
        if (!dichVu) {
            return res.json({ success: false, message: 'Không tìm thấy dịch vụ' });
        }
        
        res.json({ success: true, dichVu });
    } catch (error) {
        console.error('Lỗi API chi tiết dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Tạo dịch vụ mới
router.post('/dich-vu', async (req, res) => {
    try {
        const { MaDanhMuc, TenDichVu, MoTa, GiaTien, ThoiGianThucHien, HinhAnh } = req.body;
        
        if (!TenDichVu || !GiaTien) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        const DichVu = require('../../models/DichVu');
        await DichVu.tao({
            MaDanhMuc: MaDanhMuc || null,
            TenDichVu,
            MoTa: MoTa || null,
            GiaTien: parseFloat(GiaTien),
            ThoiGianThucHien: parseInt(ThoiGianThucHien) || null,
            HinhAnh: HinhAnh || null
        });
        
        res.json({ success: true, message: 'Thêm dịch vụ thành công!' });
    } catch (error) {
        console.error('Lỗi API tạo dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi tạo dịch vụ' });
    }
});

// API Cập nhật dịch vụ
router.put('/dich-vu/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { MaDanhMuc, TenDichVu, MoTa, GiaTien, ThoiGianThucHien, HinhAnh } = req.body;
        
        if (!TenDichVu || !GiaTien) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        const DichVu = require('../../models/DichVu');
        await DichVu.capNhat(id, {
            MaDanhMuc: MaDanhMuc || null,
            TenDichVu,
            MoTa: MoTa || null,
            GiaTien: parseFloat(GiaTien),
            ThoiGianThucHien: parseInt(ThoiGianThucHien) || null,
            HinhAnh: HinhAnh || null
        });
        
        res.json({ success: true, message: 'Cập nhật dịch vụ thành công!' });
    } catch (error) {
        console.error('Lỗi API cập nhật dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi cập nhật dịch vụ' });
    }
});

// API Xóa dịch vụ
router.delete('/dich-vu/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DichVu = require('../../models/DichVu');
        await DichVu.xoa(id);
        
        res.json({ success: true, message: 'Xóa dịch vụ thành công!' });
    } catch (error) {
        console.error('Lỗi API xóa dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi xóa dịch vụ' });
    }
});

// ============================================
// API QUẢN LÝ DANH MỤC SẢN PHẨM (PHẢI ĐẶT TRƯỚC /san-pham/:id)
// ============================================

// API Lấy danh sách danh mục sản phẩm
router.get('/san-pham/danh-muc', async (req, res) => {
    try {
        const DanhMucSanPham = require('../../models/DanhMucSanPham');
        const danhMuc = await DanhMucSanPham.layTatCa(true); // Bao gồm cả vô hiệu
        
        // Đếm số sản phẩm trong mỗi danh mục
        for (const dm of danhMuc) {
            dm.SoSanPham = await DanhMucSanPham.demSoSanPham(dm.MaDanhMuc);
        }
        
        res.json({ success: true, danhMuc: danhMuc || [] });
    } catch (error) {
        console.error('Lỗi API danh sách danh mục sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra', danhMuc: [] });
    }
});

// API Lấy chi tiết danh mục sản phẩm
router.get('/san-pham/danh-muc/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DanhMucSanPham = require('../../models/DanhMucSanPham');
        const danhMuc = await DanhMucSanPham.layTheoId(id);
        
        if (!danhMuc) {
            return res.json({ success: false, message: 'Không tìm thấy danh mục' });
        }
        
        res.json({ success: true, danhMuc });
    } catch (error) {
        console.error('Lỗi API chi tiết danh mục sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Tạo danh mục sản phẩm mới
router.post('/san-pham/danh-muc', async (req, res) => {
    try {
        const { TenDanhMuc, MoTa, TrangThai } = req.body;
        
        if (!TenDanhMuc) {
            return res.json({ success: false, message: 'Vui lòng nhập tên danh mục' });
        }
        
        const DanhMucSanPham = require('../../models/DanhMucSanPham');
        await DanhMucSanPham.tao({
            TenDanhMuc,
            MoTa: MoTa || null,
            TrangThai: TrangThai !== undefined ? TrangThai : 1
        });
        
        res.json({ success: true, message: 'Thêm danh mục thành công!' });
    } catch (error) {
        console.error('Lỗi API tạo danh mục sản phẩm:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi tạo danh mục' });
    }
});

// API Cập nhật danh mục sản phẩm
router.put('/san-pham/danh-muc/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { TenDanhMuc, MoTa, TrangThai } = req.body;
        
        if (!TenDanhMuc) {
            return res.json({ success: false, message: 'Vui lòng nhập tên danh mục' });
        }
        
        const DanhMucSanPham = require('../../models/DanhMucSanPham');
        await DanhMucSanPham.capNhat(id, {
            TenDanhMuc,
            MoTa: MoTa || null,
            TrangThai: TrangThai !== undefined ? TrangThai : 1
        });
        
        res.json({ success: true, message: 'Cập nhật danh mục thành công!' });
    } catch (error) {
        console.error('Lỗi API cập nhật danh mục sản phẩm:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi cập nhật danh mục' });
    }
});

// API Xóa danh mục sản phẩm
router.delete('/san-pham/danh-muc/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DanhMucSanPham = require('../../models/DanhMucSanPham');
        await DanhMucSanPham.xoa(id);
        
        res.json({ success: true, message: 'Xóa danh mục thành công!' });
    } catch (error) {
        console.error('Lỗi API xóa danh mục sản phẩm:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi xóa danh mục' });
    }
});

// ============================================
// API QUẢN LÝ SẢN PHẨM
// ============================================

// API Lấy danh sách sản phẩm (cho dropdown) - PHẢI ĐẶT TRƯỚC /san-pham/:id
router.get('/san-pham/list', async (req, res) => {
    try {
        const SanPham = require('../../models/SanPham');
        const sanPham = await SanPham.layTatCa();
        
        res.json({ success: true, sanPham: sanPham || [] });
    } catch (error) {
        console.error('Lỗi API danh sách sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra', sanPham: [] });
    }
});

// API Sản phẩm
router.get('/san-pham', async (req, res) => {
    try {
        const { maDanhMuc, timKiem, sapXep, giaMin, giaMax } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const SanPham = require('../../models/SanPham');
        
        let sql = `
            SELECT sp.*, dm.TenDanhMuc
            FROM SanPham sp
            LEFT JOIN DanhMucSanPham dm ON sp.MaDanhMuc = dm.MaDanhMuc
            WHERE 1=1
        `;
        const params = [];
        
        if (maDanhMuc && maDanhMuc !== 'all') {
            sql += ' AND sp.MaDanhMuc = ?';
            params.push(parseInt(maDanhMuc));
        }
        
        if (timKiem) {
            sql += ' AND (sp.TenSanPham LIKE ? OR sp.MoTa LIKE ?)';
            const searchTerm = `%${timKiem}%`;
            params.push(searchTerm, searchTerm);
        }
        
        if (giaMin) {
            sql += ' AND sp.GiaBan >= ?';
            params.push(parseFloat(giaMin));
        }
        if (giaMax) {
            sql += ' AND sp.GiaBan <= ?';
            params.push(parseFloat(giaMax));
        }
        
        if (sapXep === 'gia-tang') {
            sql += ' ORDER BY sp.GiaBan ASC';
        } else if (sapXep === 'gia-giam') {
            sql += ' ORDER BY sp.GiaBan DESC';
        } else if (sapXep === 'ten-az') {
            sql += ' ORDER BY sp.TenSanPham ASC';
        } else if (sapXep === 'ten-za') {
            sql += ' ORDER BY sp.TenSanPham DESC';
        } else {
            sql += ' ORDER BY sp.MaSanPham DESC';
        }
        
        const sanPham = await thucThiQuery(sql, params);
        const danhMuc = await SanPham.layDanhMuc();
        
        // Tính thống kê
        const tongSanPham = await thucThiQuery('SELECT COUNT(*) as count FROM SanPham', []);
        const sanPhamDangHoatDong = await thucThiQuery('SELECT COUNT(*) as count FROM SanPham WHERE TrangThai = 1', []);
        const tongDanhMucSP = await thucThiQuery('SELECT COUNT(*) as count FROM DanhMucSanPham WHERE TrangThai = 1', []);
        const giaTriTonKho = await thucThiQuery('SELECT SUM(SoLuongTon * GiaNhap) as total FROM SanPham WHERE GiaNhap IS NOT NULL', []);
        
        res.render('admin/partials/sanPham', {
            sanPham: sanPham || [],
            danhMuc: danhMuc || [],
            stats: {
                tongSanPham: tongSanPham[0]?.count || 0,
                sanPhamDangHoatDong: sanPhamDangHoatDong[0]?.count || 0,
                tongDanhMuc: tongDanhMucSP[0]?.count || 0,
                giaTriTonKho: giaTriTonKho[0]?.total || 0
            },
            filters: {
                maDanhMuc: maDanhMuc || 'all',
                timKiem: timKiem || '',
                sapXep: sapXep || 'moi-nhat',
                giaMin: giaMin || '',
                giaMax: giaMax || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API sản phẩm:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách sản phẩm</div>');
    }
});

// API Lấy chi tiết sản phẩm (cho modal sửa)
router.get('/san-pham/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const SanPham = require('../../models/SanPham');
        const sanPham = await SanPham.layTheoId(id);
        
        if (!sanPham) {
            return res.json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }
        
        res.json({ success: true, sanPham });
    } catch (error) {
        console.error('Lỗi API chi tiết sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Tạo sản phẩm mới
router.post('/san-pham', async (req, res) => {
    try {
        const { MaDanhMuc, TenSanPham, MoTa, GiaBan, GiaNhap, SoLuongTon, DonViTinh, HinhAnh } = req.body;
        
        if (!TenSanPham || !GiaBan) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        const SanPham = require('../../models/SanPham');
        await SanPham.tao({
            MaDanhMuc: MaDanhMuc || null,
            TenSanPham,
            MoTa: MoTa || null,
            GiaBan: parseFloat(GiaBan),
            GiaNhap: parseFloat(GiaNhap) || null,
            SoLuongTon: parseInt(SoLuongTon) || 0,
            DonViTinh: DonViTinh || 'Cái',
            HinhAnh: HinhAnh || null
        });
        
        res.json({ success: true, message: 'Thêm sản phẩm thành công!' });
    } catch (error) {
        console.error('Lỗi API tạo sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi tạo sản phẩm' });
    }
});

// API Cập nhật sản phẩm
router.put('/san-pham/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { MaDanhMuc, TenSanPham, MoTa, GiaBan, GiaNhap, SoLuongTon, DonViTinh, HinhAnh } = req.body;
        
        if (!TenSanPham || !GiaBan) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        const SanPham = require('../../models/SanPham');
        await SanPham.capNhat(id, {
            MaDanhMuc: MaDanhMuc || null,
            TenSanPham,
            MoTa: MoTa || null,
            GiaBan: parseFloat(GiaBan),
            GiaNhap: parseFloat(GiaNhap) || null,
            SoLuongTon: parseInt(SoLuongTon) || 0,
            DonViTinh: DonViTinh || 'Cái',
            HinhAnh: HinhAnh || null
        });
        
        res.json({ success: true, message: 'Cập nhật sản phẩm thành công!' });
    } catch (error) {
        console.error('Lỗi API cập nhật sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi cập nhật sản phẩm' });
    }
});

// API Xóa sản phẩm
router.delete('/san-pham/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const SanPham = require('../../models/SanPham');
        await SanPham.xoa(id);
        
        res.json({ success: true, message: 'Xóa sản phẩm thành công!' });
    } catch (error) {
        console.error('Lỗi API xóa sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi xóa sản phẩm' });
    }
});

// ============================================
// API QUẢN LÝ NHẬP KHO
// ============================================

// API Lấy danh sách phiếu nhập kho (render HTML)
router.get('/nhap-kho', async (req, res) => {
    try {
        const { ngayBatDau, ngayKetThuc } = req.query;
        const NhapKho = require('../../models/NhapKho');
        const phieuNhap = await NhapKho.layTatCa(ngayBatDau || null, ngayKetThuc || null);
        
        res.render('admin/partials/nhapKho', {
            phieuNhap: phieuNhap || [],
            filters: {
                ngayBatDau: ngayBatDau || '',
                ngayKetThuc: ngayKetThuc || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API danh sách nhập kho:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách nhập kho</div>');
    }
});

// API Lấy chi tiết phiếu nhập kho
router.get('/nhap-kho/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const NhapKho = require('../../models/NhapKho');
        const phieuNhap = await NhapKho.layTheoId(id);
        const chiTiet = await NhapKho.layChiTiet(id);
        
        if (!phieuNhap) {
            return res.json({ success: false, message: 'Không tìm thấy phiếu nhập' });
        }
        
        res.json({ 
            success: true, 
            phieuNhap: {
                ...phieuNhap,
                ChiTiet: chiTiet || []
            }
        });
    } catch (error) {
        console.error('Lỗi API chi tiết nhập kho:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Tạo phiếu nhập kho mới
router.post('/nhap-kho', async (req, res) => {
    try {
        const { MaNhanVien, GhiChu, ChiTiet } = req.body;
        
        if (!ChiTiet || !Array.isArray(ChiTiet) || ChiTiet.length === 0) {
            return res.json({ success: false, message: 'Vui lòng thêm ít nhất một sản phẩm' });
        }
        
        // Validate chi tiết
        for (const item of ChiTiet) {
            if (!item.MaSanPham || !item.SoLuong || !item.DonGia) {
                return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin sản phẩm' });
            }
            item.ThanhTien = parseFloat(item.SoLuong) * parseFloat(item.DonGia);
        }
        
        const NhapKho = require('../../models/NhapKho');
        const maPhieuNhap = await NhapKho.tao({
            MaNhanVien: MaNhanVien || null,
            GhiChu: GhiChu || null,
            ChiTiet: ChiTiet
        });
        
        res.json({ success: true, message: 'Tạo phiếu nhập kho thành công!', maPhieuNhap });
    } catch (error) {
        console.error('Lỗi API tạo phiếu nhập kho:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi tạo phiếu nhập kho' });
    }
});

// API Xóa phiếu nhập kho
router.delete('/nhap-kho/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const NhapKho = require('../../models/NhapKho');
        await NhapKho.xoa(id);
        
        res.json({ success: true, message: 'Xóa phiếu nhập kho thành công!' });
    } catch (error) {
        console.error('Lỗi API xóa phiếu nhập kho:', error);
        res.json({ success: false, message: error.message || 'Có lỗi xảy ra khi xóa phiếu nhập kho' });
    }
});

// API Yêu cầu tư vấn
router.get('/tu-van', async (req, res) => {
    try {
        const { trangThai } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        console.log('=== ADMIN: LẤY DANH SÁCH YÊU CẦU TƯ VẤN ===');
        console.log('Filter trạng thái:', trangThai || 'all');
        
        // Kiểm tra xem có dữ liệu trong database không
        const checkData = await thucThiQuery('SELECT COUNT(*) as total FROM YeuCauTuVan', []);
        console.log('📊 Tổng số yêu cầu trong database:', checkData[0]?.total || 0);
        
        // Lấy danh sách yêu cầu - đơn giản hóa query để tránh lỗi
        let sql = `
            SELECT 
                yc.MaYeuCau,
                yc.HoTen,
                yc.SoDienThoai,
                yc.Email,
                yc.TrangThai,
                yc.GhiChu,
                yc.MaNhanVienXuLy,
                yc.MaLichHen,
                yc.NgayTao,
                yc.NgayCapNhat,
                COALESCE(dv_info.SoDichVu, 0) AS SoDichVu,
                COALESCE(dv_info.DanhSachDichVu, '') AS DanhSachDichVu,
                nv.HoTen AS TenNhanVienXuLy
            FROM YeuCauTuVan yc
            LEFT JOIN (
                SELECT 
                    ctyc.MaYeuCau,
                    COUNT(DISTINCT ctyc.MaDichVu) AS SoDichVu,
                    GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu
                FROM ChiTietYeuCauTuVan ctyc
                LEFT JOIN DichVu d ON ctyc.MaDichVu = d.MaDichVu
                GROUP BY ctyc.MaYeuCau
            ) dv_info ON yc.MaYeuCau = dv_info.MaYeuCau
            LEFT JOIN NhanVien n ON yc.MaNhanVienXuLy = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        if (trangThai && trangThai !== 'all') {
            sql += ' AND yc.TrangThai = ?';
            params.push(trangThai);
        }
        
        sql += ' ORDER BY yc.NgayTao DESC';
        
        console.log('🔍 SQL Query:', sql);
        console.log('📋 Params:', params);
        
        let yeuCau = await thucThiQuery(sql, params);
        
        // Đảm bảo yeuCau là mảng
        if (!Array.isArray(yeuCau)) {
            console.warn('⚠️ yeuCau không phải là mảng:', typeof yeuCau, yeuCau);
            yeuCau = [];
        }
        
        console.log('✅ Số lượng yêu cầu trả về:', yeuCau.length);
        if (yeuCau && yeuCau.length > 0) {
            console.log('📝 Yêu cầu đầu tiên:', {
                MaYeuCau: yeuCau[0].MaYeuCau,
                HoTen: yeuCau[0].HoTen,
                SoDienThoai: yeuCau[0].SoDienThoai,
                TrangThai: yeuCau[0].TrangThai,
                NgayTao: yeuCau[0].NgayTao,
                DanhSachDichVu: yeuCau[0].DanhSachDichVu
            });
        } else {
            console.warn('⚠️ Không có yêu cầu nào được trả về từ query!');
        }
        
        // Tính thống kê
        const tongYeuCau = await thucThiQuery('SELECT COUNT(*) as count FROM YeuCauTuVan', []);
        const choXuLyYC = await thucThiQuery('SELECT COUNT(*) as count FROM YeuCauTuVan WHERE TrangThai = ?', ['Chờ xử lý']);
        const daGoiYC = await thucThiQuery('SELECT COUNT(*) as count FROM YeuCauTuVan WHERE TrangThai = ?', ['Đã gọi']);
        const daChotLichYC = await thucThiQuery('SELECT COUNT(*) as count FROM YeuCauTuVan WHERE TrangThai = ?', ['Đã chốt lịch']);
        
        console.log('📊 Thống kê:', {
            tongYeuCau: tongYeuCau[0]?.count || 0,
            choXuLy: choXuLyYC[0]?.count || 0,
            daGoi: daGoiYC[0]?.count || 0,
            daChotLich: daChotLichYC[0]?.count || 0
        });
        
        console.log('📤 Gửi dữ liệu đến template:', {
            yeuCauLength: yeuCau.length,
            filterTrangThai: trangThai || 'all',
            stats: {
                tongYeuCau: tongYeuCau[0]?.count || 0,
                choXuLy: choXuLyYC[0]?.count || 0,
                daGoi: daGoiYC[0]?.count || 0,
                daChotLich: daChotLichYC[0]?.count || 0
            }
        });
        
        res.render('admin/partials/tuVan', {
            yeuCau: yeuCau || [],
            filterTrangThai: trangThai || 'all',
            stats: {
                tongYeuCau: tongYeuCau[0]?.count || 0,
                choXuLy: choXuLyYC[0]?.count || 0,
                daGoi: daGoiYC[0]?.count || 0,
                daChotLich: daChotLichYC[0]?.count || 0
            }
        });
    } catch (error) {
        console.error('❌ LỖI API YÊU CẦU TƯ VẤN:');
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách yêu cầu tư vấn: ' + error.message + '</div>');
    }
});

// API Lấy chi tiết yêu cầu tư vấn (JSON)
router.get('/tu-van/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        const [yeuCau] = await thucThiQuery(`
            SELECT yc.*, 
                   lh.MaLichHen, lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu,
                   nv.HoTen AS TenNhanVienXuLy
            FROM YeuCauTuVan yc
            LEFT JOIN LichHen lh ON yc.MaLichHen = lh.MaLichHen
            LEFT JOIN ChiTietYeuCauTuVan ctyc ON yc.MaYeuCau = ctyc.MaYeuCau
            LEFT JOIN DichVu d ON ctyc.MaDichVu = d.MaDichVu
            LEFT JOIN NhanVien n ON yc.MaNhanVienXuLy = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE yc.MaYeuCau = ?
            GROUP BY yc.MaYeuCau
        `, [id]);
        
        if (!yeuCau) {
            return res.json({ success: false, message: 'Không tìm thấy yêu cầu tư vấn' });
        }
        
        res.json({ success: true, yeuCau });
    } catch (error) {
        console.error('Lỗi API chi tiết yêu cầu tư vấn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Cập nhật trạng thái yêu cầu tư vấn
router.post('/tu-van/:id/cap-nhat', async (req, res) => {
    try {
        const { id } = req.params;
        const { trangThai, ghiChu } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const maNhanVien = req.session.nguoiDung?.ThongTinChiTiet?.MaNhanVien || null;
        
        await thucThiQuery(`
            UPDATE YeuCauTuVan 
            SET TrangThai = ?, GhiChu = ?, MaNhanVienXuLy = ?
            WHERE MaYeuCau = ?
        `, [trangThai, ghiChu || null, maNhanVien, id]);
        
        res.json({ success: true, message: 'Cập nhật trạng thái thành công' });
    } catch (error) {
        console.error('Lỗi API cập nhật trạng thái:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi cập nhật' });
    }
});

// API Tạo lịch hẹn từ yêu cầu tư vấn (và gửi thông báo cho khách hàng)
router.post('/tu-van/:id/tao-lich-hen', async (req, res) => {
    try {
        const { id } = req.params;
        const { maNhanVien, ngayHen, gioHen, maDichVu, ghiChu } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const maNhanVienXuLy = req.session.nguoiDung?.ThongTinChiTiet?.MaNhanVien || null;
        
        console.log('=== Tạo lịch hẹn - Request data ===');
        console.log('maNhanVien:', maNhanVien);
        console.log('ngayHen:', ngayHen);
        console.log('gioHen:', gioHen);
        console.log('maDichVu:', maDichVu, 'Type:', typeof maDichVu, 'IsArray:', Array.isArray(maDichVu));
        console.log('ghiChu:', ghiChu);
        
        // Validation
        if (!ngayHen || !gioHen) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin (ngày, giờ)' });
        }
        
        // Xử lý maDichVu - đảm bảo là array
        let maDichVuArray = [];
        if (maDichVu) {
            if (Array.isArray(maDichVu)) {
                maDichVuArray = maDichVu.filter(id => id && !isNaN(parseInt(id)) && parseInt(id) > 0);
            } else if (!isNaN(parseInt(maDichVu)) && parseInt(maDichVu) > 0) {
                maDichVuArray = [parseInt(maDichVu)];
            }
        }
        
        if (maDichVuArray.length === 0) {
            return res.json({ success: false, message: 'Vui lòng chọn ít nhất một dịch vụ' });
        }
        
        // Lấy thông tin yêu cầu
        const yeuCauList = await thucThiQuery(`
            SELECT * FROM YeuCauTuVan WHERE MaYeuCau = ?
        `, [id]);
        
        if (!yeuCauList || yeuCauList.length === 0) {
            return res.json({ success: false, message: 'Không tìm thấy yêu cầu tư vấn' });
        }
        
        const yeuCau = yeuCauList[0];
        
        // Kiểm tra xem số điện thoại đã có tài khoản chưa
        let maKhachHang = null;
        const nguoiDungList = await thucThiQuery(`
            SELECT nd.*, kh.MaKhachHang
            FROM NguoiDung nd
            LEFT JOIN KhachHang kh ON nd.MaNguoiDung = kh.MaNguoiDung
            WHERE nd.SoDienThoai = ?
            LIMIT 1
        `, [yeuCau.SoDienThoai]);
        
        const nguoiDung = nguoiDungList && nguoiDungList.length > 0 ? nguoiDungList[0] : null;
        
        if (nguoiDung && nguoiDung.MaKhachHang) {
            maKhachHang = nguoiDung.MaKhachHang;
        } else {
            // Tạo tài khoản khách hàng mới
            const bcrypt = require('bcryptjs');
            const matKhauHash = await bcrypt.hash(yeuCau.SoDienThoai.replace(/\s+/g, ''), 10);
            
            // Tạo NguoiDung
            const resultND = await thucThiQuery(`
                INSERT INTO NguoiDung (TenDangNhap, MatKhau, HoTen, SoDienThoai, Email, VaiTro)
                VALUES (?, ?, ?, ?, ?, 'KhachHang')
            `, [
                yeuCau.SoDienThoai.replace(/\s+/g, ''),
                matKhauHash,
                yeuCau.HoTen,
                yeuCau.SoDienThoai,
                yeuCau.Email || null
            ]);
            
            if (!resultND || !resultND.insertId) {
                console.error('Lỗi tạo NguoiDung:', resultND);
                return res.json({ success: false, message: 'Không thể tạo tài khoản khách hàng' });
            }
            
            // Tạo KhachHang
            const resultKH = await thucThiQuery(`
                INSERT INTO KhachHang (MaNguoiDung)
                VALUES (?)
            `, [resultND.insertId]);
            
            if (!resultKH || !resultKH.insertId) {
                console.error('Lỗi tạo KhachHang:', resultKH);
                return res.json({ success: false, message: 'Không thể tạo thông tin khách hàng' });
            }
            
            maKhachHang = resultKH.insertId;
        }
        
        // Validate maNhanVien nếu có
        let maNhanVienInt = null;
        if (maNhanVien) {
            maNhanVienInt = parseInt(maNhanVien);
            if (isNaN(maNhanVienInt) || maNhanVienInt <= 0) {
                console.warn('MaNhanVien không hợp lệ, sẽ để null:', maNhanVien);
                maNhanVienInt = null;
            } else {
                // Kiểm tra nhân viên có tồn tại không
                const nhanVienCheck = await thucThiQuery(`
                    SELECT MaNhanVien FROM NhanVien WHERE MaNhanVien = ? AND TrangThaiLamViec = 1
                `, [maNhanVienInt]);
                if (!nhanVienCheck || nhanVienCheck.length === 0) {
                    console.warn('Nhân viên không tồn tại hoặc không hoạt động:', maNhanVienInt);
                    maNhanVienInt = null;
                } else {
                    // Kiểm tra trùng lịch hẹn - nhân viên đã có lịch vào ngày/giờ này chưa
                    const lichHenTrung = await thucThiQuery(`
                        SELECT lh.MaLichHen, lh.NgayHen, lh.GioHen, lh.TrangThai,
                               kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang
                        FROM LichHen lh
                        LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
                        LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                        WHERE lh.MaNhanVien = ?
                          AND lh.NgayHen = ?
                          AND lh.GioHen = ?
                          AND lh.TrangThai != 'Hủy'
                        LIMIT 1
                    `, [maNhanVienInt, ngayHen, gioHen]);
                    
                    if (lichHenTrung && lichHenTrung.length > 0) {
                        const lichTrung = lichHenTrung[0];
                        const ngayHenFormatted = new Date(lichTrung.NgayHen).toLocaleDateString('vi-VN');
                        const tenKhachHang = lichTrung.TenKhachHang || 'Khách hàng';
                        return res.json({ 
                            success: false, 
                            message: `⚠️ Nhân viên đã có lịch hẹn vào ${ngayHenFormatted} lúc ${lichTrung.GioHen} với khách hàng ${tenKhachHang} (Trạng thái: ${lichTrung.TrangThai}). Vui lòng chọn thời gian khác.` 
                        });
                    }
                }
            }
        }
        
        // Tạo lịch hẹn
        console.log('Tạo lịch hẹn với:', {
            maKhachHang,
            maNhanVien: maNhanVienInt,
            ngayHen,
            gioHen,
            ghiChu
        });
        
        const resultLichHen = await thucThiQuery(`
            INSERT INTO LichHen (MaKhachHang, MaNhanVien, NgayHen, GioHen, TrangThai, GhiChu)
            VALUES (?, ?, ?, ?, 'Chờ xác nhận', ?)
        `, [maKhachHang, maNhanVienInt, ngayHen, gioHen, ghiChu || null]);
        
        if (!resultLichHen || !resultLichHen.insertId) {
            console.error('Lỗi tạo LichHen:', resultLichHen);
            return res.json({ success: false, message: 'Không thể tạo lịch hẹn' });
        }
        
        const maLichHen = resultLichHen.insertId;
        console.log('Đã tạo lịch hẹn thành công, MaLichHen:', maLichHen);
        
        // Thêm chi tiết dịch vụ
        console.log('Bắt đầu thêm chi tiết dịch vụ, số lượng:', maDichVuArray.length);
        let soDichVuDaThem = 0;
        
        for (const maDV of maDichVuArray) {
            const maDVInt = parseInt(maDV);
            if (isNaN(maDVInt) || maDVInt <= 0) {
                console.warn('Bỏ qua MaDichVu không hợp lệ:', maDV);
                continue;
            }
            
            try {
                const dichVuList = await thucThiQuery(`
                    SELECT GiaTien FROM DichVu WHERE MaDichVu = ? AND TrangThai = 1
                `, [maDVInt]);
                
                if (!dichVuList || dichVuList.length === 0) {
                    console.warn('Dịch vụ không tồn tại hoặc đã bị xóa:', maDVInt);
                    continue;
                }
                
                const dv = dichVuList[0];
                const giaTien = dv && dv.GiaTien ? parseFloat(dv.GiaTien) : 0;
                
                await thucThiQuery(`
                    INSERT INTO ChiTietLichHen (MaLichHen, MaDichVu, GiaTien)
                    VALUES (?, ?, ?)
                `, [maLichHen, maDVInt, giaTien]);
                
                soDichVuDaThem++;
                console.log('Đã thêm dịch vụ:', maDVInt, 'Giá:', giaTien);
            } catch (error) {
                console.error('Lỗi khi thêm dịch vụ', maDVInt, ':', error);
                // Tiếp tục với dịch vụ khác
            }
        }
        
        if (soDichVuDaThem === 0) {
            console.error('Không thêm được dịch vụ nào vào lịch hẹn');
            // Xóa lịch hẹn đã tạo vì không có dịch vụ
            await thucThiQuery('DELETE FROM LichHen WHERE MaLichHen = ?', [maLichHen]);
            return res.json({ success: false, message: 'Không thể thêm dịch vụ vào lịch hẹn. Vui lòng kiểm tra lại danh sách dịch vụ.' });
        }
        
        console.log('Đã thêm', soDichVuDaThem, 'dịch vụ vào lịch hẹn');
        
        // Cập nhật yêu cầu tư vấn
        console.log('Cập nhật yêu cầu tư vấn:', id);
        await thucThiQuery(`
            UPDATE YeuCauTuVan 
            SET TrangThai = 'Đã chốt lịch', 
                MaLichHen = ?,
                MaNhanVienXuLy = ?,
                GhiChu = ?
            WHERE MaYeuCau = ?
        `, [maLichHen, maNhanVienXuLy, ghiChu || null, id]);
        console.log('Đã cập nhật yêu cầu tư vấn');
        
        // Tạo thông báo cho khách hàng
        console.log('Bắt đầu tạo thông báo cho khách hàng');
        try {
            const ThongBao = require('../../models/ThongBao');
            const khachHangList = await thucThiQuery(`
                SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
            `, [maKhachHang]);
            
            const khachHangInfo = khachHangList && khachHangList.length > 0 ? khachHangList[0] : null;
            
            if (khachHangInfo && khachHangInfo.MaNguoiDung) {
                // Lấy danh sách dịch vụ đã chọn
                const dichVuDaChon = await thucThiQuery(`
                    SELECT d.TenDichVu 
                    FROM ChiTietLichHen ctlh
                    JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
                    WHERE ctlh.MaLichHen = ?
                `, [maLichHen]);
                
                const tenDichVu = dichVuDaChon && dichVuDaChon.length > 0 
                    ? dichVuDaChon.map(dv => dv.TenDichVu).join(', ') 
                    : 'Chưa xác định';
                
                // Lấy thông tin nhân viên
                let tenNhanVien = 'Chưa xác định';
                if (maNhanVienInt) {
                    const nhanVienList = await thucThiQuery(`
                        SELECT nd.HoTen 
                        FROM NhanVien n
                        JOIN NguoiDung nd ON n.MaNguoiDung = nd.MaNguoiDung
                        WHERE n.MaNhanVien = ?
                    `, [maNhanVienInt]);
                    if (nhanVienList && nhanVienList.length > 0) {
                        tenNhanVien = nhanVienList[0].HoTen;
                    }
                }
                
                await ThongBao.tao({
                    MaNguoiDung: khachHangInfo.MaNguoiDung,
                    LoaiThongBao: 'LichHen_Moi',
                    TieuDe: 'Lịch hẹn mới đã được tạo',
                    NoiDung: `Lịch hẹn của bạn đã được tạo thành công!\n\nThông tin lịch hẹn:\n- Ngày: ${new Date(ngayHen).toLocaleDateString('vi-VN')}\n- Giờ: ${gioHen}\n- Nhân viên: ${tenNhanVien}\n- Dịch vụ: ${tenDichVu}\n\nVui lòng kiểm tra và xác nhận lịch hẹn.`,
                    LienKet: `/lich-hen/${maLichHen}`
                });
                console.log('Đã tạo thông báo cho khách hàng');
            } else {
                console.warn('Không tìm thấy MaNguoiDung của khách hàng, bỏ qua tạo thông báo');
            }
        } catch (error) {
            console.error('Lỗi khi tạo thông báo (không ảnh hưởng đến việc tạo lịch hẹn):', error);
            // Không return error vì lịch hẹn đã được tạo thành công
        }
        
        console.log('=== Tạo lịch hẹn thành công ===');
        console.log('MaLichHen:', maLichHen);
        console.log('MaKhachHang:', maKhachHang);
        
        res.json({ 
            success: true, 
            message: 'Tạo lịch hẹn thành công! Khách hàng đã nhận được thông báo về lịch hẹn mới.',
            maLichHen: maLichHen
        });
    } catch (error) {
        console.error('=== LỖI API TẠO LỊCH HẸN ===');
        console.error('Error:', error);
        console.error('Stack:', error.stack);
        res.json({ 
            success: false, 
            message: 'Có lỗi xảy ra khi tạo lịch hẹn: ' + (error.message || 'Lỗi không xác định')
        });
    }
});

// API Lấy danh sách nhân viên (JSON - cho dropdowns) - PHẢI ĐẶT TRƯỚC /nhan-vien/:id
router.get('/nhan-vien/list', async (req, res) => {
    try {
        console.log('API /nhan-vien/list được gọi');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        // Lấy tất cả nhân viên (không filter theo TrangThaiLamViec để có thể chọn được)
        const nhanVien = await thucThiQuery(`
            SELECT n.MaNhanVien, nd.HoTen, nd.SoDienThoai, n.ChucVu, n.TrangThaiLamViec
            FROM NhanVien n 
            JOIN NguoiDung nd ON n.MaNguoiDung = nd.MaNguoiDung 
            WHERE nd.TrangThai = 1
            ORDER BY nd.HoTen
        `, []);
        
        console.log('API /nhan-vien/list: Found', nhanVien ? nhanVien.length : 0, 'staff members');
        
        // Đảm bảo trả về JSON
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.json({ success: true, nhanVien: nhanVien || [] });
    } catch (error) {
        console.error('Lỗi API danh sách nhân viên (JSON):', error);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.json({ success: false, message: 'Có lỗi xảy ra: ' + error.message, nhanVien: [] });
    }
});

router.get('/nhan-vien', async (req, res) => {
    try {
        const { timKiem } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        let sql = `
            SELECT n.*, nd.HoTen, nd.SoDienThoai, nd.Email
            FROM NhanVien n 
            JOIN NguoiDung nd ON n.MaNguoiDung = nd.MaNguoiDung 
            WHERE 1=1
        `;
        const params = [];
        
        if (timKiem && timKiem.trim()) {
            sql += ` AND (nd.HoTen LIKE ? OR nd.SoDienThoai LIKE ? OR n.ChucVu LIKE ?)`;
            const searchTerm = `%${timKiem.trim()}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        sql += ` ORDER BY nd.HoTen`;
        
        let nhanVien = await thucThiQuery(sql, params);
        
        // Filter theo tìm kiếm nếu cần (client-side fallback)
        if (timKiem && timKiem.trim() && nhanVien) {
            const searchTerm = timKiem.toLowerCase().trim();
            nhanVien = nhanVien.filter(nv => {
                return (
                    (nv.HoTen && nv.HoTen.toLowerCase().includes(searchTerm)) ||
                    (nv.SoDienThoai && nv.SoDienThoai.includes(searchTerm)) ||
                    (nv.ChucVu && nv.ChucVu.toLowerCase().includes(searchTerm))
                );
            });
        }
        
        // Tính thống kê
        const tongNhanVien = await thucThiQuery('SELECT COUNT(*) as count FROM NhanVien', []);
        const dangLam = await thucThiQuery('SELECT COUNT(*) as count FROM NhanVien WHERE TrangThaiLamViec = 1', []);
        const nghiViec = await thucThiQuery('SELECT COUNT(*) as count FROM NhanVien WHERE TrangThaiLamViec = 0', []);
        
        res.render('admin/partials/nhanVien', {
            nhanVien: nhanVien || [],
            stats: {
                tongNhanVien: tongNhanVien[0]?.count || 0,
                dangLam: dangLam[0]?.count || 0,
                nghiViec: nghiViec[0]?.count || 0
            },
            filters: {
                timKiem: timKiem || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API danh sách nhân viên:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách nhân viên</div>');
    }
});

// API Lấy danh sách khách hàng (JSON - cho dropdowns) - PHẢI ĐẶT TRƯỚC /khach-hang/:id
router.get('/khach-hang/list', async (req, res) => {
    try {
        console.log('API /khach-hang/list được gọi');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        const khachHang = await thucThiQuery(`
            SELECT kh.MaKhachHang, nd.HoTen, nd.SoDienThoai, nd.Email
            FROM KhachHang kh
            JOIN NguoiDung nd ON kh.MaNguoiDung = nd.MaNguoiDung
            WHERE nd.TrangThai = 1
            ORDER BY nd.HoTen
        `, []);
        
        console.log('API /khach-hang/list: Found', khachHang ? khachHang.length : 0, 'customers');
        
        // Đảm bảo trả về JSON
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.json({ success: true, khachHang: khachHang || [] });
    } catch (error) {
        console.error('Lỗi API danh sách khách hàng (JSON):', error);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.json({ success: false, message: 'Có lỗi xảy ra: ' + error.message, khachHang: [] });
    }
});

// API Lấy danh sách khách hàng (HTML)
router.get('/khach-hang', async (req, res) => {
    try {
        const { timKiem } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        let sql = `
            SELECT kh.*, nd.HoTen, nd.SoDienThoai, nd.Email, nd.TrangThai,
                   (SELECT COUNT(*) FROM DonHang WHERE MaKhachHang = kh.MaKhachHang) AS SoDonHang,
                   (SELECT COUNT(*) FROM LichHen WHERE MaKhachHang = kh.MaKhachHang) AS SoLichHen
            FROM KhachHang kh
            JOIN NguoiDung nd ON kh.MaNguoiDung = nd.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        if (timKiem && timKiem.trim()) {
            sql += ` AND (nd.HoTen LIKE ? OR nd.SoDienThoai LIKE ? OR nd.Email LIKE ?)`;
            const searchTerm = `%${timKiem.trim()}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        sql += ` ORDER BY nd.HoTen`;
        
        let khachHang = await thucThiQuery(sql, params);
        
        // Filter theo tìm kiếm nếu cần (client-side fallback)
        if (timKiem && timKiem.trim() && khachHang) {
            const searchTerm = timKiem.toLowerCase().trim();
            khachHang = khachHang.filter(kh => {
                return (
                    (kh.HoTen && kh.HoTen.toLowerCase().includes(searchTerm)) ||
                    (kh.SoDienThoai && kh.SoDienThoai.includes(searchTerm)) ||
                    (kh.Email && kh.Email.toLowerCase().includes(searchTerm))
                );
            });
        }
        
        // Tính thống kê
        const tongKhachHang = await thucThiQuery('SELECT COUNT(*) as count FROM KhachHang', []);
        const khachHangMoiThang = await thucThiQuery(`
            SELECT COUNT(*) as count 
            FROM KhachHang kh
            JOIN NguoiDung nd ON kh.MaNguoiDung = nd.MaNguoiDung
            WHERE MONTH(nd.NgayTao) = MONTH(CURDATE()) AND YEAR(nd.NgayTao) = YEAR(CURDATE())
        `, []);
        const tongDiemTichLuy = await thucThiQuery('SELECT SUM(DiemTichLuy) as total FROM KhachHang', []);
        
        res.render('admin/partials/khachHang', {
            khachHang: khachHang || [],
            stats: {
                tongKhachHang: tongKhachHang[0]?.count || 0,
                khachHangMoiThang: khachHangMoiThang[0]?.count || 0,
                tongDiemTichLuy: tongDiemTichLuy[0]?.total || 0
            },
            filters: {
                timKiem: timKiem || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API danh sách khách hàng:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách khách hàng</div>');
    }
});

// API Lấy danh sách sản phẩm (cho dropdown) - PHẢI ĐẶT TRƯỚC /san-pham/:id
router.get('/san-pham/list', async (req, res) => {
    try {
        const SanPham = require('../../models/SanPham');
        const sanPham = await SanPham.layTatCa();
        
        res.json({ success: true, sanPham: sanPham || [] });
    } catch (error) {
        console.error('Lỗi API danh sách sản phẩm:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra', sanPham: [] });
    }
});

// API Lịch hẹn
router.get('/lich-hen', async (req, res) => {
    try {
        const { ngay, trangThai, maNhanVien } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        let sql = `
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien,
                   COUNT(DISTINCT ctlh.MaDichVu) AS SoDichVu
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            WHERE 1=1
        `;
        const params = [];
        
        if (ngay) {
            sql += ' AND DATE(lh.NgayHen) = ?';
            params.push(ngay);
        }
        
        if (trangThai && trangThai !== 'all') {
            sql += ' AND lh.TrangThai = ?';
            params.push(trangThai);
        }
        
        if (maNhanVien && maNhanVien !== 'all') {
            sql += ' AND lh.MaNhanVien = ?';
            params.push(parseInt(maNhanVien));
        }
        
        sql += ' GROUP BY lh.MaLichHen ORDER BY lh.NgayHen DESC, lh.GioHen DESC';
        
        const lichHen = await thucThiQuery(sql, params);
        
        // Tính thống kê
        const tongLichHen = await thucThiQuery('SELECT COUNT(*) as count FROM LichHen', []);
        const choXacNhan = await thucThiQuery('SELECT COUNT(*) as count FROM LichHen WHERE TrangThai = ?', ['Chờ xác nhận']);
        const daXacNhan = await thucThiQuery('SELECT COUNT(*) as count FROM LichHen WHERE TrangThai = ?', ['Đã xác nhận']);
        const hoanThanhHomNay = await thucThiQuery('SELECT COUNT(*) as count FROM LichHen WHERE TrangThai = ? AND DATE(NgayHen) = CURDATE()', ['Hoàn thành']);
        
        res.render('admin/partials/lichHen', {
            lichHen: lichHen || [],
            stats: {
                tongLichHen: tongLichHen[0]?.count || 0,
                choXacNhan: choXacNhan[0]?.count || 0,
                daXacNhan: daXacNhan[0]?.count || 0,
                hoanThanhHomNay: hoanThanhHomNay[0]?.count || 0
            },
            filters: {
                ngay: ngay || '',
                trangThai: trangThai || 'all',
                maNhanVien: maNhanVien || 'all'
            }
        });
    } catch (error) {
        console.error('Lỗi API lịch hẹn:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách lịch hẹn</div>');
    }
});

// API Lấy chi tiết lịch hẹn (JSON)
router.get('/lich-hen/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const LichHen = require('../../models/LichHen');
        const lichHen = await LichHen.layChiTiet(id);
        
        if (!lichHen) {
            return res.json({ success: false, message: 'Không tìm thấy lịch hẹn' });
        }
        
        res.json({ success: true, lichHen });
    } catch (error) {
        console.error('Lỗi API chi tiết lịch hẹn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Lấy lịch hẹn theo calendar (theo tháng)
router.get('/lich-hen/calendar', async (req, res) => {
    try {
        const { year, month } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const endDate = `${year}-${String(month).padStart(2, '0')}-31`;
        
        const lichHen = await thucThiQuery(`
            SELECT DATE(lh.NgayHen) AS Ngay, COUNT(*) AS SoLuong
            FROM LichHen lh
            WHERE DATE(lh.NgayHen) >= ? AND DATE(lh.NgayHen) <= ? 
            AND lh.TrangThai != 'Hủy'
            GROUP BY DATE(lh.NgayHen)
        `, [startDate, endDate]);
        
        // Chuyển đổi thành object với key là ngày
        const lichHenByDate = {};
        lichHen.forEach(item => {
            lichHenByDate[item.Ngay] = item.SoLuong;
        });
        
        res.json({ success: true, lichHen: lichHenByDate });
    } catch (error) {
        console.error('Lỗi API calendar lịch hẹn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra', lichHen: {} });
    }
});

// API Tạo lịch hẹn mới
router.post('/lich-hen', async (req, res) => {
    try {
        const { maKhachHang, khachHangMoi, maNhanVien, ngayHen, gioHen, maDichVu, ghiChu } = req.body;
        const LichHen = require('../../models/LichHen');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const bcrypt = require('bcryptjs');
        
        if ((!maKhachHang && !khachHangMoi) || !ngayHen || !gioHen || !maDichVu || (Array.isArray(maDichVu) && maDichVu.length === 0)) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        let finalMaKhachHang = maKhachHang;
        
        // Tạo khách hàng mới nếu cần
        if (!maKhachHang && khachHangMoi) {
            const { hoTen, soDienThoai, email } = khachHangMoi;
            
            if (!hoTen || !soDienThoai) {
                return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin khách hàng' });
            }
            
            // Kiểm tra số điện thoại đã tồn tại chưa
            const [existingUser] = await thucThiQuery(`
                SELECT nd.*, kh.MaKhachHang
                FROM NguoiDung nd
                LEFT JOIN KhachHang kh ON nd.MaNguoiDung = kh.MaNguoiDung
                WHERE nd.SoDienThoai = ?
                LIMIT 1
            `, [soDienThoai]);
            
            if (existingUser && existingUser.MaKhachHang) {
                // Sử dụng khách hàng đã tồn tại
                finalMaKhachHang = existingUser.MaKhachHang;
            } else {
                // Tạo tài khoản mới
                const matKhauHash = await bcrypt.hash(soDienThoai.replace(/\s+/g, ''), 10);
                
                const resultND = await thucThiQuery(`
                    INSERT INTO NguoiDung (TenDangNhap, MatKhau, HoTen, SoDienThoai, Email, VaiTro)
                    VALUES (?, ?, ?, ?, ?, 'KhachHang')
                `, [
                    soDienThoai.replace(/\s+/g, ''),
                    matKhauHash,
                    hoTen,
                    soDienThoai,
                    email || null
                ]);
                
                if (!resultND || !resultND.insertId) {
                    return res.json({ success: false, message: 'Không thể tạo tài khoản khách hàng' });
                }
                
                const resultKH = await thucThiQuery(`
                    INSERT INTO KhachHang (MaNguoiDung)
                    VALUES (?)
                `, [resultND.insertId]);
                
                if (!resultKH || !resultKH.insertId) {
                    return res.json({ success: false, message: 'Không thể tạo thông tin khách hàng' });
                }
                
                finalMaKhachHang = resultKH.insertId;
            }
        }
        
        // Tạo lịch hẹn
        const maLichHen = await LichHen.tao({
            MaKhachHang: parseInt(finalMaKhachHang),
            MaNhanVien: maNhanVien ? parseInt(maNhanVien) : null,
            NgayHen: ngayHen,
            GioHen: gioHen,
            TrangThai: 'Chờ xác nhận',
            GhiChu: ghiChu || null
        });
        
        // Thêm chi tiết dịch vụ
        const maDichVuArray = Array.isArray(maDichVu) ? maDichVu : [maDichVu];
        for (const maDV of maDichVuArray) {
            const maDVInt = parseInt(maDV);
            if (isNaN(maDVInt) || maDVInt <= 0) continue;
            
            const [dv] = await thucThiQuery(`
                SELECT GiaTien FROM DichVu WHERE MaDichVu = ? AND TrangThai = 1
            `, [maDVInt]);
            
            if (dv) {
                await LichHen.themChiTiet(maLichHen, maDVInt, parseFloat(dv.GiaTien) || 0);
            }
        }
        
        // Tạo thông báo cho khách hàng
        try {
            const khachHangList = await thucThiQuery(`
                SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
            `, [finalMaKhachHang]);
            
            const khachHangInfo = khachHangList && khachHangList.length > 0 ? khachHangList[0] : null;
            
            if (khachHangInfo && khachHangInfo.MaNguoiDung) {
                const ThongBao = require('../../models/ThongBao');
                await ThongBao.tao({
                    MaNguoiDung: khachHangInfo.MaNguoiDung,
                    LoaiThongBao: 'LichHen_Moi',
                    TieuDe: 'Lịch hẹn mới đã được tạo',
                    NoiDung: `Lịch hẹn của bạn đã được tạo thành công!\n\nNgày: ${new Date(ngayHen).toLocaleDateString('vi-VN')}\nGiờ: ${gioHen}\n\nVui lòng kiểm tra và xác nhận lịch hẹn.`,
                    LienKet: `/lich-hen/${maLichHen}`
                });
            }
        } catch (notifError) {
            console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
        }
        
        res.json({ 
            success: true, 
            message: khachHangMoi ? 'Tạo khách hàng và lịch hẹn thành công!' : 'Tạo lịch hẹn thành công!', 
            maLichHen 
        });
    } catch (error) {
        console.error('Lỗi API tạo lịch hẹn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi tạo lịch hẹn: ' + error.message });
    }
});

// API Sửa lịch hẹn
router.put('/lich-hen/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { maKhachHang, maNhanVien, ngayHen, gioHen, maDichVu, ghiChu } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        if (!maKhachHang || !ngayHen || !gioHen) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        // Cập nhật thông tin lịch hẹn
        await thucThiQuery(`
            UPDATE LichHen 
            SET MaKhachHang = ?, MaNhanVien = ?, NgayHen = ?, GioHen = ?, GhiChu = ?
            WHERE MaLichHen = ?
        `, [
            parseInt(maKhachHang),
            maNhanVien ? parseInt(maNhanVien) : null,
            ngayHen,
            gioHen,
            ghiChu || null,
            id
        ]);
        
        // Cập nhật dịch vụ nếu có
        if (maDichVu && Array.isArray(maDichVu) && maDichVu.length > 0) {
            // Xóa chi tiết cũ
            await thucThiQuery('DELETE FROM ChiTietLichHen WHERE MaLichHen = ?', [id]);
            
            // Thêm chi tiết mới
            const LichHen = require('../../models/LichHen');
            for (const maDV of maDichVu) {
                const maDVInt = parseInt(maDV);
                if (isNaN(maDVInt) || maDVInt <= 0) continue;
                
                const [dv] = await thucThiQuery(`
                    SELECT GiaTien FROM DichVu WHERE MaDichVu = ? AND TrangThai = 1
                `, [maDVInt]);
                
                if (dv) {
                    await LichHen.themChiTiet(id, maDVInt, parseFloat(dv.GiaTien) || 0);
                }
            }
        }
        
        res.json({ success: true, message: 'Cập nhật lịch hẹn thành công!' });
    } catch (error) {
        console.error('Lỗi API sửa lịch hẹn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi sửa lịch hẹn' });
    }
});

// API Cập nhật trạng thái lịch hẹn
router.put('/lich-hen/:id/trang-thai', async (req, res) => {
    try {
        const { id } = req.params;
        const { trangThai } = req.body;
        const LichHen = require('../../models/LichHen');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        if (!trangThai) {
            return res.json({ success: false, message: 'Vui lòng chọn trạng thái' });
        }
        
        await LichHen.capNhatTrangThai(id, trangThai);
        
        // Tạo thông báo cho khách hàng
        try {
            const [lichHenInfo] = await thucThiQuery(`
                SELECT k.MaNguoiDung, lh.NgayHen, lh.GioHen 
                FROM LichHen lh
                JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
                WHERE lh.MaLichHen = ?
            `, [id]);
            
            if (lichHenInfo && lichHenInfo.MaNguoiDung) {
                const ThongBao = require('../../models/ThongBao');
                const messages = {
                    'Đã xác nhận': 'Lịch hẹn của bạn đã được xác nhận',
                    'Đang thực hiện': 'Lịch hẹn của bạn đang được thực hiện',
                    'Hoàn thành': 'Lịch hẹn của bạn đã hoàn thành',
                    'Hủy': 'Lịch hẹn của bạn đã bị hủy'
                };
                
                if (messages[trangThai]) {
                    await ThongBao.tao({
                        MaNguoiDung: lichHenInfo.MaNguoiDung,
                        LoaiThongBao: trangThai === 'Hủy' ? 'LichHen_Huy' : 'LichHen_CapNhat',
                        TieuDe: messages[trangThai],
                        NoiDung: `Lịch hẹn #${id} của bạn đã được cập nhật trạng thái: ${trangThai}`,
                        LienKet: `/lich-hen/${id}`
                    });
                }
            }
        } catch (notifError) {
            console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
        }
        
        res.json({ success: true, message: 'Cập nhật trạng thái thành công' });
    } catch (error) {
        console.error('Lỗi API cập nhật trạng thái lịch hẹn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi cập nhật' });
    }
});

// API Xóa lịch hẹn
router.delete('/lich-hen/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const LichHen = require('../../models/LichHen');
        
        // Kiểm tra lịch hẹn có tồn tại không
        const lichHen = await LichHen.layTheoId(id);
        if (!lichHen) {
            return res.json({ success: false, message: 'Không tìm thấy lịch hẹn' });
        }
        
        // Chỉ cho phép xóa nếu trạng thái là "Chờ xác nhận" hoặc "Hủy"
        if (lichHen.TrangThai !== 'Chờ xác nhận' && lichHen.TrangThai !== 'Hủy') {
            return res.json({ success: false, message: 'Chỉ có thể xóa lịch hẹn ở trạng thái "Chờ xác nhận" hoặc "Hủy"' });
        }
        
        await LichHen.xoa(id);
        
        res.json({ success: true, message: 'Xóa lịch hẹn thành công!' });
    } catch (error) {
        console.error('Lỗi API xóa lịch hẹn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi xóa lịch hẹn' });
    }
});

// API Quản lý đơn hàng & hóa đơn (gộp)
router.get('/quan-ly-hoa-don', async (req, res) => {
    try {
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        
        // Load đơn hàng
        let sqlDonHang = `
            SELECT dh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM DonHang dh
            LEFT JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON dh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            ORDER BY dh.NgayDat DESC
        `;
        const donHang = await thucThiQuery(sqlDonHang, []);
        
        // Tính thống kê đơn hàng
        const tongDonHang = await thucThiQuery('SELECT COUNT(*) as count FROM DonHang', []);
        const choXuLyDH = await thucThiQuery('SELECT COUNT(*) as count FROM DonHang WHERE TrangThai = ?', ['Chờ xử lý']);
        const dangGiaoHang = await thucThiQuery('SELECT COUNT(*) as count FROM DonHang WHERE TrangThai = ?', ['Đang giao hàng']);
        const tongDoanhThuDH = await thucThiQuery('SELECT SUM(ThanhTien) as total FROM DonHang WHERE TrangThai = ?', ['Hoàn thành']);
        
        // Load hóa đơn dịch vụ
        let hoaDon = await HoaDonDichVu.layTatCa();
        
        // Tính thống kê hóa đơn
        const tongHoaDon = await thucThiQuery('SELECT COUNT(*) as count FROM HoaDonDichVu', []);
        const chuaThanhToan = await thucThiQuery('SELECT COUNT(*) as count FROM HoaDonDichVu WHERE TrangThai = ?', ['Chưa thanh toán']);
        const daThanhToan = await thucThiQuery('SELECT COUNT(*) as count FROM HoaDonDichVu WHERE TrangThai = ?', ['Đã thanh toán']);
        const tongDoanhThuHD = await thucThiQuery('SELECT SUM(ThanhTien) as total FROM HoaDonDichVu WHERE TrangThai = ?', ['Đã thanh toán']);
        
        res.render('admin/partials/quanLyHoaDon', {
            donHang: donHang || [],
            hoaDon: hoaDon || [],
            statsDonHang: {
                tongDonHang: tongDonHang[0]?.count || 0,
                choXuLy: choXuLyDH[0]?.count || 0,
                dangGiaoHang: dangGiaoHang[0]?.count || 0,
                tongDoanhThu: tongDoanhThuDH[0]?.total || 0
            },
            statsHoaDon: {
                tongHoaDon: tongHoaDon[0]?.count || 0,
                chuaThanhToan: chuaThanhToan[0]?.count || 0,
                daThanhToan: daThanhToan[0]?.count || 0,
                tongDoanhThu: tongDoanhThuHD[0]?.total || 0
            },
            filtersDonHang: {
                trangThai: 'all',
                ngayBatDau: '',
                ngayKetThuc: '',
                giaMin: '',
                giaMax: '',
                sapXep: 'ngay-moi'
            },
            filtersHoaDon: {
                trangThai: 'all',
                ngayBatDau: '',
                ngayKetThuc: '',
                timKiem: ''
            }
        });
    } catch (error) {
        console.error('Lỗi API quản lý hóa đơn:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải dữ liệu</div>');
    }
});

// API Đơn hàng
router.get('/don-hang', async (req, res) => {
    try {
        const { trangThai, ngayBatDau, ngayKetThuc, giaMin, giaMax, sapXep } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        let sql = `
            SELECT dh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM DonHang dh
            LEFT JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON dh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        if (trangThai) {
            sql += ' AND dh.TrangThai = ?';
            params.push(trangThai);
        }
        
        if (ngayBatDau) {
            sql += ' AND DATE(dh.NgayDat) >= ?';
            params.push(ngayBatDau);
        }
        if (ngayKetThuc) {
            sql += ' AND DATE(dh.NgayDat) <= ?';
            params.push(ngayKetThuc);
        }
        
        if (giaMin) {
            sql += ' AND dh.ThanhTien >= ?';
            params.push(parseFloat(giaMin));
        }
        if (giaMax) {
            sql += ' AND dh.ThanhTien <= ?';
            params.push(parseFloat(giaMax));
        }
        
        if (sapXep === 'ngay-moi') {
            sql += ' ORDER BY dh.NgayDat DESC';
        } else if (sapXep === 'ngay-cu') {
            sql += ' ORDER BY dh.NgayDat ASC';
        } else if (sapXep === 'gia-cao') {
            sql += ' ORDER BY dh.ThanhTien DESC';
        } else if (sapXep === 'gia-thap') {
            sql += ' ORDER BY dh.ThanhTien ASC';
        } else {
            sql += ' ORDER BY dh.NgayDat DESC';
        }
        
        const donHang = await thucThiQuery(sql, params);
        
        // Tính thống kê
        const tongDonHang = await thucThiQuery('SELECT COUNT(*) as count FROM DonHang', []);
        const choXuLyDH = await thucThiQuery('SELECT COUNT(*) as count FROM DonHang WHERE TrangThai = ?', ['Chờ xử lý']);
        const dangGiaoHang = await thucThiQuery('SELECT COUNT(*) as count FROM DonHang WHERE TrangThai = ?', ['Đang giao hàng']);
        const tongDoanhThuDH = await thucThiQuery('SELECT SUM(ThanhTien) as total FROM DonHang WHERE TrangThai = ?', ['Hoàn thành']);
        
        res.render('admin/partials/donHang', {
            donHang: donHang || [],
            stats: {
                tongDonHang: tongDonHang[0]?.count || 0,
                choXuLy: choXuLyDH[0]?.count || 0,
                dangGiaoHang: dangGiaoHang[0]?.count || 0,
                tongDoanhThu: tongDoanhThuDH[0]?.total || 0
            },
            filters: {
                trangThai: trangThai || 'all',
                ngayBatDau: ngayBatDau || '',
                ngayKetThuc: ngayKetThuc || '',
                giaMin: giaMin || '',
                giaMax: giaMax || '',
                sapXep: sapXep || 'ngay-moi'
            }
        });
    } catch (error) {
        console.error('Lỗi API đơn hàng:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách đơn hàng</div>');
    }
});

// API Lấy chi tiết đơn hàng (JSON)
router.get('/don-hang/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DonHang = require('../../models/DonHang');
        const donHang = await DonHang.layChiTiet(id);
        
        if (!donHang) {
            return res.json({ success: false, message: 'Không tìm thấy đơn hàng' });
        }
        
        res.json({ success: true, donHang });
    } catch (error) {
        console.error('Lỗi API chi tiết đơn hàng:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Cập nhật trạng thái đơn hàng
router.put('/don-hang/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { trangThai, ghiChu } = req.body;
        const DonHang = require('../../models/DonHang');
        
        if (!trangThai) {
            return res.json({ success: false, message: 'Vui lòng chọn trạng thái' });
        }
        
        await DonHang.capNhatTrangThai(id, trangThai);
        
        // Cập nhật ghi chú nếu có
        if (ghiChu !== undefined) {
            const { thucThiQuery } = require('../../config/ketNoiDatabase');
            await thucThiQuery(`
                UPDATE DonHang SET GhiChu = ? WHERE MaDonHang = ?
            `, [ghiChu || null, id]);
        }
        
        // Tạo thông báo cho khách hàng nếu trạng thái thay đổi
        try {
            const { thucThiQuery } = require('../../config/ketNoiDatabase');
            const donHangInfo = await thucThiQuery(`
                SELECT k.MaNguoiDung FROM DonHang dh
                JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
                WHERE dh.MaDonHang = ?
            `, [id]);
            
            if (donHangInfo && donHangInfo.length > 0 && donHangInfo[0].MaNguoiDung) {
                const ThongBao = require('../../models/ThongBao');
                const messages = {
                    'Đang xử lý': 'Đơn hàng của bạn đang được xử lý',
                    'Đang giao hàng': 'Đơn hàng của bạn đang được giao',
                    'Hoàn thành': 'Đơn hàng của bạn đã hoàn thành',
                    'Hủy': 'Đơn hàng của bạn đã bị hủy'
                };
                
                if (messages[trangThai]) {
                    await ThongBao.tao({
                        MaNguoiDung: donHangInfo[0].MaNguoiDung,
                        LoaiThongBao: 'DonHang_CapNhat',
                        TieuDe: messages[trangThai],
                        NoiDung: `Đơn hàng #${id} của bạn đã được cập nhật trạng thái: ${trangThai}`,
                        LienKet: `/don-hang/${id}`
                    });
                }
            }
        } catch (notifError) {
            console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
        }
        
        res.json({ success: true, message: 'Cập nhật trạng thái thành công' });
    } catch (error) {
        console.error('Lỗi API cập nhật đơn hàng:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi cập nhật' });
    }
});

// API Tạo đơn hàng mới
router.post('/don-hang', async (req, res) => {
    try {
        const { maKhachHang, maNhanVien, tongTien, giamGia, thanhTien, phuongThucThanhToan, ghiChu, chiTiet } = req.body;
        const DonHang = require('../../models/DonHang');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const maNhanVienXuLy = req.session.nguoiDung?.ThongTinChiTiet?.MaNhanVien || null;
        
        if (!maKhachHang || !chiTiet || !Array.isArray(chiTiet) || chiTiet.length === 0) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        // Kiểm tra số lượng tồn kho
        for (const ct of chiTiet) {
            const [sp] = await thucThiQuery(`
                SELECT SoLuongTon FROM SanPham WHERE MaSanPham = ? AND TrangThai = 1
            `, [ct.maSanPham]);
            
            if (!sp || sp.SoLuongTon < ct.soLuong) {
                return res.json({ 
                    success: false, 
                    message: `Sản phẩm không đủ tồn kho (Yêu cầu: ${ct.soLuong}, Tồn: ${sp?.SoLuongTon || 0})` 
                });
            }
        }
        
        // Tạo đơn hàng
        const maDonHang = await DonHang.tao({
            MaKhachHang: parseInt(maKhachHang),
            MaNhanVien: maNhanVien ? parseInt(maNhanVien) : maNhanVienXuLy,
            TongTien: parseFloat(tongTien) || 0,
            GiamGia: parseFloat(giamGia) || 0,
            ThanhTien: parseFloat(thanhTien) || 0,
            PhuongThucThanhToan: phuongThucThanhToan || null,
            TrangThai: 'Chờ xử lý',
            GhiChu: ghiChu || null
        });
        
        // Thêm chi tiết đơn hàng
        for (const ct of chiTiet) {
            await DonHang.themChiTiet(
                maDonHang,
                parseInt(ct.maSanPham),
                parseInt(ct.soLuong),
                parseFloat(ct.donGia)
            );
        }
        
        // Tạo thông báo cho khách hàng
        try {
            const [khachHangInfo] = await thucThiQuery(`
                SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
            `, [maKhachHang]);
            
            if (khachHangInfo && khachHangInfo.MaNguoiDung) {
                const ThongBao = require('../../models/ThongBao');
                await ThongBao.tao({
                    MaNguoiDung: khachHangInfo.MaNguoiDung,
                    LoaiThongBao: 'DonHang_Moi',
                    TieuDe: 'Đơn hàng mới đã được tạo',
                    NoiDung: `Đơn hàng #${maDonHang} của bạn đã được tạo thành công với tổng tiền ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(thanhTien)}`,
                    LienKet: `/don-hang/${maDonHang}`
                });
            }
        } catch (notifError) {
            console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
        }
        
        res.json({ 
            success: true, 
            message: 'Tạo đơn hàng thành công!',
            maDonHang 
        });
    } catch (error) {
        console.error('Lỗi API tạo đơn hàng:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi tạo đơn hàng: ' + error.message });
    }
});

// API Xóa/Hủy đơn hàng
router.delete('/don-hang/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        // Lấy thông tin đơn hàng trước khi xóa
        const [donHang] = await thucThiQuery(`
            SELECT dh.*, k.MaNguoiDung 
            FROM DonHang dh
            LEFT JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
            WHERE dh.MaDonHang = ?
        `, [id]);
        
        if (!donHang) {
            return res.json({ success: false, message: 'Không tìm thấy đơn hàng' });
        }
        
        // Nếu đơn hàng đã hoàn thành hoặc đã hủy, không cho xóa
        if (donHang.TrangThai === 'Hoàn thành') {
            return res.json({ success: false, message: 'Không thể hủy đơn hàng đã hoàn thành' });
        }
        
        if (donHang.TrangThai === 'Hủy') {
            return res.json({ success: false, message: 'Đơn hàng đã bị hủy' });
        }
        
        // Hoàn trả số lượng tồn kho
        const chiTiet = await thucThiQuery(`
            SELECT MaSanPham, SoLuong FROM ChiTietDonHang WHERE MaDonHang = ?
        `, [id]);
        
        for (const ct of chiTiet) {
            await thucThiQuery(`
                UPDATE SanPham SET SoLuongTon = SoLuongTon + ? WHERE MaSanPham = ?
            `, [ct.SoLuong, ct.MaSanPham]);
        }
        
        // Cập nhật trạng thái thành "Hủy" thay vì xóa
        await thucThiQuery(`
            UPDATE DonHang SET TrangThai = 'Hủy' WHERE MaDonHang = ?
        `, [id]);
        
        // Tạo thông báo cho khách hàng
        if (donHang.MaNguoiDung) {
            try {
                const ThongBao = require('../../models/ThongBao');
                await ThongBao.tao({
                    MaNguoiDung: donHang.MaNguoiDung,
                    LoaiThongBao: 'DonHang_Huy',
                    TieuDe: 'Đơn hàng đã bị hủy',
                    NoiDung: `Đơn hàng #${id} của bạn đã bị hủy`,
                    LienKet: `/don-hang/${id}`
                });
            } catch (notifError) {
                console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
            }
        }
        
        res.json({ success: true, message: 'Hủy đơn hàng thành công!' });
    } catch (error) {
        console.error('Lỗi API hủy đơn hàng:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi hủy đơn hàng' });
    }
});

// API Hóa đơn dịch vụ
router.get('/hoa-don-dich-vu', async (req, res) => {
    try {
        const { trangThai, ngayBatDau, ngayKetThuc, timKiem } = req.query;
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        
        let hoaDon = await HoaDonDichVu.layTatCa(null, trangThai && trangThai !== 'all' ? trangThai : null);
        
        // Filter theo ngày
        if (ngayBatDau || ngayKetThuc) {
            hoaDon = hoaDon.filter(hd => {
                const ngayLap = new Date(hd.NgayLap);
                if (ngayBatDau && ngayLap < new Date(ngayBatDau)) return false;
                if (ngayKetThuc && ngayLap > new Date(ngayKetThuc + 'T23:59:59')) return false;
                return true;
            });
        }
        
        // Filter theo tìm kiếm
        if (timKiem && timKiem.trim()) {
            const searchTerm = timKiem.toLowerCase().trim();
            hoaDon = hoaDon.filter(hd => {
                return (
                    hd.MaHoaDon.toString().includes(searchTerm) ||
                    (hd.TenKhachHang && hd.TenKhachHang.toLowerCase().includes(searchTerm)) ||
                    (hd.SDTKhachHang && hd.SDTKhachHang.includes(searchTerm)) ||
                    (hd.MaLichHen && hd.MaLichHen.toString().includes(searchTerm))
                );
            });
        }
        
        // Tính thống kê
        const tongHoaDon = await thucThiQuery('SELECT COUNT(*) as count FROM HoaDonDichVu', []);
        const chuaThanhToan = await thucThiQuery('SELECT COUNT(*) as count FROM HoaDonDichVu WHERE TrangThai = ?', ['Chưa thanh toán']);
        const daThanhToan = await thucThiQuery('SELECT COUNT(*) as count FROM HoaDonDichVu WHERE TrangThai = ?', ['Đã thanh toán']);
        const tongDoanhThuHD = await thucThiQuery('SELECT SUM(ThanhTien) as total FROM HoaDonDichVu WHERE TrangThai = ?', ['Đã thanh toán']);
        
        res.render('admin/partials/hoaDonDichVu', {
            hoaDon: hoaDon || [],
            stats: {
                tongHoaDon: tongHoaDon[0]?.count || 0,
                chuaThanhToan: chuaThanhToan[0]?.count || 0,
                daThanhToan: daThanhToan[0]?.count || 0,
                tongDoanhThu: tongDoanhThuHD[0]?.total || 0
            },
            filters: {
                trangThai: trangThai || 'all',
                ngayBatDau: ngayBatDau || '',
                ngayKetThuc: ngayKetThuc || '',
                timKiem: timKiem || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API hóa đơn dịch vụ:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách hóa đơn</div>');
    }
});

// API Lấy chi tiết hóa đơn dịch vụ (JSON)
router.get('/hoa-don-dich-vu/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        const hoaDon = await HoaDonDichVu.layChiTiet(id);
        
        if (!hoaDon) {
            return res.json({ success: false, message: 'Không tìm thấy hóa đơn' });
        }
        
        res.json({ success: true, hoaDon });
    } catch (error) {
        console.error('Lỗi API chi tiết hóa đơn dịch vụ:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Tạo hóa đơn từ lịch hẹn
router.post('/hoa-don-dich-vu/tao-tu-lich-hen/:maLichHen', async (req, res) => {
    try {
        const { maLichHen } = req.params;
        const { giamGia, phuongThucThanhToan, ghiChu } = req.body;
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        const LichHen = require('../../models/LichHen');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        // Kiểm tra lịch hẹn đã có hóa đơn chưa
        const existingHoaDon = await HoaDonDichVu.kiemTraLichHen(maLichHen);
        if (existingHoaDon) {
            return res.json({ success: false, message: 'Lịch hẹn này đã có hóa đơn rồi' });
        }
        
        // Lấy thông tin lịch hẹn
        const lichHen = await LichHen.layChiTiet(maLichHen);
        if (!lichHen) {
            return res.json({ success: false, message: 'Không tìm thấy lịch hẹn' });
        }
        
        if (lichHen.TrangThai !== 'Hoàn thành') {
            return res.json({ success: false, message: 'Chỉ có thể tạo hóa đơn từ lịch hẹn đã hoàn thành' });
        }
        
        // Tính tổng tiền từ chi tiết dịch vụ
        let tongTien = 0;
        if (lichHen.ChiTietDichVu && lichHen.ChiTietDichVu.length > 0) {
            tongTien = lichHen.ChiTietDichVu.reduce((sum, dv) => sum + (parseFloat(dv.GiaTien) || 0), 0);
        }
        
        const giamGiaValue = parseFloat(giamGia) || 0;
        const thanhTien = Math.max(0, tongTien - giamGiaValue);
        
        // Tạo hóa đơn
        const maHoaDon = await HoaDonDichVu.tao({
            MaLichHen: parseInt(maLichHen),
            MaKhachHang: lichHen.MaKhachHang,
            MaNhanVien: lichHen.MaNhanVien,
            TongTien: tongTien,
            GiamGia: giamGiaValue,
            ThanhTien: thanhTien,
            PhuongThucThanhToan: phuongThucThanhToan || null,
            TrangThai: 'Chưa thanh toán',
            GhiChu: ghiChu || null
        });
        
        // Thêm chi tiết hóa đơn
        if (lichHen.ChiTietDichVu && lichHen.ChiTietDichVu.length > 0) {
            for (const dv of lichHen.ChiTietDichVu) {
                await HoaDonDichVu.themChiTiet(
                    maHoaDon,
                    dv.MaDichVu,
                    parseFloat(dv.GiaTien) || 0,
                    dv.GhiChu || null
                );
            }
        }
        
        // Tạo thông báo cho khách hàng
        try {
            const [khachHangInfo] = await thucThiQuery(`
                SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
            `, [lichHen.MaKhachHang]);
            
            if (khachHangInfo && khachHangInfo.MaNguoiDung) {
                const ThongBao = require('../../models/ThongBao');
                await ThongBao.tao({
                    MaNguoiDung: khachHangInfo.MaNguoiDung,
                    LoaiThongBao: 'HoaDon_Moi',
                    TieuDe: 'Hóa đơn dịch vụ mới',
                    NoiDung: `Hóa đơn dịch vụ #${maHoaDon} đã được tạo với tổng tiền ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(thanhTien)}`,
                    LienKet: `/hoa-don/${maHoaDon}`
                });
            }
        } catch (notifError) {
            console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
        }
        
        res.json({ success: true, message: 'Tạo hóa đơn thành công!', maHoaDon });
    } catch (error) {
        console.error('Lỗi API tạo hóa đơn từ lịch hẹn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi tạo hóa đơn: ' + error.message });
    }
});

// API Cập nhật trạng thái thanh toán
router.put('/hoa-don-dich-vu/:id/trang-thai', async (req, res) => {
    try {
        const { id } = req.params;
        const { trangThai, phuongThucThanhToan, ghiChu } = req.body;
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        if (!trangThai) {
            return res.json({ success: false, message: 'Vui lòng chọn trạng thái' });
        }
        
        await HoaDonDichVu.capNhatTrangThai(id, trangThai, phuongThucThanhToan);
        
        // Cập nhật ghi chú nếu có
        if (ghiChu !== undefined) {
            await thucThiQuery(`
                UPDATE HoaDonDichVu SET GhiChu = ? WHERE MaHoaDon = ?
            `, [ghiChu || null, id]);
        }
        
        // Tạo thông báo cho khách hàng
        try {
            const [hoaDonInfo] = await thucThiQuery(`
                SELECT k.MaNguoiDung 
                FROM HoaDonDichVu hd
                JOIN KhachHang k ON hd.MaKhachHang = k.MaKhachHang
                WHERE hd.MaHoaDon = ?
            `, [id]);
            
            if (hoaDonInfo && hoaDonInfo.MaNguoiDung && trangThai === 'Đã thanh toán') {
                const ThongBao = require('../../models/ThongBao');
                await ThongBao.tao({
                    MaNguoiDung: hoaDonInfo.MaNguoiDung,
                    LoaiThongBao: 'HoaDon_ThanhToan',
                    TieuDe: 'Hóa đơn đã được thanh toán',
                    NoiDung: `Hóa đơn #${id} của bạn đã được thanh toán thành công`,
                    LienKet: `/hoa-don/${id}`
                });
            }
        } catch (notifError) {
            console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
        }
        
        res.json({ success: true, message: 'Cập nhật trạng thái thành công' });
    } catch (error) {
        console.error('Lỗi API cập nhật trạng thái hóa đơn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi cập nhật' });
    }
});

// API Tạo hóa đơn thủ công (không từ lịch hẹn)
router.post('/hoa-don-dich-vu/tao-thu-cong', async (req, res) => {
    try {
        const { maKhachHang, maNhanVien, maDichVu, giamGia, phuongThucThanhToan, ghiChu } = req.body;
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        if (!maKhachHang || !maDichVu || (Array.isArray(maDichVu) && maDichVu.length === 0)) {
            return res.json({ success: false, message: 'Vui lòng chọn khách hàng và ít nhất một dịch vụ' });
        }
        
        // Tính tổng tiền từ dịch vụ
        let tongTien = 0;
        const maDichVuArray = Array.isArray(maDichVu) ? maDichVu : [maDichVu];
        
        for (const maDV of maDichVuArray) {
            const maDVInt = parseInt(maDV);
            if (isNaN(maDVInt) || maDVInt <= 0) continue;
            
            const dichVuList = await thucThiQuery(`
                SELECT GiaTien FROM DichVu WHERE MaDichVu = ? AND TrangThai = 1
            `, [maDVInt]);
            
            const dv = dichVuList && dichVuList.length > 0 ? dichVuList[0] : null;
            if (dv) {
                tongTien += parseFloat(dv.GiaTien) || 0;
            }
        }
        
        const giamGiaValue = parseFloat(giamGia) || 0;
        const thanhTien = Math.max(0, tongTien - giamGiaValue);
        
        // Tạo hóa đơn
        const maHoaDon = await HoaDonDichVu.tao({
            MaLichHen: null, // Không có lịch hẹn
            MaKhachHang: parseInt(maKhachHang),
            MaNhanVien: maNhanVien ? parseInt(maNhanVien) : null,
            TongTien: tongTien,
            GiamGia: giamGiaValue,
            ThanhTien: thanhTien,
            PhuongThucThanhToan: phuongThucThanhToan || null,
            TrangThai: 'Chưa thanh toán',
            GhiChu: ghiChu || null
        });
        
        // Thêm chi tiết hóa đơn
        for (const maDV of maDichVuArray) {
            const maDVInt = parseInt(maDV);
            if (isNaN(maDVInt) || maDVInt <= 0) continue;
            
            const dichVuList = await thucThiQuery(`
                SELECT GiaTien FROM DichVu WHERE MaDichVu = ? AND TrangThai = 1
            `, [maDVInt]);
            
            const dv = dichVuList && dichVuList.length > 0 ? dichVuList[0] : null;
            if (dv) {
                await HoaDonDichVu.themChiTiet(
                    maHoaDon,
                    maDVInt,
                    parseFloat(dv.GiaTien) || 0,
                    null
                );
            }
        }
        
        // Tạo thông báo cho khách hàng
        try {
            const [khachHangInfo] = await thucThiQuery(`
                SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
            `, [maKhachHang]);
            
            if (khachHangInfo && khachHangInfo.MaNguoiDung) {
                const ThongBao = require('../../models/ThongBao');
                await ThongBao.tao({
                    MaNguoiDung: khachHangInfo.MaNguoiDung,
                    LoaiThongBao: 'HoaDon_Moi',
                    TieuDe: 'Hóa đơn dịch vụ mới',
                    NoiDung: `Hóa đơn dịch vụ #${maHoaDon} đã được tạo với tổng tiền ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(thanhTien)}`,
                    LienKet: `/hoa-don/${maHoaDon}`
                });
            }
        } catch (notifError) {
            console.error('Lỗi tạo thông báo (không ảnh hưởng):', notifError);
        }
        
        res.json({ success: true, message: 'Tạo hóa đơn thành công!', maHoaDon });
    } catch (error) {
        console.error('Lỗi API tạo hóa đơn thủ công:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi tạo hóa đơn: ' + error.message });
    }
});

// API Chi tiết khách hàng (JSON)
router.get('/khach-hang/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        const [khachHang] = await thucThiQuery(`
            SELECT kh.*, nd.HoTen, nd.SoDienThoai, nd.Email, nd.TrangThai
            FROM KhachHang kh
            JOIN NguoiDung nd ON kh.MaNguoiDung = nd.MaNguoiDung
            WHERE kh.MaKhachHang = ?
        `, [id]);
        
        if (!khachHang) {
            return res.json({ success: false, message: 'Không tìm thấy khách hàng' });
        }
        
        // Lấy đơn hàng
        const donHang = await thucThiQuery(`
            SELECT * FROM DonHang WHERE MaKhachHang = ? ORDER BY NgayDat DESC LIMIT 10
        `, [id]);
        
        // Lấy lịch hẹn
        const lichHen = await thucThiQuery(`
            SELECT lh.*, nv.HoTen AS TenNhanVien
            FROM LichHen lh
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE lh.MaKhachHang = ? ORDER BY lh.NgayHen DESC LIMIT 10
        `, [id]);
        
        // Lấy hóa đơn dịch vụ
        const hoaDonDichVu = await thucThiQuery(`
            SELECT * FROM HoaDonDichVu WHERE MaKhachHang = ? ORDER BY NgayLap DESC LIMIT 10
        `, [id]);
        
        khachHang.DonHang = donHang || [];
        khachHang.LichHen = lichHen || [];
        khachHang.HoaDonDichVu = hoaDonDichVu || [];
        
        res.json({ success: true, khachHang });
    } catch (error) {
        console.error('Lỗi API chi tiết khách hàng:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Cập nhật khách hàng
router.put('/khach-hang/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { HoTen, SoDienThoai, Email, NgaySinh, GioiTinh, DiaChi, GhiChu } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        // Lấy MaNguoiDung từ MaKhachHang
        const [khachHang] = await thucThiQuery(`
            SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
        `, [id]);
        
        if (!khachHang) {
            return res.json({ success: false, message: 'Không tìm thấy khách hàng' });
        }
        
        // Cập nhật NguoiDung
        await thucThiQuery(`
            UPDATE NguoiDung SET HoTen = ?, SoDienThoai = ?, Email = ? WHERE MaNguoiDung = ?
        `, [HoTen, SoDienThoai, Email || null, khachHang.MaNguoiDung]);
        
        // Cập nhật KhachHang
        await thucThiQuery(`
            UPDATE KhachHang SET NgaySinh = ?, GioiTinh = ?, DiaChi = ?, GhiChu = ? WHERE MaKhachHang = ?
        `, [NgaySinh || null, GioiTinh || null, DiaChi || null, GhiChu || null, id]);
        
        res.json({ success: true, message: 'Cập nhật thông tin thành công' });
    } catch (error) {
        console.error('Lỗi API cập nhật khách hàng:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Cập nhật điểm tích lũy
router.put('/khach-hang/:id/diem-tich-luy', async (req, res) => {
    try {
        const { id } = req.params;
        const { diem, ghiChu } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        // Lấy điểm hiện tại
        const [khachHang] = await thucThiQuery(`
            SELECT DiemTichLuy FROM KhachHang WHERE MaKhachHang = ?
        `, [id]);
        
        if (!khachHang) {
            return res.json({ success: false, message: 'Không tìm thấy khách hàng' });
        }
        
        const diemMoi = Math.max(0, (khachHang.DiemTichLuy || 0) + (parseInt(diem) || 0));
        
        await thucThiQuery(`
            UPDATE KhachHang SET DiemTichLuy = ? WHERE MaKhachHang = ?
        `, [diemMoi, id]);
        
        res.json({ success: true, message: 'Cập nhật điểm tích lũy thành công', diemMoi });
    } catch (error) {
        console.error('Lỗi API cập nhật điểm tích lũy:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Khóa tài khoản khách hàng
router.put('/khach-hang/:id/khoa', async (req, res) => {
    try {
        const { id } = req.params;
        const { biKhoa } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        const [khachHang] = await thucThiQuery(`
            SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
        `, [id]);
        
        if (!khachHang) {
            return res.json({ success: false, message: 'Không tìm thấy khách hàng' });
        }
        
        await thucThiQuery(`
            UPDATE NguoiDung SET TrangThai = ? WHERE MaNguoiDung = ?
        `, [biKhoa ? 0 : 1, khachHang.MaNguoiDung]);
        
        res.json({ success: true, message: biKhoa ? 'Khóa tài khoản thành công' : 'Mở khóa tài khoản thành công' });
    } catch (error) {
        console.error('Lỗi API khóa tài khoản:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Chi tiết nhân viên (JSON)
router.get('/nhan-vien/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        const [nhanVien] = await thucThiQuery(`
            SELECT n.*, nd.HoTen, nd.SoDienThoai, nd.Email
            FROM NhanVien n
            JOIN NguoiDung nd ON n.MaNguoiDung = nd.MaNguoiDung
            WHERE n.MaNhanVien = ?
        `, [id]);
        
        if (!nhanVien) {
            return res.json({ success: false, message: 'Không tìm thấy nhân viên' });
        }
        
        res.json({ success: true, nhanVien });
    } catch (error) {
        console.error('Lỗi API chi tiết nhân viên:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Cập nhật nhân viên
router.put('/nhan-vien/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { HoTen, SoDienThoai, Email, ChucVu, LuongCoBan, NgayVaoLam } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        // Lấy MaNguoiDung từ MaNhanVien
        const [nhanVien] = await thucThiQuery(`
            SELECT MaNguoiDung FROM NhanVien WHERE MaNhanVien = ?
        `, [id]);
        
        if (!nhanVien) {
            return res.json({ success: false, message: 'Không tìm thấy nhân viên' });
        }
        
        // Cập nhật NguoiDung
        await thucThiQuery(`
            UPDATE NguoiDung SET HoTen = ?, SoDienThoai = ?, Email = ? WHERE MaNguoiDung = ?
        `, [HoTen, SoDienThoai, Email || null, nhanVien.MaNguoiDung]);
        
        // Cập nhật NhanVien
        await thucThiQuery(`
            UPDATE NhanVien SET ChucVu = ?, LuongCoBan = ?, NgayVaoLam = ? WHERE MaNhanVien = ?
        `, [ChucVu || null, LuongCoBan || 0, NgayVaoLam || null, id]);
        
        res.json({ success: true, message: 'Cập nhật thông tin thành công' });
    } catch (error) {
        console.error('Lỗi API cập nhật nhân viên:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Tạo nhân viên mới
router.post('/nhan-vien', async (req, res) => {
    try {
        const { HoTen, SoDienThoai, Email, MatKhau, ChucVu, LuongCoBan, NgayVaoLam } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const bcrypt = require('bcryptjs');
        
        // Validation
        if (!HoTen || !SoDienThoai) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin bắt buộc (Họ tên, Số điện thoại)' });
        }
        
        // Kiểm tra số điện thoại đã tồn tại chưa
        const [existingUser] = await thucThiQuery(`
            SELECT MaNguoiDung FROM NguoiDung WHERE SoDienThoai = ?
        `, [SoDienThoai]);
        
        if (existingUser) {
            return res.json({ success: false, message: 'Số điện thoại đã được sử dụng' });
        }
        
        // Tạo mật khẩu mặc định nếu không có
        const matKhauHash = await bcrypt.hash(MatKhau || SoDienThoai.replace(/\s+/g, ''), 10);
        const tenDangNhap = SoDienThoai.replace(/\s+/g, '');
        
        // Tạo NguoiDung
        const nguoiDungResult = await thucThiQuery(`
            INSERT INTO NguoiDung (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro, TrangThai)
            VALUES (?, ?, ?, ?, ?, 'NhanVien', 1)
        `, [tenDangNhap, matKhauHash, HoTen, Email || null, SoDienThoai]);
        
        if (!nguoiDungResult || !nguoiDungResult.insertId) {
            return res.json({ success: false, message: 'Không thể tạo tài khoản người dùng' });
        }
        
        const maNguoiDung = nguoiDungResult.insertId;
        
        // Tạo NhanVien
        const nhanVienResult = await thucThiQuery(`
            INSERT INTO NhanVien (MaNguoiDung, ChucVu, LuongCoBan, NgayVaoLam, TrangThaiLamViec)
            VALUES (?, ?, ?, ?, 1)
        `, [maNguoiDung, ChucVu || null, LuongCoBan || null, NgayVaoLam || new Date().toISOString().split('T')[0]]);
        
        if (!nhanVienResult || !nhanVienResult.insertId) {
            return res.json({ success: false, message: 'Không thể tạo thông tin nhân viên' });
        }
        
        res.json({ 
            success: true, 
            message: 'Tạo nhân viên thành công!',
            maNhanVien: nhanVienResult.insertId
        });
    } catch (error) {
        console.error('Lỗi API tạo nhân viên:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra: ' + error.message });
    }
});

// API Cập nhật trạng thái làm việc nhân viên
router.put('/nhan-vien/:id/trang-thai', async (req, res) => {
    try {
        const { id } = req.params;
        const { trangThaiLamViec } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        await thucThiQuery(`
            UPDATE NhanVien SET TrangThaiLamViec = ? WHERE MaNhanVien = ?
        `, [trangThaiLamViec ? 1 : 0, id]);
        
        res.json({ success: true, message: 'Cập nhật trạng thái thành công' });
    } catch (error) {
        console.error('Lỗi API cập nhật trạng thái nhân viên:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Xóa nhân viên
router.delete('/nhan-vien/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        // Kiểm tra nhân viên có lịch hẹn đang chờ xử lý không
        const [lichHen] = await thucThiQuery(`
            SELECT COUNT(*) as soLuong FROM LichHen 
            WHERE MaNhanVien = ? AND TrangThai NOT IN ('Hoàn thành', 'Hủy')
        `, [id]);
        
        if (lichHen && lichHen.soLuong > 0) {
            return res.json({ 
                success: false, 
                message: 'Không thể xóa nhân viên này vì còn lịch hẹn chưa hoàn thành. Vui lòng cho nghỉ việc thay vì xóa.' 
            });
        }
        
        // Lấy MaNguoiDung
        const [nhanVien] = await thucThiQuery(`
            SELECT MaNguoiDung FROM NhanVien WHERE MaNhanVien = ?
        `, [id]);
        
        if (!nhanVien) {
            return res.json({ success: false, message: 'Không tìm thấy nhân viên' });
        }
        
        // Xóa NhanVien (sẽ cascade xóa NguoiDung)
        await thucThiQuery(`DELETE FROM NhanVien WHERE MaNhanVien = ?`, [id]);
        
        res.json({ success: true, message: 'Xóa nhân viên thành công' });
    } catch (error) {
        console.error('Lỗi API xóa nhân viên:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra: ' + error.message });
    }
});

// API Lấy danh sách lịch hẹn đã hoàn thành (chưa có hóa đơn)
router.get('/lich-hen/hoan-thanh-chua-hoa-don', async (req, res) => {
    try {
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        const HoaDonDichVu = require('../../models/HoaDonDichVu');
        
        // Lấy tất cả lịch hẹn đã hoàn thành
        const lichHen = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE lh.TrangThai = 'Hoàn thành'
            ORDER BY lh.NgayHen DESC, lh.GioHen DESC
        `);
        
        // Lọc những lịch hẹn chưa có hóa đơn
        const lichHenChuaHoaDon = [];
        for (const lh of lichHen) {
            const hoaDon = await HoaDonDichVu.kiemTraLichHen(lh.MaLichHen);
            if (!hoaDon) {
                lichHenChuaHoaDon.push(lh);
            }
        }
        
        res.json({ success: true, lichHen: lichHenChuaHoaDon });
    } catch (error) {
        console.error('Lỗi API lịch hẹn chưa có hóa đơn:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra', lichHen: [] });
    }
});

// API Quản lý Đánh giá
router.get('/danh-gia', async (req, res) => {
    try {
        const { loai, soSao, timKiem } = req.query;
        const DanhGia = require('../../models/DanhGia');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        let sql = `
            SELECT dg.*, 
                   kh.HoTen AS TenKhachHang,
                   dv.TenDichVu,
                   nv.HoTen AS TenNhanVien,
                   lh.NgayHen, lh.GioHen
            FROM DanhGia dg
            LEFT JOIN KhachHang k ON dg.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
            LEFT JOIN NhanVien n ON dg.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
            WHERE 1=1
        `;
        const params = [];
        
        if (loai && loai !== 'all') {
            if (loai === 'dichVu') {
                sql += ' AND dg.MaDichVu IS NOT NULL AND dg.MaNhanVien IS NULL';
            } else if (loai === 'stylist') {
                sql += ' AND dg.MaNhanVien IS NOT NULL';
            }
        }
        
        if (soSao && soSao !== 'all') {
            sql += ' AND dg.SoSao = ?';
            params.push(parseInt(soSao));
        }
        
        if (timKiem && timKiem.trim()) {
            sql += ' AND (kh.HoTen LIKE ? OR dv.TenDichVu LIKE ? OR nv.HoTen LIKE ?)';
            const searchTerm = `%${timKiem.trim()}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        sql += ' ORDER BY dg.NgayDanhGia DESC';
        
        let danhGia = await thucThiQuery(sql, params);
        
        // Lấy phản hồi nếu có (cần thêm cột PhanHoi vào bảng DanhGia)
        // Tạm thời giả sử chưa có cột PhanHoi
        
        res.render('admin/partials/danhGia', {
            danhGia: danhGia || [],
            filters: {
                loai: loai || 'all',
                soSao: soSao || 'all',
                timKiem: timKiem || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API danh sách đánh giá:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách đánh giá</div>');
    }
});

// API Chi tiết đánh giá (JSON)
router.get('/danh-gia/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DanhGia = require('../../models/DanhGia');
        const danhGia = await DanhGia.layTheoId(id);
        
        if (!danhGia) {
            return res.json({ success: false, message: 'Không tìm thấy đánh giá' });
        }
        
        // Lấy phản hồi nếu có (cần chạy SQL để thêm cột PhanHoi và NgayPhanHoi)
        // Nếu chưa có cột, sẽ là undefined
        
        res.json({ success: true, danhGia });
    } catch (error) {
        console.error('Lỗi API chi tiết đánh giá:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Phản hồi đánh giá
router.post('/danh-gia/:id/phan-hoi', async (req, res) => {
    try {
        const { id } = req.params;
        const { phanHoi } = req.body;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        if (!phanHoi || !phanHoi.trim()) {
            return res.json({ success: false, message: 'Vui lòng nhập nội dung phản hồi' });
        }
        
        // Cập nhật phản hồi (cần chạy SQL: ALTER TABLE DanhGia ADD COLUMN PhanHoi NVARCHAR(500), ADD COLUMN NgayPhanHoi DATETIME;)
        await thucThiQuery(`
            UPDATE DanhGia 
            SET PhanHoi = ?, NgayPhanHoi = NOW() 
            WHERE MaDanhGia = ?
        `, [phanHoi.trim(), id]);
        
        res.json({ success: true, message: 'Gửi phản hồi thành công!' });
    } catch (error) {
        console.error('Lỗi API phản hồi đánh giá:', error);
        // Nếu lỗi do chưa có cột, hướng dẫn user
        if (error.message && error.message.includes('Unknown column')) {
            res.json({ success: false, message: 'Vui lòng chạy SQL: ALTER TABLE DanhGia ADD COLUMN PhanHoi NVARCHAR(500), ADD COLUMN NgayPhanHoi DATETIME;' });
        } else {
            res.json({ success: false, message: 'Có lỗi xảy ra' });
        }
    }
});

// API Xóa đánh giá
router.delete('/danh-gia/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const DanhGia = require('../../models/DanhGia');
        await DanhGia.xoa(id);
        res.json({ success: true, message: 'Xóa đánh giá thành công' });
    } catch (error) {
        console.error('Lỗi API xóa đánh giá:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Quản lý Thông báo
router.get('/thong-bao-quan-ly', async (req, res) => {
    try {
        const { loaiThongBao, daDoc, timKiem } = req.query;
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        let sql = `
            SELECT tb.*, nd.HoTen AS TenNguoiNhan
            FROM ThongBao tb
            LEFT JOIN NguoiDung nd ON tb.MaNguoiDung = nd.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        if (loaiThongBao && loaiThongBao !== 'all') {
            sql += ' AND tb.LoaiThongBao = ?';
            params.push(loaiThongBao);
        }
        
        if (daDoc && daDoc !== 'all') {
            sql += ' AND tb.DaDoc = ?';
            params.push(parseInt(daDoc));
        }
        
        if (timKiem && timKiem.trim()) {
            sql += ' AND (tb.TieuDe LIKE ? OR tb.NoiDung LIKE ? OR nd.HoTen LIKE ?)';
            const searchTerm = `%${timKiem.trim()}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        sql += ' ORDER BY tb.NgayTao DESC';
        
        let thongBao = await thucThiQuery(sql, params);
        
        res.render('admin/partials/thongBaoQuanLy', {
            thongBao: thongBao || [],
            filters: {
                loaiThongBao: loaiThongBao || 'all',
                daDoc: daDoc || 'all',
                timKiem: timKiem || ''
            }
        });
    } catch (error) {
        console.error('Lỗi API danh sách thông báo:', error);
        res.status(500).send('<div class="alert alert-danger">Có lỗi xảy ra khi tải danh sách thông báo</div>');
    }
});

// API Chi tiết thông báo (JSON)
router.get('/thong-bao-quan-ly/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const ThongBao = require('../../models/ThongBao');
        const { thucThiQuery } = require('../../config/ketNoiDatabase');
        
        const thongBao = await ThongBao.layTheoId(id);
        if (!thongBao) {
            return res.json({ success: false, message: 'Không tìm thấy thông báo' });
        }
        
        // Lấy tên người nhận
        const [nguoiDung] = await thucThiQuery(`
            SELECT HoTen FROM NguoiDung WHERE MaNguoiDung = ?
        `, [thongBao.MaNguoiDung]);
        
        thongBao.TenNguoiNhan = nguoiDung ? nguoiDung.HoTen : 'N/A';
        
        res.json({ success: true, thongBao });
    } catch (error) {
        console.error('Lỗi API chi tiết thông báo:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

// API Gửi thông báo
router.post('/thong-bao-quan-ly', async (req, res) => {
    try {
        const { maNguoiDung, loaiThongBao, tieuDe, noiDung, lienKet } = req.body;
        const ThongBao = require('../../models/ThongBao');
        
        if (!maNguoiDung || !loaiThongBao || !tieuDe || !noiDung) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
        }
        
        await ThongBao.tao({
            MaNguoiDung: parseInt(maNguoiDung),
            LoaiThongBao: loaiThongBao,
            TieuDe: tieuDe,
            NoiDung: noiDung,
            LienKet: lienKet || null
        });
        
        res.json({ success: true, message: 'Gửi thông báo thành công!' });
    } catch (error) {
        console.error('Lỗi API gửi thông báo:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra khi gửi thông báo' });
    }
});

// API Xóa thông báo
router.delete('/thong-bao-quan-ly/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const ThongBao = require('../../models/ThongBao');
        await ThongBao.xoa(id);
        res.json({ success: true, message: 'Xóa thông báo thành công' });
    } catch (error) {
        console.error('Lỗi API xóa thông báo:', error);
        res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
});

module.exports = router;

