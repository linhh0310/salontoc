// Script sửa encoding cho tất cả các bảng
const { thucThiQuery } = require('../config/ketNoiDatabase');

async function fixEncoding() {
    try {
        console.log('🔧 Đang sửa encoding cho tất cả các bảng...\n');

        const tables = [
            'NguoiDung', 'KhachHang', 'NhanVien',
            'DanhMucDichVu', 'DichVu',
            'DanhMucSanPham', 'SanPham',
            'LichHen', 'ChiTietLichHen',
            'DonHang', 'ChiTietDonHang',
            'HoaDonDichVu', 'ChiTietHoaDonDichVu',
            'NhapKho', 'ChiTietNhapKho',
            'DanhGia'
        ];

        for (const table of tables) {
            try {
                await thucThiQuery(`ALTER TABLE ${table} CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
                console.log(`✅ Đã sửa encoding cho bảng: ${table}`);
            } catch (error) {
                console.log(`⚠️  Lỗi khi sửa bảng ${table}: ${error.message}`);
            }
        }

        console.log('\n✅ Hoàn thành sửa encoding!');
    } catch (error) {
        console.error('❌ Lỗi:', error);
    }
}

if (require.main === module) {
    require('dotenv').config();
    fixEncoding().then(() => {
        process.exit(0);
    });
}

module.exports = fixEncoding;

