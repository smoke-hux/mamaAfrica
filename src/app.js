import products, { CATEGORIES, DIETS } from './products.js';
import {
  addItem, setItemQuantity, sanitizeCart, cartDetails, filterProducts, validateCheckout,
  money, FREE_DELIVERY_THRESHOLD, PROMO_CODE, MAX_ITEM_QUANTITY, DELIVERY_AREAS,
  getDeliveryArea, normalizeKenyanPhone, PREMIUM_MONTHLY_PRICE, PREMIUM_MINIMUM_ORDER,
  createDemoMembership, isMembershipActive
} from './store.js';

const $ = (selector, scope = document) => scope.querySelector(selector);
const grid = $('#product-grid');
const search = $('#search');
const categoryFilter = $('#category-filter');
const dietFilter = $('#diet-filter');
const budgetFilter = $('#budget-filter');
const drawer = $('#cart-drawer');
const backdrop = $('#drawer-backdrop');
const checkout = $('#checkout-dialog');
const checkoutForm = $('#checkout-form');
const membershipDialog = $('#membership-dialog');
const storageKey = 'mama-africa-ke-v1';
const saved = loadPreferences();
const state = {
  cart: sanitizeCart(saved.cart, products), promo: '',
  area: getDeliveryArea(saved.area)?.id || '',
  membership: isMembershipActive(saved.membership) ? saved.membership : null,
  filters: { query: '', category: 'All', diet: 'All', budgetOnly: false }
};
let cartOpener = null;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const totalsForCart = () => cartDetails(state.cart, products, state.promo, state.area, state.membership);
const dateLabel = (value) => new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }).format(value);

function loadPreferences() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function savePreferences() {
  // Save only the basket, selected area and demo membership; never contact or address details.
  try { localStorage.setItem(storageKey, JSON.stringify({ cart: state.cart, area: state.area, membership: state.membership })); } catch {}
}
function populateSelect(select, values) {
  select.replaceChildren(...values.map((value) => new Option(value === 'All' ? 'All' : value, value)));
}
function areaOptions() {
  return '<option value="">Choose your area</option>' + [...new Set(DELIVERY_AREAS.map((area) => area.group))].map((group) =>
    `<optgroup label="${group}">${DELIVERY_AREAS.filter((area) => area.group === group).map((area) => `<option value="${area.id}"${state.area === area.id ? ' selected' : ''}>${escapeHtml(area.name)} — ${money(area.fee)} standard</option>`).join('')}</optgroup>`
  ).join('');
}
function renderArea() {
  const area = getDeliveryArea(state.area);
  $('#delivery-area').value = state.area;
  $('#checkout-area').value = state.area;
  $('#area-note').textContent = area
    ? `${area.name}: ${money(area.fee)} standard delivery. ${isMembershipActive(state.membership) ? `Mama Plus: free from ${money(PREMIUM_MINIMUM_ORDER)}.` : `Free from ${money(FREE_DELIVERY_THRESHOLD)}.`} Proposed demo rates.`
    : 'Choose an estate or town to see the proposed delivery fee.';
}
function updateArea(value) {
  state.area = getDeliveryArea(value)?.id || '';
  savePreferences(); renderArea(); renderCart(); renderCheckoutSummary();
}
function renderProducts() {
  const filtered = filterProducts(products, state.filters);
  $('#result-count').textContent = `${filtered.length} ${filtered.length === 1 ? 'dish' : 'dishes'} on the menu`;
  $('#empty-results').hidden = filtered.length !== 0;
  grid.hidden = filtered.length === 0;
  grid.innerHTML = filtered.map((product) => `
    <article class="product-card">
      <div class="product-visual" style="background:${product.color}">
        <span role="img" aria-label="Illustration of ${escapeHtml(product.name)}">${product.emoji}</span>
      </div>
      <div class="product-info">
        <span class="product-origin">${escapeHtml(product.category)}</span>
        <div class="product-title-row"><h3>${escapeHtml(product.name)}</h3><strong>${money(product.price)}</strong></div>
        <span class="product-portion">${escapeHtml(product.portion)}</span>
        <p>${escapeHtml(product.description)}</p>
        <div class="card-footer"><span class="diet-label">${product.diets[0] || ''}</span><button class="add-button" type="button" data-add="${product.id}" aria-label="Add ${escapeHtml(product.name)} to basket">Add to basket</button></div>
      </div>
    </article>`).join('');
}
function deliveryLabel(totals) {
  if (totals.delivery === null) return 'Choose an area';
  if (totals.delivery > 0) return money(totals.delivery);
  return isMembershipActive(state.membership) && totals.subtotal >= PREMIUM_MINIMUM_ORDER ? 'Free with Mama Plus' : 'Free';
}
function totalsMarkup(totals) {
  return `<div><span>Food subtotal</span><span>${money(totals.subtotal)}</span></div>
    ${totals.discount ? `<div><span>${PROMO_CODE} discount</span><span>−${money(totals.discount)}</span></div>` : ''}
    <div><span>Delivery</span><span>${deliveryLabel(totals)}</span></div>
    <div class="grand-total"><span>${totals.delivery === null ? 'Total before delivery' : 'Order total'}</span><strong>${money(totals.total)}</strong></div>`;
}
function renderCart() {
  const totals = totalsForCart();
  $('#cart-count').textContent = totals.itemCount;
  $('#cart-count').setAttribute('aria-label', `${totals.itemCount} items`);
  if (!totals.lines.length) {
    $('#cart-body').innerHTML = '<div class="empty-cart"><span aria-hidden="true">🍽️</span><h3>What are you having?</h3><p>Add your favourites to get started.</p><button type="button" class="button secondary" data-close-cart>Browse the menu</button></div>';
    $('#cart-footer').innerHTML = '';
    return;
  }
  $('#cart-body').innerHTML = totals.lines.map((item) => `
    <div class="cart-line">
      <div class="cart-line-art" style="background:${item.color}" aria-hidden="true">${item.emoji}</div>
      <div><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.portion)} · ${money(item.price)}</p>
        <div class="quantity"><button type="button" data-quantity="${item.id}" data-value="${item.quantity - 1}" data-action="decrease" aria-label="Decrease ${escapeHtml(item.name)}">−</button><output aria-label="Quantity">${item.quantity}</output><button type="button" data-quantity="${item.id}" data-value="${item.quantity + 1}" data-action="increase" aria-label="Increase ${escapeHtml(item.name)}"${item.quantity >= MAX_ITEM_QUANTITY ? ' disabled' : ''}>+</button></div>
        <button class="remove" type="button" data-remove="${item.id}">Remove</button></div>
      <strong>${money(item.lineTotal)}</strong>
    </div>`).join('');
  const threshold = isMembershipActive(state.membership) ? PREMIUM_MINIMUM_ORDER : FREE_DELIVERY_THRESHOLD;
  const remaining = Math.max(0, threshold - totals.subtotal);
  $('#cart-footer').innerHTML = `
    <label class="cart-area-label" for="cart-area">Delivery area<select id="cart-area">${areaOptions()}</select></label>
    <form class="promo" id="promo-form"><label class="sr-only" for="promo-code">Promo code</label><input id="promo-code" placeholder="Promo code" value="${state.promo}" maxlength="30"><button type="submit">Apply</button></form>
    <div class="totals" aria-live="polite">${totalsMarkup(totals)}</div>
    <p class="delivery-note">${!state.area ? 'Choose your area to include delivery in the total.' : remaining ? `Add ${money(remaining)} in food for free delivery${isMembershipActive(state.membership) ? ' with Mama Plus' : ''}.` : 'Your order qualifies for free delivery.'}</p>
    ${!isMembershipActive(state.membership) ? `<button class="membership-link" type="button" data-open-membership>Mama Plus · ${money(PREMIUM_MONTHLY_PRICE)}/month<br>Free delivery on orders ${money(PREMIUM_MINIMUM_ORDER)}+</button>` : ''}
    <button class="button primary checkout-button" id="checkout-button" type="button">Continue to checkout</button>`;
}
function renderCheckoutSummary() { $('#checkout-summary').innerHTML = totalsMarkup(totalsForCart()); }
function renderMembership() {
  const active = isMembershipActive(state.membership);
  $('#membership-status').textContent = active ? `Demo membership active until ${dateLabel(state.membership.expiresAt)}.` : 'Choose a month of delivery benefits.';
  $('#cancel-membership').hidden = !active;
  $('[data-open-membership]', $('#membership')).hidden = active;
  renderArea(); renderCart(); renderCheckoutSummary();
}
function announce(message) {
  const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(announce.timer); announce.timer = setTimeout(() => toast.classList.remove('show'), 3000);
}
function updateCart(next) { state.cart = next; savePreferences(); renderCart(); }
function setBackgroundInert(value) { document.querySelectorAll('.site-header, main, footer').forEach((node) => { node.inert = value; }); }
function openCart(opener = document.activeElement) {
  cartOpener = opener; renderCart(); backdrop.hidden = false; drawer.inert = false;
  drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
  setBackgroundInert(true); document.body.style.overflow = 'hidden'; $('#close-cart').focus();
}
function closeCart() {
  drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); drawer.inert = true;
  backdrop.hidden = true; setBackgroundInert(false); document.body.style.overflow = ''; cartOpener?.focus();
}
function openCheckout() {
  if (!totalsForCart().itemCount) return;
  closeCart(); $('#checkout-content').hidden = false; $('#order-success').hidden = true;
  checkout.setAttribute('aria-labelledby', 'checkout-title'); renderCheckoutSummary(); checkout.showModal();
}
function clearErrors() {
  checkoutForm.querySelectorAll('.field-error').forEach((node) => { node.textContent = ''; });
  checkoutForm.querySelectorAll('[aria-invalid]').forEach((node) => node.removeAttribute('aria-invalid'));
}

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add]'); if (!button) return;
  const product = products.find((p) => p.id === button.dataset.add);
  if (state.cart[product.id] >= MAX_ITEM_QUANTITY) { announce(`Maximum ${MAX_ITEM_QUANTITY} portions per dish.`); return; }
  updateCart(addItem(state.cart, product.id)); announce(`${product.name} added to your basket`);
});
drawer.addEventListener('click', (event) => {
  const quantity = event.target.closest('[data-quantity]');
  const remove = event.target.closest('[data-remove]');
  if (quantity) {
    const { quantity: id, value, action } = quantity.dataset;
    updateCart(setItemQuantity(state.cart, id, Number(value)));
    const nextControl = $(`[data-quantity="${id}"][data-action="${action}"]:not(:disabled)`, drawer) || $(`[data-quantity="${id}"]:not(:disabled)`, drawer);
    (nextControl || $('#close-cart')).focus();
  }
  if (remove) { updateCart(setItemQuantity(state.cart, remove.dataset.remove, 0)); $('#close-cart').focus(); }
  if (event.target.closest('[data-close-cart]')) closeCart();
  if (event.target.closest('#checkout-button')) openCheckout();
});
drawer.addEventListener('change', (event) => {
  if (event.target.id === 'cart-area') { updateArea(event.target.value); $('#cart-area')?.focus(); }
});
drawer.addEventListener('submit', (event) => {
  if (event.target.id !== 'promo-form') return; event.preventDefault();
  const value = $('#promo-code').value.trim().toUpperCase(); state.promo = value === PROMO_CODE ? value : '';
  renderCart(); $('#promo-code').focus(); announce(value === PROMO_CODE ? '10% off your food applied.' : `Try ${PROMO_CODE} for 10% off food.`);
});
$('#cart-button').addEventListener('click', (event) => openCart(event.currentTarget));
$('#close-cart').addEventListener('click', closeCart); backdrop.addEventListener('click', closeCart);
document.addEventListener('keydown', (event) => {
  if (!drawer.classList.contains('open')) return;
  if (event.key === 'Escape') closeCart();
  if (event.key === 'Tab') {
    const controls = [...drawer.querySelectorAll('button:not(:disabled), input, select, a[href]')];
    const first = controls[0]; const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
function updateFilters() {
  state.filters = { query: search.value, category: categoryFilter.value, diet: dietFilter.value, budgetOnly: budgetFilter.checked };
  renderProducts();
}
[search, categoryFilter, dietFilter, budgetFilter].forEach((control) => control.addEventListener('input', updateFilters));
$('#clear-filters').addEventListener('click', () => {
  search.value = ''; categoryFilter.value = 'All'; dietFilter.value = 'All'; budgetFilter.checked = false; updateFilters(); search.focus();
});
$('#budget-jump').addEventListener('click', () => {
  search.value = ''; categoryFilter.value = 'All'; dietFilter.value = 'All'; budgetFilter.checked = true;
  updateFilters(); $('#menu').scrollIntoView(); budgetFilter.focus({ preventScroll: true });
});
$('#delivery-area').addEventListener('change', (event) => updateArea(event.target.value));
$('#checkout-area').addEventListener('change', (event) => {
  updateArea(event.target.value);
  $('[data-error="area"]').textContent = ''; event.target.removeAttribute('aria-invalid');
});
$('[data-close-dialog]').addEventListener('click', () => checkout.close());
checkout.addEventListener('close', () => $('#cart-button').focus());
$('#finish-order').addEventListener('click', () => checkout.close());
checkoutForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(checkoutForm)); const errors = validateCheckout(values);
  checkoutForm.querySelectorAll('.field-error').forEach((node) => { node.textContent = errors[node.dataset.error] || ''; });
  checkoutForm.querySelectorAll('input, select, textarea').forEach((input) => input.setAttribute('aria-invalid', errors[input.name] ? 'true' : 'false'));
  if (Object.keys(errors).length) { checkoutForm.elements.namedItem(Object.keys(errors)[0])?.focus(); return; }
  state.area = values.area;
  const totals = totalsForCart(); if (!totals.itemCount) { checkout.close(); return; }
  const order = `MA-KE-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  $('#success-message').textContent = `Thank you, ${values.name.trim().split(/\s/)[0]}. Here is your demo order summary.`;
  const entries = [
    ['Demo reference', order], ['Delivery area', getDeliveryArea(values.area).name],
    ['Address', values.address.trim()], ['Landmark', values.landmark.trim()],
    ['Mobile', normalizeKenyanPhone(values.phone)], ['Payment preference', values.payment === 'mpesa' ? 'M-PESA (not charged)' : 'Cash on delivery (demo)'],
    ['Delivery', deliveryLabel(totals)], ['Order total', money(totals.total)]
  ];
  if (values.notes.trim()) entries.splice(4, 0, ['Delivery notes', values.notes.trim()]);
  $('#order-summary').replaceChildren(...entries.flatMap(([label, value]) => {
    const term = document.createElement('dt'); const detail = document.createElement('dd');
    term.textContent = label; detail.textContent = value; return [term, detail];
  }));
  $('#checkout-content').hidden = true; $('#order-success').hidden = false;
  checkout.setAttribute('aria-labelledby', 'success-title'); $('#order-success').focus();
  state.promo = ''; updateCart({}); checkoutForm.reset(); clearErrors(); renderArea();
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-open-membership]')) return;
  if (drawer.classList.contains('open')) closeCart();
  membershipDialog.showModal();
});
$('#close-membership').addEventListener('click', () => membershipDialog.close());
$('#activate-membership').addEventListener('click', () => {
  if (!isMembershipActive(state.membership)) state.membership = createDemoMembership();
  savePreferences(); renderMembership(); membershipDialog.close(); $('#cancel-membership').focus();
  announce('Mama Plus demo activated. No payment taken.');
});
$('#cancel-membership').addEventListener('click', () => {
  state.membership = null; savePreferences(); renderMembership(); $('[data-open-membership]', $('#membership')).focus();
  announce('Demo membership ended. Standard delivery fees now apply.');
});
// Recheck expiry after tab suspension and before any order is priced.
document.addEventListener('visibilitychange', () => { if (!document.hidden) renderMembership(); });
setInterval(() => { if (state.membership && !isMembershipActive(state.membership)) { state.membership = null; savePreferences(); renderMembership(); } }, 60000);

populateSelect(categoryFilter, CATEGORIES); populateSelect(dietFilter, DIETS);
$('#delivery-area').innerHTML = areaOptions(); $('#checkout-area').innerHTML = areaOptions();
$('#free-delivery-threshold').textContent = money(FREE_DELIVERY_THRESHOLD);
document.querySelectorAll('[data-premium-price]').forEach((node) => { node.textContent = money(PREMIUM_MONTHLY_PRICE); });
document.querySelectorAll('[data-premium-minimum]').forEach((node) => { node.textContent = money(PREMIUM_MINIMUM_ORDER); });
$('#coverage-groups').innerHTML = [...new Set(DELIVERY_AREAS.map((area) => area.group))].map((group) => {
  const areas = DELIVERY_AREAS.filter((area) => area.group === group);
  return `<div><h3>${group}</h3><p>${areas.map((area) => escapeHtml(area.name)).join(' · ')}</p><p class="coverage-fee">${money(Math.min(...areas.map((area) => area.fee)))}–${money(Math.max(...areas.map((area) => area.fee)))} standard delivery</p></div>`;
}).join('');
renderProducts(); renderMembership();
