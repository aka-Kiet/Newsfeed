// middleware/authMiddleware.js

// 1. Chốt chặn 1: Đã đăng nhập chưa?
exports.requireLogin = (req, res, next) => {
    if (req.session && req.session.currentUser) {
        return next();
    } else {
        return res.redirect('/login');
    }
};

// 2. Chốt chặn 2: Có phải Admin không? (MỚI THÊM)
exports.requireAdmin = (req, res, next) => {
    // Lấy user từ session ra
    const user = req.session.currentUser;

    // Kiểm tra xem role có phải là 'admin' hoặc 'editor' không
    // (Tùy bạn: nếu chỉ muốn admin mới được vào thì bỏ 'editor' đi)
    if (user && (user.role === 'admin' || user.role === 'editor')) {
        return next(); // Cho phép đi tiếp
    } else {
        // Nếu là user thường -> Đuổi về trang chủ hoặc báo lỗi
        return res.status(403).send('<h1>403 - Bạn không có quyền truy cập trang này!</h1><a href="/">Về trang chủ</a>');
    }
};