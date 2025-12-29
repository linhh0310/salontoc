const { thucThiQuery } = require('../config/ketNoiDatabase');
const DichVu = require('../models/DichVu');
const SanPham = require('../models/SanPham');

// Xử lý đặt lịch tư vấn (từ form hero section)
async function datLichTuVan(req, res) {
    try {
        const { hoTen, soDienThoai, email, dichVu } = req.body;

        console.log('=== BẮT ĐẦU XỬ LÝ YÊU CẦU TƯ VẤN ===');
        console.log('Dữ liệu nhận được:', { hoTen, soDienThoai, email, dichVu });

        if (!hoTen || !soDienThoai) {
            console.log('❌ Thiếu thông tin: hoTen hoặc soDienThoai');
            req.flash('error', 'Vui lòng nhập đầy đủ họ tên và số điện thoại');
            return res.redirect('/');
        }

        // Kiểm tra số điện thoại đã tồn tại chưa (trong 24h)
        console.log('🔍 Kiểm tra yêu cầu gần đây với số điện thoại:', soDienThoai);
        const [yeuCauGanDay] = await thucThiQuery(`
            SELECT * FROM YeuCauTuVan 
            WHERE SoDienThoai = ? 
            AND NgayTao >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            AND TrangThai != 'Đã hủy'
            ORDER BY NgayTao DESC
            LIMIT 1
        `, [soDienThoai]);

        if (yeuCauGanDay) {
            console.log('⚠️ Đã có yêu cầu trong 24h:', yeuCauGanDay);
            req.flash('error', 'Bạn đã gửi yêu cầu tư vấn trong 24h gần đây. Vui lòng đợi chúng tôi liên hệ!');
            return res.redirect('/');
        }

        // Tạo yêu cầu tư vấn
        console.log('📝 Bắt đầu INSERT vào YeuCauTuVan...');
        const result = await thucThiQuery(`
            INSERT INTO YeuCauTuVan (HoTen, SoDienThoai, Email, TrangThai)
            VALUES (?, ?, ?, 'Chờ xử lý')
        `, [hoTen, soDienThoai, email || null]);

        console.log('✅ Kết quả INSERT:', result);
        console.log('📊 insertId:', result.insertId);
        console.log('📊 affectedRows:', result.affectedRows);

        const maYeuCau = result.insertId;

        if (!maYeuCau) {
            console.error('❌ KHÔNG THỂ LẤY insertId! Kết quả:', JSON.stringify(result, null, 2));
            throw new Error('Không thể tạo yêu cầu tư vấn - insertId không tồn tại');
        }

        console.log('✅ Đã tạo yêu cầu tư vấn với MaYeuCau:', maYeuCau);

        // Lưu các dịch vụ đã chọn
        if (dichVu && Array.isArray(dichVu) && dichVu.length > 0) {
            console.log('📋 Bắt đầu lưu chi tiết dịch vụ, số lượng:', dichVu.length);
            for (const maDichVu of dichVu) {
                if (maDichVu) {
                    try {
                        const maDichVuInt = parseInt(maDichVu);
                        console.log('  → Lưu dịch vụ:', maDichVuInt);
                        await thucThiQuery(`
                            INSERT INTO ChiTietYeuCauTuVan (MaYeuCau, MaDichVu)
                            VALUES (?, ?)
                        `, [maYeuCau, maDichVuInt]);
                        console.log('  ✅ Đã lưu dịch vụ:', maDichVuInt);
                    } catch (err) {
                        console.error('  ❌ Lỗi lưu chi tiết dịch vụ:', err.message);
                        // Không throw error để không làm gián đoạn việc tạo yêu cầu
                    }
                }
            }
        } else {
            console.log('ℹ️ Không có dịch vụ nào được chọn');
        }

        console.log('✅ HOÀN THÀNH - Yêu cầu tư vấn đã được tạo thành công!');
        req.flash('success', 'Cảm ơn bạn đã gửi yêu cầu tư vấn! Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất.');
        res.redirect('/');
    } catch (error) {
        console.error('❌ LỖI ĐẶT LỊCH TƯ VẤN:');
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        console.error('Full error:', error);
        req.flash('error', 'Có lỗi xảy ra khi gửi yêu cầu: ' + error.message);
        res.redirect('/');
    }
}

module.exports = {
    datLichTuVan
};

