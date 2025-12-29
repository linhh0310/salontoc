const { thucThiQuery } = require('../config/ketNoiDatabase');

class DanhMucSanPham {
    // Lấy tất cả danh mục
    static async layTatCa(baoGomVoHieu = false) {
        let sql = 'SELECT * FROM DanhMucSanPham';
        if (!baoGomVoHieu) {
            sql += ' WHERE TrangThai = 1';
        }
        sql += ' ORDER BY TenDanhMuc';
        return await thucThiQuery(sql);
    }

    // Lấy danh mục theo ID
    static async layTheoId(maDanhMuc) {
        const sql = 'SELECT * FROM DanhMucSanPham WHERE MaDanhMuc = ?';
        const results = await thucThiQuery(sql, [maDanhMuc]);
        return results[0] || null;
    }

    // Tạo danh mục mới
    static async tao(duLieu) {
        const sql = `INSERT INTO DanhMucSanPham (TenDanhMuc, MoTa, TrangThai) 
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
        const sql = `UPDATE DanhMucSanPham SET 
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
        // Kiểm tra xem có sản phẩm nào đang sử dụng danh mục này không
        const [sanPhamCount] = await thucThiQuery(
            'SELECT COUNT(*) as total FROM SanPham WHERE MaDanhMuc = ? AND TrangThai = 1',
            [maDanhMuc]
        );
        
        if (sanPhamCount.total > 0) {
            throw new Error('Không thể xóa danh mục vì còn sản phẩm đang sử dụng');
        }
        
        const sql = 'UPDATE DanhMucSanPham SET TrangThai = 0 WHERE MaDanhMuc = ?';
        await thucThiQuery(sql, [maDanhMuc]);
    }

    // Đếm số sản phẩm trong danh mục
    static async demSoSanPham(maDanhMuc) {
        const [result] = await thucThiQuery(
            'SELECT COUNT(*) as total FROM SanPham WHERE MaDanhMuc = ? AND TrangThai = 1',
            [maDanhMuc]
        );
        return result.total || 0;
    }
}

module.exports = DanhMucSanPham;
