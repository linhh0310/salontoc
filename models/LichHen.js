const { thucThiQuery } = require('../config/ketNoiDatabase');

class LichHen {
    // Lấy tất cả lịch hẹn
    static async layTatCa(maKhachHang = null, maNhanVien = null, trangThai = null) {
        let sql = `SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
                   FROM LichHen lh
                   LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
                   LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                   LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
                   LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                   WHERE 1=1`;
        const params = [];
        
        if (maKhachHang) {
            sql += ' AND lh.MaKhachHang = ?';
            params.push(maKhachHang);
        }
        
        if (maNhanVien) {
            sql += ' AND lh.MaNhanVien = ?';
            params.push(maNhanVien);
        }
        
        if (trangThai) {
            sql += ' AND lh.TrangThai = ?';
            params.push(trangThai);
        }
        
        sql += ' ORDER BY lh.NgayHen DESC, lh.GioHen DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy lịch hẹn theo ID
    static async layTheoId(maLichHen) {
        const sql = `SELECT lh.*, 
                    kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                    nv.HoTen AS TenNhanVien
                    FROM LichHen lh
                    LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
                    LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                    LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
                    LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                    WHERE lh.MaLichHen = ?`;
        const results = await thucThiQuery(sql, [maLichHen]);
        return results[0] || null;
    }

    // Lấy chi tiết lịch hẹn (kèm dịch vụ)
    static async layChiTiet(maLichHen) {
        const lichHen = await this.layTheoId(maLichHen);
        if (!lichHen) return null;

        const sql = `SELECT ctlh.*, d.TenDichVu, d.GiaTien AS GiaGoc
                    FROM ChiTietLichHen ctlh
                    LEFT JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
                    WHERE ctlh.MaLichHen = ?`;
        lichHen.ChiTietDichVu = await thucThiQuery(sql, [maLichHen]);
        
        return lichHen;
    }

    // Tạo lịch hẹn mới
    static async tao(duLieu) {
        const sql = `INSERT INTO LichHen 
            (MaKhachHang, MaNhanVien, NgayHen, GioHen, TrangThai, GhiChu) 
            VALUES (?, ?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.MaKhachHang,
            duLieu.MaNhanVien,
            duLieu.NgayHen,
            duLieu.GioHen,
            duLieu.TrangThai || 'Chờ xác nhận',
            duLieu.GhiChu || null
        ]);
        return result.insertId;
    }

    // Thêm chi tiết dịch vụ vào lịch hẹn
    static async themChiTiet(maLichHen, maDichVu, giaTien, ghiChu = null) {
        const sql = `INSERT INTO ChiTietLichHen 
            (MaLichHen, MaDichVu, GiaTien, GhiChu) 
            VALUES (?, ?, ?, ?)`;
        await thucThiQuery(sql, [maLichHen, maDichVu, giaTien, ghiChu]);
    }

    // Cập nhật trạng thái lịch hẹn
    static async capNhatTrangThai(maLichHen, trangThai) {
        const sql = 'UPDATE LichHen SET TrangThai = ? WHERE MaLichHen = ?';
        await thucThiQuery(sql, [trangThai, maLichHen]);
    }

    // Xóa lịch hẹn
    static async xoa(maLichHen) {
        const sql = 'DELETE FROM LichHen WHERE MaLichHen = ?';
        await thucThiQuery(sql, [maLichHen]);
    }

    // Lấy lịch hẹn theo ngày
    static async layTheoNgay(ngay) {
        const sql = `SELECT lh.*, 
                    kh.HoTen AS TenKhachHang,
                    nv.HoTen AS TenNhanVien
                    FROM LichHen lh
                    LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
                    LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                    LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
                    LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                    WHERE lh.NgayHen = ? AND lh.TrangThai != 'Hủy'
                    ORDER BY lh.GioHen`;
        return await thucThiQuery(sql, [ngay]);
    }
}

module.exports = LichHen;

