const PROMO_QTY = 2;
const PROMO_RATE = 0.2;
const SHIPPING_OPTIONS = {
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

const checkoutItemsEl = document.getElementById('checkoutItems');
const checkoutCountry = document.getElementById('checkoutCountry');
const subtotalEl = document.getElementById('checkoutSubtotal');
const shippingEl = document.getElementById('checkoutShipping');
const shippingLabelEl = document.getElementById('checkoutShippingLabel');
const totalEl = document.getElementById('checkoutTotal');
const payBtn = document.getElementById('payBtn');
const statusEl = document.getElementById('checkoutStatus');

let products = [];
let selectedLines = [];
let shippingCountry = localStorage.getItem('amale_shipping_country') || 'FR';

function euro(v) {
  return `${Number(v || 0).toFixed(2).replace('.', ',')} €`;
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

function getShippingOption(countryCode) {
  const code = String(countryCode || '').toUpperCase();
  return SHIPPING_OPTIONS[code] || SHIPPING_OPTIONS.FR;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Erreur');
  return data;
}

async function loadProducts() {
  try {
    const data = await fetchJson('/api/products');
    if (Array.isArray(data) && data.length) {
      products = data.map((p) => ({
        id: p.id,
        name: p.name || 'Article AMALE',
        price: Number(p.price) || 0,
        image: p.image || 'assets/hero-chebe.png',
        stripePriceId: p.stripePriceId || null
      }));
      localStorage.setItem('amale_products_cache', JSON.stringify(products));
      return;
    }
  } catch (_error) {
    // fallback cache
  }

  const cache = JSON.parse(localStorage.getItem('amale_products_cache') || '[]');
  products = Array.isArray(cache) ? cache : [];
}

function buildSelectedLines() {
  const frozenSelection = JSON.parse(localStorage.getItem('amale_checkout_selected_items') || '[]');
  if (Array.isArray(frozenSelection) && frozenSelection.length) {
    selectedLines = frozenSelection
      .map((line) => ({
        id: String(line.id || ''),
        qty: Math.max(1, Number(line.qty) || 1),
        name: String(line.name || 'Article AMALE'),
        price: Number(line.price) || 0,
        image: String(line.image || 'assets/hero-chebe.png'),
        stripePriceId: line.stripePriceId ? String(line.stripePriceId) : null
      }))
      .filter((line) => line.id);
    return;
  }

  const cart = JSON.parse(localStorage.getItem('amale_cart') || '[]');
  const selectedMap = JSON.parse(localStorage.getItem('amale_selected_checkout') || '{}');

  selectedLines = cart
    .filter((line) => {
      const key = String(line.id);
      return key in selectedMap ? Boolean(selectedMap[key]) : true;
    })
    .map((line) => {
      const product = products.find((p) => sameId(p.id, line.id));
      if (!product) return null;
      return {
        id: String(line.id),
        qty: Math.max(1, Number(line.qty) || 1),
        ...product
      };
    })
    .filter(Boolean);
}

function renderSummary() {
  if (!selectedLines.length) {
    checkoutItemsEl.innerHTML = '<p class="account-muted">Aucun article sélectionné. Retournez au panier pour cocher des articles.</p>';
    payBtn.disabled = true;
    subtotalEl.textContent = euro(0);
    shippingEl.textContent = euro(0);
    totalEl.textContent = euro(0);
    return;
  }

  checkoutItemsEl.innerHTML = selectedLines.map((line) => {
    const lineTotal = totalPriceForQty(line.price, line.qty);
    return `
      <div class="checkout-item-row">
        <img class="checkout-item-thumb" src="${line.image}" alt="${line.name}" />
        <div>
          <p class="checkout-item-name">${line.name}</p>
          <p class="account-muted">Qté: ${line.qty}${line.qty >= PROMO_QTY ? ' · -20% appliqué' : ''}</p>
        </div>
        <strong>${euro(lineTotal)}</strong>
      </div>
    `;
  }).join('');

  const subtotal = selectedLines.reduce((sum, line) => sum + totalPriceForQty(line.price, line.qty), 0);
  const shipping = getShippingOption(shippingCountry);
  const total = subtotal + shipping.fee;

  subtotalEl.textContent = euro(subtotal);
  shippingLabelEl.textContent = `Livraison (${shipping.label})`;
  shippingEl.textContent = euro(shipping.fee);
  totalEl.textContent = euro(total);
  payBtn.disabled = false;
}

function initCountrySelect() {
  checkoutCountry.innerHTML = Object.entries(SHIPPING_OPTIONS)
    .map(([code, option]) => `<option value="${code}">${option.label}</option>`)
    .join('');

  if (!SHIPPING_OPTIONS[shippingCountry]) shippingCountry = 'FR';
  checkoutCountry.value = shippingCountry;

  checkoutCountry.addEventListener('change', () => {
    shippingCountry = checkoutCountry.value;
    localStorage.setItem('amale_shipping_country', shippingCountry);
    renderSummary();
  });
}

function handlePostCheckoutState() {
  const state = new URLSearchParams(window.location.search).get('checkout');
  if (!state) return;

  if (state === 'success') {
    const cart = JSON.parse(localStorage.getItem('amale_cart') || '[]');
    const selectedMap = JSON.parse(localStorage.getItem('amale_selected_checkout') || '{}');
    const selectedIds = new Set(
      Object.entries(selectedMap)
        .filter(([, selected]) => Boolean(selected))
        .map(([id]) => String(id))
    );

    const nextCart = cart.filter((line) => !selectedIds.has(String(line.id)));
    localStorage.setItem('amale_cart', JSON.stringify(nextCart));

    selectedIds.forEach((id) => {
      delete selectedMap[id];
    });
    localStorage.setItem('amale_selected_checkout', JSON.stringify(selectedMap));
    localStorage.removeItem('amale_checkout_selected_items');

    statusEl.textContent = 'Paiement confirmé. Votre commande est en cours de préparation.';
  }

  if (state === 'cancel') {
    statusEl.textContent = 'Paiement annulé. Vous pouvez réessayer.';
  }

  window.history.replaceState({}, '', window.location.pathname);
}

payBtn.addEventListener('click', async () => {
  if (!selectedLines.length) {
    statusEl.textContent = 'Aucun article sélectionné.';
    return;
  }

  payBtn.disabled = true;
  const initialLabel = payBtn.textContent;
  payBtn.textContent = 'Redirection Stripe...';
  statusEl.textContent = '';

  try {
    await fetchJson('/api/auth/me');

    const items = selectedLines.map((line) => ({
      id: line.id,
      stripePriceId: line.stripePriceId || null,
      qty: line.qty
    }));

    const response = await fetch('/api/create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        shippingCountry,
        origin: window.location.origin,
        successUrl: `${window.location.origin}/confirmation.html?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${window.location.origin}/checkout.html?checkout=cancel`
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.url) {
      throw new Error(data.error || 'Impossible de lancer le paiement Stripe.');
    }

    window.location.href = data.url;
  } catch (error) {
    if (String(error.message || '').includes('Non connecté') || String(error.message || '').includes('Connexion requise')) {
      statusEl.textContent = 'Connexion requise. Redirection...';
      setTimeout(() => {
        window.location.href = 'connexion.html';
      }, 800);
      return;
    }

    statusEl.textContent = error.message || 'Erreur de paiement.';
    payBtn.disabled = false;
    payBtn.textContent = initialLabel;
  }
});

async function initCheckout() {
  handlePostCheckoutState();
  initCountrySelect();
  await loadProducts();
  buildSelectedLines();
  renderSummary();
}

initCheckout();
