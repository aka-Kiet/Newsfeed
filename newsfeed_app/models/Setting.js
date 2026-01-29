const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Setting = sequelize.define('Setting', {
    key: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true // Mỗi cài đặt chỉ có 1 key duy nhất
    },
    value: {
        type: DataTypes.TEXT, // Dùng TEXT để lưu được nội dung dài (như mô tả)
        allowNull: true
    }
}, {
    timestamps: false // Không cần created_at/updated_at cho bảng này cho nhẹ
});

module.exports = Setting;