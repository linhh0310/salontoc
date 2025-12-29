const { thucThiQuery } = require('../config/ketNoiDatabase');

async function capNhatAnhURL() {
    try {
        console.log('🔄 Đang cập nhật ảnh stylist bằng URL...\n');

        // Danh sách URL ảnh placeholder
        const anhURL = [
            { tenDangNhap: 'stylist1', url: 'https://i.pravatar.cc/400?img=1' },
            { tenDangNhap: 'stylist2', url: 'https://i.pravatar.cc/400?img=2' },
            { tenDangNhap: 'stylist3', url: 'https://i.pravatar.cc/400?img=3' },
            { tenDangNhap: 'stylist4', url: 'https://i.pravatar.cc/400?img=4' },
            { tenDangNhap: 'stylist5', url: 'https://i.pravatar.cc/400?img=5' }
        ];

        for (const item of anhURL) {
            await thucThiQuery(`
                UPDATE NhanVien nv
                JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
                SET nv.HinhAnh = ?
                WHERE nd.TenDangNhap = ?
            `, [item.url, item.tenDangNhap]);

            console.log(`✅ Đã cập nhật ảnh cho ${item.tenDangNhap}: ${item.url}`);
        }

        console.log('\n✅ Hoàn thành cập nhật!');
        console.log('💡 Refresh trang /stylist để xem kết quả');

    } catch (error) {
        console.error('❌ Lỗi:', error);
    }
}

if (require.main === module) {
    require('dotenv').config();
    capNhatAnhURL().then(() => {
        process.exit(0);
    });
}

module.exports = capNhatAnhURL;

