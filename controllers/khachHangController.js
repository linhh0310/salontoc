const { thucThiQuery } = require('../config/ketNoiDatabase');
const NguoiDung = require('../models/NguoiDung');
const LichHen = require('../models/LichHen');
const DonHang = require('../models/DonHang');
const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');
const bcrypt = require('bcryptjs');

// Helper: Lấy dữ liệu chung cho navbar
async function layDuLieuChung(maKhachHang) {
    const [danhMucSanPham, danhMucDichVu] = await Promise.all([
        thucThiQuery('SELECT * FROM DanhMucSanPham WHERE TrangThai = 1'),
        thucThiQuery('SELECT * FROM DanhMucDichVu WHERE TrangThai = 1')
    ]);
    return { danhMucSanPham: danhMucSanPham || [], danhMucDichVu: danhMucDichVu || [] };
}

// Trang chính "Tài khoản của tôi" - hiển thị tổng quan
async function taiKhoanCuaToi(req, res) {
    try {
        const maNguoiDung = req.session.nguoiDung.MaNguoiDung;
        
        // Kiểm tra và lấy MaKhachHang
        let maKhachHang = null;
        if (req.session.nguoiDung.ThongTinChiTiet && req.session.nguoiDung.ThongTinChiTiet.MaKhachHang) {
            maKhachHang = req.session.nguoiDung.ThongTinChiTiet.MaKhachHang;
        } else {
            // Nếu chưa có, tìm trong database
            const [khachHang] = await thucThiQuery(
                'SELECT MaKhachHang FROM KhachHang WHERE MaNguoiDung = ?',
                [maNguoiDung]
            );
            if (khachHang) {
                maKhachHang = khachHang.MaKhachHang;
                // Cập nhật session
                if (!req.session.nguoiDung.ThongTinChiTiet) {
                    req.session.nguoiDung.ThongTinChiTiet = {};
                }
                req.session.nguoiDung.ThongTinChiTiet.MaKhachHang = maKhachHang;
            } else {
                req.flash('error', 'Không tìm thấy thông tin khách hàng');
                return res.redirect('/');
            }
        }
        
        const tab = req.query.tab || 'tong-quan';

        // Lấy thông tin khách hàng đầy đủ
        const nguoiDungDayDu = await NguoiDung.layThongTinDayDu(maNguoiDung);
        const duLieuChung = await layDuLieuChung(maKhachHang);

        // Lấy dữ liệu cho từng tab
        let duLieuTab = {};
        
        if (tab === 'tong-quan' || tab === 'lich-hen') {
            const ngayHomNay = new Date().toISOString().split('T')[0];
            duLieuTab.lichHenSapToi = await thucThiQuery(`
                SELECT lh.*, nv.HoTen AS TenNhanVien,
                       GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu,
                       GROUP_CONCAT(DISTINCT d.GiaTien SEPARATOR ', ') AS GiaTienDichVu
                FROM LichHen lh
                LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
                LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
                LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
                WHERE lh.MaKhachHang = ? 
                AND lh.TrangThai NOT IN ('Hoàn thành', 'Hủy')
                AND (lh.NgayHen > ? OR (lh.NgayHen = ? AND lh.GioHen >= CURTIME()))
                GROUP BY lh.MaLichHen
                ORDER BY lh.NgayHen ASC, lh.GioHen ASC
            `, [maKhachHang, ngayHomNay, ngayHomNay]);
        }

        if (tab === 'tong-quan' || tab === 'lich-su') {
            duLieuTab.lichSuDichVu = await thucThiQuery(`
                SELECT lh.*, nv.HoTen AS TenNhanVien,
                       GROUP_CONCAT(DISTINCT d.TenDichVu SEPARATOR ', ') AS DanhSachDichVu,
                       GROUP_CONCAT(DISTINCT d.GiaTien SEPARATOR ', ') AS GiaTienDichVu,
                       hd.MaHoaDon, hd.ThanhTien AS TongTienHoaDon, hd.TrangThai AS TrangThaiThanhToan
                FROM LichHen lh
                LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
                LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
                LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
                LEFT JOIN HoaDonDichVu hd ON lh.MaLichHen = hd.MaLichHen
                WHERE lh.MaKhachHang = ? AND lh.TrangThai = 'Hoàn thành'
                GROUP BY lh.MaLichHen
                ORDER BY lh.NgayHen DESC, lh.GioHen DESC
                LIMIT 50
            `, [maKhachHang]);
        }

        if (tab === 'tong-quan' || tab === 'don-hang') {
            duLieuTab.donHangCuaToi = await DonHang.layTatCa(maKhachHang, null);
        }

        if (tab === 'tong-quan' || tab === 'diem-tich-luy') {
            const [thongTinKhachHang] = await thucThiQuery(
                'SELECT DiemTichLuy FROM KhachHang WHERE MaKhachHang = ?',
                [maKhachHang]
            );
            duLieuTab.diemTichLuy = thongTinKhachHang ? thongTinKhachHang.DiemTichLuy : 0;
            
            // Lịch sử tích lũy điểm (từ đơn hàng và dịch vụ)
            duLieuTab.lichSuTichLuy = await thucThiQuery(`
                SELECT 'Đơn hàng' AS Loai, dh.NgayDat AS NgayGiaoDich, dh.ThanhTien AS GiaTri, 
                       ROUND(dh.ThanhTien / 1000) AS DiemTichLuy, dh.MaDonHang AS MaGiaoDich
                FROM DonHang dh
                WHERE dh.MaKhachHang = ? AND dh.TrangThai = 'Đã hoàn thành'
                UNION ALL
                SELECT 'Dịch vụ' AS Loai, hd.NgayLap AS NgayGiaoDich, hd.ThanhTien AS GiaTri,
                       ROUND(hd.ThanhTien / 1000) AS DiemTichLuy, hd.MaHoaDon AS MaGiaoDich
                FROM HoaDonDichVu hd
                WHERE hd.MaKhachHang = ? AND hd.TrangThai = 'Đã thanh toán'
                ORDER BY NgayGiaoDich DESC
                LIMIT 20
            `, [maKhachHang, maKhachHang]);
        }

        if (tab === 'tong-quan' || tab === 'danh-gia') {
            duLieuTab.danhGiaCuaToi = await thucThiQuery(`
                SELECT dg.*, dv.TenDichVu, dv.MaDichVu, lh.NgayHen, lh.MaLichHen
                FROM DanhGia dg
                LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
                LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
                WHERE dg.MaKhachHang = ?
                ORDER BY dg.NgayDanhGia DESC
            `, [maKhachHang]);
        }

        if (tab === 'tong-quan' || tab === 'cap-nhat') {
            const [thongTinKhachHang] = await thucThiQuery(`
                SELECT k.*, nd.HoTen, nd.Email, nd.SoDienThoai
                FROM KhachHang k
                JOIN NguoiDung nd ON k.MaNguoiDung = nd.MaNguoiDung
                WHERE k.MaKhachHang = ?
            `, [maKhachHang]);
            duLieuTab.thongTinKhachHang = thongTinKhachHang || null;
        }

        res.render('khachHang/taiKhoanCuaToi', {
            title: 'Tài khoản của tôi',
            nguoiDung: req.session.nguoiDung,
            thongTinDayDu: nguoiDungDayDu,
            tab: tab,
            ...duLieuTab,
            ...duLieuChung,
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi trang tài khoản của tôi:', error);
        req.flash('error', 'Có lỗi xảy ra khi tải thông tin');
        res.redirect('/');
    }
}

// Cập nhật thông tin cá nhân
async function capNhatThongTin(req, res) {
    try {
        const maNguoiDung = req.session.nguoiDung.MaNguoiDung;
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet.MaKhachHang;
        const { hoTen, email, soDienThoai, ngaySinh, gioiTinh, diaChi } = req.body;

        // Cập nhật thông tin người dùng
        await NguoiDung.capNhat(maNguoiDung, {
            HoTen: hoTen,
            Email: email,
            SoDienThoai: soDienThoai
        });

        // Cập nhật thông tin khách hàng
        await thucThiQuery(`
            UPDATE KhachHang 
            SET NgaySinh = ?, GioiTinh = ?, DiaChi = ?
            WHERE MaKhachHang = ?
        `, [ngaySinh || null, gioiTinh || null, diaChi || null, maKhachHang]);

        // Cập nhật lại session
        const nguoiDungDayDu = await NguoiDung.layThongTinDayDu(maNguoiDung);
        req.session.nguoiDung = {
            ...req.session.nguoiDung,
            HoTen: nguoiDungDayDu.HoTen,
            Email: nguoiDungDayDu.Email,
            SoDienThoai: nguoiDungDayDu.SoDienThoai,
            ThongTinChiTiet: nguoiDungDayDu.ThongTinChiTiet
        };

        req.flash('success', 'Cập nhật thông tin thành công!');
        res.redirect('/tai-khoan-cua-toi?tab=cap-nhat');
    } catch (error) {
        console.error('Lỗi cập nhật thông tin:', error);
        req.flash('error', 'Có lỗi xảy ra khi cập nhật thông tin');
        res.redirect('/tai-khoan-cua-toi');
    }
}

// Đổi mật khẩu
async function doiMatKhau(req, res) {
    try {
        const maNguoiDung = req.session.nguoiDung.MaNguoiDung;
        const { matKhauCu, matKhauMoi, xacNhanMatKhau } = req.body;

        if (!matKhauCu || !matKhauMoi || !xacNhanMatKhau) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect('/tai-khoan-cua-toi');
        }

        if (matKhauMoi !== xacNhanMatKhau) {
            req.flash('error', 'Mật khẩu xác nhận không khớp');
            return res.redirect('/tai-khoan-cua-toi');
        }

        if (matKhauMoi.length < 6) {
            req.flash('error', 'Mật khẩu mới phải có ít nhất 6 ký tự');
            return res.redirect('/tai-khoan-cua-toi');
        }

        // Kiểm tra mật khẩu cũ
        const nguoiDung = await NguoiDung.layTheoId(maNguoiDung);
        const matKhauDung = await bcrypt.compare(matKhauCu, nguoiDung.MatKhau);
        if (!matKhauDung) {
            req.flash('error', 'Mật khẩu cũ không đúng');
            return res.redirect('/tai-khoan-cua-toi');
        }

        // Mã hóa mật khẩu mới
        const matKhauDaMaHoa = await bcrypt.hash(matKhauMoi, 10);
        await NguoiDung.doiMatKhau(maNguoiDung, matKhauDaMaHoa);

        req.flash('success', 'Đổi mật khẩu thành công!');
        res.redirect('/tai-khoan-cua-toi?tab=cap-nhat');
    } catch (error) {
        console.error('Lỗi đổi mật khẩu:', error);
        req.flash('error', 'Có lỗi xảy ra khi đổi mật khẩu');
        res.redirect('/tai-khoan-cua-toi');
    }
}

module.exports = {
    taiKhoanCuaToi,
    capNhatThongTin,
    doiMatKhau
};
