const express = require('express');
const router = express.Router();
const Brand = require('../models/Brand');
const { protect, authorize } = require('../middlewares/auth');
const upload = require('../middlewares/upload');
const convertToWebp = require('../middlewares/convertToWebp');

router.get('/', async (req, res, next) => {
  try {
    const brands = await Brand.find({ isActive: true }).sort({ order: 1, name: 1 });
    res.json({ success: true, data: brands });
  } catch (err) { next(err); }
});

router.post('/', protect, authorize('admin', 'superadmin'), upload.single('logo'), convertToWebp, async (req, res, next) => {
  try {
    if (req.file) req.body.logo = `/uploads/${req.file.filename}`;
    const brand = await Brand.create(req.body);
    res.status(201).json({ success: true, data: brand });
  } catch (err) { next(err); }
});

router.put('/:id', protect, authorize('admin', 'superadmin'), upload.single('logo'), convertToWebp, async (req, res, next) => {
  try {
    if (req.file) req.body.logo = `/uploads/${req.file.filename}`;
    const brand = await Brand.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: brand });
  } catch (err) { next(err); }
});

router.delete('/:id', protect, authorize('admin', 'superadmin'), async (req, res, next) => {
  try {
    await Brand.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Marque supprimée.' });
  } catch (err) { next(err); }
});

module.exports = router;
