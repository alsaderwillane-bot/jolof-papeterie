const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const { protect, authorize } = require('../middlewares/auth');
const upload = require('../middlewares/upload');
const convertToWebp = require('../middlewares/convertToWebp');

router.get('/', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).populate('brand', 'name logo').sort({ order: 1, name: 1 });
    res.json({ success: true, data: categories });
  } catch (err) { next(err); }
});

router.post('/', protect, authorize('admin', 'superadmin'), upload.single('image'), convertToWebp, async (req, res, next) => {
  try {
    if (req.file) req.body.image = `/uploads/${req.file.filename}`;
    if (!req.body.parent || req.body.parent === '') req.body.parent = null;
    if (!req.body.brand  || req.body.brand  === '') req.body.brand  = null;
    const category = await Category.create(req.body);
    res.status(201).json({ success: true, data: category });
  } catch (err) { next(err); }
});

router.put('/:id', protect, authorize('admin', 'superadmin'), upload.single('image'), convertToWebp, async (req, res, next) => {
  try {
    if (req.file) req.body.image = `/uploads/${req.file.filename}`;
    if (!req.body.parent || req.body.parent === '') req.body.parent = null;
    if (!req.body.brand  || req.body.brand  === '') req.body.brand  = null;
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: category });
  } catch (err) { next(err); }
});

router.delete('/:id', protect, authorize('admin', 'superadmin'), async (req, res, next) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Catégorie supprimée.' });
  } catch (err) { next(err); }
});

module.exports = router;
