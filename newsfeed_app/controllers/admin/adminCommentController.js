const { Comment, Post, User } = require('../../models/association');

exports.index = async (req, res) => {
    try {
        const comments = await Comment.findAll({
            include: [
                { model: User, as: 'user', attributes: ['username'] },
                // --- SỬA DÒNG DƯỚI ĐÂY: Thêm 'slug' vào mảng attributes ---
                { model: Post, as: 'post', attributes: ['title', 'id', 'slug'] } 
            ],
            order: [['createdAt', 'DESC']]
        });

        res.render('admin/comments/index', { comments });
    } catch (error) {
        res.status(500).send('Lỗi server');
    }
};

exports.delete = async (req, res) => {
    try {
        await Comment.destroy({ where: { id: req.params.id } });
        res.redirect('/admin/comments');
    } catch (error) {
        res.status(500).send('Lỗi xóa comment');
    }
};