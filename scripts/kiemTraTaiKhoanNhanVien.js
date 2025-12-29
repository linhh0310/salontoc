require('dotenv').config();
const { thucThiQuery } = require('../config/ketNoiDatabase');

async function kiemTraTaiKhoanNhanVien() {
    try {
        console.log('=== ĐANG KIỂM TRA TÀI KHOẢN NHÂN VIÊN ===\n');
        
        const nhanVien = await thucThiQuery(`
            SELECT 
                nd.TenDangNhap, 
                nd.HoTen, 
                nd.Email, 
                nd.SoDienThoai, 
                nd.TrangThai,
                nv.MaNhanVien,
                nv.ChucVu, 
                nv.LuongCoBan,
                nv.NgayVaoLam,
                nv.TrangThaiLamViec
            FROM NguoiDung nd
            INNER JOIN NhanVien nv ON nd.MaNguoiDung = nv.MaNguoiDung
            WHERE nd.VaiTro = 'NhanVien'
            ORDER BY nd.TenDangNhap
        `);
        
        if (!nhanVien || nhanVien.length === 0) {
            console.log('❌ Không tìm thấy tài khoản nhân viên nào trong database!');
            console.log('\n💡 Bạn có thể tạo tài khoản nhân viên mặc định bằng cách chạy:');
            console.log('   node scripts/taoTaiKhoanMacDinh.js');
            return;
        }
        
        console.log(`📋 Tìm thấy ${nhanVien.length} tài khoản nhân viên:\n`);
        console.log('═'.repeat(80));
        
        nhanVien.forEach((nv, index) => {
            console.log(`\n${index + 1}. TÀI KHOẢN NHÂN VIÊN`);
            console.log('─'.repeat(80));
            console.log(`   👤 Tên đăng nhập: ${nv.TenDangNhap}`);
            console.log(`   📝 Họ tên: ${nv.HoTen}`);
            console.log(`   📧 Email: ${nv.Email || 'Chưa cập nhật'}`);
            console.log(`   📱 Số điện thoại: ${nv.SoDienThoai || 'Chưa cập nhật'}`);
            console.log(`   💼 Chức vụ: ${nv.ChucVu || 'Nhân viên'}`);
            if (nv.LuongCoBan) {
                console.log(`   💰 Lương cơ bản: ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(nv.LuongCoBan)}`);
            } else {
                console.log(`   💰 Lương cơ bản: Chưa cập nhật`);
            }
            if (nv.NgayVaoLam) {
                console.log(`   📅 Ngày vào làm: ${new Date(nv.NgayVaoLam).toLocaleDateString('vi-VN')}`);
            } else {
                console.log(`   📅 Ngày vào làm: Chưa cập nhật`);
            }
            console.log(`   🔐 Trạng thái tài khoản: ${nv.TrangThai === 1 ? '✅ Hoạt động' : '❌ Vô hiệu hóa'}`);
            console.log(`   💼 Trạng thái làm việc: ${nv.TrangThaiLamViec === 1 ? '✅ Đang làm việc' : '❌ Nghỉ việc'}`);
            console.log(`   🆔 Mã nhân viên: ${nv.MaNhanVien}`);
        });
        
        console.log('\n' + '═'.repeat(80));
        console.log(`\n📊 Tổng kết:`);
        console.log(`   - Tổng số nhân viên: ${nhanVien.length}`);
        console.log(`   - Đang hoạt động: ${nhanVien.filter(nv => nv.TrangThai === 1).length}`);
        console.log(`   - Đang làm việc: ${nhanVien.filter(nv => nv.TrangThaiLamViec === 1).length}`);
        
        console.log('\n⚠️  LƯU Ý:');
        console.log('   - Mật khẩu được mã hóa trong database, không thể hiển thị.');
        console.log('   - Nếu quên mật khẩu, Admin có thể đặt lại mật khẩu trong trang quản lý nhân viên.');
        console.log('   - Tài khoản mặc định (nếu có): Tên đăng nhập: nhanvien1, Mật khẩu: nhanvien123');
        
    } catch (error) {
        console.error('❌ Lỗi kiểm tra tài khoản nhân viên:', error);
    }
}

if (require.main === module) {
    kiemTraTaiKhoanNhanVien().then(() => {
        console.log('\n✅ Hoàn thành!');
        process.exit(0);
    }).catch(err => {
        console.error('❌ Lỗi:', err);
        process.exit(1);
    });
}

module.exports = kiemTraTaiKhoanNhanVien;



