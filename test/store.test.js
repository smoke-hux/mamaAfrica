import test from 'node:test';
import assert from 'node:assert/strict';
import { addItem, setItemQuantity, sanitizeCart, cartDetails, filterProducts, validateCheckout, money, MAX_ITEM_QUANTITY, CHECKOUT_LIMITS } from '../src/store.js';

const products = [
  { id: 'jollof', name: 'Smoky Jollof', origin: 'Nigeria', region: 'West Africa', category: 'Meal', diets: ['Vegan'], description: 'tomato rice', price: 14 },
  { id: 'tagine', name: 'Lamb Tagine', origin: 'Morocco', region: 'North Africa', category: 'Meal', diets: ['Halal'], description: 'apricot stew', price: 18 }
];
const validCheckout = { name: 'Amina Bello', email: 'amina@example.com', address: '12 Market Street', city: 'Lagos', postal: '10001', payment: 'card' };

test('cart operations are immutable and quantities are bounded', () => {
  const cart = { jollof: 1 };
  assert.deepEqual(addItem(cart, 'jollof'), { jollof: 2 });
  assert.deepEqual(cart, { jollof: 1 });
  assert.deepEqual(setItemQuantity(cart, 'jollof', 0), {});
  assert.deepEqual(setItemQuantity(cart, 'jollof', 99), { jollof: 20 });
});

test('cart totals include delivery and promo discount', () => {
  assert.deepEqual(cartDetails({ jollof: 2 }, products), { lines: [{ ...products[0], quantity: 2, lineTotal: 28 }], itemCount: 2, subtotal: 28, discount: 0, delivery: 6.5, total: 34.5 });
  const promo = cartDetails({ tagine: 4 }, products, 'jambo10');
  assert.equal(promo.delivery, 0);
  assert.equal(promo.discount, 7.2);
  assert.equal(promo.total, 64.8);
});

test('delivery threshold and stale product ids are handled safely', () => {
  const thresholdProduct = [{ ...products[0], price: 65 }];
  assert.equal(cartDetails({}, products).total, 0);
  assert.equal(cartDetails({ missing: 4 }, products).itemCount, 0);
  assert.equal(cartDetails({ jollof: 1 }, thresholdProduct).delivery, 0);
});

test('promo codes are trimmed, case-insensitive, and never stack', () => {
  const first = cartDetails({ jollof: 2 }, products, '  jambo10 ');
  const second = cartDetails({ jollof: 2 }, products, 'JAMBO10');
  assert.equal(first.discount, 2.8);
  assert.equal(second.discount, first.discount);
});

test('filtering combines search, region, and diet', () => {
  assert.equal(filterProducts(products).length, products.length);
  assert.deepEqual(filterProducts(products, { query: 'rice' }).map((p) => p.id), ['jollof']);
  assert.deepEqual(filterProducts(products, { region: 'North Africa', diet: 'Halal' }).map((p) => p.id), ['tagine']);
  assert.equal(filterProducts(products, { region: 'East Africa' }).length, 0);
});

test('checkout validation catches missing and malformed data', () => {
  const errors = validateCheckout({ name: '', email: 'bad', address: '', city: '', postal: '12', payment: '' });
  assert.deepEqual(Object.keys(errors), ['name', 'email', 'address', 'city', 'postal', 'payment']);
  assert.deepEqual(validateCheckout(validCheckout), {});
});

test('repeated adds cannot bypass the per-product quantity limit', () => {
  let cart = {};
  for (let count = 0; count < 50; count += 1) cart = addItem(cart, 'jollof');
  assert.equal(cart.jollof, MAX_ITEM_QUANTITY);
  assert.equal(cartDetails(cart, products).itemCount, MAX_ITEM_QUANTITY);
  assert.deepEqual(addItem({ jollof: '2', tagine: 1 }, 'jollof'), { tagine: 1, jollof: 1 });
});

test('quantity edits accept numeric input without fractional, invalid, or unbounded counts', () => {
  const cart = Object.freeze({ jollof: 2, tagine: 1 });
  assert.deepEqual(setItemQuantity(cart, 'jollof', ' 3 '), { jollof: 3, tagine: 1 });
  assert.deepEqual(setItemQuantity(cart, 'jollof', 2.9), { jollof: 2, tagine: 1 });
  assert.deepEqual(setItemQuantity(cart, 'jollof', Number.MAX_VALUE), { jollof: MAX_ITEM_QUANTITY, tagine: 1 });
  for (const quantity of [NaN, Infinity, -Infinity, -2, 0.9, '', 'bad', null, undefined, true, [], {}]) {
    assert.deepEqual(setItemQuantity(cart, 'jollof', quantity), { tagine: 1 });
  }
  assert.deepEqual(cart, { jollof: 2, tagine: 1 });
});

test('saved carts discard stale IDs, malformed counts, and inherited properties', () => {
  const dirty = Object.freeze({ jollof: 99, tagine: 2, deleted: 3 });
  assert.deepEqual(sanitizeCart(dirty, products), { jollof: MAX_ITEM_QUANTITY, tagine: 2 });
  assert.equal(dirty.jollof, 99);
  const inherited = Object.assign(Object.create({ jollof: 4 }), { tagine: 2 });
  assert.deepEqual(sanitizeCart(inherited, products), { tagine: 2 });
  for (const quantity of ['2', 1.5, NaN, Infinity, -1, 0, null, false, [], {}]) {
    assert.deepEqual(sanitizeCart({ jollof: quantity }, products), {});
  }
  for (const cart of [null, undefined, [], ['jollof'], 'jollof', 2]) {
    assert.deepEqual(sanitizeCart(cart, products), {});
    assert.equal(cartDetails(cart, products).total, 0);
  }
  assert.deepEqual(sanitizeCart({ jollof: 2 }, null), {});
});

test('prototype keys and invalid product IDs cannot become cart entries', () => {
  const payload = JSON.parse('{"__proto__":2,"constructor":3,"prototype":4,"toString":5,"jollof":1}');
  const catalog = [...products, ...['__proto__', 'constructor', 'prototype', 'toString'].map((id) => ({ ...products[0], id }))];
  assert.deepEqual(sanitizeCart(payload, catalog), { jollof: 1 });
  for (const id of ['__proto__', 'constructor', 'prototype', 'toString', '', ' ', null, undefined, {}, []]) {
    const added = addItem(payload, id);
    assert.deepEqual(added, { jollof: 1 });
    assert.deepEqual(setItemQuantity(payload, id, 2), { jollof: 1 });
    assert.equal(Object.getPrototypeOf(added), Object.prototype);
  }
  assert.equal(Object.hasOwn(Object.prototype, 'jollof'), false);
});

test('totals only use bounded integer quantities from the current catalog', () => {
  const details = cartDetails({ jollof: 100, tagine: 1.5, missing: 3 }, products, null);
  assert.equal(details.itemCount, MAX_ITEM_QUANTITY);
  assert.equal(details.subtotal, 280);
  assert.equal(details.total, 280);
  assert.equal(details.lines.length, 1);
  assert.equal(cartDetails({ jollof: '2' }, products).total, 0);
});

test('decimal prices and discounts stay rounded to cents', () => {
  const decimalProducts = [{ ...products[0], price: 0.1 }, { ...products[1], price: 0.2 }];
  const details = cartDetails({ jollof: 1, tagine: 1 }, decimalProducts, 'JAMBO10');
  assert.equal(details.subtotal, 0.3);
  assert.equal(details.discount, 0.03);
  assert.equal(details.total, 6.77);
  const halfCentDiscount = cartDetails({ jollof: 1 }, [{ ...products[0], price: 0.15 }], 'JAMBO10');
  assert.equal(halfCentDiscount.discount, 0.02);
  assert.equal(halfCentDiscount.total, 6.63);
  const atThreshold = cartDetails({ jollof: 1 }, [{ ...products[0], price: 65 }], 'JAMBO10');
  assert.equal(atThreshold.delivery, 0);
  assert.equal(atThreshold.total, 58.5);
});

test('invalid product data and promo values never produce invalid monetary totals', () => {
  for (const price of [null, undefined, '14', NaN, Infinity, -1, Number.MAX_VALUE]) {
    const details = cartDetails({ jollof: 2 }, [{ ...products[0], price }], {});
    assert.equal(details.total, 0);
    assert.deepEqual(details.lines, []);
  }
  for (const catalog of [null, undefined, {}, [null, false, {}]]) {
    assert.equal(cartDetails({ jollof: 2 }, catalog).total, 0);
  }
  for (const promo of [null, 10, [], {}]) assert.equal(cartDetails({ jollof: 1 }, products, promo).discount, 0);
  assert.equal(money(16.5), '$16.50');
  assert.equal(money(0), '$0.00');
});

test('filters tolerate malformed options and incomplete product metadata', () => {
  for (const options of [null, [], 2, { query: {}, region: 1, diet: null }]) {
    assert.deepEqual(filterProducts(products, options), products);
  }
  assert.deepEqual(filterProducts(null, { query: 'rice' }), []);
  assert.deepEqual(filterProducts([null, false, ...products], { query: '  RICE  ' }), [products[0]]);
  assert.deepEqual(filterProducts([{ ...products[0], diets: null }, products[1]], { diet: 'Halal' }), [products[1]]);
  assert.deepEqual(filterProducts(products, { region: ' North Africa ', diet: ' Halal ' }), [products[1]]);
});

test('checkout treats malformed containers and field types as validation errors', () => {
  const fields = ['name', 'email', 'address', 'city', 'postal', 'payment'];
  for (const values of [null, undefined, [], '', 42, Object.fromEntries(fields.map((field) => [field, {}]))]) {
    assert.deepEqual(Object.keys(validateCheckout(values)), fields);
  }
  assert.ok(validateCheckout({ ...validCheckout, name: 42 }).name);
  assert.ok(validateCheckout({ ...validCheckout, postal: 10001 }).postal);
  assert.ok(validateCheckout({ ...validCheckout, email: 'amina@@example.com' }).email);
  assert.ok(validateCheckout({ ...validCheckout, email: 'amina @example.com' }).email);
});

test('checkout validates trimmed fields and preserves leading-zero postal codes', () => {
  const padded = Object.fromEntries(Object.entries(validCheckout).map(([field, value]) => [field, `  ${value}  `]));
  assert.deepEqual(validateCheckout(padded), {});
  assert.deepEqual(validateCheckout({ ...validCheckout, postal: '00123', payment: 'cash' }), {});
  assert.ok(validateCheckout({ ...validCheckout, postal: '123456' }).postal);
  assert.ok(validateCheckout({ ...validCheckout, city: '   ' }).city);
});

test('checkout field limits accept the boundary and reject excessive content', () => {
  for (const field of ['name', 'address', 'city']) {
    const limit = CHECKOUT_LIMITS[field];
    assert.deepEqual(validateCheckout({ ...validCheckout, [field]: ` ${'a'.repeat(limit)} ` }), {});
    assert.ok(validateCheckout({ ...validCheckout, [field]: 'a'.repeat(limit + 1) })[field]);
  }
  const longEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.com`;
  assert.equal(longEmail.length, CHECKOUT_LIMITS.email);
  assert.deepEqual(validateCheckout({ ...validCheckout, email: longEmail }), {});
  assert.ok(validateCheckout({ ...validCheckout, email: `${longEmail}a` }).email);
});
