// Script kiểm tra yêu cầu tư vấn trong database
const { thucThiQuery } = require('../config/ketNoiDatabase');

async function testYeuCauTuVan() {
    try {
        console.log('=== KIỂM TRA YÊU CẦU TƯ VẤN TRONG DATABASE ===\n');
        
        // 1. Kiểm tra tổng số yêu cầu
        const tongYeuCau = await thucThiQuery('SELECT COUNT(*) as total FROM YeuCauTuVan', []);
        console.log('📊 Tổng số yêu cầu tư vấn:', tongYeuCau[0]?.total || 0);
        
        // 2. Lấy tất cả yêu cầu (không filter)
        const allYeuCau = await thucThiQuery('SELECT * FROM YeuCauTuVan ORDER BY NgayTao DESC LIMIT 10', []);
        console.log('\n📋 10 yêu cầu gần nhất:');
        if (allYeuCau && allYeuCau.length > 0) {
            allYeuCau.forEach((yc, index) => {
                console.log(`\n${index + 1}. MaYeuCau: ${yc.MaYeuCau}`);
                console.log(`   HoTen: ${yc.HoTen}`);
                console.log(`   SoDienThoai: ${yc.SoDienThoai}`);
                console.log(`   Email: ${yc.Email || 'N/A'}`);
                console.log(`   TrangThai: ${yc.TrangThai}`);
                console.log(`   NgayTao: ${yc.NgayTao}`);
            });
        } else {
            console.log('   ❌ Không có yêu cầu nào trong database!');
        }
        
        // 3. Kiểm tra chi tiết yêu cầu
        if (allYeuCau && allYeuCau.length > 0) {
            const firstYeuCau = allYeuCau[0];
            const chiTiet = await thucThiQuery(
                'SELECT * FROM ChiTietYeuCauTuVan WHERE MaYeuCau = ?',
                [firstYeuCau.MaYeuCau]
            );
            console.log(`\n📋 Chi tiết dịch vụ của yêu cầu #${firstYeuCau.MaYeuCau}:`, chiTiet.length, 'dịch vụ');
        }
        
        // 4. Kiểm tra theo trạng thái
        const choXuLy = await thucThiQuery('SELECT COUNT(*) as count FROM YeuCauTuVan WHERE TrangThai = ?', ['Chờ xử lý']);
        console.log('\n📊 Yêu cầu "Chờ xử lý":', choXuLy[0]?.count || 0);
        
        console.log('\n✅ Hoàn thành kiểm tra!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

testYeuCauTuVan();


