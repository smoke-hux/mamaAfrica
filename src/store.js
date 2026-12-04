// Sample commercial settings. Confirm coverage and prices with the kitchen before launch.
export const FREE_DELIVERY_THRESHOLD = 2500;
export const PREMIUM_MONTHLY_PRICE = 350;
export const PREMIUM_MINIMUM_ORDER = 600;
export const DELIVERY_AREAS = Object.freeze([
  { id: 'cbd', name: 'Nairobi CBD', group: 'Nairobi', fee: 100 },
  { id: 'westlands', name: 'Westlands', group: 'Nairobi', fee: 150 },
  { id: 'parklands', name: 'Parklands', group: 'Nairobi', fee: 150 },
  { id: 'kilimani', name: 'Kilimani', group: 'Nairobi', fee: 150 },
  { id: 'kileleshwa', name: 'Kileleshwa', group: 'Nairobi', fee: 150 },
  { id: 'lavington', name: 'Lavington', group: 'Nairobi', fee: 200 },
  { id: 'south-b', name: 'South B', group: 'Nairobi', fee: 150 },
  { id: 'south-c', name: 'South C', group: 'Nairobi', fee: 150 },
  { id: 'langata', name: 'Lang’ata', group: 'Nairobi', fee: 200 },
  { id: 'karen', name: 'Karen', group: 'Nairobi', fee: 250 },
  { id: 'eastleigh', name: 'Eastleigh', group: 'Nairobi', fee: 150 },
  { id: 'buruburu', name: 'Buruburu', group: 'Nairobi', fee: 200 },
  { id: 'donholm', name: 'Donholm', group: 'Nairobi', fee: 200 },
  { id: 'umoja', name: 'Umoja', group: 'Nairobi', fee: 200 },
  { id: 'embakasi', name: 'Embakasi', group: 'Nairobi', fee: 200 },
  { id: 'kasarani', name: 'Kasarani', group: 'Nairobi', fee: 200 },
  { id: 'roysambu', name: 'Roysambu', group: 'Nairobi', fee: 200 },
  { id: 'ruaka', name: 'Ruaka', group: 'Nearby towns', fee: 250 },
  { id: 'kiambu', name: 'Kiambu town', group: 'Nearby towns', fee: 250 },
  { id: 'kikuyu', name: 'Kikuyu', group: 'Nearby towns', fee: 250 },
  { id: 'ruiru', name: 'Ruiru', group: 'Nearby towns', fee: 250 },
  { id: 'juja', name: 'Juja', group: 'Nearby towns', fee: 300 },
  { id: 'thika', name: 'Thika', group: 'Nearby towns', fee: 350 },
  { id: 'ngong', name: 'Ngong', group: 'Nearby towns', fee: 300 },
  { id: 'rongai', name: 'Ongata Rongai', group: 'Nearby towns', fee: 300 },
  { id: 'syokimau', name: 'Syokimau', group: 'Nearby towns', fee: 250 },
  { id: 'mlolongo', name: 'Mlolongo', group: 'Nearby towns', fee: 250 },
  { id: 'athi-river', name: 'Athi River', group: 'Nearby towns', fee: 300 },
  { id: 'kitengela', name: 'Kitengela', group: 'Nearby towns', fee: 350 }
].map(Object.freeze));
export const PROMO_CODE = 'JAMBO10';
export const MAX_ITEM_QUANTITY = 20;
export const CHECKOUT_LIMITS = Object.freeze({ name: 100, phone: 30, email: 254, address: 200, landmark: 200, notes: 400 });

const reservedIds = new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype']);
const currencyFormatter = new Intl.NumberFormat('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const textValue = (value) => typeof value === 'string' ? value.trim() : '';
const isProductId = (value) => typeof value === 'string' && value.length > 0 && value === value.trim() && !reservedIds.has(value);

export const getDeliveryArea = (id) => DELIVERY_AREAS.find((area) => area.id === textValue(id));

// Accept local and international Kenyan mobile formats; this does not verify ownership or M-PESA eligibility.
export function normalizeKenyanPhone(value) {
  const compact = textValue(value).replace(/[\s()-]/g, '');
  if (/^0[17]\d{8}$/.test(compact)) return `+254${compact.slice(1)}`;
  if (/^\+?254[17]\d{8}$/.test(compact)) return `+${compact.replace(/^\+/, '')}`;
  return '';
}

export function createDemoMembership(now = Date.now()) {
  // Calendar-month billing follows Nairobi time (UTC+3), including late-night activations.
  const nairobiOffset = 3 * 60 * 60 * 1000;
  const start = new Date(now + nairobiOffset);
  const end = new Date(now + nairobiOffset);
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(start.getUTCDate(), lastDay));
  return { startedAt: now, expiresAt: end.getTime() - nairobiOffset };
}

export function isMembershipActive(membership, now = Date.now()) {
  if (!isRecord(membership) || !Number.isSafeInteger(membership.startedAt) || !Number.isSafeInteger(membership.expiresAt)) return false;
  if (membership.startedAt > now || membership.expiresAt <= now) return false;
  return createDemoMembership(membership.startedAt).expiresAt === membership.expiresAt;
}

function productIndex(products) {
  const index = new Map();
  if (!Array.isArray(products)) return index;
  for (const product of products) {
    if (isRecord(product) && isProductId(product.id) && !index.has(product.id)) index.set(product.id, product);
  }
  return index;
}

function cleanCart(cart, catalog) {
  const next = {};
  if (!isRecord(cart)) return next;
  for (const [id, quantity] of Object.entries(cart)) {
    if (isProductId(id) && (!catalog || catalog.has(id)) && Number.isInteger(quantity) && quantity > 0) {
      next[id] = Math.min(quantity, MAX_ITEM_QUANTITY);
    }
  }
  return next;
}

// Stored data is untrusted: retain only whole numeric quantities for known products.
export function sanitizeCart(cart, products) {
  return cleanCart(cart, productIndex(products));
}

export function addItem(cart, productId) {
  const next = cleanCart(cart);
  if (isProductId(productId)) next[productId] = Math.min((next[productId] || 0) + 1, MAX_ITEM_QUANTITY);
  return next;
}

export function setItemQuantity(cart, productId, quantity) {
  const next = cleanCart(cart);
  if (!isProductId(productId)) return next;
  const numericQuantity = typeof quantity === 'number' || typeof quantity === 'string' ? Number(quantity) : NaN;
  const safeQuantity = Number.isFinite(numericQuantity) ? Math.max(0, Math.min(MAX_ITEM_QUANTITY, Math.trunc(numericQuantity))) : 0;
  if (safeQuantity === 0) delete next[productId];
  else next[productId] = safeQuantity;
  return next;
}

export function cartDetails(cart, products, promo = '', areaId = '', membership = null, now = Date.now()) {
  const catalog = productIndex(products);
  const lines = [];
  let subtotalCents = 0;
  let itemCount = 0;
  for (const [id, quantity] of Object.entries(cleanCart(cart, catalog))) {
    const product = catalog.get(id);
    if (typeof product.price !== 'number' || !Number.isFinite(product.price) || product.price < 0) continue;
    const lineCents = Math.round(product.price * 100) * quantity;
    if (!Number.isSafeInteger(lineCents) || !Number.isSafeInteger(subtotalCents + lineCents)) continue;
    lines.push({ ...product, quantity, lineTotal: lineCents / 100 });
    subtotalCents += lineCents;
    itemCount += quantity;
  }
  const discountCents = textValue(promo).toUpperCase() === PROMO_CODE ? Math.round(subtotalCents / 10) : 0;
  const area = getDeliveryArea(areaId);
  const premiumDelivery = isMembershipActive(membership, now) && subtotalCents >= PREMIUM_MINIMUM_ORDER * 100;
  const deliveryCents = !lines.length ? 0 : !area ? null : premiumDelivery || subtotalCents >= FREE_DELIVERY_THRESHOLD * 100 ? 0 : area.fee * 100;
  return {
    lines,
    itemCount,
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    delivery: deliveryCents === null ? null : deliveryCents / 100,
    // Until an area is chosen, total is the food total only; the UI labels it accordingly.
    total: Math.max(0, subtotalCents - discountCents + (deliveryCents ?? 0)) / 100
  };
}

export function filterProducts(products, filters = {}) {
  if (!Array.isArray(products)) return [];
  const options = isRecord(filters) ? filters : {};
  const needle = textValue(options.query).toLocaleLowerCase();
  const region = textValue(options.region) || 'All';
  const category = textValue(options.category) || 'All';
  const diet = textValue(options.diet) || 'All';
  return products.filter((product) => {
    if (!isRecord(product)) return false;
    const text = [product.name, product.origin, product.description, product.category, product.keywords].map(textValue).join(' ').toLocaleLowerCase();
    return (!needle || text.includes(needle)) &&
      (region === 'All' || product.region === region) &&
      (category === 'All' || product.category === category) &&
      (!options.budgetOnly || product.price <= 300) &&
      (diet === 'All' || (Array.isArray(product.diets) && product.diets.includes(diet)));
  });
}

export function validateCheckout(values) {
  const fields = isRecord(values) ? values : {};
  const errors = {};
  const required = { name: 'Enter your full name.', phone: 'Enter your Kenyan mobile number.', area: 'Choose a delivery area.', address: 'Enter your estate, building and house or office number.', landmark: 'Add a nearby landmark to help the rider find you.' };
  for (const field of ['name', 'phone', 'area', 'address', 'landmark', 'email', 'notes', 'payment']) {
    const value = textValue(fields[field]);
    if (required[field] && !value) errors[field] = required[field];
    else if (fields[field] != null && typeof fields[field] !== 'string') errors[field] = 'Enter a valid value.';
    else if (CHECKOUT_LIMITS[field] && value.length > CHECKOUT_LIMITS[field]) errors[field] = `Use ${CHECKOUT_LIMITS[field]} characters or fewer.`;
    else if (field === 'phone' && !normalizeKenyanPhone(value)) errors.phone = 'Use a Kenyan mobile number: 07…, 01… or +254….';
    else if (field === 'area' && !getDeliveryArea(value)) errors.area = 'Choose one of the listed delivery areas.';
    else if (field === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.email = 'Enter a valid email address or leave it blank.';
    else if (field === 'payment' && !['mpesa', 'cash'].includes(value)) errors.payment = 'Choose M-PESA or cash on delivery.';
  }
  return errors;
}

export const money = (value) => `KSh ${currencyFormatter.format(value)}`;
