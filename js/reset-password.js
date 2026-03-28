const resetForm = document.getElementById('resetPasswordForm');
const statusEl = document.getElementById('resetPasswordStatus');
const token = new URLSearchParams(window.location.search).get('token') || '';

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Erreur');
  return data;
}

if (!token && statusEl) {
  statusEl.textContent = 'Lien invalide. Demandez un nouvel email de réinitialisation.';
}

if (resetForm) {
  resetForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusEl.textContent = '';

    if (!token) {
      statusEl.textContent = 'Lien invalide. Demandez un nouvel email de réinitialisation.';
      return;
    }

    const formData = new FormData(resetForm);
    const password = String(formData.get('password') || '');
    const confirmPassword = String(formData.get('confirmPassword') || '');

    if (password.length < 8) {
      statusEl.textContent = 'Le mot de passe doit contenir au moins 8 caractères.';
      return;
    }

    if (password !== confirmPassword) {
      statusEl.textContent = 'Les mots de passe ne correspondent pas.';
      return;
    }

    try {
      await fetchJson('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      statusEl.textContent = 'Mot de passe mis à jour. Redirection vers la connexion...';
      setTimeout(() => {
        window.location.href = 'connexion.html';
      }, 1000);
    } catch (error) {
      statusEl.textContent = error.message;
    }
  });
}
