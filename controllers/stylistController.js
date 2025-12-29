const { thucThiQuery } = require('../config/ketNoiDatabase');
const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');

// Helper: Lấy dữ liệu chung cho navbar
async function layDuLieuChung() {
    const [danhMucSanPham, danhMucDichVu] = await Promise.all([
        thucThiQuery('SELECT * FROM DanhMucSanPham WHERE TrangThai = 1'),
        thucThiQuery('SELECT * FROM DanhMucDichVu WHERE TrangThai = 1')
    ]);
    return { danhMucSanPham: danhMucSanPham || [], danhMucDichVu: danhMucDichVu || [] };
}

// Danh sách stylist
async function danhSach(req, res) {
    try {
        const duLieuChung = await layDuLieuChung();
        
        // Lấy danh sách nhân viên đang làm việc
        const stylists = await thucThiQuery(`
            SELECT 
                nv.MaNhanVien,
                nv.ChucVu,
                nv.NgayVaoLam,
                nv.HinhAnh,
                nd.HoTen,
                nd.Email,
                nd.SoDienThoai,
                COUNT(DISTINCT lh.MaLichHen) AS SoLichHen,
                COUNT(DISTINCT CASE WHEN lh.TrangThai = 'Hoàn thành' THEN lh.MaLichHen END) AS SoLichHenHoanThanh,
                AVG(CASE WHEN dg.SoSao IS NOT NULL THEN dg.SoSao END) AS DiemTrungBinh,
                COUNT(DISTINCT dg.MaDanhGia) AS SoDanhGia
            FROM NhanVien nv
            JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
            LEFT JOIN LichHen lh ON nv.MaNhanVien = lh.MaNhanVien
            LEFT JOIN DanhGia dg ON lh.MaLichHen = dg.MaLichHen
            WHERE nv.TrangThaiLamViec = 1 AND nd.TrangThai = 1
            GROUP BY nv.MaNhanVien, nv.ChucVu, nv.NgayVaoLam, nv.HinhAnh, nd.HoTen, nd.Email, nd.SoDienThoai
            ORDER BY SoLichHenHoanThanh DESC, DiemTrungBinh DESC
        `);

        res.render('stylist/danhSach', {
            title: 'Đội ngũ Stylist',
            nguoiDung: req.session?.nguoiDung || null,
            stylists: stylists || [],
            ...duLieuChung,
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi lấy danh sách stylist:', error);
        req.flash('error', 'Có lỗi xảy ra khi tải danh sách stylist');
        res.redirect('/');
    }
}

// Chi tiết stylist
async function chiTiet(req, res) {
    try {
        const maNhanVien = req.params.id;
        const duLieuChung = await layDuLieuChung();

        // Lấy thông tin stylist
        const [stylist] = await thucThiQuery(`
            SELECT 
                nv.MaNhanVien,
                nv.ChucVu,
                nv.NgayVaoLam,
                nv.HinhAnh,
                nd.HoTen,
                nd.Email,
                nd.SoDienThoai,
                COUNT(DISTINCT lh.MaLichHen) AS SoLichHen,
                COUNT(DISTINCT CASE WHEN lh.TrangThai = 'Hoàn thành' THEN lh.MaLichHen END) AS SoLichHenHoanThanh,
                AVG(CASE WHEN dg.SoSao IS NOT NULL THEN dg.SoSao END) AS DiemTrungBinh,
                COUNT(DISTINCT dg.MaDanhGia) AS SoDanhGia
            FROM NhanVien nv
            JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
            LEFT JOIN LichHen lh ON nv.MaNhanVien = lh.MaNhanVien
            LEFT JOIN DanhGia dg ON lh.MaLichHen = dg.MaLichHen
            WHERE nv.MaNhanVien = ? AND nv.TrangThaiLamViec = 1 AND nd.TrangThai = 1
            GROUP BY nv.MaNhanVien, nv.ChucVu, nv.NgayVaoLam, nv.HinhAnh, nd.HoTen, nd.Email, nd.SoDienThoai
        `, [maNhanVien]);

        if (!stylist) {
            req.flash('error', 'Không tìm thấy stylist');
            return res.redirect('/stylist');
        }

        // Lấy các dịch vụ mà stylist đã làm
        const dichVuDaLam = await thucThiQuery(`
            SELECT DISTINCT
                d.MaDichVu,
                d.TenDichVu,
                d.MoTa,
                d.GiaTien,
                d.HinhAnh,
                COUNT(DISTINCT lh.MaLichHen) AS SoLanLam,
                AVG(dg.SoSao) AS DiemTrungBinh
            FROM DichVu d
            JOIN ChiTietLichHen ctlh ON d.MaDichVu = ctlh.MaDichVu
            JOIN LichHen lh ON ctlh.MaLichHen = lh.MaLichHen
            LEFT JOIN DanhGia dg ON lh.MaLichHen = dg.MaLichHen AND dg.MaDichVu = d.MaDichVu
            WHERE lh.MaNhanVien = ? AND lh.TrangThai = 'Hoàn thành'
            GROUP BY d.MaDichVu, d.TenDichVu, d.MoTa, d.GiaTien, d.HinhAnh
            ORDER BY SoLanLam DESC
            LIMIT 20
        `, [maNhanVien]);

        // Lấy đánh giá của khách hàng về stylist
        const danhGia = await thucThiQuery(`
            SELECT 
                dg.*,
                d.TenDichVu,
                lh.NgayHen,
                kh.HoTen AS TenKhachHang
            FROM DanhGia dg
            JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
            JOIN DichVu d ON dg.MaDichVu = d.MaDichVu
            JOIN KhachHang k ON dg.MaKhachHang = k.MaKhachHang
            JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            WHERE lh.MaNhanVien = ?
            ORDER BY dg.NgayDanhGia DESC
            LIMIT 10
        `, [maNhanVien]);

        // Lấy lịch sử làm việc gần đây (các lịch hẹn đã hoàn thành)
        const lichSuLamViec = await thucThiQuery(`
            SELECT 
                lh.*,
                GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu,
                kh.HoTen AS TenKhachHang
            FROM LichHen lh
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            WHERE lh.MaNhanVien = ? AND lh.TrangThai = 'Hoàn thành'
            GROUP BY lh.MaLichHen
            ORDER BY lh.NgayHen DESC, lh.GioHen DESC
            LIMIT 10
        `, [maNhanVien]);

        // Tính kỹ năng (dựa trên các dịch vụ đã làm nhiều nhất)
        const kyNang = dichVuDaLam.map(dv => dv.TenDichVu).slice(0, 5);

        res.render('stylist/chiTiet', {
            title: `Stylist ${stylist.HoTen}`,
            nguoiDung: req.session?.nguoiDung || null,
            stylist: stylist,
            dichVuDaLam: dichVuDaLam || [],
            danhGia: danhGia || [],
            lichSuLamViec: lichSuLamViec || [],
            kyNang: kyNang || [],
            ...duLieuChung,
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi lấy chi tiết stylist:', error);
        req.flash('error', 'Có lỗi xảy ra khi tải thông tin stylist');
        res.redirect('/stylist');
    }
}

module.exports = {
    danhSach,
    chiTiet
};

