// controllers/userController.js
const { User } = require('../../models/association');
const bcrypt = require('bcryptjs');

// 1. Danh sách User
exports.index = async (req, res) => {
    try {
        const users = await User.findAll({ 
            attributes: { exclude: ['password'] }, // Không lấy cột password ra cho bảo mật
            order: [['createdAt', 'DESC']] 
        });
        res.render('admin/users/index', { users });
    } catch (error) {
        res.status(500).send('Lỗi server: ' + error.message);
    }
};

// 2. Form Thêm mới
exports.create = (req, res) => {
    res.render('admin/users/form', { user: null });
};

// 3. Lưu User mới
exports.store = async (req, res) => {
    try {
        const { username, email, password, role } = req.body;

        // Kiểm tra xem username đã tồn tại chưa
        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.send('<script>alert("Tên đăng nhập đã tồn tại!"); window.history.back();</script>');
        }

        // Mã hóa mật khẩu
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        await User.create({
            username,
            email,
            password: hashedPassword,
            role: role || 'user'
        });

        res.redirect('/admin/users');
    } catch (error) {
        res.status(500).send('Lỗi: ' + error.message);
    }
};

// 4. Form Sửa
exports.edit = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        res.render('admin/users/form', { user });
    } catch (error) {
        res.status(500).send('Lỗi: ' + error.message);
    }
};

// 5. Cập nhật User
exports.update = async (req, res) => {
    try {
        // --- SỬA DÒNG NÀY (Thêm email vào) ---
        const { username, email, password, role } = req.body; 
        
        const userId = req.params.id;

        const user = await User.findByPk(userId);
        if (!user) return res.status(404).send('User không tồn tại');

        // Tạo object chứa dữ liệu cần update
        // Lúc này biến email đã tồn tại nên code sẽ chạy đúng
        let updateData = { username, email, role };

        // Logic Mật khẩu: Chỉ cập nhật nếu người dùng nhập mật khẩu mới
        if (password && password.trim() !== "") {
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        await user.update(updateData);
        res.redirect('/admin/users');

    } catch (error) {
        res.status(500).send('Lỗi: ' + error.message);
    }
};

// 6. Xóa User
exports.destroy = async (req, res) => {
    try {
        const id = req.params.id;
        
        // Chặn không cho tự xóa chính mình (nếu đang đăng nhập)
        // Giả sử bạn lưu session user trong req.session.userId
        if (req.session.userId && req.session.userId == id) {
             return res.send('<script>alert("Không thể tự xóa tài khoản đang đăng nhập!"); window.history.back();</script>');
        }

        await User.destroy({ where: { id: id } });
        res.redirect('/admin/users');
    } catch (error) {
        res.status(500).send('Lỗi: ' + error.message);
    }
};