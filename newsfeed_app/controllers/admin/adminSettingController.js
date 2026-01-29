// controllers/settingController.js
const { Setting } = require('../../models/association');

// 1. Hiển thị trang cấu hình
exports.index = async (req, res) => {
    try {
        const settingsData = await Setting.findAll();
        
        // Biến đổi Array thành Object cho dễ dùng ở View
        // Ví dụ: [{key: 'site_name', value: 'ABC'}] => { site_name: 'ABC' }
        const settings = {};
        settingsData.forEach(item => {
            settings[item.key] = item.value;
        });

        res.render('admin/settings/settings', { settings });

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi Server');
    }
};

// 2. Xử lý cập nhật cấu hình
exports.update = async (req, res) => {
    try {
        const data = req.body; // Dữ liệu form gửi lên: { site_name: '...', contact_email: '...' }

        // Lặp qua từng key gửi lên để lưu vào DB
        for (const [key, value] of Object.entries(data)) {
            // Dùng upsert: Có rồi thì cập nhật, chưa có thì tạo mới
            // where: key là duy nhất
            await Setting.findOne({ where: { key: key } })
                .then(obj => {
                    if(obj) return obj.update({ value: value });
                    return Setting.create({ key: key, value: value });
                });
        }

        // Lưu xong thì load lại trang
        res.redirect('/admin/settings/settings');

    } catch (error) {
        console.error(error);
        res.status(500).send('Lỗi cập nhật');
    }
};