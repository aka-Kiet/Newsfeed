// controllers/categoryController.js
const { Category } = require('../../models/association');

// Hàm tiện ích: Chuyển Tiếng Việt sang Slug (URL)
// Ví dụ: "Xã Hội" -> "xa-hoi"
function toSlug(str) {
    str = str.toLowerCase();
    str = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    str = str.replace(/[đĐ]/g, "d");
    str = str.replace(/([^0-9a-z-\s])/g, "");
    str = str.replace(/(\s+)/g, "-");
    str = str.replace(/^-+|-+$/g, "");
    return str;
}

// 1. Danh sách danh mục
exports.index = async (req, res) => {
    try {
        const categories = await Category.findAll({ order: [['id', 'DESC']] });
        res.render('admin/categories/index', { categories });
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 2. Form Thêm mới
exports.create = (req, res) => {
    res.render('admin/categories/form', { category: null });
};

// 3. Lưu danh mục mới
exports.store = async (req, res) => {
    try {
        const { name } = req.body;
        // Tự động tạo slug từ tên
        const slug = toSlug(name);
        
        await Category.create({ name, slug });
        res.redirect('/admin/categories');
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 4. Form Sửa
exports.edit = async (req, res) => {
    try {
        const category = await Category.findByPk(req.params.id);
        res.render('admin/categories/form', { category });
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 5. Cập nhật
exports.update = async (req, res) => {
    try {
        const { name } = req.body;
        const slug = toSlug(name); // Cập nhật lại slug theo tên mới

        await Category.update({ name, slug }, {
            where: { id: req.params.id }
        });
        res.redirect('/admin/categories');
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 6. Xóa
exports.destroy = async (req, res) => {
    try {
        await Category.destroy({ where: { id: req.params.id } });
        res.redirect('/admin/categories');
    } catch (error) {
        res.status(500).send(error.message);
    }
};