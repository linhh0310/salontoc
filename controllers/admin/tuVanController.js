const { thucThiQuery } = require('../../config/ketNoiDatabase');
const DichVu = require('../../models/DichVu');

// Danh sách yêu cầu tư vấn
async function danhSach(req, res) {
    try {
        const { trangThai } = req.query;
        
        let sql = `
            SELECT yc.*, 
                   lh.MaLichHen, lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   nv.HoTen AS TenNhanVienXuLy
            FROM YeuCauTuVan yc
            LEFT JOIN LichHen lh ON yc.MaLichHen = lh.MaLichHen
            LEFT JOIN NhanVien n ON yc.MaNhanVienXuLy = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        if (trangThai) {
            sql += ' AND yc.TrangThai = ?';
            params.push(trangThai);
        }
        
        sql += ' ORDER BY yc.NgayTao DESC';
        
        const yeuCauTuVan = await thucThiQuery(sql, params);
        
        res.render('admin/tuVan/danhSach', {
            title: 'Quản lý yêu cầu tư vấn',
            yeuCauTuVan: yeuCauTuVan || [],
            trangThaiHienTai: trangThai || 'Tất cả',
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi danh sách yêu cầu tư vấn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/admin/dashboard');
    }
}

// Chi tiết yêu cầu tư vấn
async function chiTiet(req, res) {
    try {
        const maYeuCau = req.params.id;
        
        const [yeuCau] = await thucThiQuery(`
            SELECT yc.*, 
                   lh.MaLichHen, lh.NgayHen, lh.GioHen, lh.TrangThai AS TrangThaiLichHen,
                   nv.HoTen AS TenNhanVienXuLy
            FROM YeuCauTuVan yc
            LEFT JOIN LichHen lh ON yc.MaLichHen = lh.MaLichHen
            LEFT JOIN NhanVien n ON yc.MaNhanVienXuLy = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE yc.MaYeuCau = ?
        `, [maYeuCau]);
        
        if (!yeuCau) {
            req.flash('error', 'Không tìm thấy yêu cầu tư vấn');
            return res.redirect('/admin/tu-van');
        }
        
        // Lấy danh sách dịch vụ và nhân viên
        const dichVu = await DichVu.layTatCa();
        const nhanVien = await thucThiQuery(`
            SELECT n.*, nd.HoTen, nd.SoDienThoai 
            FROM NhanVien n 
            JOIN NguoiDung nd ON n.MaNguoiDung = nd.MaNguoiDung 
            WHERE n.TrangThaiLamViec = 1 AND nd.TrangThai = 1
        `);
        
        res.render('admin/tuVan/chiTiet', {
            title: 'Chi tiết yêu cầu tư vấn',
            yeuCau,
            dichVu: dichVu || [],
            nhanVien: nhanVien || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi chi tiết yêu cầu tư vấn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/admin/tu-van');
    }
}

// Cập nhật trạng thái (Đã gọi, Đã hủy)
async function capNhatTrangThai(req, res) {
    try {
        const { id } = req.params;
        const { trangThai, ghiChu } = req.body;
        const maNhanVien = req.session.nguoiDung.ThongTinChiTiet?.MaNhanVien;
        
        await thucThiQuery(`
            UPDATE YeuCauTuVan 
            SET TrangThai = ?, GhiChu = ?, MaNhanVienXuLy = ?
            WHERE MaYeuCau = ?
        `, [trangThai, ghiChu || null, maNhanVien, id]);
        
        req.flash('success', 'Cập nhật trạng thái thành công');
        res.redirect(`/admin/tu-van/${id}`);
    } catch (error) {
        console.error('Lỗi cập nhật trạng thái:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect(`/admin/tu-van/${id}`);
    }
}

// Tạo lịch hẹn từ yêu cầu tư vấn
async function taoLichHen(req, res) {
    try {
        const { id } = req.params;
        const { maNhanVien, ngayHen, gioHen, maDichVu, ghiChu } = req.body;
        const maNhanVienXuLy = req.session.nguoiDung.ThongTinChiTiet?.MaNhanVien;
        
        if (!ngayHen || !gioHen || !maDichVu) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect(`/admin/tu-van/${id}`);
        }
        
        // Lấy thông tin yêu cầu
        const [yeuCau] = await thucThiQuery(`
            SELECT * FROM YeuCauTuVan WHERE MaYeuCau = ?
        `, [id]);
        
        if (!yeuCau) {
            req.flash('error', 'Không tìm thấy yêu cầu tư vấn');
            return res.redirect('/admin/tu-van');
        }
        
        // Kiểm tra xem số điện thoại đã có tài khoản chưa
        let maKhachHang = null;
        const [nguoiDung] = await thucThiQuery(`
            SELECT nd.*, kh.MaKhachHang
            FROM NguoiDung nd
            LEFT JOIN KhachHang kh ON nd.MaNguoiDung = kh.MaNguoiDung
            WHERE nd.SoDienThoai = ?
            LIMIT 1
        `, [yeuCau.SoDienThoai]);
        
        if (nguoiDung && nguoiDung.MaKhachHang) {
            maKhachHang = nguoiDung.MaKhachHang;
        } else {
            // Tạo tài khoản khách hàng mới
            const bcrypt = require('bcryptjs');
            const matKhauHash = await bcrypt.hash(yeuCau.SoDienThoai.replace(/\s+/g, ''), 10);
            
            // Tạo NguoiDung
            const [resultND] = await thucThiQuery(`
                INSERT INTO NguoiDung (TenDangNhap, MatKhau, HoTen, SoDienThoai, Email, VaiTro)
                VALUES (?, ?, ?, ?, ?, 'KhachHang')
            `, [
                yeuCau.SoDienThoai.replace(/\s+/g, ''),
                matKhauHash,
                yeuCau.HoTen,
                yeuCau.SoDienThoai,
                yeuCau.Email || null
            ]);
            
            // Tạo KhachHang
            const [resultKH] = await thucThiQuery(`
                INSERT INTO KhachHang (MaNguoiDung)
                VALUES (?)
            `, [resultND.insertId]);
            
            maKhachHang = resultKH.insertId;
        }
        
        // Tạo lịch hẹn
        const [maLichHen] = await thucThiQuery(`
            INSERT INTO LichHen (MaKhachHang, MaNhanVien, NgayHen, GioHen, TrangThai, GhiChu)
            VALUES (?, ?, ?, ?, 'Chờ xác nhận', ?)
        `, [maKhachHang, maNhanVien || null, ngayHen, gioHen, ghiChu || null]);
        
        // Thêm chi tiết dịch vụ
        const maDichVuArray = Array.isArray(maDichVu) ? maDichVu : [maDichVu];
        for (const maDV of maDichVuArray) {
            const [dv] = await thucThiQuery(`
                SELECT GiaTien FROM DichVu WHERE MaDichVu = ?
            `, [maDV]);
            
            await thucThiQuery(`
                INSERT INTO ChiTietLichHen (MaLichHen, MaDichVu, GiaTien)
                VALUES (?, ?, ?)
            `, [maLichHen.insertId, maDV, dv?.GiaTien || 0]);
        }
        
        // Cập nhật yêu cầu tư vấn
        await thucThiQuery(`
            UPDATE YeuCauTuVan 
            SET TrangThai = 'Đã chốt lịch', 
                MaLichHen = ?,
                MaNhanVienXuLy = ?,
                GhiChu = ?
            WHERE MaYeuCau = ?
        `, [maLichHen.insertId, maNhanVienXuLy, ghiChu || null, id]);
        
        // Tạo thông báo cho khách hàng
        const ThongBao = require('../../models/ThongBao');
        const [khachHangInfo] = await thucThiQuery(`
            SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?
        `, [maKhachHang]);
        
        if (khachHangInfo && khachHangInfo.MaNguoiDung) {
            // Lấy danh sách dịch vụ đã chọn
            const dichVuDaChon = await thucThiQuery(`
                SELECT d.TenDichVu 
                FROM ChiTietLichHen ctlh
                JOIN DichVu d ON ctlh.MaDichVu = d.MaDichVu
                WHERE ctlh.MaLichHen = ?
            `, [maLichHen.insertId]);
            
            const tenDichVu = dichVuDaChon.map(dv => dv.TenDichVu).join(', ');
            
            await ThongBao.tao({
                MaNguoiDung: khachHangInfo.MaNguoiDung,
                LoaiThongBao: 'LichHen_Moi',
                TieuDe: 'Lịch hẹn mới đã được tạo',
                NoiDung: `Lịch hẹn của bạn vào ${new Date(ngayHen).toLocaleDateString('vi-VN')} lúc ${gioHen} đã được tạo. Dịch vụ: ${tenDichVu || 'Chưa xác định'}. Vui lòng kiểm tra và xác nhận.`,
                LienKet: `/lich-hen/${maLichHen.insertId}`
            });
        }
        
        req.flash('success', 'Tạo lịch hẹn thành công! Khách hàng sẽ nhận được thông báo.');
        res.redirect(`/admin/tu-van/${id}`);
    } catch (error) {
        console.error('Lỗi tạo lịch hẹn:', error);
        req.flash('error', 'Có lỗi xảy ra khi tạo lịch hẹn');
        res.redirect(`/admin/tu-van/${req.params.id}`);
    }
}

module.exports = {
    danhSach,
    chiTiet,
    capNhatTrangThai,
    taoLichHen
};

