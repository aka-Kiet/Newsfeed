// models/Subscriber.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Subscriber = sequelize.define('Subscriber', {
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true, // Không cho phép trùng email
        validate: {
            isEmail: true, // Bắt buộc phải đúng định dạng email
            notEmpty: true
        }
    }
});

module.exports = Subscriber;