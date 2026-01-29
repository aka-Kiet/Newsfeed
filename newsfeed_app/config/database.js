// Nạp thư viện từ dotenv để đọc các biến từ file .env
require('dotenv').config();

// Nạp thử viên Sequelize
const { Sequelize } = require('sequelize');

// Khởi tạo một instance kết nối với database
const sequelize = new Sequelize(
    process.env.DB_NAME, // Tên database
    process.env.DB_USER, // Tên user database
    process.env.DB_PASS, // Mật khẩu database
    {
        host: process.env.DB_HOST, // Địa chỉ server (thường là localhost)
        dialect: 'mysql',          // Loại database đang dùng
        logging: false,            // Tắt log câu lệnh SQL ra terminal cho đỡ rối
    }
);

// Xuất bản sequelize ra để các file khác sử dụng
module.exports = sequelize;