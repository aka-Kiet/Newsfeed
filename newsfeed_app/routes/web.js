const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const homeController = require('../controllers/homeController');
const adminController = require('../controllers/admin/adminController');
const authController = require('../controllers/authController');
const { requireLogin, requireAdmin } = require('../middleware/authMiddleware');
const adminSettingController = require('../controllers/admin/adminSettingController');
const adminCategoryController = require('../controllers/admin/adminCategoryController');
const adminUserController = require('../controllers/admin/adminUserController');
const adminCommentController = require('../controllers/admin/adminCommentController');


// --- CẤU HÌNH UPLOAD ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/') // Ảnh sẽ lưu vào thư mục public/uploads
    },
    filename: function (req, file, cb) {
        // Đặt tên file = timestamp + đuôi file gốc (tránh trùng tên)
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// --- ROUTE PUBLIC (Ai cũng xem được) ---
router.get('/', homeController.getHomePage);
router.get('/seed', homeController.seedData); // Nhớ chạy lại cái này nha!
router.get('/post/:slug', homeController.getPostDetail);
router.get('/category/:slug', homeController.getPostsByCategory);
router.get('/search', homeController.search);
router.post('/subscribe', homeController.subscribe);
router.post('/post/:id/comment', homeController.postComment);

// --- ROUTE AUTH (Đăng nhập/Xuất) ---
router.get('/login', authController.getLogin);
router.post('/login', authController.postLogin);
router.get('/register', authController.getRegister);
router.post('/register', authController.postRegister);
router.get('/logout', authController.logout);

// --- ROUTE ADMIN (Phải login mới vào được) ---
// Thêm requireLogin vào trước tất cả các hàm adminController
router.get('/admin', requireLogin,requireAdmin, adminController.index);

router.get('/admin/create', requireLogin,requireAdmin, adminController.create);
router.post('/admin/store', requireLogin,requireAdmin, upload.single('image'), adminController.store);

router.get('/admin/edit/:id', requireLogin,requireAdmin, adminController.edit);
router.post('/admin/update/:id', requireLogin,requireAdmin, upload.single('image'), adminController.update);

router.get('/admin/delete/:id', requireLogin,requireAdmin, adminController.delete);

router.get('/admin/settings',requireLogin,requireAdmin, adminSettingController.index);      // Hiển thị form
router.post('/admin/settings/update',requireLogin,requireAdmin, adminSettingController.update); // Xử lý lưu
router.get('/admin/trash', requireLogin, requireAdmin, adminController.trash);

// Route Khôi phục & Xóa vĩnh viễn
router.get('/admin/restore/:id', requireLogin, requireAdmin, adminController.restore);
router.get('/admin/force-delete/:id', requireLogin, requireAdmin, adminController.forceDelete);

// --- QUẢN LÝ DANH MỤC ---
router.get('/admin/categories',requireLogin,requireAdmin, adminCategoryController.index);           // Xem danh sách
router.get('/admin/categories/create',requireLogin,requireAdmin, adminCategoryController.create);   // Form thêm
router.post('/admin/categories/store',requireLogin,requireAdmin, adminCategoryController.store);    // Lưu mới
router.get('/admin/categories/edit/:id',requireLogin,requireAdmin, adminCategoryController.edit);   // Form sửa
router.post('/admin/categories/update/:id',requireLogin,requireAdmin, adminCategoryController.update); // Lưu sửa
router.get('/admin/categories/delete/:id',requireLogin,requireAdmin, adminCategoryController.destroy); // Xóa

// --- QUẢN LÝ USER ---
router.get('/admin/users',requireLogin,requireAdmin, adminUserController.index);
router.get('/admin/users/create',requireLogin,requireAdmin, adminUserController.create);
router.post('/admin/users/store',requireLogin,requireAdmin, adminUserController.store);
router.get('/admin/users/edit/:id',requireLogin,requireAdmin, adminUserController.edit);
router.post('/admin/users/update/:id',requireLogin,requireAdmin, adminUserController.update);
router.get('/admin/users/delete/:id',requireLogin,requireAdmin, adminUserController.destroy);


router.get('/admin/comments',requireLogin,requireAdmin, adminCommentController.index);
router.get('/admin/comments/delete/:id',requireLogin,requireAdmin, adminCommentController.delete);

// --- ROUTES HỒ SƠ CÁ NHÂN (PROFILE) ---
// 1. Xem hồ sơ
router.get('/profile', requireLogin, authController.getProfile);

// 2. Cập nhật thông tin
router.post('/profile/update-info', requireLogin, authController.updateProfile);

// 3. Đổi mật khẩu
router.post('/profile/change-password', requireLogin, authController.changePassword);



module.exports = router;