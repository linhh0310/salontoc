const LichHen = require('../models/LichHen');
const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');
const ThongBao = require('../models/ThongBao');
const { thucThiQuery } = require('../config/ketNoiDatabase');

// Chi tiết lịch hẹn
async function chiTiet(req, res) {
    try {
        const maLichHen = req.params.id;
        const lichHen = await LichHen.layChiTiet(maLichHen);

        if (!lichHen) {
            req.flash('error', 'Không tìm thấy lịch hẹn');
            return res.redirect('/');
        }

        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();
        
        res.render('lichHen/chiTiet', {
            title: 'Chi tiết lịch hẹn',
            nguoiDung: req.session.nguoiDung,
            lichHen,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi chi tiết lịch hẹn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Xác nhận lịch hẹn (Admin/Nhân viên)
async function xacNhan(req, res) {
    try {
        const maLichHen = req.params.id;
        const lichHen = await LichHen.layTheoId(maLichHen);
        
        if (!lichHen) {
            req.flash('error', 'Không tìm thấy lịch hẹn');
            return res.redirect('/');
        }

        await LichHen.capNhatTrangThai(maLichHen, 'Đã xác nhận');

        // Tạo thông báo cho khách hàng
        if (lichHen.MaKhachHang) {
            const sql = 'SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?';
            const khachHang = await thucThiQuery(sql, [lichHen.MaKhachHang]);
            if (khachHang && khachHang[0]) {
                await ThongBao.tao({
                    MaNguoiDung: khachHang[0].MaNguoiDung,
                    LoaiThongBao: 'LichHen_XacNhan',
                    TieuDe: 'Lịch hẹn đã được xác nhận',
                    NoiDung: `Lịch hẹn của bạn vào ${lichHen.NgayHen} lúc ${lichHen.GioHen} đã được xác nhận.`,
                    LienKet: `/lich-hen/${maLichHen}`
                });
            }
        }

        req.flash('success', 'Xác nhận lịch hẹn thành công');
        res.redirect('/');
    } catch (error) {
        console.error('Lỗi xác nhận lịch hẹn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Hủy lịch hẹn
async function huy(req, res) {
    try {
        const maLichHen = req.params.id;
        const lichHen = await LichHen.layTheoId(maLichHen);
        
        if (!lichHen) {
            req.flash('error', 'Không tìm thấy lịch hẹn');
            return res.redirect('/');
        }

        await LichHen.capNhatTrangThai(maLichHen, 'Hủy');

        // Tạo thông báo cho khách hàng
        if (lichHen.MaKhachHang) {
            const sql = 'SELECT MaNguoiDung FROM KhachHang WHERE MaKhachHang = ?';
            const khachHang = await thucThiQuery(sql, [lichHen.MaKhachHang]);
            if (khachHang && khachHang[0]) {
                await ThongBao.tao({
                    MaNguoiDung: khachHang[0].MaNguoiDung,
                    LoaiThongBao: 'LichHen_Huy',
                    TieuDe: 'Lịch hẹn đã bị hủy',
                    NoiDung: `Lịch hẹn của bạn vào ${lichHen.NgayHen} lúc ${lichHen.GioHen} đã bị hủy.`,
                    LienKet: `/lich-hen/${maLichHen}`
                });
            }
        }

        req.flash('success', 'Hủy lịch hẹn thành công');
        res.redirect('/');
    } catch (error) {
        console.error('Lỗi hủy lịch hẹn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Hoàn thành lịch hẹn
async function hoanThanh(req, res) {
    try {
        const maLichHen = req.params.id;
        await LichHen.capNhatTrangThai(maLichHen, 'Hoàn thành');
        req.flash('success', 'Đánh dấu hoàn thành lịch hẹn');
        res.redirect('/');
    } catch (error) {
        console.error('Lỗi hoàn thành lịch hẹn:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

module.exports = {
    chiTiet,
    xacNhan,
    huy,
    hoanThanh
};

