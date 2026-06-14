const Product = require('../models/Product');

exports.getProducts = async (req, res, next) => {
  try {
    const { category, brand, minPrice, maxPrice, search, featured, sale, sort, page = 1, limit = 12 } = req.query;
    const query = { isActive: true };
    if (category) query.category = category;
    if (brand) query.brand = brand;
    if (featured === 'true') query.isFeatured = true;
    if (sale === 'true') query.isOnSale = true;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      const re = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: re }, { description: re }, { tags: re }, { sku: re }];
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      popular: { sales: -1 },
      rating: { rating: -1 },
    };
    const sortBy = sortOptions[sort] || { createdAt: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .populate('brand', 'name logo')
      .sort(sortBy)
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      count: products.length,
      total,
      pages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
      data: products,
    });
  } catch (err) { next(err); }
};

exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true })
      .populate('category', 'name slug')
      .populate('brand', 'name logo');
    if (!product) return res.status(404).json({ success: false, message: 'Produit introuvable.' });
    await Product.findByIdAndUpdate(product._id, { $inc: { views: 1 } });
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
};

exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isFeatured: true, isActive: true })
      .populate('category', 'name').populate('brand', 'name logo').limit(12).sort({ createdAt: -1 });
    res.json({ success: true, data: products });
  } catch (err) { next(err); }
};

exports.getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('brand', 'name logo');
    if (!product) return res.status(404).json({ success: false, message: 'Produit introuvable.' });
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
};

exports.getAdminProducts = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 200 } = req.query;
    const query = {};
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name slug')
        .populate('brand', 'name logo')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Product.countDocuments(query)
    ]);
    res.json({ success: true, count: products.length, total, data: products });
  } catch (err) { next(err); }
};

exports.createProduct = async (req, res, next) => {
  try {
    if (req.files?.['image']?.[0]) req.body.mainImage = `/uploads/${req.files['image'][0].filename}`;
    if (req.files?.['additionalImages']?.length) {
      req.body.images = req.files['additionalImages'].map(f => `/uploads/${f.filename}`);
    }
    delete req.body.existingImages;
    if (typeof req.body.tags === 'string') {
      req.body.tags = req.body.tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    // Jusqu'à 3 tentatives pour gérer les doublons slug/sku automatiquement
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const product = await Product.create(req.body);
        return res.status(201).json({ success: true, data: product });
      } catch (dbErr) {
        if (dbErr.code === 11000 && dbErr.keyPattern) {
          if (dbErr.keyPattern.slug) {
            // Slug dupliqué → suffixe timestamp
            const base = (req.body.name || 'produit').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            req.body.slug = `${base}-${Date.now()}`;
          } else if (dbErr.keyPattern.sku) {
            // SKU dupliqué → on le retire (champ optionnel/sparse)
            delete req.body.sku;
          } else {
            throw dbErr;
          }
          if (attempt === 2) throw dbErr; // echec apres 3 essais
        } else {
          throw dbErr;
        }
      }
    }
  } catch (err) { next(err); }
};

exports.updateProduct = async (req, res, next) => {
  try {
    if (req.files?.['image']?.[0]) req.body.mainImage = `/uploads/${req.files['image'][0].filename}`;
    const existingImages = req.body.existingImages ? JSON.parse(req.body.existingImages) : [];
    const newGallery = req.files?.['additionalImages']?.map(f => `/uploads/${f.filename}`) || [];
    req.body.images = [...existingImages, ...newGallery];
    delete req.body.existingImages;
    if (typeof req.body.tags === 'string') {
      req.body.tags = req.body.tags.split(',').map(t => t.trim()).filter(Boolean);
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: false });
    if (!product) return res.status(404).json({ success: false, message: 'Produit introuvable.' });
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Produit introuvable.' });
    res.json({ success: true, message: 'Produit supprimé.' });
  } catch (err) { next(err); }
};
