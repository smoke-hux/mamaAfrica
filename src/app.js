import products, { REGIONS, DIETS } from './products.js';
import { addItem, setItemQuantity, cartDetails, filterProducts, validateCheckout, money, FREE_DELIVERY_THRESHOLD, PROMO_CODE } from './store.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const grid = $('#product-grid');
const search = $('#search');
const regionFilter = $('#region-filter');
const dietFilter = $('#diet-filter');
const drawer = $('#cart-drawer');
const backdrop = $('#drawer-backdrop');
const checkout = $('#checkout-dialog');
const state = { cart: loadCart(), promo: '', filters: { query: '', region: 'All', diet: 'All' } };
let cartOpener = null;

function loadCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem('mama-africa-cart') || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([id, quantity]) => products.some((p) => p.id === id) && Number.isInteger(quantity) && quantity > 0).map(([id, quantity]) => [id, Math.min(quantity, 20)]));
  } catch { return {}; }
}

function saveCart() { try { localStorage.setItem('mama-africa-cart', JSON.stringify(state.cart)); } catch {} }

function populateSelect(select, values) {
  select.innerHTML = values.map((value) => `<option value="${value}">${value}</option>`).join('');
}

function renderProducts() {
  const filtered = filterProducts(products, state.filters);
  $('#result-count').textContent = `${filtered.length} ${filtered.length === 1 ? 'dish' : 'dishes'} ready for your table`;
  $('#empty-results').hidden = filtered.length !== 0;
  grid.hidden = filtered.length === 0;
  grid.innerHTML = filtered.map((product) => `
    <article class="product-card">
      <div class="product-visual" style="background:${product.gradient}">
        <span role="img" aria-label="Illustration of ${product.name}">${product.emoji}</span><em>${product.prepTime}</em>
      </div>
      <div class="product-info">
        <span class="product-origin">${product.origin} · ${product.category}</span>
        <div class="product-title-row"><h3>${product.name}</h3><strong>${money(product.price)}</strong></div>
        <p>${product.description}</p>
        <div class="card-footer"><span class="rating" aria-label="Rated ${product.rating} out of 5">★ ${product.rating} · ${product.diets[0]}</span><button class="add-button" type="button" data-add="${product.id}">Add to table</button></div>
      </div>
    </article>`).join('');
}

function renderCart() {
  const totals = cartDetails(state.cart, products, state.promo);
  $('#cart-count').textContent = totals.itemCount;
  $('#cart-count').setAttribute('aria-label', `${totals.itemCount} items`);
  if (!totals.lines.length) {
    $('#cart-body').innerHTML = `<div class="empty-cart"><span aria-hidden="true">🍽️</span><h3>Your table is waiting.</h3><p>Add a dish or two and make tonight delicious.</p><button type="button" class="button secondary" data-close-cart>Browse the menu</button></div>`;
    $('#cart-footer').innerHTML = '';
    return;
  }
  $('#cart-body').innerHTML = totals.lines.map((item) => `
    <div class="cart-line">
      <div class="cart-line-art" style="background:${item.gradient}">${item.emoji}</div>
      <div><h3>${item.name}</h3><p>${item.origin} · ${money(item.price)}</p><div class="quantity"><button type="button" data-quantity="${item.id}" data-value="${item.quantity - 1}" aria-label="Decrease ${item.name}">−</button><output aria-label="Quantity">${item.quantity}</output><button type="button" data-quantity="${item.id}" data-value="${item.quantity + 1}" aria-label="Increase ${item.name}">+</button></div><button class="remove" type="button" data-remove="${item.id}">Remove</button></div>
      <strong>${money(item.lineTotal)}</strong>
    </div>`).join('');
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - totals.subtotal);
  $('#cart-footer').innerHTML = `
    <form class="promo" id="promo-form"><label class="sr-only" for="promo-code">Promo code</label><input id="promo-code" placeholder="Promo code" value="${state.promo}"><button type="submit">Apply</button></form>
    <div class="totals"><div><span>Subtotal</span><span>${money(totals.subtotal)}</span></div>${totals.discount ? `<div><span>${PROMO_CODE} discount</span><span>−${money(totals.discount)}</span></div>` : ''}<div><span>Delivery</span><span>${totals.delivery ? money(totals.delivery) : 'Free'}</span></div><div class="grand-total"><span>Total</span><strong>${money(totals.total)}</strong></div></div>
    <button class="button primary checkout-button" id="checkout-button" type="button">Continue to checkout</button><p class="delivery-note">${remaining ? `${money(remaining)} away from free delivery` : 'You unlocked free delivery'}</p>`;
}

function announce(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(announce.timer); announce.timer = setTimeout(() => toast.classList.remove('show'), 2200); }
function updateCart(next) { state.cart = next; saveCart(); renderCart(); }

function openCart(opener = document.activeElement) {
  cartOpener = opener; renderCart(); backdrop.hidden = false; drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; $('#close-cart').focus();
}
function closeCart() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); backdrop.hidden = true; document.body.style.overflow = ''; cartOpener?.focus(); }

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add]'); if (!button) return;
  const product = products.find((p) => p.id === button.dataset.add);
  updateCart(addItem(state.cart, product.id)); announce(`${product.name} added to your table`);
  button.textContent = 'Added ✓'; setTimeout(() => { button.textContent = 'Add to table'; }, 1000);
});

drawer.addEventListener('click', (event) => {
  const quantity = event.target.closest('[data-quantity]');
  const remove = event.target.closest('[data-remove]');
  if (quantity) updateCart(setItemQuantity(state.cart, quantity.dataset.quantity, Number(quantity.dataset.value)));
  if (remove) updateCart(setItemQuantity(state.cart, remove.dataset.remove, 0));
  if (event.target.closest('[data-close-cart]')) closeCart();
  if (event.target.closest('#checkout-button')) { closeCart(); $('#checkout-total').textContent = money(cartDetails(state.cart, products, state.promo).total); checkout.showModal(); }
});
drawer.addEventListener('submit', (event) => {
  if (event.target.id !== 'promo-form') return; event.preventDefault();
  const value = $('#promo-code').value.trim().toUpperCase(); state.promo = value === PROMO_CODE ? value : '';
  renderCart(); announce(value === PROMO_CODE ? '10% off applied — nice choice!' : `Try ${PROMO_CODE} for 10% off`);
});

$('#cart-button').addEventListener('click', (event) => openCart(event.currentTarget));
$('#close-cart').addEventListener('click', closeCart); backdrop.addEventListener('click', closeCart);
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && drawer.classList.contains('open')) closeCart(); });

[search, regionFilter, dietFilter].forEach((control) => control.addEventListener('input', () => {
  state.filters = { query: search.value, region: regionFilter.value, diet: dietFilter.value }; renderProducts();
}));
$('#clear-filters').addEventListener('click', () => { search.value = ''; regionFilter.value = 'All'; dietFilter.value = 'All'; state.filters = { query: '', region: 'All', diet: 'All' }; renderProducts(); search.focus(); });
document.querySelectorAll('[data-region], [data-region-jump]').forEach((button) => button.addEventListener('click', () => {
  const region = button.dataset.region || button.dataset.regionJump; regionFilter.value = region; state.filters.region = region; renderProducts(); $('#menu').scrollIntoView();
}));

$('[data-close-dialog]').addEventListener('click', () => checkout.close());
$('#checkout-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget)); const errors = validateCheckout(values);
  document.querySelectorAll('.field-error').forEach((node) => { node.textContent = errors[node.dataset.error] || ''; });
  event.currentTarget.querySelectorAll('input').forEach((input) => input.setAttribute('aria-invalid', errors[input.name] ? 'true' : 'false'));
  if (Object.keys(errors).length) { event.currentTarget.querySelector(`[name="${Object.keys(errors)[0]}"]`)?.focus(); return; }
  const order = `MA-${String(Date.now()).slice(-6)}`;
  $('#checkout-content').innerHTML = `<div class="success"><div class="success-symbol" aria-hidden="true">✦</div><p class="kicker">Order ${order}</p><h2>The table is set.</h2><p>Thank you, ${values.name.split(' ')[0]}. Your demo order is confirmed and a receipt is heading to ${values.email}.</p><button class="button primary" type="button" id="finish-order">Back to the market</button></div>`;
  updateCart({}); state.promo = ''; $('#finish-order').addEventListener('click', () => checkout.close());
});

populateSelect(regionFilter, REGIONS); populateSelect(dietFilter, DIETS); renderProducts(); renderCart();
