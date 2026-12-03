# 02 · Home page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the complete home page from the attached design, the whole landing page from the header and hero down to the footer, using only our design system components. Use placeholder data shaped like the store data types the wix headless kit skill ships so we can swap in real Wix data later. Match the design at desktop and phone width, then release it." (attached: `kix-assets/prompt-assets/wix-home.png`, 774×2032)

## Goal

A shopper landing on `/` sees the Kix storefront home: header, a new-release hero carousel, sport categories, new arrivals, a collection banner, popular shoes, member perks and a footer. It's built only from `src/components/ui/` primitives (new ones are added there), and it reads its data through one function, `getHomeData()`, which returns kit-shaped DTOs from mock data today and from the kit's catalog calls later. The page is released to the live Wix site.

## Out of scope

- Product, category, cart, account, customize and footer pages. Their links point at future routes and return 404 until later plans (approved by the user).
- Real Wix data, the kit deploy, and Stores seeding (the site's Stores currently holds template demo products).
- Newsletter signup and social icons (user decision: link columns only).
- Star ratings (no review source; AGENTS.md says never fake them).
- Analytics.

## Decisions

- **Scale (user):** the design's text and controls stay at design-system sizes. Measured references put the design's own scale at ×1.17: the 41px button is 48 (`--size-control`), the nav label is 13px (`--text-nav`), card names are 14px, and the headline line pitch is 57 (Display 56/64). **Vertical** spacing and heights use ×1.17. **Horizontal** geometry fills 1440 proportionally (×1.86): page gutter 28px, content inset 80px (content width 1280), and grid gaps as listed below. AGENTS.md's "measure against 1440" rule gets reworded at close-out.
- **Perks strip (user):** shown as designed. Free Shipping "On orders over $100", Easy Returns "30-day return policy", Exclusive Access "Early drops & member-only releases". You confirmed these are real Kix policies, and they get recorded in AGENTS.md.
- **Footer (user):** wordmark, copyright and the Shop/Support/Company link columns. No newsletter and no social icons. The right-hand area where the newsletter sat stays empty so the columns keep their design positions.
- **Banner (user):** real collections instead of "Limited collection". It's a 2-slide carousel.
  - Basketball, *Kix Nightshift High*, Black / White photo: eyebrow "Basketball", headline "Built for what's next", text "Icons, reimagined.", button "Explore" → `/category/basketball`.
  - Skate, *Kix Sandlot Suede*, Mocha photo: eyebrow "Skate", headline "Made to roll", text "Suede that wears in, not out.", button "Explore" → `/category/skate`.
- **Release (user):** `wix release --version-type minor` after check, build and the 1440/390 comparison pass. Links to pages that don't exist yet return 404 until later plans.
- **Hero:** a 3-slide carousel from the catalog's "New Arrivals" list. Copy comes from each product's description:
  - *Kix Court 1 Retro* (Team Red / White): "Court heritage, cut high."
  - *Kix Summit High* (Forest / Gum): "Built for the climb, made for the street."
  - *Kix Strap High LX* (Berry / Pink Foam): "Locked in. Lifted up."
  Each slide has the eyebrow "New Release", the product name as the headline, and a "Shop Now" button → `/products/<slug>`. There are 3 dots instead of the design's 4: one per real slide.
- **Carousels:** no autoplay (accessibility). The track is a CSS scroll-snap row, so swiping works on phones. Arrows scroll one slide, and dots show and choose the current slide. Slides have `role="group"`, `aria-roledescription="slide"` and labels like "1 of 3".
- **Photos sit on their own backgrounds.** Catalog photos are square with a pastel studio background, and none matches the design's pale tones. Hero and banner slides show the photo sharp on the right, over a blurred, scaled-up copy of the same photo that fills the slide, so the background matches the photo with no color tokens. Category and product tiles show the photo with `object-fit: cover`.
- **Products:**
  - New Arrivals (3): Court 1 Retro, Summit High, Strap High LX.
  - Popular (4): Nightshift High (Black / White), Sandlot Suede (Wheat), Meridian Premium (Sail / Black), Orbit High (Grape / Teal).

  These match the catalog's curated lists and the design's shoe colors in order. Prices are the catalog's.
- **Categories (5):** Lifestyle, Running, Basketball, Skate, Training (the catalog's sport subcategories, design order), with the catalog's category images.
- **Page background is white** (`--color-card`), matching the design. `Layout` gets a `surface="white"` prop that sets a body class. The off-white stays the default elsewhere.
- **Header:** `SiteHeader` gets `variant="bar"`: white, no border or radius, 72px tall, nav centered. Links: Men → `/category/men`, Women → `/category/women`, Kids → `/category/kids`, Customize → `/customize`, Membership → `/membership`; bag → `/cart`, account → `/account`. No link is active on home.
- **Images:** from the recorded source, `kix-assets/kix-catalog`, converted to WebP in `public/mock/`: products 800px, hero and banner photos 1024px, categories 600px. The hero's first slide image loads eagerly with `fetchpriority="high"`, and everything else lazily.
- **Starter files removed:** `src/components/Hero.astro`, `src/components/Welcome.astro` and `src/assets/{astro,background,wix}.svg` (Wix template code, no data).
- **New primitives are not added to `/design-system`** in this plan (follow-up).

## Context

- Design: `kix-assets/prompt-assets/wix-home.png`. Measurements are in design px; at 1440 a vertical value is ×1.17 and a horizontal value is ×1.86. All values are estimates from the image.
- Read: AGENTS.md; plan 01 Result; `src/components/ui/*`; `src/data/*`; the kit's `storefront/app/wix/storefront/types.ts` (`Category`, `Breadcrumb`) and `catalog.ts` (`fetchCategories`, `fetchCategoryBySlug`, `fetchProductsByCategory`); `kix-assets/kix-catalog/catalog.json` and each `product.json`; the Wix CLI `release` docs (`node_modules/@wix/cli/agents/instructions.md`). `wix whoami` shows you're logged in. The site has Stores Catalog V3 with template demo products.
- Skills: `wix-headless-kit` and `wix-headless-templates` (DTO shapes, data layer), read only.
- Builds on plan 01 (design system).

## Approach

**Data (`src/data/`):**
- `storefront-types.ts` gets the kit's `Breadcrumb` and `Category`, copied as-is.
- `mock.ts` gets `mockCategories: Category[]` (the 5 sports categories with `parentId: 'mock-sports'`, `imageUrl` set, `productCount` from the catalog) and `mockProductsBySlug` (the 9 products used here, as `ProductSummary`).
- New `home.ts` defines `HomeSlide { id, eyebrow, title, text, cta: { label, href }, imageUrl, imageAlt }` (page content, not store data) and `getHomeData(): Promise<{ hero: HomeSlide[]; categories: Category[]; newArrivals: ProductSummary[]; banner: HomeSlide[]; popular: ProductSummary[] }>`.
- Its doc comment gives the swap: `fetchCategories()` filtered to the Sports children; `fetchCategoryBySlug('new-arrivals' | 'popular')` then `fetchProductsByCategory(id, { limit: 3 | 4 })`. That's about 5 backend calls, run in parallel.

**New tokens** (proposed, estimated): `--color-subtle #F7F7F7` (perk tiles), `--color-text-body #3F3F46` (hero lede), `--color-dot #D0CAC6` (inactive carousel dot), `--size-header-bar 4.5rem` (72px), `--size-hero 30rem` (480px), `--size-banner 22rem` (352px), `--size-round 2.25rem` (36px arrow buttons), `--size-dot 0.5rem`, `--ratio-tile-wide 214 / 190`, `--ratio-square 1 / 1`, and `--blur-backdrop 48px`.

**Primitives (`src/components/ui/`):**
- Changed:
  - `SiteHeader`: add `variant: 'card' | 'bar'`.
  - `IconButton`: add variant `round` (36px white circle, ink arrow, used on carousels).
  - `ProductCard`: add `layout: 'stacked' | 'inline'` (inline puts the name and price on one row, price on the right) and `ratio: 'tile' | 'wide' | 'square'`.
  - `Layout`: add a `surface` prop.
  - `icons.ts` and `react/Icon.tsx`: add `arrow-left`, `arrow-right` and `lock`.
- New:
  - `SectionHeader`: H2 title (32/40 condensed bold) plus an optional "View All" link (14px medium condensed, ink).
  - `CategoryTile`: square photo tile with an 8px radius and a 16px condensed medium label below.
  - `PromoCarousel` + `PromoSlide`:
    - Size: the `hero` size is 480px tall and the `banner` size 352px; the box has a 0 radius.
    - Text: column on the left, 64px inset, vertically centered. Eyebrow 20px bold condensed uppercase, headline Display 56/64 bold condensed uppercase, at most 2 lines. Hero lede 20px `--color-text-body`; banner text 16px.
    - Button: primary `Button` (Shop Now / Explore), sized to its text, 24px below the copy.
    - Photo: right side, full slide height, square, over the blurred backdrop.
    - Controls: dots bottom-left (hero, 36px from the bottom) or bottom-right (banner), arrows bottom-right on the hero.
  - `FeatureTile`: subtle background, 4px radius, padding 20/24. Icon 24px, then a title (16px medium condensed) and a description (14px text-secondary).
  - `SiteFooter`: a 1px border-top divider, a wordmark with "© 2026 Kix. All rights reserved." (12px text-secondary), and link columns. Column headings are 13px medium; links are 12px text-secondary with 8px row gaps.

**Page (`src/pages/index.astro`), top to bottom.** Spacing at 1440 is from the design, ×1.17 vertically.

1. Header bar (72px).
2. Hero carousel: 28px side gutter, 480px tall.
3. 48px gap. "Shop by Category" + View All → `/category/sports`. 24px, then 5 square tiles, gap 24.
4. 80px. "New Arrivals" + View All → `/category/new-arrivals`. 24px, then 3 inline cards, wide ratio, gap 48.
5. 64px. Banner carousel: 28px gutter, 352px.
6. 48px. "Popular Right Now" + View All → `/category/popular`. 24px, then 4 stacked cards, square ratio, gap 48.
7. 64px. "Members Get More" (H3 24/32 condensed bold). 24px, then 3 `FeatureTile`s, gap 32: truck / returns / lock.
8. 40px. Footer: 32px padding top and bottom, columns at the design's proportions (brand 2fr, Shop 1fr, Support 1fr, Company 1fr, empty 2fr).

`site.css` holds the home grids, gutters and gaps.

**Phone (390px):**
- Header: wordmark, bag, account, menu.
- Hero and banner: photo on top (square, full width), then the text block (headline H1 40/48), a full-width button, and dots with arrows below.
- Categories: horizontal snap scroller, 144px tiles.
- New Arrivals: horizontal snap scroller, cards 80% wide.
- Popular: 2-column grid, gap 16.
- Perks: 1 column.
- Footer: brand on top, then the three link columns in a 2-column grid.
- Side inset 16px.

## Steps

- [x] 1. Data: copy the `Category` and `Breadcrumb` types, convert the images to WebP in `public/mock/`, extend `mock.ts`, and write `home.ts` with `getHomeData()`. (check: `npm run check`; a script prints counts 3/5/3/2/4)
- [x] 2. Tokens and primitive changes: `SiteHeader` bar, `IconButton` round, `ProductCard` layout and ratio, icons, `Layout` surface. (check: `/design-system` is unchanged at 1440, by screenshot)
- [x] 3. New primitives: `SectionHeader`, `CategoryTile`, `FeatureTile`, `SiteFooter`. (check: `npm run check`)
- [x] 4. `PromoCarousel` and `PromoSlide` with the scroll-snap track, arrows, dots and labels. (check: arrows and dots move the slides and update `aria-current`; keyboard works; no autoplay)
- [x] 5. Compose `index.astro` and the home grids in `site.css`; remove the starter files. (check: `npm run check`, `npm run build`)
- [x] 6. Compare at 1440 and 390 against the design, list the differences, fix, repeat. (check: screenshots, 0 horizontal overflow, clean console apart from the known Wix dev noise)
- [x] 7. Release: `npm run release -- --version-type minor --comment "Home page (plan 02)"`, then open the live URL and screenshot it. (check: live page returns 200 and shows the hero)

## Files

- Create: `src/data/home.ts`; `src/components/ui/{SectionHeader,CategoryTile,FeatureTile,SiteFooter,PromoCarousel,PromoSlide}.astro`; `public/mock/categories/*.webp`; `public/mock/products/**` (new photos).
- Change: `src/data/{storefront-types,mock}.ts`, `src/components/ui/{SiteHeader,IconButton,ProductCard,icons}.*`, `src/components/ui/react/Icon.tsx`, `src/layouts/Layout.astro`, `src/styles/{global,site}.css`, `src/pages/index.astro`, `prompts/README.md`.
- Delete: `src/components/{Hero,Welcome}.astro`, `src/assets/*.svg`.

## Acceptance criteria

- WHEN a shopper opens `/` at 1440px THE SITE SHALL show, in order: header bar, hero carousel (3 slides), Shop by Category (5), New Arrivals (3), banner carousel (2 slides), Popular Right Now (4), Members Get More (3), footer. The layout matches the design apart from the decisions above.
- WHEN opened at 390px THE SITE SHALL stack as described, with no horizontal page scroll.
- WHEN a shopper presses a carousel arrow or dot THE SITE SHALL show that slide and mark its dot current, and no slide SHALL change on its own.
- WHEN no rating exists THE product cards SHALL show no stars.
- WHEN `getHomeData()` is swapped to the kit's calls THE page markup SHALL need no change (same DTOs).
- WHEN released THE live site's home page SHALL return 200 and show the hero.

## Verification

- Output of `npm run check` and `npm run build`.
- Screenshots of `/` at 1440 and 390 next to the design, with the list of fixed and remaining differences.
- The carousel interaction script output.
- A grep showing no hardcoded colors, fonts or radii outside `global.css` in new code.
- The `wix release` output, plus the live URL's status and a screenshot.

## Risks and open questions

- The release replaces the live home page (today it's the Wix starter). Links to product, category and footer pages return 404 until later plans. It's a minor version, so it can be redone with another release.
- The blurred-backdrop photos are an approximation. The design's pale hero tone comes from different photography.
- The design shows 4 carousel dots; Kix shows 3 (hero) and 2 (banner), one per real slide.
- Estimated values: every size, gap and new color comes from a 774px image.
- No cost: no Wix AI credits, no new dependencies.

## Result

Shipped and released (minor version, "Home page (plan 02)") to https://headless-wcvksftfojm-fayzullarakhmatull-1412.wix-site-host.com. The live page returns 200 and matches the local build at 1440 and 390.

- `getHomeData()` (`src/data/home.ts`) returns kit-shaped `Category` and `ProductSummary` DTOs from the catalog mock (3 hero slides, 5 categories, 3 new arrivals, 2 banner slides, 4 popular). Its doc comment has the swap to the kit's `fetchCategories` / `fetchCategoryBySlug` / `fetchProductsByCategory`.
- New primitives: `SectionHeader`, `CategoryTile`, `FeatureTile`, `SiteFooter`, `PromoCarousel` and `PromoSlide`. New variants: `SiteHeader` bar, `IconButton` round, `ProductCard` inline/wide/square, `Layout` white surface. 11 new tokens. `/design-system` stays pixel-identical.
- Starter files removed (`Hero`, `Welcome`, three SVGs).

How it differed from the plan:
- 7 mock products, not 9: the page uses exactly 7.
- Slide backdrop: blurring the whole photo smeared the shoe's colors (red and black blobs). It now enlarges only the photo's left-edge middle (plain studio background) 8× before blurring. The photo is zoomed 1.3× with left and right edge fades, so it blends with no visible edge.
- `.promo-slide` needs `grid-template-rows: 100%`. Without it, the auto row grew past the fixed 480px height, which cropped the shoe and pushed the copy under the dots. Phones reset it to `auto auto`.
- Headline measure is 12ch with `text-wrap: balance` (10ch wrapped "Built for what's next" to 3 lines).

Remaining differences from the design (on purpose):
- No star ratings: there's no review source.
- 3 hero dots and 2 banner dots instead of 4: one per real slide.
- No newsletter or social icons (your decision).
- Slide colors come from Kix photography, not the design's pale tones.
- Kix wordmark placeholder, Kix product names and copy.

Values estimated from the image: every gap, the hero and banner heights, the new token colors, and the tile ratios.

Lessons:
- When a design's components are drawn smaller than its canvas implies, measure the scale from known components (button height, nav size), not from the canvas width.
- To match a photo's studio background, blur an enlarged edge crop of the photo, never the whole photo.
- A grid with a fixed height and auto rows can overflow; set `grid-template-rows`.
- The live site logs the same Wix app-ID 404 as dev; it comes from the `@wix/astro` integration.

One-pass prompt: "Build plan 02's home page; components at design-system sizes, widths fill 1440; slide backdrops from an enlarged blurred edge crop; fixed slide row height."
