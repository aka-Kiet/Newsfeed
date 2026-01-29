// models/association.js

// 1. Import các Model đơn lẻ
const User = require('./User');
const Post = require('./Post');
const Category = require('./Category');
const Comment = require('./Comment');
const Subscriber = require('./Subscriber');
const Setting = require('./Setting');

// 2. Định nghĩa quan hệ (Associations)

// --- QUAN HỆ: DANH MỤC <-> BÀI VIẾT ---
// Một Danh mục có nhiều Bài viết
Category.hasMany(Post, { 
    foreignKey: 'categoryId', 
    as: 'posts' // Alias để sau này gọi: category.posts
});
// Một Bài viết thuộc về một Danh mục
Post.belongsTo(Category, { 
    foreignKey: 'categoryId', 
    as: 'category' 
});

// --- QUAN HỆ: NGƯỜI DÙNG <-> BÀI VIẾT ---
// Một User viết nhiều Bài
User.hasMany(Post, { 
    foreignKey: 'userId', 
    as: 'posts' 
});
// Bài viết thuộc về User
Post.belongsTo(User, { 
    foreignKey: 'userId', 
    as: 'author' // Đặt tên là author cho dễ hiểu (post.author)
});

// --- QUAN HỆ: BÀI VIẾT <-> BÌNH LUẬN ---
// Một Bài có nhiều Comment
Post.hasMany(Comment, { as: 'comments', foreignKey: 'postId', onDelete: 'CASCADE' });
Comment.belongsTo(Post, { as: 'post', foreignKey: 'postId' });

// --- QUAN HỆ: NGƯỜI DÙNG <-> BÌNH LUẬN (Nâng cao: Nếu user đăng nhập mới được cmt) ---
// Một User có nhiều Comment
User.hasMany(Comment, { as: 'comments', foreignKey: 'userId' });
Comment.belongsTo(User, { as: 'user', foreignKey: 'userId' });



// 3. Xuất các Model đã liên kết ra để sử dụng ở nơi khác
module.exports = {
    User,
    Post,
    Category,
    Comment,
    Subscriber,
    Setting
};