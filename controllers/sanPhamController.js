const SanPham = require('../models/SanPham');
const DichVu = require('../models/DichVu');
const { dinhDangTien } = require('../utils/helpers');

// Lấy danh sách sản phẩm (có tìm kiếm và sắp xếp)
async function layDanhSach(req, res) {
    try {
        const { maDanhMuc, timKiem, sapXep, giaMin, giaMax } = req.query;
        const { thucThiQuery } = require('../config/ketNoiDatabase');
        
        let sql = `
            SELECT sp.*, dm.TenDanhMuc
            FROM SanPham sp
            LEFT JOIN DanhMucSanPham dm ON sp.MaDanhMuc = dm.MaDanhMuc
            WHERE sp.TrangThai = 1
        `;
        const params = [];
        
        // Lọc theo danh mục
        if (maDanhMuc && maDanhMuc !== 'all') {
            sql += ' AND sp.MaDanhMuc = ?';
            params.push(parseInt(maDanhMuc));
        }
        
        // Tìm kiếm
        if (timKiem) {
            sql += ' AND (sp.TenSanPham LIKE ? OR sp.MoTa LIKE ?)';
            const searchTerm = `%${timKiem}%`;
            params.push(searchTerm, searchTerm);
        }
        
        // Lọc theo giá
        if (giaMin) {
            sql += ' AND sp.GiaBan >= ?';
            params.push(parseFloat(giaMin));
        }
        if (giaMax) {
            sql += ' AND sp.GiaBan <= ?';
            params.push(parseFloat(giaMax));
        }
        
        // Sắp xếp
        if (sapXep === 'gia-tang') {
            sql += ' ORDER BY sp.GiaBan ASC';
        } else if (sapXep === 'gia-giam') {
            sql += ' ORDER BY sp.GiaBan DESC';
        } else if (sapXep === 'ten-az') {
            sql += ' ORDER BY sp.TenSanPham ASC';
        } else if (sapXep === 'ten-za') {
            sql += ' ORDER BY sp.TenSanPham DESC';
        } else {
            sql += ' ORDER BY sp.MaSanPham DESC';
        }
        
        const sanPham = await thucThiQuery(sql, params);
        const danhMuc = await SanPham.layDanhMuc();
        
        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('sanPham/danhSach', {
            title: 'Danh sách sản phẩm',
            nguoiDung: req.session.nguoiDung,
            sanPham: sanPham || [],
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
        console.error('Lỗi lấy danh sách sản phẩm:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Chi tiết sản phẩm
async function chiTiet(req, res) {
    try {
        const maSanPham = req.params.id;
        const sanPham = await SanPham.layTheoId(maSanPham);

        if (!sanPham) {
            req.flash('error', 'Không tìm thấy sản phẩm');
            return res.redirect('/san-pham');
        }

        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('sanPham/chiTiet', {
            title: sanPham.TenSanPham,
            nguoiDung: req.session.nguoiDung,
            sanPham,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi chi tiết sản phẩm:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/san-pham');
    }
}

// Form tạo sản phẩm
async function formTao(req, res) {
    try {
        const danhMuc = await SanPham.layDanhMuc();
        res.render('sanPham/tao', {
            title: 'Thêm sản phẩm mới',
            nguoiDung: req.session.nguoiDung,
            danhMuc
        });
    } catch (error) {
        console.error('Lỗi form tạo sản phẩm:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/san-pham');
    }
}

// Tạo sản phẩm mới
async function tao(req, res) {
    try {
        const { MaDanhMuc, TenSanPham, MoTa, GiaBan, GiaNhap, SoLuongTon, DonViTinh } = req.body;

        if (!TenSanPham || !GiaBan) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect('/san-pham/tao');
        }

        await SanPham.tao({
            MaDanhMuc: MaDanhMuc || null,
            TenSanPham,
            MoTa: MoTa || null,
            GiaBan: parseFloat(GiaBan),
            GiaNhap: parseFloat(GiaNhap) || null,
            SoLuongTon: parseInt(SoLuongTon) || 0,
            DonViTinh: DonViTinh || 'Cái',
            HinhAnh: req.body.HinhAnh || null
        });

        req.flash('success', 'Thêm sản phẩm thành công');
        res.redirect('/san-pham');
    } catch (error) {
        console.error('Lỗi tạo sản phẩm:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/san-pham/tao');
    }
}

// Form sửa sản phẩm
async function formSua(req, res) {
    try {
        const maSanPham = req.params.id;
        const sanPham = await SanPham.layTheoId(maSanPham);
        const danhMuc = await SanPham.layDanhMuc();

        if (!sanPham) {
            req.flash('error', 'Không tìm thấy sản phẩm');
            return res.redirect('/san-pham');
        }

        res.render('sanPham/sua', {
            title: 'Sửa sản phẩm',
            nguoiDung: req.session.nguoiDung,
            sanPham,
            danhMuc
        });
    } catch (error) {
        console.error('Lỗi form sửa sản phẩm:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/san-pham');
    }
}

// Cập nhật sản phẩm
async function capNhat(req, res) {
    try {
        const maSanPham = req.params.id;
        const { MaDanhMuc, TenSanPham, MoTa, GiaBan, GiaNhap, SoLuongTon, DonViTinh } = req.body;

        if (!TenSanPham || !GiaBan) {
            req.flash('error', 'Vui lòng nhập đầy đủ thông tin');
            return res.redirect(`/san-pham/${maSanPham}/sua`);
        }

        await SanPham.capNhat(maSanPham, {
            MaDanhMuc: MaDanhMuc || null,
            TenSanPham,
            MoTa: MoTa || null,
            GiaBan: parseFloat(GiaBan),
            GiaNhap: parseFloat(GiaNhap) || null,
            SoLuongTon: parseInt(SoLuongTon) || 0,
            DonViTinh: DonViTinh || 'Cái',
            HinhAnh: req.body.HinhAnh || null
        });

        req.flash('success', 'Cập nhật sản phẩm thành công');
        res.redirect('/san-pham');
    } catch (error) {
        console.error('Lỗi cập nhật sản phẩm:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect(`/san-pham/${req.params.id}/sua`);
    }
}

// Xóa sản phẩm
async function xoa(req, res) {
    try {
        const maSanPham = req.params.id;
        await SanPham.xoa(maSanPham);
        req.flash('success', 'Xóa sản phẩm thành công');
        res.redirect('/san-pham');
    } catch (error) {
        console.error('Lỗi xóa sản phẩm:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/san-pham');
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

