// Khai báo các thư viện cần dùng
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const sequelize = require('./config/database');
const session = require('express-session');
const seedDatabase = require('./utils/seeder');
const { Post, Category, User, Comment, Setting } = require('./models/association');
require('dotenv').config(); // Load biến môi trường từ file .env

// Khởi tạo app Express
const app = express();
const PORT = process.env.PORT || 3000;

// === CẤU HÌNH VIEW ENGINE ===
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// === CẤU HÌNH SESSION ===
app.use(session({
    secret: 'secret_key_nay_phai_bao_mat',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // localhost thì false, production https thì true
}));

// === MIDDLEWARE CHIA SẺ BIẾN CHO VIEW (user, flash message) ===
app.use((req, res, next) => {
    res.locals.currentUser = req.session.currentUser || null;
    res.locals.messages = req.session.messages || {};
    delete req.session.messages;
    next();
});

// === CẤU HÌNH XỬ LÝ DỮ LIỆU FORM & JSON ===
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.json());           // Để đọc JSON từ fetch/axios
app.use(express.urlencoded({ extended: true })); // Để đọc form thông thường

// === PHỤC VỤ FILE TĨNH (css, js, ảnh...) ===
app.use(express.static(path.join(__dirname, 'public')));

// === HÀM KHỞI ĐỘNG SERVER (async để chờ DB) ===
const startServer = async () => {
    try {
        // 1. Kiểm tra kết nối database
        await sequelize.authenticate();
        console.log('✅ Kết nối Database thành công!');

        // 2. Đồng bộ model với database (tự động tạo/sửa bảng)
        // Lưu ý: production không nên dùng alter: true, dùng migration thay thế
        await sequelize.sync({ alter: true });
        console.log('✅ Đã đồng bộ Database!');

        // 3. Chạy seeder (dữ liệu mẫu) nếu cần
        await seedDatabase();

        // === MIDDLEWARE TOÀN CỤC: Chuẩn bị dữ liệu dùng chung cho mọi trang ===
        app.use(async (req, res, next) => {
            try {
                // Lấy danh mục cho menu
                const categoriesMenu = await Category.findAll({ order: [['id', 'ASC']] });
                res.locals.categoriesMenu = categoriesMenu;

                // Tin nóng (5 bài mới nhất)
                const breakingNews = await Post.findAll({
                    limit: 5,
                    order: [['createdAt', 'DESC']],
                    attributes: ['id', 'title', 'slug']
                });
                res.locals.breakingNews = breakingNews;

                // Hashtag ngẫu nhiên (8 danh mục random)
                const hotTopics = await Category.findAll({
                    limit: 8,
                    order: sequelize.random()
                });
                res.locals.hotTopics = hotTopics;

                // Bài đọc nhiều nhất (top 5)
                const topViews = await Post.findAll({
                    where: { status: 'published' },
                    limit: 5,
                    order: [['views', 'DESC']],
                    attributes: ['id', 'title', 'slug', 'views']
                });
                res.locals.topViews = topViews;

                // Quảng cáo sidebar ngẫu nhiên
                const adsList = [
                    { image: 'https://placehold.co/300x600/aa1e24/FFF?text=SALE+50%25&font=roboto', link: '#', title: 'Siêu sale cuối tháng' },
                    { image: 'https://placehold.co/300x600/222/FFF?text=HỌC+CODE&font=roboto', link: 'https://nodejs.org', title: 'Khóa học Node.js Fullstack' },
                    { image: 'https://placehold.co/300x600/0d6efd/FFF?text=DU+LỊCH&font=roboto', link: '#', title: 'Đặt vé máy bay giá rẻ' }
                ];
                const randomAd = adsList[Math.floor(Math.random() * adsList.length)];
                res.locals.sidebarAd = randomAd;

                // Multimedia (4 bài random)
                const multimediaPosts = await Post.findAll({
                    limit: 4,
                    order: sequelize.random(),
                    attributes: ['id', 'title', 'slug', 'image_url', 'createdAt']
                });
                res.locals.multimediaPosts = multimediaPosts;

                // Cài đặt website (từ bảng Setting)
                const settingsData = await Setting.findAll();
                const webSettings = {};
                settingsData.forEach(item => {
                    webSettings[item.key] = item.value;
                });
                res.locals.webSettings = webSettings;

                next();
            } catch (error) {
                console.error('Lỗi Global Middleware:', error);
                next();
            }
        });

        // === ROUTES ===
        const { requireLogin, requireAdmin } = require('./middleware/authMiddleware');
        const webRoutes = require('./routes/web');
        app.use('/', webRoutes);

        // Khởi động server
        app.listen(PORT, () => {
            console.log(`🚀 Server đang chạy tại: http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('❌ Không thể khởi động server:', error);
    }
};

// Chạy hàm khởi động
startServer();