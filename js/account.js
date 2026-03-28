const accountUserLine = document.getElementById('accountUserLine');
const accountEmail = document.getElementById('accountEmail');
const ordersList = document.getElementById('ordersList');
const sendResetBtn = document.getElementById('sendResetBtn');
const resetStatus = document.getElementById('resetStatus');
const logoutBtn = document.getElementById('logoutBtn');

let currentUser = null;

async function fetchJson(url, options = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    signal: controller.signal
  });
  clearTimeout(timer);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};
  if (!response.ok) {
    let fallback = 'Erreur';
    if (!contentType.includes('application/json')) {
      fallback = response.status === 404
        ? 'API introuvable. Lancez le serveur Node (npm start) puis ouvrez http://localhost:5500.'
        : `Erreur serveur (${response.status}).`;
    }
    const err = new Error(data.error || fallback);
    err.status = response.status;
    throw err;
  }
  return data;
}

function formatMoneyCents(cents, currency = 'EUR') {
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: String(currency || 'EUR').toUpperCase()
    }).format(Number(cents || 0) / 100);
  } catch {
    return `${(Number(cents || 0) / 100).toFixed(2)} EUR`;
  }
}

function renderOrders(orders = []) {
  if (!ordersList) return;

  if (!orders.length) {
    ordersList.innerHTML = '<p class="account-muted">Aucune commande pour le moment.</p>';
    return;
  }

  ordersList.innerHTML = orders.map((order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const date = order.createdAt
      ? new Date(order.createdAt).toLocaleString('fr-FR')
      : 'Date inconnue';

    const lines = items.length
      ? `<ul>${items.map((item) => `<li>${item.name} x${item.quantity} - ${item.amountFormatted || formatMoneyCents(item.amount, order.currency)}</li>`).join('')}</ul>`
      : '<p>Aucun détail article.</p>';

    return `
      <article class="order-card">
        <div class="order-head">
          <h3>Commande ${order.stripeSessionId || order.id}</h3>
          <span>${date}</span>
        </div>
        <p><strong>Total:</strong> ${order.totalAmountFormatted || formatMoneyCents(order.totalAmount, order.currency)}</p>
        <p><strong>Statut paiement:</strong> ${order.paymentStatus || 'inconnu'}</p>
        <p><strong>Suivi:</strong> ${order.fulfillmentStatus || 'Préparation en cours'}</p>
        ${lines}
      </article>
    `;
  }).join('');
}

async function loadSessionUser() {
  const data = await fetchJson('/api/auth/me');
  return data.user;
}

async function loadAccount() {
  try {
    const sessionUser = await loadSessionUser();
    const profileData = await fetchJson('/api/account/profile');
    currentUser = profileData.user || sessionUser;

    const displayName = currentUser?.name || sessionUser?.name || 'Compte AMALE';
    const displayEmail = currentUser?.email || sessionUser?.email || '';

    accountUserLine.textContent = `${displayName}${displayEmail ? ` · ${displayEmail}` : ''}`;
    accountEmail.textContent = displayEmail || 'Email indisponible';
  } catch (error) {
    if (error.status === 401) {
      window.location.href = 'connexion.html';
      return;
    }
    accountUserLine.textContent = 'Impossible de charger votre compte pour le moment.';
    accountEmail.textContent = 'Erreur de chargement';
    return;
  }

  try {
    const data = await fetchJson('/api/account/orders');
    renderOrders(data.orders || []);
  } catch (_error) {
    renderOrders([]);
  }
}

if (sendResetBtn) {
  sendResetBtn.addEventListener('click', async () => {
    resetStatus.textContent = '';

    try {
      await fetchJson('/api/account/request-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: window.location.origin
        })
      });
      resetStatus.textContent = 'Un lien vous a été envoyé par email.';
    } catch (error) {
      if (error.status === 401) {
        window.location.href = 'connexion.html';
        return;
      }
      resetStatus.textContent = error.message;
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = 'connexion.html';
  });
}

loadAccount();
