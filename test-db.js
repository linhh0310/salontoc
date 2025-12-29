// File test kết nối MySQL
// Chạy: node test-db.js

require('dotenv').config();
const mysql = require('mysql2/promise');

async function testConnection() {
    console.log('🔍 Đang kiểm tra kết nối MySQL...\n');
    console.log('Thông tin kết nối:');
    console.log(`  - Host: ${process.env.DB_HOST || 'localhost'}`);
    console.log(`  - User: ${process.env.DB_USER || 'root'}`);
    console.log(`  - Port: ${process.env.DB_PORT || 3306}`);
    console.log(`  - Password: ${process.env.DB_PASSWORD ? '***' : '(trống)'}\n`);

    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            port: parseInt(process.env.DB_PORT) || 3306
        });
        
        console.log('✅ Kết nối MySQL thành công!\n');
        
        // Kiểm tra database có tồn tại không
        const dbName = process.env.DB_NAME || 'quan_ly_salon_toc';
        const [databases] = await connection.execute(`SHOW DATABASES LIKE '${dbName}'`);
        
        if (databases.length > 0) {
            console.log(`✅ Database "${process.env.DB_NAME || 'quan_ly_salon_toc'}" đã tồn tại!`);
        } else {
            console.log(`⚠️  Database "${process.env.DB_NAME || 'quan_ly_salon_toc'}" chưa được tạo.`);
            console.log('   Vui lòng chạy: mysql -u root -p < database/schema.sql');
        }
        
        await connection.end();
        console.log('\n✅ Test hoàn tất!');
    } catch (error) {
        console.error('\n❌ Lỗi kết nối MySQL:', error.message);
        console.log('\n📋 Vui lòng kiểm tra:');
        console.log('1. ✅ MySQL đã được cài đặt và đang chạy');
        console.log('2. ✅ Thông tin trong file .env đúng');
        console.log('3. ✅ Mật khẩu MySQL đúng (nếu có)');
        console.log('4. ✅ Port MySQL đúng (mặc định 3306)');
        console.log('\n💡 Gợi ý:');
        console.log('- Nếu dùng XAMPP, đảm bảo MySQL đã Start');
        console.log('- Thử đăng nhập MySQL: mysql -u root -p');
        console.log('- Kiểm tra file .env có đúng định dạng không');
        process.exit(1);
    }
}

testConnection();

