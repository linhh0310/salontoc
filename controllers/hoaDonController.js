const { thucThiQuery } = require('../config/ketNoiDatabase');
const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');

// Danh sách hóa đơn dịch vụ
async function danhSach(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;
        
        let sql = `
            SELECT hd.*, 
                   lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM HoaDonDichVu hd
            LEFT JOIN LichHen lh ON hd.MaLichHen = lh.MaLichHen
            LEFT JOIN KhachHang k ON hd.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON hd.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        if (nguoiDung.VaiTro === 'KhachHang') {
            sql += ' AND hd.MaKhachHang = ?';
            params.push(maKhachHang);
        }
        
        sql += ' ORDER BY hd.NgayLap DESC';
        
        const hoaDon = await thucThiQuery(sql, params);
        
        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        res.render('hoaDon/danhSach', {
            title: 'Danh sách hóa đơn',
            nguoiDung,
            hoaDon: hoaDon || [],
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi danh sách hóa đơn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/tai-khoan-cua-toi');
    }
}

// Chi tiết hóa đơn
async function chiTiet(req, res) {
    try {
        const maHoaDon = req.params.id;
        const nguoiDung = req.session.nguoiDung;
        const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;
        
        // Lấy thông tin hóa đơn
        const [hoaDon] = await thucThiQuery(`
            SELECT hd.*, 
                   lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang, kh.Email AS EmailKhachHang,
                   kh.DiaChi AS DiaChiKhachHang,
                   nv.HoTen AS TenNhanVien, nv.SoDienThoai AS SDTNhanVien
            FROM HoaDonDichVu hd
            LEFT JOIN LichHen lh ON hd.MaLichHen = lh.MaLichHen
            LEFT JOIN KhachHang k ON hd.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON hd.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE hd.MaHoaDon = ?
        `, [maHoaDon]);
        
        if (!hoaDon) {
            req.flash('error', 'Không tìm thấy hóa đơn');
            return res.redirect('/hoa-don');
        }
        
        // Kiểm tra quyền truy cập
        if (nguoiDung.VaiTro === 'KhachHang' && hoaDon.MaKhachHang !== maKhachHang) {
            req.flash('error', 'Bạn không có quyền xem hóa đơn này');
            return res.redirect('/hoa-don');
        }
        
        // Lấy chi tiết hóa đơn
        const chiTietHoaDon = await thucThiQuery(`
            SELECT cthd.*, dv.TenDichVu, dv.MoTa
            FROM ChiTietHoaDonDichVu cthd
            LEFT JOIN DichVu dv ON cthd.MaDichVu = dv.MaDichVu
            WHERE cthd.MaHoaDon = ?
        `, [maHoaDon]);
        
        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        res.render('hoaDon/chiTiet', {
            title: 'Chi tiết hóa đơn',
            nguoiDung,
            hoaDon,
            chiTietHoaDon: chiTietHoaDon || [],
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi chi tiết hóa đơn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/hoa-don');
    }
}

// Tải hóa đơn PDF
async function taiPDF(req, res) {
    try {
        const maHoaDon = req.params.id;
        const nguoiDung = req.session.nguoiDung;
        const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;
        
        // Lấy thông tin hóa đơn (giống chi tiết)
        const [hoaDon] = await thucThiQuery(`
            SELECT hd.*, 
                   lh.NgayHen, lh.GioHen,
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang, kh.Email AS EmailKhachHang,
                   kh.DiaChi AS DiaChiKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM HoaDonDichVu hd
            LEFT JOIN LichHen lh ON hd.MaLichHen = lh.MaLichHen
            LEFT JOIN KhachHang k ON hd.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON hd.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE hd.MaHoaDon = ?
        `, [maHoaDon]);
        
        if (!hoaDon) {
            req.flash('error', 'Không tìm thấy hóa đơn');
            return res.redirect('/hoa-don');
        }
        
        // Kiểm tra quyền
        if (nguoiDung.VaiTro === 'KhachHang' && hoaDon.MaKhachHang !== maKhachHang) {
            req.flash('error', 'Bạn không có quyền tải hóa đơn này');
            return res.redirect('/hoa-don');
        }
        
        // Lấy chi tiết
        const chiTietHoaDon = await thucThiQuery(`
            SELECT cthd.*, dv.TenDichVu
            FROM ChiTietHoaDonDichVu cthd
            LEFT JOIN DichVu dv ON cthd.MaDichVu = dv.MaDichVu
            WHERE cthd.MaHoaDon = ?
        `, [maHoaDon]);
        
        // Render PDF view
        res.render('hoaDon/pdf', {
            hoaDon,
            chiTietHoaDon: chiTietHoaDon || []
        });
    } catch (error) {
        console.error('Lỗi tải PDF:', error);
        req.flash('error', 'Có lỗi xảy ra khi tải PDF');
        res.redirect('/hoa-don');
    }
}

module.exports = {
    danhSach,
    chiTiet,
    taiPDF
};

