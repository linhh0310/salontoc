const { thucThiQuery } = require('../config/ketNoiDatabase');

class DanhMucDichVu {
    // Lấy tất cả danh mục
    static async layTatCa(baoGomVoHieu = false) {
        let sql = 'SELECT * FROM DanhMucDichVu';
        if (!baoGomVoHieu) {
            sql += ' WHERE TrangThai = 1';
        }
        sql += ' ORDER BY TenDanhMuc';
        return await thucThiQuery(sql);
    }

    // Lấy danh mục theo ID
    static async layTheoId(maDanhMuc) {
        const sql = 'SELECT * FROM DanhMucDichVu WHERE MaDanhMuc = ?';
        const results = await thucThiQuery(sql, [maDanhMuc]);
        return results[0] || null;
    }

    // Tạo danh mục mới
    static async tao(duLieu) {
        const sql = `INSERT INTO DanhMucDichVu (TenDanhMuc, MoTa, TrangThai) 
                     VALUES (?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.TenDanhMuc,
            duLieu.MoTa || null,
            duLieu.TrangThai !== undefined ? duLieu.TrangThai : 1
        ]);
        return result.insertId;
    }

    // Cập nhật danh mục
    static async capNhat(maDanhMuc, duLieu) {
        const sql = `UPDATE DanhMucDichVu SET 
                     TenDanhMuc = ?, MoTa = ?, TrangThai = ?
                     WHERE MaDanhMuc = ?`;
        await thucThiQuery(sql, [
            duLieu.TenDanhMuc,
            duLieu.MoTa || null,
            duLieu.TrangThai !== undefined ? duLieu.TrangThai : 1,
            maDanhMuc
        ]);
    }

    // Xóa danh mục (soft delete)
    static async xoa(maDanhMuc) {
        // Kiểm tra xem có dịch vụ nào đang sử dụng danh mục này không
        const [dichVuCount] = await thucThiQuery(
            'SELECT COUNT(*) as total FROM DichVu WHERE MaDanhMuc = ? AND TrangThai = 1',
            [maDanhMuc]
        );
        
        if (dichVuCount.total > 0) {
            throw new Error('Không thể xóa danh mục vì còn dịch vụ đang sử dụng');
        }
        
        const sql = 'UPDATE DanhMucDichVu SET TrangThai = 0 WHERE MaDanhMuc = ?';
        await thucThiQuery(sql, [maDanhMuc]);
    }

    // Đếm số dịch vụ trong danh mục
    static async demSoDichVu(maDanhMuc) {
        const [result] = await thucThiQuery(
            'SELECT COUNT(*) as total FROM DichVu WHERE MaDanhMuc = ? AND TrangThai = 1',
            [maDanhMuc]
        );
        return result.total || 0;
    }
}

module.exports = DanhMucDichVu;
