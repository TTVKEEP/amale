const fallbackProducts = [
  {
    id: 1,
    name: "Crème de Chebe Pure",
    isNew: true,
    price: 29,
    image: "assets/pexels-john-diez-7389091.jpg",
    short: "Soin quotidien pour cheveux secs.",
    story: "Formule inspirée du rituel traditionnel tchadien, avec poudre de chebe, huile de sésame et beurre de karité.",
    ingredients: ["Poudre de chebe", "Huile de sésame", "Beurre de karité"],
    benefits: ["Nourrit", "Aide à limiter la casse", "Assouplit la fibre"]
  },
  {
    id: 2,
    name: "Crème Chebe Intense",
    isNew: false,
    price: 34,
    image: "https://images.unsplash.com/photo-1570194065650-d99fb4a5f5dc?auto=format&fit=crop&w=900&q=80",
    short: "Réparation des longueurs fragiles.",
    story: "Texture dense pour les cheveux très secs, sans parfum agressif.",
    ingredients: ["Chebe", "Huile de ricin", "Aloe vera"],
    benefits: ["Hydratation longue durée", "Brillance", "Confort du cuir chevelu"]
  },
  {
    id: 3,
    name: "Baume Chebe & Karité",
    isNew: true,
    price: 31,
    image: "assets/pexels-ana-gonzalez-1669645196-36466150.jpg",
    short: "Baume protecteur naturel.",
    story: "Conçu pour sceller l'hydratation après votre routine.",
    ingredients: ["Chebe", "Karité brut", "Huile de coco"],
    benefits: ["Protection", "Souplesse", "Toucher doux"]
  },
  {
    id: 4,
    name: "Crème Chebe Nuit",
    isNew: false,
    price: 36,
    image: "https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?auto=format&fit=crop&w=900&q=80",
    short: "Soin de nuit concentré.",
    story: "Appliquer en petite quantité le soir sur les longueurs.",
    ingredients: ["Chebe", "Huile d'argan", "Vitamine E"],
    benefits: ["Nutrition profonde", "Moins de casse au coiffage", "Cheveux plus disciplinés"]
  },
  {
    id: 5,
    name: "Crème Chebe Douceur",
    isNew: true,
    price: 27,
    image: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=900&q=80",
    short: "Texture légère usage quotidien.",
    story: "Pour celles et ceux qui veulent un soin naturel discret chaque jour.",
    ingredients: ["Chebe", "Huile de jojoba", "Amande douce"],
    benefits: ["Hydrate sans alourdir", "Facilite le démêlage", "Finition naturelle"]
  },
  {
    id: 6,
    name: "Masque Chebe Tradition",
    isNew: false,
    price: 39,
    image: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=900&q=80",
    short: "Rituel hebdomadaire renforcé.",
    story: "Masque maison inspiré des pratiques anciennes de soin du cheveu au Tchad.",
    ingredients: ["Chebe", "Karité", "Huile de moringa"],
    benefits: ["Réduit la sécheresse", "Améliore l'élasticité", "Rend le cheveu plus souple"]
  },
  {
    id: 7,
    name: "Crème Chebe Enfant",
    isNew: true,
    price: 25,
    image: "assets/pexels-cottonbro-4154173.jpg",
    short: "Formule douce pour textures fragiles.",
    story: "Soin pensé pour les routines délicates, sans parfum fort.",
    ingredients: ["Chebe", "Aloe vera", "Huile de tournesol"],
    benefits: ["Douceur", "Hydratation", "Confort"]
  },
  {
    id: 8,
    name: "Duo Chebe & Huile",
    isNew: false,
    price: 44,
    image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=80",
    short: "Crème + huile végétale complémentaire.",
    story: "Association recommandée pour les cheveux secs et cassants.",
    ingredients: ["Chebe", "Huile de sésame", "Huile de ricin"],
    benefits: ["Routine complète", "Nutrition", "Brillance naturelle"]
  }
];

let products = [...fallbackProducts];

const state = {
  cart: JSON.parse(localStorage.getItem('amale_cart') || '[]'),
  favorites: JSON.parse(localStorage.getItem('amale_favorites') || '[]'),
  selectedForCheckout: JSON.parse(localStorage.getItem('amale_selected_checkout') || '{}'),
  shippingCountry: localStorage.getItem('amale_shipping_country') || 'FR'
};

const PROMO_QTY = 2;
const PROMO_RATE = 0.2;
const SHIPPING_OPTIONS = {
  // Estimations Colissimo 2026 au départ de la France (colis env. 1kg)
  FR: { label: 'France', fee: 9.59 },
  BE: { label: 'Belgique', fee: 13.67 },
  DE: { label: 'Allemagne', fee: 13.67 },
  ES: { label: 'Espagne', fee: 13.67 },
  IT: { label: 'Italie', fee: 13.67 },
  PT: { label: 'Portugal', fee: 13.67 },
  NL: { label: 'Pays-Bas', fee: 13.67 },
  LU: { label: 'Luxembourg', fee: 13.67 },
  IE: { label: 'Irlande', fee: 13.67 },
  AT: { label: 'Autriche', fee: 13.67 },
  PL: { label: 'Pologne', fee: 13.67 },
  SE: { label: 'Suède', fee: 13.67 },
  DK: { label: 'Danemark', fee: 13.67 },
  GR: { label: 'Grèce', fee: 13.67 },
  CH: { label: 'Suisse', fee: 16.36 },
  US: { label: 'États-Unis', fee: 36.53 },
  CN: { label: 'Chine', fee: 44.57 }
};

const topNav = document.getElementById('topNav');
const productsGrid = document.getElementById('productsGrid');
const allProductsGrid = document.getElementById('allProductsGrid');
const cartCount = document.getElementById('cartCount');
const cartDrawer = document.getElementById('cartDrawer');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const backdrop = document.getElementById('backdrop');
const menuPanel = document.getElementById('menuPanel');
const searchPanel = document.getElementById('searchPanel');
const searchInput = document.getElementById('searchInput');
const searchResults = document.getElementById('searchResults');
const productModal = document.getElementById('productModal');
const modalCard = document.getElementById('modalCard');
const chatPanel = document.getElementById('chatPanel');
const isHomePage = document.body.classList.contains('home-page');
const heroSection = document.querySelector('.hero');
const heroVideo = document.querySelector('.hero-video');
const heroOverlay = document.querySelector('.hero-overlay');

let lastY = window.scrollY;
let hideOffset = 0;

function euro(v) {
  return `${v.toFixed(2).replace('.', ',')} €`;
}

function sameId(a, b) {
  return String(a) === String(b);
}

function unitPriceForQty(basePrice, qty) {
  return qty >= PROMO_QTY ? basePrice * (1 - PROMO_RATE) : basePrice;
}

function totalPriceForQty(basePrice, qty) {
  return unitPriceForQty(basePrice, qty) * qty;
}

async function loadProductsFromApi() {
  let timeout = null;
  try {
    const controller = new AbortController();
    timeout = setTimeout(() => controller.abort(), 4500);
    const response = await fetch('/api/products', { signal: controller.signal });
    clearTimeout(timeout);
    timeout = null;
    if (!response.ok) return;
    const remoteProducts = await response.json();
    if (!Array.isArray(remoteProducts) || !remoteProducts.length) return;

    products = remoteProducts
      .map((p) => ({
        id: p.id,
        name: p.name || 'Article AMALE',
        isNew: Boolean(p.isNew),
        price: Number(p.price) || 0,
        image: p.image || 'assets/hero-chebe.png',
        short: p.short || 'Soin capillaire naturel au chebe.',
        story: p.story || p.short || 'Produit AMALE inspiré du rituel tchadien.',
        ingredients: Array.isArray(p.ingredients) ? p.ingredients : [],
        benefits: Array.isArray(p.benefits) ? p.benefits : [],
        stripePriceId: p.stripePriceId || null
      }))
      .filter((p) => p.id && p.price > 0);
  } catch (error) {
    console.warn('Chargement Stripe indisponible, fallback local utilisé.', error);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

function saveState() {
  localStorage.setItem('amale_cart', JSON.stringify(state.cart));
  localStorage.setItem('amale_favorites', JSON.stringify(state.favorites));
  localStorage.setItem('amale_selected_checkout', JSON.stringify(state.selectedForCheckout));
  localStorage.setItem('amale_shipping_country', state.shippingCountry);
}

function isSelectedForCheckout(productId) {
  const key = String(productId);
  if (!(key in state.selectedForCheckout)) return true;
  return Boolean(state.selectedForCheckout[key]);
}

function setSelectedForCheckout(productId, selected) {
  state.selectedForCheckout[String(productId)] = Boolean(selected);
  saveState();
}

function syncSelectionStateWithCart() {
  const cartIds = new Set(state.cart.map((item) => String(item.id)));
  state.cart.forEach((item) => {
    const key = String(item.id);
    if (!(key in state.selectedForCheckout)) {
      state.selectedForCheckout[key] = true;
    }
  });

  Object.keys(state.selectedForCheckout).forEach((key) => {
    if (!cartIds.has(key)) delete state.selectedForCheckout[key];
  });
}

function getSelectedCartLines() {
  return state.cart.filter((line) => isSelectedForCheckout(line.id));
}

function getShippingOption(countryCode) {
  const code = String(countryCode || '').toUpperCase();
  return SHIPPING_OPTIONS[code] || SHIPPING_OPTIONS.FR;
}

function ensureShippingSelector() {
  const footer = cartTotal?.closest('.cart-footer');
  const totalRow = cartTotal?.closest('.cart-total-row');
  if (!footer || !totalRow) return;

  let wrap = document.getElementById('cartShippingWrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'cartShippingWrap';
    wrap.className = 'cart-shipping-wrap';
    wrap.innerHTML = `
      <label for="cartShippingCountry">Pays de livraison</label>
      <select id="cartShippingCountry"></select>
      <div class="cart-shipping-row">
        <span id="cartShippingLabel">Livraison</span>
        <strong id="cartShippingAmount">0 €</strong>
      </div>
    `;
    footer.insertBefore(wrap, totalRow);
  }

  const select = document.getElementById('cartShippingCountry');
  if (select && !select.dataset.ready) {
    select.innerHTML = Object.entries(SHIPPING_OPTIONS)
      .map(([code, option]) => `<option value="${code}">${option.label}</option>`)
      .join('');
    select.dataset.ready = 'true';
    select.addEventListener('change', () => {
      state.shippingCountry = select.value;
      saveState();
      renderCart();
    });
  }

  const validCountry = SHIPPING_OPTIONS[state.shippingCountry] ? state.shippingCountry : 'TD';
  state.shippingCountry = validCountry;
  if (select) select.value = validCountry;
}

function closeAllPanels() {
  [menuPanel, searchPanel, cartDrawer, chatPanel].forEach((el) => el.classList.remove('open'));
  backdrop.classList.remove('open');
}

function openPanel(panel) {
  closeAllPanels();
  panel.classList.add('open');
  backdrop.classList.add('open');
}

function updateNavState() {
  const currentY = window.scrollY;

  if (currentY > 24) topNav.classList.add('compact');
  else topNav.classList.remove('compact');

  if (isHomePage) {
    topNav.classList.toggle('over-hero', currentY < 70);
  }

  if (currentY > lastY && currentY > 160) {
    hideOffset += currentY - lastY;
    if (hideOffset > 30) topNav.classList.add('hide');
  } else {
    hideOffset = 0;
    topNav.classList.remove('hide');
  }

  lastY = currentY;
  animateHeroOnScroll();
}

function animateHeroOnScroll() {
  if (!isHomePage || !heroSection || !heroVideo) return;

  const maxScroll = Math.max(window.innerHeight * 0.9, 1);
  const progress = Math.min(window.scrollY / maxScroll, 1);
  const scale = 1.08 + (progress * 0.08);
  const shiftY = progress * 26;

  heroVideo.style.transform = `translateY(${shiftY}px) scale(${scale})`;

  if (heroOverlay) {
    const overlayOpacity = 1 - (progress * 0.9);
    const overlayShift = progress * 22;
    heroOverlay.style.opacity = String(Math.max(overlayOpacity, 0));
    heroOverlay.style.transform = `translate(-50%, ${overlayShift}px)`;
  }
}

function renderProducts(targetEl, list = products) {
  if (!targetEl) return;

  targetEl.innerHTML = list.map((p) => `
    <article class="product-card" data-id="${p.id}">
      <div class="product-visual"><img src="${p.image}" alt="${p.name}" /></div>
      <p class="product-name">${p.name}</p>
      <p class="product-price">1 article: ${euro(p.price)}</p>
      <p class="product-promo">2 articles: ${euro(totalPriceForQty(p.price, 2))} <span>-20%</span></p>
    </article>`).join('');

  targetEl.querySelectorAll('.product-card').forEach((card) => {
    card.addEventListener('click', () => openProduct(card.dataset.id));
  });
}

function openProduct(id) {
  const p = products.find((x) => sameId(x.id, id));
  if (!p) return;
  const isFav = state.favorites.some((favId) => sameId(favId, p.id));

  modalCard.innerHTML = `
    <div class="panel-head">
      <h2>Détail produit</h2>
      <button class="panel-close" id="closeModalBtn">×</button>
    </div>
    <div class="modal-inner">
      <img src="${p.image}" alt="${p.name}" />
      <div class="modal-text">
        <h3>${p.name}</h3>
        <p>${p.story}</p>
        <p><strong>1 article:</strong> ${euro(p.price)}</p>
        <p><strong>2 articles:</strong> ${euro(totalPriceForQty(p.price, 2))} (-20%)</p>
        <button class="primary-btn" id="addToCartBtn">Ajouter au panier</button>
        <button class="primary-btn alt-btn" id="favoriteToggleBtn">${isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}</button>
      </div>
    </div>`;

  productModal.classList.add('open');
  document.getElementById('closeModalBtn').addEventListener('click', () => productModal.classList.remove('open'));
  document.getElementById('addToCartBtn').addEventListener('click', () => {
    addToCart(p.id);
    productModal.classList.remove('open');
    openPanel(cartDrawer);
  });
  document.getElementById('favoriteToggleBtn').addEventListener('click', () => {
    toggleFavorite(p.id);
    productModal.classList.remove('open');
    showFavorites();
  });
}

function toggleFavorite(productId) {
  if (state.favorites.some((id) => sameId(id, productId))) {
    state.favorites = state.favorites.filter((id) => !sameId(id, productId));
  } else {
    state.favorites.push(String(productId));
  }
  saveState();
}

function addToCart(productId) {
  const found = state.cart.find((item) => sameId(item.id, productId));
  if (found) {
    found.qty = (Number(found.qty) || 0) + 1;
  } else {
    state.cart.push({ id: String(productId), qty: 1 });
  }
  saveState();
  renderCart();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => !sameId(item.id, productId));
  saveState();
  renderCart();
}

function changeQty(productId, delta) {
  const item = state.cart.find((x) => sameId(x.id, productId));
  if (!item) return;
  item.qty = (Number(item.qty) || 0) + delta;
  if (item.qty <= 0) {
    removeFromCart(productId);
    return;
  }
  saveState();
  renderCart();
}

function sanitizeCartAgainstProducts() {
  const quantityById = new Map();

  state.cart.forEach((raw) => {
    const id = String(raw?.id || '').trim();
    if (!id) return;
    const productExists = products.some((p) => sameId(p.id, id));
    if (!productExists) return;

    const qty = Math.max(1, Math.trunc(Number(raw?.qty) || 1));
    quantityById.set(id, (quantityById.get(id) || 0) + qty);
  });

  const normalized = Array.from(quantityById.entries()).map(([id, qty]) => ({ id, qty }));
  const before = JSON.stringify(state.cart);
  const after = JSON.stringify(normalized);
  state.cart = normalized;
  if (before !== after) saveState();
}

function renderCart() {
  sanitizeCartAgainstProducts();
  syncSelectionStateWithCart();

  const allSelected = state.cart.length > 0 && state.cart.every((line) => isSelectedForCheckout(line.id));
  const lines = state.cart.map((line) => {
    const p = products.find((x) => sameId(x.id, line.id));
    if (!p) return '';
    const promoActive = line.qty >= PROMO_QTY;
    const lineTotal = totalPriceForQty(p.price, line.qty);
    return `
      <div class="cart-row">
        <label class="cart-select-item">
          <input type="checkbox" data-select-item="${p.id}" ${isSelectedForCheckout(p.id) ? 'checked' : ''} />
        </label>
        <div class="cart-item-main">
          <img class="cart-item-thumb" src="${p.image}" alt="${p.name}" />
          <p class="cart-item-title">${p.name}${promoActive ? ' · Offre -20% appliquée' : ''}</p>
        </div>
        <div>
          <button class="qty-btn" data-minus="${p.id}">−</button>
          <span>${line.qty}</span>
          <button class="qty-btn" data-plus="${p.id}">+</button>
        </div>
        <p>${euro(lineTotal)}</p>
        <button data-remove="${p.id}">Supprimer</button>
      </div>`;
  }).join('');

  cartItems.innerHTML = state.cart.length
    ? `
      <div class="cart-select-row">
        <label>
          <input type="checkbox" id="cartSelectAll" ${allSelected ? 'checked' : ''} />
          Tout sélectionner
        </label>
      </div>
      ${lines}`
    : '<p>Votre panier est vide.</p>';

  const subtotal = getSelectedCartLines().reduce((sum, line) => {
    const p = products.find((x) => sameId(x.id, line.id));
    return sum + (p ? totalPriceForQty(p.price, line.qty) : 0);
  }, 0);
  cartTotal.textContent = euro(subtotal);
  cartCount.textContent = String(state.cart.reduce((sum, line) => sum + (Number(line.qty) || 0), 0));
  const selectedLines = getSelectedCartLines();
  if (checkoutBtn) {
    checkoutBtn.disabled = !selectedLines.length;
    checkoutBtn.textContent = selectedLines.length ? 'Continuer' : 'Sélectionnez un article';
  }

  cartItems.querySelectorAll('[data-minus]').forEach((btn) => {
    btn.addEventListener('click', () => changeQty(btn.dataset.minus, -1));
  });
  cartItems.querySelectorAll('[data-plus]').forEach((btn) => {
    btn.addEventListener('click', () => changeQty(btn.dataset.plus, 1));
  });
  cartItems.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => removeFromCart(btn.dataset.remove));
  });
  cartItems.querySelectorAll('[data-select-item]').forEach((input) => {
    input.addEventListener('change', () => {
      setSelectedForCheckout(input.dataset.selectItem, input.checked);
      renderCart();
    });
  });
  const selectAllInput = document.getElementById('cartSelectAll');
  if (selectAllInput) {
    selectAllInput.addEventListener('change', () => {
      state.cart.forEach((line) => {
        state.selectedForCheckout[String(line.id)] = selectAllInput.checked;
      });
      saveState();
      renderCart();
    });
  }
}

function renderSearchResults(value) {
  const q = value.trim().toLowerCase();
  if (!q) {
    searchResults.innerHTML = '<p class="search-item">Tapez un nom de crème de chebe.</p>';
    return;
  }

  const filtered = products.filter((p) => p.name.toLowerCase().includes(q));
  searchResults.innerHTML = filtered.length
    ? filtered.map((p) => `<div class="search-item"><button data-open="${p.id}">${p.name}</button></div>`).join('')
    : '<p class="search-item">Aucun résultat.</p>';

  searchResults.querySelectorAll('[data-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProduct(btn.dataset.open);
      closeAllPanels();
    });
  });
}

function showContact() {
  window.location.href = 'contact.html';
}

function showProfile() {
  window.location.href = 'compte.html';
}

function showFavorites() {
  const favProducts = products.filter((p) => state.favorites.some((id) => sameId(id, p.id)));
  modalCard.innerHTML = `
    <div class="panel-head">
      <h2>Favoris</h2>
      <button class="panel-close" id="closeModalBtn">×</button>
    </div>
    <div class="modal-text">
      ${favProducts.length ? favProducts.map((p) => `<p>${p.name}</p>`).join('') : '<p>Aucun favori pour le moment.</p>'}
    </div>`;
  productModal.classList.add('open');
  document.getElementById('closeModalBtn').addEventListener('click', () => productModal.classList.remove('open'));
}

window.addEventListener('scroll', updateNavState, { passive: true });

productModal.addEventListener('click', (e) => {
  if (e.target === productModal) productModal.classList.remove('open');
});

backdrop.addEventListener('click', closeAllPanels);

document.getElementById('menuBtn').addEventListener('click', () => openPanel(menuPanel));
document.getElementById('menuTextBtn').addEventListener('click', () => openPanel(menuPanel));
document.getElementById('searchBtn').addEventListener('click', () => openPanel(searchPanel));
document.getElementById('searchTextBtn').addEventListener('click', () => openPanel(searchPanel));
document.getElementById('cartBtn').addEventListener('click', () => openPanel(cartDrawer));
document.getElementById('cartCloseBtn').addEventListener('click', closeAllPanels);
document.getElementById('contactBtn').addEventListener('click', showContact);
document.getElementById('profileBtn').addEventListener('click', showProfile);
document.getElementById('favoritesBtn').addEventListener('click', showFavorites);
document.getElementById('brandBtn').addEventListener('click', (e) => {
  const onHome = window.location.pathname.endsWith('/') || window.location.pathname.endsWith('/index.html');
  if (onHome) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

document.querySelectorAll('[data-close-panel]').forEach((btn) => {
  btn.addEventListener('click', closeAllPanels);
});
document.querySelectorAll('#menuPanel a').forEach((link) => {
  link.addEventListener('click', () => closeAllPanels());
});

function showSimpleModal(title, lines = []) {
  modalCard.innerHTML = `
    <div class="panel-head">
      <h2>${title}</h2>
      <button class="panel-close" id="closeModalBtn">×</button>
    </div>
    <div class="modal-text">
      ${lines.map((line) => `<p>${line}</p>`).join('')}
    </div>`;
  productModal.classList.add('open');
  document.getElementById('closeModalBtn').addEventListener('click', () => productModal.classList.remove('open'));
}

const checkoutBtn = document.getElementById('checkoutBtn');
if (checkoutBtn) checkoutBtn.textContent = 'Continuer';

checkoutBtn?.addEventListener('click', async () => {
  if (!state.cart.length) {
    showSimpleModal('Panier', ['Votre panier est vide.', 'Ajoutez un article pour continuer.']);
    return;
  }

  const selectedLines = getSelectedCartLines();
  if (!selectedLines.length) {
    showSimpleModal('Panier', ['Aucun article sélectionné.', 'Cochez au moins un article à payer.']);
    return;
  }

  const selectedSnapshot = selectedLines
    .map((line) => {
      const p = products.find((x) => sameId(x.id, line.id));
      if (!p) return null;
      return {
        id: String(p.id),
        qty: Math.max(1, Number(line.qty) || 1),
        name: p.name,
        price: Number(p.price) || 0,
        image: p.image || 'assets/hero-chebe.png',
        stripePriceId: p.stripePriceId || null
      };
    })
    .filter(Boolean);
  localStorage.setItem('amale_checkout_selected_items', JSON.stringify(selectedSnapshot));

  closeAllPanels();
  window.location.href = 'checkout.html';
});

searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
renderSearchResults('');

const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const statusEl = document.getElementById('contactStatus');
    const submitBtn = document.getElementById('contactSubmitBtn');
    const formData = new FormData(contactForm);
    const payload = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      subject: String(formData.get('subject') || '').trim(),
      message: String(formData.get('message') || '').trim()
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Envoi en cours...';
    statusEl.textContent = '';

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Envoi impossible.');

      statusEl.textContent = 'Message envoyé. Un email de confirmation vous a été envoyé.';
      contactForm.reset();
    } catch (error) {
      statusEl.textContent = error.message || 'Impossible d’envoyer le message.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Envoyer';
    }
  });
}

const chatAnswers = {
  ingredients: 'Le chébé est une poudre végétale traditionnellement mélangée à des huiles ou du karité pour protéger les longueurs.',
  usage: 'Appliquez surtout sur les longueurs puis maintenez un coiffage protecteur (tresses, sections) pour limiter la casse.',
  origine: 'Le chébé vient du Tchad et est utilisé depuis des générations, notamment par les femmes Bassara Arabs.'
};

document.getElementById('chatBtn').addEventListener('click', () => {
  chatPanel.classList.toggle('open');
});
document.getElementById('chatCloseBtn').addEventListener('click', () => chatPanel.classList.remove('open'));
document.querySelectorAll('[data-chat]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById('chatAnswer').textContent = chatAnswers[btn.dataset.chat] || '';
  });
});

const revealItems = document.querySelectorAll('.reveal');
if (revealItems.length) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.18 });

  revealItems.forEach((item) => revealObserver.observe(item));
}

async function initStore() {
  await loadProductsFromApi();
  localStorage.setItem('amale_products_cache', JSON.stringify(products));
  const newArrivals = products.filter((p) => p.isNew);
  renderProducts(productsGrid, newArrivals.length ? newArrivals : products.slice(0, 4));
  renderProducts(allProductsGrid, products);
  renderSearchResults(searchInput.value || '');
  renderCart();
  updateNavState();

  const checkoutState = new URLSearchParams(window.location.search).get('checkout');
  if (checkoutState === 'success') {
    state.cart = [];
    saveState();
    renderCart();
    showSimpleModal('Paiement confirmé', [
      'Merci. Votre paiement Stripe a bien été validé.',
      'Votre commande est en cours de traitement.'
    ]);
    window.history.replaceState({}, '', window.location.pathname);
  } else if (checkoutState === 'cancel') {
    showSimpleModal('Paiement annulé', [
      'Le paiement a été annulé.',
      'Vous pouvez reprendre votre commande à tout moment.'
    ]);
    window.history.replaceState({}, '', window.location.pathname);
  }
}

initStore();
window.addEventListener('resize', animateHeroOnScroll);
