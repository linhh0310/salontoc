const { thucThiQuery } = require('../config/ketNoiDatabase');
const { maHoaMatKhau } = require('../utils/helpers');

async function taoTaiKhoanMacDinh() {
    try {
        console.log('Đang tạo tài khoản mặc định...');

        // Hash mật khẩu
        const matKhauAdmin = await maHoaMatKhau('admin123');
        const matKhauNhanVien = await maHoaMatKhau('nhanvien123');
        const matKhauKhachHang = await maHoaMatKhau('khachhang123');

        // Tạo Admin
        const sqlAdmin = `INSERT INTO NguoiDung (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro) 
                         VALUES (?, ?, ?, ?, ?, ?) 
                         ON DUPLICATE KEY UPDATE MatKhau = ?`;
        await thucThiQuery(sqlAdmin, [
            'admin', matKhauAdmin, 'Quản Trị Viên', 'admin@salon.com', '0123456789', 'Admin', matKhauAdmin
        ]);
        const adminResult = await thucThiQuery('SELECT MaNguoiDung FROM NguoiDung WHERE TenDangNhap = ?', ['admin']);
        const maAdmin = adminResult[0]?.MaNguoiDung;
        console.log('✅ Đã tạo/cập nhật tài khoản Admin');

        // Tạo Nhân viên
        const sqlNhanVien = `INSERT INTO NguoiDung (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro) 
                            VALUES (?, ?, ?, ?, ?, ?) 
                            ON DUPLICATE KEY UPDATE MatKhau = ?`;
        await thucThiQuery(sqlNhanVien, [
            'nhanvien1', matKhauNhanVien, 'Nguyễn Văn A', 'nhanvien@salon.com', '0987654321', 'NhanVien', matKhauNhanVien
        ]);
        const nhanVienResult = await thucThiQuery('SELECT MaNguoiDung FROM NguoiDung WHERE TenDangNhap = ?', ['nhanvien1']);
        const maNhanVien = nhanVienResult[0]?.MaNguoiDung;
        
        // Tạo thông tin nhân viên
        const sqlNhanVienInfo = `INSERT INTO NhanVien (MaNguoiDung, ChucVu, LuongCoBan, NgayVaoLam) 
                                 VALUES (?, ?, ?, ?) 
                                 ON DUPLICATE KEY UPDATE MaNguoiDung = MaNguoiDung`;
        await thucThiQuery(sqlNhanVienInfo, [maNhanVien, 'Nhân viên', 5000000, new Date()]);
        console.log('✅ Đã tạo tài khoản Nhân viên');

        // Tạo Khách hàng
        const sqlKhachHang = `INSERT INTO NguoiDung (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro) 
                             VALUES (?, ?, ?, ?, ?, ?) 
                             ON DUPLICATE KEY UPDATE MatKhau = ?`;
        await thucThiQuery(sqlKhachHang, [
            'khachhang1', matKhauKhachHang, 'Trần Thị B', 'khachhang@email.com', '0912345678', 'KhachHang', matKhauKhachHang
        ]);
        const khachHangResult = await thucThiQuery('SELECT MaNguoiDung FROM NguoiDung WHERE TenDangNhap = ?', ['khachhang1']);
        const maKhachHang = khachHangResult[0]?.MaNguoiDung;
        
        // Tạo thông tin khách hàng
        const sqlKhachHangInfo = `INSERT INTO KhachHang (MaNguoiDung) 
                                  VALUES (?) 
                                  ON DUPLICATE KEY UPDATE MaNguoiDung = MaNguoiDung`;
        await thucThiQuery(sqlKhachHangInfo, [maKhachHang]);
        console.log('✅ Đã tạo tài khoản Khách hàng');

        console.log('\n📝 Thông tin đăng nhập:');
        console.log('Admin:');
        console.log('  - Tên đăng nhập: admin');
        console.log('  - Mật khẩu: admin123');
        console.log('\nNhân viên:');
        console.log('  - Tên đăng nhập: nhanvien1');
        console.log('  - Mật khẩu: nhanvien123');
        console.log('\nKhách hàng:');
        console.log('  - Tên đăng nhập: khachhang1');
        console.log('  - Mật khẩu: khachhang123');

    } catch (error) {
        console.error('❌ Lỗi tạo tài khoản:', error);
    }
}

if (require.main === module) {
    require('dotenv').config();
    taoTaiKhoanMacDinh().then(() => {
        console.log('\n✅ Hoàn thành!');
        process.exit(0);
    });
}

module.exports = taoTaiKhoanMacDinh;

