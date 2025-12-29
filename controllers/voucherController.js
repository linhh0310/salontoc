const { thucThiQuery } = require('../config/ketNoiDatabase');

// Xem danh sách voucher của khách hàng
async function danhSachVoucher(req, res) {
    try {
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;
        
        // Lấy voucher của khách hàng và voucher chung
        const vouchers = await thucThiQuery(`
            SELECT v.*,
                   CASE 
                       WHEN v.NgayKetThuc < CURDATE() THEN 'Hết hạn'
                       WHEN v.SoLuong <= 0 THEN 'Hết lượt'
                       WHEN v.TrangThai = 0 THEN 'Vô hiệu'
                       ELSE 'Có thể sử dụng'
                   END AS TrangThaiSuDung
            FROM Voucher v
            WHERE (v.MaKhachHang = ? OR v.MaKhachHang IS NULL)
            AND v.TrangThai = 1
            ORDER BY v.NgayKetThuc ASC, v.NgayTao DESC
        `, [maKhachHang]);

        // Lấy điểm tích lũy hiện tại
        const [khachHang] = await thucThiQuery(`
            SELECT DiemTichLuy FROM KhachHang WHERE MaKhachHang = ?
        `, [maKhachHang]);

        // Lấy danh mục cho navbar
        const SanPham = require('../models/SanPham');
        const DichVu = require('../models/DichVu');
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('voucher/danhSach', {
            title: 'Voucher của tôi',
            nguoiDung: req.session.nguoiDung,
            vouchers: vouchers || [],
            diemTichLuy: khachHang?.DiemTichLuy || 0,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi lấy danh sách voucher:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/tai-khoan-cua-toi');
    }
}

// Đổi điểm tích lũy thành voucher
async function doiDiemThanhVoucher(req, res) {
    try {
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;
        const { maVoucher } = req.body;

        if (!maVoucher) {
            return res.json({ success: false, message: 'Vui lòng chọn voucher' });
        }

        // Lấy thông tin voucher
        const [voucher] = await thucThiQuery(`
            SELECT * FROM Voucher 
            WHERE MaVoucher = ? 
            AND (MaKhachHang IS NULL OR MaKhachHang = ?)
            AND TrangThai = 1
            AND NgayBatDau <= CURDATE()
            AND NgayKetThuc >= CURDATE()
        `, [maVoucher, maKhachHang]);

        if (!voucher) {
            return res.json({ success: false, message: 'Voucher không tồn tại hoặc đã hết hạn' });
        }

        // Lấy điểm tích lũy của khách hàng
        const [khachHang] = await thucThiQuery(`
            SELECT DiemTichLuy FROM KhachHang WHERE MaKhachHang = ?
        `, [maKhachHang]);

        if (khachHang.DiemTichLuy < voucher.SoDiemDoi) {
            return res.json({ 
                success: false, 
                message: `Bạn không đủ điểm. Cần ${voucher.SoDiemDoi} điểm, bạn có ${khachHang.DiemTichLuy} điểm` 
            });
        }

        // Kiểm tra voucher đã được đổi chưa (nếu voucher cá nhân)
        if (voucher.MaKhachHang) {
            const [daDoi] = await thucThiQuery(`
                SELECT * FROM Voucher 
                WHERE MaVoucher = ? AND MaKhachHang = ?
            `, [maVoucher, maKhachHang]);
            
            if (daDoi) {
                return res.json({ success: false, message: 'Bạn đã đổi voucher này rồi' });
            }
        }

        // Trừ điểm tích lũy
        await thucThiQuery(`
            UPDATE KhachHang 
            SET DiemTichLuy = DiemTichLuy - ?
            WHERE MaKhachHang = ?
        `, [voucher.SoDiemDoi, maKhachHang]);

        // Tạo voucher mới cho khách hàng (copy từ voucher gốc)
        const maVoucherMoi = await thucThiQuery(`
            INSERT INTO Voucher (
                MaKhachHang, TenVoucher, MaVoucherCode, LoaiVoucher, 
                GiaTri, GiaTriToiThieu, GiaTriToiDa, SoDiemDoi,
                NgayBatDau, NgayKetThuc, SoLuong, TrangThai
            )
            SELECT 
                ?, CONCAT(TenVoucher, ' - ', ?), 
                CONCAT(MaVoucherCode, '-', ?), LoaiVoucher,
                GiaTri, GiaTriToiThieu, GiaTriToiDa, 0,
                NgayBatDau, NgayKetThuc, 1, 1
            FROM Voucher
            WHERE MaVoucher = ?
        `, [maKhachHang, new Date().getTime(), maKhachHang, maVoucher]);

        // Nếu voucher gốc có số lượng, giảm số lượng
        if (voucher.SoLuong > 0) {
            await thucThiQuery(`
                UPDATE Voucher 
                SET SoLuong = SoLuong - 1
                WHERE MaVoucher = ?
            `, [maVoucher]);
        }

        return res.json({ 
            success: true, 
            message: 'Đổi voucher thành công!',
            diemTichLuy: khachHang.DiemTichLuy - voucher.SoDiemDoi
        });
    } catch (error) {
        console.error('Lỗi đổi điểm:', error);
        return res.json({ success: false, message: 'Có lỗi xảy ra khi đổi voucher' });
    }
}

// Kiểm tra và áp dụng voucher
async function kiemTraVoucher(req, res) {
    try {
        const { maVoucherCode, tongTien } = req.body;
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;

        if (!maVoucherCode) {
            return res.json({ success: false, message: 'Vui lòng nhập mã voucher' });
        }

        // Tìm voucher
        const [voucher] = await thucThiQuery(`
            SELECT * FROM Voucher 
            WHERE MaVoucherCode = ? 
            AND (MaKhachHang = ? OR MaKhachHang IS NULL)
            AND TrangThai = 1
            AND NgayBatDau <= CURDATE()
            AND NgayKetThuc >= CURDATE()
            AND SoLuong > 0
        `, [maVoucherCode, maKhachHang]);

        if (!voucher) {
            return res.json({ success: false, message: 'Mã voucher không hợp lệ hoặc đã hết hạn' });
        }

        // Kiểm tra giá trị tối thiểu
        if (tongTien < voucher.GiaTriToiThieu) {
            return res.json({ 
                success: false, 
                message: `Đơn hàng tối thiểu ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(voucher.GiaTriToiThieu)} để sử dụng voucher này` 
            });
        }

        // Tính giá trị giảm
        let giaTriGiam = voucher.GiaTri;
        if (voucher.GiaTriToiDa && giaTriGiam > voucher.GiaTriToiDa) {
            giaTriGiam = voucher.GiaTriToiDa;
        }

        return res.json({ 
            success: true, 
            voucher: {
                maVoucher: voucher.MaVoucher,
                tenVoucher: voucher.TenVoucher,
                giaTriGiam: giaTriGiam
            }
        });
    } catch (error) {
        console.error('Lỗi kiểm tra voucher:', error);
        return res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
}

module.exports = {
    danhSachVoucher,
    doiDiemThanhVoucher,
    kiemTraVoucher
};

