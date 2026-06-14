const Order = require('../models/Order');
const Product = require('../models/Product');

exports.createOrder = async (req, res, next) => {
  try {
    const { customerName, customerEmail, customerPhone, customerAddress, items, paymentMethod, deliveryType, notes } = req.body;
    if (!items || items.length === 0) return res.status(400).json({ success: false, message: 'Commande vide.' });

    let subtotal = 0;
    const orderItems = [];
    for (const item of items) {
      const qty = Number(item.quantity || item.qty) || 1;
      let product = null;
      try { product = await Product.findById(item.product); } catch (_) {}

      const itemName  = product?.name       || item.name  || 'Produit';
      const itemPrice = product?.price      || Number(item.price) || 0;
      const itemImage = product?.mainImage  || item.image || '';

      orderItems.push({ product: product?._id, name: itemName, image: itemImage, price: itemPrice, quantity: qty });
      subtotal += itemPrice * qty;
      if (product) await Product.findByIdAndUpdate(product._id, { $inc: { sales: qty } });
    }
    const shippingCost = deliveryType === 'delivery' ? 2000 : 0;
    const total = subtotal + shippingCost;

    const order = await Order.create({
      customerName, customerEmail, customerPhone, customerAddress,
      items: orderItems, subtotal, shippingCost, total,
      paymentMethod: paymentMethod || 'cash',
      deliveryType: deliveryType || 'pickup',
      notes, isWhatsApp: req.body.isWhatsApp || false,
      user: req.user?._id,
    });

    res.status(201).json({ success: true, data: order, orderNumber: order.orderNumber });
  } catch (err) { next(err); }
};

exports.getOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    const skip = (page - 1) * limit;
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit))
      .populate('items.product', 'name mainImage');
    res.json({ success: true, total, data: orders });
  } catch (err) { next(err); }
};

exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'name mainImage price');
    if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable.' });
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable.' });
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
};

exports.deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Commande introuvable.' });
    res.json({ success: true, message: 'Commande supprimée.' });
  } catch (err) { next(err); }
};

exports.getStats = async (req, res, next) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const deliveredOrders = await Order.countDocuments({ status: 'delivered' });
    const revenueResult = await Order.aggregate([
      { $match: { status: { $in: ['confirmed', 'processing', 'shipped', 'delivered'] } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    const revenue = revenueResult[0]?.total || 0;
    res.json({ success: true, data: { totalOrders, pendingOrders, deliveredOrders, revenue } });
  } catch (err) { next(err); }
};

exports.getOrdersChart = async (req, res, next) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 90);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    const result = await Order.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count:   { $sum: 1 },
          revenue: { $sum: '$total' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Générer toutes les dates de la période (même sans commandes)
    const labels = [];
    const countMap = {};
    const revenueMap = {};
    result.forEach(r => { countMap[r._id] = r.count; revenueMap[r._id] = r.revenue; });

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      labels.push(key);
    }

    res.json({
      success: true,
      data: {
        labels,
        counts:   labels.map(l => countMap[l]   || 0),
        revenues: labels.map(l => revenueMap[l] || 0),
      }
    });
  } catch (err) { next(err); }
};
