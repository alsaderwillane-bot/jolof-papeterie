/* ============================================================
   JOLOF PAPETERIE – main.js
   Fonctions globales : panier, navigation, utilitaires
   ============================================================ */

'use strict';

// ─── Configuration ────────────────────────────────────────
const API_BASE = 'https://www.jolofpapeterie.com/api';
const WA_NUMBER = '221772952093';
const WA_BASE   = `https://wa.me/${WA_NUMBER}`;

// ─── Panier (localStorage) ────────────────────────────────
let cart = JSON.parse(localStorage.getItem('jp_cart') || '[]');

function saveCart() {
  localStorage.setItem('jp_cart', JSON.stringify(cart));
  updateCartUI();
  updateBottomNavBadge();
}

function addToCart(id, name, price, image, qty = 1) {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ id, name, price, image, qty });
  }
  saveCart();
  openCart();
  showToast(`"${name}" ajouté au panier`, 'success');
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
}

function updateQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(id);
  else saveCart();
}

function clearCart() {
  cart = [];
  saveCart();
}

function getCartTotal() {
  return cart.reduce((sum, i) => sum + i.price * i.qty, 0);
}

function getCartCount() {
  return cart.reduce((sum, i) => sum + i.qty, 0);
}

function updateCartUI() {
  // Badge
  const badge = document.getElementById('cartBadge');
  const count = getCartCount();
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }

  // Sidebar items
  const container = document.getElementById('cartItems');
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <i class="fas fa-shopping-cart"></i>
        <p>Votre panier est vide</p>
        <a href="shop.html" class="btn btn-primary btn-sm" style="margin-top:16px">Voir la boutique</a>
      </div>`;
  } else {
    container.innerHTML = cart.map(item => `
      <div class="cart-item">
        <img src="${item.image || 'assets/images/placeholder.svg'}" alt="${item.name}" class="cart-item__img" onerror="this.src='assets/images/placeholder.svg'">
        <div class="cart-item__info">
          <div class="cart-item__name">${item.name}</div>
          <div class="cart-item__price">${(item.price * item.qty).toLocaleString()} FCFA</div>
          <div class="cart-item__qty">
            <button class="qty-btn" onclick="updateQty(${item.id}, -1)"><i class="fas fa-minus"></i></button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" onclick="updateQty(${item.id}, 1)"><i class="fas fa-plus"></i></button>
            <button class="cart-item__remove" onclick="removeFromCart(${item.id})" title="Supprimer"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>`).join('');
  }

  // Total
  const totalEl = document.getElementById('cartTotal');
  if (totalEl) totalEl.textContent = `${getCartTotal().toLocaleString()} FCFA`;

  // WhatsApp button
  const waBtn = document.getElementById('whatsappOrderBtn');
  if (waBtn && cart.length > 0) {
    const msg = buildWhatsAppMessage();
    waBtn.href = `${WA_BASE}?text=${encodeURIComponent(msg)}`;
  }
}

function buildWhatsAppMessage() {
  const lines = cart.map(i => `• ${i.name} × ${i.qty} = ${(i.price * i.qty).toLocaleString()} FCFA`);
  return `Bonjour Jolof Papeterie 👋\n\nJe souhaite commander :\n\n${lines.join('\n')}\n\n*Total : ${getCartTotal().toLocaleString()} FCFA*\n\nMerci !`;
}

// ─── Sidebar Panier ───────────────────────────────────────
function openCart() {
  document.getElementById('cartOverlay')?.classList.add('open');
  document.getElementById('cartSidebar')?.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cartOverlay')?.classList.remove('open');
  document.getElementById('cartSidebar')?.classList.remove('open');
  document.body.style.overflow = '';
}

// ─── Toast notifications ──────────────────────────────────
function showToast(message, type = 'info') {
  const existing = document.getElementById('jp-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'jp-toast';
  const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' };
  const colors = { success: '#28a745', error: '#dc3545', info: '#1a2f7a' };
  toast.style.cssText = `
    position:fixed; bottom:30px; left:50%; transform:translateX(-50%);
    background:${colors[type]}; color:#fff; padding:14px 24px;
    border-radius:50px; font-size:.9rem; font-weight:600;
    box-shadow:0 4px 20px rgba(0,0,0,.25); z-index:9999;
    display:flex; align-items:center; gap:10px;
    animation:fadeInUp .3s ease;
  `;
  toast.innerHTML = `<i class="fas ${icons[type]}"></i> ${message}`;
  document.body.appendChild(toast);
  setTimeout(() => toast.style.opacity = '0', 2500);
  setTimeout(() => toast.remove(), 3000);
}

// ─── Recherche ────────────────────────────────────────────
function handleSearch() {
  const input = document.getElementById('searchInput');
  const query = (input?.value || '').trim();
  if (query.length < 2) return;
  window.location.href = `/pages/shop.html?search=${encodeURIComponent(query)}`;
}

// ─── FAQ Toggle ───────────────────────────────────────────
function toggleFaq(el) {
  const answer = el.nextElementSibling;
  const isOpen = el.classList.contains('open');
  // Fermer tous
  document.querySelectorAll('.faq-question').forEach(q => {
    q.classList.remove('open');
    q.nextElementSibling.classList.remove('open');
  });
  // Ouvrir celui-ci si était fermé
  if (!isOpen) {
    el.classList.add('open');
    answer.classList.add('open');
  }
}

// ─── Newsletter ───────────────────────────────────────────
function handleNewsletter(e) {
  e.preventDefault();
  const email = e.target.querySelector('input[type="email"]').value;
  showToast(`Merci ! ${email} a été inscrit avec succès.`, 'success');
  e.target.reset();
}

// ─── Mobile Menu ─────────────────────────────────────────
function openMobileMenu() {
  const menu    = document.getElementById('mobileMenu');
  const overlay = document.getElementById('mobileOverlay');
  menu?.classList.add('open');
  overlay?.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeMobileMenu() {
  const menu    = document.getElementById('mobileMenu');
  const overlay = document.getElementById('mobileOverlay');
  menu?.classList.remove('open');
  overlay?.classList.remove('open');
  document.body.style.overflow = '';
}
function initMobileMenu() {
  // Support both id variants
  const btn = document.getElementById('hamburgerBtn') || document.getElementById('mobileMenuBtn');
  btn?.addEventListener('click', openMobileMenu);
  document.getElementById('mobileClose')?.addEventListener('click', closeMobileMenu);
  document.getElementById('mobileOverlay')?.addEventListener('click', closeMobileMenu);
}
window.openMobileMenu  = openMobileMenu;
window.closeMobileMenu = closeMobileMenu;

// ─── Bottom Navigation ────────────────────────────────────
function initBottomNav() {
  const nav = document.getElementById('bottomNav');
  if (!nav) return;

  // Active item selon la page courante
  const path = window.location.pathname;
  nav.querySelectorAll('a.bottom-nav__item').forEach(item => {
    const page = item.dataset.page;
    if (page === 'home' && (path === '/' || path.endsWith('index.html'))) {
      item.classList.add('active');
    } else if (page === 'shop' && path.includes('shop')) {
      item.classList.add('active');
    } else if (page === 'cart' && path.includes('cart')) {
      item.classList.add('active');
    }
  });
  // Nav toujours visible — pas de scroll-hide (cause des faux positifs sur mobile)
}

function updateBottomNavBadge() {
  const badge = document.getElementById('bnCartBadge');
  if (!badge) return;
  const total = cart.reduce((s, i) => s + i.qty, 0);
  badge.textContent = total > 99 ? '99+' : total;
  badge.style.display = total > 0 ? 'flex' : 'none';
}

// ─── Scroll Top ───────────────────────────────────────────
function initScrollTop() {
  const btn = document.getElementById('scrollTop');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('show', window.scrollY > 400);
  });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// ─── Cart toggle via header button ───────────────────────
function initCartToggle() {
  document.getElementById('cartToggle')?.addEventListener('click', openCart);
}

// ─── Search on Enter ─────────────────────────────────────
function initSearchEnter() {
  document.getElementById('searchInput')?.addEventListener('keyup', e => {
    if (e.key === 'Enter') handleSearch();
  });
}

// ─── Animate on scroll ───────────────────────────────────
function initScrollAnimation() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });

  document.querySelectorAll('.why-card, .category-card, .product-card, .testimonial-card, .delivery-card, .brand-card').forEach(el => {
    // Si déjà dans le viewport → visible immédiatement
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    } else {
      el.style.opacity = '0';
      el.style.transform = 'translateY(20px)';
      el.style.transition = 'opacity .5s ease, transform .5s ease';
      observer.observe(el);
    }
  });
}

// ─── Token auth helper ────────────────────────────────────
function getToken() {
  return localStorage.getItem('jp_token');
}

function setToken(token) {
  localStorage.setItem('jp_token', token);
}

function clearToken() {
  localStorage.removeItem('jp_token');
  localStorage.removeItem('jp_user');
}

function getUser() {
  try { return JSON.parse(localStorage.getItem('jp_user') || 'null'); } catch { return null; }
}

function setUser(user) {
  localStorage.setItem('jp_user', JSON.stringify(user));
}

function isLoggedIn() {
  return !!getToken();
}

function isAdmin() {
  const user = getUser();
  return user && (user.role === 'admin' || user.role === 'superadmin');
}

// ─── API helper ───────────────────────────────────────────
async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Erreur serveur');
    return data;
  } catch (err) {
    console.error('API Error:', err);
    throw err;
  }
}

// ─── Format currency ─────────────────────────────────────
function formatPrice(price) {
  return `${Number(price).toLocaleString('fr-FR')} FCFA`;
}

// ─── Copy path helper for logo ────────────────────────────
function getLogoPath(depth = 0) {
  const base = 'assets/images/logo-jp.jpeg';
  const prefix = '../'.repeat(depth);
  return prefix + base;
}

// ─── Init ─────────────────────────────────────────────────

// ─── Sticky nav-menu seul (la navbar logo/recherche défile) ───
function initStickyNav() {
  var nav = document.querySelector('.nav-menu');
  if (!nav) return;
  var offset = nav.getBoundingClientRect().top + window.scrollY;
  var spacer = document.createElement('div');
  spacer.className = 'nav-spacer';
  spacer.style.display = 'none';
  spacer.style.height = nav.offsetHeight + 'px';
  nav.parentNode.insertBefore(spacer, nav.nextSibling);
  function onScroll() {
    if (window.scrollY >= offset) {
      if (!nav.classList.contains('nav-fixed')) {
        spacer.style.height = nav.offsetHeight + 'px';
        spacer.style.display = 'block';
        nav.classList.add('nav-fixed');
      }
    } else if (nav.classList.contains('nav-fixed')) {
      nav.classList.remove('nav-fixed');
      spacer.style.display = 'none';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    if (!nav.classList.contains('nav-fixed')) offset = nav.getBoundingClientRect().top + window.scrollY;
  });
  onScroll();
}

document.addEventListener('DOMContentLoaded', () => {
  updateCartUI();
  updateBottomNavBadge();
  initMobileMenu();
  initScrollTop();
  initStickyNav();
  initCartToggle();
  initSearchEnter();
  initBottomNav();
  setTimeout(initScrollAnimation, 100);

  // Sécurité : Echap déverrouille toujours le scroll
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeCart(); closeMobileMenu(); }
  });
  // Sécurité : navigation entre pages restore le scroll
  window.addEventListener('pagehide', () => { document.body.style.overflow = ''; });
});

// Exposer les fonctions globalement
window.addToCart    = addToCart;
window.removeFromCart = removeFromCart;
window.updateQty    = updateQty;
window.clearCart    = clearCart;
window.openCart     = openCart;
window.closeCart    = closeCart;
window.toggleFaq    = toggleFaq;
window.handleSearch = handleSearch;
window.handleNewsletter = handleNewsletter;
window.apiFetch     = apiFetch;
window.formatPrice  = formatPrice;
window.showToast    = showToast;
window.buildWhatsAppMessage = buildWhatsAppMessage;
