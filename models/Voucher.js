const { thucThiQuery } = require('../config/ketNoiDatabase');

class Voucher {
    // Lấy tất cả voucher
    static async layTatCa(maKhachHang = null, trangThai = null) {
        let sql = `SELECT v.*, 
                   kh.HoTen AS TenKhachHang
                   FROM Voucher v
                   LEFT JOIN KhachHang k ON v.MaKhachHang = k.MaKhachHang
                   LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                   WHERE 1=1`;
        const params = [];
        
        if (maKhachHang) {
            sql += ' AND v.MaKhachHang = ?';
            params.push(maKhachHang);
        }
        
        if (trangThai) {
            sql += ' AND v.TrangThai = ?';
            params.push(trangThai);
        }
        
        sql += ' ORDER BY v.NgayTao DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy voucher theo ID
    static async layTheoId(maVoucher) {
        const sql = `SELECT v.*, 
                    kh.HoTen AS TenKhachHang
                    FROM Voucher v
                    LEFT JOIN KhachHang k ON v.MaKhachHang = k.MaKhachHang
                    LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
                    WHERE v.MaVoucher = ?`;
        const results = await thucThiQuery(sql, [maVoucher]);
        return results[0] || null;
    }

    // Lấy voucher theo mã code
    static async layTheoCode(maVoucherCode, maKhachHang = null) {
        let sql = `SELECT * FROM Voucher 
                   WHERE MaVoucherCode = ? 
                   AND TrangThai = 'Chưa sử dụng'
                   AND NgayBatDau <= CURDATE()
                   AND NgayKetThuc >= CURDATE()
                   AND SoLuong > 0`;
        const params = [maVoucherCode];
        
        if (maKhachHang) {
            sql += ' AND (MaKhachHang = ? OR MaKhachHang IS NULL)';
            params.push(maKhachHang);
        } else {
            sql += ' AND MaKhachHang IS NULL';
        }
        
        const results = await thucThiQuery(sql, params);
        return results[0] || null;
    }

    // Tạo voucher mới
    static async tao(duLieu) {
        // Tạo mã voucher tự động nếu chưa có
        if (!duLieu.MaVoucherCode) {
            duLieu.MaVoucherCode = await this.taoMaVoucher();
        }
        
        const sql = `INSERT INTO Voucher 
            (MaKhachHang, TenVoucher, MaVoucherCode, LoaiVoucher, GiaTri, 
             GiaTriToiThieu, GiaTriToiDa, SoDiemDoi, NgayBatDau, NgayKetThuc, SoLuong, TrangThai) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const result = await thucThiQuery(sql, [
            duLieu.MaKhachHang || null,
            duLieu.TenVoucher,
            duLieu.MaVoucherCode,
            duLieu.LoaiVoucher || 'GiamGia',
            duLieu.GiaTri,
            duLieu.GiaTriToiThieu || 0,
            duLieu.GiaTriToiDa || null,
            duLieu.SoDiemDoi || 0,
            duLieu.NgayBatDau,
            duLieu.NgayKetThuc,
            duLieu.SoLuong || 1,
            duLieu.TrangThai || 'Chưa sử dụng'
        ]);
        return result.insertId;
    }

    // Tạo mã voucher tự động
    static async taoMaVoucher() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';
        let isUnique = false;
        
        while (!isUnique) {
            code = 'VC';
            for (let i = 0; i < 8; i++) {
                code += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            
            const existing = await thucThiQuery('SELECT * FROM Voucher WHERE MaVoucherCode = ?', [code]);
            if (existing.length === 0) {
                isUnique = true;
            }
        }
        
        return code;
    }

    // Sử dụng voucher
    static async suDung(maVoucher, maDonHang = null, maLichHen = null) {
        const sql = `UPDATE Voucher SET 
            TrangThai = 'Đã sử dụng',
            SoLuong = SoLuong - 1,
            NgaySuDung = NOW(),
            MaDonHang = ?,
            MaLichHen = ?
            WHERE MaVoucher = ?`;
        await thucThiQuery(sql, [maDonHang, maLichHen, maVoucher]);
    }

    // Tính giá trị giảm giá
    static async tinhGiamGia(maVoucher, tongTien) {
        const voucher = await this.layTheoId(maVoucher);
        if (!voucher || voucher.TrangThai !== 'Chưa sử dụng') {
            return 0;
        }
        
        // Kiểm tra giá trị tối thiểu
        if (tongTien < voucher.GiaTriToiThieu) {
            return 0;
        }
        
        let giamGia = 0;
        
        if (voucher.LoaiVoucher === 'GiamGia') {
            // Giảm số tiền cố định
            giamGia = voucher.GiaTri;
        } else if (voucher.LoaiVoucher === 'GiamPhanTram') {
            // Giảm theo phần trăm
            giamGia = (tongTien * voucher.GiaTri) / 100;
            if (voucher.GiaTriToiDa && giamGia > voucher.GiaTriToiDa) {
                giamGia = voucher.GiaTriToiDa;
            }
        } else if (voucher.LoaiVoucher === 'MienPhi') {
            // Miễn phí (giảm toàn bộ)
            giamGia = tongTien;
        }
        
        return giamGia;
    }

    // Cập nhật trạng thái voucher
    static async capNhatTrangThai(maVoucher, trangThai) {
        const sql = 'UPDATE Voucher SET TrangThai = ? WHERE MaVoucher = ?';
        await thucThiQuery(sql, [trangThai, maVoucher]);
    }
}

module.exports = Voucher;

