# ✂️ Salon Tóc Management System

Dự án quản lý Salon Tóc chuyên nghiệp được xây dựng bằng Node.js và Express. Hệ thống hỗ trợ quản lý dịch vụ, sản phẩm, đặt lịch hẹn và quản lý kho hàng dành cho Admin.

## 🚀 Tính năng chính

### 👤 Đối với khách hàng
* **Xem dịch vụ & Sản phẩm**: Danh sách các dịch vụ làm tóc và sản phẩm chăm sóc tóc.
* **Đặt lịch hẹn**: Form đặt lịch trực tuyến tiện lợi.
* **Giỏ hàng**: Chọn mua các sản phẩm chăm sóc tóc trực tiếp.
* **Tài khoản**: Đăng ký/Đăng nhập để theo dõi lịch hẹn và đơn hàng.

### 🛠️ Đối với Quản trị viên (Admin)
* **Dashboard**: Thống kê tổng quan tình hình kinh doanh.
* **Quản lý dịch vụ/Sản phẩm**: Thêm, sửa, xóa (CRUD) các gói dịch vụ và mặt hàng.
* **Quản lý kho**: Phiếu nhập kho và theo dõi số lượng tồn kho.
* **Quản lý đơn hàng**: Xử lý các đơn đặt hàng từ khách hàng.

## 🛠️ Công nghệ sử dụng

* **Backend**: Node.js, Express.js
* **Database**: MySQL (Dữ liệu cấu trúc SQL)
* **View Engine**: EJS (Embedded JavaScript templates)
* **Middleware**: Dotenv, Body-parser, Cookie-parser
* **Frontend**: HTML5, CSS3, JavaScript (Bootstrap/FontAwesome)

## 📁 Cấu trúc dự án

```text
salontoc/
├── controllers/    # Xử lý logic nghiệp vụ
├── models/         # Cấu trúc dữ liệu và tương tác DB
├── routes/         # Điều hướng các đường dẫn (URL)
├── views/          # Giao diện người dùng (EJS)
├── public/         # File tĩnh (CSS, JS, Images)
├── scripts/        # Các script bổ trợ (Mã hóa, tạo dữ liệu mẫu)
├── utils/          # Các hàm tiện ích dùng chung
├── .env            # Cấu hình môi trường (Không upload lên Git)
└── server.js       # File chạy chính của ứng dụng