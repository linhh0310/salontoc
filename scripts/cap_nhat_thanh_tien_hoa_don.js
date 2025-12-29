// ============================================
// SCRIPT CẬP NHẬT THÀNH TIỀN CHO HÓA ĐƠN DỊCH VỤ
// Mục đích: Tự động cập nhật TongTien và ThanhTien từ ChiTietHoaDonDichVu
// ============================================

const { thucThiQuery } = require('../config/ketNoiDatabase');

async function capNhatThanhTienHoaDon() {
    try {
        console.log('🔄 Đang cập nhật thành tiền cho hóa đơn dịch vụ...');
        
        // Cập nhật TongTien và ThanhTien cho TẤT CẢ hóa đơn có chi tiết
        const result = await thucThiQuery(`
            UPDATE HoaDonDichVu hd
            INNER JOIN (
                SELECT 
                    MaHoaDon,
                    SUM(GiaTien) as TongTien
                FROM ChiTietHoaDonDichVu
                GROUP BY MaHoaDon
            ) as cthd ON hd.MaHoaDon = cthd.MaHoaDon
            SET 
                hd.TongTien = cthd.TongTien,
                hd.ThanhTien = GREATEST(cthd.TongTien - COALESCE(hd.GiamGia, 0), 0)
        `, []);
        
        console.log(`✅ Đã cập nhật ${result.affectedRows || 0} hóa đơn`);
        
        // Cập nhật trạng thái "Chưa thanh toán" thành "Đã thanh toán" cho hóa đơn có ThanhTien > 0
        const result2 = await thucThiQuery(`
            UPDATE HoaDonDichVu
            SET TrangThai = 'Đã thanh toán'
            WHERE TrangThai = 'Chưa thanh toán'
              AND ThanhTien > 0
        `, []);
        
        console.log(`✅ Đã cập nhật trạng thái cho ${result2.affectedRows || 0} hóa đơn`);
        
        // Kiểm tra tổng doanh thu tháng này
        const [doanhThu] = await thucThiQuery(`
            SELECT 
                (
                    SELECT COALESCE(SUM(ThanhTien), 0) 
                    FROM DonHang 
                    WHERE MONTH(NgayDat) = MONTH(CURDATE()) 
                      AND YEAR(NgayDat) = YEAR(CURDATE())
                      AND TrangThai = 'Hoàn thành'
                ) +
                (
                    SELECT COALESCE(SUM(ThanhTien), 0) 
                    FROM HoaDonDichVu 
                    WHERE MONTH(NgayLap) = MONTH(CURDATE()) 
                      AND YEAR(NgayLap) = YEAR(CURDATE())
                      AND TrangThai = 'Đã thanh toán'
                ) as TongDoanhThu
        `, []);
        
        console.log(`💰 Tổng doanh thu tháng này: ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(doanhThu.TongDoanhThu || 0)}`);
        
        return true;
    } catch (error) {
        console.error('❌ Lỗi cập nhật thành tiền hóa đơn:', error);
        return false;
    }
}

// Nếu chạy trực tiếp file này
if (require.main === module) {
    capNhatThanhTienHoaDon()
        .then(() => {
            console.log('✅ Hoàn thành!');
            process.exit(0);
        })
        .catch(error => {
            console.error('❌ Lỗi:', error);
            process.exit(1);
        });
}

module.exports = capNhatThanhTienHoaDon;

