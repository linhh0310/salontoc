const NguoiDung = require('../models/NguoiDung');
const { maHoaMatKhau, soSanhMatKhau, taoToken } = require('../utils/helpers');
const { thucThiQuery } = require('../config/ketNoiDatabase');

// Hiển thị trang đăng nhập
async function hienThiDangNhap(req, res) {
    if (req.session && req.session.nguoiDung) {
        return res.redirect('/');
    }
    res.render('xacThuc/dangNhap', { 
        title: 'Đăng nhập',
        nguoiDung: null,
        flash: {
            error: req.flash('error') || [],
            success: req.flash('success') || []
        }
    });
}

// Xử lý đăng nhập
async function xuLyDangNhap(req, res) {
    try {
        const { tenDangNhap, matKhau } = req.body;

        if (!tenDangNhap || !matKhau) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect('/dang-nhap');
        }

        // Tìm người dùng
        const nguoiDung = await NguoiDung.layTheoTenDangNhap(tenDangNhap);
        if (!nguoiDung) {
            req.flash('error', 'Tên đăng nhập hoặc mật khẩu không đúng');
            return res.redirect('/dang-nhap');
        }

        // Kiểm tra trạng thái
        if (nguoiDung.TrangThai === 0) {
            req.flash('error', 'Tài khoản đã bị vô hiệu hóa');
            return res.redirect('/dang-nhap');
        }

        // Kiểm tra mật khẩu
        const matKhauDung = await soSanhMatKhau(matKhau, nguoiDung.MatKhau);
        if (!matKhauDung) {
            req.flash('error', 'Tên đăng nhập hoặc mật khẩu không đúng');
            return res.redirect('/dang-nhap');
        }

        // Lấy thông tin chi tiết
        let thongTinChiTiet = null;
        if (nguoiDung.VaiTro === 'KhachHang') {
            const sql = 'SELECT * FROM KhachHang WHERE MaNguoiDung = ?';
            const results = await thucThiQuery(sql, [nguoiDung.MaNguoiDung]);
            thongTinChiTiet = results[0] || null;
        } else if (nguoiDung.VaiTro === 'NhanVien') {
            const sql = 'SELECT * FROM NhanVien WHERE MaNguoiDung = ?';
            const results = await thucThiQuery(sql, [nguoiDung.MaNguoiDung]);
            thongTinChiTiet = results[0] || null;
        }

        // Lưu vào session
        req.session.nguoiDung = {
            MaNguoiDung: nguoiDung.MaNguoiDung,
            TenDangNhap: nguoiDung.TenDangNhap,
            HoTen: nguoiDung.HoTen,
            VaiTro: nguoiDung.VaiTro,
            ThongTinChiTiet: thongTinChiTiet
        };

        // Set flash message thành công
        req.flash('success', 'Đăng nhập thành công!');

        // Redirect theo vai trò
        if (nguoiDung.VaiTro === 'Admin') {
            return res.redirect('/admin/dashboard');
        } else if (nguoiDung.VaiTro === 'NhanVien') {
            return res.redirect('/nhan-vien/dashboard');
        } else {
            // Khách hàng redirect về trang chủ
            return res.redirect('/');
        }
    } catch (error) {
        console.error('Lỗi đăng nhập:', error);
        req.flash('error', 'Có lỗi xảy ra, vui lòng thử lại');
        return res.redirect('/dang-nhap');
    }
}

// Hiển thị trang đăng ký
async function hienThiDangKy(req, res) {
    res.render('xacThuc/dangKy', { 
        title: 'Đăng ký',
        nguoiDung: null,
        flash: {
            error: req.flash('error') || [],
            success: req.flash('success') || []
        }
    });
}

// Xử lý đăng ký
async function xuLyDangKy(req, res) {
    try {
        const { tenDangNhap, matKhau, xacNhanMatKhau, hoTen, email, soDienThoai } = req.body;

        // Validation
        if (!tenDangNhap || !matKhau || !hoTen) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin bắt buộc');
            return res.redirect('/dang-ky');
        }

        if (matKhau !== xacNhanMatKhau) {
            req.flash('error', 'Mật khẩu xác nhận không khớp');
            return res.redirect('/dang-ky');
        }

        if (matKhau.length < 6) {
            req.flash('error', 'Mật khẩu phải có ít nhất 6 ký tự');
            return res.redirect('/dang-ky');
        }

        // Kiểm tra tên đăng nhập đã tồn tại
        const nguoiDungTonTai = await NguoiDung.layTheoTenDangNhap(tenDangNhap);
        if (nguoiDungTonTai) {
            req.flash('error', 'Tên đăng nhập đã tồn tại');
            return res.redirect('/dang-ky');
        }

        // Mã hóa mật khẩu
        const matKhauDaMaHoa = await maHoaMatKhau(matKhau);

        // Tạo người dùng mới
        const maNguoiDung = await NguoiDung.tao({
            TenDangNhap: tenDangNhap,
            MatKhau: matKhauDaMaHoa,
            HoTen: hoTen,
            Email: email || null,
            SoDienThoai: soDienThoai || null,
            VaiTro: 'KhachHang'
        });

        // Tạo thông tin khách hàng
        const sql = 'INSERT INTO KhachHang (MaNguoiDung) VALUES (?)';
        await thucThiQuery(sql, [maNguoiDung]);

        req.flash('success', 'Đăng ký thành công! Vui lòng đăng nhập');
        return res.redirect('/dang-nhap');
    } catch (error) {
        console.error('Lỗi đăng ký:', error);
        req.flash('error', 'Có lỗi xảy ra, vui lòng thử lại');
        return res.redirect('/dang-ky');
    }
}

// Đăng xuất
async function dangXuat(req, res) {
    req.session.destroy((err) => {
        if (err) {
            console.error('Lỗi đăng xuất:', err);
        }
        res.redirect('/dang-nhap');
    });
}

module.exports = {
    hienThiDangNhap,
    xuLyDangNhap,
    hienThiDangKy,
    xuLyDangKy,
    dangXuat
};

