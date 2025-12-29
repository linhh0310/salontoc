const { thucThiQuery } = require('../config/ketNoiDatabase');

class NguoiDung {
    // Lấy người dùng theo tên đăng nhập
    static async layTheoTenDangNhap(tenDangNhap) {
        const sql = 'SELECT * FROM NguoiDung WHERE TenDangNhap = ?';
        const results = await thucThiQuery(sql, [tenDangNhap]);
        return results[0] || null;
    }

    // Lấy người dùng theo ID
    static async layTheoId(maNguoiDung) {
        const sql = 'SELECT * FROM NguoiDung WHERE MaNguoiDung = ?';
        const results = await thucThiQuery(sql, [maNguoiDung]);
        return results[0] || null;
    }

    // Tạo người dùng mới
    static async tao(duLieu) {
        const sql = `INSERT INTO NguoiDung 
            (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro) 
            VALUES (?, ?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.TenDangNhap,
            duLieu.MatKhau,
            duLieu.HoTen,
            duLieu.Email,
            duLieu.SoDienThoai,
            duLieu.VaiTro || 'KhachHang'
        ]);
        return result.insertId;
    }

    // Cập nhật thông tin người dùng
    static async capNhat(maNguoiDung, duLieu) {
        const sql = `UPDATE NguoiDung SET 
            HoTen = ?, Email = ?, SoDienThoai = ?, NgayCapNhat = NOW()
            WHERE MaNguoiDung = ?`;
        await thucThiQuery(sql, [
            duLieu.HoTen,
            duLieu.Email,
            duLieu.SoDienThoai,
            maNguoiDung
        ]);
    }

    // Đổi mật khẩu
    static async doiMatKhau(maNguoiDung, matKhauMoi) {
        const sql = 'UPDATE NguoiDung SET MatKhau = ? WHERE MaNguoiDung = ?';
        await thucThiQuery(sql, [matKhauMoi, maNguoiDung]);
    }

    // Lấy danh sách người dùng
    static async layDanhSach(vaiTro = null) {
        let sql = 'SELECT * FROM NguoiDung WHERE 1=1';
        const params = [];
        
        if (vaiTro) {
            sql += ' AND VaiTro = ?';
            params.push(vaiTro);
        }
        
        sql += ' ORDER BY NgayTao DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy thông tin đầy đủ người dùng (kèm KhachHang hoặc NhanVien)
    static async layThongTinDayDu(maNguoiDung) {
        const nguoiDung = await this.layTheoId(maNguoiDung);
        if (!nguoiDung) return null;

        if (nguoiDung.VaiTro === 'KhachHang') {
            const sql = 'SELECT * FROM KhachHang WHERE MaNguoiDung = ?';
            const khachHang = await thucThiQuery(sql, [maNguoiDung]);
            nguoiDung.ThongTinChiTiet = khachHang[0] || null;
        } else if (nguoiDung.VaiTro === 'NhanVien') {
            const sql = 'SELECT * FROM NhanVien WHERE MaNguoiDung = ?';
            const nhanVien = await thucThiQuery(sql, [maNguoiDung]);
            nguoiDung.ThongTinChiTiet = nhanVien[0] || null;
        }

        return nguoiDung;
    }
}

module.exports = NguoiDung;

