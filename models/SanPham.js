const { thucThiQuery } = require('../config/ketNoiDatabase');

class SanPham {
    // Lấy tất cả sản phẩm
    static async layTatCa(maDanhMuc = null) {
        let sql = `SELECT s.*, dm.TenDanhMuc 
                   FROM SanPham s 
                   LEFT JOIN DanhMucSanPham dm ON s.MaDanhMuc = dm.MaDanhMuc 
                   WHERE s.TrangThai = 1`;
        const params = [];
        
        if (maDanhMuc) {
            sql += ' AND s.MaDanhMuc = ?';
            params.push(maDanhMuc);
        }
        
        sql += ' ORDER BY s.TenSanPham';
        return await thucThiQuery(sql, params);
    }

    // Lấy sản phẩm theo ID
    static async layTheoId(maSanPham) {
        const sql = `SELECT s.*, dm.TenDanhMuc 
                    FROM SanPham s 
                    LEFT JOIN DanhMucSanPham dm ON s.MaDanhMuc = dm.MaDanhMuc 
                    WHERE s.MaSanPham = ?`;
        const results = await thucThiQuery(sql, [maSanPham]);
        return results[0] || null;
    }

    // Tạo sản phẩm mới
    static async tao(duLieu) {
        const sql = `INSERT INTO SanPham 
            (MaDanhMuc, TenSanPham, MoTa, GiaBan, GiaNhap, SoLuongTon, DonViTinh, HinhAnh) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.MaDanhMuc,
            duLieu.TenSanPham,
            duLieu.MoTa,
            duLieu.GiaBan,
            duLieu.GiaNhap,
            duLieu.SoLuongTon || 0,
            duLieu.DonViTinh || 'Cái',
            duLieu.HinhAnh || null
        ]);
        return result.insertId;
    }

    // Cập nhật sản phẩm
    static async capNhat(maSanPham, duLieu) {
        const sql = `UPDATE SanPham SET 
            MaDanhMuc = ?, TenSanPham = ?, MoTa = ?, 
            GiaBan = ?, GiaNhap = ?, SoLuongTon = ?, DonViTinh = ?, HinhAnh = ?
            WHERE MaSanPham = ?`;
        await thucThiQuery(sql, [
            duLieu.MaDanhMuc,
            duLieu.TenSanPham,
            duLieu.MoTa,
            duLieu.GiaBan,
            duLieu.GiaNhap,
            duLieu.SoLuongTon,
            duLieu.DonViTinh,
            duLieu.HinhAnh || null,
            maSanPham
        ]);
    }

    // Xóa sản phẩm (soft delete)
    static async xoa(maSanPham) {
        const sql = 'UPDATE SanPham SET TrangThai = 0 WHERE MaSanPham = ?';
        await thucThiQuery(sql, [maSanPham]);
    }

    // Cập nhật số lượng tồn kho
    static async capNhatSoLuong(maSanPham, soLuong) {
        const sql = 'UPDATE SanPham SET SoLuongTon = SoLuongTon + ? WHERE MaSanPham = ?';
        await thucThiQuery(sql, [soLuong, maSanPham]);
    }

    // Lấy danh mục sản phẩm
    static async layDanhMuc() {
        const sql = 'SELECT * FROM DanhMucSanPham WHERE TrangThai = 1 ORDER BY TenDanhMuc';
        return await thucThiQuery(sql);
    }
}

module.exports = SanPham;

