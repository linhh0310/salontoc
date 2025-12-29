const { thucThiQuery } = require('../config/ketNoiDatabase');

class ThongBao {
    // Tạo thông báo mới
    static async tao(duLieu) {
        const sql = `INSERT INTO ThongBao 
            (MaNguoiDung, LoaiThongBao, TieuDe, NoiDung, LienKet) 
            VALUES (?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.MaNguoiDung,
            duLieu.LoaiThongBao,
            duLieu.TieuDe,
            duLieu.NoiDung || null,
            duLieu.LienKet || null
        ]);
        return result.insertId;
    }

    // Lấy thông báo của người dùng
    static async layTheoNguoiDung(maNguoiDung, chuaDoc = null, limit = null) {
        let sql = `SELECT * FROM ThongBao WHERE MaNguoiDung = ?`;
        const params = [maNguoiDung];
        
        if (chuaDoc !== null) {
            sql += ' AND DaDoc = ?';
            params.push(chuaDoc ? 0 : 1);
        }
        
        sql += ' ORDER BY NgayTao DESC';
        
        // MySQL không hỗ trợ placeholder cho LIMIT, phải nối trực tiếp
        if (limit) {
            const limitValue = parseInt(limit);
            if (limitValue > 0) {
                sql += ` LIMIT ${limitValue}`;
            }
        }
        
        return await thucThiQuery(sql, params);
    }

    // Đếm số thông báo chưa đọc
    static async demChuaDoc(maNguoiDung) {
        const sql = `SELECT COUNT(*) AS SoLuong FROM ThongBao 
                     WHERE MaNguoiDung = ? AND DaDoc = 0`;
        const results = await thucThiQuery(sql, [maNguoiDung]);
        return results[0]?.SoLuong || 0;
    }

    // Đánh dấu đã đọc
    static async danhDauDaDoc(maThongBao) {
        const sql = 'UPDATE ThongBao SET DaDoc = 1 WHERE MaThongBao = ?';
        await thucThiQuery(sql, [maThongBao]);
    }

    // Đánh dấu tất cả đã đọc
    static async danhDauTatCaDaDoc(maNguoiDung) {
        const sql = 'UPDATE ThongBao SET DaDoc = 1 WHERE MaNguoiDung = ? AND DaDoc = 0';
        await thucThiQuery(sql, [maNguoiDung]);
    }

    // Xóa thông báo
    static async xoa(maThongBao) {
        const sql = 'DELETE FROM ThongBao WHERE MaThongBao = ?';
        await thucThiQuery(sql, [maThongBao]);
    }

    // Lấy thông báo theo ID
    static async layTheoId(maThongBao) {
        const sql = 'SELECT * FROM ThongBao WHERE MaThongBao = ?';
        const results = await thucThiQuery(sql, [maThongBao]);
        return results[0] || null;
    }
}

module.exports = ThongBao;

