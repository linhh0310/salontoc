const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Mã hóa mật khẩu
async function maHoaMatKhau(matKhau) {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(matKhau, salt);
}

// So sánh mật khẩu (hỗ trợ cả plain text và hash)
async function soSanhMatKhau(matKhau, matKhauTrongDB) {
    // Nếu mật khẩu trong DB bắt đầu bằng $2a$ hoặc $2b$ thì là bcrypt hash
    // Nếu không thì là plain text
    if (matKhauTrongDB && (matKhauTrongDB.startsWith('$2a$') || matKhauTrongDB.startsWith('$2b$'))) {
        // So sánh với bcrypt hash
        return await bcrypt.compare(matKhau, matKhauTrongDB);
    } else {
        // So sánh plain text
        return matKhau === matKhauTrongDB;
    }
}

// Tạo JWT token
function taoToken(nguoiDung) {
    return jwt.sign(
        { 
            maNguoiDung: nguoiDung.MaNguoiDung,
            vaiTro: nguoiDung.VaiTro,
            tenDangNhap: nguoiDung.TenDangNhap
        },
        process.env.JWT_SECRET || 'secret_key',
        { expiresIn: '7d' }
    );
}

// Xác thực token
function xacThucToken(token) {
    try {
        return jwt.verify(token, process.env.JWT_SECRET || 'secret_key');
    } catch (error) {
        return null;
    }
}

// Format tiền
function dinhDangTien(soTien) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(soTien);
}

// Format ngày
function dinhDangNgay(ngay) {
    if (!ngay) return '';
    const date = new Date(ngay);
    return date.toLocaleDateString('vi-VN');
}

// Format ngày giờ
function dinhDangNgayGio(ngayGio) {
    if (!ngayGio) return '';
    const date = new Date(ngayGio);
    return date.toLocaleString('vi-VN');
}

module.exports = {
    maHoaMatKhau,
    soSanhMatKhau,
    taoToken,
    xacThucToken,
    dinhDangTien,
    dinhDangNgay,
    dinhDangNgayGio
};

