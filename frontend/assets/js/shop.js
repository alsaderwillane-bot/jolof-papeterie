/* ============================================================
   JOLOF PAPETERIE – shop.js
   Catalogue, filtres, recherche, pagination
   ============================================================ */

'use strict';

// Catalogue complet de produits (données statiques + API)
const PRODUCTS_DATA = []; // produits chargés exclusivement depuis l'API admin

// ─── État de la page boutique ─────────────────────────────
const shopState = {
  products: [...PRODUCTS_DATA],
  filtered: [...PRODUCTS_DATA],
  page: 1,
  perPage: 12,
  sort: 'newest',
  search: '',
  cat: '',
  brand: '',
  minPrice: 0,
  maxPrice: 999999,
  viewMode: 'grid',
};

// ─── Conversion produit API → format local ────────────────
function mapApiProduct(p) {
  const image = p.mainImage
    ? (p.mainImage.startsWith('http') ? p.mainImage : `https://www.jolofpapeterie.com${p.mainImage}`)
    : '';
  return {
    id:         p._id,
    name:       p.name,
    price:      p.price || 0,
    oldPrice:   p.comparePrice > 0 ? p.comparePrice : null,
    image,
    cat:        p.category?.slug || '',
    brand:      p.brand?.name || '',
    brandId:    (p.brand?.name || '').toLowerCase().replace(/\s+/g, '-'),
    stock:      p.stock || 0,
    featured:   !!p.isFeatured,
    tags:       p.tags || [],
    rating:     p.rating || 0,
    numReviews: p.numReviews || 0,
  };
}

// ─── Chargement 100% API — aucune donnée statique ────────
async function loadApiProducts() {
  try {
    let allProducts = [];
    let page = 1;
    const perPage = 100;

    // Charger toutes les pages
    while (true) {
      const resp = await fetch(
        `https://www.jolofpapeterie.com/api/products?limit=${perPage}&page=${page}&sort=newest`
      );
      if (!resp.ok) break;
      const data = await resp.json();
      const batch = (data.data || []).map(mapApiProduct);
      if (!batch.length) break;
      allProducts = allProducts.concat(batch);
      if (allProducts.length >= (data.total || 0)) break;
      page++;
      if (page > 20) break; // sécurité
    }

    if (!allProducts.length) return;

    shopState.products = allProducts;
    shopState.filtered = [...allProducts];
    applyFilters();
    renderCategories();
  } catch (e) {
    // API indisponible — grille vide avec message
    const grid = document.getElementById('shopProductsGrid');
    if (grid && !shopState.products.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:#6b7280">
        <i class="fas fa-wifi" style="font-size:3rem;margin-bottom:16px;display:block;opacity:.4"></i>
        <p>Impossible de charger les produits. Vérifiez votre connexion.</p>
        <button class="btn btn-primary" style="margin-top:16px" onclick="loadApiProducts()">Réessayer</button>
      </div>`;
    }
  }
}

// ─── Catégories dynamiques (fusion statique + API) ────────
let _categoriesData = [
  { id: 'papier',                   label: 'Papier',               icon: 'fas fa-file-alt' },
  { id: 'registre-and-bloc-notes',  label: 'Registre & Bloc-notes',icon: 'fas fa-book-open' },
  { id: 'classeur-and-chemise',     label: 'Classeur & Chemise',   icon: 'fas fa-folder' },
  { id: 'ecriture',                 label: 'Écriture',             icon: 'fas fa-pen' },
  { id: 'coupe',                    label: 'Coupe',                icon: 'fas fa-cut' },
  { id: 'agrafes-and-epingles',     label: 'Agrafes & Épingles',   icon: 'fas fa-thumbtack' },
  { id: 'colle-and-scotch',         label: 'Colle & Scotch',       icon: 'fas fa-tape' },
  { id: 'tampons',                  label: 'Tampon',               icon: 'fas fa-stamp' },
  { id: 'cartouche-and-toner',      label: 'Cartouche & Toner',    icon: 'fas fa-print' },
  { id: 'correction',               label: 'Correction',           icon: 'fas fa-eraser' },
  { id: 'informatique',             label: 'Informatique',         icon: 'fas fa-laptop' },
  { id: 'calculatrice',             label: 'Calculatrice',         icon: 'fas fa-calculator' },
  { id: 'materiel-scolaire',        label: 'Matériel scolaire',    icon: 'fas fa-graduation-cap' },
  { id: 'cahiers',                  label: 'Cahier',               icon: 'fas fa-book' },
  { id: 'livre',                    label: 'Livre',                icon: 'fas fa-book-reader' },
];

async function loadApiCategories() {
  try {
    const resp = await fetch('https://www.jolofpapeterie.com/api/categories');
    if (!resp.ok) return;
    const data = await resp.json();
    const apiCats = data.data || [];
    const existingSlugs = new Set(_categoriesData.map(c => c.id));
    apiCats.forEach(c => {
      const slug = c.slug || c.name.toLowerCase().replace(/\s+/g, '-');
      if (!existingSlugs.has(slug)) {
        _categoriesData.push({ id: slug, label: c.name, icon: c.icon || 'fas fa-tag' });
        existingSlugs.add(slug);
      }
    });
    renderCategories();
  } catch (e) { /* fallback silencieux */ }
}

// ─── Init boutique ────────────────────────────────────────
function initShop() {
  // Lire les paramètres URL
  const params = new URLSearchParams(window.location.search);
  shopState.cat    = params.get('cat') || '';
  shopState.brand  = params.get('brand') || '';
  shopState.search = params.get('search') || '';
  if (params.get('sale') === 'true') shopState.sale = true;

  // Pré-remplir champ recherche
  const searchInput = document.getElementById('shopSearch');
  if (searchInput && shopState.search) searchInput.value = shopState.search;

  // Pré-sélectionner catégorie
  if (shopState.cat) {
    const catFilter = document.querySelector(`[data-cat="${shopState.cat}"]`);
    if (catFilter) { catFilter.classList.add('active'); }
  }

  // Afficher squelettes pendant le chargement API
  const grid = document.getElementById('shopProductsGrid');
  if (grid) {
    grid.innerHTML = Array(12).fill(0).map(() => `
      <div class="sk-card">
        <div class="sk-img shimmer"></div>
        <div class="sk-line shimmer" style="width:80%;height:13px;margin:12px auto 6px;border-radius:4px"></div>
        <div class="sk-line shimmer" style="width:55%;height:12px;margin:0 auto 10px;border-radius:4px"></div>
        <div class="sk-line shimmer" style="width:42%;height:16px;margin:0 auto;border-radius:4px"></div>
      </div>`).join('');
  }

  // Charger exclusivement depuis l'API admin
  loadApiProducts();
  loadApiCategories();
}

function applyFilters() {
  let results = [...shopState.products];

  if (shopState.cat)    results = results.filter(p => p.cat === shopState.cat);
  if (shopState.brand)  results = results.filter(p => p.brandId === shopState.brand);
  if (shopState.sale)   results = results.filter(p => p.oldPrice);
  if (shopState.search) {
    const q = shopState.search.toLowerCase();
    results = results.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      (p.tags || []).some(t => t.includes(q))
    );
  }
  results = results.filter(p => p.price >= shopState.minPrice && p.price <= shopState.maxPrice);

  // Tri
  switch (shopState.sort) {
    case 'price-asc':  results.sort((a, b) => a.price - b.price); break;
    case 'price-desc': results.sort((a, b) => b.price - a.price); break;
    case 'rating':     results.sort((a, b) => b.rating - a.rating); break;
    case 'popular':    results.sort((a, b) => (b.numReviews || 0) - (a.numReviews || 0)); break;
    default:           break;
  }

  shopState.filtered = results;
  shopState.page = 1;
  renderProducts();
  renderPagination();
  updateResultCount();
}

function renderProducts() {
  const grid = document.getElementById('shopProductsGrid');
  if (!grid) return;

  const start = (shopState.page - 1) * shopState.perPage;
  const items = shopState.filtered.slice(start, start + shopState.perPage);

  if (items.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:60px 20px">
        <i class="fas fa-search" style="font-size:3rem;color:var(--gray-300);margin-bottom:16px;display:block"></i>
        <h3 style="color:var(--gray-600)">Aucun produit trouvé</h3>
        <p style="color:var(--gray-500);margin-top:8px">Modifiez vos filtres ou essayez une autre recherche.</p>
        <button class="btn btn-primary" style="margin-top:20px" onclick="resetFilters()">Réinitialiser les filtres</button>
      </div>`;
    return;
  }

  grid.className = `shop-products-grid ${shopState.viewMode === 'list' ? 'list-view' : ''}`;
  grid.innerHTML = items.map((p, i) => {
    const stockBadge = p.stock > 10
      ? '<span class="badge-instock">En stock</span>'
      : p.stock > 0
        ? `<span class="badge-instock" style="color:#e67e22;background:rgba(230,126,18,.1)"><span style="background:#e67e22"></span>Stock limité</span>`
        : '<span class="badge-instock" style="color:var(--danger);background:rgba(220,53,69,.08)"><span style="background:var(--danger)"></span>Rupture</span>';
    const discount = p.oldPrice ? Math.round((1-p.price/p.oldPrice)*100) : 0;
    return `
    <div class="product-card reveal rd-${(i%4)+1}" data-id="${p.id}" data-cat="${p.cat}">
      ${p.oldPrice ? '<div class="product-card__badge sale">-'+discount+'%</div>' : ''}
      ${p.featured && !p.oldPrice ? '<div class="product-card__badge">Populaire</div>' : ''}
      <button class="btn-wishlist" title="Favoris" onclick="this.classList.toggle('liked');const ic=this.querySelector('i');ic.className=this.classList.contains('liked')?'fas fa-heart':'far fa-heart';ic.style.color=this.classList.contains('liked')?'#e74c3c':''">
        <i class="far fa-heart"></i>
      </button>
      <div class="product-card__img-wrap">
        <a href="product.html?id=${p.id}">
          <img src="${p.image}" alt="${p.name}" class="product-card__img" loading="lazy" onerror="this.src='/uploads/assets/images/placeholder.svg'">
        </a>
        <div class="product-card__actions">
          <button class="btn-add-cart" onclick="addToCart(${p.id},'${p.name.replace(/'/g,"\\'")}',${p.price},'${p.image}')">
            <i class="fas fa-cart-plus"></i> Ajouter au panier
          </button>
        </div>
      </div>
      <div class="product-card__body">
        ${stockBadge}
        <div class="product-card__brand">${p.brand}</div>
        <a href="product.html?id=${p.id}" class="product-card__name">${p.name}</a>
        <div class="product-card__rating">
          ${'<i class="fas fa-star star"></i>'.repeat(p.rating)}${p.rating < 5 ? `<i class="fas fa-star" style="color:var(--gray-300)"></i>`.repeat(5 - p.rating) : ''}
          <span style="font-size:.78rem;color:var(--gray-500);margin-left:4px">(${p.numReviews})</span>
        </div>
        <div class="product-card__price">
          <span class="current">${p.price.toLocaleString()} FCFA</span>
          ${p.oldPrice ? `<span class="old">${p.oldPrice.toLocaleString()} FCFA</span><span class="discount">-${discount}%</span>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');

  // Déclencher les animations
  requestAnimationFrame(() => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('#shopProductsGrid .reveal').forEach(el => obs.observe(el));
  });
}

function renderPagination() {
  const container = document.getElementById('shopPagination');
  if (!container) return;

  const total = Math.ceil(shopState.filtered.length / shopState.perPage);
  if (total <= 1) { container.innerHTML = ''; return; }

  let html = '';
  html += `<button class="page-btn ${shopState.page === 1 ? 'disabled' : ''}" onclick="goToPage(${shopState.page - 1})"><i class="fas fa-chevron-left"></i></button>`;
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - shopState.page) <= 2) {
      html += `<button class="page-btn ${i === shopState.page ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    } else if (Math.abs(i - shopState.page) === 3) {
      html += `<span style="padding:0 4px;color:var(--gray-500)">…</span>`;
    }
  }
  html += `<button class="page-btn ${shopState.page === total ? 'disabled' : ''}" onclick="goToPage(${shopState.page + 1})"><i class="fas fa-chevron-right"></i></button>`;
  container.innerHTML = `<div class="pagination">${html}</div>`;
}

function goToPage(page) {
  const total = Math.ceil(shopState.filtered.length / shopState.perPage);
  if (page < 1 || page > total) return;
  shopState.page = page;
  renderProducts();
  renderPagination();
  document.getElementById('shopProductsGrid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateResultCount() {
  const el = document.getElementById('resultCount');
  if (el) el.textContent = shopState.filtered.length;
}

function resetFilters() {
  shopState.cat = '';
  shopState.brand = '';
  shopState.search = '';
  shopState.sort = 'newest';
  shopState.minPrice = 0;
  shopState.maxPrice = 999999;
  shopState.sale = false;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  const searchInput = document.getElementById('shopSearch');
  if (searchInput) searchInput.value = '';
  applyFilters();
}

function renderCategories() {
  const catList = document.getElementById('catFilterList');
  if (!catList) return;

  // Compte par catégorie sur tous les produits (statiques + API)
  const counts = {};
  shopState.products.forEach(p => { counts[p.cat] = (counts[p.cat] || 0) + 1; });

  // Afficher toutes les catégories de _categoriesData (même si 0 produit pour l'instant)
  const visibleCats = _categoriesData;

  catList.innerHTML = `
    <button class="filter-btn ${!shopState.cat ? 'active' : ''}" onclick="filterByCat('',this)">
      Toutes les catégories <span class="filter-count">${shopState.products.length}</span>
    </button>` +
    visibleCats.map(c => `
      <button class="filter-btn ${shopState.cat === c.id ? 'active' : ''}" data-cat="${c.id}" onclick="filterByCat('${c.id}',this)">
        <i class="${c.icon}"></i> ${c.label} <span class="filter-count">${counts[c.id] || 0}</span>
      </button>`).join('');
}

function filterByCat(cat, btn) {
  shopState.cat = cat;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  applyFilters();
}

// Exposer globalement
window.initShop = initShop;
window.applyFilters = applyFilters;
window.filterByCat = filterByCat;
window.goToPage = goToPage;
window.resetFilters = resetFilters;
window.shopState = shopState;
window.PRODUCTS_DATA = PRODUCTS_DATA;
