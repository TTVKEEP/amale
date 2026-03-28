const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const Stripe = require('stripe');
const nodemailer = require('nodemailer');
const fs = require('fs/promises');
const crypto = require('crypto');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5500);

const stripeSecret = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecret ? new Stripe(stripeSecret) : null;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const SITE_URL = String(process.env.SITE_URL || `http://localhost:${PORT}`).trim();
const PROMO_QTY = 2;
const PROMO_RATE = 0.2;
const SHIPPING_FEES_BY_COUNTRY = {
  // Estimations Colissimo 2026 au départ de la France (colis env. 1kg)
  FR: { amount: 959, label: 'France' },
  BE: { amount: 1367, label: 'Belgique' },
  DE: { amount: 1367, label: 'Allemagne' },
  ES: { amount: 1367, label: 'Espagne' },
  IT: { amount: 1367, label: 'Italie' },
  PT: { amount: 1367, label: 'Portugal' },
  NL: { amount: 1367, label: 'Pays-Bas' },
  LU: { amount: 1367, label: 'Luxembourg' },
  IE: { amount: 1367, label: 'Irlande' },
  AT: { amount: 1367, label: 'Autriche' },
  PL: { amount: 1367, label: 'Pologne' },
  SE: { amount: 1367, label: 'Suède' },
  DK: { amount: 1367, label: 'Danemark' },
  GR: { amount: 1367, label: 'Grèce' },
  CH: { amount: 1636, label: 'Suisse' },
  US: { amount: 3653, label: 'États-Unis' },
  CN: { amount: 4457, label: 'Chine' }
};
const SHIPPING_ALLOWED_COUNTRIES = String(process.env.SHIPPING_ALLOWED_COUNTRIES || Object.keys(SHIPPING_FEES_BY_COUNTRY).join(','))
  .split(',')
  .map((code) => code.trim().toUpperCase())
  .filter(Boolean);
const DEFAULT_SHIPPING_COUNTRY = process.env.DEFAULT_SHIPPING_COUNTRY || 'FR';
const PRODUCT_SITE_TAG = String(process.env.STRIPE_PRODUCT_SITE_TAG || '').trim().toLowerCase();
const PRODUCT_INCLUDE_IDS = String(process.env.STRIPE_PRODUCT_INCLUDE_IDS || '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);
const PRODUCT_EXCLUDE_IDS = String(process.env.STRIPE_PRODUCT_EXCLUDE_IDS || '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);
const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_SECURE = String(process.env.SMTP_SECURE || 'false') === 'true';
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const CONTACT_TO_EMAIL = process.env.CONTACT_TO_EMAIL || 'amale.contact125@gmail.com';
const CONTACT_FROM_EMAIL = process.env.CONTACT_FROM_EMAIL || SMTP_USER || CONTACT_TO_EMAIL;
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'admin@amale.local';
const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD || 'AmaleAdmin2026!';
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const ORDERS_FILE = path.join(__dirname, 'data', 'orders.json');
const PASSWORD_RESETS_FILE = path.join(__dirname, 'data', 'password-resets.json');
const SESSIONS_FILE = path.join(__dirname, 'data', 'sessions.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;
const RESET_TOKEN_TTL_MS = 1000 * 60 * 30;
const WELCOME_IMAGE_FILES = [
  'welcome-1.jpg',
  'welcome-2.jpg',
  'welcome-3.jpg',
  'welcome-4.jpg',
  'welcome-5.jpg',
  'welcome-6.jpg',
  'welcome-7.jpg',
  'welcome-8.jpg',
  'welcome-9.jpg'
];

app.use(express.static(__dirname));

function createMailer() {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
}

const mailer = createMailer();
const sessions = new Map();

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  return raw.split(';').reduce((acc, part) => {
    const [k, ...rest] = part.trim().split('=');
    if (!k) return acc;
    acc[k] = decodeURIComponent(rest.join('=') || '');
    return acc;
  }, {});
}

function setCookie(res, name, value, maxAgeMs) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax'
  ];
  if (maxAgeMs) parts.push(`Max-Age=${Math.floor(maxAgeMs / 1000)}`);
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearCookie(res, name) {
  res.setHeader('Set-Cookie', `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const computed = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(computed, 'hex'));
}

async function ensureUsersFile() {
  await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
  try {
    await fs.access(USERS_FILE);
  } catch {
    const admin = {
      id: crypto.randomUUID(),
      name: 'Superutilisateur AMALE',
      email: SUPERADMIN_EMAIL.toLowerCase(),
      role: 'superadmin',
      stripeCustomerId: null,
      profile: {
        phone: '',
        line1: '',
        line2: '',
        postalCode: '',
        city: '',
        state: '',
        country: DEFAULT_SHIPPING_COUNTRY
      },
      passwordHash: hashPassword(SUPERADMIN_PASSWORD),
      createdAt: new Date().toISOString()
    };
    await fs.writeFile(USERS_FILE, JSON.stringify([admin], null, 2), 'utf8');
  }
}

async function ensureOrdersFile() {
  await fs.mkdir(path.dirname(ORDERS_FILE), { recursive: true });
  try {
    await fs.access(ORDERS_FILE);
  } catch {
    await fs.writeFile(ORDERS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

async function ensurePasswordResetsFile() {
  await fs.mkdir(path.dirname(PASSWORD_RESETS_FILE), { recursive: true });
  try {
    await fs.access(PASSWORD_RESETS_FILE);
  } catch {
    await fs.writeFile(PASSWORD_RESETS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

async function ensureSessionsFile() {
  await fs.mkdir(path.dirname(SESSIONS_FILE), { recursive: true });
  try {
    await fs.access(SESSIONS_FILE);
  } catch {
    await fs.writeFile(SESSIONS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

async function readUsers() {
  await ensureUsersFile();
  const content = await fs.readFile(USERS_FILE, 'utf8');
  return JSON.parse(content);
}

async function writeUsers(users) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

async function readOrders() {
  await ensureOrdersFile();
  const content = await fs.readFile(ORDERS_FILE, 'utf8');
  return JSON.parse(content);
}

async function writeOrders(orders) {
  await fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

async function readPasswordResets() {
  await ensurePasswordResetsFile();
  const content = await fs.readFile(PASSWORD_RESETS_FILE, 'utf8');
  return JSON.parse(content);
}

async function writePasswordResets(tokens) {
  await fs.writeFile(PASSWORD_RESETS_FILE, JSON.stringify(tokens, null, 2), 'utf8');
}

async function loadSessions() {
  await ensureSessionsFile();
  const content = await fs.readFile(SESSIONS_FILE, 'utf8');
  const list = JSON.parse(content);
  sessions.clear();
  const now = Date.now();
  list.forEach((entry) => {
    if (entry && entry.id && entry.user && Number(entry.expiresAt) > now) {
      sessions.set(entry.id, {
        user: entry.user,
        expiresAt: Number(entry.expiresAt)
      });
    }
  });
}

async function saveSessions() {
  const payload = Array.from(sessions.entries()).map(([id, value]) => ({
    id,
    user: value.user,
    expiresAt: value.expiresAt
  }));
  await fs.writeFile(SESSIONS_FILE, JSON.stringify(payload, null, 2), 'utf8');
}

function persistSessionsAsync() {
  saveSessions().catch((error) => {
    console.error('Unable to save sessions:', error.message);
  });
}

function cleanupExpiredSessions() {
  const now = Date.now();
  let changed = false;
  for (const [sid, session] of sessions.entries()) {
    if (!session || Number(session.expiresAt) <= now) {
      sessions.delete(sid);
      changed = true;
    }
  }
  if (changed) persistSessionsAsync();
}

function getSessionUser(req) {
  cleanupExpiredSessions();
  const sid = parseCookies(req).amale_sid;
  if (!sid) return null;
  const session = sessions.get(sid);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(sid);
    persistSessionsAsync();
    return null;
  }
  return session.user;
}

function getDefaultProfile() {
  return {
    phone: '',
    line1: '',
    line2: '',
    postalCode: '',
    city: '',
    state: '',
    country: DEFAULT_SHIPPING_COUNTRY
  };
}

function sanitizeProfile(rawProfile = {}) {
  const current = { ...getDefaultProfile(), ...rawProfile };
  const country = String(current.country || DEFAULT_SHIPPING_COUNTRY).toUpperCase();
  return {
    phone: String(current.phone || '').trim(),
    line1: String(current.line1 || '').trim(),
    line2: String(current.line2 || '').trim(),
    postalCode: String(current.postalCode || '').trim(),
    city: String(current.city || '').trim(),
    state: String(current.state || '').trim(),
    country: SHIPPING_FEES_BY_COUNTRY[country] ? country : DEFAULT_SHIPPING_COUNTRY
  };
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    profile: sanitizeProfile(user.profile)
  };
}

function hasFullAddress(profile) {
  return Boolean(profile.line1 && profile.city && profile.postalCode && profile.country);
}

function toStripeAddress(profile) {
  if (!hasFullAddress(profile)) return undefined;
  return {
    line1: profile.line1,
    line2: profile.line2 || undefined,
    postal_code: profile.postalCode,
    city: profile.city,
    state: profile.state || undefined,
    country: profile.country
  };
}

async function getCurrentUserRecord(req) {
  const sessionUser = getSessionUser(req);
  if (!sessionUser) return null;
  const users = await readUsers();
  return users.find((u) => u.id === sessionUser.id) || null;
}

function parseList(rawValue) {
  if (!rawValue) return [];
  return rawValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

async function findPriceForProduct(product) {
  if (!stripe) return null;

  const allPrices = await stripe.prices.list({
    product: product.id,
    active: true,
    limit: 100
  });

  const oneTimeWithUnit = allPrices.data.find(
    (price) => !price.recurring && Number(price.unit_amount || 0) > 0
  );
  if (oneTimeWithUnit) return oneTimeWithUnit;

  const anyWithUnit = allPrices.data.find(
    (price) => Number(price.unit_amount || 0) > 0
  );
  if (anyWithUnit) return anyWithUnit;

  if (product.default_price && typeof product.default_price === 'object') {
    return product.default_price;
  }
  if (typeof product.default_price === 'string') {
    try {
      const fallback = await stripe.prices.retrieve(product.default_price);
      return Number(fallback?.unit_amount || 0) > 0 ? fallback : null;
    } catch {
      return null;
    }
  }

  return null;
}

function shouldIncludeProduct(product) {
  if (PRODUCT_EXCLUDE_IDS.includes(product.id)) return false;
  if (PRODUCT_INCLUDE_IDS.length) return PRODUCT_INCLUDE_IDS.includes(product.id);
  const siteTag = String(product.metadata?.site || '').toLowerCase();
  if (!PRODUCT_SITE_TAG) return true;
  return siteTag === PRODUCT_SITE_TAG;
}

function formatMoney(cents, currency = 'EUR') {
  const safeCents = Number(cents || 0);
  const safeCurrency = String(currency || 'EUR').toUpperCase();
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: safeCurrency
    }).format(safeCents / 100);
  } catch {
    return `${(safeCents / 100).toFixed(2)} ${safeCurrency}`;
  }
}

function formatAddress(address) {
  if (!address) return 'Non fournie';
  return [
    address.line1,
    address.line2,
    [address.postal_code, address.city].filter(Boolean).join(' '),
    address.state,
    address.country
  ]
    .filter(Boolean)
    .join(', ');
}

function getShippingForCountry(countryCode) {
  const code = String(countryCode || DEFAULT_SHIPPING_COUNTRY).toUpperCase();
  if (SHIPPING_FEES_BY_COUNTRY[code]) return { code, ...SHIPPING_FEES_BY_COUNTRY[code] };
  const fallbackCode = SHIPPING_FEES_BY_COUNTRY[DEFAULT_SHIPPING_COUNTRY]
    ? DEFAULT_SHIPPING_COUNTRY
    : Object.keys(SHIPPING_FEES_BY_COUNTRY)[0];
  return { code: fallbackCode, ...SHIPPING_FEES_BY_COUNTRY[fallbackCode] };
}

function pickRandomWelcomeImagePath() {
  const idx = Math.floor(Math.random() * WELCOME_IMAGE_FILES.length);
  return path.join(__dirname, 'assets', WELCOME_IMAGE_FILES[idx]);
}

async function storeOrderFromCheckoutSession(checkoutSessionId) {
  if (!stripe) return;
  const session = await stripe.checkout.sessions.retrieve(checkoutSessionId, {
    expand: ['line_items.data.price.product']
  });

  const orders = await readOrders();
  if (orders.some((o) => o.stripeSessionId === session.id)) return;

  const lineItems = Array.isArray(session.line_items?.data) ? session.line_items.data : [];
  const mappedItems = lineItems.map((item) => ({
    name: item.description || item.price?.product?.name || 'Article',
    quantity: Number(item.quantity || 1),
    amount: Number(item.amount_total || 0),
    amountFormatted: formatMoney(item.amount_total || 0, session.currency)
  }));

  const order = {
    id: crypto.randomUUID(),
    stripeSessionId: session.id,
    userId: session.metadata?.user_id || null,
    userEmail: session.metadata?.user_email || session.customer_details?.email || null,
    totalAmount: Number(session.amount_total || 0),
    totalAmountFormatted: formatMoney(session.amount_total || 0, session.currency),
    currency: String(session.currency || 'eur').toUpperCase(),
    paymentStatus: session.payment_status,
    fulfillmentStatus: 'Paiement confirmé - préparation en cours',
    shippingCountry: session.metadata?.shipping_country || null,
    createdAt: new Date((session.created || Date.now() / 1000) * 1000).toISOString(),
    customer: {
      name: session.customer_details?.name || session.shipping_details?.name || '',
      email: session.customer_details?.email || '',
      phone: session.customer_details?.phone || '',
      shippingAddress: formatAddress(session.shipping_details?.address),
      billingAddress: formatAddress(session.customer_details?.address)
    },
    items: mappedItems
  };

  orders.unshift(order);
  await writeOrders(orders);
}

async function sendOrderSlipEmail(checkoutSessionId) {
  if (!mailer || !stripe) return;

  const session = await stripe.checkout.sessions.retrieve(checkoutSessionId, {
    expand: ['line_items.data.price.product']
  });

  const lineItems = Array.isArray(session.line_items?.data) ? session.line_items.data : [];
  const lines = lineItems.map((item) => {
    const productName = item.description || item.price?.product?.name || 'Article';
    const quantity = Number(item.quantity || 1);
    const amount = Number(item.amount_total || 0);
    return `- ${productName} x${quantity} -> ${formatMoney(amount, session.currency)}`;
  });

  const customerName = session.customer_details?.name || session.shipping_details?.name || 'Non fourni';
  const customerEmail = session.customer_details?.email || 'Non fourni';
  const customerPhone = session.customer_details?.phone || 'Non fourni';
  const shippingAddress = formatAddress(session.shipping_details?.address);
  const billingAddress = formatAddress(session.customer_details?.address);

  const subject = `[AMALE] Bordereau commande ${session.id}`;
  const body = [
    'Nouvelle commande payee.',
    '',
    `Commande: ${session.id}`,
    `Date: ${new Date((session.created || Date.now() / 1000) * 1000).toLocaleString('fr-FR')}`,
    `Montant total: ${formatMoney(session.amount_total || 0, session.currency)}`,
    '',
    'Coordonnees client:',
    `Nom: ${customerName}`,
    `Email: ${customerEmail}`,
    `Telephone: ${customerPhone}`,
    '',
    `Adresse de livraison: ${shippingAddress}`,
    `Pays de livraison: ${session.shipping_details?.address?.country || session.metadata?.shipping_country || 'Non fourni'}`,
    `Adresse de facturation: ${billingAddress}`,
    '',
    'Articles:',
    ...(lines.length ? lines : ['- Non disponibles']),
    '',
    'Action: preparer et expedier le colis.'
  ].join('\n');

  await mailer.sendMail({
    from: CONTACT_FROM_EMAIL,
    to: CONTACT_TO_EMAIL,
    replyTo: customerEmail !== 'Non fourni' ? customerEmail : undefined,
    subject,
    text: body
  });
}

async function sendCustomerOrderEmail(checkoutSessionId) {
  if (!mailer || !stripe) return;

  const session = await stripe.checkout.sessions.retrieve(checkoutSessionId, {
    expand: ['line_items.data.price.product', 'invoice']
  });

  const customerEmail = session.customer_details?.email;
  if (!customerEmail) return;

  const customerName = session.customer_details?.name || session.shipping_details?.name || 'Cliente AMALE';
  const lineItems = Array.isArray(session.line_items?.data) ? session.line_items.data : [];
  const itemsHtml = lineItems.length
    ? lineItems.map((item) => {
        const name = item.description || item.price?.product?.name || 'Article';
        const qty = Number(item.quantity || 1);
        const total = formatMoney(item.amount_total || 0, session.currency);
        return `<li>${name} x${qty} - ${total}</li>`;
      }).join('')
    : '<li>Détail indisponible</li>';

  let invoiceUrl = '';
  let invoicePdf = '';
  const invoiceFromSession = session.invoice;
  if (invoiceFromSession && typeof invoiceFromSession === 'object') {
    invoiceUrl = invoiceFromSession.hosted_invoice_url || '';
    invoicePdf = invoiceFromSession.invoice_pdf || '';
  } else if (typeof invoiceFromSession === 'string') {
    try {
      const invoice = await stripe.invoices.retrieve(invoiceFromSession);
      invoiceUrl = invoice.hosted_invoice_url || '';
      invoicePdf = invoice.invoice_pdf || '';
    } catch (error) {
      console.warn('Unable to retrieve invoice for customer email:', error.message);
    }
  }

  let receiptUrl = '';
  if (session.payment_intent) {
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(
        typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent.id,
        { expand: ['latest_charge'] }
      );
      receiptUrl = paymentIntent.latest_charge?.receipt_url || '';
    } catch (error) {
      console.warn('Unable to retrieve receipt for customer email:', error.message);
    }
  }

  const accountUrl = `${process.env.PUBLIC_SITE_URL || `http://localhost:${PORT}`}/compte.html`;
  const total = formatMoney(session.amount_total || 0, session.currency);

  const links = [];
  if (invoiceUrl) links.push(`<p><a href="${invoiceUrl}">Voir la facture Stripe</a></p>`);
  if (invoicePdf) links.push(`<p><a href="${invoicePdf}">Télécharger la facture (PDF)</a></p>`);
  if (receiptUrl) links.push(`<p><a href="${receiptUrl}">Voir le reçu de paiement</a></p>`);

  await mailer.sendMail({
    from: CONTACT_FROM_EMAIL,
    to: customerEmail,
    subject: 'AMALE - Commande confirmée et suivi',
    text: [
      `Bonjour ${customerName},`,
      '',
      'Votre commande AMALE est confirmée.',
      `Numéro de commande: ${session.id}`,
      `Montant payé: ${total}`,
      '',
      'Statut de suivi: Paiement confirmé, préparation en cours.',
      `Suivi de votre commande: ${accountUrl}`,
      '',
      invoiceUrl ? `Facture Stripe: ${invoiceUrl}` : '',
      invoicePdf ? `Facture PDF: ${invoicePdf}` : '',
      receiptUrl ? `Reçu de paiement: ${receiptUrl}` : '',
      '',
      'Merci pour votre confiance,',
      'AMALE'
    ].filter(Boolean).join('\n'),
    html: `
      <div style="font-family: Jost, Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #ffffff; color: #000000; padding: 24px;">
        <h1 style="font-family: 'Cormorant Garamond', 'Times New Roman', serif; font-size: 36px; margin: 0 0 10px;">Commande confirmée</h1>
        <p style="color:#555; line-height:1.7;">Bonjour ${customerName},</p>
        <p style="color:#555; line-height:1.7;">Votre commande <strong>${session.id}</strong> a bien été payée. Montant total: <strong>${total}</strong>.</p>
        <p style="color:#555; line-height:1.7;"><strong>Suivi:</strong> Paiement confirmé, préparation en cours.</p>
        <p style="margin: 16px 0;">
          <a href="${accountUrl}" style="display:inline-block; padding: 12px 20px; background:#000; color:#fff; text-decoration:none;">Suivre ma commande</a>
        </p>
        ${links.join('')}
        <hr style="border:none; border-top:1px solid #e9e9e9; margin:18px 0;" />
        <p style="color:#555; margin:0 0 6px;"><strong>Articles commandés:</strong></p>
        <ul style="color:#555; line-height:1.7; margin:0 0 8px 18px; padding:0;">${itemsHtml}</ul>
      </div>
    `
  });
}

app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ error: 'Webhook Stripe non configuré.' });
  }

  const signature = req.headers['stripe-signature'];
  if (!signature) {
    return res.status(400).json({ error: 'Signature Stripe manquante.' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error('Stripe webhook signature failed:', error.message);
    return res.status(400).json({ error: 'Signature Stripe invalide.' });
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      if (session.payment_status === 'paid') {
        await Promise.all([
          sendOrderSlipEmail(session.id),
          storeOrderFromCheckoutSession(session.id),
          sendCustomerOrderEmail(session.id)
        ]);
      }
    }

    return res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook handling failed:', error.message);
    return res.status(500).json({ error: 'Erreur lors du traitement webhook.' });
  }
});

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    stripeConfigured: Boolean(stripe),
    shippingCountries: Object.keys(SHIPPING_FEES_BY_COUNTRY)
  });
});

app.get('/api/products', async (_req, res) => {
  if (!stripe) {
    return res.json([]);
  }

  try {
    const productList = await stripe.products.list({
      active: true,
      limit: 100,
      expand: ['data.default_price']
    });

    const items = await Promise.all(productList.data
      .filter(shouldIncludeProduct)
      .map(async (product) => {
        try {
          const price = await findPriceForProduct(product);
          if (!price || !price.unit_amount) return null;

          const shortFromMetadata = product.metadata?.short;
          const storyFromMetadata = product.metadata?.story;

          return {
            id: product.id,
            stripePriceId: price.id,
            name: product.name,
            isNew: product.metadata?.is_new === 'true',
            price: price.unit_amount / 100,
            image: product.images?.[0] || 'assets/hero-chebe.png',
            short: shortFromMetadata || product.description || 'Soin capillaire naturel au chebe.',
            story: storyFromMetadata || product.description || 'Soin AMALE inspiré du rituel tchadien.',
            ingredients: parseList(product.metadata?.ingredients),
            benefits: parseList(product.metadata?.benefits)
          };
        } catch (error) {
          console.warn(`Produit Stripe ignoré (${product.id}):`, error.message);
          return null;
        }
      }));

    res.json(items.filter(Boolean));
  } catch (error) {
    console.error('Stripe products fetch failed:', error.message);
    res.status(500).json({ error: 'Impossible de récupérer les produits Stripe.' });
  }
});

app.post('/api/create-checkout-session', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe non configuré.' });
  }
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Connexion requise pour finaliser la commande.' });
  }

  try {
    const users = await readUsers();
    const fullUser = users.find((u) => u.id === user.id);
    if (!fullUser) {
      return res.status(401).json({ error: 'Session invalide.' });
    }
    const profile = sanitizeProfile(fullUser.profile);

    let stripeCustomerId = fullUser.stripeCustomerId || null;
    const customerPayload = {
      email: fullUser.email,
      name: fullUser.name,
      phone: profile.phone || undefined,
      address: toStripeAddress(profile)
    };
    if (toStripeAddress(profile)) {
      customerPayload.shipping = {
        name: fullUser.name,
        phone: profile.phone || undefined,
        address: toStripeAddress(profile)
      };
    }

    if (stripeCustomerId) {
      try {
        await stripe.customers.update(stripeCustomerId, customerPayload);
      } catch {
        stripeCustomerId = null;
      }
    }
    if (!stripeCustomerId) {
      const createdCustomer = await stripe.customers.create(customerPayload);
      stripeCustomerId = createdCustomer.id;
      fullUser.stripeCustomerId = stripeCustomerId;
      await writeUsers(users);
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const items = rawItems
      .map((item) => ({
        id: String(item.id || ''),
        stripePriceId: item.stripePriceId ? String(item.stripePriceId) : null,
        qty: Math.max(1, Number(item.qty) || 1)
      }))
      .filter((item) => item.id || item.stripePriceId);

    if (!items.length) {
      return res.status(400).json({ error: 'Panier vide.' });
    }

    const origin = String(req.body?.origin || `http://localhost:${PORT}`);
    const successUrl = String(req.body?.successUrl || `${origin}/articles.html?checkout=success`);
    const cancelUrl = String(req.body?.cancelUrl || `${origin}/articles.html?checkout=cancel`);
    const shippingCountry = String(req.body?.shippingCountry || DEFAULT_SHIPPING_COUNTRY).toUpperCase();
    const shipping = getShippingForCountry(shippingCountry);

    const lineItems = await Promise.all(items.map(async (item) => {
      let price = null;
      let product = null;

      if (item.stripePriceId) {
        price = await stripe.prices.retrieve(item.stripePriceId, { expand: ['product'] });
        product = typeof price.product === 'object' ? price.product : null;
      } else if (item.id.startsWith('prod_')) {
        product = await stripe.products.retrieve(item.id, { expand: ['default_price'] });
        price = await findPriceForProduct(product);
      }

      if (!price || !price.unit_amount || !price.currency) {
        throw new Error(`Prix introuvable pour item ${item.id}`);
      }

      if (!product && typeof price.product === 'string') {
        product = await stripe.products.retrieve(price.product);
      }

      const baseUnitAmount = Number(price.unit_amount);
      const discountedUnitAmount = item.qty >= PROMO_QTY
        ? Math.round(baseUnitAmount * (1 - PROMO_RATE))
        : baseUnitAmount;

      return {
        quantity: item.qty,
        price_data: {
          currency: price.currency,
          unit_amount: discountedUnitAmount,
          product_data: {
            name: product?.name || 'Article AMALE',
            description: product?.description || undefined,
            images: Array.isArray(product?.images) && product.images.length ? [product.images[0]] : undefined
          }
        }
      };
    }));

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer: stripeCustomerId,
      customer_update: {
        address: 'auto',
        name: 'auto',
        shipping: 'auto'
      },
      line_items: [
        ...lineItems,
        {
          quantity: 1,
          price_data: {
            currency: 'eur',
            unit_amount: shipping.amount,
            product_data: {
              name: `Livraison (${shipping.label})`,
              description: `Frais d'expédition pour ${shipping.label}`
            }
          }
        }
      ],
      billing_address_collection: 'required',
      phone_number_collection: {
        enabled: true
      },
      shipping_address_collection: {
        allowed_countries: SHIPPING_ALLOWED_COUNTRIES
      },
      invoice_creation: {
        enabled: true
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        source: 'amale-web',
        user_id: fullUser.id,
        user_email: fullUser.email,
        shipping_country: shipping.code,
        shipping_amount_cents: String(shipping.amount)
      }
    });

    res.json({
      id: session.id,
      url: session.url
    });
  } catch (error) {
    console.error('Stripe checkout session failed:', error.message);
    res.status(500).json({ error: 'Impossible de créer la session de paiement Stripe.' });
  }
});

app.post('/api/contact', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  }
  if (!mailer) {
    return res.status(503).json({ error: 'Le service email n’est pas configuré.' });
  }

  try {
    await mailer.sendMail({
      from: CONTACT_FROM_EMAIL,
      to: CONTACT_TO_EMAIL,
      replyTo: email,
      subject: `[AMALE Contact] ${subject}`,
      text: `Nom: ${name}\nEmail: ${email}\nSujet: ${subject}\n\nMessage:\n${message}`
    });

    await mailer.sendMail({
      from: CONTACT_FROM_EMAIL,
      to: email,
      subject: 'AMALE - Message bien reçu',
      text: `Bonjour ${name},\n\nNous confirmons la bonne réception de votre message. Notre équipe support vous répondra rapidement.\n\nMerci,\nAMALE`
    });

    return res.json({ ok: true });
  } catch (error) {
    console.error('Contact email failed:', error.message);
    return res.status(500).json({ error: 'Impossible d’envoyer le message pour le moment.' });
  }
});

app.get('/api/auth/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Non connecté.' });
  return res.json({ user });
});

app.post('/api/auth/register', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Tous les champs sont obligatoires.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
  }

  const users = await readUsers();
  if (users.some((u) => u.email === email)) {
    return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
  }

  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    role: 'client',
    stripeCustomerId: null,
    profile: getDefaultProfile(),
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  };
  users.push(user);
  await writeUsers(users);

  if (mailer) {
    try {
      const welcomeImagePath = pickRandomWelcomeImagePath();
      await mailer.sendMail({
        from: CONTACT_FROM_EMAIL,
        to: email,
        subject: 'Bienvenue chez AMALE',
        text: `Bonjour ${name},\n\nBienvenue chez AMALE.\nVotre compte a bien été créé.\n\nDécouvrir l’accueil: ${SITE_URL}\n\nMerci pour votre confiance.\nAMALE`,
        html: `
          <div style="font-family: Jost, Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #ffffff; color: #000000;">
            <div style="padding: 24px;">
              <h1 style="font-family: 'Cormorant Garamond', 'Times New Roman', serif; font-size: 38px; margin: 0 0 8px;">Bienvenue chez AMALE</h1>
              <p style="margin: 0 0 14px; color: #555555;">Bonjour ${name},</p>
              <p style="margin: 0 0 10px; line-height: 1.7; color: #555555;">
                Votre compte a bien été créé. Merci de nous rejoindre.
              </p>
              <p style="margin: 0; line-height: 1.7; color: #555555;">
                Vous pouvez maintenant commander vos soins en toute sécurité.
              </p>
              <p style="margin: 18px 0 0;">
                <a href="${SITE_URL}" style="display:inline-block; padding: 12px 20px; background:#000; color:#fff; text-decoration:none;">
                  Découvrir l’accueil
                </a>
              </p>
            </div>
            <img src="cid:welcome_image" alt="Bienvenue AMALE" style="width:100%; height:auto; display:block; border:0; margin-top:4px;" />
          </div>
        `,
        attachments: [
          {
            filename: 'welcome.jpg',
            path: welcomeImagePath,
            cid: 'welcome_image'
          }
        ]
      });
    } catch (error) {
      console.error('Welcome email failed:', error.message);
    }
  }

  return res.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const users = await readUsers();
  const found = users.find((u) => u.email === email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    return res.status(401).json({ error: 'Identifiants invalides.' });
  }

  const sessionId = crypto.randomBytes(24).toString('hex');
  const user = { id: found.id, name: found.name, email: found.email, role: found.role };
  sessions.set(sessionId, {
    user,
    expiresAt: Date.now() + SESSION_TTL_MS
  });
  persistSessionsAsync();
  setCookie(res, 'amale_sid', sessionId, SESSION_TTL_MS);
  return res.json({ ok: true, user: toPublicUser(found) });
});

app.get('/api/account/profile', async (req, res) => {
  const user = await getCurrentUserRecord(req);
  if (!user) return res.status(401).json({ error: 'Non connecté.' });
  return res.json({ user: toPublicUser(user) });
});

app.put('/api/account/profile', async (req, res) => {
  const sessionUser = getSessionUser(req);
  if (!sessionUser) return res.status(401).json({ error: 'Non connecté.' });

  const users = await readUsers();
  const idx = users.findIndex((u) => u.id === sessionUser.id);
  if (idx < 0) return res.status(401).json({ error: 'Session invalide.' });

  const nextName = String(req.body?.name || '').trim();
  if (!nextName) {
    return res.status(400).json({ error: 'Le nom est obligatoire.' });
  }

  const profile = sanitizeProfile(req.body?.profile || {});
  users[idx].name = nextName;
  users[idx].profile = profile;
  await writeUsers(users);

  // Refresh session display name
  const sid = parseCookies(req).amale_sid;
  if (sid && sessions.has(sid)) {
    const current = sessions.get(sid);
    sessions.set(sid, {
      ...current,
      user: {
        ...current.user,
        name: nextName
      }
    });
    persistSessionsAsync();
  }

  if (stripe && users[idx].stripeCustomerId) {
    try {
      await stripe.customers.update(users[idx].stripeCustomerId, {
        name: nextName,
        phone: profile.phone || undefined,
        address: toStripeAddress(profile),
        shipping: toStripeAddress(profile) ? {
          name: nextName,
          phone: profile.phone || undefined,
          address: toStripeAddress(profile)
        } : undefined
      });
    } catch (error) {
      console.warn('Stripe customer profile sync failed:', error.message);
    }
  }

  return res.json({ ok: true, user: toPublicUser(users[idx]) });
});

app.get('/api/account/orders', async (req, res) => {
  const user = await getCurrentUserRecord(req);
  if (!user) return res.status(401).json({ error: 'Non connecté.' });
  const orders = await readOrders();
  const filtered = orders.filter((order) => order.userId === user.id || order.userEmail === user.email);
  return res.json({ orders: filtered });
});

async function createPasswordResetAndSend(user, origin) {
  const safeOrigin = String(origin || `http://localhost:${PORT}`).trim();
  const tokens = await readPasswordResets();
  const token = crypto.randomBytes(32).toString('hex');
  tokens.push({
    id: crypto.randomUUID(),
    userId: user.id,
    token,
    expiresAt: Date.now() + RESET_TOKEN_TTL_MS,
    usedAt: null,
    createdAt: new Date().toISOString()
  });
  await writePasswordResets(tokens);

  const resetLink = `${safeOrigin}/reset-password.html?token=${encodeURIComponent(token)}`;
  await mailer.sendMail({
    from: CONTACT_FROM_EMAIL,
    to: user.email,
    subject: 'AMALE - Réinitialiser votre mot de passe',
    text: `Bonjour ${user.name},\n\nCliquez sur ce lien pour réinitialiser votre mot de passe:\n${resetLink}\n\nCe lien expire dans 30 minutes.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.`,
    html: `
      <div style="font-family: Jost, Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #ffffff; color: #000000; padding: 24px;">
        <h1 style="font-family: 'Cormorant Garamond', 'Times New Roman', serif; font-size: 36px; margin: 0 0 10px;">Réinitialisation du mot de passe</h1>
        <p style="color: #555555; line-height: 1.7;">Bonjour ${user.name},</p>
        <p style="color: #555555; line-height: 1.7;">
          Cliquez sur le bouton ci-dessous pour définir un nouveau mot de passe. Ce lien est valable 30 minutes.
        </p>
        <p style="margin: 18px 0;">
          <a href="${resetLink}" style="display:inline-block; padding: 12px 20px; background:#000; color:#fff; text-decoration:none;">Changer mon mot de passe</a>
        </p>
        <p style="color: #777; line-height: 1.6;">Si vous n'avez pas demandé cette action, vous pouvez ignorer cet email.</p>
      </div>
    `
  });
}

app.post('/api/account/request-password-reset', async (req, res) => {
  const user = await getCurrentUserRecord(req);
  if (!user) return res.status(401).json({ error: 'Non connecté.' });
  if (!mailer) {
    return res.status(503).json({ error: 'Email non configuré sur le serveur.' });
  }

  try {
    const origin = String(req.body?.origin || req.headers.origin || `http://localhost:${PORT}`).trim();
    await createPasswordResetAndSend(user, origin);
    return res.json({ ok: true });
  } catch (error) {
    console.error('Account password reset email failed:', error.message);
    return res.status(500).json({ error: 'Impossible d’envoyer le lien pour le moment.' });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  const origin = String(req.body?.origin || req.headers.origin || `http://localhost:${PORT}`).trim();
  const requestedEmail = String(req.body?.email || '').trim().toLowerCase();
  const sessionUser = getSessionUser(req);
  const email = requestedEmail || String(sessionUser?.email || '').trim().toLowerCase();
  if (!email) return res.status(400).json({ error: 'Email requis.' });

  const users = await readUsers();
  const found = users.find((u) => u.email === email);

  // Never reveal whether email exists
  if (!found || !mailer) {
    return res.json({ ok: true });
  }

  try {
    await createPasswordResetAndSend(found, origin);
  } catch (error) {
    console.error('Forgot password email failed:', error.message);
  }

  return res.json({ ok: true });
});

app.post('/api/auth/reset-password', async (req, res) => {
  const token = String(req.body?.token || '').trim();
  const password = String(req.body?.password || '');

  if (!token || !password) {
    return res.status(400).json({ error: 'Token et mot de passe requis.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères.' });
  }

  const resets = await readPasswordResets();
  const tokenIndex = resets.findIndex((item) => item.token === token);
  if (tokenIndex < 0) {
    return res.status(400).json({ error: 'Lien invalide.' });
  }

  const resetEntry = resets[tokenIndex];
  if (resetEntry.usedAt || Number(resetEntry.expiresAt) < Date.now()) {
    return res.status(400).json({ error: 'Ce lien a expiré ou a déjà été utilisé.' });
  }

  const users = await readUsers();
  const userIndex = users.findIndex((u) => u.id === resetEntry.userId);
  if (userIndex < 0) {
    return res.status(400).json({ error: 'Utilisateur introuvable.' });
  }

  users[userIndex].passwordHash = hashPassword(password);
  resets[tokenIndex].usedAt = new Date().toISOString();

  await writeUsers(users);
  await writePasswordResets(resets);

  return res.json({ ok: true });
});

app.post('/api/auth/logout', (req, res) => {
  const sid = parseCookies(req).amale_sid;
  if (sid) {
    sessions.delete(sid);
    persistSessionsAsync();
  }
  clearCookie(res, 'amale_sid');
  return res.json({ ok: true });
});

app.get('*', (req, res) => {
  const requestedPath = path.join(__dirname, req.path);
  if (path.extname(requestedPath)) {
    return res.status(404).end();
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

Promise.all([ensureUsersFile(), ensureOrdersFile(), ensurePasswordResetsFile(), ensureSessionsFile(), loadSessions()]).then(() => {
  app.listen(PORT, () => {
    console.log(`AMALE server running on http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error('Unable to initialize users store:', error.message);
  process.exit(1);
});
