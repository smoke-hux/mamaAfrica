# Mama Africa Market

A presentation-ready, responsive African food storefront built with plain HTML, CSS, and JavaScript. It has no install step or production dependencies.

## Run the presentation

```bash
cd mama-africa-market
npm start
```

Open **http://localhost:4173**.

## Suggested demo flow

1. Use **Start in East Africa** to show region filtering.
2. Search for `rice`, then clear the filters.
3. Add two or three dishes and open **Your table**.
4. Change quantities and apply promo code **JAMBO10**.
5. Continue to checkout and show the inline validation with an empty submit.
6. Complete the form using any 5-digit postal code and place the demo order.
7. Refresh before checkout to demonstrate that the cart is saved locally.

This is a frontend demonstration: orders are confirmed in the browser and no real payment is processed.

## Quality checks

```bash
npm run verify
```

The suite checks syntax, cart calculations, free-delivery boundaries, promo behavior, search/filter combinations, stale product safety, and checkout validation.
