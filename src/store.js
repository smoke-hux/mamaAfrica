export const FREE_DELIVERY_THRESHOLD = 65;
export const DELIVERY_FEE = 6.5;
export const PROMO_CODE = 'JAMBO10';
export const MAX_ITEM_QUANTITY = 20;
export const CHECKOUT_LIMITS = Object.freeze({ name: 100, email: 254, address: 200, city: 100, postal: 5 });

const reservedIds = new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype']);
const currencyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const textValue = (value) => typeof value === 'string' ? value.trim() : '';
const isProductId = (value) => typeof value === 'string' && value.length > 0 && value === value.trim() && !reservedIds.has(value);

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

export function cartDetails(cart, products, promo = '') {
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
  const deliveryCents = subtotalCents === 0 || subtotalCents >= FREE_DELIVERY_THRESHOLD * 100 ? 0 : Math.round(DELIVERY_FEE * 100);
  return {
    lines,
    itemCount,
    subtotal: subtotalCents / 100,
    discount: discountCents / 100,
    delivery: deliveryCents / 100,
    total: Math.max(0, subtotalCents - discountCents + deliveryCents) / 100
  };
}

export function filterProducts(products, filters = {}) {
  if (!Array.isArray(products)) return [];
  const options = isRecord(filters) ? filters : {};
  const needle = textValue(options.query).toLocaleLowerCase();
  const region = textValue(options.region) || 'All';
  const diet = textValue(options.diet) || 'All';
  return products.filter((product) => {
    if (!isRecord(product)) return false;
    const text = [product.name, product.origin, product.description, product.category].map(textValue).join(' ').toLocaleLowerCase();
    return (!needle || text.includes(needle)) &&
      (region === 'All' || product.region === region) &&
      (diet === 'All' || (Array.isArray(product.diets) && product.diets.includes(diet)));
  });
}

export function validateCheckout(values) {
  const fields = isRecord(values) ? values : {};
  const errors = {};
  const required = { name: 'Enter your full name.', address: 'Enter a delivery address.', city: 'Enter a city.' };
  for (const field of ['name', 'email', 'address', 'city', 'postal', 'payment']) {
    const value = textValue(fields[field]);
    if (required[field] && !value) errors[field] = required[field];
    else if (CHECKOUT_LIMITS[field] && value.length > CHECKOUT_LIMITS[field]) errors[field] = `Use ${CHECKOUT_LIMITS[field]} characters or fewer.`;
    else if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.email = 'Enter a valid email address.';
    else if (field === 'postal' && !/^\d{5}$/.test(value)) errors.postal = 'Use a 5-digit postal code.';
    else if (field === 'payment' && !['card', 'cash'].includes(value)) errors.payment = 'Choose a payment method.';
  }
  return errors;
}

export const money = (value) => currencyFormatter.format(value);
