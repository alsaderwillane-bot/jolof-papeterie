const Blog = require('../models/Blog');

exports.getPosts = async (req, res, next) => {
  try {
    const { category, page = 1, limit = 6 } = req.query;
    const query = { isPublished: true };
    if (category) query.category = category;
    const skip = (page - 1) * limit;
    const total = await Blog.countDocuments(query);
    const posts = await Blog.find(query).sort({ publishedAt: -1 }).skip(skip).limit(Number(limit))
      .select('-content').populate('author', 'name');
    res.json({ success: true, total, pages: Math.ceil(total / limit), data: posts });
  } catch (err) { next(err); }
};

exports.getPost = async (req, res, next) => {
  try {
    const post = await Blog.findOne({ slug: req.params.slug, isPublished: true }).populate('author', 'name');
    if (!post) return res.status(404).json({ success: false, message: 'Article introuvable.' });
    await Blog.findByIdAndUpdate(post._id, { $inc: { views: 1 } });
    res.json({ success: true, data: post });
  } catch (err) { next(err); }
};

exports.createPost = async (req, res, next) => {
  try {
    req.body.author = req.user._id;
    req.body.authorName = req.user.name;
    if (req.file) req.body.image = `/uploads/${req.file.filename}`;
    const post = await Blog.create(req.body);
    res.status(201).json({ success: true, data: post });
  } catch (err) { next(err); }
};

exports.updatePost = async (req, res, next) => {
  try {
    if (req.file) req.body.image = `/uploads/${req.file.filename}`;
    const post = await Blog.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!post) return res.status(404).json({ success: false, message: 'Article introuvable.' });
    res.json({ success: true, data: post });
  } catch (err) { next(err); }
};

exports.deletePost = async (req, res, next) => {
  try {
    await Blog.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Article supprimé.' });
  } catch (err) { next(err); }
};
