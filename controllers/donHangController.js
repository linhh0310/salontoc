const DonHang = require('../models/DonHang');
const SanPham = require('../models/SanPham');
const DichVu = require('../models/DichVu');
const ThongBao = require('../models/ThongBao');
const { dinhDangTien } = require('../utils/helpers');
const { thucThiQuery } = require('../config/ketNoiDatabase');

// Lấy danh sách đơn hàng (có tìm kiếm và lọc)
async function layDanhSach(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        const { trangThai, ngayBatDau, ngayKetThuc, giaMin, giaMax, sapXep } = req.query;
        
        let sql = `
            SELECT dh.*, 
                   kh.HoTen AS TenKhachHang, kh.SoDienThoai AS SDTKhachHang,
                   nv.HoTen AS TenNhanVien
            FROM DonHang dh
            LEFT JOIN KhachHang k ON dh.MaKhachHang = k.MaKhachHang
            LEFT JOIN NguoiDung kh ON k.MaNguoiDung = kh.MaNguoiDung
            LEFT JOIN NhanVien n ON dh.MaNhanVien = n.MaNhanVien
            LEFT JOIN NguoiDung nv ON n.MaNguoiDung = nv.MaNguoiDung
            WHERE 1=1
        `;
        const params = [];
        
        // Lọc theo vai trò
        if (nguoiDung && nguoiDung.VaiTro === 'KhachHang') {
            const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;
            if (maKhachHang) {
                sql += ' AND dh.MaKhachHang = ?';
                params.push(maKhachHang);
            }
        }
        
        // Lọc theo trạng thái
        if (trangThai) {
            sql += ' AND dh.TrangThai = ?';
            params.push(trangThai);
        }
        
        // Lọc theo ngày
        if (ngayBatDau) {
            sql += ' AND DATE(dh.NgayDat) >= ?';
            params.push(ngayBatDau);
        }
        if (ngayKetThuc) {
            sql += ' AND DATE(dh.NgayDat) <= ?';
            params.push(ngayKetThuc);
        }
        
        // Lọc theo giá
        if (giaMin) {
            sql += ' AND dh.ThanhTien >= ?';
            params.push(giaMin);
        }
        if (giaMax) {
            sql += ' AND dh.ThanhTien <= ?';
            params.push(giaMax);
        }
        
        // Sắp xếp
        if (sapXep === 'gia-tang') {
            sql += ' ORDER BY dh.ThanhTien ASC';
        } else if (sapXep === 'gia-giam') {
            sql += ' ORDER BY dh.ThanhTien DESC';
        } else if (sapXep === 'ngay-cu') {
            sql += ' ORDER BY dh.NgayDat ASC';
        } else {
            sql += ' ORDER BY dh.NgayDat DESC';
        }
        
        const donHang = await thucThiQuery(sql, params);

        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        res.render('donHang/danhSach', {
            title: 'Danh sách đơn hàng',
            nguoiDung,
            donHang: donHang || [],
            filters: {
                trangThai: trangThai || '',
                ngayBatDau: ngayBatDau || '',
                ngayKetThuc: ngayKetThuc || '',
                giaMin: giaMin || '',
                giaMax: giaMax || '',
                sapXep: sapXep || 'ngay-moi'
            },
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi lấy danh sách đơn hàng:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Chi tiết đơn hàng
async function chiTiet(req, res) {
    try {
        const maDonHang = req.params.id;
        const donHang = await DonHang.layChiTiet(maDonHang);

        if (!donHang) {
            req.flash('error', 'Không tìm thấy đơn hàng');
            return res.redirect('/don-hang');
        }

        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        res.render('donHang/chiTiet', {
            title: 'Chi tiết đơn hàng',
            nguoiDung: req.session.nguoiDung,
            donHang,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi chi tiết đơn hàng:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/don-hang');
    }
}

// Form tạo đơn hàng
async function formTao(req, res) {
    try {
        const sanPham = await SanPham.layTatCa();
        
        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        res.render('donHang/tao', {
            title: 'Tạo đơn hàng mới',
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
        console.error('Lỗi form tạo đơn hàng:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/don-hang');
    }
}

// Tạo đơn hàng mới
async function tao(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;
        const { sanPham, soLuong, giamGia, phuongThucThanhToan, ghiChu } = req.body;

        if (!sanPham || !Array.isArray(sanPham) || sanPham.length === 0) {
            req.flash('error', 'Vui lòng chọn ít nhất một sản phẩm');
            return res.redirect('/don-hang/tao');
        }

        // Tính tổng tiền
        let tongTien = 0;
        for (let i = 0; i < sanPham.length; i++) {
            const sp = await SanPham.layTheoId(sanPham[i]);
            if (sp && sp.SoLuongTon >= parseInt(soLuong[i])) {
                tongTien += sp.GiaBan * parseInt(soLuong[i]);
            }
        }

        const giamGiaValue = parseFloat(giamGia) || 0;
        const thanhTien = tongTien - giamGiaValue;

        // Tạo đơn hàng
        const maDonHang = await DonHang.tao({
            MaKhachHang: maKhachHang,
            TongTien: tongTien,
            GiamGia: giamGiaValue,
            ThanhTien: thanhTien,
            PhuongThucThanhToan: phuongThucThanhToan || null,
            TrangThai: 'Chờ xử lý',
            GhiChu: ghiChu || null
        });

        // Thêm chi tiết đơn hàng
        for (let i = 0; i < sanPham.length; i++) {
            const sp = await SanPham.layTheoId(sanPham[i]);
            if (sp) {
                await DonHang.themChiTiet(maDonHang, sp.MaSanPham, parseInt(soLuong[i]), sp.GiaBan);
            }
        }

        // Cập nhật tổng tiền
        await DonHang.capNhatTongTien(maDonHang);

        // Tạo thông báo cho khách hàng
        const sql = 'SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?';
        const khachHang = await thucThiQuery(sql, [maKhachHang]);
        if (khachHang && khachHang[0]) {
            await ThongBao.tao({
                MaNguoiDung: khachHang[0].MaNguoiDung,
                LoaiThongBao: 'DonHang_XacNhan',
                TieuDe: 'Đơn hàng đã được tạo',
                NoiDung: `Đơn hàng #${maDonHang} của bạn đã được tạo và đang chờ xử lý.`,
                LienKet: `/don-hang/${maDonHang}`
            });
        }

        req.flash('success', 'Tạo đơn hàng thành công');
        res.redirect(`/don-hang/${maDonHang}`);
    } catch (error) {
        console.error('Lỗi tạo đơn hàng:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/don-hang/tao');
    }
}

// Cập nhật trạng thái đơn hàng
async function capNhatTrangThai(req, res) {
    try {
        const maDonHang = req.params.id;
        const { trangThai } = req.body;

        const donHang = await DonHang.layTheoId(maDonHang);
        if (!donHang) {
            req.flash('error', 'Không tìm thấy đơn hàng');
            return res.redirect('/don-hang');
        }

        await DonHang.capNhatTrangThai(maDonHang, trangThai);

        // Tạo thông báo cho khách hàng
        if (donHang.MaKhachHang) {
            const sql = 'SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?';
            const khachHang = await thucThiQuery(sql, [donHang.MaKhachHang]);
            if (khachHang && khachHang[0]) {
                let loaiThongBao, tieuDe, noiDung;
                
                if (trangThai === 'Đang giao hàng') {
                    loaiThongBao = 'DonHang_GiaoHang';
                    tieuDe = 'Đơn hàng đang được giao';
                    noiDung = `Đơn hàng #${maDonHang} của bạn đang được giao hàng.`;
                } else if (trangThai === 'Hoàn thành') {
                    loaiThongBao = 'DonHang_HoanThanh';
                    tieuDe = 'Đơn hàng đã hoàn thành';
                    noiDung = `Đơn hàng #${maDonHang} của bạn đã được hoàn thành.`;
                } else if (trangThai === 'Đã xác nhận') {
                    loaiThongBao = 'DonHang_XacNhan';
                    tieuDe = 'Đơn hàng đã được xác nhận';
                    noiDung = `Đơn hàng #${maDonHang} của bạn đã được xác nhận.`;
                }

                if (loaiThongBao) {
                    await ThongBao.tao({
                        MaNguoiDung: khachHang[0].MaNguoiDung,
                        LoaiThongBao: loaiThongBao,
                        TieuDe: tieuDe,
                        NoiDung: noiDung,
                        LienKet: `/don-hang/${maDonHang}`
                    });
                }
            }
        }

        req.flash('success', 'Cập nhật trạng thái đơn hàng thành công');
        res.redirect(`/don-hang/${maDonHang}`);
    } catch (error) {
        console.error('Lỗi cập nhật trạng thái đơn hàng:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/don-hang');
    }
}

module.exports = {
    layDanhSach,
    chiTiet,
    formTao,
    tao,
    capNhatTrangThai
};

