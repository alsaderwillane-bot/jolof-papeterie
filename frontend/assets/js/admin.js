/* ============================================================
   JOLOF PAPETERIE – admin.js v3
   Panneau d'administration – Bugs corrigés + améliorations
   ============================================================ */

'use strict';

const ADMIN_API = 'https://www.jolofpapeterie.com/api';

// ─── Auth Admin ───────────────────────────────────────────
function checkAdminAuth() {
  const token = localStorage.getItem('jp_token');
  const user  = JSON.parse(localStorage.getItem('jp_user') || 'null');
  if (!token || !user || !['admin', 'superadmin'].includes(user.role)) {
    window.location.href = '../pages/login.html?redirect=admin';
    return false;
  }
  return true;
}

function adminLogout() {
  localStorage.removeItem('jp_token');
  localStorage.removeItem('jp_user');
  window.location.href = '../pages/login.html';
}

// ─── API Admin ────────────────────────────────────────────
async function adminFetch(endpoint, options = {}) {
  const token = localStorage.getItem('jp_token');
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? {}
    : { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res  = await fetch(`${ADMIN_API}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (res.status === 401) { adminLogout(); return null; }
  if (!res.ok) throw new Error(data.message || `Erreur ${res.status}`);
  return data;
}

// ─── Toast Admin ──────────────────────────────────────────
function showAdminToast(msg, type = 'info') {
  const cfg = {
    success: { bg: '#10b981', icon: 'check-circle' },
    error:   { bg: '#ef4444', icon: 'times-circle' },
    info:    { bg: '#0B2C6D', icon: 'info-circle' },
    warning: { bg: '#f59e0b', icon: 'exclamation-triangle' },
  };
  const { bg, icon } = cfg[type] || cfg.info;
  // Retirer les toasts existants du même type
  document.querySelectorAll('.admin-toast').forEach(t => t.remove());
  const toast = document.createElement('div');
  toast.className = 'admin-toast';
  toast.style.cssText = `position:fixed;top:24px;right:24px;background:${bg};color:#fff;padding:14px 22px;border-radius:14px;font-size:.9rem;font-weight:600;z-index:99999;box-shadow:0 8px 32px rgba(0,0,0,.2);display:flex;align-items:center;gap:10px;max-width:380px;min-width:240px;animation:adminToastIn .35s cubic-bezier(.34,1.56,.64,1);line-height:1.4`;
  toast.innerHTML = `<i class="fas fa-${icon}" style="font-size:1.1rem;flex-shrink:0"></i><span>${msg}</span>`;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(20px)'; toast.style.transition = 'all .4s ease'; }, 3200);
  setTimeout(() => toast.remove(), 3700);
}

// Animation toast
const toastStyle = document.createElement('style');
toastStyle.textContent = `@keyframes adminToastIn{from{opacity:0;transform:translateX(100%)}to{opacity:1;transform:translateX(0)}}`;
document.head.appendChild(toastStyle);

// ─── Graphique des ventes (Chart.js) ─────────────────────
let _salesChart = null;

async function loadSalesChart(days = 30) {
  // Mettre à jour l'état des boutons
  const btn7  = document.getElementById('chartBtn7');
  const btn30 = document.getElementById('chartBtn30');
  if (btn7 && btn30) {
    const activeStyle  = 'background:var(--orange);color:#fff;font-size:.78rem;padding:6px 14px;border-radius:8px;font-weight:600';
    const inactiveStyle = 'background:rgba(26,47,122,.08);color:var(--blue-dark);font-size:.78rem;padding:6px 14px;border-radius:8px;font-weight:600';
    btn7.style.cssText  = days === 7  ? activeStyle : inactiveStyle;
    btn30.style.cssText = days === 30 ? activeStyle : inactiveStyle;
  }

  const loader = document.getElementById('chartLoader');
  if (loader) loader.style.display = 'flex';

  try {
    const data = await adminFetch(`/orders/chart?days=${days}`);
    if (!data || !data.data) throw new Error('Pas de données');
    const { labels, counts, revenues } = data.data;

    // Totaux de la période
    const totalOrders  = counts.reduce((a, b) => a + b, 0);
    const totalRevenue = revenues.reduce((a, b) => a + b, 0);

    const ordEl = document.getElementById('chartStatOrders');
    const revEl = document.getElementById('chartStatRevenue');
    if (ordEl) ordEl.querySelector('span:last-child').textContent = totalOrders.toLocaleString();
    if (revEl) revEl.querySelector('span:last-child').textContent = `${totalRevenue.toLocaleString()} FCFA`;

    // Labels raccourcis : "01/05", "02/05"…
    const shortLabels = labels.map(l => {
      const [, m, d] = l.split('-');
      return `${d}/${m}`;
    });

    const canvas = document.getElementById('salesChartCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (_salesChart) { _salesChart.destroy(); _salesChart = null; }

    _salesChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: shortLabels,
        datasets: [
          {
            label: 'Commandes',
            data: counts,
            backgroundColor: 'rgba(26,47,122,.15)',
            borderColor: '#1a2f7a',
            borderWidth: 2,
            borderRadius: 6,
            borderSkipped: false,
            yAxisID: 'yOrders',
          },
          {
            label: 'Revenus (FCFA)',
            data: revenues,
            type: 'line',
            borderColor: '#f47920',
            backgroundColor: 'rgba(244,121,32,.08)',
            borderWidth: 2.5,
            pointBackgroundColor: '#f47920',
            pointRadius: counts.some(c => c > 0) ? 3 : 0,
            tension: 0.4,
            fill: true,
            yAxisID: 'yRevenue',
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            labels: { font: { family: 'Inter', size: 11 }, usePointStyle: true, pointStyleWidth: 8 }
          },
          tooltip: {
            backgroundColor: '#1a2f7a',
            titleFont: { family: 'Poppins', size: 12, weight: '700' },
            bodyFont: { family: 'Inter', size: 11 },
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              label: ctx => {
                if (ctx.datasetIndex === 0) return ` ${ctx.raw} commande(s)`;
                return ` ${ctx.raw.toLocaleString()} FCFA`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Inter', size: 10 }, color: '#6c757d',
              maxTicksLimit: days <= 7 ? 7 : 10 }
          },
          yOrders: {
            position: 'left',
            beginAtZero: true,
            ticks: { precision: 0, font: { family: 'Inter', size: 10 }, color: '#6c757d' },
            grid: { color: 'rgba(0,0,0,.05)' }
          },
          yRevenue: {
            position: 'right',
            beginAtZero: true,
            grid: { display: false },
            ticks: {
              font: { family: 'Inter', size: 10 }, color: '#f47920',
              callback: v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v
            }
          }
        }
      }
    });
  } catch (err) {
    console.error('Erreur graphique:', err);
    const canvas = document.getElementById('salesChartCanvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    // Afficher un message
    const parent = document.getElementById('salesChartCanvas')?.parentElement;
    if (parent && !parent.querySelector('.chart-error')) {
      const msg = document.createElement('div');
      msg.className = 'chart-error';
      msg.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--gray-500);gap:8px;font-size:.88rem';
      msg.innerHTML = '<i class="fas fa-chart-bar" style="font-size:2rem;opacity:.3"></i><span>Aucune donnée disponible</span>';
      parent.appendChild(msg);
    }
  } finally {
    if (loader) loader.style.display = 'none';
  }
}

// ─── Dashboard Stats ──────────────────────────────────────
async function loadDashboardStats() {
  try {
    const data = await adminFetch('/admin/dashboard');
    if (!data) return;
    const s = data.data;

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('statProducts', (s.totalProducts || 0).toLocaleString());
    set('statOrders',   (s.totalOrders   || 0).toLocaleString());
    set('statRevenue',  `${(s.revenue    || 0).toLocaleString()} FCFA`);
    set('statMessages', (s.totalContacts || 0).toLocaleString());
    set('statPending',  (s.pendingOrders || 0).toLocaleString());

    const badge = document.getElementById('pendingBadge');
    if (badge) badge.textContent = s.pendingOrders || 0;

    renderRecentOrders(s.recentOrders || []);
    renderTopProducts(s.topProducts   || []);
  } catch (err) {
    console.error('Erreur stats:', err);
  }
}

function renderRecentOrders(orders) {
  const tbody = document.getElementById('recentOrdersTable');
  if (!tbody) return;
  if (!orders.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--gray-500);padding:20px">Aucune commande</td></tr>';
    return;
  }
  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><strong>#${o.orderNumber || o._id?.slice(-6)}</strong></td>
      <td>${o.customerName}</td>
      <td>${o.customerPhone}</td>
      <td><strong>${(o.total||0).toLocaleString()} FCFA</strong></td>
      <td><span class="status-badge status-${o.status}">${statusLabel(o.status)}</span></td>
    </tr>`).join('');
}

function renderTopProducts(products) {
  const el = document.getElementById('topProductsList');
  if (!el) return;
  if (!products.length) { el.innerHTML = '<p style="text-align:center;color:var(--gray-500);padding:20px">Aucune donnée</p>'; return; }
  el.innerHTML = products.map((p, i) => `
    <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--gray-100)">
      <span style="font-weight:800;color:var(--orange);font-size:1.1rem;min-width:24px">${i + 1}</span>
      <img src="${p.mainImage ? `https://www.jolofpapeterie.com${p.mainImage}` : ''}" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:var(--gray-100)" onerror="this.style.display='none'">
      <div style="flex:1">
        <div style="font-weight:600;font-size:.87rem;line-height:1.3">${p.name}</div>
        <div style="font-size:.75rem;color:var(--gray-500)">${p.sales||0} ventes</div>
      </div>
      <strong style="color:var(--blue-dark);font-size:.88rem">${(p.price||0).toLocaleString()} FCFA</strong>
    </div>`).join('');
}

function statusLabel(status) {
  const labels = {
    pending:'En attente', confirmed:'Confirmée', processing:'En traitement',
    shipped:'Expédiée', delivered:'Livrée', cancelled:'Annulée'
  };
  return labels[status] || status;
}

// ─── Cache Produits ───────────────────────────────────────
let _productsCache = [];

// ─── Gestion Produits ─────────────────────────────────────
async function loadProducts() {
  const tbody = document.getElementById('productsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px"><div class="spinner" style="margin:0 auto"></div></td></tr>';
  try {
    const data = await adminFetch('/products/admin/all');
    _productsCache = data.data || [];
    window._productsCache = _productsCache;
    const count = document.getElementById('productCount');
    if (count) count.textContent = `${_productsCache.length} produit(s)`;
    renderProductsTable(_productsCache);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--danger);padding:20px">
      <i class="fas fa-exclamation-triangle"></i> Erreur de chargement — <button onclick="loadProducts()" style="color:var(--orange);font-weight:600;text-decoration:underline;background:none;border:none;cursor:pointer">Réessayer</button>
    </td></tr>`;
  }
}

function renderProductsTable(products) {
  const tbody = document.getElementById('productsTableBody');
  if (!tbody) return;
  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--gray-500)">Aucun produit</td></tr>';
    return;
  }
  tbody.innerHTML = products.map(p => {
    const imgSrc = p.mainImage
      ? (p.mainImage.startsWith('http') ? p.mainImage : `https://www.jolofpapeterie.com${p.mainImage}`)
      : '';
    const stockColor = p.stock > 10 ? 'var(--success)' : p.stock > 0 ? 'var(--warning)' : 'var(--danger)';
    return `
    <tr>
      <td>
        ${imgSrc ? `<img src="${imgSrc}" style="width:50px;height:50px;object-fit:contain;border-radius:8px;background:var(--gray-100)" onerror="this.style.display='none'">` : '<div style="width:50px;height:50px;background:var(--gray-100);border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--gray-300)"><i class="fas fa-image"></i></div>'}
      </td>
      <td>
        <strong style="font-size:.88rem">${p.name}</strong>
        ${p.isFeatured ? '<span style="font-size:.68rem;background:rgba(244,121,32,.12);color:var(--orange);padding:2px 7px;border-radius:50px;margin-left:5px">⭐ Vedette</span>' : ''}
      </td>
      <td style="font-size:.82rem;color:var(--gray-600)">${p.category?.name || '–'}</td>
      <td style="font-size:.82rem">${p.brand?.name || '–'}</td>
      <td><strong>${(p.price||0).toLocaleString()} FCFA</strong></td>
      <td>
        <span style="font-weight:700;color:${stockColor}">${p.stock}</span>
        <span style="font-size:.72rem;color:var(--gray-500);margin-left:3px">${p.stock > 10 ? 'OK' : p.stock > 0 ? '⚠️' : '❌'}</span>
      </td>
      <td>
        <span class="status-badge ${p.isActive ? 'status-delivered' : 'status-cancelled'}">${p.isActive ? 'Actif' : 'Inactif'}</span>
      </td>
      <td>
        <div style="display:flex;gap:5px">
          <button class="admin-btn-sm admin-btn-edit" onclick="editProduct('${p._id}')" title="Modifier"><i class="fas fa-edit"></i></button>
          <button class="admin-btn-sm admin-btn-delete" onclick="deleteProduct('${p._id}','${p.name.replace(/'/g,"\\'")}')" title="Supprimer"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

async function deleteProduct(id, name) {
  if (!confirm(`Supprimer "${name}" ?\nLe produit sera désactivé.`)) return;
  try {
    await adminFetch(`/products/${id}`, { method: 'DELETE' });
    showAdminToast('Produit supprimé', 'success');
    loadProducts();
  } catch (err) { showAdminToast('Erreur suppression : ' + err.message, 'error'); }
}

// ─── Gestion Commandes ────────────────────────────────────
async function loadOrders(status = '') {
  const tbody = document.getElementById('ordersTableBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px"><div class="spinner" style="margin:0 auto"></div></td></tr>';
  try {
    // FIX: Éviter le double '?' dans l'URL
    const params = new URLSearchParams({ limit: 100 });
    if (status) params.set('status', status);
    const data = await adminFetch(`/orders?${params.toString()}`);
    renderOrdersTable(data.data || []);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--danger);padding:20px">
      <i class="fas fa-exclamation-triangle"></i> Erreur de chargement
    </td></tr>`;
  }
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('ordersTableBody');
  if (!tbody) return;
  if (!orders.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--gray-500)">Aucune commande</td></tr>';
    return;
  }
  tbody.innerHTML = orders.map(o => {
    const whatsappMsg = encodeURIComponent(
      `Bonjour ${o.customerName}, votre commande #${o.orderNumber || o._id?.slice(-6)} (${(o.total||0).toLocaleString()} FCFA) est ${statusLabel(o.status)}.`
    );
    return `
    <tr>
      <td><strong>#${o.orderNumber || o._id?.slice(-6)}</strong></td>
      <td>
        <div style="font-weight:600">${o.customerName}</div>
        ${o.customerEmail ? `<div style="font-size:.75rem;color:var(--gray-500)">${o.customerEmail}</div>` : ''}
      </td>
      <td>${o.customerPhone || '–'}</td>
      <td style="font-size:.82rem">${(o.items||[]).length} article(s)</td>
      <td><strong>${(o.total||0).toLocaleString()} FCFA</strong></td>
      <td>
        <select class="admin-status-select" onchange="updateOrderStatus('${o._id}',this.value)">
          ${['pending','confirmed','processing','shipped','delivered','cancelled'].map(s =>
            `<option value="${s}" ${o.status === s ? 'selected' : ''}>${statusLabel(s)}</option>`
          ).join('')}
        </select>
      </td>
      <td style="font-size:.82rem;color:var(--gray-500)">${new Date(o.createdAt).toLocaleDateString('fr-FR')}</td>
      <td>
        <div style="display:flex;gap:5px">
          <a href="https://wa.me/${(o.customerPhone||'').replace(/\D/g,'')}?text=${whatsappMsg}" target="_blank"
             class="admin-btn-sm" style="background:rgba(37,211,102,.1);color:#25D366;width:30px;height:30px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center" title="WhatsApp client">
            <i class="fab fa-whatsapp"></i>
          </a>
          <button class="admin-btn-sm admin-btn-delete" onclick="deleteOrder('${o._id}','${o.orderNumber || o._id?.slice(-6)}')" title="Supprimer">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

async function updateOrderStatus(id, status) {
  try {
    await adminFetch(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    showAdminToast(`Statut → ${statusLabel(status)}`, 'success');
  } catch (err) { /* handled */ }
}

// FIX: Nouvelle fonction deleteOrder
async function deleteOrder(id, num) {
  if (!confirm(`Supprimer la commande #${num} ?\nCette action est irréversible.`)) return;
  try {
    await adminFetch(`/orders/${id}`, { method: 'DELETE' });
    showAdminToast('Commande supprimée', 'success');
    loadOrders('');
  } catch (err) { /* handled */ }
}

// ─── Gestion Messages ─────────────────────────────────────
async function loadContacts() {
  const tbody = document.getElementById('contactsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px"><div class="spinner" style="margin:0 auto"></div></td></tr>';
  try {
    const data = await adminFetch('/contact');
    const contacts = data.data || [];
    if (!contacts.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--gray-500)">Aucun message</td></tr>';
      return;
    }
    tbody.innerHTML = contacts.map(c => `
      <tr style="${c.status === 'new' ? 'background:rgba(244,121,32,.03)' : ''}">
        <td><strong>${c.name}</strong></td>
        <td style="font-size:.82rem">${c.email}</td>
        <td style="font-size:.82rem">${c.phone || '–'}</td>
        <td style="font-size:.82rem">${c.subject}</td>
        <td><p style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.82rem;color:var(--gray-600)">${c.message}</p></td>
        <td><span class="status-badge ${c.status === 'new' ? 'status-new' : 'status-delivered'}">${c.status === 'new' ? 'Nouveau' : 'Lu'}</span></td>
        <td>
          <div style="display:flex;gap:5px">
            <a href="mailto:${c.email}?subject=Re: ${encodeURIComponent(c.subject)}" class="admin-btn-sm admin-btn-view" title="Répondre par email"><i class="fas fa-reply"></i></a>
            ${c.status === 'new' ? `<button class="admin-btn-sm admin-btn-edit" onclick="markContactRead('${c._id}')" title="Marquer comme lu"><i class="fas fa-check"></i></button>` : ''}
            <button class="admin-btn-sm admin-btn-delete" onclick="deleteContact('${c._id}')" title="Supprimer"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
    const msgBadge = document.getElementById('msgBadge');
    if (msgBadge) msgBadge.textContent = contacts.filter(c => c.status === 'new').length;
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" style="color:var(--danger);padding:20px;text-align:center">Erreur de chargement</td></tr>';
  }
}

async function markContactRead(id) {
  try {
    await adminFetch(`/contact/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'read' }) });
    showAdminToast('Message marqué comme lu', 'success');
    loadContacts();
  } catch (err) { /* handled */ }
}

async function deleteContact(id) {
  if (!confirm('Supprimer ce message ?')) return;
  try {
    await adminFetch(`/contact/${id}`, { method: 'DELETE' });
    showAdminToast('Message supprimé', 'success');
    loadContacts();
  } catch (err) { /* handled */ }
}

// ─── Catégories ───────────────────────────────────────────
let _categoriesCache = [];

async function loadCategories() {
  const tbody = document.getElementById('categoriesTableBody');
  if (!tbody) return;
  try {
    const data = await adminFetch('/categories');
    const cats = data.data || [];
    _categoriesCache = cats;
    window._categoriesCache = cats;
    tbody.innerHTML = !cats.length
      ? '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--gray-500)">Aucune catégorie</td></tr>'
      : cats.map(c => `
        <tr>
          <td><strong>${c.name}</strong></td>
          <td style="color:var(--gray-500);font-size:.82rem;font-family:monospace">${c.slug}</td>
          <td><i class="${c.icon || 'fas fa-box'}"></i> <span style="font-size:.78rem;color:var(--gray-500)">${c.icon || '–'}</span></td>
          <td><span class="status-badge ${c.isActive ? 'status-delivered' : 'status-cancelled'}">${c.isActive ? 'Active' : 'Inactive'}</span></td>
          <td>
            <div style="display:flex;gap:5px">
              <button class="admin-btn-sm admin-btn-edit" title="Modifier" onclick="openCategoryModal('${c._id}')"><i class="fas fa-edit"></i></button>
              <button class="admin-btn-sm admin-btn-delete" onclick="if(confirm('Supprimer cette catégorie ?')) adminFetch('/categories/${c._id}',{method:'DELETE'}).then(()=>{showAdminToast('Catégorie supprimée','success');loadCategories()}).catch(e=>showAdminToast('Erreur: '+e.message,'error'))" title="Supprimer"><i class="fas fa-trash"></i></button>
            </div>
          </td>
        </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--danger);padding:20px">Erreur de chargement</td></tr>';
  }
}

// ─── Marques ──────────────────────────────────────────────
let _brandsCache = [];

async function loadBrands() {
  const tbody = document.getElementById('brandsTableBody');
  if (!tbody) return;
  try {
    const data = await adminFetch('/brands');
    const brands = data.data || [];
    _brandsCache = brands;
    window._brandsCache = brands;
    tbody.innerHTML = !brands.length
      ? '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--gray-500)">Aucune marque</td></tr>'
      : brands.map(b => `
        <tr>
          <td><strong>${b.name}</strong></td>
          <td style="font-size:.82rem;color:var(--gray-600)">${b.description || '–'}</td>
          <td><a href="${b.website || '#'}" style="color:var(--orange);font-size:.82rem" target="_blank">${b.website || '–'}</a></td>
          <td>${b.isFeatured ? '<span style="color:var(--warning)">⭐ Oui</span>' : '–'}</td>
          <td>
            <div style="display:flex;gap:5px">
              <button class="admin-btn-sm admin-btn-edit" title="Modifier" onclick="openBrandModal('${b._id}')"><i class="fas fa-edit"></i></button>
              <button class="admin-btn-sm admin-btn-delete" onclick="if(confirm('Supprimer ?')) adminFetch('/brands/${b._id}',{method:'DELETE'}).then(()=>{showAdminToast('Marque supprimée','success');loadBrands()}).catch(e=>showAdminToast('Erreur: '+e.message,'error'))"><i class="fas fa-trash"></i></button>
            </div>
          </td>
        </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="5" style="color:var(--danger);padding:20px;text-align:center">Erreur</td></tr>';
  }
}

// ─── Avis ─────────────────────────────────────────────────
async function loadReviews() {
  const tbody = document.getElementById('reviewsTableBody');
  if (!tbody) return;
  try {
    const data = await adminFetch('/reviews');
    const reviews = data.data || [];
    tbody.innerHTML = !reviews.length
      ? '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--gray-500)">Aucun avis</td></tr>'
      : reviews.map(r => `
        <tr>
          <td style="font-size:.85rem">${r.product?.name || '–'}</td>
          <td><strong>${r.customerName}</strong></td>
          <td style="color:var(--warning)">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</td>
          <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.82rem">${r.comment}</td>
          <td><span class="status-badge ${r.isApproved ? 'status-delivered' : 'status-pending'}">${r.isApproved ? 'Approuvé' : 'En attente'}</span></td>
          <td>
            <div style="display:flex;gap:5px">
              ${!r.isApproved ? `<button class="admin-btn-sm admin-btn-view" onclick="adminFetch('/reviews/${r._id}/approve',{method:'PATCH'}).then(()=>{showAdminToast('Avis approuvé','success');loadReviews()})" title="Approuver"><i class="fas fa-check"></i></button>` : ''}
              <button class="admin-btn-sm admin-btn-delete" onclick="if(confirm('Supprimer ?')) adminFetch('/reviews/${r._id}',{method:'DELETE'}).then(()=>{showAdminToast('Avis supprimé','success');loadReviews()})" title="Supprimer"><i class="fas fa-trash"></i></button>
            </div>
          </td>
        </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:var(--danger);padding:20px;text-align:center">Erreur</td></tr>';
  }
}

// ─── Blog ─────────────────────────────────────────────────
async function loadBlogPosts() {
  const tbody = document.getElementById('blogTableBody');
  if (!tbody) return;
  try {
    const data = await adminFetch('/blog');
    const posts = data.data || [];
    tbody.innerHTML = !posts.length
      ? '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--gray-500)">Aucun article</td></tr>'
      : posts.map(p => `
        <tr>
          <td><strong style="font-size:.88rem">${p.title}</strong></td>
          <td style="font-size:.82rem">${p.category}</td>
          <td style="font-size:.82rem">${p.authorName || '–'}</td>
          <td><span class="status-badge ${p.isPublished ? 'status-delivered' : 'status-pending'}">${p.isPublished ? 'Publié' : 'Brouillon'}</span></td>
          <td style="font-size:.82rem">${p.views || 0}</td>
          <td style="font-size:.82rem;color:var(--gray-500)">${p.publishedAt ? new Date(p.publishedAt).toLocaleDateString('fr-FR') : '–'}</td>
          <td>
            <div style="display:flex;gap:5px">
              <button class="admin-btn-sm admin-btn-edit" title="Modifier"><i class="fas fa-edit"></i></button>
              <button class="admin-btn-sm admin-btn-delete" onclick="if(confirm('Supprimer ?')) adminFetch('/blog/${p._id}',{method:'DELETE'}).then(()=>{showAdminToast('Article supprimé','success');loadBlogPosts()})" title="Supprimer"><i class="fas fa-trash"></i></button>
            </div>
          </td>
        </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" style="color:var(--danger);padding:20px;text-align:center">Erreur</td></tr>';
  }
}

// ─── Utilisateurs ─────────────────────────────────────────
async function loadUsers() {
  const tbody = document.getElementById('usersTableBody');
  if (!tbody) return;
  try {
    const data = await adminFetch('/admin/users');
    const users = data.data || [];
    tbody.innerHTML = !users.length
      ? '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--gray-500)">Aucun utilisateur</td></tr>'
      : users.map(u => `
        <tr>
          <td><strong>${u.name}</strong></td>
          <td style="font-size:.82rem">${u.email}</td>
          <td style="font-size:.82rem">${u.phone || '–'}</td>
          <td><span class="status-badge ${u.role === 'admin' || u.role === 'superadmin' ? 'status-confirmed' : 'status-delivered'}">${u.role}</span></td>
          <td><span style="font-weight:600;color:${u.isActive ? 'var(--success)' : 'var(--danger)'}">${u.isActive ? '✓ Actif' : '✗ Inactif'}</span></td>
          <td style="font-size:.82rem;color:var(--gray-500)">${new Date(u.createdAt).toLocaleDateString('fr-FR')}</td>
        </tr>`).join('');
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:var(--danger);padding:20px;text-align:center">Erreur</td></tr>';
  }
}

// ─── Export global ────────────────────────────────────────
window.checkAdminAuth   = checkAdminAuth;
window.adminLogout      = adminLogout;
window.adminFetch       = adminFetch;
window.showAdminToast   = showAdminToast;
window.loadDashboardStats = loadDashboardStats;
window.loadSalesChart   = loadSalesChart;
window.loadProducts     = loadProducts;
window.renderProductsTable = renderProductsTable;
window.deleteProduct    = deleteProduct;
window.loadOrders       = loadOrders;
window.updateOrderStatus = updateOrderStatus;
window.deleteOrder      = deleteOrder;
window.loadContacts     = loadContacts;
window.markContactRead  = markContactRead;
window.deleteContact    = deleteContact;
window.loadCategories   = loadCategories;
window.loadBrands       = loadBrands;
window.loadReviews      = loadReviews;
window.loadBlogPosts    = loadBlogPosts;
window.loadUsers        = loadUsers;
window.statusLabel      = statusLabel;
window._productsCache   = _productsCache;
