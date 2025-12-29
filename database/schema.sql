-- ============================================
-- DATABASE: QUAN_LY_SALON_TOC
-- ============================================

CREATE DATABASE IF NOT EXISTS quan_ly_salon_toc CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE quan_ly_salon_toc;

-- 1. Bảng Người Dùng (Phân quyền)
CREATE TABLE NguoiDung (
    MaNguoiDung INT PRIMARY KEY AUTO_INCREMENT,
    TenDangNhap VARCHAR(50) UNIQUE NOT NULL,
    MatKhau VARCHAR(255) NOT NULL,
    HoTen NVARCHAR(100) NOT NULL,
    Email VARCHAR(100),
    SoDienThoai VARCHAR(20),
    VaiTro VARCHAR(20) NOT NULL DEFAULT 'KhachHang' CHECK (VaiTro IN ('Admin', 'NhanVien', 'KhachHang')),
    TrangThai TINYINT(1) DEFAULT 1 COMMENT '1: Hoạt động, 0: Vô hiệu hóa',
    NgayTao DATETIME DEFAULT CURRENT_TIMESTAMP,
    NgayCapNhat DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bảng Khách Hàng (Chi tiết thêm)
CREATE TABLE KhachHang (
    MaKhachHang INT PRIMARY KEY AUTO_INCREMENT,
    MaNguoiDung INT UNIQUE,
    NgaySinh DATE,
    GioiTinh NVARCHAR(10),
    DiaChi NVARCHAR(255),
    GhiChu NVARCHAR(500),
    DiemTichLuy INT DEFAULT 0,
    FOREIGN KEY (MaNguoiDung) REFERENCES NguoiDung(MaNguoiDung) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bảng Nhân Viên (Chi tiết thêm)
CREATE TABLE NhanVien (
    MaNhanVien INT PRIMARY KEY AUTO_INCREMENT,
    MaNguoiDung INT UNIQUE,
    ChucVu NVARCHAR(50),
    LuongCoBan DECIMAL(18,2),
    NgayVaoLam DATE,
    TrangThaiLamViec TINYINT(1) DEFAULT 1 COMMENT '1: Đang làm, 0: Nghỉ việc',
    FOREIGN KEY (MaNguoiDung) REFERENCES NguoiDung(MaNguoiDung) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bảng Danh Mục Dịch Vụ
CREATE TABLE DanhMucDichVu (
    MaDanhMuc INT PRIMARY KEY AUTO_INCREMENT,
    TenDanhMuc NVARCHAR(100) NOT NULL,
    MoTa NVARCHAR(500),
    TrangThai TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bảng Dịch Vụ
CREATE TABLE DichVu (
    MaDichVu INT PRIMARY KEY AUTO_INCREMENT,
    MaDanhMuc INT,
    TenDichVu NVARCHAR(100) NOT NULL,
    MoTa NVARCHAR(500),
    GiaTien DECIMAL(18,2) NOT NULL,
    ThoiGianThucHien INT COMMENT 'Phút',
    HinhAnh VARCHAR(255),
    TrangThai TINYINT(1) DEFAULT 1,
    FOREIGN KEY (MaDanhMuc) REFERENCES DanhMucDichVu(MaDanhMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bảng Danh Mục Sản Phẩm
CREATE TABLE DanhMucSanPham (
    MaDanhMuc INT PRIMARY KEY AUTO_INCREMENT,
    TenDanhMuc NVARCHAR(100) NOT NULL,
    MoTa NVARCHAR(500),
    TrangThai TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Bảng Sản Phẩm
CREATE TABLE SanPham (
    MaSanPham INT PRIMARY KEY AUTO_INCREMENT,
    MaDanhMuc INT,
    TenSanPham NVARCHAR(100) NOT NULL,
    MoTa NVARCHAR(500),
    GiaBan DECIMAL(18,2) NOT NULL,
    GiaNhap DECIMAL(18,2),
    SoLuongTon INT DEFAULT 0,
    DonViTinh NVARCHAR(20) DEFAULT 'Cái',
    HinhAnh VARCHAR(255),
    TrangThai TINYINT(1) DEFAULT 1,
    FOREIGN KEY (MaDanhMuc) REFERENCES DanhMucSanPham(MaDanhMuc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Bảng Lịch Hẹn
CREATE TABLE LichHen (
    MaLichHen INT PRIMARY KEY AUTO_INCREMENT,
    MaKhachHang INT,
    MaNhanVien INT COMMENT 'Nhân viên phục vụ',
    NgayHen DATE NOT NULL,
    GioHen TIME NOT NULL,
    TrangThai NVARCHAR(20) DEFAULT 'Chờ xác nhận',
    GhiChu NVARCHAR(500),
    NgayTao DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (MaKhachHang) REFERENCES KhachHang(MaKhachHang),
    FOREIGN KEY (MaNhanVien) REFERENCES NhanVien(MaNhanVien)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Bảng Chi Tiết Lịch Hẹn (Dịch vụ trong lịch hẹn)
CREATE TABLE ChiTietLichHen (
    MaChiTiet INT PRIMARY KEY AUTO_INCREMENT,
    MaLichHen INT,
    MaDichVu INT,
    GiaTien DECIMAL(18,2),
    GhiChu NVARCHAR(500),
    FOREIGN KEY (MaLichHen) REFERENCES LichHen(MaLichHen) ON DELETE CASCADE,
    FOREIGN KEY (MaDichVu) REFERENCES DichVu(MaDichVu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Bảng Đơn Hàng
CREATE TABLE DonHang (
    MaDonHang INT PRIMARY KEY AUTO_INCREMENT,
    MaKhachHang INT,
    MaNhanVien INT COMMENT 'Nhân viên bán hàng',
    NgayDat DATETIME DEFAULT CURRENT_TIMESTAMP,
    TongTien DECIMAL(18,2) DEFAULT 0,
    GiamGia DECIMAL(18,2) DEFAULT 0,
    ThanhTien DECIMAL(18,2) DEFAULT 0,
    PhuongThucThanhToan NVARCHAR(50) COMMENT 'Tiền mặt, Chuyển khoản, Thẻ',
    TrangThai NVARCHAR(20) DEFAULT 'Chờ xử lý',
    GhiChu NVARCHAR(500),
    FOREIGN KEY (MaKhachHang) REFERENCES KhachHang(MaKhachHang),
    FOREIGN KEY (MaNhanVien) REFERENCES NhanVien(MaNhanVien)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Bảng Chi Tiết Đơn Hàng
CREATE TABLE ChiTietDonHang (
    MaChiTiet INT PRIMARY KEY AUTO_INCREMENT,
    MaDonHang INT,
    MaSanPham INT,
    SoLuong INT NOT NULL,
    DonGia DECIMAL(18,2) NOT NULL,
    ThanhTien DECIMAL(18,2) NOT NULL COMMENT 'SoLuong * DonGia',
    FOREIGN KEY (MaDonHang) REFERENCES DonHang(MaDonHang) ON DELETE CASCADE,
    FOREIGN KEY (MaSanPham) REFERENCES SanPham(MaSanPham)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Bảng Hóa Đơn Dịch Vụ (Sau khi hoàn thành lịch hẹn)
CREATE TABLE HoaDonDichVu (
    MaHoaDon INT PRIMARY KEY AUTO_INCREMENT,
    MaLichHen INT UNIQUE,
    MaKhachHang INT,
    MaNhanVien INT,
    NgayLap DATETIME DEFAULT CURRENT_TIMESTAMP,
    TongTien DECIMAL(18,2) DEFAULT 0,
    GiamGia DECIMAL(18,2) DEFAULT 0,
    ThanhTien DECIMAL(18,2) DEFAULT 0,
    PhuongThucThanhToan NVARCHAR(50),
    TrangThai NVARCHAR(20) DEFAULT 'Chưa thanh toán',
    GhiChu NVARCHAR(500),
    FOREIGN KEY (MaLichHen) REFERENCES LichHen(MaLichHen),
    FOREIGN KEY (MaKhachHang) REFERENCES KhachHang(MaKhachHang),
    FOREIGN KEY (MaNhanVien) REFERENCES NhanVien(MaNhanVien)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Bảng Chi Tiết Hóa Đơn Dịch Vụ
CREATE TABLE ChiTietHoaDonDichVu (
    MaChiTiet INT PRIMARY KEY AUTO_INCREMENT,
    MaHoaDon INT,
    MaDichVu INT,
    GiaTien DECIMAL(18,2) NOT NULL,
    GhiChu NVARCHAR(500),
    FOREIGN KEY (MaHoaDon) REFERENCES HoaDonDichVu(MaHoaDon) ON DELETE CASCADE,
    FOREIGN KEY (MaDichVu) REFERENCES DichVu(MaDichVu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Bảng Nhập Kho (Quản lý hàng hóa)
CREATE TABLE NhapKho (
    MaPhieuNhap INT PRIMARY KEY AUTO_INCREMENT,
    MaNhanVien INT COMMENT 'Nhân viên nhập kho',
    NgayNhap DATETIME DEFAULT CURRENT_TIMESTAMP,
    TongTien DECIMAL(18,2) DEFAULT 0,
    GhiChu NVARCHAR(500),
    FOREIGN KEY (MaNhanVien) REFERENCES NhanVien(MaNhanVien)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Bảng Chi Tiết Nhập Kho
CREATE TABLE ChiTietNhapKho (
    MaChiTiet INT PRIMARY KEY AUTO_INCREMENT,
    MaPhieuNhap INT,
    MaSanPham INT,
    SoLuong INT NOT NULL,
    DonGia DECIMAL(18,2) NOT NULL,
    ThanhTien DECIMAL(18,2) NOT NULL,
    FOREIGN KEY (MaPhieuNhap) REFERENCES NhapKho(MaPhieuNhap) ON DELETE CASCADE,
    FOREIGN KEY (MaSanPham) REFERENCES SanPham(MaSanPham)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Bảng Đánh Giá (Khách hàng đánh giá dịch vụ)
CREATE TABLE DanhGia (
    MaDanhGia INT PRIMARY KEY AUTO_INCREMENT,
    MaKhachHang INT,
    MaDichVu INT,
    MaLichHen INT,
    SoSao INT CHECK (SoSao >= 1 AND SoSao <= 5),
    NoiDung NVARCHAR(500),
    NgayDanhGia DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (MaKhachHang) REFERENCES KhachHang(MaKhachHang),
    FOREIGN KEY (MaDichVu) REFERENCES DichVu(MaDichVu),
    FOREIGN KEY (MaLichHen) REFERENCES LichHen(MaLichHen)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- INDEXES để tối ưu hiệu suất
-- ============================================
CREATE INDEX IX_NguoiDung_TenDangNhap ON NguoiDung(TenDangNhap);
CREATE INDEX IX_NguoiDung_VaiTro ON NguoiDung(VaiTro);
CREATE INDEX IX_LichHen_NgayHen ON LichHen(NgayHen);
CREATE INDEX IX_LichHen_TrangThai ON LichHen(TrangThai);
CREATE INDEX IX_DonHang_NgayDat ON DonHang(NgayDat);
CREATE INDEX IX_DonHang_TrangThai ON DonHang(TrangThai);
CREATE INDEX IX_SanPham_TenSanPham ON SanPham(TenSanPham);
CREATE INDEX IX_DichVu_TenDichVu ON DichVu(TenDichVu);

-- ============================================
-- Dữ liệu mẫu
-- ============================================
-- LƯU Ý: Sau khi import file này, chạy script để tạo tài khoản mặc định:
-- node scripts/taoTaiKhoanMacDinh.js
--
-- Hoặc tự tạo tài khoản thông qua giao diện đăng ký

-- Danh mục dịch vụ
INSERT INTO DanhMucDichVu (TenDanhMuc, MoTa) VALUES
('Cắt tóc', 'Các dịch vụ cắt tóc nam, nữ'),
('Nhuộm tóc', 'Các dịch vụ nhuộm màu tóc'),
('Uốn tóc', 'Các dịch vụ uốn tóc'),
('Chăm sóc tóc', 'Các dịch vụ chăm sóc, dưỡng tóc');

-- Dịch vụ mẫu
INSERT INTO DichVu (MaDanhMuc, TenDichVu, MoTa, GiaTien, ThoiGianThucHien) VALUES
(1, 'Cắt tóc nam', 'Cắt tóc nam theo yêu cầu', 50000, 30),
(1, 'Cắt tóc nữ', 'Cắt tóc nữ theo yêu cầu', 80000, 45),
(2, 'Nhuộm tóc đơn giản', 'Nhuộm một màu', 300000, 120),
(2, 'Nhuộm tóc highlight', 'Nhuộm highlight', 500000, 180),
(3, 'Uốn tóc', 'Uốn tóc theo yêu cầu', 400000, 150),
(4, 'Gội đầu massage', 'Gội đầu và massage da đầu', 100000, 30);

-- Danh mục sản phẩm (bạn có thể thêm sau)
-- INSERT INTO DanhMucSanPham (TenDanhMuc, MoTa) VALUES
-- ('Dầu gội', 'Các loại dầu gội đầu'),
-- ('Dầu xả', 'Các loại dầu xả'),
-- ('Sáp vuốt tóc', 'Các loại sáp, gel vuốt tóc'),
-- ('Thuốc nhuộm', 'Các loại thuốc nhuộm tóc'),
-- ('Dụng cụ', 'Các dụng cụ làm tóc');

-- Sản phẩm sẽ được thêm qua giao diện quản lý

