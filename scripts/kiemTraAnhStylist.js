const { thucThiQuery } = require('../config/ketNoiDatabase');

async function kiemTraAnhStylist() {
    try {
        console.log('🔍 Đang kiểm tra dữ liệu ảnh stylist...\n');

        // Lấy danh sách stylist và ảnh
        const stylists = await thucThiQuery(`
            SELECT 
                nv.MaNhanVien,
                nd.TenDangNhap,
                nd.HoTen,
                nv.HinhAnh,
                CASE 
                    WHEN nv.HinhAnh IS NULL THEN '❌ Chưa có ảnh'
                    WHEN nv.HinhAnh = '' THEN '❌ Ảnh rỗng'
                    ELSE '✅ Có ảnh'
                END AS TrangThai
            FROM NhanVien nv
            JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
            WHERE nd.VaiTro = 'NhanVien'
            ORDER BY nv.MaNhanVien
        `);

        console.log('📊 Kết quả kiểm tra:\n');
        console.log('┌─────┬──────────────┬─────────────────────┬─────────────────────────────────────────┬─────────────┐');
        console.log('│ STT │ Tên đăng nhập │ Họ tên              │ Đường dẫn ảnh                            │ Trạng thái  │');
        console.log('├─────┼──────────────┼─────────────────────┼─────────────────────────────────────────┼─────────────┤');
        
        stylists.forEach((st, index) => {
            const stt = (index + 1).toString().padEnd(3);
            const tenDangNhap = (st.TenDangNhap || '').padEnd(12);
            const hoTen = (st.HoTen || '').substring(0, 19).padEnd(19);
            const hinhAnh = (st.HinhAnh || '(null)').substring(0, 39).padEnd(39);
            const trangThai = st.TrangThai.padEnd(11);
            console.log(`│ ${stt} │ ${tenDangNhap} │ ${hoTen} │ ${hinhAnh} │ ${trangThai} │`);
        });
        
        console.log('└─────┴──────────────┴─────────────────────┴─────────────────────────────────────────┴─────────────┘');

        // Đếm số stylist có ảnh
        const coAnh = stylists.filter(s => s.HinhAnh && s.HinhAnh.trim() !== '').length;
        const chuaCoAnh = stylists.length - coAnh;

        console.log(`\n📈 Thống kê:`);
        console.log(`   ✅ Có ảnh: ${coAnh}/${stylists.length}`);
        console.log(`   ❌ Chưa có ảnh: ${chuaCoAnh}/${stylists.length}`);

        if (chuaCoAnh > 0) {
            console.log(`\n💡 Hướng dẫn thêm ảnh:`);
            console.log(`   1. Đặt ảnh vào thư mục: public/uploads/stylist/`);
            console.log(`   2. Chạy SQL để cập nhật:`);
            console.log(`\n   UPDATE NhanVien nv`);
            console.log(`   JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung`);
            console.log(`   SET nv.HinhAnh = '/uploads/stylist/ten-file.jpg'`);
            console.log(`   WHERE nd.TenDangNhap = 'stylist1';`);
            console.log(`\n   3. Hoặc dùng URL ảnh từ internet:`);
            console.log(`   UPDATE NhanVien nv`);
            console.log(`   JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung`);
            console.log(`   SET nv.HinhAnh = 'https://i.pravatar.cc/400?img=1'`);
            console.log(`   WHERE nd.TenDangNhap = 'stylist1';`);
        }

    } catch (error) {
        console.error('❌ Lỗi kiểm tra:', error);
    }
}

if (require.main === module) {
    require('dotenv').config();
    kiemTraAnhStylist().then(() => {
        console.log('\n✅ Hoàn thành!');
        process.exit(0);
    });
}

module.exports = kiemTraAnhStylist;

