const { thucThiQuery } = require('../config/ketNoiDatabase');

async function taoPhieuNhapKho() {
    try {
        console.log('Bắt đầu tạo 10 phiếu nhập kho...');

        // Lấy danh sách nhân viên
        const nhanVien = await thucThiQuery(`
            SELECT nv.MaNhanVien 
            FROM NhanVien nv
            INNER JOIN NguoiDung nd ON nv.MaNguoiDung = nd.MaNguoiDung
            WHERE nd.TrangThai = 1 AND nv.TrangThaiLamViec = 1
            LIMIT 5
        `);

        if (nhanVien.length === 0) {
            console.error('❌ Không tìm thấy nhân viên nào!');
            return;
        }

        // Lấy danh sách sản phẩm
        const sanPham = await thucThiQuery(`
            SELECT MaSanPham, TenSanPham, GiaNhap, GiaBan
            FROM SanPham
            WHERE TrangThai = 1
            LIMIT 20
        `);

        if (sanPham.length === 0) {
            console.error('❌ Không tìm thấy sản phẩm nào!');
            return;
        }

        console.log(`✅ Tìm thấy ${nhanVien.length} nhân viên và ${sanPham.length} sản phẩm`);

        // Tạo 10 phiếu nhập kho
        for (let i = 0; i < 10; i++) {
            // Chọn ngẫu nhiên nhân viên
            const randomNhanVien = nhanVien[Math.floor(Math.random() * nhanVien.length)];
            const maNhanVien = randomNhanVien.MaNhanVien;

            // Ngày nhập rải đều trong 30 ngày gần đây
            const ngayNhap = new Date();
            ngayNhap.setDate(ngayNhap.getDate() - (29 - i * 3)); // Rải đều trong 30 ngày
            ngayNhap.setHours(8 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60), 0, 0);
            const ngayNhapStr = ngayNhap.toISOString().slice(0, 19).replace('T', ' ');

            // Ghi chú
            const ghiChu = `Phiếu nhập kho số ${i + 1} - Nhập hàng định kỳ`;

            // Tạo phiếu nhập kho
            const phieuNhapResult = await thucThiQuery(`
                INSERT INTO NhapKho (MaNhanVien, NgayNhap, GhiChu)
                VALUES (?, ?, ?)
            `, [maNhanVien, ngayNhapStr, ghiChu]);

            const maPhieuNhap = phieuNhapResult.insertId;
            console.log(`✅ Đã tạo phiếu nhập kho #${maPhieuNhap}`);

            // Tạo chi tiết nhập kho (2-5 sản phẩm mỗi phiếu)
            const soSanPham = 2 + Math.floor(Math.random() * 4); // 2-5 sản phẩm
            let tongTien = 0;

            // Chọn ngẫu nhiên sản phẩm (không trùng)
            const selectedSanPham = [];
            const availableSanPham = [...sanPham];
            
            for (let j = 0; j < soSanPham && availableSanPham.length > 0; j++) {
                const randomIndex = Math.floor(Math.random() * availableSanPham.length);
                selectedSanPham.push(availableSanPham.splice(randomIndex, 1)[0]);
            }

            for (const sp of selectedSanPham) {
                const soLuong = 10 + Math.floor(Math.random() * 40); // 10-50 sản phẩm
                // Giá nhập = 70-80% giá bán
                const donGia = Math.round((sp.GiaBan * (0.7 + Math.random() * 0.1)) / 1000) * 1000;
                const thanhTien = soLuong * donGia;
                tongTien += thanhTien;

                await thucThiQuery(`
                    INSERT INTO ChiTietNhapKho (MaPhieuNhap, MaSanPham, SoLuong, DonGia, ThanhTien)
                    VALUES (?, ?, ?, ?, ?)
                `, [maPhieuNhap, sp.MaSanPham, soLuong, donGia, thanhTien]);

                // Cập nhật số lượng tồn kho
                await thucThiQuery(`
                    UPDATE SanPham 
                    SET SoLuongTon = SoLuongTon + ?
                    WHERE MaSanPham = ?
                `, [soLuong, sp.MaSanPham]);

                console.log(`   - Đã thêm ${soLuong} ${sp.TenSanPham} (${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(thanhTien)})`);
            }

            // Cập nhật tổng tiền cho phiếu nhập
            await thucThiQuery(`
                UPDATE NhapKho 
                SET TongTien = ?
                WHERE MaPhieuNhap = ?
            `, [tongTien, maPhieuNhap]);

            console.log(`   💰 Tổng tiền: ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(tongTien)}\n`);
        }

        console.log('✅ Hoàn tất tạo 10 phiếu nhập kho!');

        // Thống kê
        const [tongPhieu] = await thucThiQuery('SELECT COUNT(*) as total FROM NhapKho');
        const [tongTien] = await thucThiQuery('SELECT SUM(TongTien) as total FROM NhapKho');
        console.log(`\n📊 Thống kê:`);
        console.log(`   - Tổng số phiếu nhập: ${tongPhieu.total}`);
        console.log(`   - Tổng giá trị: ${new Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'}).format(tongTien.total || 0)}`);

    } catch (error) {
        console.error('❌ Lỗi tạo phiếu nhập kho:', error);
        throw error;
    }
}

// Chạy script
if (require.main === module) {
    require('dotenv').config();
    taoPhieuNhapKho()
        .then(() => {
            console.log('✅ Script hoàn tất!');
            process.exit(0);
        })
        .catch(error => {
            console.error('❌ Script thất bại:', error);
            process.exit(1);
        });
}

module.exports = { taoPhieuNhapKho };

