export const FREE_DELIVERY_THRESHOLD = 65;
export const DELIVERY_FEE = 6.5;
export const PROMO_CODE = 'JAMBO10';

export function addItem(cart, productId) {
  const next = { ...cart };
  next[productId] = (next[productId] || 0) + 1;
  return next;
}

export function setItemQuantity(cart, productId, quantity) {
  const next = { ...cart };
  const safeQuantity = Math.max(0, Math.min(20, Number(quantity) || 0));
  if (safeQuantity === 0) delete next[productId];
  else next[productId] = safeQuantity;
  return next;
}

export function cartDetails(cart, products, promo = '') {
  const lines = Object.entries(cart).flatMap(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
    return product ? [{ ...product, quantity, lineTotal: Math.round(product.price * 100) * quantity / 100 }] : [];
  });
  const subtotal = lines.reduce((sum, item) => sum + Math.round(item.lineTotal * 100), 0) / 100;
  const discount = promo.trim().toUpperCase() === PROMO_CODE ? Math.round(subtotal * 10) / 100 : 0;
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  return {
    lines,
    itemCount: lines.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    discount,
    delivery,
    total: Math.max(0, Math.round((subtotal - discount + delivery) * 100) / 100)
  };
}

export function filterProducts(products, { query = '', region = 'All', diet = 'All' } = {}) {
  const needle = query.trim().toLocaleLowerCase();
  return products.filter((product) => {
    const text = `${product.name} ${product.origin} ${product.description} ${product.category}`.toLocaleLowerCase();
    return (!needle || text.includes(needle)) &&
      (region === 'All' || product.region === region) &&
      (diet === 'All' || product.diets.includes(diet));
  });
}

export function validateCheckout(values) {
  const errors = {};
  if (!values.name?.trim()) errors.name = 'Enter your full name.';
  if (!/^\S+@\S+\.\S+$/.test(values.email || '')) errors.email = 'Enter a valid email address.';
  if (!values.address?.trim()) errors.address = 'Enter a delivery address.';
  if (!values.city?.trim()) errors.city = 'Enter a city.';
  if (!/^\d{5}$/.test(values.postal || '')) errors.postal = 'Use a 5-digit postal code.';
  if (!['card', 'cash'].includes(values.payment)) errors.payment = 'Choose a payment method.';
  return errors;
}

export const money = (value) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD'
}).format(value);
