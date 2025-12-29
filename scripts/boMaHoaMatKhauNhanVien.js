require('dotenv').config();
const { thucThiQuery } = require('../config/ketNoiDatabase');

async function boMaHoaMatKhauNhanVien() {
    try {
        console.log('=== ĐANG BỎ MÃ HÓA MẬT KHẨU NHÂN VIÊN ===\n');
        console.log('⚠️  CẢNH BÁO: Việc lưu mật khẩu dạng plain text KHÔNG AN TOÀN!\n');
        
        // Lấy danh sách nhân viên
        const nhanVien = await thucThiQuery(`
            SELECT nd.MaNguoiDung, nd.TenDangNhap, nd.HoTen
            FROM NguoiDung nd
            INNER JOIN NhanVien nv ON nd.MaNguoiDung = nv.MaNguoiDung
            WHERE nd.VaiTro = 'NhanVien'
            ORDER BY nd.TenDangNhap
        `);
        
        if (!nhanVien || nhanVien.length === 0) {
            console.log('❌ Không tìm thấy nhân viên nào!');
            return;
        }
        
        console.log(`📋 Tìm thấy ${nhanVien.length} nhân viên. Đang cập nhật mật khẩu...\n`);
        
        // Mật khẩu mặc định cho từng nhân viên
        const matKhauMacDinh = {
            'nhanvien1': 'nhanvien123',
            'stylist1': 'stylist1',
            'stylist2': 'stylist2',
            'stylist3': 'stylist3',
            'stylist4': 'stylist4',
            'stylist5': 'stylist5'
        };
        
        for (const nv of nhanVien) {
            const matKhau = matKhauMacDinh[nv.TenDangNhap] || '123456';
            
            // Cập nhật mật khẩu thành plain text
            await thucThiQuery(
                'UPDATE NguoiDung SET MatKhau = ? WHERE MaNguoiDung = ?',
                [matKhau, nv.MaNguoiDung]
            );
            
            console.log(`✅ Đã cập nhật mật khẩu cho: ${nv.TenDangNhap} (${nv.HoTen})`);
            console.log(`   Mật khẩu: ${matKhau}`);
        }
        
        console.log('\n' + '═'.repeat(80));
        console.log('\n📝 DANH SÁCH TÀI KHOẢN VÀ MẬT KHẨU:');
        console.log('─'.repeat(80));
        
        nhanVien.forEach((nv, index) => {
            const matKhau = matKhauMacDinh[nv.TenDangNhap] || '123456';
            console.log(`${index + 1}. Tên đăng nhập: ${nv.TenDangNhap}`);
            console.log(`   Họ tên: ${nv.HoTen}`);
            console.log(`   Mật khẩu: ${matKhau}`);
            console.log('');
        });
        
        console.log('═'.repeat(80));
        console.log('\n⚠️  LƯU Ý QUAN TRỌNG:');
        console.log('   - Mật khẩu hiện đang được lưu dạng PLAIN TEXT (không mã hóa)');
        console.log('   - Điều này KHÔNG AN TOÀN và không được khuyến nghị trong môi trường production!');
        console.log('   - Nên sử dụng mã hóa mật khẩu (bcrypt) để bảo vệ dữ liệu người dùng.');
        console.log('\n✅ Hoàn thành!');
        
    } catch (error) {
        console.error('❌ Lỗi:', error);
    }
}

if (require.main === module) {
    boMaHoaMatKhauNhanVien().then(() => {
        process.exit(0);
    }).catch(err => {
        console.error('❌ Lỗi:', err);
        process.exit(1);
    });
}

module.exports = boMaHoaMatKhauNhanVien;



