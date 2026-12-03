import test from 'node:test';
import assert from 'node:assert/strict';
import { addItem, setItemQuantity, cartDetails, filterProducts, validateCheckout } from '../src/store.js';

const products = [
  { id: 'jollof', name: 'Smoky Jollof', origin: 'Nigeria', region: 'West Africa', category: 'Meal', diets: ['Vegan'], description: 'tomato rice', price: 14 },
  { id: 'tagine', name: 'Lamb Tagine', origin: 'Morocco', region: 'North Africa', category: 'Meal', diets: ['Halal'], description: 'apricot stew', price: 18 }
];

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
  assert.deepEqual(validateCheckout({ name: 'Amina Bello', email: 'amina@example.com', address: '12 Market Street', city: 'Lagos', postal: '10001', payment: 'card' }), {});
});
