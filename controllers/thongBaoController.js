const ThongBao = require('../models/ThongBao');
const { thucThiQuery } = require('../config/ketNoiDatabase');

// Lấy danh sách thông báo
async function layDanhSach(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        if (!nguoiDung) {
            return res.redirect('/dang-nhap');
        }

        const { chuaDoc } = req.query;
        const maNguoiDung = nguoiDung.MaNguoiDung;
        
        let thongBao;
        if (chuaDoc === 'true') {
            thongBao = await ThongBao.layTheoNguoiDung(maNguoiDung, true);
        } else {
            thongBao = await ThongBao.layTheoNguoiDung(maNguoiDung);
        }

        const soLuongChuaDoc = await ThongBao.demChuaDoc(maNguoiDung);

        res.render('thongBao/danhSach', {
            title: 'Thông báo',
            nguoiDung,
            thongBao: thongBao || [],
            soLuongChuaDoc,
            chuaDoc: chuaDoc === 'true'
        });
    } catch (error) {
        console.error('Lỗi lấy danh sách thông báo:', error);
        req.flash('error', 'Có lỗi xảy ra');
        res.redirect('/');
    }
}

// Đánh dấu đã đọc
async function danhDauDaDoc(req, res) {
    try {
        const maThongBao = req.params.id;
        const nguoiDung = req.session.nguoiDung;
        
        if (!nguoiDung) {
            return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
        }

        const thongBao = await ThongBao.layTheoId(maThongBao);
        if (!thongBao || thongBao.MaNguoiDung !== nguoiDung.MaNguoiDung) {
            return res.status(403).json({ success: false, message: 'Không có quyền' });
        }

        await ThongBao.danhDauDaDoc(maThongBao);
        res.json({ success: true });
    } catch (error) {
        console.error('Lỗi đánh dấu đã đọc:', error);
        res.status(500).json({ success: false, message: 'Có lỗi xảy ra' });
    }
}

// Đánh dấu tất cả đã đọc
async function danhDauTatCaDaDoc(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        if (!nguoiDung) {
            return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
        }

        await ThongBao.danhDauTatCaDaDoc(nguoiDung.MaNguoiDung);
        res.json({ success: true });
    } catch (error) {
        console.error('Lỗi đánh dấu tất cả đã đọc:', error);
        res.status(500).json({ success: false, message: 'Có lỗi xảy ra' });
    }
}

// Xóa thông báo
async function xoa(req, res) {
    try {
        const maThongBao = req.params.id;
        const nguoiDung = req.session.nguoiDung;
        
        if (!nguoiDung) {
            return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
        }

        const thongBao = await ThongBao.layTheoId(maThongBao);
        if (!thongBao || thongBao.MaNguoiDung !== nguoiDung.MaNguoiDung) {
            return res.status(403).json({ success: false, message: 'Không có quyền' });
        }

        await ThongBao.xoa(maThongBao);
        res.json({ success: true });
    } catch (error) {
        console.error('Lỗi xóa thông báo:', error);
        res.status(500).json({ success: false, message: 'Có lỗi xảy ra' });
    }
}

// API lấy số lượng thông báo chưa đọc (cho AJAX)
async function laySoLuongChuaDoc(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        if (!nguoiDung) {
            return res.json({ soLuong: 0 });
        }

        const soLuong = await ThongBao.demChuaDoc(nguoiDung.MaNguoiDung);
        res.json({ soLuong });
    } catch (error) {
        console.error('Lỗi lấy số lượng thông báo:', error);
        res.json({ soLuong: 0 });
    }
}

// API lấy thông báo mới nhất (cho dropdown)
async function layMoiNhat(req, res) {
    try {
        const nguoiDung = req.session.nguoiDung;
        if (!nguoiDung) {
            return res.json({ thongBao: [] });
        }

        const thongBao = await ThongBao.layTheoNguoiDung(nguoiDung.MaNguoiDung, true, 5);
        res.json({ thongBao: thongBao || [] });
    } catch (error) {
        console.error('Lỗi lấy thông báo mới nhất:', error);
        res.json({ thongBao: [] });
    }
}

module.exports = {
    layDanhSach,
    danhDauDaDoc,
    danhDauTatCaDaDoc,
    xoa,
    laySoLuongChuaDoc,
    layMoiNhat
};

