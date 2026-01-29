const { Post, Category, User, Subscriber, Setting, Comment } = require('../models/association');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');
const { Op } = require('sequelize');

// Hàm hiển thị trang chủ (Lấy dữ liệu thật)
exports.getHomePage = async (req, res) => {
    try {
        // --- PHẦN 1: LẤY 11 BÀI ĐẦU TIÊN (Cho Hero & Sidebar) ---
        // Phần này giữ nguyên, không ảnh hưởng bởi phân trang
        const topPosts = await Post.findAll({
            where: { status: 'published' },
            include: [
                { model: Category, as: 'category', attributes: ['name', 'slug'] },
                { model: User, as: 'author', attributes: ['username'] }
            ],
            order: [['createdAt', 'DESC']],
            limit: 11 // Lấy 1 Hero + 10 Sub
        });

        // Chia dữ liệu cho Hero và Sidebar
        const heroPost = topPosts[0];
        const subHeroPosts = topPosts.slice(1, 11);

        // --- PHẦN 2: LẤY DANH SÁCH DƯỚI (CÓ PHÂN TRANG) ---
        const page = parseInt(req.query.page) || 1; // Trang hiện tại
        const limit = 5; // Số bài hiển thị mỗi trang ở mục "Dòng sự kiện"
        
        // Offset: Bỏ qua 11 bài đầu + các bài của trang trước
        const offset = 11 + ((page - 1) * limit);

        // Đếm tổng số bài viết (trừ đi 11 bài đầu) để tính số trang
        const totalPostsCount = await Post.count({ where: { status: 'published' } });
        const totalListPosts = totalPostsCount - 11; // Số bài còn lại cho phần List
        const totalPages = Math.ceil(totalListPosts / limit);

        // Nếu hết bài thì trả về mảng rỗng (tránh lỗi offset âm)
        let listPosts = [];
        if (totalListPosts > 0) {
            listPosts = await Post.findAll({
                where: { status: 'published' },
                include: [
                    { model: Category, as: 'category', attributes: ['name', 'slug'] },
                    { model: User, as: 'author', attributes: ['username'] }
                ],
                order: [['createdAt', 'DESC']],
                limit: limit,
                offset: offset
            });
        }

        // Render ra View
        res.render('index', { 
            heroPost, 
            subHeroPosts, 
            listPosts,
            currentPage: page,  // Gửi số trang sang View
            totalPages: totalPages > 0 ? totalPages : 1 
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi Server');
    }
};

exports.getPostDetail = async (req, res) => {
    try {
        const slug = req.params.slug;

        // 1. Tìm bài viết + KÈM THEO COMMENT
        const post = await Post.findOne({
            where: { slug: slug },
            include: [
                { model: Category, as: 'category', attributes: ['name', 'slug'] },
                { model: User, as: 'author', attributes: ['username'] },
                // --- LẤY BÌNH LUẬN VÀ THÔNG TIN NGƯỜI BÌNH LUẬN ---
                { 
                    model: Comment, 
                    as: 'comments',
                    include: [{ model: User, as: 'user', attributes: ['username', 'id'] }],
                    order: [['createdAt', 'DESC']] // Bình luận mới nhất lên đầu
                }
            ]
        });

        if (!post) return res.status(404).send('Bài viết không tồn tại!');

        await post.increment('views');

        // 2. Sidebar (Giữ nguyên)
        const sidebarPosts = await Post.findAll({
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        // 3. Tin liên quan (Giữ nguyên code đã sửa)
        const { Op } = require('sequelize');
        const relatedPosts = await Post.findAll({
            where: { 
                id: { [Op.ne]: post.id },
                categoryId: post.categoryId 
            },
            limit: 3,
            order: sequelize.random()
        });

        res.render('detail', { 
            post, 
            sidebarPosts, 
            relatedPosts,
            currentUser: req.session.currentUser || null // Truyền user đang đăng nhập sang view để kiểm tra
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi Server');
    }
};

// --- HÀM MỚI: XỬ LÝ GỬI BÌNH LUẬN ---
// controllers/homeController.js

exports.postComment = async (req, res) => {
    try {
        const postId = req.params.id;
        const { content } = req.body;
        
        // 1. Kiểm tra đăng nhập
        const user = req.session.currentUser; 
        if (!user) {
            return res.send('<script>alert("Bạn cần đăng nhập để bình luận!"); window.location.href = "/login";</script>');
        }

        // 2. Kiểm tra nội dung rỗng
        if (!content || content.trim() === "") {
            return res.send('<script>alert("Nội dung không được để trống!"); window.history.back();</script>');
        }

        // 3. Tìm bài viết để lấy SLUG (Bước quan trọng bị thiếu)
        const post = await Post.findByPk(postId);
        if (!post) {
            return res.status(404).send('Bài viết không tồn tại!');
        }

        // 4. Lưu bình luận
        await Comment.create({
            content: content,
            postId: postId,
            userId: user.id
        });
        
        // 5. Chuyển hướng dựa trên SLUG (Thay vì ID)
        // Ví dụ: /post/bi-quyet-hoc-lap-trinh
        res.redirect('/post/' + post.slug);

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi gửi bình luận');
    }
};

// Lọc bài viết theo danh mục (Slug)
exports.getPostsByCategory = async (req, res) => {
    try {
        const categorySlug = req.params.slug; // Lấy slug từ URL
        
        // 1. Cấu hình phân trang
        const page = parseInt(req.query.page) || 1; // Trang hiện tại (mặc định là 1)
        const limit = 5; // Số bài viết mỗi trang
        const offset = (page - 1) * limit;

        // 2. Tìm danh mục dựa trên slug
        const category = await Category.findOne({ where: { slug: categorySlug } });

        if (!category) {
            return res.status(404).send('Danh mục không tồn tại');
        }

        // 3. Lấy bài viết có Phân trang (findAndCountAll)
        const { count, rows: posts } = await Post.findAndCountAll({
            where: { 
                categoryId: category.id,
                // status: 'published' // Bỏ comment nếu bạn có lọc bài đã đăng
            },
            include: [
                { model: User, as: 'author', attributes: ['username'] }
            ],
            order: [['createdAt', 'DESC']],
            limit: limit,
            offset: offset
        });

        // 4. Tính tổng số trang
        const totalPages = Math.ceil(count / limit);

        // 5. Render View
        res.render('category', { // Tên file view của bạn (ví dụ: category.ejs)
            category,
            posts,
            currentPage: page,
            totalPages: totalPages
        });

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi server');
    }
};

// Hàm xử lý tìm kiếm
exports.search = async (req, res) => {
    try {
        const keyword = req.query.keyword;

        if (!keyword) {
            return res.redirect('/');
        }

        // --- NÂNG CẤP LOGIC TÌM KIẾM ---
        
        // 1. Tách từ khóa thành mảng các từ (ví dụ: "test 1" -> ["test", "1"])
        // .trim() để xóa khoảng trắng thừa đầu đuôi
        // .split(/\s+/) để cắt theo khoảng trắng (kể cả nhiều dấu cách)
        const words = keyword.trim().split(/\s+/);

        // 2. Tạo điều kiện: Tiêu đề phải chứa TẤT CẢ các từ đó (AND)
        // Ví dụ: title LIKE %test% AND title LIKE %1%
        const searchConditions = words.map(word => ({
            title: { [Op.like]: `%${word}%` }
        }));

        const posts = await Post.findAll({
            where: {
                [Op.and]: searchConditions, // Dùng Op.and để bắt buộc có đủ các từ
                status: 'published'
            },
            include: [
                { model: Category, as: 'category', attributes: ['name', 'slug'] },
                { model: User, as: 'author', attributes: ['username'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        
        // -------------------------------

        res.render('search', { posts, keyword });

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi Server');
    }
};

// Xử lý đăng ký nhận tin
exports.subscribe = async (req, res) => {
    try {
        const email = req.body.email;

        if (!email) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập email!' });
        }

        // Tạo mới (Nếu trùng email thì nó sẽ nhảy vào catch lỗi)
        await Subscriber.create({ email: email });

        return res.json({ success: true, message: 'Đăng ký thành công! Cảm ơn bạn.' });

    } catch (error) {
        // Lỗi trùng email (SequelizeUniqueConstraintError)
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.json({ success: false, message: 'Email này đã được đăng ký rồi!' });
        }
        
        console.error(error);
        return res.status(500).json({ success: false, message: 'Lỗi hệ thống, thử lại sau.' });
    }
};

// Hàm tạo dữ liệu mẫu (Chạy 1 lần để có data)
exports.seedData = async (req, res) => {
    try {
        // force: true nghĩa là XÓA SẠCH BẢNG CŨ
        await sequelize.sync({ force: true }); 

        // Gọi lại hàm tạo dữ liệu bên utils (đỡ phải viết lại code)
        const seedDatabase = require('../utils/seeder');
        
        // Vì hàm seedDatabase có check "if userCount > 0", mà ở trên mình vừa xóa sạch rồi
        // nên gọi nó sẽ tạo lại mới tinh.
        await seedDatabase();

        res.send('<h1>Đã Reset toàn bộ Database và tạo dữ liệu mới thành công!</h1><a href="/">Về trang chủ</a>');
    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi khi reset database');
    }
}