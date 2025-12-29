const mysql = require('mysql2/promise');
require('dotenv').config();

// Tạo pool kết nối MySQL
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'quan_ly_salon_toc',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    typeCast: function (field, next) {
        if (field.type === 'VAR_STRING' || field.type === 'STRING' || field.type === 'TEXT') {
            return field.string();
        }
        return next();
    }
});

// Hàm kiểm tra kết nối
async function kiemTraKetNoi() {
    try {
        const connection = await pool.getConnection();
        // Đảm bảo charset UTF-8
        await connection.execute('SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci');
        console.log('✅ Kết nối database thành công!');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Lỗi kết nối database:', error.message);
        return false;
    }
}

// Hàm thực thi query
async function thucThiQuery(sql, params = []) {
    try {
        const connection = await pool.getConnection();
        // Đảm bảo charset UTF-8
        await connection.execute('SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci');
        const [results, fields] = await connection.execute(sql, params);
        connection.release();
        
        // Nếu là INSERT query, trả về object có insertId
        if (sql.trim().toUpperCase().startsWith('INSERT')) {
            // MySQL2 trả về insertId trong object results (không phải mảng)
            // results là một object có insertId và affectedRows
            const insertResult = {
                insertId: results.insertId || null,
                affectedRows: results.affectedRows || 0
            };
            
            // Log để debug
            if (!insertResult.insertId) {
                console.error('⚠️ INSERT query không trả về insertId!');
                console.error('SQL:', sql.substring(0, 100) + '...');
                console.error('Params:', params);
                console.error('Results type:', typeof results);
                console.error('Results:', JSON.stringify(results, null, 2));
            }
            
            return insertResult;
        }
        
        return results;
    } catch (error) {
        console.error('Lỗi thực thi query:', error.message);
        console.error('SQL:', sql.substring(0, 200));
        console.error('Params:', params);
        throw error;
    }
}

module.exports = {
    pool,
    kiemTraKetNoi,
    thucThiQuery
};

