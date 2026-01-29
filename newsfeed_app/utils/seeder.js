const { Post, Category, User, Subscriber, Setting, Comment } = require('../models/association');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');

// Hàm hỗ trợ tạo Slug từ Tiêu đề tiếng Việt (Không cần cài thư viện)
const slugify = (str) => {
    str = str.toLowerCase();
    str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
    str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
    str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
    str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
    str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
    str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
    str = str.replace(/đ/g, "d");
    str = str.replace(/\s+/g, "-"); // Đổi khoảng trắng thành gạch ngang
    str = str.replace(/[^\w\-]+/g, ""); // Bỏ ký tự đặc biệt
    return str;
};

// Hàm tạo nội dung giả (HTML) nhìn cho "nguy hiểm"
const generateContent = (title) => {
    return `
        <p class="lead fw-bold"><strong>(Dân trí) - ${title} đang là chủ đề nóng hổi được cộng đồng mạng quan tâm trong suốt 24h qua. Các chuyên gia nhận định đây là bước ngoặt quan trọng.</strong></p>
        
        <p>Theo thông tin mới nhất chúng tôi vừa nhận được, sự kiện này đã thu hút hàng triệu lượt theo dõi. Không chỉ dừng lại ở quy mô trong nước, sức ảnh hưởng của nó đã lan rộng ra quốc tế.</p>
        
        <h3>Tại sao vấn đề này lại quan trọng?</h3>
        <p>Trao đổi với phóng viên, ông Nguyễn Văn A - một chuyên gia đầu ngành cho biết: <em>"Tôi chưa từng thấy sự việc nào có tốc độ lan truyền nhanh như vậy. Nó cho thấy sự quan tâm của công chúng đang thay đổi rõ rệt."</em></p>
        
        <figure class="figure w-100 text-center">
            <img src="https://picsum.photos/800/400?random=${Math.floor(Math.random() * 1000)}" class="figure-img img-fluid rounded" alt="Ảnh minh họa">
            <figcaption class="figure-caption">Hình ảnh minh họa cho sự kiện này.</figcaption>
        </figure>

        <p>Bên cạnh những ý kiến ủng hộ, cũng có không ít quan điểm trái chiều. Tuy nhiên, không thể phủ nhận rằng <strong>${title}</strong> đã tạo nên một làn sóng thảo luận sôi nổi trên các diễn đàn lớn như Facebook, Twitter và Reddit.</p>
        
        <h3>Dự báo trong thời gian tới</h3>
        <ul class="list-group list-group-flush mb-3">
            <li class="list-group-item"><i class="fas fa-check text-success me-2"></i> Xu hướng này sẽ tiếp tục tăng trưởng mạnh.</li>
            <li class="list-group-item"><i class="fas fa-check text-success me-2"></i> Các nhà đầu tư đang đổ dồn sự chú ý vào đây.</li>
            <li class="list-group-item"><i class="fas fa-check text-success me-2"></i> Người dùng sẽ được hưởng lợi trực tiếp từ những thay đổi này.</li>
        </ul>

        <p>Chúng tôi sẽ tiếp tục cập nhật những thông tin mới nhất về sự việc này. Mời quý độc giả chú ý theo dõi.</p>
        <p class="text-end fst-italic">Theo <strong>NewsFeed.js</strong></p>
    `;
};

const seedDatabase = async () => {
    try {
        // 1. KIỂM TRA DỮ LIỆU
        const userCount = await User.count();
        if (userCount > 0) {
            console.log('✅ Dữ liệu đã tồn tại, bỏ qua bước tạo mẫu.');
            return;
        }

        console.log('⚡ Chưa có dữ liệu, đang tiến hành tạo mẫu...');

        const hashedPassword = await bcrypt.hash('123456', 10);

        // 2. TẠO USER (Tên thật hơn)
        const admin = await User.create({ username: 'Admin Tuấn Kiệt', email: 'admin@gmail.com', password: hashedPassword, role: 'admin' });
        const editor = await User.create({ username: 'Biên Tập Viên Hương', email: 'editor@gmail.com', password: hashedPassword, role: 'editor' });
        const user1 = await User.create({ username: 'Độc giả Minh', email: 'user1@gmail.com', password: hashedPassword, role: 'user' });

        // 3. TẠO DANH MỤC & DATA BÀI VIẾT THẬT
        // Chúng ta định nghĩa sẵn dữ liệu "cứng" nhưng nhìn rất thật
        const categoriesData = [
            { 
                name: 'Công Nghệ', 
                slug: 'cong-nghe',
                articles: [
                    "Apple chính thức ra mắt iPhone 16 với thiết kế đột phá",
                    "ChatGPT-5 sắp ra mắt: AI sẽ thay thế lập trình viên?",
                    "Elon Musk tuyên bố sao Hỏa sẽ có thành phố đầu tiên vào năm 2050",
                    "Review MacBook Air M3: Chiếc laptop hoàn hảo cho sinh viên",
                    "Google cập nhật thuật toán mới, hàng loạt website mất top",
                    "Nvidia vượt mặt Apple trở thành công ty giá trị nhất thế giới"
                ]
            },
            { 
                name: 'Bóng Đá', 
                slug: 'bong-da',
                articles: [
                    "Kết quả Ngoại hạng Anh: MU thắng kịch tính phút bù giờ",
                    "Messi lập siêu phẩm sút phạt giúp Inter Miami vô địch",
                    "Đội tuyển Việt Nam chốt danh sách cầu thủ dự vòng loại World Cup",
                    "Ronaldo lập kỷ lục ghi bàn mới tại Saudi Pro League",
                    "HLV Troussier chia sẻ về triết lý bóng đá kiểm soát bóng"
                ]
            },
            { 
                name: 'Kinh Tế', 
                slug: 'kinh-te',
                articles: [
                    "Giá vàng hôm nay tăng phi mã, vượt mốc 80 triệu đồng",
                    "Chứng khoán Việt Nam: VN-Index hồi phục mạnh mẽ phiên cuối tuần",
                    "Lãi suất ngân hàng giảm sâu, người dân đổ tiền vào bất động sản",
                    "Startup công nghệ Việt gọi vốn thành công 10 triệu USD",
                    "Xuất khẩu gạo Việt Nam lập kỷ lục mới trong năm 2024"
                ]
            },
            { 
                name: 'Du Lịch', 
                slug: 'du-lich',
                articles: [
                    "Khám phá hang Sơn Đoòng - Kỳ quan thiên nhiên thế giới tại Quảng Bình",
                    "5 địa điểm check-in không thể bỏ qua khi đến Đà Lạt mùa này",
                    "Du lịch Thái Lan: Kinh nghiệm ăn chơi từ A đến Z giá rẻ",
                    "Phú Quốc lọt top hòn đảo đẹp nhất châu Á do tạp chí Mỹ bình chọn",
                    "Ẩm thực đường phố Hà Nội khiến du khách quốc tế mê mẩn"
                ]
            }
        ];

        // 4. CHẠY VÒNG LẶP ĐỂ TẠO CATEGORY VÀ POST
        const postsData = [];

        for (const catData of categoriesData) {
            // Tạo Category
            const category = await Category.create({ name: catData.name, slug: catData.slug });
            
            // Tạo bài viết cho category này
            for (const title of catData.articles) {
                const randomUser = Math.random() > 0.5 ? admin : editor;
                
                // Random ngày tạo trong khoảng 10 ngày gần đây (để nhìn timeline cho đẹp)
                const randomDays = Math.floor(Math.random() * 10); 
                const createdDate = new Date();
                createdDate.setDate(createdDate.getDate() - randomDays);

                postsData.push({
                    title: title,
                    slug: slugify(title), // Tự động tạo slug chuẩn SEO
                    content: generateContent(title), // Nội dung HTML dài
                    image_url: `https://picsum.photos/seed/${slugify(title)}/800/600`, // Ảnh random nhưng cố định theo title
                    status: 'published',
                    categoryId: category.id,
                    userId: randomUser.id,
                    views: Math.floor(Math.random() * 5000) + 100, // Random view từ 100 - 5000
                    createdAt: createdDate,
                    updatedAt: createdDate
                });
            }
        }

        // Insert tất cả bài viết vào DB
        await Post.bulkCreate(postsData);

        // 5. TẠO COMMENT MẪU (Cho bài viết có ID = 1)
        // Lưu ý: Sau khi bulkCreate, ID có thể không bắt đầu từ 1 nếu DB chưa reset ID, 
        // nhưng nếu dùng seed này sau khi force:true thì ID đầu tiên sẽ là 1.
        const post1 = await Post.findOne(); // Lấy đại bài đầu tiên
        if (post1) {
            await Comment.create({ content: "Bài viết rất hay và bổ ích!", postId: post1.id, userId: user1.id });
            await Comment.create({ content: "Cảm ơn tác giả đã chia sẻ.", postId: post1.id, userId: editor.id });
            await Comment.create({ content: "Hóng bài viết tiếp theo ạ.", postId: post1.id, userId: user1.id });
        }

        // 6. TẠO SETTINGS
        const defaultSettings = [
            { key: 'site_name', value: 'NEWSFEED.JS' },
            { key: 'site_desc', value: 'Trang tin tức công nghệ và đời sống cập nhật liên tục 24/7.' },
            { key: 'contact_address', value: 'Tòa nhà Bitexco, Quận 1, TP.HCM' },
            { key: 'contact_phone', value: '(+84) 909 888 999' },
            { key: 'contact_email', value: 'lienhe@newsfeed.vn' },
            { key: 'facebook', value: 'https://facebook.com' },
            { key: 'youtube', value: 'https://youtube.com' },
            { key: 'twitter', value: '#' },
            { key: 'tiktok', value: '#' }
        ];

        for (let item of defaultSettings) {
             await Setting.create({ key: item.key, value: item.value });
        }

        console.log('✅ Đã tạo xong dữ liệu mẫu (Rất xịn)!');

    } catch (error) {
        console.error('❌ Lỗi khi tạo dữ liệu mẫu:', error);
    }
};

module.exports = seedDatabase;