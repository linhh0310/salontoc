const { thucThiQuery } = require('../config/ketNoiDatabase');
const SanPham = require('./SanPham');

class NhapKho {
    // Lấy tất cả phiếu nhập
    static async layTatCa(ngayBatDau = null, ngayKetThuc = null) {
        let sql = `
            SELECT nk.*, 
                   nv.HoTen AS TenNhanVien,
                   COUNT(ctnk.MaChiTiet) AS SoSanPham,
                   SUM(ctnk.ThanhTien) AS TongTienThucTe
            FROM NhapKho nk
            LEFT JOIN NhanVien n ON nk.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            LEFT JOIN ChiTietNhapKho ctnk ON nk.MaPhieuNhap = ctnk.MaPhieuNhap
            WHERE 1=1
        `;
        const params = [];
        
        if (ngayBatDau) {
            sql += ' AND DATE(nk.NgayNhap) >= ?';
            params.push(ngayBatDau);
        }
        if (ngayKetThuc) {
            sql += ' AND DATE(nk.NgayNhap) <= ?';
            params.push(ngayKetThuc);
        }
        
        sql += ' GROUP BY nk.MaPhieuNhap ORDER BY nk.NgayNhap DESC';
        
        return await thucThiQuery(sql, params);
    }

    // Lấy phiếu nhập theo ID
    static async layTheoId(maPhieuNhap) {
        const sql = `
            SELECT nk.*, 
                   nv.HoTen AS TenNhanVien
            FROM NhapKho nk
            LEFT JOIN NhanVien n ON nk.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE nk.MaPhieuNhap = ?
        `;
        const results = await thucThiQuery(sql, [maPhieuNhap]);
        return results[0] || null;
    }

    // Lấy chi tiết phiếu nhập
    static async layChiTiet(maPhieuNhap) {
        const sql = `
            SELECT ctnk.*, 
                   sp.TenSanPham, sp.DonViTinh
            FROM ChiTietNhapKho ctnk
            JOIN SanPham sp ON ctnk.MaSanPham = sp.MaSanPham
            WHERE ctnk.MaPhieuNhap = ?
            ORDER BY ctnk.MaChiTiet
        `;
        return await thucThiQuery(sql, [maPhieuNhap]);
    }

    // Tạo phiếu nhập mới
    static async tao(duLieu) {
        const { MaNhanVien, GhiChu, ChiTiet } = duLieu;
        
        // Tính tổng tiền
        let tongTien = 0;
        if (ChiTiet && Array.isArray(ChiTiet)) {
            tongTien = ChiTiet.reduce((sum, item) => {
                return sum + (parseFloat(item.ThanhTien) || 0);
            }, 0);
        }
        
        // Tạo phiếu nhập
        const sqlPhieuNhap = `
            INSERT INTO NhapKho (MaNhanVien, TongTien, GhiChu)
            VALUES (?, ?, ?)
        `;
        const result = await thucThiQuery(sqlPhieuNhap, [
            MaNhanVien || null,
            tongTien,
            GhiChu || null
        ]);
        
        const maPhieuNhap = result.insertId;
        
        // Tạo chi tiết và cập nhật số lượng tồn kho
        if (ChiTiet && Array.isArray(ChiTiet)) {
            for (const item of ChiTiet) {
                // Tạo chi tiết
                await thucThiQuery(`
                    INSERT INTO ChiTietNhapKho 
                    (MaPhieuNhap, MaSanPham, SoLuong, DonGia, ThanhTien)
                    VALUES (?, ?, ?, ?, ?)
                `, [
                    maPhieuNhap,
                    item.MaSanPham,
                    item.SoLuong,
                    item.DonGia,
                    item.ThanhTien
                ]);
                
                // Cập nhật số lượng tồn kho
                await SanPham.capNhatSoLuong(item.MaSanPham, item.SoLuong);
            }
        }
        
        return maPhieuNhap;
    }

    // Xóa phiếu nhập (phải trừ lại số lượng tồn kho)
    static async xoa(maPhieuNhap) {
        // Lấy chi tiết để trừ lại số lượng
        const chiTiet = await this.layChiTiet(maPhieuNhap);
        
        // Trừ lại số lượng tồn kho
        for (const item of chiTiet) {
            await SanPham.capNhatSoLuong(item.MaSanPham, -item.SoLuong);
        }
        
        // Xóa phiếu nhập (cascade sẽ xóa chi tiết)
        const sql = 'DELETE FROM NhapKho WHERE MaPhieuNhap = ?';
        await thucThiQuery(sql, [maPhieuNhap]);
    }
}

module.exports = NhapKho;
