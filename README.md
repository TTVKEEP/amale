# ✨ Auréa — Boutique Capillaire de Luxe

Site e-commerce complet pour une marque de soins capillaires haut de gamme.

---

## 📁 Structure du projet

```
aurea/
├── index.html              ← Page d'accueil
├── css/
│   ├── style.css           ← Styles globaux (nav, panier, footer, boutons…)
│   ├── home.css            ← Styles spécifiques à la home
│   └── shop.css            ← Styles boutique + page produit
├── js/
│   ├── app.js              ← Logique core : panier, API config, notifications
│   ├── components.js       ← Composants partagés injectés (nav, footer, panier)
│   ├── shop.js             ← Filtres, tri, rendu de la grille produits
│   └── product.js          ← Page détail produit + produits similaires
├── pages/
│   ├── shop.html           ← Page catalogue / boutique
│   └── product.html        ← Page fiche produit
└── assets/                 ← (vide) → placer ici images, logos, icônes
```

---

## 🚀 Lancer en local

**Option 1 — Live Server (VSCode)**
1. Installe l'extension **Live Server**
2. Clic droit sur `index.html` → **Open with Live Server**

**Option 2 — Python**
```bash
python3 -m http.server 3000
# → http://localhost:3000
```

**Option 3 — Node.js**
```bash
npx serve .
```

---

## Stripe Sync (Produits automatiques)

Le site peut maintenant charger automatiquement les produits depuis Stripe via `GET /api/products`.

### 1) Installer les dépendances
```bash
npm install
```

### 2) Configurer les variables d'environnement
```bash
cp .env.example .env
```
Puis dans `.env`, renseigner:
```bash
STRIPE_SECRET_KEY=sk_live_...   # ou sk_test_...
PORT=5500
STRIPE_PRODUCT_SITE_TAG=amale
```

### 3) Lancer le serveur
```bash
npm start
```
Ouvrir ensuite `http://localhost:5500`.

### Comportement
- Si Stripe est configuré, les produits et images viennent de Stripe.
- Si Stripe n'est pas configuré, le site utilise automatiquement les produits locaux de secours.
- Par défaut, seuls les produits Stripe avec `metadata.site=amale` sont affichés.
- Tu peux aussi filtrer explicitement avec `STRIPE_PRODUCT_INCLUDE_IDS` ou masquer avec `STRIPE_PRODUCT_EXCLUDE_IDS`.

### Champs Stripe recommandés
- `Product.name` → nom affiché
- `Product.description` → description courte
- `Product.images[0]` → image produit
- `Default price` → prix affiché
- `Product.metadata.is_new=true` → badge nouveauté
- `Product.metadata.ingredients` → liste séparée par virgules
- `Product.metadata.benefits` → liste séparée par virgules

---

## 🔌 Connecter une API

Tout est préparé dans `js/app.js` :

```js
const API = {
  baseUrl: 'https://api.aurea-shop.fr',  // ← Ton URL backend
  apiKey: 'sk_live_...',                   // ← Ta clé API

  // Endpoints déjà définis :
  async getProducts()      { ... }   // GET /products
  async getProduct(id)     { ... }   // GET /products/:id
  async createOrder(data)  { ... }   // POST /orders
  async subscribe(email)   { ... }   // POST /newsletter
};
```

### Remplacer les données démo par l'API

Dans `js/app.js`, les produits sont dans `const PRODUCTS = [...]`.  
Pour charger depuis l'API, remplace dans `js/shop.js` :

```js
// AVANT (démo)
document.addEventListener('DOMContentLoaded', () => {
  renderProducts();
});

// APRÈS (API)
document.addEventListener('DOMContentLoaded', async () => {
  const data = await API.getProducts();
  if (data) Object.assign(PRODUCTS, data); // remplace le tableau
  renderProducts();
});
```

### Paiement (Stripe, etc.)

Dans `js/app.js`, fonction `checkout()` :

```js
async function checkout() {
  const session = await API.createOrder({
    items: cart.map(i => ({ id: i.id, qty: i.qty })),
    successUrl: window.location.origin + '/merci.html',
    cancelUrl: window.location.href
  });
  window.location.href = session.checkoutUrl; // redirect Stripe
}
```

---

## 🎨 Personnaliser les couleurs

Dans `css/style.css`, modifie les variables CSS :

```css
:root {
  --gold: #c9a84c;        /* Couleur principale dorée */
  --gold-light: #e8d5a3;  /* Variante claire */
  --noir: #0e0c08;        /* Fond principal */
  --noir-2: #1a1710;      /* Fond secondaire */
  --cream: #faf7f0;       /* Texte clair */
  --text-pale: #c8b98a;   /* Texte secondaire */
  --text-dim: #8a7d60;    /* Texte tertiaire */
}
```

---

## 🛒 Fonctionnalités incluses

- ✅ Panier persistant (localStorage)
- ✅ Filtre par catégorie (huiles, masques, shampooings, soins)
- ✅ Tri (prix, note, avis)
- ✅ Page fiche produit avec volumes sélectionnables
- ✅ Produits similaires
- ✅ Notification toast
- ✅ Newsletter
- ✅ Nav responsive
- ✅ Footer complet
- ✅ Marquee animé

---

## 📦 Ajouter des produits

Dans `js/app.js`, dans le tableau `PRODUCTS`, ajoute :

```js
{
  id: 10,                          // ID unique
  name: "Nom du produit",
  tagline: "Sous-titre court",
  category: "huile",               // huile | masque | shampooing | soin
  emoji: "🌹",                     // Icône (remplacer par <img> pour vraies photos)
  price: 55,
  badge: "new",                    // new | bestseller | limited | "" (vide = aucun)
  rating: 4.7,
  reviews: 128,
  volumes: ["50ml", "100ml"],
  description: "Description longue...",
  benefits: ["Bénéfice 1", "Bénéfice 2"],
  ingredients: "Liste INCI..."
}
```

---

## 🖼️ Remplacer les emojis par de vraies photos

Dans `css/shop.css`, les `.product-emoji` sont des `font-size: 80px`.  
Pour utiliser de vraies images, dans `js/shop.js` modifie le template HTML :

```js
// Remplace : <div class="product-emoji">${p.emoji}</div>
// Par :
`<img src="../assets/products/${p.id}.jpg" alt="${p.name}" style="width:60%;height:60%;object-fit:contain"/>`
```

Puis dépose les images dans `assets/products/` au format `1.jpg`, `2.jpg`, etc.

---

## 📝 Stack

- HTML / CSS / JS vanilla — aucune dépendance
- Fonts : Cormorant Garamond + Jost (Google Fonts)
- Panier : localStorage
- Design : CSS variables, thème sombre luxe doré
