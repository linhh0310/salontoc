// Main JavaScript file for Salon Toc website

// Auto dismiss alerts after 5 seconds
document.addEventListener('DOMContentLoaded', function() {
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(function(alert) {
        setTimeout(function() {
            const bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        }, 5000);
    });

    // Handle all images with data-error-handler attribute
    const images = document.querySelectorAll('img[data-error-handler]');
    images.forEach(function(img) {
        img.addEventListener('error', function() {
            handleImageError(this);
        });
    });

    // Handle filter radio buttons
    const filterRadios = document.querySelectorAll('input[type="radio"][name="maDanhMuc"]');
    filterRadios.forEach(function(radio) {
        radio.addEventListener('change', function() {
            const url = this.getAttribute('data-url');
            if (url) {
                window.location.href = url;
            }
        });
    });

    // Handle sort dropdowns
    const sortDropdowns = document.querySelectorAll('.sort-dropdown');
    sortDropdowns.forEach(function(dropdown) {
        dropdown.addEventListener('change', function() {
            const sortFunction = this.getAttribute('data-sort-function');
            if (sortFunction === 'sortDichVu') {
                sortDichVu(this.value);
            } else if (sortFunction === 'sortSanPham') {
                sortSanPham(this.value);
            }
        });
    });

    // Handle delete forms with confirmation
    const deleteForms = document.querySelectorAll('form[data-confirm-delete]');
    deleteForms.forEach(function(form) {
        form.addEventListener('submit', function(e) {
            const message = this.getAttribute('data-confirm-delete') || 'Bạn có chắc muốn xóa?';
            if (!confirm(message)) {
                e.preventDefault();
                return false;
            }
        });
    });
});

// Handle image error - show fallback icon
function handleImageError(img) {
    img.onerror = null;
    const parent = img.parentElement;
    if (parent) {
        // Remove the broken image
        if (img.parentNode === parent) {
            img.remove();
        }
        
        // Create icon element using DOM methods (CSP safe)
        const icon = document.createElement('i');
        const iconClass = parent.classList.contains('service-image') 
            ? 'bi-scissors' 
            : 'bi-image';
        
        // Add classes using classList (safer than innerHTML)
        icon.classList.add('bi');
        icon.classList.add(iconClass);
        icon.classList.add('fs-1');
        icon.classList.add('text-muted');
        
        // Clear parent using DOM methods
        while (parent.firstChild) {
            parent.removeChild(parent.firstChild);
        }
        parent.appendChild(icon);
    }
}

// Sort functions
function sortDichVu(value) {
    const url = new URL(window.location.href);
    url.searchParams.set('sort', value);
    window.location.href = url.toString();
}

function sortSanPham(value) {
    const url = new URL(window.location.href);
    url.searchParams.set('sort', value);
    window.location.href = url.toString();
}

// Confirm delete actions
function confirmDelete(message) {
    if (message === undefined) {
        message = 'Bạn có chắc chắn muốn xóa?';
    }
    return confirm(message);
}

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
}

// Calculate total in cart
function calculateTotal() {
    let total = 0;
    document.querySelectorAll('.item-total').forEach(function(element) {
        total += parseFloat(element.textContent.replace(/[^\d]/g, ''));
    });
    document.getElementById('cart-total').textContent = formatCurrency(total);
}
