# 07 · Explore page (shop and category) on real Wix data

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the explore page from the attached design using real Wix data from the storefront part of the wix headless kit skill. Include the category list with counts, price and color filters, search and the product grid, and keep the chosen filters in the page address so a filtered view can be shared." (design: `prompts/designs/explore.png`, 1055×1491)

## Goal

A shopper can browse the whole Kix catalog at `/shop`, or one category at `/category/<slug>` (Lifestyle, Running, …, Men, Women, Kids, New Arrivals, Popular). In the left sidebar they pick a sport category (with live counts), narrow by price range and color, search by name and sort. The grid, heading count and filters update from Wix across the whole catalog. The selection lives in the address (for example `/category/lifestyle?min=100&max=200&q=high&choice=…&sort=…`), so a copied link opens the same filtered view, rendered filtered from the first paint.

## Out of scope

- Product pages and the cart: the bag button links to `/products/<slug>` (404 until the product page plan).
- Ratings and review counts (no source, plan 06 gaps).
- Color families (user decision: real colorways).
- The design's sidebar-header variant (user decision: standard header).
- A release; I'll ask at the end.

## Decisions

- **Kit (storefront playbook):**
  - Category pages follow the playbook's skeleton exactly:
    - an SSR fetch, then props to one React island;
    - the SEO machinery (`wixMetadata`, `<SEO.Tags>`, `loadSEOTagsServiceConfig`, sub-category item type);
    - a real 404 for a missing slug.

    `/shop` follows its shop skeleton.
  - The island is a thin view over the kit's `useShop`, which owns filtering, facets, the price range, search, sort, paging and the address sync. No commerce logic of our own.
  - **The brief wins over the kit's defaults** (the playbook allows it): our own sidebar filter UI from the design instead of the shipped `FilterPanel`, and the bag button on the photo instead of `QuickAdd` (user decision: link to the product page).
- **Address (user):** the kit already mirrors the selection into the query string with `history.replaceState`: `min`, `max`, `q`, `sort`, `choice=option:<facetId>:<choiceId>`.
  - New: the page's server render reads the same keys and passes the filtered first page to the island, so a shared link never flashes the unfiltered grid.
  - The server groups `choice` tokens by facet id into the kit's `FacetSelection[]`. Our colors have no linked choices, so no expansion is needed.
  - Invalid values (non-numeric price, unknown sort) are ignored.
- **Colors (user):** one swatch per Color facet choice Wix returns for the current scope (24 colorways across the catalog), multi-select (OR within the facet), named in a tooltip and for screen readers. A light swatch gets the border ring.
- **Sort (user):** a compact select beside the search box with the kit's sort options (`Object.entries(SORTS)`), kept in the address.
- **Header (user):** the standard `SiteHeader` bar; the sidebar and its divider start below it.
- **Layout at 1440:** vertical sizes are the design's (search box 49 → our 48, about ×1.0), and widths fill 1440 (×1.365).
  - Sidebar 18rem (about 290px) with a 1px divider.
  - Content inset 2rem from the divider and 5rem from the right.
  - Heading row: H1 (40/48, condensed bold uppercase) "**{total} {category} sneakers**", then the search box and sort on the right. The heading reads "12 sneakers" on `/shop`.
  - Grid: 3 columns, gap 2rem; tiles square (245×240 in the design).
  - Each card uses our `ProductCard`: inline name and price row, square ratio, bag button on the photo, no stars.
- **Sidebar (design copy, Kix names):**
  - "SNEAKERS" (H3 24/32 condensed bold uppercase; the design's "SNEAKER'S" apostrophe is a typo).
  - Links to the five sport categories in the store's order, each "NAME (count)" in 14px condensed uppercase: the active one ink with a 2px left bar, the others text-secondary.
  - Then "FILTER" (H3); "PRICE" (14px bold uppercase) over a two-handle range slider bounded by the scope's real min/max prices from Wix, with "$min" / "$max" labels above the ends; "COLOR" (14px bold uppercase) over the swatch grid (5 per row, 22px dots).
  - On `/category/men` and other non-sport categories, the same five sport links show; none is active, and the heading names the current category.
- **Counts** are Wix's `productCount` per category. The heading count is the filtered `total` from Wix.
- **States** (the kit's rules plus AGENTS.md):
  - First load: skeleton tiles.
  - A filter change: the grid stays and dims (`aria-busy`).
  - No products in the category: "No sneakers here yet."
  - Filters match nothing: "No sneakers match these filters" + Clear filters.
  - Error: "We couldn't load sneakers right now." + Try again (`retry()`).
  - More results: "Load more" (`loadMore()`), not seen with 12 products.
- **Price slider** commits on the native `change` event, not per step (AGENTS.md gotcha); keyboard arrows work on both handles.
- **Search** submits on Enter or the black search button (the design's attached square button) and clears with Esc. Search terms are never sent to analytics (AGENTS.md rule; the PostHog plan's `track()` isn't called with them).
- **Phone (390):**
  - Header as elsewhere.
  - The heading (H2 32/40).
  - Search full width, then a row with a "Filters" button and the sort select.
  - The sport categories as a horizontal row of link chips.
  - The grid in 2 columns, name over price (the kit's rule: never squeeze them into one row on a phone).
  - Filters open a dialog sheet with Price and Color, plus a "Show N sneakers" button, closing on Esc and returning focus.
- **New primitives:** `RangeSlider`, `SwatchFilter` (multi-select swatches) and `SearchField` (input with the attached square search button), plus a link variant of `FilterChips` for the phone category row.
- **React twins** for the island: `ProductCard`, `Select`, `SearchField`, `RangeSlider`, `SwatchFilter`, `Skeleton`, `Alert` (same classes as the Astro primitives). The new ones also go on `/design-system`.
- **Tokens:** `--size-swatch-sm 1.375rem` (22px), `--size-range-thumb 1rem`, `--size-range-track 2px`. No new colors.
- **Layout `<head>`:** Layout gets an `seo-tags` slot. When a page passes Wix's SEO tags, Layout leaves out its own title and description so they aren't duplicated.
- **Cache:** the HTML depends only on the address, not the visitor, so no `Cache-Control` change.
- `vite.optimizeDeps` already lists the storefront packages; dev restarts with a clean cache if a new import appears.

## Context

- Design: `prompts/designs/explore.png`, measured (heading cap 33, search box 49 tall, tiles 245×240 with 24px gaps, sidebar 213, swatches 22 in rows of 5).
- Kit: `wix-headless-templates/storefront/INSTRUCTIONS.md`: the contracts (`useShop`, `Facet`, `Category`, `SORTS`), the shop and category skeletons, the ShopView rules.
- Source read: `shop-store.ts` (`URL_KEYS`, `readUrlState` / `writeUrlState`, `start()` adopts the address), `catalog-core.ts` (`CatalogSearchOptions`, `FacetSelection`).
- Installed: `@wix/seo` (components, services) and `@wix/essentials` (`WIX_APPS`).
- Builds on plans 01 (design system), 02 (home cards), 06 (store and data layer) and the home-data follow-up (`formatPrice`, `imgAttrs` in cards).

## Steps

- [x] 1. Primitives and tokens: `RangeSlider`, `SwatchFilter`, `SearchField`, link chips; React twins (`ProductCard`, `Select`, `SearchField`, `RangeSlider`, `SwatchFilter`, `Skeleton`, `Alert`); add them to `/design-system`. (check: `npm run check`; `/design-system` twins identical; keyboard on slider and swatches)
- [x] 2. `src/data/explore.ts`: parse the address into `CatalogSearchOptions`; Layout `seo-tags` slot. (check: unit run on sample addresses prints the parsed options)
- [x] 3. `ExploreView.tsx` island over `useShop`: sidebar, heading, search, sort, price, colors, grid, every state. (check: interaction script: each control changes the grid and the address, Clear filters, error and empty states)
- [x] 4. Pages `/shop` and `/category/[slug]` (skeleton SEO machinery, 404, server render filtered by the address). (check: `npm run check`, `npm run build`; a shared filtered address renders filtered HTML with no flash; unknown slug → 404)
- [x] 5. Phone layout: category chips, Filters sheet. (check: at 390: no overflow, sheet opens and closes with Esc)
- [x] 6. Compare at 1440 and 390 with the design, list differences, fix, repeat. (check: screenshots; home, auth and `/design-system` unchanged)

## Files

- Create:
  - `src/pages/shop.astro`, `src/pages/category/[slug].astro`;
  - `src/components/storefront/ExploreView.tsx`;
  - `src/components/ui/{RangeSlider,SwatchFilter,SearchField}.astro`;
  - `src/components/ui/react/{ProductCard,Select,SearchField,RangeSlider,SwatchFilter,Skeleton,Alert}.tsx`;
  - `src/data/explore.ts`.
- Change: `src/components/ui/FilterChips.astro` (link variant), `src/layouts/Layout.astro`, `src/styles/{global,site}.css`, `src/pages/design-system.astro`, `prompts/README.md`.

## Acceptance criteria

- WHEN a shopper opens `/category/lifestyle` THE SITE SHALL show "4 Lifestyle sneakers", the sidebar with the five sport categories and their counts (Lifestyle active), the price slider bounded by real prices, the colorways present, and 4 cards.
- WHEN they move the price handles, pick colors, search or sort THE grid and heading count SHALL update from Wix, AND the address SHALL hold the selection.
- WHEN that address is opened in a new tab THE first HTML SHALL already show the filtered products and controls.
- WHEN filters match nothing THE SITE SHALL say so and offer Clear filters; WHEN the read fails, an error with Try again.
- WHEN `/category/<unknown>` is opened THE SITE SHALL answer 404.
- WHEN opened at 390px THE page SHALL stack as described with no horizontal scroll.

## Verification

- `npm run check`, `npm run build`.
- Interaction script output (controls → grid, total and address), the shared-address server render check, and the 404 check.
- Screenshots next to the design at 1440 and 390, with the difference list.
- Regression screenshots of `/`, `/sign-in` and `/design-system`.

## Risks and open questions

- The kit's address sync uses `replaceState`, so the back button doesn't step through filter changes. It's shared-link friendly, not history friendly.
- `choice` tokens are opaque ids, not readable names, in shared links.
- With 12 products the counts are small compared with the design's (632 and so on).
- Estimated values: sidebar width, gaps, and swatch and slider sizes, from the image.
- No cost, and no new dependencies.

## Result

Built as planned: `/shop` and `/category/<slug>` on real Wix data, with the selection in the address. The server renders it, so a shared link opens already filtered, even without scripts. Checks: `npm run check` and `npm run build` pass. The interaction script showed each control changing the grid, the count and the address; it also covered Clear filters, error with Try again, the empty category state, and the shared link. The phone sheet test, the 404 test and regressions also passed: home matches the live screenshots pixel for pixel, apart from Wix's "Built on Wix" badge, and the top of `/design-system` is unchanged.

**Differed from the plan**

- **Design pass:**
  - The design's sidebar is white with a faint 2px divider, not a gray panel.
  - Its tiles have square corners and a 48px bag button set into the right edge: ProductCard gains `flat` (Astro and React).
  - The slider handle is 12px, not 16px.
- **Added "All sneakers"** (→ `/shop`) at the top of the sport list. The kit's ShopView rule requires a way back to all products, which the design doesn't show.
- **One new color token,** `--color-field-muted` `#f2f2f2` for the search field (pixel-sampled). The plan said no new colors.
- **Extra shared files:**
  - `ExploreChrome.astro`: header, island and footer for both pages.
  - `productPrice.ts`: card price and badge logic, shared by the Astro card and its twin.
  - `src/data/footer.ts`: the footer content, moved out of `index.astro`.
  - The React `IconButton` gains `href`, and a `filter` icon was added.
- **Kit behavior worked around in the island, not in kit files:**
  - `useShop().loading` turns false as soon as a query *starts*: `query()` sets the page key before the answer. So a query is in flight while `total` is null and the previous products are still on screen. Dimming, the live count and the test's waits use that.
  - `searchCatalog`'s count ignores the search term, so "4 sneakers" showed for a 1-product search. When everything fits on one page, the count is the products returned, on the server too.
- **Duplicate SEO tags:** Wix adds its own default SEO tags (`wix-seo-tag`, e.g. "Category | Kix") to every page, the home page included. Pages therefore carry two `<title>`s; ours (`wix-seo-tags`, from `<SEO.Tags>` or Layout) comes first, and browsers use the first.

**Remaining differences from the design (decisions)**

- The standard header bar; in the design, the sidebar runs up beside the logo.
- A sort select is added; ratings are omitted.
- The design's Football category doesn't exist in our store.
- Square tiles: the design's tiles are 245×240.
- Estimated from the image: sidebar 18rem, gaps, the 22px swatches and their spacing, and the slider size.

**Lessons**

- The kit's shop store reports `loading: false` during a query. Read "in flight" from `total === null` plus an unchanged product list.
- Wix's product count doesn't apply the search expression.
- Wix injects default SEO tags on every page, so keep ours first in `<head>`.
