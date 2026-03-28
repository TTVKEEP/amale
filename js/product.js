/* ============================================
   amale — Product Detail Page JavaScript
   ============================================ */

function getProductIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderUnavailable() {
  const inner = document.getElementById('productDetailInner');
  if (!inner) return;

  inner.innerHTML = `
    <div class="product-missing">
      <h1>Article indisponible</h1>
      <p>Ce produit n'existe pas encore dans Stripe ou n'est pas actif.</p>
      <a class="btn-outline" href="shop.html">Retour à la boutique</a>
    </div>`;
}

function renderProductDetail(product) {
  const inner = document.getElementById('productDetailInner');
  if (!inner) return;

  document.title = `${product.name} · amale`;
  const breadcrumb = document.getElementById('breadcrumbProduct');
  if (breadcrumb) breadcrumb.textContent = product.name;

  inner.innerHTML = `
    <div class="product-detail-inner">
      <div class="product-detail-visual">
        ${product.image ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">` : '<div class="product-placeholder">amale</div>'}
      </div>
      <div class="product-detail-info">
        <p class="product-category">${escapeHtml(product.category || 'collection')}</p>
        <h1 class="product-detail-name">${escapeHtml(product.name)}</h1>
        <p class="product-detail-desc">${escapeHtml(product.description || 'Description à venir depuis Stripe.')}</p>
        <div class="product-detail-price">${formatPrice(product.price, product.currency)}</div>
        <div class="product-detail-actions">
          <button class="btn-gold" onclick="addToCart('${escapeHtml(product.id)}')">Ajouter au panier</button>
          <a class="btn-outline" href="shop.html">Voir la collection</a>
        </div>
      </div>
    </div>`;
}

async function initProductPage() {
  await loadProducts();
  const productId = getProductIdFromUrl();
  const product = productId ? getProductById(productId) : null;

  if (!product) {
    renderUnavailable();
    return;
  }

  renderProductDetail(product);
}

document.addEventListener('DOMContentLoaded', initProductPage);
