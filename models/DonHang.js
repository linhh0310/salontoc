const { thucThiQuery } = require('../config/ketNoiDatabase');

class DonHang {
    // Lấy tất cả đơn hàng
    static async layTatCa(maKhachHang = null, trangThai = null) {
        let sql = `SELECT dh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
                   FROM DonHang dh
                   LEFT JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
                   LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                   LEFT JOIN NhanVien n ON dh.MaNhanVien = n.MaNhanVien
                   LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                   WHERE 1=1`;
        const params = [];
        
        if (maKhachHang) {
            sql += ' AND dh.MaKhachHang = ?';
            params.push(maKhachHang);
        }
        
        if (trangThai) {
            sql += ' AND dh.TrangThai = ?';
            params.push(trangThai);
        }
        
        sql += ' ORDER BY dh.NgayDat DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy đơn hàng theo ID
    static async layTheoId(maDonHang) {
        const sql = `SELECT dh.*, 
                    kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                    nv.HoTen AS TenNhanVien
                    FROM DonHang dh
                    LEFT JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
                    LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                    LEFT JOIN NhanVien n ON dh.MaNhanVien = n.MaNhanVien
                    LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
                    WHERE dh.MaDonHang = ?`;
        const results = await thucThiQuery(sql, [maDonHang]);
        return results[0] || null;
    }

    // Lấy chi tiết đơn hàng
    static async layChiTiet(maDonHang) {
        const donHang = await this.layTheoId(maDonHang);
        if (!donHang) return null;

        const sql = `SELECT ctdh.*, s.TenSanPham, s.DonViTinh
                    FROM ChiTietDonHang ctdh
                    LEFT JOIN SanPham s ON ctdh.MaSanPham = s.MaSanPham
                    WHERE ctdh.MaDonHang = ?`;
        donHang.ChiTietSanPham = await thucThiQuery(sql, [maDonHang]);
        
        return donHang;
    }

    // Tạo đơn hàng mới
    static async tao(duLieu) {
        const sql = `INSERT INTO DonHang 
            (MaKhachHang, MaNhanVien, TongTien, GiamGia, ThanhTien, 
             PhuongThucThanhToan, TrangThai, GhiChu, MaVoucher) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.MaKhachHang,
            duLieu.MaNhanVien || null,
            duLieu.TongTien || 0,
            duLieu.GiamGia || 0,
            duLieu.ThanhTien || 0,
            duLieu.PhuongThucThanhToan || null,
            duLieu.TrangThai || 'Chờ xử lý',
            duLieu.GhiChu || null,
            duLieu.MaVoucher || null
        ]);
        return result.insertId;
    }

    // Thêm chi tiết đơn hàng
    static async themChiTiet(maDonHang, maSanPham, soLuong, donGia) {
        const thanhTien = soLuong * donGia;
        const sql = `INSERT INTO ChiTietDonHang 
            (MaDonHang, MaSanPham, SoLuong, DonGia, ThanhTien) 
            VALUES (?, ?, ?, ?, ?)`;
        await thucThiQuery(sql, [maDonHang, maSanPham, soLuong, donGia, thanhTien]);
        
        // Cập nhật số lượng tồn kho
        const sqlUpdate = 'UPDATE SanPham SET SoLuongTon = SoLuongTon - ? WHERE MaSanPham = ?';
        await thucThiQuery(sqlUpdate, [soLuong, maSanPham]);
    }

    // Cập nhật tổng tiền đơn hàng
    static async capNhatTongTien(maDonHang) {
        const sql = `UPDATE DonHang SET 
            TongTien = (SELECT SUM(ThanhTien) FROM ChiTietDonHang WHERE MaDonHang = ?),
            ThanhTien = TongTien - GiamGia
            WHERE MaDonHang = ?`;
        await thucThiQuery(sql, [maDonHang, maDonHang]);
    }

    // Cập nhật trạng thái đơn hàng
    static async capNhatTrangThai(maDonHang, trangThai) {
        const sql = 'UPDATE DonHang SET TrangThai = ? WHERE MaDonHang = ?';
        await thucThiQuery(sql, [trangThai, maDonHang]);
    }
}

module.exports = DonHang;

