async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Erreur');
  return data;
}

async function refreshSession() {
  const sessionInfo = document.getElementById('sessionInfo');
  if (!sessionInfo) return;
  try {
    const data = await fetchJson('/api/auth/me');
    sessionInfo.textContent = `Connecté: ${data.user.name} (${data.user.email}) - rôle: ${data.user.role}`;
  } catch {
    sessionInfo.textContent = 'Aucune session active.';
  }
}

async function redirectIfAlreadyLoggedIn() {
  const path = window.location.pathname || '';
  const isAuthPage = path.endsWith('/connexion.html') || path.endsWith('/inscription.html') || path.endsWith('/auth.html');
  if (!isAuthPage) return;

  try {
    const data = await fetchJson('/api/auth/me');
    if (data?.user?.id) {
      window.location.href = 'compte.html';
    }
  } catch (_error) {
    // not connected, stay on auth page
  }
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  const status = document.getElementById('loginStatus');
  if (status) status.textContent = '';

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    const formData = new FormData(loginForm);
    try {
      await fetchJson('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: String(formData.get('email') || ''),
          password: String(formData.get('password') || '')
        })
      });
      window.location.href = 'index.html';
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  const status = document.getElementById('registerStatus');
  if (status) status.textContent = '';

  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    const formData = new FormData(registerForm);
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    try {
      await fetchJson('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(formData.get('name') || ''),
          email,
          password
        })
      });
      await fetchJson('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password
        })
      });
      window.location.href = 'index.html';
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    await refreshSession();
  });
}

refreshSession();
redirectIfAlreadyLoggedIn();
