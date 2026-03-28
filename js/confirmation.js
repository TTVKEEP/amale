function cleanupPurchasedItems() {
  const snapshot = JSON.parse(localStorage.getItem('amale_checkout_selected_items') || '[]');
  const selectedIds = new Set(snapshot.map((line) => String(line.id || '')).filter(Boolean));

  if (selectedIds.size) {
    const cart = JSON.parse(localStorage.getItem('amale_cart') || '[]');
    const nextCart = cart.filter((line) => !selectedIds.has(String(line.id)));
    localStorage.setItem('amale_cart', JSON.stringify(nextCart));

    const selectedMap = JSON.parse(localStorage.getItem('amale_selected_checkout') || '{}');
    selectedIds.forEach((id) => {
      delete selectedMap[id];
    });
    localStorage.setItem('amale_selected_checkout', JSON.stringify(selectedMap));
  }

  localStorage.removeItem('amale_checkout_selected_items');
}

function showSessionId() {
  const label = document.getElementById('confirmSession');
  const sessionId = new URLSearchParams(window.location.search).get('session_id');
  if (sessionId) {
    label.textContent = `N° de commande: ${sessionId}`;
  }
}

function spawnConfetti() {
  const layer = document.getElementById('confettiLayer');
  if (!layer) return;

  const pieces = 34;
  for (let i = 0; i < pieces; i += 1) {
    const node = document.createElement('span');
    node.className = 'confetti-piece';
    node.style.left = `${Math.random() * 100}%`;
    node.style.animationDelay = `${(Math.random() * 0.7).toFixed(2)}s`;
    node.style.animationDuration = `${(2.2 + Math.random() * 1.6).toFixed(2)}s`;
    layer.appendChild(node);
  }
}

cleanupPurchasedItems();
showSessionId();
spawnConfetti();
