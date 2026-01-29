const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
    username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: { // Lưu password đã mã hóa
        type: DataTypes.STRING,
        allowNull: false
    },
    role: { // 'admin' hoặc 'editor'
        type: DataTypes.STRING,
        defaultValue: 'editor' 
    }
});

module.exports = User;