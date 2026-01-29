const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Comment = sequelize.define('Comment', {
    content: {
        type: DataTypes.TEXT,
        allowNull: false
    }
    // userId và postId sẽ được Sequelize tự tạo khi khai báo quan hệ
});

module.exports = Comment;