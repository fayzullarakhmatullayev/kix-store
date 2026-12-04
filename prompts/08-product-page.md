# 08 · Product page on real Wix data

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Buld the product page from attached design using real Wix data from the storefront part of the wix headless kit skill. Include the photo gallery, color and size pickers, add to cart, the detil sections and the recommendations. Show the 3D button and the 3D View thumbnail but keep them disabled for now." (design: `prompts/designs/product.png`, 867×1815)

## Goal

A shopper opens `/products/<slug>` (every product card already links there) and sees the product from Wix:

- Gallery: the photo gallery with thumbnails and arrows. The 3D button and a 3D View thumbnail are shown but disabled.
- Top info: name, price, and a one-line category label ("Men's Shoe").
- Pickers: picking a color swaps the photo; a size grid marks sizes that can't be bought.
- Add to Cart: adds the chosen variant to the Wix cart. It confirms inline and updates a live count on the header's bag icon.
- Below the fold: the perks row, About This Product with the feature list, Product Details, Shipping & Returns, and You Might Also Like (4 products from the same sport).

## Out of scope

- The 3D viewer and customizer: the button and thumbnail are disabled, with a "3D view coming soon" label.
- The cart page and checkout: the bag icon links to `/cart`, which a later plan builds.
- The Design code field: the 3D customizer fills it later, so the page doesn't show it.
- Reviews and star ratings (user decision: leave them out; there's no source).
- The wishlist heart (user decision: leave it out).
- Size Guide and Fit & Sizing: there's no content (plan 06 gap).
- A release; I'll ask at the end.

## Decisions

### Kit (storefront playbook)

- **Page frame:** the page follows the PDP skeleton exactly:
  - an SSR `fetchProductBySlug`;
  - `wixMetadata` with the product page identifiers;
  - `<SEO.Tags>` with `loadSEOTagsServiceConfig` (`STORES_PRODUCT`);
  - a real 404 for a missing slug.

  It passes the product to one React island as `initial`.
- **The island:** `ProductDetailView` runs on `useProductDetail`, which owns option selection, variant resolution, stock, `canAdd`, `blockedReason` and `add()`. We render its `optionGroups` with our own `ColorSwatch` and `SizeSelector` twins instead of the shipped `OptionPicker`: the design wins, as in plan 07. We never resolve variants or gate the button ourselves.

### Your decisions

- **Preselected color:** the main photo's color starts selected and named ("Color: Forest / Gum") through `selectOption` after mount. Size starts empty, and the button reads "Choose a size": the hook's `blockedReason`, shown under the button.
- **After add:** the inline line "Added to cart · Size 9, Forest / Gum", announced, plus the header bag count. A small `CartCount` island on the kit's cart store (`client:only`) shows the number of items on the bag icon, on every page that has the header. Errors from `add()` show inline.
- **Reviews, ratings, wishlist:** left out.

### Defaults I picked

- **Prices:** formatted like the cards ("$139", `formatPrice` on the variant's or product's amount). A struck compare-at price and an "N% off" badge appear only when Wix has a compare-at price, matching the design system's card. No product has one today.
  - The kit's rule says not to compute a percent-off. The design and our card already do it, from real Wix prices only; flagged under Risks.
- **Category label:** "Men's Shoe" / "Women's Shoe" / "Kids' Shoe" from the product's categories (men, women, kids). It reads "Shoe" when the product is in more than one of them or in none. Products have no main category (plan 06).
- **Description:**
  - The lede under the price is the first paragraph of `descriptionHtml`.
  - About This Product shows the remaining paragraphs, or the whole description when there's only one.
  - Feature bullets come from the `<slug>-features` info section, one bullet per paragraph, each with the same neutral icon. Per-bullet icons are a gap.
- **Product Details:** only rows with data. Colorway is the selected color. Material and Care come from the `materials` and `care` sections. Style, Origin and SKU are left out (gaps).
- **Shipping & Returns block:** the confirmed policies: "Free standard shipping on orders over $100. 30-day returns." No "Learn More" link (no page yet).
- **Perks row** (design copy kept where it's a confirmed policy):
  - Free Shipping · On orders over $100
  - Easy Returns · 30-day return policy
  - Secure Checkout · "Hosted, encrypted checkout" (true of Wix's checkout; "multiple payment options" isn't confirmed).
- **Gallery:**
  - Main image: the hook's `imageUrl` for the picked color, else the selected gallery photo.
  - Arrows step through the gallery photos.
  - Thumbnails: the gallery photos (2 per product today, one per colorway) plus a disabled "3D View" thumbnail.
  - The expand icon opens the photo in a dialog (Esc closes, focus returns).
  - The design's 6 angles are a gap: we show what Wix has.
- **3D:** the "3D" button on the photo and the 3D View thumbnail are visible, `disabled`, with `aria-describedby` text "3D view coming soon".
- **Recommendations:** "You Might Also Like" holds up to 4 other products from the product's sport category, fetched on the server and excluding the current product. Court 1 Retro is never placed first. "View All" links to `/category/<sport>`. Cards use `ProductCard` (stacked, name over price, no stars).
- **Breadcrumbs:** none (not in the design, and products have no main category).
- **Header and footer:** the standard bar and footer, as on explore.

### Layout at 1440

The design is 867 wide, so widths scale ×1.66. Vertical spacing scales ×1.0: the Add to Cart button is 48 tall, our control size.

- **Gallery:** three columns: thumbnails (5.5rem), the main photo on its tile tone (about 40rem wide, 32.5rem tall, contained), and the info column (about 30rem).
- **Info column:** the "Men's Shoe" caption; the name as H1 (40/48, condensed bold uppercase); the price row (price 32px bold, struck price, discount badge); the lede.
- **Pickers:** "Color: name", the swatches, then "Size" over the size grid (5 per row).
- **Buy button:** Add to Cart, full width, bag icon, with the reason or confirmation line under it.
- **Below:** the perks row (3 tiles, `FeatureTile`); a divider; About This Product (H3 plus the description) beside the bullet list; a divider; Product Details (a two-column table) beside Shipping & Returns; a divider; You Might Also Like (H3 with "View All", 4 cards).

### Phone (390)

- The gallery is a bounded band (photo max 45vh) with the thumbnails as a scrolling row under it (the kit's rule: image, name, price, first choice and button in the first screen).
- Then the info, pickers and button; the perks stacked; About and Details stacked; recommendations as 2 columns.

### New pieces

- **Tokens:** `--size-gallery-h: 32.5rem`, `--size-thumb-col: 5.5rem`, `--text-price-lg: 2rem` (with its line height). The design's price is larger than `--text-price`.
- **Twins:** `ColorSwatch` and `SizeSelector` twins exist. They gain per-choice `disabled` and `name` labels; the Astro versions are kept in step. `ThumbnailStrip`'s twin gains a disabled item.
- **New primitives:** `DetailTable` (Astro, label/value rows) and the `CartCount` island.

### Server cost

`fetchProductBySlug`, SEO config, `fetchCategories` (2), and one `searchCatalog` for the recommendations (2): about 6 sub-requests, run in parallel after the product read.

## Context

- Design `prompts/designs/product.png`; plan 06's product data map (the gaps listed there).
- Kit: `wix-headless-templates/storefront/INSTRUCTIONS.md`: the PDP skeleton, the ProductDetailView rules (gallery, first screen, never resolve variants), the hard rules.
- Source:
  - `product-detail-store.ts`: state, `selectOption`, `add`, `imageUrl`, `blockedReason`.
  - `cart-store.ts`: `getCartState`, `subscribeCart`, `refreshCart`.
  - `types.ts`: `ProductDetail`, `OptionGroupView`.
- Catalog data: `.seed/kix-catalog/products/*/product.json` (2 colorways, 10 sizes, Features/Materials/Care sections, optional Design code).
- Builds on plans 01, 06 and 07 (`ProductCard` twin, `formatPrice`, `ExploreChrome` pattern, Layout `seo-tags` slot).

## Steps

- [x] 1. Tokens and primitives: twin updates (disabled choices, a disabled 3D thumb), `DetailTable`, the `CartCount` island in `SiteHeader`; `/design-system` updated. (check: `npm run check`; twins identical; the count shows a number after a cart add in a test)
- [x] 2. `src/data/product.ts`: the product, category label, sport category, recommendations, description split; the page `src/pages/products/[slug].astro` with SEO and 404. (check: HTML for one slug shows name, price, sections, 4 recommendations; an unknown slug gives 404)
- [x] 3. `ProductDetailView.tsx`: gallery, pickers, add to cart, every state (blocked reason, adding, added, error, out-of-stock size). (check: interaction script: color swaps the photo and the Colorway row, size enables the button, add → "Added to cart" and the header count goes up, the cart read back from Wix holds that variant)
- [x] 4. The sections below the fold, and the phone layout. (check: no overflow at 390; the first screen holds the photo, name, price, colors and button)
- [x] 5. Compare at 1440 and 390 with the design, list differences, fix, repeat. (check: screenshots; home, explore and `/design-system` unchanged)

## Files

- Create:
  - `src/pages/products/[slug].astro`, `src/data/product.ts`;
  - `src/components/storefront/ProductDetailView.tsx`, `src/components/storefront/CartCount.tsx`;
  - `src/components/ui/DetailTable.astro` (and a React twin if the island needs it).
- Change:
  - `src/components/ui/react/{ColorSwatch,SizeSelector,Thumbnail}.tsx` and their Astro versions;
  - `src/components/ui/SiteHeader.astro` (bag count slot);
  - `src/styles/{global,site}.css`, `src/pages/design-system.astro`, `prompts/README.md`.

## Acceptance criteria

- WHEN a shopper opens `/products/kix-summit-high` THE SITE SHALL show its Wix photo, name, "$139", the "Men's Shoe" label, Forest / Gum preselected, 10 sizes, Add to Cart reading "Choose a size", the sections from Wix, and 4 Basketball recommendations.
- WHEN they pick Navy / Gum THE main photo and the Colorway row SHALL switch to Navy / Gum.
- WHEN they pick a size and press Add to Cart THE variant SHALL be in the Wix cart, AND the page SHALL say "Added to cart", AND the header bag count SHALL go up.
- WHEN the 3D button or the 3D View thumbnail is pressed THE SITE SHALL do nothing, AND both SHALL read as disabled to screen readers.
- WHEN `/products/<unknown>` is opened THE SITE SHALL answer 404.
- WHEN opened at 390px THE first screen SHALL hold the photo, name, price, colors and the button's row, with no horizontal scroll.

## Verification

- `npm run check`, `npm run build`.
- The interaction script output: color, size, add, header count, and the cart read back from Wix.
- The server render check for one slug, and the 404 check.
- Screenshots next to the design at 1440 and 390, with the difference list.
- Regression screenshots of `/`, `/category/lifestyle` and `/design-system`.

## Risks and open questions

- **Test cart:** a test add creates a real cart for the test browser's visitor. It's anonymous and harmless, but it does exist in Wix.
- **Percent-off badge:** the kit's playbook says not to compute it, while the design system's card and this design show it. It's kept, from Wix prices only; it never shows today (no compare-at prices).
- **Price format:** Wix's preformatted prices follow the site's Language & Region (plan 06), so we format them ourselves.
- **Gallery:** two photos per product, so the gallery is thinner than the design's six angles.
- **Estimated values:** the column widths, gallery height, perks tile sizes and section gaps are estimated from the image.
- **No cost,** and no new dependencies.

## Result

Built as planned on the kit's PDP skeleton and `useProductDetail`. Checks: `npm run check` 0 errors; `npm run build` complete; `/products/kix-summit-high` 200, `/products/nope` 404; interaction script (Forest / Gum preselected, Navy swaps photo alt and Colorway, size 9 enables the button, add → "Added to cart · Size 9, Navy / Gum", bag "1", the Wix cart holds the line after reload, zoom opens and Esc closes, 3D button and thumbnail disabled); no horizontal overflow at 390 or 1440; `/design-system` twins equal (heights 510/510 and 859/859, disabled inputs 2/2); home and `/category/lifestyle` unchanged.

**Differed from the plan**

- No `CartCount` island: a small script in `SiteHeader.astro` subscribes to the kit's `cart-store` and fills a `[data-cart-count]` badge (lighter than an island on every page). The bag link gained a hidden "Bag" label and ", N items".
- `--size-thumb-col` wasn't needed (the strip uses `--size-thumb-w`); `--text-price-lg` is 1.75rem/2rem, not 2rem. Added `--ratio-tile-landscape` (182/128) for the recommendation cards (`ProductCard ratio="landscape"`).
- Recommendations: Basketball has only 2 products, so the sport's products are topped up from the whole catalog to 4 (one more `searchCatalog`, 2 sub-requests).
- `SizeSelector` already had per-choice `available`; `ColorSwatch` gained it. `ThumbnailStrip` items gained `disabled` and `note`. New `DetailTable` (Astro + React twin) and a React `SectionHeader` twin.
- Phone: the photo band is 32vh (not 45vh) and thumbnails 3rem, and the lede moves under the button, so the button fits the first 844px screen.
- The status line under the button reads the kit's `blockedReason` ("Choose Size").

**Differences from the design (decisions or data gaps):** no reviews, stars or wishlist (user decisions); 2 photos per product instead of 6 angles; no Size Guide or Fit & Sizing; Product Details has no Style, Origin or SKU; feature bullets share one check icon; no compare-at price, so no struck price or "% off" today; Secure Checkout copy is "Hosted, encrypted checkout". Estimated from the image: column widths, gallery height, price size, perks tile size and section gaps.

**Lessons**

- `.thumb` is `flex: 0 1 var(--size-thumb-w)` with a `min-width`: shrinking thumbnails on phones needs both `flex-basis` and `min-width`.
- A persistent dev "504 Outdated Optimize Dep" after adding island imports clears only by stopping the server, deleting `node_modules/.vite`, and restarting.
