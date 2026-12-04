# Mama Africa Market

A responsive Kenyan food storefront for Nairobi and nearby towns, built with HTML, CSS and JavaScript. No production dependencies or build step are required.

## Run

```bash
npm start
```

Open **http://localhost:4173**. Run `npm run verify` for syntax, pricing, membership, checkout and static-server checks.

## What works

- Twelve Kenyan menu items with KSh prices, explicit portions, local search aliases (`chapo`, `madondo`, `kuku`), category/diet filters and a KSh 300 budget filter.
- Twenty-nine delivery areas across Nairobi, Kiambu and the surrounding towns. Area changes update the basket and checkout immediately; an unselected or unknown area never silently receives free delivery.
- Kenyan mobile validation for `07`, `01`, `254` and `+254` formats. Estate/building/house and landmark fields replace city/postal code. Email and delivery notes are optional.
- M-PESA as the default payment preference, plus cash on delivery.
- Mama Plus monthly delivery membership: activation, persisted expiry, cancellation, qualifying delivery discounts and expiry checks. The fee is separate from food orders and is never added repeatedly to baskets.
- Quantity limits, JAMBO10 food discount, browser-local basket persistence, keyboard-accessible basket/dialogs and repeat checkout without a page reload.

This is a frontend demo. No money is collected, no M-PESA prompt is sent, no order reaches a kitchen or rider, and no SMS/email is sent. Membership activation is a simulation stored in this browser, not an authenticated paid entitlement. Only the basket, area ID and demo membership dates are persisted; contact and delivery-address fields are not.

## Proposed starting prices

Prices were researched on **4 December 2026** using public Kenyan delivery-app listings. These are Mama Africa's proposed menu prices, not a claim that identical portions cost the same at every restaurant. Search-index snapshots and live pages can differ, and address-specific promotions and delivery fees change.

| Dish | Portion | Proposed KSh |
| --- | --- | ---: |
| Beef pilau & kachumbari | 1 plate | 450 |
| Chapati & beans | 2 chapatis + beans | 300 |
| Ugali, beef & sukuma | 1 plate | 400 |
| Githeri special | 1 bowl | 250 |
| Mukimo & beef stew | 1 plate | 450 |
| Chicken biryani | 1 plate | 550 |
| Nyama choma platter | ½ kg goat + sides | 950 |
| Kuku choma & chips | ¼ chicken + chips | 600 |
| Chips masala | 1 portion | 250 |
| Beef samosas | 3 pieces | 150 |
| Chai & mandazi | 3 mandazi + 300 ml chai | 150 |
| Family pilau tray | Serves 4, with four chapatis | 1,600 |

Pricing references:

- [Lembeni Swahili Dishes on Uber Eats](https://www.ubereats.com/ke/store/lembeni-swahili-dishes/kxHetuN6RVWIVuiLefpNMQ) lists beef pilau at KSh 450 and beef rice at KSh 400. These anchor the everyday meat meals.
- [Swahili Dishes on Uber Eats](https://www.ubereats.com/ke/store/swahili-dishes/AUNgffy_TYWtq4L5w1JfVg) lists beef pilau at KSh 460, two chapatis at KSh 120 and two samosas at KSh 120. The indexed menu also lists chapati and beans at KSh 320. Mama Africa uses a rounded KSh 300 entry meal.
- [Savan Foods on Bolt Food](https://new-food.bolt.eu/en/320-nairobi/venue/41366-savan-foods) has indexed prices of KSh 260 for githeri, KSh 195 for mukimo, KSh 260 for beef stew and KSh 455–585 for chicken/choma items. These informed githeri, mukimo with stew and the chicken plate. Side dishes are not automatically included in competitor prices.
- [Rozana’s Ngumba on Uber Eats](https://www.ubereats.com/ke/store/rozanas-ngumba/mUNELJn9X2GS0spFFY-yew) lists quarter chicken with chips at KSh 700, chicken biryani at KSh 800 and chips masala at KSh 460. Mama Africa's chicken and chips prices are proposed budget positioning below those listings, not a matched quote.
- [Choma Zone on Uber Eats](https://www.ubereats.com/ke/store/choma-zone-kilimani/Mi9g5QPfVqi2X0dAM7KR8g) lists ½ kg mbuzi choma at KSh 1,100. The KSh 950 Mama Africa platter is a lower-price proposal whose meat and sides costs need checking.
- [Loky’s Plate on Uber Eats](https://www.ubereats.com/ke/store/lokys-plate/4q8M4aewUiW1HWDLITJvig) has an indexed beef samosa price of KSh 50, informing the three-piece KSh 150 pack. [Crave Restaurant](https://www.ubereats.com/ke/store/crave-restaurant/FyIseJCaUiG2H_6GnvI7Uw) lists three mandazi at KSh 50 and Kenyan tea at KSh 50; Mama Africa's KSh 150 combo allows a higher base for its specified tea portion and packaging.
- The family tray is our own bundle proposal: four individual KSh 450 pilau plates total KSh 1,800; the tray is KSh 1,600 with chapatis. Validate the portion and preparation cost before selling it.

## Delivery and Mama Plus

| Setting | Proposed rate / rule |
| --- | --- |
| Nairobi CBD | KSh 100 |
| Westlands, Parklands, Kilimani, Kileleshwa, South B/C, Eastleigh | KSh 150 |
| Lavington, Lang’ata, Buruburu, Donholm, Umoja, Embakasi, Kasarani, Roysambu | KSh 200 |
| Karen, Ruaka, Kiambu, Kikuyu, Ruiru, Syokimau, Mlolongo | KSh 250 |
| Juja, Ngong, Ongata Rongai, Athi River | KSh 300 |
| Thika, Kitengela | KSh 350 |
| Standard free delivery | Food subtotal of KSh 2,500 or more |
| Mama Plus membership | KSh 350 per calendar month |
| Member free delivery | Food subtotal of KSh 600 or more, in every listed area |
| Below the member minimum | Standard area fee |

The KSh 100–350 delivery bands are our provisional zone model, not competitor quotes. [Chapati Masters on Uber Eats](https://www.ubereats.com/ke/store/chapati-masters/hk7Aad5VX3C4d0QoGX_O3g) exposes a KSh 120 fee and [Zarda Café](https://www.ubereats.com/ke/store/zarda-cafe/e_nWx7o4UWOXTIPaWrFGqQ) an indexed KSh 140 fee, useful as inner-city reference points only. A kitchen location and actual rider quotes are still needed to confirm each route, especially Thika and Kitengela. The KSh 2,500 standard free-delivery threshold is also our proposed promotion.

Membership benchmarks:

- [Uber One Kenya](https://www.uber.com/ke/en/uber-one/) publicly lists **KSh 280/month**, with zero delivery fee on qualifying orders of **KSh 600 or more** at participating stores.
- [TechTrends Kenya's October 2026 comparison](https://techtrendske.co.ke/2026/10/19/bolt-plus-subscription-kenya/) reports **Glovo Prime at KSh 400/month** and Bolt Plus at KSh 280/month. The Glovo figure is secondary reporting, not an authenticated in-app quote.

Mama Plus is positioned between those monthly prices at KSh 350 and uses the KSh 600 food minimum. The monthly fee covers delivery benefits; it does not include meals. At a KSh 150 normal delivery fee, three qualifying orders avoid KSh 450 in delivery charges, or KSh 100 after the proposed membership fee. This is a customer savings illustration, not proof of operating profitability.

Both free-delivery thresholds use the **food subtotal before JAMBO10**. Discounts never apply to delivery or the membership fee. Membership validity is one calendar month in Nairobi time, with month-end dates clamped correctly; it expires automatically in the demo, with manual reactivation and no automatic billing. Ending the demo membership removes benefits immediately.

## Demo walkthrough

1. Choose Ruiru, then add beef pilau and chapati & beans: KSh 750 food + KSh 250 delivery = KSh 1,000.
2. Open Mama Plus from the basket and activate the demo membership. Delivery becomes free; the food order is KSh 750. The proposed KSh 350 monthly membership fee is separate.
3. Apply `JAMBO10`: food becomes KSh 675 and delivery remains free because eligibility uses the KSh 750 subtotal.
4. Continue to checkout, try an empty submit, then enter a name, Kenyan mobile, estate/building/house and landmark. Email is optional.
5. Submit the demo and inspect the receipt. Start another order without reloading.
6. Add only githeri: its KSh 250 subtotal is below the member minimum, so normal delivery applies.
7. Refresh to check basket/membership persistence, then end the demo membership to restore standard charges.

## Configuration and live launch boundary

Edit the menu in `src/products.js`. Delivery areas/fees, free-delivery thresholds, membership price, minimum and validation live in `src/store.js`. The versioned storage key prevents old dollar-priced baskets from being reused as Kenyan orders.

The mobile-number format follows the [Communications Authority of Kenya numbering plan](https://www.ca.go.ke/sites/default/files/2026-04/Numbering%20Plan%20Kenya%20April%202026.pdf); formatting validation does not verify ownership or M-PESA eligibility.

Real ordering needs a server-side order store, verified payment callbacks, customer accounts and authoritative membership dates/entitlements, plus kitchen/rider dispatch and notifications. M-PESA and monthly billing are not connected. Production prices must be recalculated server-side, not trusted from this browser. Confirm recipe portions, ingredients, packaging, labour, rider costs and the proposed delivery subsidy before making the commercial settings live.
