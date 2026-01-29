const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Category = sequelize.define('Category', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // Slug là đường dẫn đẹp (VD: "the-thao" thay vì id=1)
    slug: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    }
}, { timestamps: false }); // Danh mục ít khi sửa ngày tháng nên không cần timestamps

module.exports = Category;