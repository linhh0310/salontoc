/**
 * Script nhắc nhở lịch hẹn trước 24 giờ và 2 giờ
 * Chạy script này định kỳ (có thể dùng cron job hoặc node-cron)
 */

const { thucThiQuery } = require('../config/ketNoiDatabase');
const ThongBao = require('../models/ThongBao');

async function kiemTraVaGuiNhacNho() {
    try {
        console.log('Bắt đầu kiểm tra lịch hẹn cần nhắc nhở...');
        
        // Lấy tất cả lịch hẹn đã xác nhận trong 24 giờ tới
        const sql = `
            SELECT lh.*, 
                   k.MaNguoiDung,
                   kh.HoTen AS TenKhachHang
            FROM LichHen lh
            JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            WHERE lh.TrangThai = 'Đã xác nhận'
            AND DATE(lh.NgayHen) = DATE(DATE_ADD(NOW(), INTERVAL 1 DAY))
            AND TIME(lh.GioHen) BETWEEN TIME(DATE_SUB(NOW(), INTERVAL 1 HOUR)) 
                                   AND TIME(DATE_ADD(NOW(), INTERVAL 1 HOUR))
        `;
        
        const lichHen24h = await thucThiQuery(sql);
        
        // Lấy lịch hẹn trong 2 giờ tới
        const sql2h = `
            SELECT lh.*, 
                   k.MaNguoiDung,
                   kh.HoTen AS TenKhachHang
            FROM LichHen lh
            JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            WHERE lh.TrangThai = 'Đã xác nhận'
            AND DATE(lh.NgayHen) = CURDATE()
            AND TIME(lh.GioHen) BETWEEN TIME(DATE_SUB(NOW(), INTERVAL 30 MINUTE)) 
                                   AND TIME(DATE_ADD(NOW(), INTERVAL 30 MINUTE))
        `;
        
        const lichHen2h = await thucThiQuery(sql2h);
        
        // Kiểm tra và gửi thông báo nhắc nhở 24h
        for (const lh of lichHen24h) {
            // Kiểm tra xem đã gửi thông báo nhắc nhở 24h chưa
            const daGui = await thucThiQuery(`
                SELECT COUNT(*) AS count FROM ThongBao 
                WHERE MaNguoiDung = ? 
                AND LoaiThongBao = 'LichHen_NhacNho'
                AND NoiDung LIKE ?
                AND DATE(NgayTao) = CURDATE()
            `, [lh.MaNguoiDung, `%${lh.MaLichHen}%`]);
            
            if (daGui[0].count === 0) {
                await ThongBao.tao({
                    MaNguoiDung: lh.MaNguoiDung,
                    LoaiThongBao: 'LichHen_NhacNho',
                    TieuDe: 'Nhắc nhở lịch hẹn',
                    NoiDung: `Bạn có lịch hẹn vào ngày mai (${lh.NgayHen}) lúc ${lh.GioHen}. Vui lòng chuẩn bị sẵn sàng!`,
                    LienKet: `/lich-hen/${lh.MaLichHen}`
                });
                console.log(`Đã gửi thông báo nhắc nhở 24h cho lịch hẹn #${lh.MaLichHen}`);
            }
        }
        
        // Kiểm tra và gửi thông báo nhắc nhở 2h
        for (const lh of lichHen2h) {
            // Kiểm tra xem đã gửi thông báo nhắc nhở 2h chưa
            const daGui = await thucThiQuery(`
                SELECT COUNT(*) AS count FROM ThongBao 
                WHERE MaNguoiDung = ? 
                AND LoaiThongBao = 'LichHen_NhacNho'
                AND NoiDung LIKE ?
                AND DATE(NgayTao) = CURDATE()
                AND TIME(NgayTao) >= TIME(DATE_SUB(NOW(), INTERVAL 1 HOUR))
            `, [lh.MaNguoiDung, `%${lh.MaLichHen}%`]);
            
            if (daGui[0].count === 0) {
                await ThongBao.tao({
                    MaNguoiDung: lh.MaNguoiDung,
                    LoaiThongBao: 'LichHen_NhacNho',
                    TieuDe: 'Nhắc nhở lịch hẹn sắp tới',
                    NoiDung: `Lịch hẹn của bạn sẽ bắt đầu trong khoảng 2 giờ tới (${lh.NgayHen} lúc ${lh.GioHen}). Vui lòng có mặt đúng giờ!`,
                    LienKet: `/lich-hen/${lh.MaLichHen}`
                });
                console.log(`Đã gửi thông báo nhắc nhở 2h cho lịch hẹn #${lh.MaLichHen}`);
            }
        }
        
        console.log('Hoàn thành kiểm tra lịch hẹn.');
    } catch (error) {
        console.error('Lỗi khi kiểm tra và gửi nhắc nhở:', error);
    }
}

// Chạy script nếu được gọi trực tiếp
if (require.main === module) {
    kiemTraVaGuiNhacNho().then(() => {
        console.log('Script hoàn thành.');
        process.exit(0);
    }).catch(error => {
        console.error('Lỗi:', error);
        process.exit(1);
    });
}

module.exports = { kiemTraVaGuiNhacNho };

