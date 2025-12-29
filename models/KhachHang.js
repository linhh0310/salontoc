const { thucThiQuery } = require('../config/ketNoiDatabase');

class KhachHang {
    // Lấy tất cả khách hàng
    static async layTatCa(timKiem = null) {
        let sql = `
            SELECT k.*, 
                   nd.HoTen, nd.Email, nd.SoDienThoai, nd.NgayTao,
                   COUNT(DISTINCT dh.MaDonHang) AS SoDonHang,
                   COUNT(DISTINCT lh.MaLichHen) AS SoLichHen,
                   COALESCE(SUM(CASE WHEN dh.TrangThai = 'Đã hoàn thành' THEN dh.ThanhTien ELSE 0 END), 0) AS TongTienMuaHang
            FROM KhachHang k
            JOIN NguoiDung nd ON k.MaNguoiDung = nd.MaNguoiDung
            LEFT JOIN DonHang dh ON k.MaKhachHang = dh.MaKhachHang
            LEFT JOIN LichHen lh ON k.MaKhachHang = lh.MaKhachHang
            WHERE 1=1
        `;
        const params = [];
        
        if (timKiem) {
            sql += ' AND (nd.HoTen LIKE ? OR nd.SoDienThoai LIKE ? OR nd.Email LIKE ?)';
            const searchTerm = `%${timKiem}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        sql += ' GROUP BY k.MaKhachHang ORDER BY nd.NgayTao DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy khách hàng theo ID
    static async layTheoId(maKhachHang) {
        const sql = `
            SELECT k.*, 
                   nd.HoTen, nd.Email, nd.SoDienThoai, nd.NgayTao, nd.VaiTro
            FROM KhachHang k
            JOIN NguoiDung nd ON k.MaNguoiDung = nd.MaNguoiDung
            WHERE k.MaKhachHang = ?
        `;
        const results = await thucThiQuery(sql, [maKhachHang]);
        return results[0] || null;
    }

    // Lấy chi tiết khách hàng (kèm lịch sử)
    static async layChiTiet(maKhachHang) {
        const khachHang = await this.layTheoId(maKhachHang);
        if (!khachHang) return null;

        // Lấy lịch sử đơn hàng
        khachHang.DonHang = await thucThiQuery(`
            SELECT dh.*, COUNT(DISTINCT ctdh.MaChiTiet) AS SoSanPham
            FROM DonHang dh
            LEFT JOIN ChiTietDonHang ctdh ON dh.MaDonHang = ctdh.MaDonHang
            WHERE dh.MaKhachHang = ?
            GROUP BY dh.MaDonHang
            ORDER BY dh.NgayDat DESC
            LIMIT 20
        `, [maKhachHang]);

        // Lấy lịch sử lịch hẹn
        khachHang.LichHen = await thucThiQuery(`
            SELECT lh.*, nv.HoTen AS TenNhanVien
            FROM LichHen lh
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE lh.MaKhachHang = ?
            ORDER BY lh.NgayHen DESC, lh.GioHen DESC
            LIMIT 20
        `, [maKhachHang]);

        // Lấy lịch sử hóa đơn dịch vụ
        khachHang.HoaDonDichVu = await thucThiQuery(`
            SELECT hd.*, lh.NgayHen, lh.GioHen
            FROM HoaDonDichVu hd
            LEFT JOIN LichHen lh ON hd.MaLichHen = lh.MaLichHen
            WHERE hd.MaKhachHang = ?
            ORDER BY hd.NgayLap DESC
            LIMIT 20
        `, [maKhachHang]);

        return khachHang;
    }

    // Cập nhật thông tin khách hàng
    static async capNhat(maKhachHang, duLieu) {
        const { thucThiQuery } = require('../config/ketNoiDatabase');
        const NguoiDung = require('./NguoiDung');
        
        // Cập nhật NguoiDung
        if (duLieu.HoTen || duLieu.Email || duLieu.SoDienThoai) {
            const khachHang = await this.layTheoId(maKhachHang);
            if (khachHang) {
                await NguoiDung.capNhat(khachHang.MaNguoiDung, {
                    HoTen: duLieu.HoTen,
                    Email: duLieu.Email,
                    SoDienThoai: duLieu.SoDienThoai
                });
            }
        }
        
        // Cập nhật KhachHang
        const sql = `
            UPDATE KhachHang 
            SET NgaySinh = ?, GioiTinh = ?, DiaChi = ?, GhiChu = ?
            WHERE MaKhachHang = ?
        `;
        await thucThiQuery(sql, [
            duLieu.NgaySinh || null,
            duLieu.GioiTinh || null,
            duLieu.DiaChi || null,
            duLieu.GhiChu || null,
            maKhachHang
        ]);
    }

    // Cập nhật điểm tích lũy
    static async capNhatDiemTichLuy(maKhachHang, diem, ghiChu = null) {
        // Lấy điểm hiện tại
        const khachHang = await this.layTheoId(maKhachHang);
        if (!khachHang) return false;
        
        const diemHienTai = khachHang.DiemTichLuy || 0;
        const diemMoi = Math.max(0, diemHienTai + diem);
        
        await thucThiQuery(`
            UPDATE KhachHang 
            SET DiemTichLuy = ? 
            WHERE MaKhachHang = ?
        `, [diemMoi, maKhachHang]);
        
        return true;
    }

    // Khóa/mở khóa tài khoản
    static async khoaTaiKhoan(maKhachHang, biKhoa = true) {
        const khachHang = await this.layTheoId(maKhachHang);
        if (!khachHang) return false;
        
        // Cập nhật trạng thái trong NguoiDung (nếu có cột TrangThai)
        // Hoặc thêm ghi chú vào KhachHang
        await thucThiQuery(`
            UPDATE KhachHang 
            SET GhiChu = CONCAT(IFNULL(GhiChu, ''), ' | Tài khoản ${biKhoa ? 'đã bị khóa' : 'đã được mở khóa'} vào ', NOW())
            WHERE MaKhachHang = ?
        `, [maKhachHang]);
        
        return true;
    }
}

module.exports = KhachHang;

