// controllers/categoryController.js
const { Category } = require('../../models/association');

// Hàm tiện ích chuyển tên tiếng Việt thành slug thân thiện với URL
// Xử lý dấu, ký tự đặc biệt, khoảng trắng → dấu gạch ngang
function toSlug(str) {
    str = str.toLowerCase();
    str = str.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // Bỏ dấu
    str = str.replace(/[đĐ]/g, "d");                           // Đặc biệt cho chữ Đ
    str = str.replace(/([^0-9a-z-\s])/g, "");                  // Chỉ giữ chữ cái, số, dấu gạch ngang, khoảng trắng
    str = str.replace(/(\s+)/g, "-");                          // Thay nhiều khoảng trắng bằng 1 dấu gạch
    str = str.replace(/^-+|-+$/g, "");                         // Xóa dấu gạch ở đầu và cuối
    return str;
}

// 1. Hiển thị danh sách tất cả danh mục
// Sắp xếp mới nhất lên đầu để dễ quản lý
exports.index = async (req, res) => {
    try {
        const categories = await Category.findAll({ 
            order: [['id', 'DESC']] 
        });
        res.render('admin/categories/index', { categories });
    } catch (error) {
        // Lỗi server thì trả về thông báo đơn giản (có thể cải thiện logging sau)
        res.status(500).send(error.message);
    }
};

// 2. Hiển thị form thêm danh mục mới
// Không truyền dữ liệu category vì đây là tạo mới
exports.create = (req, res) => {
    res.render('admin/categories/form', { category: null });
};

// 3. Xử lý lưu danh mục mới
// Tự động sinh slug từ tên để dùng trong URL
exports.store = async (req, res) => {
    try {
        const { name } = req.body;
        const slug = toSlug(name); // slug được tạo tự động, đảm bảo unique về mặt URL

        await Category.create({ name, slug });
        res.redirect('/admin/categories');
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 4. Hiển thị form chỉnh sửa danh mục
// Lấy thông tin danh mục theo id để điền sẵn vào form
exports.edit = async (req, res) => {
    try {
        const category = await Category.findByPk(req.params.id);
        
        // Nếu không tìm thấy thì có thể redirect hoặc báo lỗi, tạm để đơn giản
        if (!category) {
            return res.status(404).send('Không tìm thấy danh mục');
        }

        res.render('admin/categories/form', { category });
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 5. Cập nhật thông tin danh mục
// Cập nhật cả tên và slug (đề phòng tên thay đổi thì URL cũng thay đổi cho nhất quán)
exports.update = async (req, res) => {
    try {
        const { name } = req.body;
        const slug = toSlug(name); // Luôn tạo lại slug để đồng bộ với tên mới

        await Category.update({ name, slug }, {
            where: { id: req.params.id }
        });
        
        res.redirect('/admin/categories');
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 6. Xóa danh mục
// Hiện tại xóa cứng, chưa xử lý ràng buộc với bài viết (có thể thêm sau)
exports.destroy = async (req, res) => {
    try {
        await Category.destroy({ where: { id: req.params.id } });
        res.redirect('/admin/categories');
    } catch (error) {
        res.status(500).send(error.message);
    }
};