const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const { protect, authorize } = require('../middlewares/auth');

router.get('/product/:productId', async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.productId, isApproved: true }).sort({ createdAt: -1 });
    res.json({ success: true, data: reviews });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const review = await Review.create(req.body);
    res.status(201).json({ success: true, message: 'Avis soumis. Il sera affiché après validation.', data: review });
  } catch (err) { next(err); }
});

router.get('/', protect, authorize('admin', 'superadmin'), async (req, res, next) => {
  try {
    const reviews = await Review.find().populate('product', 'name').sort({ createdAt: -1 });
    res.json({ success: true, data: reviews });
  } catch (err) { next(err); }
});

router.patch('/:id/approve', protect, authorize('admin', 'superadmin'), async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
    res.json({ success: true, data: review });
  } catch (err) { next(err); }
});

router.delete('/:id', protect, authorize('admin', 'superadmin'), async (req, res, next) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Avis supprimé.' });
  } catch (err) { next(err); }
});

module.exports = router;
