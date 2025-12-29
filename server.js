const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const { kiemTraKetNoi } = require('./config/ketNoiDatabase');

// Import routes
const xacThucRoutes = require('./routes/xacThuc');
const dashboardRoutes = require('./routes/dashboard');
const dichVuRoutes = require('./routes/dichVu');
const sanPhamRoutes = require('./routes/sanPham');
const lichHenRoutes = require('./routes/lichHen');
const donHangRoutes = require('./routes/donHang');
const taiKhoanRoutes = require('./routes/taiKhoan');
const khachHangRoutes = require('./routes/khachHang');
const stylistRoutes = require('./routes/stylist');
const gioHangRoutes = require('./routes/gioHang');
const danhGiaRoutes = require('./routes/danhGia');
const voucherRoutes = require('./routes/voucher');
const tuVanRoutes = require('./routes/tuVan');
const adminTuVanRoutes = require('./routes/admin/tuVan');
const adminApiRoutes = require('./routes/admin/api');
const hoaDonRoutes = require('./routes/hoaDon');
const thongBaoRoutes = require('./routes/thongBao');

const app = express();
const PORT = process.env.PORT || 3000;

// Cấu hình encoding UTF-8 và CSP
app.use((req, res, next) => {
    // Chỉ set Content-Type cho HTML, không set cho static files và API routes
    if (req.path.match(/\.(css|js|jpg|jpeg|png|gif|ico|svg|woff|woff2|ttf|eot)$/)) {
        // Static files sẽ được Express tự động set Content-Type đúng
        return next();
    }
    
    // Không set Content-Type cho API routes (để route tự set)
    if (req.path.startsWith('/admin/api/') && req.path.endsWith('/list')) {
        return next();
    }
    
    // Chỉ set text/html cho các route render EJS
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    
    // Content Security Policy - cho phép Bootstrap và các CDN
    // Lưu ý: Bootstrap 5 có thể sử dụng eval() trong một số trường hợp
    // Nếu không cần CSP nghiêm ngặt, có thể comment out dòng này
    // Hoặc chỉ áp dụng CSP cho production
    if (process.env.NODE_ENV === 'production') {
        const cspHeader = [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net",
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
            "img-src 'self' data: https:",
            "font-src 'self' https://cdn.jsdelivr.net data:",
            "connect-src 'self'",
            "frame-ancestors 'none'"
        ].join('; ');
        res.setHeader('Content-Security-Policy', cspHeader);
    }
    next();
});

// Cấu hình view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Cấu hình static files
app.use(express.static(path.join(__dirname, 'public')));

// Body parser
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Cấu hình session
app.use(session({
    secret: process.env.SESSION_SECRET || 'salon_toc_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Đặt true nếu dùng HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 giờ
    }
}));

// Flash messages middleware
app.use((req, res, next) => {
    // Initialize flash object if not exists
    if (!req.session.flash) {
        req.session.flash = {
            error: [],
            success: []
        };
    }
    
    // Getter/Setter for flash messages
    req.flash = function(type, message) {
        if (!req.session.flash[type]) {
            req.session.flash[type] = [];
        }
        if (message) {
            // Setter: add message
            req.session.flash[type].push(message);
        } else {
            // Getter: return and clear messages
            const messages = req.session.flash[type] || [];
            req.session.flash[type] = [];
            return messages.length > 0 ? messages : [];
        }
    };
    
    // Make flash available to all views
    res.locals.flash = {
        error: Array.isArray(req.session.flash.error) ? req.session.flash.error : (req.session.flash.error ? [req.session.flash.error] : []),
        success: Array.isArray(req.session.flash.success) ? req.session.flash.success : (req.session.flash.success ? [req.session.flash.success] : [])
    };
    
    next();
});

// Make user available to all views
app.use(async (req, res, next) => {
    res.locals.nguoiDung = req.session.nguoiDung || null;
    
    // Lấy số lượng thông báo chưa đọc nếu đã đăng nhập
    if (req.session.nguoiDung) {
        try {
            const ThongBao = require('./models/ThongBao');
            const soLuongChuaDoc = await ThongBao.demChuaDoc(req.session.nguoiDung.MaNguoiDung);
            res.locals.soLuongThongBaoChuaDoc = soLuongChuaDoc;
        } catch (error) {
            console.error('Lỗi lấy số lượng thông báo:', error);
            res.locals.soLuongThongBaoChuaDoc = 0;
        }
    } else {
        res.locals.soLuongThongBaoChuaDoc = 0;
    }
    
    next();
});

// Routes
app.use('/', xacThucRoutes);
app.use('/', dashboardRoutes);
app.use('/', dichVuRoutes);
app.use('/', sanPhamRoutes);
app.use('/', lichHenRoutes);
app.use('/', donHangRoutes);
app.use('/', taiKhoanRoutes);
app.use('/', khachHangRoutes);
app.use('/', stylistRoutes);
app.use('/', gioHangRoutes);
app.use('/', danhGiaRoutes);
app.use('/', voucherRoutes);
app.use('/', tuVanRoutes);
app.use('/admin', adminTuVanRoutes);
app.use('/admin/api', adminApiRoutes);
app.use('/', hoaDonRoutes);
app.use('/thong-bao', thongBaoRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).render('404', {
        title: 'Không tìm thấy trang',
        nguoiDung: req.session?.nguoiDung || null
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Lỗi:', err);
    res.status(500).render('500', {
        title: 'Lỗi server',
        nguoiDung: req.session?.nguoiDung || null,
        error: process.env.NODE_ENV === 'development' ? err : {}
    });
});

// Khởi động server
async function khoiDong() {
    try {
        // Kiểm tra kết nối database
        const ketNoiOK = await kiemTraKetNoi();
        if (!ketNoiOK) {
            console.log('⚠️  Cảnh báo: Không thể kết nối database. Vui lòng kiểm tra cấu hình.');
        }

        app.listen(PORT, () => {
            console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
            console.log(`📁 Environment: ${process.env.NODE_ENV || 'development'}`);
            
            // Khởi động hệ thống nhắc nhở lịch hẹn
            const { kiemTraVaGuiNhacNho } = require('./scripts/nhacNhoLichHen');
            // Chạy ngay lập tức
            kiemTraVaGuiNhacNho().catch(err => console.error('Lỗi nhắc nhở lịch hẹn:', err));
            // Chạy mỗi giờ (3600000 ms)
            setInterval(() => {
                kiemTraVaGuiNhacNho().catch(err => console.error('Lỗi nhắc nhở lịch hẹn:', err));
            }, 3600000);
            console.log('✅ Hệ thống nhắc nhở lịch hẹn đã được khởi động');
            
            // Tự động cập nhật thành tiền cho hóa đơn khi khởi động
            const capNhatThanhTienHoaDon = require('./scripts/cap_nhat_thanh_tien_hoa_don');
            capNhatThanhTienHoaDon().catch(err => console.error('Lỗi cập nhật thành tiền hóa đơn:', err));
        });
    } catch (error) {
        console.error('❌ Lỗi khởi động server:', error);
        process.exit(1);
    }
}

khoiDong();

