# 09 · PostHog across the store: events, error tracking, dashboard

Status: approved

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "can youimplement posthog wherever needs to be appled for"

## Goal

The owner sees the store's shopping in PostHog:

- what gets viewed;
- which colors and sizes get picked;
- what gets added to the cart, and from which list;
- how Explore's filters and search are used;
- where shoppers drop off;
- the browser errors shoppers hit.

All of it sits on one "Kix store" dashboard. This plan also finishes plan 05 (the base setup), whose code exists but has never sent an event because no project token is set. No personal data and no typed text ever leaves the browser.

## Out of scope

- **Session replay** (user decision): `disable_session_recording` stays `true`.
- **Feature flags and experiments:** a later plan, with server-picked versions.
- **The cart page and checkout events:** there's no cart page yet. Wix's hosted checkout runs on Wix's domain, so `checkout_started` belongs to the cart plan.
- **Source-map upload for readable error stacks:** it needs a PostHog personal API key in the build, so it gets a later plan of its own. Stacks arrive minified; we add a `page` and an `area` property to tell errors apart.
- **A reverse proxy** against ad blockers (plan 05 deferred it).
- **Server-side capture** (`posthog-node`): every event here happens in the browser.

## Decisions

### Your decisions

- **Token:** you authorize the PostHog MCP. I read the US project's token through it, and use it to check that events arrive and to build the dashboard.
- **Scope:** store events plus error tracking.
- **Dashboard:** yes, one "Kix store" dashboard.

### Defaults I picked

- **Plan 05 is finished inside this plan** (its steps 1 and 4–6: token, pageview check, auth events, `dist/` secret grep), then marked `done`. Splitting it out would just repeat the same token step.
- **Product identity in events:**
  - The product's Wix id and slug, its price as a number, and the currency `USD`.
  - Color and size choice names ("Navy / Gum", "9"): catalog data, not personal.
  - Never the shopper's search term (AGENTS.md rule), email, name or member data. The member id is used only through `identify`, as in plan 05.
- **Events fire on shopper actions only:**
  - The preselected color sends nothing; `product_viewed` carries it instead.
  - A filter change sends once, when the shopper acts, not again when results land.
  - Explore's server-rendered first view sends no filter event; `$pageview` with the URL covers it, and Explore's URL keys hold no typed text except `q`.
- **The URL search term is stripped.** `before_send` removes the search query key from `$current_url` and the referrers on every page, since a shared filtered link would otherwise send it. I'll confirm the exact key name in `src/data/explore.ts` while building.
- **Error tracking:**
  - `capture_exceptions: { capture_unhandled_errors: true, capture_unhandled_rejections: true, capture_console_errors: false }`. Console errors stay off because Wix's known console noise would flood it.
  - A `reportError(error, { area })` helper in the wrapper (`posthog.captureException`), used in the few catch blocks that swallow errors shoppers feel: add to cart, the Explore query, the auth forms.
  - `before_send` also applies to `$exception` events, so their URLs lose queries the same way.
- **Card clicks:**
  - One delegated listener: grids get `data-track-list="home_new|home_popular|explore|recommendations"` and cards get `data-product-id`, in both the Astro card and its React twin.
  - It sends `product_card_clicked` with a beacon, since the click navigates.
  - Autocapture stays on for everything else (hero buttons, nav, bag icon).
- **The newsletter placeholder:** `newsletter_submitted {}` (no email, no field values) measures demand for a real newsletter. Its form never sends anything else.

### Event catalog (additions to plan 05's)

| Event | When | Properties |
| --- | --- | --- |
| `product_viewed` | product page island mounts | `product_id`, `product_slug`, `price`, `currency`, `color` (preselected) |
| `product_color_selected` | shopper picks a color | `product_id`, `color` |
| `product_size_selected` | shopper picks a size | `product_id`, `size` |
| `product_added_to_cart` | `add()` resolves | `product_id`, `product_slug`, `variant_id`, `color`, `size`, `price`, `currency`, `quantity` |
| `add_to_cart_failed` | `add()` throws | `product_id`, plus a `reportError` exception |
| `product_photo_zoomed` | zoom dialog opens | `product_id` |
| `product_card_clicked` | a card or its bag button is clicked | `product_id`, `list`, `position` (1-based) |
| `products_filtered` | shopper changes price, colors, sort or clears filters on Explore | `filter` (`price`/`color`/`sort`/`clear`), `category` (slug or `all`), `colors_count`, `has_price_range`, `sort` |
| `products_searched` | a shopper's search results land | `category`, `result_count`, `has_results` (never the term) |
| `newsletter_submitted` | footer form submitted | none |

## Context

- AGENTS.md: Who owns what (analytics), the Rules (no personal data or typed text, mask `$referrer`, a dated `defaults`, failures never block the UI) and Docs first.
- Plan 05 (`prompts/05-posthog-base.md`):
  - Its code is in commit `87b4792`: `src/scripts/analytics.ts` (`track`, `trackAfterAuth`, `resetAnalytics`, identify sync, `before_send`), `src/components/Analytics.astro` in `Layout.astro`, the `envField`s in `astro.config.mjs`, and the auth events in `auth-form.ts`, `forgot-form.ts`, `account-menu.ts` and `account-page.ts`.
  - `.env.local` has no `PUBLIC_POSTHOG_KEY`.
- Versions:
  - `posthog-js` 1.457.6, pinned.
  - `@posthog/types` lists `CONFIG_DEFAULTS_DATES`, with `2026-08-30` the newest, so plan 05's pin stays.
  - `capture_exceptions?: boolean | ExceptionAutoCaptureConfig` (`capture_unhandled_errors`, `capture_unhandled_rejections`, `capture_console_errors`) and `captureException(error, props)` were read in the installed types.
- PostHog plugin skills aren't installed. The wizard hand-off (`.posthog/wizard-spellbook-F5TZox/README.md`) downloaded none and points at https://posthog.com/docs/libraries/astro. I'll read the error-tracking docs (https://posthog.com/docs/error-tracking/installation) before step 2.
- Code read:
  - `ProductDetailView.tsx` (plan 08);
  - `ExploreView.tsx` (`act()` handlers for price, color, sort, search, clear);
  - `ProductCard.astro` (the card link and the bag button both go to the product page);
  - `SiteFooter.astro` (the placeholder newsletter);
  - the kit's `ProductVariant.variantId`.

## Approach

- **`analytics.ts`:**
  - the new catalog entries;
  - `reportError()`;
  - `capture_exceptions` in `init`;
  - the search-key strip in `beforeSend`;
  - `trackCardClicks()`: one document click listener that reads `closest('[data-product-id]')` and its `[data-track-list]` grid. It's started from `initAnalytics`, so every page has it.
- **`ProductDetailView.tsx`:** `track()` calls in the existing handlers (mount, color, size, zoom, add success and failure). No change to the kit's logic.
- **`ExploreView.tsx`:**
  - `track('products_filtered')` inside the existing `act()` handlers;
  - `products_searched` when the in-flight search lands (the `actedOn` path plan 07 already tracks).
- **Cards and grids:**
  - `ProductCard.astro` and `react/ProductCard.tsx` add `data-product-id`.
  - The grids in `index.astro`, `products/[slug].astro` and `ExploreView.tsx` add `data-track-list`.
- **`SiteFooter.astro`:** the placeholder submit handler calls `track('newsletter_submitted', {})`.
- **Env:** `PUBLIC_POSTHOG_KEY` goes in `.env.local` and `wix env set`. It's public by design, since the project token ships in the bundle; no secret is involved.
- **Dashboard (PostHog MCP), "Kix store":**
  - a funnel: `product_viewed` → `product_size_selected` → `product_added_to_cart`;
  - product views by `product_slug`;
  - adds to cart by `product_slug`;
  - Explore filter use by `filter`;
  - searches with no results (count);
  - exceptions over time;
  - sign-ups and sign-ins over time.
- No new tokens, no UI change, no server code, no backend sub-requests, no new dependency.

## Steps

- [x] 1. Finish plan 05:
  - token via the MCP → `.env.local` and `wix env set`;
  - a dev page sends one `$pageview` to `us.i.posthog.com`;
  - the payload has no query string in the referrer and no email.

  Check: the network capture output, then MCP: the event is in the project.
- [x] 2. `analytics.ts`: the catalog additions, `reportError`, `capture_exceptions`, the search-key strip, the card-click listener. Check: `npm run check`; a thrown test error in dev arrives as `$exception` with a stripped URL.
- [x] 3. Product page events and `data-product-id` / `data-track-list` on cards and grids. Check: the interaction script sends `product_viewed`, a color pick, a size pick, an add and a zoom, with only the catalog properties; a recommendation click sends `product_card_clicked` with `list=recommendations`.
- [x] 4. Explore and newsletter events. Check: the script changes price, a color, sort and a search on `/shop`; the payloads hold no search term anywhere (URL, properties, `$set`).
- [ ] 5. Auth events (plan 05's step 5) checked end to end. Check: sign-in → `signed_in` and the identified person has the member id only; sign-out → `signed_out` and a new anonymous id.
  - Uses an existing test member. No sign-up, so no new real member.
- [x] 6. The dashboard via the MCP. Check: the dashboard URL and its insights listed.
- [x] 7. `npm run check`, `npm run build`, the `dist/` grep for the Wix client secret, regression screenshots (`/`, `/shop`, a product page, `/design-system` twins). Check: the outputs.

## Files

- Change:
  - `src/scripts/analytics.ts`;
  - `src/components/storefront/ProductDetailView.tsx`, `ExploreView.tsx`;
  - `src/components/ui/ProductCard.astro`, `react/ProductCard.tsx`, `SiteFooter.astro`;
  - `src/pages/index.astro`, `src/pages/products/[slug].astro`;
  - `.env.local` (git-ignored);
  - `prompts/05-posthog-base.md` (close-out), `prompts/README.md`.
- Create: none.

## Acceptance criteria

- WHEN any page loads with the token set THE SITE SHALL send one `$pageview`, and nothing at all when the token is missing or PostHog is blocked.
- WHEN a shopper opens a product, picks a color or size, zooms or adds to cart THE SITE SHALL send the matching catalog event with only its listed properties.
- WHEN a shopper clicks a product card THE SITE SHALL send `product_card_clicked` with the list and the 1-based position, and the navigation SHALL not wait for it.
- WHEN a shopper filters, sorts or searches on Explore THE SITE SHALL send `products_filtered` or `products_searched`, AND no event, URL or property SHALL contain the search term.
- WHEN an uncaught error or a failed add to cart happens THE SITE SHALL send an `$exception` event, AND the page SHALL keep working.
- WHEN a member signs in THE SITE SHALL identify them by Wix member id only.
- THE dashboard "Kix store" SHALL exist in the PostHog project with the funnel and insights listed above.

## Verification

- `npm run check` and `npm run build` output; the `dist/` grep for the client secret.
- The Playwright capture of requests to `us.i.posthog.com`: event names and properties per step, plus a search for the test search term, email and member name across all payloads, expecting no match.
- MCP queries: the last events by name and the identified person's properties.
- The dashboard link.
- Regression screenshots at 1440 and 390, and the `/design-system` twins check.

## Risks and open questions

- **Live data:** the live site sends events only after a release; I'll ask then. Dev events also go to the same project (`$host` tells them apart, and the dashboard filters out `localhost`).
- **Ad blockers** drop some events until a proxy exists.
- **Minified stacks:** error stacks are minified until source maps are uploaded (a later plan).
- **Wix SDK rejections:** unhandled rejections from Wix's own SDK may show up as exceptions. If they're noisy, I'll add PostHog suppression rules rather than turning capture off.
- **Test sign-in:** it needs an existing member's password. If none is usable, the auth check falls back to plan 05's `trackAfterAuth` unit path plus Google, and I'll say so.
- **Cost:** PostHog free tier. No money, no Wix AI credits, no new dependency.

## Result

Filled at close-out.
