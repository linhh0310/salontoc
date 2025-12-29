// Load số lượng giỏ hàng khi trang tải
function loadCartCount() {
    // Nếu đang ở trang giỏ hàng, không cần load
    if (window.location.pathname === '/gio-hang') {
        return;
    }
    
    // Lấy số lượng từ session (nếu có)
    // Badge sẽ được cập nhật khi thêm sản phẩm
    const badge = document.getElementById('cart-badge');
    if (badge) {
        // Đảm bảo badge luôn hiển thị
        badge.style.display = 'inline-block';
    }
}

// Xử lý voucher
if (document.getElementById('btn-kiem-tra-voucher')) {
    document.getElementById('btn-kiem-tra-voucher').addEventListener('click', function() {
        const maVoucherCode = document.getElementById('maVoucherCode').value.trim();
        const tamTinhText = document.getElementById('tam-tinh').textContent;
        const tamTinh = parseFloat(tamTinhText.replace(/[^\d]/g, ''));

        if (!maVoucherCode) {
            document.getElementById('voucher-message').textContent = 'Vui lòng nhập mã voucher';
            document.getElementById('voucher-message').className = 'text-muted';
            return;
        }

        fetch('/voucher/kiem-tra', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                maVoucherCode: maVoucherCode,
                tongTien: tamTinh
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('maVoucherInput').value = data.voucher.maVoucher;
                document.getElementById('voucher-message').textContent = `Áp dụng thành công! Giảm ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(data.voucher.giaTriGiam)}`;
                document.getElementById('voucher-message').className = 'text-success';
                
                // Cập nhật giảm giá và tổng cộng
                const giamGia = data.voucher.giaTriGiam;
                const tongCong = tamTinh - giamGia;
                
                document.getElementById('giam-gia').textContent = new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(giamGia);
                document.getElementById('tong-cong').textContent = new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(tongCong);
            } else {
                document.getElementById('maVoucherInput').value = '';
                document.getElementById('voucher-message').textContent = data.message || 'Mã voucher không hợp lệ';
                document.getElementById('voucher-message').className = 'text-danger';
                
                // Reset giảm giá và tổng cộng
                document.getElementById('giam-gia').textContent = '0₫';
                document.getElementById('tong-cong').textContent = new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(tamTinh);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            document.getElementById('voucher-message').textContent = 'Có lỗi xảy ra';
            document.getElementById('voucher-message').className = 'text-danger';
        });
    });
}

// Xử lý sự kiện thêm vào giỏ hàng
document.addEventListener('DOMContentLoaded', function() {
    // Load số lượng giỏ hàng
    loadCartCount();
    // Thêm vào giỏ hàng từ nút
    const buttonsThemGioHang = document.querySelectorAll('.them-vao-gio-hang');
    buttonsThemGioHang.forEach(button => {
        button.addEventListener('click', function() {
            const maSanPham = this.getAttribute('data-ma-san-pham');
            const tenSanPham = this.getAttribute('data-ten-san-pham');
            const giaBan = this.getAttribute('data-gia-ban');
            const hinhAnh = this.getAttribute('data-hinh-anh');
            const soLuongTon = parseInt(this.getAttribute('data-so-luong-ton')) || 0;
            
            // Lấy số lượng từ input nếu có (trang chi tiết)
            let soLuong = 1;
            const inputSoLuong = document.getElementById('soLuong');
            if (inputSoLuong) {
                soLuong = parseInt(inputSoLuong.value) || 1;
                if (soLuong > soLuongTon) {
                    alert(`Số lượng vượt quá tồn kho (${soLuongTon} sản phẩm)`);
                    return;
                }
            }
            
            // Kiểm tra số lượng tồn kho
            if (soLuongTon < soLuong) {
                alert(`Sản phẩm chỉ còn ${soLuongTon} sản phẩm trong kho`);
                return;
            }
            
            // Gửi request
            fetch('/gio-hang/them', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    maSanPham: maSanPham,
                    soLuong: soLuong
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Cập nhật badge giỏ hàng
                    updateCartBadge(data.tongSoLuong);
                    
                    // Hiển thị thông báo
                    showNotification('Đã thêm vào giỏ hàng!', 'success');
                    
                    // Disable button tạm thời
                    const originalText = this.innerHTML;
                    this.disabled = true;
                    this.innerHTML = '<i class="bi bi-check"></i> Đã thêm';
                    
                    setTimeout(() => {
                        this.disabled = false;
                        this.innerHTML = originalText;
                    }, 2000);
                } else {
                    alert(data.message || 'Có lỗi xảy ra');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Có lỗi xảy ra khi thêm vào giỏ hàng');
            });
        });
    });
    
    // Cập nhật số lượng trong giỏ hàng
    const soLuongInputs = document.querySelectorAll('.so-luong-input');
    soLuongInputs.forEach(input => {
        input.addEventListener('change', function() {
            const maSanPham = this.getAttribute('data-ma-san-pham');
            const soLuong = parseInt(this.value) || 1;
            
            updateSoLuong(maSanPham, soLuong);
        });
    });
    
    // Tăng số lượng
    const buttonsTang = document.querySelectorAll('.tang-so-luong');
    buttonsTang.forEach(button => {
        button.addEventListener('click', function() {
            const input = this.parentElement.querySelector('.so-luong-input');
            const max = parseInt(input.getAttribute('max')) || 999;
            const current = parseInt(input.value) || 1;
            if (current < max) {
                input.value = current + 1;
                input.dispatchEvent(new Event('change'));
            }
        });
    });
    
    // Giảm số lượng
    const buttonsGiam = document.querySelectorAll('.giam-so-luong');
    buttonsGiam.forEach(button => {
        button.addEventListener('click', function() {
            const input = this.parentElement.querySelector('.so-luong-input');
            const current = parseInt(input.value) || 1;
            if (current > 1) {
                input.value = current - 1;
                input.dispatchEvent(new Event('change'));
            }
        });
    });
    
    // Xóa sản phẩm
    const buttonsXoa = document.querySelectorAll('.xoa-san-pham');
    buttonsXoa.forEach(button => {
        button.addEventListener('click', function() {
            if (!confirm('Bạn có chắc muốn xóa sản phẩm này khỏi giỏ hàng?')) {
                return;
            }
            
            const maSanPham = this.getAttribute('data-ma-san-pham');
            
            fetch('/gio-hang/xoa', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    maSanPham: maSanPham
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Xóa element khỏi DOM
                    const cartItem = document.querySelector(`.cart-item[data-ma-san-pham="${maSanPham}"]`);
                    if (cartItem) {
                        cartItem.remove();
                    }
                    
                    // Reload trang nếu giỏ hàng trống
                    const remainingItems = document.querySelectorAll('.cart-item');
                    if (remainingItems.length === 0) {
                        location.reload();
                    } else {
                        // Cập nhật tổng tiền
                        location.reload();
                    }
                } else {
                    alert(data.message || 'Có lỗi xảy ra');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Có lỗi xảy ra khi xóa sản phẩm');
            });
        });
    });
});

// Hàm cập nhật số lượng
function updateSoLuong(maSanPham, soLuong) {
    fetch('/gio-hang/cap-nhat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            maSanPham: maSanPham,
            soLuong: soLuong
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Cập nhật thành tiền của item
            const cartItem = document.querySelector(`.cart-item[data-ma-san-pham="${maSanPham}"]`);
            if (cartItem) {
                const thanhTienElement = cartItem.querySelector('.thanh-tien-item');
                if (thanhTienElement) {
                    thanhTienElement.textContent = new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND'
                    }).format(data.thanhTien);
                }
            }
            
            // Cập nhật tổng tiền
            if (data.tongTien !== undefined) {
                const tamTinh = document.getElementById('tam-tinh');
                const tongCong = document.getElementById('tong-cong');
                if (tamTinh) {
                    tamTinh.textContent = new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND'
                    }).format(data.tongTien);
                }
                if (tongCong) {
                    tongCong.textContent = new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND'
                    }).format(data.tongTien);
                }
            }
        } else {
            alert(data.message || 'Có lỗi xảy ra');
            location.reload();
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Có lỗi xảy ra khi cập nhật số lượng');
        location.reload();
    });
}

// Cập nhật badge giỏ hàng
function updateCartBadge(soLuong) {
    const badge = document.getElementById('cart-badge');
    if (badge) {
        badge.textContent = soLuong || 0;
        // Luôn hiển thị badge, nếu = 0 thì hiển thị "0"
        badge.style.display = 'inline-block';
    }
}

// Hiển thị thông báo
function showNotification(message, type = 'success') {
    // Tạo alert element
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show position-fixed`;
    alertDiv.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    alertDiv.innerHTML = `
        <i class="bi bi-${type === 'success' ? 'check-circle' : 'exclamation-triangle'}"></i> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Tự động xóa sau 3 giây
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

