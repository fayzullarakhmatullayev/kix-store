# 13 · Cart page, hosted checkout, thank-you page, past orders, paid orders in PostHog

Status: done

**Request:** "Build the cart page from the attached design using Wix's cart, and send shoppers to Wix's hosted checkout with a thank you page at the end.

Let shoopers add a customized shoe to the cart with its design code, using the wix manage skill to add a design code field to the products.

Show past orders on the account page, and use the wix app skill to add a backend event that sends every paidd order to PostHog with revenue."

## Goal

A shopper opens `/cart` from the header bag and sees their Wix cart as the design shows: every line with photo, color, size, quantity and price, plus any custom design's code. They can change quantities, remove lines, and apply or remove a Wix coupon. The order summary shows totals from Wix's own estimate. Checkout goes to Wix's hosted checkout and returns to `/thank-you`, which shows the order. Signed-in members see their past orders on `/account`. Every order that becomes paid reaches PostHog as `order_paid` with its revenue, through a Wix backend event extension, released live.

## Out of scope

- Shop Pay, or any express pay button: Wix's hosted checkout doesn't offer it, so the design's "OR · Shop Pay" block is left out.
- Star ratings on the recommendations: no review data exists (AGENTS.md: never invent ratings).
- An order detail page, order tracking, returns or cancellations from the account page.
- Changing shipping rates (decided below), creating coupons, payment setup (the owner's step).
- The kit's `CartDrawer`, `CartButton` and `QuickAdd`: still unmounted; the cart is a page.
- Linking guest orders to their browsing in PostHog (decided below).
- A PostHog revenue dashboard: the event is verified with a query; building a dashboard can follow plan 09.

## Decisions

- **The Design code field already exists, so no product change.** A read through the Wix Manage recipes (`GET /stores/v3/products/{id}` for all 12) shows every product has the optional `Design code` FREE_TEXT modifier, max 20 characters (seeded in plan 06). Plan 12 already sends it (`customTextFields`) and step 4 there confirmed it on the Wix cart line. This plan shows it in the cart, at checkout (Wix shows modifiers by itself), on the thank-you page and in past orders.
- **Shipping: Wix stays free for every order, and the copy changes** (user's answer). Both Wix shipping options are free, with no conditions. The cart's Shipping row reads "FREE" only when Wix's estimate returns a zero shipping price; otherwise it reads "Calculated at checkout". The design's perk row "On all orders over $50" becomes "On every order". AGENTS.md's policy line "free shipping on orders over $100" is updated at close-out.
- **PostHog attribution: the member, else anonymous** (user's answer). `distinct_id` is `buyerInfo.memberId` when the buyer was signed in; the frontend already identifies members by that ID. Otherwise it is `order:<orderId>`, sent with `$process_person_profile: false`. No email, name, address or typed text is ever sent.
- **Release in this plan** (user's answer): one `npm run release -- --version-type major` after every local check passes. It's the first event extension. Then the user marks a test order as paid in the dashboard, and I confirm the event arrives in PostHog.
- **A paid order means** `paymentStatus` becoming `PAID`, from `orders.onOrderPaymentStatusUpdated` (`@wix/ecom`) with `previousPaymentStatus !== 'PAID'`. The event fires once per order. The event's `uuid` is the order GUID, so a retried delivery doesn't double-count.
- **Revenue** is `priceSummary.total.amount` as a number, plus `currency`. Also sent: `order_id`, `order_number`, `item_count`, `custom_items` (lines with a design code) and `member` (boolean). Line names and codes aren't sent: product IDs are enough (`product_ids`).
- **Past orders: our server endpoint, elevated after checking the caller.** Search Orders lists only the "Read Orders" permission scope and has no member-caller note. `/api/account/orders` reads the caller with `getCurrentMember`, then elevates `orders.searchOrders` filtered on `buyerInfo.memberId` = the caller's ID: 2 Wix calls. It returns `Cache-Control: private, no-store` and the same pattern as `/api/account/name`. A member never passes an ID.
- **Thank-you page: read directly as the visitor.** Get Order's docs say that when a member or visitor calls it, Wix returns the order only if they placed it. So `/thank-you?orderId=…` calls it in the browser: no elevation, no server endpoint.
- **Checkout returns:** the kit's `checkoutUrl()` currently sends both callbacks to `/`. It changes to `thankYouPageUrl: /thank-you` (Wix appends `orderId`), `postFlowUrl: /cart` (abandoned or interrupted checkout) and `cartPageUrl: /cart`. That's a three-URL edit to a kit file; its logic stays the same.
- **Design codes on cart lines:** the kit's `toLine` (`cart-core.ts`) ignores Cart V2's `modifierGroups`. It gains one mapping that appends each modifier as `"<label>: <details>"` to `descriptionLines`, matching the kit's own format. The cart UI recognizes the `Design code: KX-…` line.
- **Custom line display:** the design circle in **equal slices** with the code and an "Edit design" link to `/products/<slug>?code=…`. Part shares are only measured in 3D, and the cart has no model. The slug comes from the line's Wix URL (`/product-page/<slug>`).
- **"You might also like":** 4 products from the catalog in one server call (`searchCatalog`, limit 8). In the browser, products already in the cart are hidden and the first 4 shown. It uses the existing `ProductCard` (`ratio="landscape" flat`), as on the product page. "View all" goes to `/shop`.
- **Line photo tiles** cycle the existing pastel tones (sand, mint, peach, rose) by position, as the design's colored tiles do. Wix's cart image is the colorway photo.
- **The header bag links to `/cart`** (it already does). After an add, the product page's status line gains a "View cart" link.
- **Loading, empty and error states:**
  - Loading: skeleton lines and a skeleton summary.
  - Empty: "Your bag is empty." with a "Shop now" button to `/shop`.
  - Error: the kit's `error` in an `Alert`.
  - Line statuses: out of stock or removed shows a note on the line and disables Checkout ("Remove unavailable items to check out").
- **Pages carry `noindex`:** `/cart` and `/thank-you` (per-visitor content; the HTML shell is the same for all, so no `no-store` is needed). The orders API sends `private, no-store`.
- **Analytics** (catalog additions; no typed text, so the coupon code is never sent):
  - `cart_viewed {item_count}`
  - `cart_quantity_changed {product_id, quantity}`
  - `cart_line_removed {product_id}`
  - `coupon_applied {success}`
  - `checkout_started {item_count, custom_items}`
  - `order_confirmation_viewed {order_id}`
  - server-side: `order_paid`
- **Phone (390):** one column in this order:
  1. title row;
  2. lines, each with a 7rem photo on the left and the details on the right; the price sits under the name, the stepper and Remove on one row;
  3. Order summary;
  4. Promo code card;
  5. perks;
  6. recommendations, 2 per row.

## Context

- **Skills:** `wix-app` (BACKEND_EVENT, COMMON-EVENTS, SECRETS, the identity rules), `wix-manage` (stores product reads, coupons query, shipping options query, find orders), `wix-headless-kit` and `wix-headless-templates/storefront/INSTRUCTIONS.md` (the `useCart` contract; checkout only through `checkout()`; totals from the estimate; shipping "calculated at checkout").
- **Docs read:**
  - Create Redirect Session (`callbacks.thankYouPageUrl`, `postFlowUrl`, `cartPageUrl`; `orderId` appended after an eCommerce checkout): https://dev.wix.com/docs/api-reference/business-management/headless/redirects/create-redirect-session.md
  - Get Order (member or visitor callers get only their own orders): https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/get-order.md
  - Search Orders (`buyerInfo.memberId` filter; scope Read Orders): https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/search-orders.md
  - Payment Status Updated (`onOrderPaymentStatusUpdated`, `data.order`, `data.previousPaymentStatus`): https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/payment-status-updated.md?apiView=SDK
  - Catalog V3 eCommerce integration (`customTextFields`): https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/e-commerce-integration.md
- **Site state (read 2026-12-07, `.seed/probe-13.mjs`):**
  - all 12 products have `Design code` (FREE_TEXT, 20);
  - coupon `SUMMER20` (MoneyOff, active);
  - two shipping options, both "Free shipping", rate 0, no conditions;
  - 0 orders.
- **Code:**
  - `src/wix/storefront/cart.ts`, `cart-core.ts`, `cart-store.ts`, `types.ts`;
  - `src/hooks/storefront/useCart.ts`;
  - `SiteHeader.astro` (bag link `/cart`, live count);
  - `ProductCard`, `QuantityStepper` (both twins), `Card`, `Alert`, `Skeleton`, `Input`, `Button`, `SectionHeader`;
  - `src/data/palette.ts` (`decodeDesign`, `designSegments`, `describeDesign`);
  - `/api/account/name` (caller-checked elevated pattern);
  - `account.astro`, `account-page.ts`;
  - `analytics.ts`.
- **Earlier plans:** 06 (store data, Design code modifier), 08 (product page, recommendations), 12 (design code on the cart line, `modifierGroups` finding), 05/09 (PostHog wrapper, member `identify`).

## Approach

**Who owns what:** cart, coupons, totals and checkout belong to Wix eCommerce through the kit's data layer and `useCart`. Orders belong to Wix eCommerce. The paid-order signal is a Wix backend event extension (the first `src/extensions.ts`), which sends to PostHog over HTTPS. UI is our primitives; layout is `site.css`.

### `/cart` page

`src/pages/cart.astro`:
- SiteHeader `bar`;
- a server-rendered recommendations pool (one `searchCatalog` call);
- the `CartView` React island (`client:load`) over `useCart`.

The `CartView` layout at 1440:

- **Title row:**
  - "Your Cart": condensed, uppercase, `--text-display`, black weight.
  - Below it, "{n} Items": condensed uppercase `--text-h3`, `--color-text-secondary`. It reads "1 Item" when singular and counts quantities (`cart.itemCount`).
  - Right-aligned on the title's baseline: "Continue shopping →", condensed uppercase `--text-small`, `--color-text-secondary`, arrow icon `arrow-right`, linking `/shop`.
- **Two columns:** `grid-template-columns: minmax(0, 1fr) var(--size-cart-summary)` (proposed token `32rem`), gap `3.5rem`, aligned to the top.
- **Lines** (left column; each row `grid-template-columns: var(--size-cart-thumb) minmax(0,1fr) auto`, gap `1.5rem`, padding-block `1.5rem`, separated by `--color-border` rules):
  - **Photo:** `--ratio-tile-wide` tile, radius `--radius-card`, pastel tone background; the image is contained. Proposed token `--size-cart-thumb: 13.75rem` (est.: 218 px at 1024 → 220 px).
  - **Name:** condensed uppercase bold `--text-title`, ink.
  - **Color:** from the "Color" description line, `--text-body`, `--color-text-secondary`.
  - **"Size: 9.5":** `--text-body`, ink.
  - **Custom design:** the design circle (segments swatch, static, equal slices), "Custom design · KX-0tB0" and an "Edit design" text link.
  - **Stepper and Remove:** the `QuantityStepper` primitive (min 1, max `availableQuantity`), and a "Remove" text button with the `trash` icon, right-aligned on the stepper's row.
  - **Price (right column):** `linePrice` bold `--text-price`; when present, `compareAtLinePrice` sits below it, struck through, `--color-text-secondary`, `--text-small`.
  - **Status note** when not IN_STOCK: Badge or small `--color-error` text, in the kit's per-status copy.
  - While an operation runs, the line dims (`.is-busy`) and its controls disable.
- **Order summary card** (right column; `Card` style, padding `2rem`, `--shadow-card`, radius `--radius-panel`):
  - **Title:** "Order Summary", condensed uppercase `--text-h2`.
  - **Rows:** `--text-body` label in `--color-text-secondary`, value ink right.
    - "Subtotal ({n} items)".
    - "Shipping", with a `help-circle` icon; its tooltip title reads "Shipping is set at checkout". The value is "FREE" in `--color-success` when the estimate's shipping is 0, else "Calculated at checkout".
    - "Discount" "−{discount}" in `--color-success`, only when `cart.discount` is set.
    - Fee and tax rows only when present, as the kit drawer does.
  - **Total:** a rule, then "Total" `--text-h3` and the value bold `--text-h2`.
  - **Checkout:** a full-width primary button, uppercase "Checkout", `--size-control`. It calls `checkout()`, showing a loading state and the error inline.
- **Promo code card** (same card style, below, gap `1.5rem`):
  - **Title:** "Promo Code", condensed uppercase `--text-title`.
  - **Field row:** an `Input` ("Enter promo code") and an "Apply" button (primary, `--size-control`).
  - **Applied:** a `tag` icon and "{CODE} applied!" in `--color-success`, with an `x` icon button "Remove promo code".
  - **Errors:** the kit's message under the field.
  - **Perks:** separated by rules, each an icon (`--size-icon`) with a title (`--text-body` medium) and a line (`--text-small` secondary):
    - truck, "Free Shipping", "On every order";
    - package, "Easy Returns", "30-day returns";
    - shield-check, "Secure Checkout", "Hosted, encrypted checkout" (the product page's wording).
- **"You might also like":** `SectionHeader` (h2 size, "View all →" to `/shop`), then a 4-column grid of `ProductCard ratio="landscape" flat` from the pool, skipping products in the cart.
- **Thank-you redirect state:** none here; `/cart` is also Wix's `postFlowUrl`, so an abandoned checkout lands back on the cart.

### `/thank-you`

`src/pages/thank-you.astro` and the `OrderConfirmation` island:
- reads `orderId`;
- calls `getOrder` (new data-layer function `src/wix/storefront/orders.ts`, through `wixModule(orders)` like the kit's other modules);
- refreshes the cart store (Wix converted the cart).

It shows:
- "Thank you" (display), then "Order #{number}" and the date;
- each line with photo, name, description lines (design code included) and quantity × price;
- subtotal, shipping, discount and total from `priceSummary`;
- the payment status in words ("Paid", or "Awaiting payment" for offline or manual payments);
- "Continue shopping" and, for members, "View your orders" (`/account#orders`).

Without `orderId`, or when the order can't be read, it shows "Thanks for your order." and the same links, without details (no error leak).

### `/account` orders

An "Orders" card (`id="orders"`) above Saved designs, rendered by `account-page.ts` from `/api/account/orders`:
- rows: number, date, status badge (payment status), total and item count;
- a `<details>` element expands the lines (name, size and color lines, design code, quantity, price);
- states: loading skeleton; empty "No orders yet." with a Shop link; error alert.

### Backend event

```bash
npm run generate -- --params '{"extensionType":"EVENT", …}'
```

It's generated for `orders.onOrderPaymentStatusUpdated` (exact params from `npx wix schema generate --type EVENT`), with `name` and `aiContext` added per EXTENSION_METADATA.md. The handler:
1. ignores the event unless `paymentStatus === 'PAID'` and `previousPaymentStatus !== 'PAID'`;
2. builds the payload above;
3. POSTs `{ api_key, event: 'order_paid', distinct_id, uuid: order._id, timestamp, properties }` to `${POSTHOG_HOST}/i/v0/e/`, with no dependency;
4. on failure, logs with `console.error`; it never throws.

Key and host: the PostHog project key is public (it already ships as `PUBLIC_POSTHOG_KEY`). How backend extensions read env on this host is verified in step 6 (`process.env` per SECRETS.md, or `wix env`), before code relies on it.

### Kit edits

They are small and listed in Files: callbacks in `cart.ts`, and the `modifierGroups` mapping in `cart-core.ts`. Kit logic is otherwise untouched.

**Proposed tokens:**
- `--size-cart-summary: 32rem` (est. 368 px at 1024 → 517);
- `--size-cart-thumb: 13.75rem` (est.).

**No new secrets.** No new dependencies: `@wix/ecom` is installed; `@wix/redirects` is already used.

## Steps

- [x] 1. Kit edits: checkout callbacks (`/thank-you`, `/cart`) and the `modifierGroups` → `descriptionLines` mapping. Check: `fetchCart()` after a custom add shows `Design code: KX-…`; `checkoutUrl()` returns a Wix URL; `npm run check`.
- [x] 2. `/cart` page: `CartView` island, summary, promo code, perks, recommendations, every state; tokens; analytics events. Check, in Edge at 1440 and 390 against the design:
  - add a colorway shoe and a custom shoe;
  - change quantity; remove;
  - apply `SUMMER20` and remove it; a bad code shows Wix's message;
  - check the empty, loading and error states;
  - Checkout opens Wix checkout (URL host is the Wix site);
  - list every difference.
- [x] 3. `/thank-you` page and `getOrder` data function. Check: with no orders yet, the no-`orderId` and bad-`orderId` states render; the full state is checked in step 7 with a real order.
- [x] 4. `/api/account/orders` and the account Orders card. Check: a signed-out call gets 401; stubbed rendering at 1440 and 390 (list, expanded, empty, error); `npm run check`.
- [x] 5. Product page: a "View cart" link in the add-to-cart status. Check: shown after an add.
- [x] 6. Backend event extension, generated with the CLI, plus the env check. Check: `npm run check`, `npm run build`; `src/extensions.ts` registers it; the handler unit-checked locally with a sample payload (PAID → one POST built; PENDING → none).
- [x] 7. Release and live test. **Release:** `npm run release -- --version-type major --comment "Plan 13: cart, checkout, orders, paid-order event"`. **Test order:** on the live site, add a custom shoe and check out to the end; with no payment method, use the owner's manual payment option if offered, or the dashboard. **Mark it paid:** the user marks the order paid in the Wix dashboard. **Checks:**
  - `/thank-you` shows the order with its design code;
  - `/account` lists it (the user signed in, in their own browser);
  - PostHog has one `order_paid` with `revenue`, `currency`, `order_id` and `distinct_id` = the member ID, found by a PostHog MCP query;
  - marking it paid again (or a re-delivery) adds no second event.
- [x] 8. Regression and build. Check:
  - first load of `/cart` fetches no three.js;
  - `/design-system` twins hydrate;
  - `npm run check` and `npm run build`;
  - `dist/_worker.js` has no three.js.

## Files

- **Create:**
  - `src/pages/cart.astro`, `src/pages/thank-you.astro`, `src/pages/api/account/orders.ts`;
  - `src/components/storefront/CartView.tsx`, `src/components/storefront/OrderConfirmation.tsx`;
  - `src/wix/storefront/orders.ts` (`getOrder` DTO);
  - `src/data/cart.ts` (recommendation pool), `src/data/orders.ts` (account orders DTO and fetch);
  - the event extension files the CLI generates, and `src/extensions.ts`.
- **Change:**
  - `src/wix/storefront/cart.ts` (callbacks), `src/wix/storefront/cart-core.ts` (`modifierGroups`);
  - `src/pages/account.astro`, `src/scripts/account-page.ts`;
  - `src/components/storefront/ProductDetailView.tsx` (View cart link);
  - `src/scripts/analytics.ts`;
  - `src/styles/global.css` (tokens, cart and order primitive styles), `src/styles/site.css` (cart, thank-you and orders layout);
  - `src/components/ui/icons.ts` and `react/Icon.tsx` (any new Lucide icons: `trash`, `tag`, `truck`, `package`, `shield-check`, `help-circle`, `x`, as needed);
  - `AGENTS.md` at close-out (the shipping policy line and owners).
- **Not committed:** `.seed/probe-13.mjs` (git-ignored).

## Acceptance criteria

- WHEN a shopper opens `/cart` with items THE SITE SHALL show each line's photo, name, color, size, quantity, line price, any struck compare-at price, and any design code, with totals from Wix's estimate.
- WHEN a shopper changes a quantity, removes a line, or applies or removes a coupon THE SITE SHALL update the Wix cart and the totals, and show Wix's message when a coupon fails.
- WHEN a line is out of stock or removed THE SITE SHALL say so on the line and disable Checkout.
- WHEN a shopper presses Checkout THE SITE SHALL send them to Wix's hosted checkout, AND after the order THE SITE SHALL show `/thank-you` with that order; an abandoned checkout returns to `/cart`.
- WHEN a custom shoe is in the cart THE SITE SHALL show its design circle, its code, and an Edit design link that reopens it.
- WHEN a signed-in member opens `/account` THE SITE SHALL list their orders, newest first, and only theirs.
- WHEN an order's payment status becomes PAID THE SITE SHALL send exactly one `order_paid` event to PostHog with its revenue and currency, attributed to the member when there is one, with no personal data.
- WHEN the cart is empty, loading or failed THE SITE SHALL show the empty, skeleton or error state.

## Verification

- `npm run check`, `npm run build`, and the `three` grep on `dist/_worker.js`: outputs shown.
- **Screenshots** (Edge, 1440 and 390): `/cart` with lines (one custom), with a coupon applied, empty, error; `/thank-you` (no order, real order); `/account` Orders (stubbed and real). Each is compared with the design, and differences listed.
- **Raw Wix reads:**
  - the cart line `modifierGroups` versus the UI;
  - the redirect session's callbacks, logged from the request body;
  - the test order in the dashboard: `https://manage.wix.com/dashboard/a18933c8-cf53-4681-8c5c-181e1f394116/ecom-platform/orders-list`.
- **PostHog:** a query for `order_paid` showing properties and `distinct_id`; the count stays 1 after a second paid update.
- **Analytics:** the client events' payloads captured as in plans 11 and 12.
- **Access:** a signed-out `GET /api/account/orders` gets 401.

## Risks and open questions

- **Release:** it publishes the live site (approved for this plan) as a **major** version, which the first event extension needs. The live site gains everything committed since the last release (plans 10–12 included).
- **Payments:** until the owner connects payments and a premium plan, checkout may show "We can't accept online payments." The test order may need the owner to create or mark it paid in the dashboard. The event is triggered by that payment-status change either way.
- **Env in backend events:** how the extension reads the PostHog key and host on this headless host is unverified. Step 6 checks it first; fallback: a build-time constant from `PUBLIC_POSTHOG_KEY`, which is public anyway.
- **Event delivery:** if the event never arrives after the release, check the app's permission scope (Read Orders) and `.wix/debug.log`. The user may need to approve a permission in the dashboard; that's listed under "You need to" if so.
- **Search Orders as a member** wasn't probed (no member token here). The plan elevates after checking the caller, the documented pattern for business-wide reads.
- **Costs:** no Wix AI credits, no money; one release.

## Result

Built as planned: `/cart` over the kit's cart, Wix's hosted checkout returning to `/thank-you` (or `/cart`), past orders on `/account`, a "View cart" link on the product page, and the `order_paid` backend event, released live as a major version.

**Verified:** `/cart` against live Wix data at 1440 and 390 (custom line with design code, quantity, remove, `SUMMER20` on/off, bad code, checkout reaching Wix's checkout on the site's domain); `/thank-you` no-order, bad-order and stubbed-order states; account Orders list/expanded/empty/error (stubbed) and a signed-out 401 with `private, no-store`; the live paid order: one `order_paid` in PostHog (revenue 110.88 USD, order #10001, the member's id, 1 custom item, no duplicate), and the account endpoint's member search returns it.

**Differed from the plan:**
- **Live test order made by API, not checkout.** The site is on Wix's free plan, which can't take payments, so checkout can't finish. With the user's approval, `.seed/paid-test-13.mjs` created a manual order (Create Draft Order → Create Order From Draft, channel `BACKOFFICE_MERCHANT`, no notifications) for the user's member and recorded an offline payment (Add Payments), which fired the event. The order was then archived; archived orders still show on `/account`. A real checkout → `/thank-you` round trip stays unverified until the plan is upgraded.
- **Env in backend events:** `@wix/astro` builds event extensions separately, without `astro:env`; the handler reads `process.env.PUBLIC_POSTHOG_KEY` (set by `wix env set`), declared locally since the project has no Node types.
- **No `name`/`aiContext`** on the event: its builder is `@wix/astro/builders`, which declares neither (EXTENSION_METADATA.md).
- `npm run generate` added `@wix/crm` for its sample handler; reverted (unapproved dependency).
- **Shipping row:** Wix's estimate can't confirm delivery without an address (`MISSING_DELIVERY_METHOD`), so "FREE" comes from the store's config (every shipping option is free) per the user's decision, with a help tooltip.
- **Cart events use `product_slug`:** cart line DTOs carry no product id.
- **Kit edits beyond plan:** `cart-core.ts` maps `INVALID_COUPON_CODE` and reads Wix error bodies that arrive as JSON text in `message`, so a bad code reads "That code doesn't exist…" instead of raw JSON.
- If the cart can't be read at all, the kit's `fetchCart` returns an empty cart, so the page says "Your bag is empty." (mutation errors still show).

**Lessons:**
- Order lines from the SDK carry `image` as a Wix media object; a stub with a plain URL comes back `null`.
- Create Order From Draft returns `committedDraftOrder.orderId`, not an `order`.
- After adding SDK imports, a running dev server serves "504 Outdated Optimize Dep" and every page script that imports it silently stops (the user saw `/account` stuck on loading). Restarting with `node_modules/.vite` cleared fixed it.
- Run `npm run check` again after any edit, not just the build: a build passes with type errors.
