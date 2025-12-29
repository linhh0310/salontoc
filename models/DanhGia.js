const { thucThiQuery } = require('../config/ketNoiDatabase');

class DanhGia {
    // Lấy tất cả đánh giá
    static async layTatCa(maDichVu = null, maNhanVien = null) {
        let sql = `SELECT dg.*, 
                   kh.HoTen AS TenKhachHang,
                   dv.TenDichVu,
                   nv.HoTen AS TenNhanVien,
                   lh.NgayHen, lh.GioHen
                   FROM DanhGia dg
                   LEFT JOIN KhachHang k ON dg.MaKhachHang = k.MaKhachHang
                   LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                   LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
                   LEFT JOIN NhanVien n ON dg.MaNhanVien = n.MaNhanVien
                   LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                   LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
                   WHERE 1=1`;
        const params = [];
        
        if (maDichVu) {
            sql += ' AND dg.MaDichVu = ?';
            params.push(maDichVu);
        }
        
        if (maNhanVien) {
            sql += ' AND dg.MaNhanVien = ?';
            params.push(maNhanVien);
        }
        
        sql += ' ORDER BY dg.NgayDanhGia DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy đánh giá theo ID
    static async layTheoId(maDanhGia) {
        const sql = `SELECT dg.*, 
                    kh.HoTen AS TenKhachHang,
                    dv.TenDichVu,
                    nv.HoTen AS TenNhanVien,
                    lh.NgayHen, lh.GioHen
                    FROM DanhGia dg
                    LEFT JOIN KhachHang k ON dg.MaKhachHang = k.MaKhachHang
                    LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                    LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
                    LEFT JOIN NhanVien n ON dg.MaNhanVien = n.MaNhanVien
                    LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                    LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
                    WHERE dg.MaDanhGia = ?`;
        const results = await thucThiQuery(sql, [maDanhGia]);
        return results[0] || null;
    }

    // Lấy đánh giá của khách hàng
    static async layCuaKhachHang(maKhachHang) {
        const sql = `SELECT dg.*, 
                    dv.TenDichVu,
                    nv.HoTen AS TenNhanVien,
                    lh.NgayHen, lh.GioHen
                    FROM DanhGia dg
                    LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
                    LEFT JOIN NhanVien n ON dg.MaNhanVien = n.MaNhanVien
                    LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                    LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
                    WHERE dg.MaKhachHang = ?
                    ORDER BY dg.NgayDanhGia DESC`;
        return await thucThiQuery(sql, [maKhachHang]);
    }

    // Tạo đánh giá mới
    static async tao(duLieu) {
        const sql = `INSERT INTO DanhGia 
            (MaKhachHang, MaDichVu, MaNhanVien, MaLichHen, SoSao, NoiDung) 
            VALUES (?, ?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.MaKhachHang,
            duLieu.MaDichVu || null,
            duLieu.MaNhanVien || null,
            duLieu.MaLichHen || null,
            duLieu.SoSao,
            duLieu.NoiDung || null
        ]);
        return result.insertId;
    }

    // Cập nhật đánh giá
    static async capNhat(maDanhGia, duLieu) {
        const sql = `UPDATE DanhGia SET 
            SoSao = ?, NoiDung = ?
            WHERE MaDanhGia = ?`;
        await thucThiQuery(sql, [
            duLieu.SoSao,
            duLieu.NoiDung || null,
            maDanhGia
        ]);
    }

    // Xóa đánh giá
    static async xoa(maDanhGia) {
        const sql = 'DELETE FROM DanhGia WHERE MaDanhGia = ?';
        await thucThiQuery(sql, [maDanhGia]);
    }

    // Kiểm tra khách hàng đã đánh giá dịch vụ/lịch hẹn chưa
    static async daDanhGia(maKhachHang, maDichVu = null, maLichHen = null, maNhanVien = null) {
        let sql = 'SELECT * FROM DanhGia WHERE MaKhachHang = ?';
        const params = [maKhachHang];
        
        if (maDichVu) {
            sql += ' AND MaDichVu = ?';
            params.push(maDichVu);
        }
        
        if (maLichHen) {
            sql += ' AND MaLichHen = ?';
            params.push(maLichHen);
        }
        
        if (maNhanVien) {
            sql += ' AND MaNhanVien = ?';
            params.push(maNhanVien);
        }
        
        const results = await thucThiQuery(sql, params);
        return results.length > 0 ? results[0] : null;
    }

    // Tính điểm trung bình
    static async diemTrungBinh(maDichVu = null, maNhanVien = null) {
        let sql = 'SELECT AVG(SoSao) AS DiemTrungBinh, COUNT(*) AS SoLuong FROM DanhGia WHERE 1=1';
        const params = [];
        
        if (maDichVu) {
            sql += ' AND MaDichVu = ?';
            params.push(maDichVu);
        }
        
        if (maNhanVien) {
            sql += ' AND MaNhanVien = ?';
            params.push(maNhanVien);
        }
        
        const results = await thucThiQuery(sql, params);
        return results[0] || { DiemTrungBinh: 0, SoLuong: 0 };
    }
}

module.exports = DanhGia;

