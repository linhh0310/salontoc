const { thucThiQuery } = require('../config/ketNoiDatabase');
const DonHang = require('../models/DonHang');
const LichHen = require('../models/LichHen');
const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');
const NguoiDung = require('../models/NguoiDung');
const { maHoaMatKhau, soSanhMatKhau } = require('../utils/helpers');

// Dashboard Admin
async function dashboardAdmin(req, res) {
    try {
        // Thống kê tổng quan
        const [tongKhachHang] = await thucThiQuery('SELECT COUNT(*) as total FROM KhachHang');
        const [tongNhanVien] = await thucThiQuery('SELECT COUNT(*) as total FROM NhanVien WHERE TrangThaiLamViec = 1');
        const [tongDonHang] = await thucThiQuery('SELECT COUNT(*) as total FROM DonHang');
        const [tongLichHen] = await thucThiQuery('SELECT COUNT(*) as total FROM LichHen WHERE TrangThai != "Hủy"');
        
        // Doanh thu hôm nay
        const [doanhThuHomNay] = await thucThiQuery(
            'SELECT COALESCE(SUM(ThanhTien), 0) as total FROM DonHang WHERE DATE(NgayDat) = CURDATE()'
        );
        
        // Doanh thu tháng này
        const [doanhThuThangNay] = await thucThiQuery(
            'SELECT COALESCE(SUM(ThanhTien), 0) as total FROM DonHang WHERE MONTH(NgayDat) = MONTH(CURDATE()) AND YEAR(NgayDat) = YEAR(CURDATE())'
        );
        
        // Đơn hàng gần đây
        const donHangGanDay = await DonHang.layTatCa(null, null);
        
        // Lịch hẹn hôm nay
        const ngayHomNay = new Date().toISOString().split('T')[0];
        const lichHenHomNay = await LichHen.layTheoNgay(ngayHomNay);

        res.render('admin/dashboard', {
            title: 'Dashboard Admin',
            nguoiDung: req.session.nguoiDung,
            thongKe: {
                tongKhachHang: tongKhachHang.total,
                tongNhanVien: tongNhanVien.total,
                tongDonHang: tongDonHang.total,
                tongLichHen: tongLichHen.total,
                doanhThuHomNay: doanhThuHomNay.total,
                doanhThuThangNay: doanhThuThangNay.total
            },
            donHangGanDay: donHangGanDay.slice(0, 10),
            lichHenHomNay: lichHenHomNay
        });
    } catch (error) {
        console.error('Lỗi dashboard admin:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Dashboard Nhân viên
async function dashboardNhanVien(req, res) {
    try {
        const maNhanVien = req.session.nguoiDung.ThongTinChiTiet.MaNhanVien;
        const ngayHomNay = new Date().toISOString().split('T')[0];
        
        // Lấy thông tin cá nhân nhân viên đầy đủ
        const thongTinNhanVien = await thucThiQuery(`
            SELECT nv.*, nd.HoTen, nd.Email, nd.SoDienThoai, nd.NgayTao
            FROM NhanVien nv
            INNER JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
            WHERE nv.MaNhanVien = ?
        `, [maNhanVien]);
        
        // Lịch hẹn hôm nay với danh sách dịch vụ
        const lichHenHomNay = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu,
                   SUM(ctlh.GiaTien) AS TongTien
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
            WHERE lh.MaNhanVien = ? 
              AND DATE(lh.NgayHen) = CURDATE()
              AND lh.TrangThai != 'Hủy'
            GROUP BY lh.MaLichHen, lh.MaKhachHang, lh.MaNhanVien, lh.NgayHen, lh.GioHen, 
                     lh.TrangThai, lh.GhiChu, lh.NgayTao, kh.HoTen, kh.SoDienThoai
            ORDER BY lh.GioHen ASC
        `, [maNhanVien]);
        
        // Lịch hẹn sắp tới (từ ngày mai trở đi)
        const lichHenSapToi = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu,
                   SUM(ctlh.GiaTien) AS TongTien
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
            WHERE lh.MaNhanVien = ? 
              AND DATE(lh.NgayHen) > CURDATE()
              AND lh.TrangThai != 'Hủy'
            GROUP BY lh.MaLichHen, lh.MaKhachHang, lh.MaNhanVien, lh.NgayHen, lh.GioHen, 
                     lh.TrangThai, lh.GhiChu, lh.NgayTao, kh.HoTen, kh.SoDienThoai
            ORDER BY lh.NgayHen ASC, lh.GioHen ASC
            LIMIT 10
        `, [maNhanVien]);
        
        // Lịch hẹn đã hoàn thành (tháng này)
        const lichHenDaHoanThanh = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu,
                   SUM(ctlh.GiaTien) AS TongTien
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
            WHERE lh.MaNhanVien = ? 
              AND lh.TrangThai = 'Hoàn thành'
              AND MONTH(lh.NgayHen) = MONTH(CURDATE())
              AND YEAR(lh.NgayHen) = YEAR(CURDATE())
            GROUP BY lh.MaLichHen, lh.MaKhachHang, lh.MaNhanVien, lh.NgayHen, lh.GioHen, 
                     lh.TrangThai, lh.GhiChu, lh.NgayTao, kh.HoTen, kh.SoDienThoai
            ORDER BY lh.NgayHen DESC, lh.GioHen DESC
            LIMIT 10
        `, [maNhanVien]);
        
        // Thống kê
        const [tongLichHenHomNay] = await thucThiQuery(`
            SELECT COUNT(*) as total 
            FROM LichHen 
            WHERE MaNhanVien = ? 
              AND DATE(NgayHen) = CURDATE() 
              AND TrangThai != 'Hủy'
        `, [maNhanVien]);
        
        const [tongLichHenSapToi] = await thucThiQuery(`
            SELECT COUNT(*) as total 
            FROM LichHen 
            WHERE MaNhanVien = ? 
              AND DATE(NgayHen) > CURDATE() 
              AND TrangThai != 'Hủy'
        `, [maNhanVien]);
        
        const [tongLichHenDaHoanThanh] = await thucThiQuery(`
            SELECT COUNT(*) as total 
            FROM LichHen 
            WHERE MaNhanVien = ? 
              AND TrangThai = 'Hoàn thành'
              AND MONTH(NgayHen) = MONTH(CURDATE())
              AND YEAR(NgayHen) = YEAR(CURDATE())
        `, [maNhanVien]);

        res.render('nhanVien/dashboard', {
            title: 'Dashboard Nhân viên',
            nguoiDung: req.session.nguoiDung,
            thongTinNhanVien: thongTinNhanVien[0] || null,
            lichHenHomNay: lichHenHomNay || [],
            lichHenSapToi: lichHenSapToi || [],
            lichHenDaHoanThanh: lichHenDaHoanThanh || [],
            thongKe: {
                tongLichHenHomNay: tongLichHenHomNay?.total || 0,
                tongLichHenSapToi: tongLichHenSapToi?.total || 0,
                tongLichHenDaHoanThanh: tongLichHenDaHoanThanh?.total || 0
            },
            ngayHomNay: ngayHomNay
        });
    } catch (error) {
        console.error('Lỗi dashboard nhân viên:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Tài khoản của tôi (Khách hàng)
async function taiKhoanCuaToi(req, res) {
    try {
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet.MaKhachHang;
        const ngayHomNay = new Date().toISOString().split('T')[0];
        
        // Lấy lịch hẹn sắp tới với DanhSachDichVu trực tiếp từ query
        // Debug: Log để kiểm tra
        console.log('=== DEBUG LỊCH HẸN SẮP TỚI ===');
        console.log('MaKhachHang:', maKhachHang);
        console.log('NgayHomNay:', ngayHomNay);
        
        // Lấy tất cả lịch hẹn của khách hàng (không filter) để debug
        const tatCaLichHenDebug = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE lh.MaKhachHang = ?
            ORDER BY lh.NgayHen DESC
        `, [maKhachHang]);
        
        console.log('Tổng số lịch hẹn của khách hàng:', tatCaLichHenDebug.length);
        if (tatCaLichHenDebug.length > 0) {
            console.log('Lịch hẹn đầu tiên:', {
                MaLichHen: tatCaLichHenDebug[0].MaLichHen,
                NgayHen: tatCaLichHenDebug[0].NgayHen,
                TrangThai: tatCaLichHenDebug[0].TrangThai,
                NgayHenType: typeof tatCaLichHenDebug[0].NgayHen
            });
        }
        
        // Query lấy lịch hẹn sắp tới - sử dụng CURDATE() thay vì parameter
        const lichHenSapToi = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien,
                   GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
            WHERE lh.MaKhachHang = ?
              AND DATE(lh.NgayHen) >= CURDATE()
              AND lh.TrangThai != 'Hủy'
            GROUP BY lh.MaLichHen, lh.MaKhachHang, lh.MaNhanVien, lh.NgayHen, lh.GioHen, 
                     lh.TrangThai, lh.GhiChu, lh.NgayTao, kh.HoTen, kh.SoDienThoai, nv.HoTen
            ORDER BY lh.NgayHen ASC, lh.GioHen ASC
        `, [maKhachHang]);
        
        console.log('Số lịch hẹn sắp tới:', lichHenSapToi.length);
        if (lichHenSapToi.length > 0) {
            console.log('Lịch hẹn sắp tới đầu tiên:', {
                MaLichHen: lichHenSapToi[0].MaLichHen,
                NgayHen: lichHenSapToi[0].NgayHen,
                TrangThai: lichHenSapToi[0].TrangThai,
                DanhSachDichVu: lichHenSapToi[0].DanhSachDichVu
            });
        } else {
            console.log('⚠️ KHÔNG CÓ LỊCH HẸN SẮP TỚI!');
            // Kiểm tra xem có lịch hẹn nào không (bất kể ngày)
            const lichHenKhongFilter = await thucThiQuery(`
                SELECT COUNT(*) as count FROM LichHen 
                WHERE MaKhachHang = ? AND TrangThai != 'Hủy'
            `, [maKhachHang]);
            console.log('Tổng lịch hẹn (không filter ngày):', lichHenKhongFilter[0]?.count || 0);
        }
        
        // Lấy tất cả lịch hẹn để dùng cho các mục khác (không cần DanhSachDichVu)
        const tatCaLichHen = await LichHen.layTatCa(maKhachHang, null, null);
        
        // Lịch sử dịch vụ (lịch hẹn đã hoàn thành hoặc từ hóa đơn dịch vụ)
        const lichSuDichVu = await thucThiQuery(`
            SELECT hd.*, lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   nv.HoTen AS TenNhanVien,
                   GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu
            FROM HoaDonDichVu hd
            LEFT JOIN LichHen lh ON hd.MaLichHen = lh.MaLichHen
            LEFT JOIN NhanVien n ON hd.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            LEFT JOIN ChiTietHoaDonDichVu cthd ON hd.MaHoaDon = cthd.MaHoaDon
            LEFT JOIN DichVu d ON cthd.MaDichVu = d.MaDichVu
            WHERE hd.MaKhachHang = ?
            GROUP BY hd.MaHoaDon
            ORDER BY hd.NgayLap DESC
        `, [maKhachHang]);
        
        // Nếu chưa có hóa đơn, lấy từ lịch hẹn đã hoàn thành
        const lichHenHoanThanh = tatCaLichHen.filter(lh => lh.TrangThai === 'Hoàn thành');
        if (lichSuDichVu.length === 0 && lichHenHoanThanh.length > 0) {
            for (const lh of lichHenHoanThanh) {
                const chiTiet = await LichHen.layChiTiet(lh.MaLichHen);
                lh.ChiTietDichVu = chiTiet?.ChiTietDichVu || [];
            }
        }
        
        // Đơn hàng của tôi
        const donHangCuaToi = await DonHang.layTatCa(maKhachHang, null);
        
        // Đánh giá của tôi
        const danhGiaCuaToi = await thucThiQuery(`
            SELECT dg.*, dv.TenDichVu, lh.NgayHen
            FROM DanhGia dg
            LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
            LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
            WHERE dg.MaKhachHang = ?
            ORDER BY dg.NgayDanhGia DESC
        `, [maKhachHang]);
        
        // Lấy thông tin khách hàng đầy đủ (bao gồm điểm tích lũy)
        const thongTinKhachHang = await thucThiQuery(`
            SELECT k.*, nd.HoTen, nd.Email, nd.SoDienThoai
            FROM KhachHang k
            JOIN NguoiDung nd ON k.MaNguoiDung = nd.MaNguoiDung
            WHERE k.MaKhachHang = ?
        `, [maKhachHang]);
        
        const diemTichLuy = thongTinKhachHang[0]?.DiemTichLuy || 0;
        
        // Lấy lịch sử tích lũy điểm (nếu có)
        const lichSuTichLuy = await thucThiQuery(`
            SELECT 'Đơn hàng' AS Loai, dh.NgayDat AS NgayGiaoDich, 
                   dh.ThanhTien AS GiaTri, 
                   FLOOR(dh.ThanhTien / 1000) AS DiemTichLuy,
                   dh.MaDonHang AS MaGiaoDich
            FROM DonHang dh
            WHERE dh.MaKhachHang = ? AND dh.TrangThai = 'Hoàn thành'
            UNION ALL
            SELECT 'Dịch vụ' AS Loai, hd.NgayLap AS NgayGiaoDich,
                   hd.ThanhTien AS GiaTri,
                   FLOOR(hd.ThanhTien / 1000) AS DiemTichLuy,
                   hd.MaHoaDon AS MaGiaoDich
            FROM HoaDonDichVu hd
            WHERE hd.MaKhachHang = ? AND hd.TrangThai = 'Đã thanh toán'
            ORDER BY NgayGiaoDich DESC
            LIMIT 20
        `, [maKhachHang, maKhachHang]);
        
        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        // Lấy tab từ query string
        const tab = req.query.tab || 'tong-quan';

        res.render('khachHang/taiKhoanCuaToi', {
            title: 'Tài khoản của tôi',
            nguoiDung: req.session.nguoiDung,
            tab: tab,
            thongTinKhachHang: thongTinKhachHang[0] || null,
            lichHenSapToi: lichHenSapToi || [],
            lichSuDichVu: lichSuDichVu.length > 0 ? lichSuDichVu : lichHenHoanThanh,
            donHangCuaToi: donHangCuaToi || [],
            danhGiaCuaToi: danhGiaCuaToi || [],
            diemTichLuy: diemTichLuy,
            lichSuTichLuy: lichSuTichLuy || [],
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi tài khoản của tôi:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Trang chủ
async function trangChu(req, res) {
    try {
        const [dichVu, sanPham, danhMucSanPham, danhMucDichVu, dichVuNoiBat] = await Promise.all([
            DichVu.layTatCa().catch((err) => {
                console.error('Lỗi lấy dịch vụ:', err);
                return [];
            }),
            SanPham.layTatCa().catch((err) => {
                console.error('Lỗi lấy sản phẩm:', err);
                return [];
            }),
            SanPham.layDanhMuc().catch((err) => {
                console.error('Lỗi lấy danh mục sản phẩm:', err);
                return [];
            }),
            DichVu.layDanhMuc().catch((err) => {
                console.error('Lỗi lấy danh mục dịch vụ:', err);
                return [];
            }),
            DichVu.layTatCa().catch((err) => {
                console.error('Lỗi lấy dịch vụ nổi bật:', err);
                return [];
            })
        ]);
        
        // Lấy 4 dịch vụ đầu tiên để hiển thị trong form đặt lịch tư vấn
        const dichVuForm = Array.isArray(dichVuNoiBat) ? dichVuNoiBat.slice(0, 4) : [];
        
        res.render('trangChu', {
            title: 'Salon Tóc - Thương hiệu salon tóc hàng đầu',
            nguoiDung: req.session?.nguoiDung || null,
            dichVu: Array.isArray(dichVu) ? dichVu.slice(0, 6) : [],
            sanPham: Array.isArray(sanPham) ? sanPham.slice(0, 8) : [],
            danhMucSanPham: Array.isArray(danhMucSanPham) ? danhMucSanPham : [],
            danhMucDichVu: Array.isArray(danhMucDichVu) ? danhMucDichVu : [],
            dichVuForm: dichVuForm,
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi trang chủ:', error);
        res.render('trangChu', {
            title: 'Salon Tóc - Thương hiệu salon tóc hàng đầu',
            nguoiDung: req.session?.nguoiDung || null,
            dichVu: [],
            sanPham: [],
            danhMucSanPham: [],
            danhMucDichVu: [],
            dichVuForm: [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    }
}

module.exports = {
    dashboardAdmin,
    dashboardNhanVien,
    taiKhoanCuaToi,
    trangChu
};

