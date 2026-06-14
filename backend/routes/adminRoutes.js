const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Contact = require('../models/Contact');
const { protect, authorize } = require('../middlewares/auth');

router.use(protect, authorize('admin', 'superadmin'));

// Tableau de bord - statistiques globales
router.get('/dashboard', async (req, res, next) => {
  try {
    const [
      totalProducts, totalOrders, totalUsers, totalContacts,
      pendingOrders, revenueResult, recentOrders, topProducts
    ] = await Promise.all([
      Product.countDocuments({ isActive: true }),
      Order.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Contact.countDocuments({ status: 'new' }),
      Order.countDocuments({ status: 'pending' }),
      Order.aggregate([
        { $match: { status: { $in: ['confirmed', 'processing', 'shipped', 'delivered'] } } },
        { $group: { _id: null, total: { $sum: '$total' } } }
      ]),
      Order.find().sort({ createdAt: -1 }).limit(5).populate('items.product', 'name'),
      Product.find({ isActive: true }).sort({ sales: -1 }).limit(5).select('name mainImage price sales'),
    ]);
    res.json({
      success: true,
      data: {
        totalProducts, totalOrders, totalUsers, totalContacts,
        pendingOrders,
        revenue: revenueResult[0]?.total || 0,
        recentOrders, topProducts,
      }
    });
  } catch (err) { next(err); }
});

// Gestion utilisateurs
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) { next(err); }
});

// Créer un utilisateur
router.post('/users', async (req, res, next) => {
  try {
    const { name, email, password, phone, role, isActive } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Nom, email et mot de passe requis.' });
    if (password.length < 6) return res.status(400).json({ success: false, message: 'Mot de passe : 6 caracteres minimum.' });
    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) return res.status(400).json({ success: false, message: 'Cet email est deja utilise.' });
    if (role === 'superadmin' && req.user.role !== 'superadmin') return res.status(403).json({ success: false, message: 'Seul un superadmin peut creer un superadmin.' });
    const user = await User.create({ name, email, password, phone, role: role || 'user', isActive: isActive !== false });
    const obj = user.toObject(); delete obj.password;
    res.status(201).json({ success: true, data: obj });
  } catch (err) { next(err); }
});

// Modifier un utilisateur (gere le hash du mot de passe + protege le dernier superadmin)
router.patch('/users/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    const { name, email, phone, role, isActive, password } = req.body;
    if (user.role === 'superadmin' && role && role !== 'superadmin') {
      const count = await User.countDocuments({ role: 'superadmin' });
      if (count <= 1) return res.status(400).json({ success: false, message: 'Impossible de retrograder le dernier superadmin.' });
    }
    if (role === 'superadmin' && req.user.role !== 'superadmin') return res.status(403).json({ success: false, message: 'Seul un superadmin peut promouvoir superadmin.' });
    if (name != null) user.name = name;
    if (email != null) user.email = email;
    if (phone != null) user.phone = phone;
    if (role != null) user.role = role;
    if (isActive != null) user.isActive = isActive;
    if (password) { if (password.length < 6) return res.status(400).json({ success: false, message: 'Mot de passe : 6 caracteres minimum.' }); user.password = password; }
    await user.save();
    const obj = user.toObject(); delete obj.password;
    res.json({ success: true, data: obj });
  } catch (err) { next(err); }
});

// Supprimer un utilisateur
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id || req.user.id)) return res.status(400).json({ success: false, message: 'Vous ne pouvez pas supprimer votre propre compte.' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    if (user.role === 'superadmin') {
      const count = await User.countDocuments({ role: 'superadmin' });
      if (count <= 1) return res.status(400).json({ success: false, message: 'Impossible de supprimer le dernier superadmin.' });
    }
    await user.deleteOne();
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
