const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');
const { dinhDangTien } = require('../utils/helpers');

// Lấy danh sách dịch vụ (có tìm kiếm và sắp xếp)
async function layDanhSach(req, res) {
    try {
        const { maDanhMuc, timKiem, sapXep, giaMin, giaMax } = req.query;
        const { thucThiQuery } = require('../config/ketNoiDatabase');
        
        let sql = `
            SELECT dv.*, dm.TenDanhMuc
            FROM DichVu dv
            LEFT JOIN DanhMucDichVu dm ON dv.MaDanhMuc = dm.MaDanhMuc
            WHERE dv.TrangThai = 1
        `;
        const params = [];
        
        // Lọc theo danh mục
        if (maDanhMuc && maDanhMuc !== 'all') {
            sql += ' AND dv.MaDanhMuc = ?';
            params.push(parseInt(maDanhMuc));
        }
        
        // Tìm kiếm
        if (timKiem) {
            sql += ' AND (dv.TenDichVu LIKE ? OR dv.MoTa LIKE ?)';
            const searchTerm = `%${timKiem}%`;
            params.push(searchTerm, searchTerm);
        }
        
        // Lọc theo giá
        if (giaMin) {
            sql += ' AND dv.GiaTien >= ?';
            params.push(parseFloat(giaMin));
        }
        if (giaMax) {
            sql += ' AND dv.GiaTien <= ?';
            params.push(parseFloat(giaMax));
        }
        
        // Sắp xếp
        if (sapXep === 'gia-tang') {
            sql += ' ORDER BY dv.GiaTien ASC';
        } else if (sapXep === 'gia-giam') {
            sql += ' ORDER BY dv.GiaTien DESC';
        } else if (sapXep === 'ten-az') {
            sql += ' ORDER BY dv.TenDichVu ASC';
        } else if (sapXep === 'ten-za') {
            sql += ' ORDER BY dv.TenDichVu DESC';
        } else {
            sql += ' ORDER BY dv.MaDichVu DESC';
        }
        
        const dichVu = await thucThiQuery(sql, params);
        const danhMuc = await DichVu.layDanhMuc();
        
        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('dichVu/danhSach', {
            title: 'Danh sách dịch vụ',
            nguoiDung: req.session.nguoiDung,
            dichVu: dichVu || [],
            danhMuc,
            maDanhMuc: maDanhMuc || 'all',
            filters: {
                timKiem: timKiem || '',
                sapXep: sapXep || '',
                giaMin: giaMin || '',
                giaMax: giaMax || ''
            },
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi lấy danh sách dịch vụ:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Chi tiết dịch vụ
async function chiTiet(req, res) {
    try {
        const maDichVu = req.params.id;
        const dichVu = await DichVu.layTheoId(maDichVu);

        if (!dichVu) {
            req.flash('error', 'Không tìm thấy dịch vụ');
            return res.redirect('/dich-vu');
        }

        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('dichVu/chiTiet', {
            title: dichVu.TenDichVu,
            nguoiDung: req.session.nguoiDung,
            dichVu,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi chi tiết dịch vụ:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/dich-vu');
    }
}

// Form tạo dịch vụ (Admin/Nhân viên)
async function formTao(req, res) {
    try {
        const danhMuc = await DichVu.layDanhMuc();
        res.render('dichVu/tao', {
            title: 'Thêm dịch vụ mới',
            nguoiDung: req.session.nguoiDung,
            danhMuc
        });
    } catch (error) {
        console.error('Lỗi form tạo dịch vụ:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/dich-vu');
    }
}

// Tạo dịch vụ mới
async function tao(req, res) {
    try {
        const { MaDanhMuc, TenDichVu, MoTa, GiaTien, ThoiGianThucHien } = req.body;

        if (!TenDichVu || !GiaTien) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect('/dich-vu/tao');
        }

        await DichVu.tao({
            MaDanhMuc: MaDanhMuc || null,
            TenDichVu,
            MoTa: MoTa || null,
            GiaTien: parseFloat(GiaTien),
            ThoiGianThucHien: parseInt(ThoiGianThucHien) || null,
            HinhAnh: req.body.HinhAnh || null
        });

        req.flash('success', 'Thêm dịch vụ thành công');
        res.redirect('/dich-vu');
    } catch (error) {
        console.error('Lỗi tạo dịch vụ:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/dich-vu/tao');
    }
}

// Form sửa dịch vụ
async function formSua(req, res) {
    try {
        const maDichVu = req.params.id;
        const dichVu = await DichVu.layTheoId(maDichVu);
        const danhMuc = await DichVu.layDanhMuc();

        if (!dichVu) {
            req.flash('error', 'Không tìm thấy dịch vụ');
            return res.redirect('/dich-vu');
        }

        res.render('dichVu/sua', {
            title: 'Sửa dịch vụ',
            nguoiDung: req.session.nguoiDung,
            dichVu,
            danhMuc
        });
    } catch (error) {
        console.error('Lỗi form sửa dịch vụ:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/dich-vu');
    }
}

// Cập nhật dịch vụ
async function capNhat(req, res) {
    try {
        const maDichVu = req.params.id;
        const { MaDanhMuc, TenDichVu, MoTa, GiaTien, ThoiGianThucHien } = req.body;

        if (!TenDichVu || !GiaTien) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect(`/dich-vu/${maDichVu}/sua`);
        }

        await DichVu.capNhat(maDichVu, {
            MaDanhMuc: MaDanhMuc || null,
            TenDichVu,
            MoTa: MoTa || null,
            GiaTien: parseFloat(GiaTien),
            ThoiGianThucHien: parseInt(ThoiGianThucHien) || null,
            HinhAnh: req.body.HinhAnh || null
        });

        req.flash('success', 'Cập nhật dịch vụ thành công');
        res.redirect('/dich-vu');
    } catch (error) {
        console.error('Lỗi cập nhật dịch vụ:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect(`/dich-vu/${req.params.id}/sua`);
    }
}

// Xóa dịch vụ
async function xoa(req, res) {
    try {
        const maDichVu = req.params.id;
        await DichVu.xoa(maDichVu);
        req.flash('success', 'Xóa dịch vụ thành công');
        res.redirect('/dich-vu');
    } catch (error) {
        console.error('Lỗi xóa dịch vụ:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/dich-vu');
    }
}

module.exports = {
    layDanhSach,
    chiTiet,
    formTao,
    tao,
    formSua,
    capNhat,
    xoa
};

