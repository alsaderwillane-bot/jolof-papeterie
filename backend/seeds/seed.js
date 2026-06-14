/**
 * Jolof Papeterie – Script de données initiales (seed)
 * Exécuter : node seeds/seed.js
 */
require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const User     = require('../models/User');
const Category = require('../models/Category');
const Brand    = require('../models/Brand');
const Product  = require('../models/Product');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/jolof_papeterie';

const categories = [
  { name: 'Écriture',            slug: 'ecriture',    icon: 'fas fa-pen',         order: 1 },
  { name: 'Surligneurs',         slug: 'surligneurs', icon: 'fas fa-highlighter', order: 2 },
  { name: 'Cahiers',             slug: 'cahiers',     icon: 'fas fa-book',        order: 3 },
  { name: 'Papier',              slug: 'papier',      icon: 'fas fa-file',        order: 4 },
  { name: 'Organisation',        slug: 'organisation',icon: 'fas fa-folder',      order: 5 },
  { name: 'Correction',          slug: 'correction',  icon: 'fas fa-eraser',      order: 6 },
  { name: 'Accessoires',         slug: 'accessoires', icon: 'fas fa-cut',         order: 7 },
  { name: 'Mesures & Traçage',   slug: 'mesures',     icon: 'fas fa-ruler',       order: 8 },
  { name: 'Tampons & Notes',     slug: 'tampons',     icon: 'fas fa-stamp',       order: 9 },
  { name: 'Bureautique Info',    slug: 'informatique',icon: 'fas fa-print',       order: 10 },
];

const brands = [
  { name: 'SCHNEIDER',      slug: 'schneider',      description: 'Instruments d\'écriture premium d\'origine allemande', isFeatured: true, order: 1 },
  { name: 'CLAIREFONTAINE', slug: 'clairefontaine', description: 'Papier & cahiers de haute qualité, made in France',     isFeatured: true, order: 2 },
  { name: 'EXACOMPTA',      slug: 'exacompta',      description: 'Classeurs, dossiers et organisation de bureau',         isFeatured: true, order: 3 },
  { name: 'ARMOR',          slug: 'armor',          description: 'Consommables informatiques & cartouches d\'encre',      isFeatured: true, order: 4 },
  { name: 'FELLOWES',       slug: 'fellowes',       description: 'Matériel de bureau & solutions ergonomiques',           isFeatured: true, order: 5 },
  { name: 'MAPED',          slug: 'maped',          description: 'Instruments scolaires et de bureau',                   isFeatured: false, order: 6 },
  { name: 'HP',             slug: 'hp',             description: 'Imprimantes et consommables',                          isFeatured: false, order: 7 },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB connecté');

    // Nettoyer
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Brand.deleteMany({}),
      Product.deleteMany({}),
    ]);
    console.log('🧹 Base nettoyée');

    // Admin
    const admin = await User.create({
      name: 'Administrateur Jolof',
      email: process.env.ADMIN_EMAIL || 'admin@jolofpapeterie.site',
      password: process.env.ADMIN_PASSWORD || 'Admin@JP2024!',
      role: 'superadmin',
      phone: '+221772952093',
      isActive: true,
    });
    console.log(`👤 Admin créé : ${admin.email}`);

    // Catégories
    const createdCats = await Category.insertMany(categories);
    const catMap = Object.fromEntries(createdCats.map(c => [c.slug, c._id]));
    console.log(`📁 ${createdCats.length} catégories créées`);

    // Marques
    const createdBrands = await Brand.insertMany(brands);
    const brandMap = Object.fromEntries(createdBrands.map(b => [b.slug, b._id]));
    console.log(`🏷️  ${createdBrands.length} marques créées`);

    // Produits
    const products = [
      { name: 'Stylo à bille Slider XB – Pochette de 3', price: 3500, comparePrice: 4500, stock: 50, category: catMap['ecriture'], brand: brandMap['schneider'], description: 'Stylo à bille ergonomique à encre viscoglide. Écriture ultra-fluide, prise en main confortable. Pochette de 3 stylos bleus.', isFeatured: true, isOnSale: true, salePercent: 22 },
      { name: 'Stylo 4 Couleurs Blanc et Bleu', price: 2800, stock: 35, category: catMap['ecriture'], brand: brandMap['schneider'], description: '4 couleurs en un stylo : noir, bleu, rouge, vert. Rechargeable, design élégant.', isFeatured: true },
      { name: 'Ramette Papier A4 80G Blanc – 500 Feuilles', price: 5500, comparePrice: 6500, stock: 200, category: catMap['papier'], brand: brandMap['clairefontaine'], description: 'Ramette de 500 feuilles A4 80g/m². Papier blanc extra, qualité premium CLAIREFONTAINE. Idéal pour imprimantes laser et jet d\'encre.', isFeatured: true, isOnSale: true, salePercent: 15 },
      { name: 'Cahier Brochure Cousu 17×22 – 192 Pages Séyès', price: 2200, stock: 150, category: catMap['cahiers'], brand: brandMap['clairefontaine'], description: 'Cahier brochure relié cousu, couverture souple, 192 pages séyès 70g. Qualité supérieure.', isFeatured: true },
      { name: 'Chemise Élastique 3 Rabats Rouge – EXACOMPTA', price: 1800, stock: 75, category: catMap['organisation'], brand: brandMap['exacompta'], description: 'Chemise à élastique 3 rabats en polypropylène. Robuste et pratique pour classer vos documents.', isFeatured: true },
      { name: 'Toner Armor Noir HP Q6000A – 2500 Pages', price: 18500, comparePrice: 22000, stock: 40, category: catMap['informatique'], brand: brandMap['armor'], description: 'Toner laser compatible HP Q6000A. Rendement 2500 pages. Qualité équivalente à l\'original.', isFeatured: true, isOnSale: true, salePercent: 16 },
      { name: 'Compas Balustre – MAPED', price: 2800, stock: 60, category: catMap['mesures'], brand: brandMap['maped'], description: 'Compas balustre de haute précision. Corps métal, crayon intégré, embout universel.', isFeatured: false },
      { name: 'Surligneurs Pastel – Pochette de 4 SCHNEIDER', price: 3200, stock: 60, category: catMap['surligneurs'], brand: brandMap['schneider'], description: 'Surligneurs aux couleurs pastel tendance. Encre douce et lumineuse. Idéaux pour prises de notes élégantes.', isFeatured: false },
    ];

    const createdProducts = await Product.insertMany(products.map(p => ({
      ...p,
      slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      mainImage: '',
      rating: 4 + Math.random(),
      numReviews: Math.floor(Math.random() * 50) + 5,
      views: Math.floor(Math.random() * 500),
      sales: Math.floor(Math.random() * 100),
      metaTitle: `${p.name} – Jolof Papeterie`.substring(0, 60),
      metaDescription: `Achetez ${p.name} chez Jolof Papeterie à Dakar. Qualité garantie, prix accessible.`,
    })));

    console.log(`📦 ${createdProducts.length} produits créés`);
    console.log('\n🎉 Base de données initialisée avec succès !');
    console.log('─────────────────────────────────────');
    console.log(`🔑 Admin : ${admin.email}`);
    console.log(`🔑 Mot de passe : ${process.env.ADMIN_PASSWORD || 'Admin@JP2024!'}`);
    console.log('─────────────────────────────────────');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur seed :', err);
    process.exit(1);
  }
}

seed();
