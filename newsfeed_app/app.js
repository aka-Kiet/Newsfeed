// Khai báo các thư viện
const express = require('express'); // Import thư viện Express
const bodyParser = require('body-parser'); // Import thư viện xử lý dữ liệu từ form
const path = require('path'); // Thư viện có sẵn của Node.js để xử lý đường dẫn file
const sequelize = require('./config/database'); // Import kết nối DB vừa tạo
const session = require('express-session');
const { Post, Category, User, Comment, Setting } = require('./models/association');
require('dotenv').config(); // Load biến môi trường



// Khởi tạo ứng dụng Express
const app = express();
const PORT = process.env.PORT || 3000; // Lấy cổng từ .env hoặc mặc định là 3000

// Cấu hình View Engine (EJS)
app.set('view engine', 'ejs'); // Báo cáo Express biết dùng EJS
app.set('views', path.join(__dirname, 'views')); // Chỉ định thư mục chưa file view là 'views'

// CẤU HÌNH SESSION (Thêm đoạn này trước app.use('/', webRoutes))
app.use(session({
    secret: 'secret_key_nay_phai_bao_mat', // Chuỗi bí mật để mã hóa session
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Nếu chạy https thì để true, localhost để false
}));

// MIDDLEWARE CHIA SẺ THÔNG TIN USER CHO VIEW (Để hiện nút "Chào Admin" hoặc "Đăng xuất")
app.use((req, res, next) => {
    // SỬA: Phải là currentUser mới khớp với controller đăng nhập
    res.locals.currentUser = req.session.currentUser || null; 
    
    // Gán thêm biến thông báo (flash message) nếu bạn có dùng
    res.locals.messages = req.session.messages || {};
    delete req.session.messages;
    next();
});

// Cấu hình Middleware
// Dùng body-parser để đọc dữ liệu từ form HTML (Application/x-mm-form-urlencoded)
app.use(bodyParser.urlencoded({ extended: false }));
// Dùng body-parser để đọc dữ liệu dạng JSON (Nếu cần làm API sau này)
app.use(bodyParser.json());
// Cấu hình thư mục public để chứa file tĩnh (css, ảnh, js client)
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json()); // <--- Dòng này để đọc JSON từ fetch
app.use(express.urlencoded({ extended: true })); // Dòng này để đọc form thường

// Hàm khởi động server (Dùng Async/Await để đảm bảo tuần tự )
const startServer = async () => {
    try {
        // Kiểm tra kết nối db
        await sequelize.authenticate();
        console.log('✅ Kết nối Database thành công!');

        // Đồng bộ Model và Database
        // { alter: true } giúp tự động sữa bảng nếu có thay đổi trong code Model
        // Lưu ý: Trong môi trường Production thực tế, hạn chế dùng alter: true
        await sequelize.sync({ force: true });
        console.log('✅ Đã đồng bộ Database!');
        

        // MIDDLEWARE TOÀN CỤC: Lấy danh mục menu cho tất cả các trang
        app.use(async (req, res, next) => {
            try {
                // 1. Lấy Menu Danh mục
                const categoriesMenu = await Category.findAll({ order: [['id', 'ASC']] });
                res.locals.categoriesMenu = categoriesMenu;

                // 2. Lấy TIN NÓNG (5 bài mới nhất)
                const breakingNews = await Post.findAll({
                    limit: 5,
                    order: [['createdAt', 'DESC']],
                    attributes: ['id', 'title', 'slug'] // Chỉ cần lấy id, tiêu đề và slug cho nhẹ
                });
                res.locals.breakingNews = breakingNews;

                // 3. Lấy ngẫu nhiên 8 danh mục để làm Hashtag
                const hotTopics = await Category.findAll({
                    limit: 8,
                    order: sequelize.random() // Random để mỗi lần F5 thấy hashtag khác nhau cho sinh động
                });
                res.locals.hotTopics = hotTopics;

                // 4. ĐỌC NHIỀU NHẤT (TOP VIEWS)
                const topViews = await Post.findAll({
                    where: { status: 'published' }, // Chỉ lấy bài đã đăng
                    limit: 5,                       // Lấy top 5
                    order: [['views', 'DESC']],     // Sắp xếp VIEW từ Cao -> Thấp
                    attributes: ['id', 'title', 'slug', 'views'] // Chỉ lấy thông tin cần thiết
                });
                res.locals.topViews = topViews;
                
                // 5. QUẢNG CÁO NGẪU NHIÊN (SIDEBAR AD)
                const adsList = [
                    {
                        image: 'https://placehold.co/300x600/aa1e24/FFF?text=SALE+50%25&font=roboto',
                        link: '#',
                        title: 'Siêu sale cuối tháng'
                    },
                    {
                        image: 'https://placehold.co/300x600/222/FFF?text=HỌC+CODE&font=roboto',
                        link: 'https://nodejs.org',
                        title: 'Khóa học Node.js Fullstack'
                    },
                    {
                        image: 'https://placehold.co/300x600/0d6efd/FFF?text=DU+LỊCH&font=roboto',
                        link: '#',
                        title: 'Đặt vé máy bay giá rẻ'
                    }
                ];
                
                // Chọn ngẫu nhiên 1 quảng cáo trong danh sách
                const randomAd = adsList[Math.floor(Math.random() * adsList.length)];
                res.locals.sidebarAd = randomAd;

                // 6. MULTIMEDIA (Lấy 4 bài ngẫu nhiên)
                const multimediaPosts = await Post.findAll({
                    limit: 4,
                    order: sequelize.random(), // Random để mỗi lần F5 ra video khác nhau
                    attributes: ['id', 'title', 'slug', 'image_url', 'createdAt']
                });
                res.locals.multimediaPosts = multimediaPosts;

                // 7. WEB SETTINGS
                const settingsData = await Setting.findAll();
        
                // Chuyển đổi từ mảng Array sang Object cho dễ dùng
                // Ví dụ: settings['contact_email'] sẽ ra email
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


        // --- ROUTES ---
        const { requireLogin, requireAdmin } = require('./middleware/authMiddleware');
        const webRoutes = require('./routes/web');
        app.use('/', webRoutes);

        // Lắng nghe cổng kết nối 
        app.listen(PORT, () => {
            console.log(`🚀 Server đang chạy tại: http://localhost:${PORT}`);
        });
        

    } catch (error) {
        // Bắt lỗi nếu quá trình khởi động thất bại
        console.error('❌ Không thể kết nối Database:', error);
    }
}

// Gọi hàm khởi động
startServer();