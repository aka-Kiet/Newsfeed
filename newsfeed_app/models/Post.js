// Import các thành phần cần thiết
const { DataTypes } = require('sequelize'); // Lấy đối tượng DataTypes để định nghĩa kiểu dữ liệu (String, Int ...)
const sequelize = require('../config/database'); // Lấy kết nối DB đã tạo

function slugify(text) {
    return text.toString().toLowerCase()
      .normalize("NFD")                   // Chuẩn hóa chuỗi Unicode để tách dấu
      .replace(/[\u0300-\u036f]/g, "")    // Xóa các dấu tiếng Việt
      .replace(/đ/g, 'd').replace(/Đ/g, 'D') // Xử lý chữ Đ
      .replace(/\s+/g, '-')               // Thay khoảng trắng bằng dấu gạch ngang
      .replace(/[^\w\-]+/g, '')           // Xóa các ký tự đặc biệt (chỉ giữ lại chữ, số và gạch ngang)
      .replace(/\-\-+/g, '-')             // Xóa các dấu gạch ngang kép
      .replace(/^-+/, '')                 // Xóa gạch ngang ở đầu
      .replace(/-+$/, '');                // Xóa gạch ngang ở cuối
  }

// Định nghĩa Model 'Post' (Tương ứng với bảng 'Posts' trong MySQL)
const Post = sequelize.define('Post', {
    
    id: { // Định nghĩa cột 'id' (Sequelize tự động tạo id làm khóa chính, nhưng mình khai báo rõ cũng tốt)
        type: DataTypes.INTEGER, // Kiểu số nguyên
        autoIncrement: true,     // Tự động tăng (1, 2, 3...)
        primaryKey: true         // Là khóa chính
    },
    
    slug: { // URL thân thiện: bai-viet-so-1
        type: DataTypes.STRING,
        unique: true
    },
    
    title: { // Định nghĩa cột 'title' (Tiêu đề bài viết)
        type: DataTypes.STRING,  // Kiểu chuỗi (tương đương VARCHAR 255)
        allowNull: false         // Không được phép để trống
    },
    
    content: { // Định nghĩa cột 'content' (Nội dung bài viết)
        type: DataTypes.TEXT,    // Kiểu văn bản dài (lưu được nhiều chữ hơn STRING)
        allowNull: false         // Không được phép để trống
    },
    
    image_url: { // Định nghĩa cột 'image_url' (Link ảnh bài viết - nếu có)
        type: DataTypes.STRING,  // Kiểu chuỗi
        allowNull: true          // Cho phép để trống (vì có bài viết không có ảnh)
    },

    status: { // 'draft': Nháp, 'published': Đã đăng
        type: DataTypes.STRING,
        defaultValue: 'published' 
    },

    views: { // Đếm lượt xem
        type: DataTypes.INTEGER,
        defaultValue: 0
    }
}, {
    // Các tùy chọn thêm
    timestamps: true, // Tự động tạo 2 cột: createdAt (ngày tạo) và updatedAt (ngày sửa)
    paranoid: true,

    // Sử dụng HOOKS để tự động tạo slug
    hooks: {
        beforeValidate: (post, options) => {
            if (post.title) {
                // Tạo slug từ tiêu đề
                // lower: true -> chuyển thành chữ thường
                // strict: true -> loại bỏ ký tự đặc biệt
                // locale: 'vi' -> hỗ trợ tiếng Việt tốt hơn
                post.slug = slugify(post.title, { lower: true, strict: true, locale: 'vi' });
                
                // (Nâng cao) Để tránh trùng slug tuyệt đối, bạn có thể cộng thêm đoạn mã ngẫu nhiên
                // Ví dụ: post.slug += '-' + Date.now();
            }
        }
    }
});

module.exports = Post;