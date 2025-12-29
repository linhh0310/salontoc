const { thucThiQuery } = require('../config/ketNoiDatabase');
const LichHen = require('../models/LichHen');
const DonHang = require('../models/DonHang');
const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');

// Trang chính "Tài khoản của tôi"
async function index(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;

        if (!maKhachHang) {
            req.flash('error', 'Không tìm thấy thông tin khách hàng');
            return res.redirect('/');
        }

        // Lấy lịch hẹn sắp tới (chưa hoàn thành và chưa hủy)
        const lichHenTatCa = await LichHen.layTatCa(maKhachHang, null, null);
        const ngayHomNay = new Date().toISOString().split('T')[0];
        const lichHenSapToi = lichHenTatCa
            .filter(lh => {
                const trangThaiHopLe = lh.TrangThai !== 'Hủy' && lh.TrangThai !== 'Hoàn thành';
                const ngayHopLe = lh.NgayHen >= ngayHomNay;
                return trangThaiHopLe && ngayHopLe;
            })
            .slice(0, 5)
            .sort((a, b) => {
                if (a.NgayHen !== b.NgayHen) return a.NgayHen.localeCompare(b.NgayHen);
                return a.GioHen.localeCompare(b.GioHen);
            });

        // Lấy lịch sử dịch vụ (đã hoàn thành)
        const lichSuDichVu = lichHenTatCa
            .filter(lh => lh.TrangThai === 'Hoàn thành')
            .slice(0, 10)
            .sort((a, b) => {
                if (a.NgayHen !== b.NgayHen) return b.NgayHen.localeCompare(a.NgayHen);
                return b.GioHen.localeCompare(a.GioHen);
            });

        // Lấy đơn hàng của khách hàng
        const donHang = await DonHang.layTatCa(maKhachHang, null);

        // Lấy điểm tích lũy
        const sqlDiem = 'SELECT DiemTichLuy FROM KhachHang WHERE MaKhachHang = ?';
        const [khachHang] = await thucThiQuery(sqlDiem, [maKhachHang]);
        const diemTichLuy = khachHang?.DiemTichLuy || 0;

        // Lấy đánh giá của khách hàng
        const sqlDanhGia = `SELECT dg.*, dv.TenDichVu, lh.NgayHen
                           FROM DanhGia dg
                           LEFT JOIN DichVu dv ON dg.MaDichVu = dv.MaDichVu
                           LEFT JOIN LichHen lh ON dg.MaLichHen = lh.MaLichHen
                           WHERE dg.MaKhachHang = ?
                           ORDER BY dg.NgayDanhGia DESC
                           LIMIT 10`;
        const danhGiaCuaToi = await thucThiQuery(sqlDanhGia, [maKhachHang]);

        // Lấy thông tin khách hàng đầy đủ
        const sqlKhachHang = `SELECT k.*, nd.HoTen, nd.Email, nd.SoDienThoai
                             FROM KhachHang k
                             JOIN NguoiDung nd ON k.MaNguoiDung = nd.MaNguoiDung
                             WHERE k.MaKhachHang = ?`;
        const [thongTinKhachHang] = await thucThiQuery(sqlKhachHang, [maKhachHang]);

        // Lấy danh mục cho navbar
        const danhMucSanPham = await SanPham.layDanhMuc();
        const danhMucDichVu = await DichVu.layDanhMuc();

        res.render('taiKhoan/index', {
            title: 'Tài khoản của tôi',
            nguoiDung,
            lichHenSapToi,
            lichSuDichVu,
            donHang: donHang.slice(0, 10),
            diemTichLuy,
            danhGiaCuaToi,
            thongTinKhachHang,
            danhMucSanPham: danhMucSanPham || [],
            danhMucDichVu: danhMucDichVu || [],
            flash: {
                error: req.flash('error') || [],
                success: req.flash('success') || []
            }
        });
    } catch (error) {
        console.error('Lỗi trang tài khoản:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Cập nhật thông tin cá nhân
async function capNhatThongTin(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        const maKhachHang = nguoiDung.ThongTinChiTiet?.MaKhachHang;
        const { hoTen, email, soDienThoai, ngaySinh, gioiTinh, diaChi } = req.body;

        if (!maKhachHang) {
            req.flash('error', 'Không tìm thấy thông tin khách hàng');
            return res.redirect('/tai-khoan');
        }

        // Cập nhật thông tin người dùng
        const sqlNguoiDung = `UPDATE NguoiDung 
                              SET HoTen = ?, Email = ?, SoDienThoai = ?
                              WHERE MaNguoiDung = ?`;
        await thucThiQuery(sqlNguoiDung, [
            hoTen,
            email || null,
            soDienThoai || null,
            nguoiDung.MaNguoiDung
        ]);

        // Cập nhật thông tin khách hàng
        const sqlKhachHang = `UPDATE KhachHang 
                              SET NgaySinh = ?, GioiTinh = ?, DiaChi = ?
                              WHERE MaKhachHang = ?`;
        await thucThiQuery(sqlKhachHang, [
            ngaySinh || null,
            gioiTinh || null,
            diaChi || null,
            maKhachHang
        ]);

        // Cập nhật session
        req.session.nguoiDung.HoTen = hoTen;
        if (email) req.session.nguoiDung.Email = email;
        if (soDienThoai) req.session.nguoiDung.SoDienThoai = soDienThoai;

        req.flash('success', 'Cập nhật thông tin thành công!');
        res.redirect('/tai-khoan');
    } catch (error) {
        console.error('Lỗi cập nhật thông tin:', error);
        req.flash('error', 'Có lỗi xảy ra khi cập nhật thông tin');
        res.redirect('/tai-khoan');
    }
}

module.exports = {
    index,
    capNhatThongTin
};

