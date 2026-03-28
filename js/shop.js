/* ============================================
   amale — Shop Page JavaScript
   ============================================ */

let currentFilter = 'all';
let currentSort = 'default';

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAvailableCategories(items) {
  return [...new Set(items.map((p) => p.category).filter(Boolean))];
}

function buildFilterTabs(items) {
  const tabs = document.querySelector('.filter-tabs');
  if (!tabs) return;

  const categories = getAvailableCategories(items);
  const allTabs = [{ key: 'all', label: 'Tous' }].concat(
    categories.map((cat) => ({ key: cat, label: cat }))
  );

  tabs.innerHTML = allTabs
    .map(
      (tab) =>
        `<button class="filter-tab ${tab.key === currentFilter ? 'active' : ''}" onclick="setFilter('${escapeHtml(
          tab.key
        )}', this)">${escapeHtml(tab.label)}</button>`
    )
    .join('');
}

function renderEmptyState(grid) {
  grid.innerHTML = `
    <article class="empty-products">
      <h2>Aucun article disponible</h2>
      <p>Les articles apparaîtront automatiquement ici dès qu'ils seront créés et actifs sur Stripe.</p>
    </article>`;
}

function renderProducts() {
  let filtered = currentFilter === 'all'
    ? PRODUCTS.slice()
    : PRODUCTS.filter((p) => p.category === currentFilter);

  if (currentSort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
  if (currentSort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
  if (currentSort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  const grid = document.getElementById('productsGrid');
  const count = document.getElementById('productsCount');
  if (!grid || !count) return;

  count.textContent = `${filtered.length} article${filtered.length > 1 ? 's' : ''}`;

  if (filtered.length === 0) {
    renderEmptyState(grid);
    return;
  }

  grid.innerHTML = filtered
    .map(
      (p) => `
      <article class="product-card" data-id="${escapeHtml(p.id)}">
        <div class="product-card-img">
          ${p.image ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">` : '<div class="product-placeholder">amale</div>'}
        </div>
        <div class="product-info">
          <div class="product-category">${escapeHtml(p.category || 'collection')}</div>
          <h3 class="product-name">${escapeHtml(p.name)}</h3>
          <p class="product-tagline">${escapeHtml((p.description || '').slice(0, 110))}</p>
          <div class="product-footer">
            <strong class="product-price">${formatPrice(p.price, p.currency)}</strong>
            <button class="add-to-cart" onclick="event.stopPropagation();addToCart('${escapeHtml(p.id)}')">Ajouter</button>
          </div>
        </div>
      </article>`
    )
    .join('');

  grid.querySelectorAll('.product-card').forEach((card) => {
    card.addEventListener('click', () => {
      window.location.href = `product.html?id=${encodeURIComponent(card.dataset.id)}`;
    });
  });
}

function setFilter(cat, el) {
  currentFilter = cat;
  document.querySelectorAll('.filter-tab').forEach((tab) => tab.classList.remove('active'));
  if (el) el.classList.add('active');
  renderProducts();
}

function setSort(val) {
  currentSort = val;
  renderProducts();
}

async function initShopPage() {
  await loadProducts();
  buildFilterTabs(PRODUCTS);
  renderProducts();

  const filtersBar = document.querySelector('.filters-bar');
  const sortSelect = document.querySelector('.sort-select');

  if (PRODUCTS.length === 0) {
    if (filtersBar) filtersBar.classList.add('disabled');
    if (sortSelect) sortSelect.disabled = true;
  }
}

document.addEventListener('DOMContentLoaded', initShopPage);
