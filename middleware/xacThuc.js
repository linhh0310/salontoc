const { xacThucToken } = require('../utils/helpers');

// Middleware xác thực người dùng đã đăng nhập
function xacThucNguoiDung(req, res, next) {
    try {
        // Kiểm tra session
        if (req.session && req.session.nguoiDung) {
            req.nguoiDung = req.session.nguoiDung;
            return next();
        }

        // Kiểm tra token trong header (nếu dùng API)
        const token = req.headers.authorization?.split(' ')[1] || req.query.token;
        if (token) {
            const decoded = xacThucToken(token);
            if (decoded) {
                req.nguoiDung = decoded;
                return next();
            }
        }

        // Chưa đăng nhập
        if (req.path.startsWith('/api')) {
            return res.status(401).json({ 
                success: false, 
                message: 'Vui lòng đăng nhập' 
            });
        }
        
        req.flash('error', 'Vui lòng đăng nhập để tiếp tục');
        return res.redirect('/dang-nhap');
    } catch (error) {
        console.error('Lỗi xác thực:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Lỗi xác thực' 
        });
    }
}

// Middleware kiểm tra vai trò
function kiemTraVaiTro(...vaiTros) {
    return (req, res, next) => {
        if (!req.nguoiDung) {
            req.flash('error', 'Vui lòng đăng nhập');
            return res.redirect('/dang-nhap');
        }

        if (!vaiTros.includes(req.nguoiDung.VaiTro)) {
            req.flash('error', 'Bạn không có quyền truy cập');
            return res.redirect('/');
        }

        next();
    };
}

// Middleware chỉ Admin
function chiAdmin(req, res, next) {
    return kiemTraVaiTro('Admin')(req, res, next);
}

// Middleware Admin hoặc Nhân viên
function adminHoacNhanVien(req, res, next) {
    return kiemTraVaiTro('Admin', 'NhanVien')(req, res, next);
}

module.exports = {
    xacThucNguoiDung,
    kiemTraVaiTro,
    chiAdmin,
    adminHoacNhanVien
};

