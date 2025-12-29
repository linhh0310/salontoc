// Cập nhật số lượng thông báo chưa đọc
async function capNhatSoLuongThongBao() {
    try {
        const response = await fetch('/thong-bao/api/so-luong-chua-doc');
        const data = await response.json();
        const badge = document.getElementById('notification-badge');
        if (badge) {
            if (data.soLuong > 0) {
                badge.textContent = data.soLuong;
                badge.style.display = 'inline-block';
            } else {
                badge.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Lỗi cập nhật số lượng thông báo:', error);
    }
}

// Load danh sách thông báo vào dropdown
async function loadThongBaoDropdown() {
    try {
        const response = await fetch('/thong-bao/api/moi-nhat');
        const data = await response.json();
        const listContainer = document.getElementById('notification-list');
        
        if (!listContainer) return;
        
        if (data.thongBao && data.thongBao.length > 0) {
            let html = '';
            data.thongBao.forEach(function(tb) {
                const isUnread = !tb.DaDoc;
                const iconClass = tb.LoaiThongBao.startsWith('LichHen') ? 'calendar-check' : 'bag-check';
                const iconColor = tb.LoaiThongBao.startsWith('LichHen') ? 'text-primary' : 'text-warning';
                const timeAgo = getTimeAgo(new Date(tb.NgayTao));
                
                html += `
                    <div class="notification-item-dropdown ${isUnread ? 'unread' : ''}" 
                         onclick="window.location.href='${tb.LienKet || '#'}'; danhDauDaDoc(${tb.MaThongBao})">
                        <div class="d-flex align-items-start gap-2">
                            <div class="notification-icon-small ${iconColor}">
                                <i class="bi bi-${iconClass}"></i>
                            </div>
                            <div class="flex-grow-1">
                                <div class="d-flex justify-content-between align-items-start">
                                    <h6 class="mb-1 ${isUnread ? 'fw-bold' : ''}" style="font-size: 0.9rem;">${tb.TieuDe}</h6>
                                    ${isUnread ? '<span class="badge bg-primary rounded-pill" style="font-size: 0.6rem;">Mới</span>' : ''}
                                </div>
                                <p class="mb-1 text-muted" style="font-size: 0.85rem; line-height: 1.3;">${tb.NoiDung || ''}</p>
                                <small class="text-muted" style="font-size: 0.75rem;">${timeAgo}</small>
                            </div>
                        </div>
                    </div>
                `;
            });
            listContainer.innerHTML = html;
        } else {
            listContainer.innerHTML = `
                <div class="text-center py-4">
                    <i class="bi bi-bell-slash text-muted fs-3"></i>
                    <p class="text-muted mt-2 mb-0" style="font-size: 0.9rem;">Chưa có thông báo nào</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Lỗi load thông báo:', error);
        const listContainer = document.getElementById('notification-list');
        if (listContainer) {
            listContainer.innerHTML = `
                <div class="text-center py-4">
                    <p class="text-danger" style="font-size: 0.9rem;">Lỗi tải thông báo</p>
                </div>
            `;
        }
    }
}

// Tính thời gian đã trôi qua
function getTimeAgo(date) {
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days} ngày trước`;
    if (hours > 0) return `${hours} giờ trước`;
    if (minutes > 0) return `${minutes} phút trước`;
    return 'Vừa xong';
}

// Đánh dấu đã đọc
async function danhDauDaDoc(maThongBao) {
    try {
        await fetch(`/thong-bao/${maThongBao}/danh-dau-da-doc`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        capNhatSoLuongThongBao();
    } catch (error) {
        console.error('Lỗi đánh dấu đã đọc:', error);
    }
}

// Cập nhật khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    capNhatSoLuongThongBao();
    
    // Load thông báo khi mở dropdown
    const dropdown = document.getElementById('notificationDropdown');
    if (dropdown) {
        dropdown.addEventListener('show.bs.dropdown', function() {
            loadThongBaoDropdown();
        });
    }
    
    // Cập nhật mỗi 30 giây
    setInterval(capNhatSoLuongThongBao, 30000);
});

