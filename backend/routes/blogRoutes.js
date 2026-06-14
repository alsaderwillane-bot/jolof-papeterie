const express = require('express');
const router = express.Router();
const { getPosts, getPost, createPost, updatePost, deletePost } = require('../controllers/blogController');
const { protect, authorize } = require('../middlewares/auth');
const upload = require('../middlewares/upload');
const convertToWebp = require('../middlewares/convertToWebp');

router.get('/', getPosts);
router.get('/:slug', getPost);
router.post('/', protect, authorize('admin', 'superadmin'), upload.single('image'), convertToWebp, createPost);
router.put('/:id', protect, authorize('admin', 'superadmin'), upload.single('image'), convertToWebp, updatePost);
router.delete('/:id', protect, authorize('admin', 'superadmin'), deletePost);

module.exports = router;
