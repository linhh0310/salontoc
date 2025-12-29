const { thucThiQuery } = require('../config/ketNoiDatabase');

class DichVu {
    // Lấy tất cả dịch vụ
    static async layTatCa(maDanhMuc = null) {
        let sql = `SELECT d.*, dm.TenDanhMuc 
                   FROM DichVu d 
                   LEFT JOIN DanhMucDichVu dm ON d.MaDanhMuc = dm.MaDanhMuc 
                   WHERE d.TrangThai = 1`;
        const params = [];
        
        if (maDanhMuc) {
            sql += ' AND d.MaDanhMuc = ?';
            params.push(maDanhMuc);
        }
        
        sql += ' ORDER BY d.TenDichVu';
        return await thucThiQuery(sql, params);
    }

    // Lấy dịch vụ theo ID
    static async layTheoId(maDichVu) {
        const sql = `SELECT d.*, dm.TenDanhMuc 
                    FROM DichVu d 
                    LEFT JOIN DanhMucDichVu dm ON d.MaDanhMuc = dm.MaDanhMuc 
                    WHERE d.MaDichVu = ?`;
        const results = await thucThiQuery(sql, [maDichVu]);
        return results[0] || null;
    }

    // Tạo dịch vụ mới
    static async tao(duLieu) {
        const sql = `INSERT INTO DichVu 
            (MaDanhMuc, TenDichVu, MoTa, GiaTien, ThoiGianThucHien, HinhAnh) 
            VALUES (?, ?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.MaDanhMuc,
            duLieu.TenDichVu,
            duLieu.MoTa,
            duLieu.GiaTien,
            duLieu.ThoiGianThucHien,
            duLieu.HinhAnh || null
        ]);
        return result.insertId;
    }

    // Cập nhật dịch vụ
    static async capNhat(maDichVu, duLieu) {
        const sql = `UPDATE DichVu SET 
            MaDanhMuc = ?, TenDichVu = ?, MoTa = ?, 
            GiaTien = ?, ThoiGianThucHien = ?, HinhAnh = ?
            WHERE MaDichVu = ?`;
        await thucThiQuery(sql, [
            duLieu.MaDanhMuc,
            duLieu.TenDichVu,
            duLieu.MoTa,
            duLieu.GiaTien,
            duLieu.ThoiGianThucHien,
            duLieu.HinhAnh || null,
            maDichVu
        ]);
    }

    // Xóa dịch vụ (soft delete)
    static async xoa(maDichVu) {
        const sql = 'UPDATE DichVu SET TrangThai = 0 WHERE MaDichVu = ?';
        await thucThiQuery(sql, [maDichVu]);
    }

    // Lấy danh mục dịch vụ
    static async layDanhMuc() {
        const sql = 'SELECT * FROM DanhMucDichVu WHERE TrangThai = 1 ORDER BY TenDanhMuc';
        return await thucThiQuery(sql);
    }
}

module.exports = DichVu;

