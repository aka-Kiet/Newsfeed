// controllers/authController.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// 1. Hiển thị form đăng nhập
exports.getLogin = (req, res) => {
    res.render('auth/login', { error: null });
};

// 2. Xử lý đăng nhập (POST)
exports.postLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Tìm user theo email
        const user = await User.findOne({ where: { email: email } });
        if (!user) {
            return res.render('auth/login', { error: 'Email không tồn tại!' });
        }

        // So sánh mật khẩu nhập vào với mật khẩu mã hóa trong DB
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.render('auth/login', { error: 'Sai mật khẩu!' });
        }

        // Đăng nhập thành công -> Lưu vào Session
        req.session.currentUser = {
            id: user.id,
            username: user.username,
            role: user.role,
            email: user.email
        };
        
        req.session.save(() => {
            res.redirect('/');
        });

    } catch (error) {
        res.status(500).send('Lỗi server');
    }
};

// Hiển thị form Đăng ký
exports.getRegister = (req, res) => {
    // Nếu đã đăng nhập thì không cho vào trang đăng ký
    if (req.session.currentUser) {
        return res.redirect('/');
    }
    
    res.render('auth/register', { error: null });
};

// Xử lý Đăng ký
exports.postRegister = async (req, res) => {
    try {
        const { username, email, password, confirmPassword } = req.body;

        // 1. Validate cơ bản
        if (!username || !email || !password || !confirmPassword) {
            return res.render('auth/register', { error: 'Vui lòng nhập đầy đủ thông tin!' });
        }

        if (password !== confirmPassword) {
            return res.render('auth/register', { error: 'Mật khẩu xác nhận không khớp!' });
        }

        // 2. Kiểm tra Email đã tồn tại chưa
        const userExists = await User.findOne({ where: { email: email } });
        if (userExists) {
            return res.render('auth/register', { error: 'Email này đã được sử dụng!' });
        }

        // 3. Mã hóa mật khẩu
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 4. Tạo User mới (Mặc định role là 'user')
        await User.create({
            username: username,
            email: email,
            password: hashedPassword,
            role: 'user' // <--- Quan trọng: Người dùng thường chỉ là user
        });

        // 5. Thành công -> Chuyển về trang login
        // (Có thể gán thông báo thành công nếu muốn)
        res.redirect('/login?registered=true');

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi Server khi đăng ký');
    }
};

// Đăng xuất
exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
};

// Hiển thị trang hồ sơ
exports.getProfile = async (req, res) => {
    // Lấy user từ session (đã có middleware check login rồi)
    const currentUser = req.session.currentUser;
    
    // Lấy dữ liệu mới nhất từ DB (đề phòng session bị cũ)
    const user = await User.findByPk(currentUser.id);

    res.render('auth/profile', { 
        user, 
        success: req.query.success || null, // Lấy thông báo từ URL nếu có
        error: req.query.error || null 
    });
};


// Cập nhật Thông tin chung (Tên, Email)
exports.updateProfile = async (req, res) => {
    try {
        const { username, email } = req.body;
        const currentUserId = req.session.currentUser.id;

        // Cập nhật DB
        await User.update(
            { username, email },
            { where: { id: currentUserId } }
        );

        // QUAN TRỌNG: Cập nhật lại Session để Header hiển thị tên mới ngay lập tức
        req.session.currentUser.username = username;
        req.session.currentUser.email = email;
        
        // Cần save lại session để chắc chắn
        req.session.save(() => {
            res.redirect('/profile?success=Cập nhật thông tin thành công!');
        });

    } catch (error) {
        console.error(error);
        res.redirect('/profile?error=Lỗi hệ thống!');
    }
};

// Đổi Mật khẩu
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        const userId = req.session.currentUser.id;

        // 1. Tìm user trong DB để lấy mật khẩu cũ ra so sánh
        const user = await User.findByPk(userId);

        // 2. So sánh mật khẩu hiện tại nhập vào với mật khẩu trong DB
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.redirect('/profile?error=Mật khẩu hiện tại không đúng!');
        }

        // 3. Kiểm tra mật khẩu mới và xác nhận có khớp không
        if (newPassword !== confirmPassword) {
            return res.redirect('/profile?error=Mật khẩu xác nhận không khớp!');
        }

        if (newPassword.length < 6) {
            return res.redirect('/profile?error=Mật khẩu mới quá ngắn (tối thiểu 6 ký tự)!');
        }

        // 4. Mã hóa mật khẩu mới
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // 5. Lưu vào DB
        user.password = hashedPassword;
        await user.save();

        res.redirect('/profile?success=Đổi mật khẩu thành công!');

    } catch (error) {
        console.error(error);
        res.redirect('/profile?error=Lỗi khi đổi mật khẩu!');
    }
};