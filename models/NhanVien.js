const { thucThiQuery } = require('../config/ketNoiDatabase');

class NhanVien {
    // Lấy tất cả nhân viên
    static async layTatCa(timKiem = null, trangThaiLamViec = null) {
        let sql = `
            SELECT n.*, 
                   nd.HoTen, nd.Email, nd.SoDienThoai, nd.NgayTao,
                   COUNT(DISTINCT lh.MaLichHen) AS SoLichHen,
                   COUNT(DISTINCT CASE WHEN lh.TrangThai = 'Hoàn thành' THEN lh.MaLichHen END) AS SoLichHenHoanThanh
            FROM NhanVien n
            JOIN NguoiDung nd ON n.MaNguoiDung = nd.MaNguoiDung
            LEFT JOIN LichHen lh ON n.MaNhanVien = lh.MaNhanVien
            WHERE 1=1
        `;
        const params = [];
        
        if (trangThaiLamViec !== null) {
            sql += ' AND n.TrangThaiLamViec = ?';
            params.push(trangThaiLamViec ? 1 : 0);
        }
        
        if (timKiem) {
            sql += ' AND (nd.HoTen LIKE ? OR nd.SoDienThoai LIKE ? OR nd.Email LIKE ? OR n.ChucVu LIKE ?)';
            const searchTerm = `%${timKiem}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }
        
        sql += ' GROUP BY n.MaNhanVien ORDER BY nd.NgayTao DESC';
        return await thucThiQuery(sql, params);
    }

    // Lấy nhân viên theo ID
    static async layTheoId(maNhanVien) {
        const sql = `
            SELECT n.*, 
                   nd.HoTen, nd.Email, nd.SoDienThoai, nd.NgayTao, nd.VaiTro, nd.HinhAnh
            FROM NhanVien n
            JOIN NguoiDung nd ON n.MaNguoiDung = nd.MaNguoiDung
            WHERE n.MaNhanVien = ?
        `;
        const results = await thucThiQuery(sql, [maNhanVien]);
        return results[0] || null;
    }

    // Lấy chi tiết nhân viên (kèm lịch làm việc)
    static async layChiTiet(maNhanVien) {
        const nhanVien = await this.layTheoId(maNhanVien);
        if (!nhanVien) return null;

        // Lấy lịch hẹn của nhân viên
        nhanVien.LichHen = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            WHERE lh.MaNhanVien = ?
            ORDER BY lh.NgayHen DESC, lh.GioHen DESC
            LIMIT 50
        `, [maNhanVien]);

        // Lấy lịch làm việc (theo tuần)
        const ngayBatDau = new Date();
        ngayBatDau.setDate(ngayBatDau.getDate() - 7);
        nhanVien.LichLamViec = await thucThiQuery(`
            SELECT lh.*, 
                   kh.HoTen AS TenKhachHang,
                   COUNT(DISTINCT ctlh.MaDichVu) AS SoDichVu
            FROM LichHen lh
            LEFT JOIN KhachHang k ON lh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            WHERE lh.MaNhanVien = ? 
            AND lh.NgayHen >= ?
            AND lh.TrangThai NOT IN ('Hủy')
            GROUP BY lh.MaLichHen
            ORDER BY lh.NgayHen ASC, lh.GioHen ASC
        `, [maNhanVien, ngayBatDau.toISOString().split('T')[0]]);

        return nhanVien;
    }

    // Tạo nhân viên mới
    static async tao(duLieu) {
        const NguoiDung = require('./NguoiDung');
        const bcrypt = require('bcryptjs');
        
        // Tạo NguoiDung
        const matKhauHash = await bcrypt.hash(duLieu.MatKhau || duLieu.SoDienThoai.replace(/\s+/g, ''), 10);
        const maNguoiDung = await NguoiDung.tao({
            TenDangNhap: duLieu.SoDienThoai.replace(/\s+/g, ''),
            MatKhau: matKhauHash,
            HoTen: duLieu.HoTen,
            Email: duLieu.Email || null,
            SoDienThoai: duLieu.SoDienThoai,
            VaiTro: 'NhanVien'
        });
        
        // Tạo NhanVien
        const sql = `
            INSERT INTO NhanVien 
            (MaNguoiDung, ChucVu, LuongCoBan, NgayVaoLam, TrangThaiLamViec) 
            VALUES (?, ?, ?, ?, ?)
        `;
        const result = await thucThiQuery(sql, [
            maNguoiDung,
            duLieu.ChucVu || null,
            duLieu.LuongCoBan || null,
            duLieu.NgayVaoLam || new Date().toISOString().split('T')[0],
            duLieu.TrangThaiLamViec !== undefined ? (duLieu.TrangThaiLamViec ? 1 : 0) : 1
        ]);
        
        return result.insertId;
    }

    // Cập nhật thông tin nhân viên
    static async capNhat(maNhanVien, duLieu) {
        const NguoiDung = require('./NguoiDung');
        
        // Cập nhật NguoiDung
        if (duLieu.HoTen || duLieu.Email || duLieu.SoDienThoai) {
            const nhanVien = await this.layTheoId(maNhanVien);
            if (nhanVien) {
                await NguoiDung.capNhat(nhanVien.MaNguoiDung, {
                    HoTen: duLieu.HoTen,
                    Email: duLieu.Email,
                    SoDienThoai: duLieu.SoDienThoai
                });
            }
        }
        
        // Cập nhật NhanVien
        const sql = `
            UPDATE NhanVien 
            SET ChucVu = ?, LuongCoBan = ?, NgayVaoLam = ?, TrangThaiLamViec = ?
            WHERE MaNhanVien = ?
        `;
        await thucThiQuery(sql, [
            duLieu.ChucVu || null,
            duLieu.LuongCoBan || null,
            duLieu.NgayVaoLam || null,
            duLieu.TrangThaiLamViec !== undefined ? (duLieu.TrangThaiLamViec ? 1 : 0) : 1,
            maNhanVien
        ]);
    }

    // Xóa/nghỉ việc nhân viên
    static async nghiViec(maNhanVien) {
        await thucThiQuery(`
            UPDATE NhanVien 
            SET TrangThaiLamViec = 0 
            WHERE MaNhanVien = ?
        `, [maNhanVien]);
    }
}

module.exports = NhanVien;

