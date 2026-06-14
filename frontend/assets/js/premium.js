/* ═══════════════════════════════════════════════════════════
   JOLOF PAPETERIE – premium.js
   Particules, compteurs, chargement API
   ═══════════════════════════════════════════════════════════ */

'use strict';

/* ── 1. Particules héro ── */
(function() {
  const c = document.getElementById('heroParticles');
  if (!c) return;
  const colors = ['rgba(244,121,32,.6)', 'rgba(255,215,0,.5)', 'rgba(255,255,255,.3)'];
  for (let i = 0; i < 18; i++) {
    const d = document.createElement('div');
    d.className = 'hero-dot';
    const s = Math.random() * 6 + 2;
    d.style.cssText = [
      `left:${Math.random() * 100}%`,
      `width:${s}px`, `height:${s}px`,
      `background:${colors[Math.floor(Math.random() * 3)]}`,
      `animation-duration:${Math.random() * 8 + 6}s`,
      `animation-delay:${Math.random() * 8}s`,
    ].join(';');
    c.appendChild(d);
  }
})();

/* ── 2. Compteurs animés (hero stats) ── */
function _animateCount(el, target, suffix, duration) {
  if (!el || isNaN(target)) return;
  const start = performance.now();
  (function update(now) {
    const elapsed = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - elapsed, 3);
    el.textContent = Math.round(target * ease).toLocaleString('fr-FR') + (suffix || '');
    if (elapsed < 1) requestAnimationFrame(update);
  })(start);
}

const _statsObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.querySelectorAll('[data-count]').forEach(el => {
      _animateCount(el, parseFloat(el.dataset.count), el.dataset.suffix || '', 2000);
    });
    _statsObserver.unobserve(e.target);
  });
}, { threshold: 0.5 });

document.querySelectorAll('.hero__stats').forEach(el => _statsObserver.observe(el));

/* ── 3. Chargement produits homepage depuis API ── */
async function _loadHomeProductsFromAPI() {
  try {
    const resp = await fetch('/api/products?limit=8&sort=-createdAt');
    const json = await resp.json();
    const apiProds = json.data || [];
    if (!apiProds.length) return;

    // Mettre à jour homeProducts si disponible
    if (typeof homeProducts !== 'undefined') {
      window.homeProducts = apiProds.map(p => ({
        id:       p._id || p.id,
        name:     p.name,
        brand:    (p.brand && p.brand.name) || '',
        price:    p.price || 0,
        oldPrice: (p.comparePrice && p.comparePrice > p.price) ? p.comparePrice : null,
        image:    p.mainImage || (p.images && p.images[0]) || 'assets/images/placeholder.svg',
        cat:      (p.category && p.category.slug) || 'all',
        badge:    p.isFeatured ? 'Populaire' : (p.comparePrice && p.comparePrice > p.price ? 'Promo' : null),
        rating:   p.rating || 5,
      }));

      if (typeof renderProducts === 'function') {
        renderProducts(window._homeFilter || 'all');
      }
    }
  } catch (e) {
    // Silencieux — garde les produits démo
  }
}

document.addEventListener('DOMContentLoaded', _loadHomeProductsFromAPI);

/* ── 4. Admin Chart.js (si canvas présents) ── */
document.addEventListener('DOMContentLoaded', function() {
  if (typeof Chart === 'undefined') return;

  const JP = {
    blue:   '#1a2f7a', orange: '#f47920', green: '#28a745',
    yellow: '#ffc107', red: '#dc3545',    purple: '#6f42c1', teal: '#20c997',
  };

  /* Commandes (barres) */
  const ctxO = document.getElementById('chartOrders');
  if (ctxO) {
    const labels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    fetch('/api/orders?limit=200').then(r => r.json()).then(j => {
      const orders = j.data || j.orders || [];
      const days = [0, 0, 0, 0, 0, 0, 0];
      orders.forEach(o => { if (o.createdAt) { const d = new Date(o.createdAt); if (!isNaN(d)) days[d.getDay()]++; } });
      const vals = [days[1], days[2], days[3], days[4], days[5], days[6], days[0]];
      _buildBarChart(ctxO, labels, vals, JP);
    }).catch(() => {
      _buildBarChart(ctxO, labels, [2,5,3,8,4,7,1], JP);
    });
  }

  /* Catégories (donut) */
  const ctxC = document.getElementById('chartCategories');
  if (ctxC) {
    fetch('/api/categories').then(r => r.json()).then(j => {
      const cats = j.data || j.categories || j || [];
      const lbls = cats.map(c => c.name || c.slug).slice(0, 7);
      const vals = cats.map(c => c.productCount || 1).slice(0, 7);
      if (lbls.length) _buildDonutChart(ctxC, lbls, vals, JP);
      else _buildDonutChart(ctxC, ['Écriture','Cahiers','Organisation','Bureautique','Autres'], [35,25,20,15,5], JP);
    }).catch(() => {
      _buildDonutChart(ctxC, ['Écriture','Cahiers','Organisation','Bureautique','Autres'], [35,25,20,15,5], JP);
    });
  }
});

function _buildBarChart(ctx, labels, vals, JP) {
  const maxIdx = vals.indexOf(Math.max(...vals));
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Commandes',
        data: vals,
        backgroundColor: vals.map((_, i) => i === maxIdx ? JP.orange : 'rgba(26,47,122,.12)'),
        borderColor: vals.map((_, i) => i === maxIdx ? JP.orange : JP.blue),
        borderWidth: 2, borderRadius: 8, borderSkipped: false,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: JP.blue, padding: 12, cornerRadius: 8,
          callbacks: { label: c => ` ${c.parsed.y} commande${c.parsed.y !== 1 ? 's' : ''}` } }
      },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: { grid: { color: 'rgba(0,0,0,.04)' }, border: { display: false }, ticks: { stepSize: 1 }, beginAtZero: true }
      },
      animation: { duration: 1200, easing: 'easeOutBounce' }
    }
  });
}

function _buildDonutChart(ctx, labels, vals, JP) {
  const colors = [JP.blue, JP.orange, JP.green, JP.yellow, JP.purple, JP.teal, JP.red];
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: vals,
        backgroundColor: colors.slice(0, labels.length),
        borderColor: '#fff', borderWidth: 3, hoverOffset: 8,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { padding: 12, font: { size: 11 }, usePointStyle: true } },
        tooltip: { backgroundColor: JP.blue, padding: 10, cornerRadius: 8,
          callbacks: { label: c => ` ${c.label}: ${c.parsed} produit${c.parsed !== 1 ? 's' : ''}` } }
      },
      animation: { duration: 1200, animateRotate: true }
    }
  });
}
/* ── WebP auto-upgrade (navigateurs compatibles) ── */
(function() {
  // Tester si le navigateur supporte WebP
  var canvas = document.createElement('canvas');
  canvas.width = 1; canvas.height = 1;
  var supportsWebP = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
  if (!supportsWebP) return;
  
  function upgradeToWebP(img) {
    var src = img.src || img.dataset.src || '';
    if (!src || src.indexOf('/uploads/') === -1) return;
    if (src.match(/\.(jpg|jpeg|png)$/i)) {
      var webpSrc = src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
      // Verifier que le webp existe avant de switcher
      var test = new Image();
      test.onload = function() { img.src = webpSrc; };
      test.src = webpSrc;
    }
  }
  
  // Upgrader les images existantes
  document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('img[src*="/uploads/"]').forEach(upgradeToWebP);
  });
  
  // Observer les nouvelles images (produits charges dynamiquement)
  var observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(m) {
      m.addedNodes.forEach(function(node) {
        if (node.nodeType === 1) {
          if (node.tagName === 'IMG') upgradeToWebP(node);
          node.querySelectorAll && node.querySelectorAll('img[src*="/uploads/"]').forEach(upgradeToWebP);
        }
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
/* ════════════════════════════════════════════════════════
   AUTOCOMPLETE RECHERCHE - JOLOF PAPETERIE
   ════════════════════════════════════════════════════════ */
(function() {
  // Initialiser sur tous les champs de recherche de la page
  function initSearchAutocomplete(input) {
    if (!input || input.dataset.acInit) return;
    input.dataset.acInit = '1';

    // Creer le conteneur dropdown
    const box = input.closest('.search-box');
    if (!box) return;
    box.style.position = 'relative';

    const dropdown = document.createElement('div');
    dropdown.className = 'search-autocomplete';
    box.appendChild(dropdown);

    let debounceTimer = null;
    let lastQuery = '';
    let cache = {};

    async function fetchSuggestions(query) {
      if (cache[query]) return cache[query];
      try {
        const r = await fetch('/api/products?search=' + encodeURIComponent(query) + '&limit=6');
        const j = await r.json();
        const results = j.data || [];
        cache[query] = results;
        return results;
      } catch(e) { return []; }
    }

    function renderDropdown(products, query) {
      if (!products.length) {
        dropdown.innerHTML = '<div class="ac-header">Aucun r&eacute;sultat pour "' + query + '"</div>';
        return;
      }

      let html = '<div class="ac-header">Suggestions pour "' + query + '"</div>';

      products.forEach(p => {
        const name = p.name || '';
        const brand = (p.brand && p.brand.name) || '';
        const price = p.price ? p.price.toLocaleString('fr-FR') + ' FCFA' : '';
        const img = p.mainImage || (p.images && p.images[0]) || '';
        const url = '/pages/product.html?id=' + (p._id || p.id);

        // Highlight le terme recherche dans le nom
        const highlighted = name.replace(
          new RegExp('(' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'),
          '<strong style="color:var(--orange,#f47920)">$1</strong>'
        );

        const imgHtml = img
          ? '<img class="ac-item__img" src="' + img + '" alt="' + name + '" onerror="this.style.display='none'">'
          : '<div class="ac-item__img-placeholder"><i class="fas fa-box"></i></div>';

        html += '<a class="ac-item" href="' + url + '">'
          + imgHtml
          + '<div class="ac-item__info">'
          + '<div class="ac-item__name">' + highlighted + '</div>'
          + (brand ? '<div class="ac-item__brand">' + brand + '</div>' : '')
          + '</div>'
          + (price ? '<div class="ac-item__price">' + price + '</div>' : '')
          + '</a>';
      });

      const shopUrl = '/pages/shop.html?search=' + encodeURIComponent(query);
      html += '<a class="ac-see-all" href="' + shopUrl + '">'
        + '<i class="fas fa-search" style="margin-right:6px"></i>'
        + 'Voir tous les r&eacute;sultats pour "' + query + '"'
        + '</a>';

      dropdown.innerHTML = html;
    }

    function showDropdown() { dropdown.style.display = 'block'; }
    function hideDropdown() { setTimeout(() => { dropdown.style.display = 'none'; }, 150); }

    input.addEventListener('input', function() {
      const query = this.value.trim();
      if (query === lastQuery) return;
      lastQuery = query;

      clearTimeout(debounceTimer);
      dropdown.innerHTML = '';

      if (query.length < 2) { hideDropdown(); return; }

      // Afficher spinner
      dropdown.innerHTML = '<div class="ac-header" style="text-align:center"><i class="fas fa-spinner fa-spin" style="color:var(--orange)"></i> Recherche...</div>';
      showDropdown();

      debounceTimer = setTimeout(async () => {
        const results = await fetchSuggestions(query);
        if (input.value.trim() === query) {
          renderDropdown(results, query);
          showDropdown();
        }
      }, 280);
    });

    input.addEventListener('focus', function() {
      if (this.value.trim().length >= 2) showDropdown();
    });

    input.addEventListener('blur', hideDropdown);

    // Navigation clavier
    input.addEventListener('keydown', function(e) {
      const items = dropdown.querySelectorAll('.ac-item, .ac-see-all');
      const active = dropdown.querySelector('.ac-item.focused, .ac-see-all.focused');
      let idx = Array.from(items).indexOf(active);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (active) active.classList.remove('focused', 'active');
        idx = (idx + 1) % items.length;
        items[idx].classList.add('focused');
        items[idx].style.background = 'rgba(244,121,32,.08)';
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (active) active.classList.remove('focused');
        idx = (idx - 1 + items.length) % items.length;
        items[idx].classList.add('focused');
      } else if (e.key === 'Enter') {
        if (active) { e.preventDefault(); active.click(); }
      } else if (e.key === 'Escape') {
        hideDropdown();
      }
    });
  }

  // Init sur DOMContentLoaded et aussi quand le menu mobile s ouvre
  function initAll() {
    document.querySelectorAll(
      '#searchInput, .mobile-menu__search input, .navbar__search input'
    ).forEach(initSearchAutocomplete);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
