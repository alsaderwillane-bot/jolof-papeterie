const express = require('express');
const router = express.Router();
const { getProducts, getProduct, getFeaturedProducts, createProduct, updateProduct, deleteProduct, getProductById, getAdminProducts } = require('../controllers/productController');
const { protect, authorize } = require('../middlewares/auth');
const upload = require('../middlewares/upload');
const convertToWebp = require('../middlewares/convertToWebp');

router.get('/', getProducts);
router.get('/featured', getFeaturedProducts);
// Routes admin (avant /:slug pour éviter les conflits)
router.get('/admin/all', protect, authorize('admin', 'superadmin'), getAdminProducts);
router.get('/id/:id', getProductById); // public — lecture fiche produit par _id
router.get('/:slug', getProduct);
const galleryUpload = upload.fields([{name:'image',maxCount:1},{name:'additionalImages',maxCount:4}]);
router.post('/', protect, authorize('admin', 'superadmin'), galleryUpload, convertToWebp, createProduct);
router.put('/:id', protect, authorize('admin', 'superadmin'), galleryUpload, convertToWebp, updateProduct);
router.delete('/:id', protect, authorize('admin', 'superadmin'), deleteProduct);

module.exports = router;
