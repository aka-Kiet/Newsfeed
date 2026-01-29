
const { Post, Category, User } = require('../../models/association');
const { Op } = require('sequelize');


// 1. Xem danh sách bài viết (Dashboard)
exports.index = async (req, res) => {
    try {
        // --- 1. XỬ LÝ PHÂN TRANG ---
        let page = parseInt(req.query.page) || 1;
        const limit = 5;
        const offset = (page - 1) * limit;
        
        // --- 2. XỬ LÝ TÌM KIẾM (Đoạn này bị thiếu trước đó) ---
        const keyword = req.query.keyword || '';
        const categoryId = req.query.categoryId || '';

        let whereCondition = {};

        // SỬA ĐOẠN NÀY:
        if (keyword) {
            // Bước 1: Cắt chuỗi "test 1" thành mảng ["test", "1"]
            // .trim() để bỏ khoảng trắng thừa 2 đầu
            // .split(/\s+/) để cắt theo khoảng trắng (kể cả nhiều dấu cách)
            const words = keyword.trim().split(/\s+/);

            // Bước 2: Dùng Op.and để bắt buộc tiêu đề phải chứa TẤT CẢ các từ đó
            // Ví dụ: title LIKE %test% AND title LIKE %1%
            whereCondition[Op.and] = words.map(word => ({
                title: { [Op.like]: `%${word}%` }
            }));
        }

        // Nếu có chọn danh mục
        if (categoryId) {
            whereCondition.categoryId = categoryId;
        }

        // --- 3. TRUY VẤN DATABASE ---
        const { count, rows: posts } = await Post.findAndCountAll({
            where: whereCondition,  // <--- Truyền điều kiện tìm kiếm vào đây
            include: [
                { model: Category, as: 'category', attributes: ['name'] },
                { model: User, as: 'author', attributes: ['username'] }
            ],
            order: [['id', 'DESC']],
            limit: limit,
            offset: offset
        });

        // --- 4. LẤY DỮ LIỆU PHỤ (Dropdown & Thống kê) ---
        const categories = await Category.findAll(); 

        // Thống kê đơn giản
        const totalUsers = await User.count();
        const totalViews = await Post.sum('views') || 0; 
        const totalPages = Math.ceil(count / limit);

        // --- 5. TRẢ VỀ VIEW ---
        res.render('admin/index', { 
            posts, 
            categories,
            currentPage: page, 
            totalPages,
            keyword,                // Truyền lại keyword để hiện trên ô input
            currentCategoryId: categoryId, // Truyền lại danh mục để hiện trên dropdown
            
            // Số liệu thống kê
            statTotalPosts: count,  // Tổng số bài tìm thấy
            statTotalUsers: totalUsers,
            statTotalViews: totalViews
        });

    } catch (error) {
        console.log(error);
        res.status(500).send('Lỗi server');
    }
};

// 2. Hiển thị form thêm mới
exports.create = async (req, res) => {
    const categories = await Category.findAll(); // Lấy tất cả danh mục
    res.render('admin/form', { post: null, categories }); 
};

// 3. Lưu bài viết (Xử lý ảnh upload)
exports.store = async (req, res) => {
    try {
        const { title, content, categoryId } = req.body;
        
        // Kiểm tra xem có file ảnh upload lên không?
        // Nếu có thì lấy đường dẫn, không thì để trống
        const image_url = req.file ? '/uploads/' + req.file.filename : null; 

        await Post.create({ 
            title, 
            content, 
            image_url, 
            categoryId, // Lưu ID danh mục
            userId: 1   // Tạm thời fix cứng là User ID 1 (Admin) vì chưa làm đăng nhập
        });
        
        res.redirect('/admin');
    } catch (error) {
        console.log(error);
        res.status(500).send('Lỗi thêm bài');
    }
};

// 4. Form sửa (Cũng cần lấy danh sách danh mục)
exports.edit = async (req, res) => {
    try {
        const post = await Post.findByPk(req.params.id);
        const categories = await Category.findAll(); // Lấy danh mục để hiển thị dropdown
        
        if (!post) return res.status(404).send('Không tìm thấy');
        
        res.render('admin/form', { post, categories }); 
    } catch (error) {
        res.status(500).send('Lỗi Server');
    }
};

// 5. Cập nhật (Xử lý ảnh mới hoặc giữ ảnh cũ)
exports.update = async (req, res) => {
    try {
        const { title, content, categoryId } = req.body;
        const post = await Post.findByPk(req.params.id);

        // Logic ảnh: Nếu user upload ảnh mới -> dùng ảnh mới. 
        // Nếu không upload -> giữ nguyên ảnh cũ trong DB.
        let image_url = post.image_url; 
        if (req.file) {
            image_url = '/uploads/' + req.file.filename;
        }

        await Post.update(
            { title, content, categoryId, image_url },
            { where: { id: req.params.id } }
        );
        
        res.redirect('/admin');
    } catch (error) {
        res.status(500).send('Lỗi cập nhật');
    }
};

// 6. Xử lý xóa bài viết
exports.delete = async (req, res) => {
    try {
        await Post.destroy({
            where: { id: req.params.id }
        });
        res.redirect('/admin');
    } catch (error) {
        res.status(500).send('Lỗi khi xóa');
    }
};

// 6. Xóa mềm (Code cũ giữ nguyên, nhưng giờ nó sẽ chỉ update cột deletedAt)
exports.delete = async (req, res) => {
    try {
        await Post.destroy({ where: { id: req.params.id } }); // Sequelize tự hiểu là xóa mềm
        res.redirect('/admin');
    } catch (error) {
        res.status(500).send('Lỗi khi xóa');
    }
};

// --- CÁC HÀM MỚI CHO THÙNG RÁC ---

// 7. Xem Thùng rác
exports.trash = async (req, res) => {
    try {
        // Lấy các bài có deletedAt khác null (paranoid: false để hiện bài đã xóa)
        const deletedPosts = await Post.findAll({
            where: { deletedAt: { [Op.not]: null } }, 
            paranoid: false, // Bắt buộc dòng này để tìm được bài đã xóa
            include: [
                { model: Category, as: 'category' },
                { model: User, as: 'author' }
            ],
            order: [['deletedAt', 'DESC']]
        });

        res.render('admin/trash', { posts: deletedPosts });
    } catch (error) {
        res.status(500).send('Lỗi thùng rác: ' + error.message);
    }
};

// 8. Khôi phục bài viết
exports.restore = async (req, res) => {
    try {
        // Hàm .restore() của Sequelize giúp hồi sinh bài viết
        await Post.restore({ where: { id: req.params.id } });
        res.redirect('/admin/trash');
    } catch (error) {
        res.status(500).send('Lỗi khôi phục');
    }
};

// 9. Xóa vĩnh viễn
exports.forceDelete = async (req, res) => {
    try {
        // force: true nghĩa là xóa bay màu khỏi Database luôn
        await Post.destroy({ 
            where: { id: req.params.id },
            force: true 
        });
        res.redirect('/admin/trash');
    } catch (error) {
        res.status(500).send('Lỗi xóa vĩnh viễn');
    }
};