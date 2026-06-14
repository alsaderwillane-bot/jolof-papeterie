const express = require('express');
const router = express.Router();
const { createOrder, getOrders, getOrder, updateOrderStatus, getStats, deleteOrder, getOrdersChart } = require('../controllers/orderController');
const { protect, authorize } = require('../middlewares/auth');

router.post('/', createOrder);
router.get('/', protect, authorize('admin', 'superadmin'), getOrders);
router.get('/stats', protect, authorize('admin', 'superadmin'), getStats);
router.get('/chart', protect, authorize('admin', 'superadmin'), getOrdersChart);
router.get('/:id', protect, authorize('admin', 'superadmin'), getOrder);
router.patch('/:id/status', protect, authorize('admin', 'superadmin'), updateOrderStatus);
router.delete('/:id', protect, authorize('admin', 'superadmin'), deleteOrder);

module.exports = router;
