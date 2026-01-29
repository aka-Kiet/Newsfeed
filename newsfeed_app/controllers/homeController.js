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
        // Reset DB sạch sẽ (Lưu ý: Thứ tự xóa quan trọng vì ràng buộc khóa ngoại)
        await sequelize.sync({ force: true }); // force: true sẽ DROP bảng cũ tạo lại từ đầu

        // Tạo mật khẩu mã hóa
        const hashedPassword = await bcrypt.hash('123456', 10); // Pass mặc định là 123456

        // Tạo User với pass đã mã hóa
        const user1 = await User.create({ username: 'admin', email: 'admin@gmail.com', password: hashedPassword, role: 'admin' });
        const user2 = await User.create({ username: 'editor', email: 'editor@gmail.com', password: hashedPassword, role: 'editor' });

        // 2. Tạo 4 Danh mục mẫu
        const cat1 = await Category.create({ name: 'Công Nghệ', slug: 'cong-nghe' });
        const cat2 = await Category.create({ name: 'Bóng Đá', slug: 'bong-da' });
        const cat3 = await Category.create({ name: 'Kinh Tế', slug: 'kinh-te' });
        const cat4 = await Category.create({ name: 'Du Lịch', slug: 'du-lich' });
        const cats = [cat1, cat2, cat3, cat4];

        // 3. Tạo 20 Bài viết
        const postsData = [];
        for (let i = 1; i <= 20; i++) {
            // Random Category và User
            const randomCat = cats[Math.floor(Math.random() * cats.length)];
            const randomUser = Math.random() > 0.5 ? user1 : user2;

            postsData.push({
                title: `Bài viết test số ${i}`,
                slug: `bai-viet-test-so-${i}`,
                content: 'Nội dung demo...',
                image_url: `https://picsum.photos/seed/${i}/600/400`,
                status: 'published',
                categoryId: randomCat.id, // Khóa ngoại
                userId: randomUser.id     // Khóa ngoại
            });
        }
        await Post.bulkCreate(postsData, { individualHooks: true });

        const defaultSettings = [
            { key: 'site_name', value: 'NEWSFEED.JS' },
            { key: 'site_desc', value: 'Trang tin tức tổng hợp nhanh chóng, chính xác, đa chiều. Ứng dụng công nghệ Node.js và EJS.' },
            { key: 'contact_address', value: 'Tòa nhà TechNews, Quận 1, TP.HCM' },
            { key: 'contact_phone', value: '(+84) 909 123 456' },
            { key: 'contact_email', value: 'contact@meganews.vn' },
            { key: 'facebook', value: 'https://facebook.com' },
            { key: 'youtube', value: 'https://youtube.com' },
            { key: 'twitter', value: '#' },
            { key: 'tiktok', value: '#' }
        ];
    
        for (let item of defaultSettings) {
            // Tìm xem key đã có chưa, chưa có thì tạo mới
            await Setting.findOrCreate({
                where: { key: item.key },
                defaults: { value: item.value }
            });
        }
        console.log('✅ Web Settings đã sẵn sàng!');
    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi khi tạo dữ liệu mẫu');
    }
}