const SanPham = require('../models/SanPham');
const DonHang = require('../models/DonHang');
const ThongBao = require('../models/ThongBao');
const { thucThiQuery } = require('../config/ketNoiDatabase');

// Hiển thị giỏ hàng
async function hienThiGioHang(req, res) {
    try {
        const gioHang = req.session.gioHang || [];
        
        // Lấy thông tin đầy đủ của sản phẩm trong giỏ hàng
        const gioHangDayDu = [];
        let tongTien = 0;
        
        for (const item of gioHang) {
            const sanPham = await SanPham.layTheoId(item.maSanPham);
            if (sanPham) {
                const thanhTien = item.giaBan * item.soLuong;
                tongTien += thanhTien;
                
                gioHangDayDu.push({
                    ...item,
                    tenSanPham: sanPham.TenSanPham,
                    hinhAnh: sanPham.HinhAnh || item.hinhAnh,
                    soLuongTon: sanPham.SoLuongTon,
                    thanhTien: thanhTien
                });
            }
        }
        
        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const DichVu = require('../models/DichVu');
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        res.render('gioHang/index', {
            title: 'Giỏ hàng',
            nguoiDung: req.session.nguoiDung || null,
            gioHang: gioHangDayDu,
            tongTien: tongTien,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi hiển thị giỏ hàng:', error);
        req.flash('error', 'Có lỗi xảy ra khi tải giỏ hàng');
        res.redirect('/san-pham');
    }
}

// Thêm sản phẩm vào giỏ hàng
async function themVaoGioHang(req, res) {
    try {
        const { maSanPham, soLuong } = req.body;
        
        if (!maSanPham) {
            return res.json({ success: false, message: 'Vui lòng chọn sản phẩm' });
        }
        
        // Kiểm tra sản phẩm có tồn tại không
        const sanPham = await SanPham.layTheoId(maSanPham);
        if (!sanPham) {
            return res.json({ success: false, message: 'Sản phẩm không tồn tại' });
        }
        
        // Kiểm tra số lượng tồn kho
        const soLuongMua = parseInt(soLuong) || 1;
        if (sanPham.SoLuongTon < soLuongMua) {
            return res.json({ 
                success: false, 
                message: `Sản phẩm chỉ còn ${sanPham.SoLuongTon} sản phẩm trong kho` 
            });
        }
        
        // Khởi tạo giỏ hàng nếu chưa có
        if (!req.session.gioHang) {
            req.session.gioHang = [];
        }
        
        // Kiểm tra sản phẩm đã có trong giỏ hàng chưa
        const index = req.session.gioHang.findIndex(item => item.maSanPham == maSanPham);
        
        if (index !== -1) {
            // Cập nhật số lượng
            const soLuongMoi = req.session.gioHang[index].soLuong + soLuongMua;
            if (soLuongMoi > sanPham.SoLuongTon) {
                return res.json({ 
                    success: false, 
                    message: `Số lượng vượt quá tồn kho (${sanPham.SoLuongTon} sản phẩm)` 
                });
            }
            req.session.gioHang[index].soLuong = soLuongMoi;
        } else {
            // Thêm mới vào giỏ hàng
            req.session.gioHang.push({
                maSanPham: parseInt(maSanPham),
                tenSanPham: sanPham.TenSanPham,
                giaBan: parseFloat(sanPham.GiaBan),
                soLuong: soLuongMua,
                hinhAnh: sanPham.HinhAnh || ''
            });
        }
        
        const tongSoLuong = req.session.gioHang.reduce((sum, item) => sum + item.soLuong, 0);
        
        return res.json({ 
            success: true, 
            message: 'Đã thêm vào giỏ hàng',
            tongSoLuong: tongSoLuong
        });
    } catch (error) {
        console.error('Lỗi thêm vào giỏ hàng:', error);
        return res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
}

// Cập nhật số lượng sản phẩm trong giỏ hàng
async function capNhatSoLuong(req, res) {
    try {
        const { maSanPham, soLuong } = req.body;
        
        if (!req.session.gioHang || !maSanPham) {
            return res.json({ success: false, message: 'Dữ liệu không hợp lệ' });
        }
        
        const soLuongMoi = parseInt(soLuong);
        if (soLuongMoi < 1) {
            return res.json({ success: false, message: 'Số lượng phải lớn hơn 0' });
        }
        
        // Kiểm tra số lượng tồn kho
        const sanPham = await SanPham.layTheoId(maSanPham);
        if (!sanPham) {
            return res.json({ success: false, message: 'Sản phẩm không tồn tại' });
        }
        
        if (soLuongMoi > sanPham.SoLuongTon) {
            return res.json({ 
                success: false, 
                message: `Số lượng vượt quá tồn kho (${sanPham.SoLuongTon} sản phẩm)` 
            });
        }
        
        const index = req.session.gioHang.findIndex(item => item.maSanPham == maSanPham);
        if (index !== -1) {
            req.session.gioHang[index].soLuong = soLuongMoi;
            
            const tongTien = req.session.gioHang.reduce((sum, item) => {
                return sum + (item.giaBan * item.soLuong);
            }, 0);
            
            return res.json({ 
                success: true, 
                tongTien: tongTien,
                thanhTien: req.session.gioHang[index].giaBan * soLuongMoi
            });
        }
        
        return res.json({ success: false, message: 'Không tìm thấy sản phẩm trong giỏ hàng' });
    } catch (error) {
        console.error('Lỗi cập nhật số lượng:', error);
        return res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
}

// Xóa sản phẩm khỏi giỏ hàng
async function xoaKhoiGioHang(req, res) {
    try {
        const { maSanPham } = req.body;
        
        if (!req.session.gioHang || !maSanPham) {
            return res.json({ success: false, message: 'Dữ liệu không hợp lệ' });
        }
        
        req.session.gioHang = req.session.gioHang.filter(item => item.maSanPham != maSanPham);
        
        return res.json({ success: true, message: 'Đã xóa sản phẩm khỏi giỏ hàng' });
    } catch (error) {
        console.error('Lỗi xóa khỏi giỏ hàng:', error);
        return res.json({ success: false, message: 'Có lỗi xảy ra' });
    }
}

// Xóa toàn bộ giỏ hàng
async function xoaTatCa(req, res) {
    try {
        req.session.gioHang = [];
        req.flash('success', 'Đã xóa toàn bộ giỏ hàng');
        res.redirect('/gio-hang');
    } catch (error) {
        console.error('Lỗi xóa giỏ hàng:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/gio-hang');
    }
}

// Đặt hàng từ giỏ hàng
async function datHang(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        if (!nguoiDung || nguoiDung.VaiTro !== 'KhachHang') {
            req.flash('error', 'Vui lòng đăng nhập để đặt hàng');
            return res.redirect('/dang-nhap');
        }
        
        const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;
        if (!maKhachHang) {
            req.flash('error', 'Không tìm thấy thông tin khách hàng');
            return res.redirect('/tai-khoan-cua-toi');
        }
        
        const gioHang = req.session.gioHang || [];
        if (gioHang.length === 0) {
            req.flash('error', 'Giỏ hàng trống');
            return res.redirect('/gio-hang');
        }
        
        const { phuongThucThanhToan, ghiChu, maVoucher, soDienThoai, diaChi } = req.body;
        
        // Validate địa chỉ và SĐT
        if (!soDienThoai || !soDienThoai.trim()) {
            req.flash('error', 'Vui lòng nhập số điện thoại');
            return res.redirect('/gio-hang');
        }
        
        if (!diaChi || !diaChi.trim()) {
            req.flash('error', 'Vui lòng nhập địa chỉ giao hàng');
            return res.redirect('/gio-hang');
        }
        
        // Validate số điện thoại (10-11 số)
        const phoneRegex = /^[0-9]{10,11}$/;
        if (!phoneRegex.test(soDienThoai.replace(/\s/g, ''))) {
            req.flash('error', 'Số điện thoại không hợp lệ (phải có 10-11 chữ số)');
            return res.redirect('/gio-hang');
        }
        
        // Kiểm tra lại số lượng tồn kho và tính tổng tiền
        let tongTien = 0;
        const chiTietDonHang = [];
        
        for (const item of gioHang) {
            const sanPham = await SanPham.layTheoId(item.maSanPham);
            if (!sanPham) {
                req.flash('error', `Sản phẩm ${item.tenSanPham} không còn tồn tại`);
                return res.redirect('/gio-hang');
            }
            
            if (sanPham.SoLuongTon < item.soLuong) {
                req.flash('error', `Sản phẩm ${item.tenSanPham} chỉ còn ${sanPham.SoLuongTon} sản phẩm trong kho`);
                return res.redirect('/gio-hang');
            }
            
            const thanhTien = item.giaBan * item.soLuong;
            tongTien += thanhTien;
            
            chiTietDonHang.push({
                maSanPham: item.maSanPham,
                soLuong: item.soLuong,
                donGia: item.giaBan,
                thanhTien: thanhTien
            });
        }
        
        // Xử lý voucher
        let giamGia = 0;
        let maVoucherSuDung = null;
        if (maVoucher) {
            const [voucher] = await thucThiQuery(`
                SELECT * FROM Voucher 
                WHERE MaVoucher = ? 
                AND (MaKhachHang = ? OR MaKhachHang IS NULL)
                AND TrangThai = 1
                AND NgayBatDau <= CURDATE()
                AND NgayKetThuc >= CURDATE()
                AND SoLuong > 0
            `, [maVoucher, maKhachHang]);
            
            if (voucher && tongTien >= voucher.GiaTriToiThieu) {
                giamGia = voucher.GiaTri;
                if (voucher.GiaTriToiDa && giamGia > voucher.GiaTriToiDa) {
                    giamGia = voucher.GiaTriToiDa;
                }
                maVoucherSuDung = voucher.MaVoucher;
            }
        }
        
        const thanhTien = tongTien - giamGia;
        
        // Tạo ghi chú kết hợp với địa chỉ và SĐT
        let ghiChuDayDu = '';
        if (diaChi) {
            ghiChuDayDu += `Địa chỉ giao hàng: ${diaChi.trim()}\n`;
        }
        if (soDienThoai) {
            ghiChuDayDu += `SĐT liên hệ: ${soDienThoai.trim()}\n`;
        }
        if (ghiChu && ghiChu.trim()) {
            ghiChuDayDu += `Ghi chú: ${ghiChu.trim()}`;
        }
        
        // Tạo đơn hàng
        const maDonHang = await DonHang.tao({
            MaKhachHang: maKhachHang,
            TongTien: tongTien,
            GiamGia: giamGia,
            ThanhTien: thanhTien,
            PhuongThucThanhToan: phuongThucThanhToan || 'Chưa thanh toán',
            TrangThai: 'Chờ xử lý',
            GhiChu: ghiChuDayDu.trim() || null,
            MaVoucher: maVoucherSuDung
        });
        
        // Cập nhật số lượng voucher nếu đã sử dụng
        if (maVoucherSuDung) {
            await thucThiQuery(`
                UPDATE Voucher 
                SET SoLuong = SoLuong - 1
                WHERE MaVoucher = ?
            `, [maVoucherSuDung]);
            
            // Ghi lại lịch sử sử dụng voucher
            await thucThiQuery(`
                INSERT INTO LichSuSuDungVoucher (MaVoucher, MaKhachHang, MaDonHang, GiaTriSuDung)
                VALUES (?, ?, ?, ?)
            `, [maVoucherSuDung, maKhachHang, maDonHang, giamGia]);
        }
        
        // Thêm chi tiết đơn hàng
        for (const chiTiet of chiTietDonHang) {
            await DonHang.themChiTiet(maDonHang, chiTiet.maSanPham, chiTiet.soLuong, chiTiet.donGia);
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
        
        // Xóa giỏ hàng
        req.session.gioHang = [];
        
        req.flash('success', 'Đặt hàng thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất.');
        res.redirect(`/don-hang/${maDonHang}`);
    } catch (error) {
        console.error('Lỗi đặt hàng:', error);
        req.flash('error', 'Có lỗi xảy ra khi đặt hàng');
        res.redirect('/gio-hang');
    }
}

module.exports = {
    hienThiGioHang,
    themVaoGioHang,
    capNhatSoLuong,
    xoaKhoiGioHang,
    xoaTatCa,
    datHang
};

