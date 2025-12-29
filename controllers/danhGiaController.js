const { thucThiQuery } = require('../config/ketNoiDatabase');

// Form tạo đánh giá dịch vụ
async function formDanhGiaDichVu(req, res) {
    try {
        const { maLichHen, maDichVu } = req.query;
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;

        if (!maLichHen || !maDichVu) {
            req.flash('error', 'Thiếu thông tin cần thiết');
            return res.redirect('/tai-khoan-cua-toi?tab=lich-su');
        }

        // Kiểm tra lịch hẹn có thuộc về khách hàng không
        const [lichHen] = await thucThiQuery(`
            SELECT lh.*, dv.TenDichVu, nv.HoTen AS TenNhanVien
            FROM LichHen lh
            LEFT JOIN ChiTietLichHen ctlh ON lh.MaLichHen = ctlh.MaLichHen
            LEFT JOIN DichVu dv ON ctlh.MaDichVu = dv.MaDichVu
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE lh.MaLichHen = ? AND lh.MaKhachHang = ? AND ctlh.MaDichVu = ?
            LIMIT 1
        `, [maLichHen, maKhachHang, maDichVu]);

        if (!lichHen) {
            req.flash('error', 'Không tìm thấy lịch hẹn hoặc bạn không có quyền đánh giá');
            return res.redirect('/tai-khoan-cua-toi?tab=lich-su');
        }

        // Kiểm tra đã đánh giá chưa
        const [danhGiaCu] = await thucThiQuery(`
            SELECT * FROM DanhGia 
            WHERE MaKhachHang = ? AND MaLichHen = ? AND MaDichVu = ?
        `, [maKhachHang, maLichHen, maDichVu]);

        // Lấy danh mục cho navbar
        const SanPham = require('../models/SanPham');
        const DichVu = require('../models/DichVu');
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('danhGia/taoDichVu', {
            title: 'Đánh giá dịch vụ',
            nguoiDung: req.session.nguoiDung,
            lichHen: lichHen,
            danhGiaCu: danhGiaCu || null,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi form đánh giá:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/tai-khoan-cua-toi?tab=lich-su');
    }
}

// Tạo đánh giá dịch vụ
async function taoDanhGiaDichVu(req, res) {
    try {
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;
        const { maLichHen, maDichVu, maNhanVien, soSao, noiDung } = req.body;

        if (!maLichHen || !maDichVu || !soSao) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect(`/danh-gia/tao-dich-vu?maLichHen=${maLichHen}&maDichVu=${maDichVu}`);
        }

        // Kiểm tra đã đánh giá chưa
        const [danhGiaCu] = await thucThiQuery(`
            SELECT * FROM DanhGia 
            WHERE MaKhachHang = ? AND MaLichHen = ? AND MaDichVu = ?
        `, [maKhachHang, maLichHen, maDichVu]);

        if (danhGiaCu) {
            req.flash('error', 'Bạn đã đánh giá dịch vụ này rồi');
            return res.redirect(`/danh-gia/sua/${danhGiaCu.MaDanhGia}`);
        }

        // Tạo đánh giá mới
        await thucThiQuery(`
            INSERT INTO DanhGia (MaKhachHang, MaDichVu, MaLichHen, MaNhanVien, SoSao, NoiDung)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [maKhachHang, maDichVu, maLichHen, maNhanVien || null, parseInt(soSao), noiDung || null]);

        req.flash('success', 'Đánh giá thành công! Cảm ơn bạn đã đánh giá.');
        res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
    } catch (error) {
        console.error('Lỗi tạo đánh giá:', error);
        req.flash('error', 'Có lỗi xảy ra khi tạo đánh giá');
        res.redirect('/tai-khoan-cua-toi?tab=lich-su');
    }
}

// Form đánh giá stylist
async function formDanhGiaStylist(req, res) {
    try {
        const { maLichHen, maNhanVien } = req.query;
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;

        if (!maLichHen || !maNhanVien) {
            req.flash('error', 'Thiếu thông tin cần thiết');
            return res.redirect('/tai-khoan-cua-toi?tab=lich-su');
        }

        // Kiểm tra lịch hẹn
        const [lichHen] = await thucThiQuery(`
            SELECT lh.*, nv.HoTen AS TenNhanVien
            FROM LichHen lh
            LEFT JOIN NhanVien n ON lh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE lh.MaLichHen = ? AND lh.MaKhachHang = ? AND lh.MaNhanVien = ?
        `, [maLichHen, maKhachHang, maNhanVien]);

        if (!lichHen) {
            req.flash('error', 'Không tìm thấy lịch hẹn');
            return res.redirect('/tai-khoan-cua-toi?tab=lich-su');
        }

        // Kiểm tra đã đánh giá chưa
        const [danhGiaCu] = await thucThiQuery(`
            SELECT * FROM DanhGia 
            WHERE MaKhachHang = ? AND MaLichHen = ? AND MaNhanVien = ?
        `, [maKhachHang, maLichHen, maNhanVien]);

        // Lấy danh mục cho navbar
        const SanPham = require('../models/SanPham');
        const DichVu = require('../models/DichVu');
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('danhGia/taoStylist', {
            title: 'Đánh giá stylist',
            nguoiDung: req.session.nguoiDung,
            lichHen: lichHen,
            danhGiaCu: danhGiaCu || null,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi form đánh giá stylist:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/tai-khoan-cua-toi?tab=lich-su');
    }
}

// Tạo đánh giá stylist
async function taoDanhGiaStylist(req, res) {
    try {
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;
        const { maLichHen, maNhanVien, soSao, noiDung } = req.body;

        if (!maLichHen || !maNhanVien || !soSao) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect(`/danh-gia/tao-stylist?maLichHen=${maLichHen}&maNhanVien=${maNhanVien}`);
        }

        // Kiểm tra đã đánh giá chưa
        const [danhGiaCu] = await thucThiQuery(`
            SELECT * FROM DanhGia 
            WHERE MaKhachHang = ? AND MaLichHen = ? AND MaNhanVien = ?
        `, [maKhachHang, maLichHen, maNhanVien]);

        if (danhGiaCu) {
            req.flash('error', 'Bạn đã đánh giá stylist này rồi');
            return res.redirect(`/danh-gia/sua/${danhGiaCu.MaDanhGia}`);
        }

        // Tạo đánh giá mới
        await thucThiQuery(`
            INSERT INTO DanhGia (MaKhachHang, MaDichVu, MaLichHen, MaNhanVien, SoSao, NoiDung)
            VALUES (?, NULL, ?, ?, ?, ?)
        `, [maKhachHang, maLichHen, maNhanVien, parseInt(soSao), noiDung || null]);

        req.flash('success', 'Đánh giá stylist thành công!');
        res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
    } catch (error) {
        console.error('Lỗi tạo đánh giá stylist:', error);
        req.flash('error', 'Có lỗi xảy ra khi tạo đánh giá');
        res.redirect('/tai-khoan-cua-toi?tab=lich-su');
    }
}

// Form sửa đánh giá
async function formSuaDanhGia(req, res) {
    try {
        const maDanhGia = req.params.id;
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;

        const [danhGia] = await thucThiQuery(`
            SELECT dg.*, dv.TenDichVu, nv.HoTen AS TenNhanVien, lh.NgayHen
            FROM DanhGia dg
            LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
            LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
            LEFT JOIN NhanVien n ON dg.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE dg.MaDanhGia = ? AND dg.MaKhachHang = ?
        `, [maDanhGia, maKhachHang]);

        if (!danhGia) {
            req.flash('error', 'Không tìm thấy đánh giá hoặc bạn không có quyền chỉnh sửa');
            return res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
        }

        // Lấy danh mục cho navbar
        const SanPham = require('../models/SanPham');
        const DichVu = require('../models/DichVu');
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('danhGia/sua', {
            title: 'Chỉnh sửa đánh giá',
            nguoiDung: req.session.nguoiDung,
            danhGia: danhGia,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi form sửa đánh giá:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
    }
}

// Cập nhật đánh giá
async function capNhatDanhGia(req, res) {
    try {
        const maDanhGia = req.params.id;
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;
        const { soSao, noiDung } = req.body;

        // Kiểm tra quyền
        const [danhGia] = await thucThiQuery(`
            SELECT * FROM DanhGia 
            WHERE MaDanhGia = ? AND MaKhachHang = ?
        `, [maDanhGia, maKhachHang]);

        if (!danhGia) {
            req.flash('error', 'Không tìm thấy đánh giá hoặc bạn không có quyền chỉnh sửa');
            return res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
        }

        // Cập nhật
        await thucThiQuery(`
            UPDATE DanhGia 
            SET SoSao = ?, NoiDung = ?
            WHERE MaDanhGia = ?
        `, [parseInt(soSao), noiDung || null, maDanhGia]);

        req.flash('success', 'Cập nhật đánh giá thành công!');
        res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
    } catch (error) {
        console.error('Lỗi cập nhật đánh giá:', error);
        req.flash('error', 'Có lỗi xảy ra khi cập nhật đánh giá');
        res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
    }
}

// Xóa đánh giá
async function xoaDanhGia(req, res) {
    try {
        const maDanhGia = req.params.id;
        const maKhachHang = req.session.nguoiDung.ThongTinChiTiet?.MaKhachHang;

        // Kiểm tra quyền
        const [danhGia] = await thucThiQuery(`
            SELECT * FROM DanhGia 
            WHERE MaDanhGia = ? AND MaKhachHang = ?
        `, [maDanhGia, maKhachHang]);

        if (!danhGia) {
            req.flash('error', 'Không tìm thấy đánh giá hoặc bạn không có quyền xóa');
            return res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
        }

        // Xóa
        await thucThiQuery('DELETE FROM DanhGia WHERE MaDanhGia = ?', [maDanhGia]);

        req.flash('success', 'Đã xóa đánh giá thành công!');
        res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
    } catch (error) {
        console.error('Lỗi xóa đánh giá:', error);
        req.flash('error', 'Có lỗi xảy ra khi xóa đánh giá');
        res.redirect('/tai-khoan-cua-toi?tab=danh-gia');
    }
}

module.exports = {
    formDanhGiaDichVu,
    taoDanhGiaDichVu,
    formDanhGiaStylist,
    taoDanhGiaStylist,
    formSuaDanhGia,
    capNhatDanhGia,
    xoaDanhGia
};

