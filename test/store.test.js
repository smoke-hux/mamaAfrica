import test from 'node:test';
import menu from '../src/products.js';
import assert from 'node:assert/strict';
import { addItem, setItemQuantity, sanitizeCart, cartDetails, filterProducts, validateCheckout, money, MAX_ITEM_QUANTITY, CHECKOUT_LIMITS, DELIVERY_AREAS, FREE_DELIVERY_THRESHOLD, normalizeKenyanPhone, createDemoMembership, isMembershipActive, PREMIUM_MINIMUM_ORDER } from '../src/store.js';

const products = [
  { id: 'jollof', name: 'Smoky Jollof', origin: 'Nigeria', region: 'West Africa', category: 'Meal', diets: ['Vegan'], description: 'tomato rice', price: 14 },
  { id: 'tagine', name: 'Lamb Tagine', origin: 'Morocco', region: 'North Africa', category: 'Meal', diets: ['Halal'], description: 'apricot stew', price: 18 }
];
const validCheckout = { name: 'Amina Wanjiku', phone: '0712 345 678', area: 'ruiru', address: 'Sunrise Apartments, B4', landmark: 'Opposite the supermarket', payment: 'mpesa' };

test('cart operations are immutable and quantities are bounded', () => {
  const cart = { jollof: 1 };
  assert.deepEqual(addItem(cart, 'jollof'), { jollof: 2 });
  assert.deepEqual(cart, { jollof: 1 });
  assert.deepEqual(setItemQuantity(cart, 'jollof', 0), {});
  assert.deepEqual(setItemQuantity(cart, 'jollof', 99), { jollof: 20 });
});

test('cart totals include delivery and promo discount', () => {
  assert.deepEqual(cartDetails({ jollof: 2 }, products, '', 'cbd'), { lines: [{ ...products[0], quantity: 2, lineTotal: 28 }], itemCount: 2, subtotal: 28, discount: 0, delivery: 100, total: 128 });
  const promo = cartDetails({ tagine: 4 }, products, 'jambo10', 'ruiru');
  assert.equal(promo.delivery, 250);
  assert.equal(promo.discount, 7.2);
  assert.equal(promo.total, 314.8);
});

test('delivery threshold and stale product ids are handled safely', () => {
  const thresholdProduct = [{ ...products[0], price: FREE_DELIVERY_THRESHOLD }];
  assert.equal(cartDetails({}, products).total, 0);
  assert.equal(cartDetails({ missing: 4 }, products).itemCount, 0);
  assert.equal(cartDetails({ jollof: 1 }, thresholdProduct, '', 'cbd').delivery, 0);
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
  const errors = validateCheckout({ name: '', phone: 'bad', area: '', address: '', landmark: '', email: 'bad', payment: '' });
  assert.deepEqual(Object.keys(errors), ['name', 'phone', 'area', 'address', 'landmark', 'email', 'payment']);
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
  const details = cartDetails({ jollof: 1, tagine: 1 }, decimalProducts, 'JAMBO10', 'cbd');
  assert.equal(details.subtotal, 0.3);
  assert.equal(details.discount, 0.03);
  assert.equal(details.total, 100.27);
  const halfCentDiscount = cartDetails({ jollof: 1 }, [{ ...products[0], price: 0.15 }], 'JAMBO10', 'cbd');
  assert.equal(halfCentDiscount.discount, 0.02);
  assert.equal(halfCentDiscount.total, 100.13);
  const atThreshold = cartDetails({ jollof: 1 }, [{ ...products[0], price: FREE_DELIVERY_THRESHOLD }], 'JAMBO10', 'cbd');
  assert.equal(atThreshold.delivery, 0);
  assert.equal(atThreshold.total, 2250);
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
  assert.equal(money(16.5), 'KSh 16.5');
  assert.equal(money(2500), 'KSh 2,500');
  assert.equal(money(0), 'KSh 0');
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

test('checkout rejects malformed required fields and unsupported areas or payment methods', () => {
  const fields = ['name', 'phone', 'area', 'address', 'landmark', 'payment'];
  for (const values of [null, undefined, [], '', 42]) {
    assert.deepEqual(Object.keys(validateCheckout(values)), fields);
  }
  for (const field of [...fields, 'email', 'notes']) {
    assert.ok(validateCheckout({ ...validCheckout, [field]: {} })[field]);
  }
  assert.ok(validateCheckout({ ...validCheckout, area: 'mombasa' }).area);
  assert.ok(validateCheckout({ ...validCheckout, payment: 'card' }).payment);
  assert.ok(validateCheckout({ ...validCheckout, email: 'amina@@example.com' }).email);
  assert.ok(validateCheckout({ ...validCheckout, email: 'amina @example.com' }).email);
});

test('checkout accepts trimmed Kenyan details without an email or postal code', () => {
  const padded = Object.fromEntries(Object.entries(validCheckout).map(([field, value]) => [field, `  ${value}  `]));
  assert.deepEqual(validateCheckout(padded), {});
  assert.deepEqual(validateCheckout({ ...validCheckout, payment: 'cash', email: '' }), {});
  assert.ok(validateCheckout({ ...validCheckout, landmark: '   ' }).landmark);
});

test('checkout field limits accept the boundary and reject excessive content', () => {
  for (const field of ['name', 'address', 'landmark', 'notes']) {
    const limit = CHECKOUT_LIMITS[field];
    assert.deepEqual(validateCheckout({ ...validCheckout, [field]: ` ${'a'.repeat(limit)} ` }), {});
    assert.ok(validateCheckout({ ...validCheckout, [field]: 'a'.repeat(limit + 1) })[field]);
  }
  const longEmail = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(57)}.com`;
  assert.equal(longEmail.length, CHECKOUT_LIMITS.email);
  assert.deepEqual(validateCheckout({ ...validCheckout, email: longEmail }), {});
  assert.ok(validateCheckout({ ...validCheckout, email: `${longEmail}a` }).email);
});

test('Kenyan mobile normalization accepts 07, 01 and international formats without accepting foreign or malformed numbers', () => {
  for (const input of ['0712345678', '0712 345 678', '254712345678', '+254 (712) 345-678']) {
    assert.equal(normalizeKenyanPhone(input), '+254712345678');
    assert.deepEqual(validateCheckout({ ...validCheckout, phone: input }), {});
  }
  for (const input of ['0112345678', '254112345678', '+254112345678']) {
    assert.equal(normalizeKenyanPhone(input), '+254112345678');
  }
  for (const input of ['+255712345678', '071234567', '07123456789', '0201234567', '712345678', '+2540712345678', '0712abc345678', 712345678, null]) {
    assert.equal(normalizeKenyanPhone(input), '');
    assert.ok(validateCheckout({ ...validCheckout, phone: input }).phone);
  }
});

test('unknown delivery areas remain unquoted, including baskets above the free-delivery threshold', () => {
  for (const area of ['', 'mombasa', null, {}]) {
    const totals = cartDetails({ jollof: 1 }, products, '', area);
    assert.equal(totals.delivery, null);
    assert.equal(totals.total, 14);
    assert.equal(cartDetails({ jollof: 1 }, [{ ...products[0], price: 3000 }], '', area).delivery, null);
  }
});

test('each listed area charges its own fee and free delivery uses the pre-discount subtotal', () => {
  for (const area of DELIVERY_AREAS) {
    assert.equal(cartDetails({ jollof: 1 }, products, '', area.id).delivery, area.fee);
  }
  for (const [price, expectedFee] of [[2499.99, 350], [2500, 0], [2500.01, 0]]) {
    const totals = cartDetails({ jollof: 1 }, [{ ...products[0], price }], 'JAMBO10', 'kitengela');
    assert.equal(totals.delivery, expectedFee);
  }
});

test('local aliases, category, diet and budget filters work together on the Kenyan menu', () => {
  assert.deepEqual(filterProducts(menu, { query: 'MADONDO' }).map((p) => p.id), ['ke-chapati-beans']);
  assert.deepEqual(filterProducts(menu, { category: 'Everyday meals', diet: 'Vegetarian', budgetOnly: true }).map((p) => p.id), ['ke-chapati-beans', 'ke-githeri']);
  assert.equal(filterProducts(menu, { query: 'kuku', category: 'Choma & grills' }).length, 1);
  assert.equal(filterProducts(menu, { query: 'kuku', diet: 'Vegan' }).length, 0);
  assert.equal(filterProducts(menu, { category: 'Family sharing' })[0].price, 1600);
});

test('monthly membership uses calendar months and clamps month-end and leap-year dates', () => {
  for (const [start, end] of [
    ['2026-01-31T10:00:00Z', '2026-02-28T10:00:00Z'],
    ['2028-01-31T10:00:00Z', '2028-02-29T10:00:00Z'],
    ['2026-01-30T22:00:00Z', '2026-02-27T22:00:00Z'],
    ['2026-12-04T10:00:00Z', '2027-01-04T10:00:00Z']
  ]) {
    const membership = createDemoMembership(Date.parse(start));
    assert.equal(membership.expiresAt, Date.parse(end));
    assert.equal(isMembershipActive(membership, Date.parse(start)), true);
    assert.equal(isMembershipActive(membership, Date.parse(end) - 1), true);
    assert.equal(isMembershipActive(membership, Date.parse(end)), false);
  }
});

test('premium delivery checks membership expiry, area and minimum; it never charges a subscription per order', () => {
  const now = Date.parse('2026-12-04T12:00:00Z');
  const membership = createDemoMembership(now);
  for (const area of DELIVERY_AREAS) {
    for (const [price, expectedDelivery] of [[599.99, area.fee], [PREMIUM_MINIMUM_ORDER, 0], [601, 0]]) {
      const totals = cartDetails({ jollof: 1 }, [{ ...products[0], price }], 'JAMBO10', area.id, membership, now);
      assert.equal(totals.delivery, expectedDelivery);
      assert.equal(totals.total, Math.round((price - totals.discount + expectedDelivery) * 100) / 100);
    }
  }
  const catalog = [{ ...products[0], price: 600 }];
  assert.equal(cartDetails({ jollof: 1 }, catalog, '', '', membership, now).delivery, null);
  assert.equal(cartDetails({ jollof: 1 }, catalog, '', 'ruiru', membership, membership.expiresAt).delivery, 250);
  assert.equal(cartDetails({ jollof: 1 }, catalog, '', 'ruiru', null, now).delivery, 250);
  assert.equal(cartDetails({}, catalog, '', 'ruiru', membership, now).total, 0);
});

test('malformed, future and overlong membership periods never unlock delivery benefits', () => {
  const now = Date.parse('2026-12-04T12:00:00Z');
  for (const membership of [null, true, {}, [], { startedAt: 'today', expiresAt: 'tomorrow' }, { startedAt: now, expiresAt: now + 100000 }, createDemoMembership(now + 1000)]) {
    assert.equal(isMembershipActive(membership, now), false);
  }
});
