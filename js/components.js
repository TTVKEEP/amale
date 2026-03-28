/* ============================================
   amale — Shared HTML Components (injected via JS)
   ============================================ */

function currentBasePath() {
  return window.location.pathname.includes('/pages/') ? '../' : '';
}

function withBase(path) {
  return currentBasePath() + path;
}

function injectSharedUI(activePage) {
  const current = activePage || '';
  const navLinks = [
    { label: 'Collections', href: withBase('pages/shop.html') },
    { label: 'Maison', href: withBase('index.html#maison') },
    { label: 'À propos', href: withBase('index.html#about') }
  ];

  const nav = `
    <nav class="nav" id="mainNav">
      <a class="nav-logo" href="${withBase('index.html')}">amale</a>
      <div class="nav-links">
        ${navLinks
          .map((l) => `<a class="nav-link ${current === l.label ? 'active' : ''}" href="${l.href}">${l.label}</a>`)
          .join('')}
      </div>
      <div class="nav-actions">
        <a class="btn-outline" href="${withBase('pages/shop.html')}">Boutique</a>
        <div class="cart-btn" onclick="openCart()" title="Panier">
          <span>Panier</span>
          <div class="cart-count" id="cartCount">0</div>
        </div>
      </div>
    </nav>`;

  const cart = `
    <div class="cart-overlay" id="cartOverlay"></div>
    <div class="cart-drawer" id="cartDrawer">
      <div class="cart-header">
        <div class="cart-title">Panier</div>
        <div class="cart-close" onclick="closeCart()">✕</div>
      </div>
      <div class="cart-items" id="cartItems"></div>
      <div class="cart-footer" id="cartFooter" style="display:none">
        <div class="cart-subtotal"><span>Sous-total</span><span id="cartSubtotal">0,00 €</span></div>
        <div class="cart-total"><span>Total</span><span id="cartTotal">0,00 €</span></div>
        <button class="btn-gold" style="width:100%;justify-content:center" onclick="checkout()">Commander · <span id="cartBtnTotal">0,00 €</span></button>
      </div>
    </div>`;

  const notif = `
    <div class="notif" id="notif">
      <div class="notif-text" id="notifText"></div>
    </div>`;

  const footer = `
    <footer class="footer">
      <div class="container footer-inner">
        <div class="footer-brand">amale</div>
        <p>Collection synchronisée avec Stripe uniquement.</p>
      </div>
    </footer>`;

  document.body.insertAdjacentHTML('afterbegin', notif + cart + nav);

  const marqueeTarget = document.getElementById('marqueeTarget');
  if (marqueeTarget) marqueeTarget.innerHTML = '';

  document.body.insertAdjacentHTML('beforeend', footer);
}
