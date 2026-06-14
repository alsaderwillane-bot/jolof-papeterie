const express = require('express');
const router = express.Router();
const Partner = require('../models/Partner');
const { protect, authorize } = require('../middlewares/auth');
const upload = require('../middlewares/upload');
const convertToWebp = require('../middlewares/convertToWebp');

router.get('/', async (req, res, next) => {
  try {
    const partners = await Partner.find({ isActive: true }).sort({ order: 1, name: 1 });
    res.json({ success: true, data: partners });
  } catch (err) { next(err); }
});

router.post('/', protect, authorize('admin', 'superadmin'), upload.single('logo'), convertToWebp, async (req, res, next) => {
  try {
    if (req.file) req.body.logo = `/uploads/${req.file.filename}`;
    const partner = await Partner.create(req.body);
    res.status(201).json({ success: true, data: partner });
  } catch (err) { next(err); }
});

router.put('/:id', protect, authorize('admin', 'superadmin'), upload.single('logo'), convertToWebp, async (req, res, next) => {
  try {
    if (req.file) req.body.logo = `/uploads/${req.file.filename}`;
    const partner = await Partner.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!partner) return res.status(404).json({ success: false, message: 'Partenaire introuvable.' });
    res.json({ success: true, data: partner });
  } catch (err) { next(err); }
});

router.delete('/:id', protect, authorize('admin', 'superadmin'), async (req, res, next) => {
  try {
    await Partner.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Partenaire supprimé.' });
  } catch (err) { next(err); }
});

module.exports = router;
