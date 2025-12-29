const { thucThiQuery } = require('../config/ketNoiDatabase');

class HoaDonDichVu {
    // Lấy tất cả hóa đơn
    static async layTatCa(maKhachHang = null, trangThai = null) {
        let sql = `
            SELECT hd.*, 
                   lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM HoaDonDichVu hd
            LEFT JOIN LichHen lh ON hd.MaLichHen = lh.MaLichHen
            LEFT JOIN KhachHang k ON hd.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON hd.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        if (maKhachHang) {
            sql += ' AND hd.MaKhachHang = ?';
            params.push(maKhachHang);
        }
        
        if (trangThai) {
            sql += ' AND hd.TrangThai = ?';
            params.push(trangThai);
        }
        
        sql += ' ORDER BY hd.NgayLap DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy hóa đơn theo ID
    static async layTheoId(maHoaDon) {
        const sql = `
            SELECT hd.*, 
                   lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM HoaDonDichVu hd
            LEFT JOIN LichHen lh ON hd.MaLichHen = lh.MaLichHen
            LEFT JOIN KhachHang k ON hd.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON hd.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE hd.MaHoaDon = ?
        `;
        const results = await thucThiQuery(sql, [maHoaDon]);
        return results[0] || null;
    }

    // Lấy chi tiết hóa đơn
    static async layChiTiet(maHoaDon) {
        const hoaDon = await this.layTheoId(maHoaDon);
        if (!hoaDon) return null;

        const sql = `
            SELECT cthd.*, dv.TenDichVu
            FROM ChiTietHoaDonDichVu cthd
            LEFT JOIN DichVu dv ON cthd.MaDichVu = dv.MaDichVu
            WHERE cthd.MaHoaDon = ?
        `;
        hoaDon.ChiTietDichVu = await thucThiQuery(sql, [maHoaDon]);
        
        return hoaDon;
    }

    // Tạo hóa đơn mới
    static async tao(duLieu) {
        const sql = `
            INSERT INTO HoaDonDichVu 
            (MaLichHen, MaKhachHang, MaNhanVien, TongTien, GiamGia, ThanhTien, 
             PhuongThucThanhToan, TrangThai, GhiChu) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const result = await thucThiQuery(sql, [
            duLieu.MaLichHen || null,
            duLieu.MaKhachHang,
            duLieu.MaNhanVien || null,
            duLieu.TongTien || 0,
            duLieu.GiamGia || 0,
            duLieu.ThanhTien || 0,
            duLieu.PhuongThucThanhToan || null,
            duLieu.TrangThai || 'Chưa thanh toán',
            duLieu.GhiChu || null
        ]);
        return result.insertId;
    }

    // Thêm chi tiết hóa đơn
    static async themChiTiet(maHoaDon, maDichVu, giaTien, ghiChu = null) {
        const sql = `
            INSERT INTO ChiTietHoaDonDichVu 
            (MaHoaDon, MaDichVu, GiaTien, GhiChu) 
            VALUES (?, ?, ?, ?)
        `;
        await thucThiQuery(sql, [maHoaDon, maDichVu, giaTien, ghiChu]);
    }

    // Cập nhật trạng thái thanh toán
    static async capNhatTrangThai(maHoaDon, trangThai, phuongThucThanhToan = null) {
        let sql = 'UPDATE HoaDonDichVu SET TrangThai = ?';
        const params = [trangThai];
        
        if (phuongThucThanhToan) {
            sql += ', PhuongThucThanhToan = ?';
            params.push(phuongThucThanhToan);
        }
        
        sql += ' WHERE MaHoaDon = ?';
        params.push(maHoaDon);
        
        await thucThiQuery(sql, params);
    }

    // Kiểm tra lịch hẹn đã có hóa đơn chưa
    static async kiemTraLichHen(maLichHen) {
        const sql = 'SELECT * FROM HoaDonDichVu WHERE MaLichHen = ?';
        const results = await thucThiQuery(sql, [maLichHen]);
        return results[0] || null;
    }
}

module.exports = HoaDonDichVu;

