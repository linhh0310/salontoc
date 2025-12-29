const { thucThiQuery } = require('../config/ketNoiDatabase');

async function capNhatAnhTuImg() {
    try {
        console.log('🔄 Đang cập nhật ảnh stylist từ thư mục public/img...\n');

        // Lấy danh sách stylist hiện tại
        const stylists = await thucThiQuery(`
            SELECT 
                nv.MaNhanVien,
                nd.TenDangNhap,
                nd.HoTen,
                nv.HinhAnh
            FROM NhanVien nv
            JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
            WHERE nd.VaiTro = 'NhanVien' AND nd.TenDangNhap LIKE 'stylist%'
            ORDER BY nd.TenDangNhap
        `);

        console.log('📋 Danh sách stylist hiện tại:');
        stylists.forEach((st, index) => {
            console.log(`   ${index + 1}. ${st.TenDangNhap} - ${st.HoTen}`);
            console.log(`      Ảnh hiện tại: ${st.HinhAnh || '(null)'}`);
        });

        // Mapping tên đăng nhập với số ảnh
        // Dựa vào đường dẫn cũ trong database: /uploads/stylist/67.jpg, 68.jpg, 69.jpg, 71.jpg, 70.png
        const mapping = {
            'stylist1': '67.jpg',  // Nguyễn Thị Hương
            'stylist2': '68.jpg',  // Trần Văn Minh
            'stylist3': '69.jpg',  // Lê Thị Lan
            'stylist4': '71.jpg',  // Phạm Đức Anh
            'stylist5': '70.png'   // Hoàng Thị Mai
        };

        console.log('\n🔄 Đang cập nhật...\n');

        for (const stylist of stylists) {
            const tenFile = mapping[stylist.TenDangNhap];
            if (tenFile) {
                const duongDan = `/img/${tenFile}`;
                
                await thucThiQuery(`
                    UPDATE NhanVien nv
                    JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
                    SET nv.HinhAnh = ?
                    WHERE nd.TenDangNhap = ?
                `, [duongDan, stylist.TenDangNhap]);

                console.log(`✅ ${stylist.TenDangNhap} (${stylist.HoTen}): ${duongDan}`);
            } else {
                console.log(`⚠️  Không tìm thấy mapping cho ${stylist.TenDangNhap}`);
            }
        }

        console.log('\n✅ Hoàn thành cập nhật!');
        console.log('💡 Refresh trang /stylist để xem kết quả');

        // Kiểm tra lại
        console.log('\n🔍 Kiểm tra lại:');
        const kiemTra = await thucThiQuery(`
            SELECT 
                nd.TenDangNhap,
                nd.HoTen,
                nv.HinhAnh
            FROM NhanVien nv
            JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
            WHERE nd.VaiTro = 'NhanVien' AND nd.TenDangNhap LIKE 'stylist%'
            ORDER BY nd.TenDangNhap
        `);

        kiemTra.forEach(st => {
            console.log(`   ${st.TenDangNhap}: ${st.HinhAnh || '(null)'}`);
        });

    } catch (error) {
        console.error('❌ Lỗi:', error);
    }
}

if (require.main === module) {
    require('dotenv').config();
    capNhatAnhTuImg().then(() => {
        process.exit(0);
    });
}

module.exports = capNhatAnhTuImg;

