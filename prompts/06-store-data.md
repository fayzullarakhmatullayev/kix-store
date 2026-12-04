# 06 · Data plan, Kix catalog in Wix Stores, storefront data layer

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Plan the data behind all of our page designs, which I've attached, and show which parts come from Wix Stores, Wix CMS or Wix Members. Point out anything that has no data source yet. Then set up our store from the Kix catalog I've added into the .seed folder, following its README but leaving the 3D models for later, and add the store data layer using the storefront part of the wix headless kit skill." (designs: `prompts/designs/{design-system,home,sign-in,create-account,explore,product,cart}.png`)

## Goal

Every element in the seven designs has a named data source, or is listed as a gap with a decision. The Wix store holds the real Kix catalog:
- 12 products, in USD;
- every colorway photo linked to its color;
- Color and Size options, the optional "Design code" field, and per-product info sections;
- the category tree from the README.

The template sample products are gone, and the kit's storefront data layer is in the project, ready for the shop, product and cart plans to use.

## Out of scope

- 3D models and the `ProductModels` CMS collection (README steps 4–5): a later plan.
- Building or rewiring pages (explore, product, cart; home and the account page keep their current data). The only page change is the photo swap below.
- Reviews, wishlist, coupons, shipping rules and SKUs (see the gaps).
- A release. Nothing here changes the live site's code except the photo swap, which isn't released until you ask.

## The data map

**Sources:**
- **Stores:** Wix Stores catalog V3 + categories, read through the kit's `src/wix/storefront/catalog.ts`.
- **eCom:** the Wix eCommerce cart and hosted checkout, through the kit's `cart.ts` / `cart-store.ts`.
- **Members:** Wix Members, through the kit's `member-store.ts` (done in plan 04).
- **CMS:** Wix CMS site collections, keyed by product id (AGENTS.md).
- **Code:** fixed copy or settings in our repo.
- **GAP:** no data source yet.

### Shared (every page)

| Element | Source |
|---|---|
| Header nav (Men, Women, Kids, Customize, Membership) | Stores categories `men`, `women`, `kids`; Customize and Membership pages don't exist (GAP: pages) |
| Bag icon with count (cart design shows "3") | eCom cart: line quantity total |
| Account icon / menu | Members (done) |
| Footer link columns | Code; most target pages don't exist yet (GAP: pages) |
| Newsletter field | GAP (placeholder that sends nothing, plan 02 follow-up) |
| Social logos | GAP: no profile URLs |

### Home (`home.png`)

| Element | Source |
|---|---|
| Hero carousel ("New release", name, line, Shop Now) | Product data from Stores (category `new-arrivals`); slide copy and photo choice in Code today. Optional later: a CMS `HomeSlides` collection |
| Shop by Category tiles | Stores categories under `sports`, with their images (the README's 5 images) |
| New Arrivals (name, price, quick add) | Stores category `new-arrivals` (3 products) |
| Banner carousel (Basketball, Skate) | Stores categories + Code copy (plan 02) |
| Popular Right Now | Stores category `popular` (4 products) |
| Star ratings on cards | GAP: no reviews |
| Members Get More perks | Code (your confirmed policies) |

### Explore (`explore.png`)

| Element | Source |
|---|---|
| Category list with counts | Stores categories (`productCount`); the design's "Football" has no Kix category (GAP: drop it, or add a category) |
| "N Lifestyle sneakers" heading | Stores: the search result count |
| Search box | Stores: `searchCatalog` |
| Price range filter ($40–$450) | Stores: facets from search aggregations (`fetchFacetData`, real min/max) |
| Color filter swatches | Stores: Color option facet (choice `colorCode`) |
| Grid card (photo, name, price, quick add) | Stores `ProductSummary`; quick add is the kit's `QuickAdd`, adding to the eCom cart |
| Ratings and review counts | GAP |

### Product (`product.png`)

| Element | Source |
|---|---|
| "Men's Shoe" label | Stores: the product's main category |
| Name, price, compare-at price, "16% off" | Stores (`price`, `compareAtPrice`; the discount computed). The catalog has no sale prices today, so the badge stays hidden |
| Gallery thumbnails | Stores media; the catalog has 1 photo per colorway, not 6 angles (GAP: more photos) |
| 3D button and viewer | CMS `ProductModels` (later plan) |
| Description | Stores `descriptionHtml` |
| Color name + swatches | Stores Color option (`colorCode`); two-tone split swatches: GAP (one hex per choice) |
| Size grid, unavailable sizes | Stores Size option + variants/inventory (stock is untracked, so all sizes are available) |
| Size Guide link | GAP: no content (CMS page or Code) |
| Add to Cart | eCom via the kit's `useProductDetail`; "Design code" text modifier from Stores |
| Wishlist heart | GAP: no wishlist source (could be a member-owned CMS collection later) |
| Perks row | Code (confirmed policies) |
| About This Product + feature bullets | Stores info section `<slug>-features`; icons per bullet: GAP (fixed icon set in Code later) |
| Product Details: Colorway, Material, Care | Stores (Color choice name, info sections `<slug>-materials`, `<slug>-care`) |
| Product Details: Style, Origin, SKU | GAP: not in the catalog; SKU is dashboard-only (the kit doesn't seed SKUs) |
| Fit & Sizing, Shipping & Returns text | Code (confirmed policies) + Size Guide GAP |
| Customer Reviews (average, count, cards, Write a Review) | GAP: no reviews source (the Wix Reviews app exists but isn't installed or in the kit) |
| You Might Also Like | Stores: same-category products (`fetchProductsByCategory`) |

### Cart (`cart.png`)

| Element | Source |
|---|---|
| Item count, lines (photo, name, colorway, size, quantity, remove, prices) | eCom cart (`Cart`, `CartLine`); the "Design code" shows on the line |
| Subtotal, discount, total | eCom cart estimate |
| Shipping "FREE" | eCom estimate; actual shipping rules aren't set up (GAP: dashboard or `wix-manage` shipping recipe) |
| Promo code + "SUMMER50 applied!" | eCom coupon API (kit `applyCoupon`); the coupon itself doesn't exist (GAP: create in the dashboard) |
| Checkout button | eCom: Wix hosted checkout (redirect) |
| Shop Pay button | GAP, can't be built: Shop Pay is Shopify's. Wix's hosted checkout offers its own express options once payments are connected |
| Perks ("Free shipping on all orders over $50") | Code; **conflicts** with your confirmed $100 policy, so the build uses $100 |
| You Might Also Like | Stores |

### Sign in, create account, account (`sign-in.png`, `create-account.png`)

| Element | Source |
|---|---|
| Forms, Google, verification, reset, profile, names | Members (plan 04, done) |
| "Track orders" (create-account copy) | eCom orders: no orders page yet (GAP: page) |
| "Save your favorites" | GAP: wishlist |
| "Early access to new releases" | GAP: no member-only release data (Pricing Plans or CMS later) |

### Design system (`design-system.png`)

UI only: sample states (ribbons, ratings) are labeled samples. No data source needed.

### The gaps, in one list

Reviews and ratings · wishlist / favorites · Size Guide content · Style, Origin and SKU · extra photo angles · two-tone swatches · feature-bullet icons · the SUMMER50 coupon · shipping rules · Shop Pay (can't be built on Wix) · member-only releases · an orders page · the Customize and Membership pages · newsletter backend · social URLs · the "Football" category. Each is a later decision; none is faked.

## Decisions

- **Catalog (user):** copy the rest of the export from `kix-assets` into `.seed/kix-catalog`: `catalog.json`, the README, all 12 `product.json` files and every photo. No `model.glb` files. Seed all 12 products. (`.seed` is git-ignored; nothing references `kix-assets`.)
- **Currency (user):** the seed sets the site currency from UZS to **USD** before creating products.
- **Template samples (user):** after the seed, delete exactly the products in the seed result's `preexisting[]`, cross-checked against the 12 slugs read before (`im-a-product`, `im-a-product-1` … `-11`, saved in `.seed/site-before-05.json`). The call is Bulk Delete Products (`POST /stores/v3/bulk/products/delete`).
- **Court 1 Retro (user):** seeded with its photos, which the result report marks as placeholders to replace (with Nightshift High and Drill TR, per the README).
  - The home hero's first slide becomes Kix Summit High (Forest / Gum); Court 1 Retro moves to the last slide.
  - The sign-in panel shows Kix Summit High (Forest / Gum) instead.
  - Not released until you ask.
- **How the seed runs:**
  - The kit's `seed-storefront.mjs` with a generated `plan.json`.
  - A project script, `.seed/kix-plan.mjs`, reads the catalog and writes the plan. It doesn't hand-write any Wix calls.
  - The plan maps each product as follows:
    - `name`, `description` from `descriptionHtml`, and `price`;
    - `inStock: true`, since the README says stock is untracked;
    - a Color option (`type: color`, each choice's `colorCode` = hex, `imagePath` = its photo, with the `main: true` photo's color first);
    - a Size option with `sizes` in order;
    - modifier `{ name: "Design code", type: "text", maxChars: 20, mandatory: false }`.
  - Categories and products:
    - Categories by name (Men, Women, Kids, Sports, Lifestyle, Running, Basketball, Skate, Training, New Arrivals, Popular) with their products.
    - `categoryDetails` gives the five sport categories `imagePath`s from `categories/`.
    - `currency: "USD"`.
- **Info sections:** the kit's seed names a section after its title, so every product would share one "Features". The README and AGENTS.md require unique names, so `infoSections` is left out of the plan. A follow-up step in `.seed/kix-plan.mjs`:
  1. calls Bulk Get Or Create Info Sections (`POST /stores/v3/bulk/info-sections/get-or-create`) with `uniqueName` `<slug>-features|materials|care` and titles Features, Materials, Care, rich-text descriptions built the way the kit's `mkDesc` builds them;
  2. attaches them to each product with Bulk Update Products (`POST /stores/v3/bulk/products/update`; the field shape is confirmed in wix-docs at build time, never guessed).
- **Category nesting:** the seed creates flat categories, so a follow-up calls Move Category (`POST /categories/v1/categories/{id}/move`, `parentCategoryId` = Sports, `position: LAST`, `treeReference.appNamespace: "@wix/stores"`) for the five sport categories.
- **Slugs:** Wix makes the slug from the name. If any differs from the catalog's slug (`kix-court-1-retro` and so on), it's corrected with Bulk Update Products. Checked against the read-back.
- **Storefront data layer:** `deploy.mjs storefront --stack astro` (fill-only), then one `install.mjs`.
  - Adds `src/wix/storefront/**`, `src/hooks/storefront/**`, `src/components/storefront/**` (CartButton, CartDrawer, FilterPanel, QuickAdd, OptionPicker: left unmounted for now; they use kit tokens we'll alias when a page mounts them).
  - Adds the dependencies the code imports: `@wix/stores`, `@wix/categories`, `@wix/ecom`, `@wix/redirects`, and for Astro `@wix/seo` (`@wix/essentials` is already installed). These new dependencies are part of this request; approving this plan approves them.
  - They're also listed in `vite.optimizeDeps.include`, and dev restarts with the cache cleared (AGENTS.md gotcha).
  - The kit code imports only SDK modules and React, so it runs on Astro 5 / `@wix/astro` 2.75.5 like the members vertical. No upgrade. The kit's storefront pages aren't part of this copy of the templates (only a layout), so nothing routes yet.
- **`src/data/storefront-types.ts`** (the copied DTOs) gets a note pointing at the now-real `src/wix/storefront/types.ts`. Pages keep their mock imports until their own plans, so nothing on the live site changes.
- **The data layer is checked against the real store** by a throwaway server check (`fetchCategories`, `fetchProductsByCategory('new-arrivals')`, `fetchProductBySlug('kix-court-1-retro')`) run on the dev server and deleted afterwards, not committed.

## Context

- Designs: the 7 files in `prompts/designs/` (cart, product and explore saved from this request).
- `.seed/kix-catalog/README.md` (setup steps 1–5, known limits) and `product.json` fields.
- Kit: `wix-headless-kit` SKILL.md; `wix-headless-templates/storefront/INSTRUCTIONS.md` (file map, defaults) and `seed/SEED.md` (plan contract, supplied content, `preexisting[]`, additive rule).
- Seed source:
  - `seed-storefront.mjs`: `createCategories` is flat;
  - `seed-storefront-plan.mjs`: `buildInfoSections` takes `uniqueName` from the title.
- Docs read: Bulk Get Or Create Info Sections, Move Category; Bulk Delete Products and Bulk Update Products found in the API index.
- Site read (kit `read-site.mjs`, after re-login): currency UZS, 12 template products, 0 categories.
- Plans 02 (home, `getHomeData`) and 04 (members) are the projects this builds on.

## Steps

- [x] 1. Copy the rest of the catalog (no models) into `.seed/kix-catalog`; write `.seed/kix-plan.mjs` and generate `.seed/plan.json`. (check: 12 products, every photo path exists, no `model.glb`)
- [x] 2. Run the kit seed with the plan. (check: result JSON has 12 products, 11 categories, 0 failures, images attached and choice images linked; currency USD)
- [x] 3. Follow-ups: unique info sections (36), Sports nesting (5 moves), slug fixes if needed. (check: read-back shows each product's own sections and Sports' children)
- [x] 4. Delete the 12 template samples (ids from `preexisting[]`, slugs cross-checked). (check: read-back shows exactly the 12 Kix products)
- [x] 5. `deploy.mjs storefront --stack astro`, one `install.mjs`, `optimizeDeps`, dev restart with a clean cache. (check: `npm run check`, `npm run build`, the throwaway data-layer check prints real Kix data)
- [x] 6. Photo swap: hero first slide and sign-in panel → Summit High (Forest / Gum). (check: screenshots at 1440/390; `/design-system` and other pages unchanged)

## Files

- Create:
  - `.seed/kix-plan.mjs`, `.seed/plan.json`, `.seed/seed-result.json` (git-ignored);
  - via the kit's deploy: `src/wix/storefront/**`, `src/hooks/storefront/**`, `src/components/storefront/**`, any missing shared `src/wix/*`;
  - `prompts/designs/{cart,product,explore}.png`.
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/data/home.ts`, `src/data/storefront-types.ts`, `src/pages/sign-in.astro`, `prompts/README.md`.

## Acceptance criteria

- WHEN the store is read after this plan THE site SHALL hold exactly the 12 Kix products (USD prices from the catalog), each with Color (hex swatches, one photo per color) and Size options, the optional Design code field, and its own Features, Materials and Care sections.
- WHEN categories are read THE site SHALL hold Men, Women, Kids, Sports (with Lifestyle, Running, Basketball, Skate, Training as children, each with its image), New Arrivals and Popular, with the catalog's products in each.
- WHEN the kit's catalog functions run on the dev server THEY SHALL return that data as `Category` and `ProductSummary` DTOs.
- WHEN anything is deleted THE deletion SHALL be only the 12 template samples.

## Verification

- Outputs: the seed result JSON, the follow-up script's JSON, the read-back with the kit's `read-site.mjs`, and the data-layer check.
- `npm run check`, `npm run build`.
- Screenshots of the swapped hero and sign-in at 1440 and 390.
- The dashboard link to see the products.

## Risks and open questions

- **Wix AI placeholder photos:** Court 1 Retro, Nightshift High and Drill TR photos need replacing before real use (README).
- **Currency switch:** after the switch, earlier price reads can lag a few seconds (SEED.md); that's expected.
- **Partial seed:** a bulk create can partially succeed. A re-run of the same plan is idempotent by name.
- **Info sections:** the follow-up uses calls outside the kit's seed. Contracts are read from wix-docs before writing them.
- **Upload size:** 25+ photo uploads at ~3 MB each make the seed take a few minutes.
- No AI credits are spent: every image is your own file.

## Result

Done; not released (nothing in the store setup needs a release, and the photo swap waits for your go-ahead).

**The store**, read back with the kit's `read-site.mjs` (saved to `.seed/site-after-06.json`):
- Exactly 12 Kix products, in USD (switched from UZS), with slugs that match the catalog's.
- Each product has 2 colorway photos linked to their colors, Color and Size options (Mini Court has 7 kids' sizes), the optional Design code field, and its own Features, Materials and Care sections.
- 11 categories with the README's counts and the five sport images; Lifestyle, Running, Basketball, Skate and Training sit under Sports; Wix added its automatic All Products.
- The 12 template samples are deleted (12/12, matched by id and slug).

**The data layer:** the kit's storefront is deployed fill-only, and its catalog functions returned the real data on the dev server through a throwaway check (deleted, never committed).

How it differed from the plan:
- **Renumbered 05 → 06:** a parallel session committed "05 · PostHog base setup" this morning.
- **Photo uploads:** the first seed run failed 18 of 24 colorway photo uploads ("fetch failed"). Re-running the same plan, as SEED.md says, linked all 24 with no duplicates (2 media per product).
- **Slugs** already matched; no fix was needed.
- **React in dev:** pre-bundling the storefront packages split React and broke the `/design-system` twins island. Bisected (it works without those entries), then fixed with `resolve.dedupe: ["react", "react-dom"]` while keeping the packages pre-bundled.
- **A test member was created:** the regression script's sign-up step expected yesterday's reCAPTCHA rejection, but reCAPTCHA had since been turned off, so it registered a real member, `kix-test-signup-1796360314024@example.com` ("Test Probe"). Removal is the user's call.
- **`/forgot-password`** shares the sign-in panel, so it also got the Summit High photo.

Findings for later plans:
- Wix formats list prices from the site's regional settings (`139,00$`), while product detail gives `$229.00`. Set Language & Region in the dashboard.
- No product has a main category (breadcrumb = All Products), so the product design's "Men's Shoe" label needs main categories set.
- The 16 data gaps listed above, unchanged.

Lessons:
- The kit's seed can fail photo uploads under load. Re-run the same plan; it's idempotent and doesn't duplicate.
- Re-check the signup policy before any test that signs up, or it creates real members.
- Keep `resolve.dedupe` for React whenever SDK packages are pre-bundled.
- Another session may share the repo: check the plan numbers and `git status` before each commit, and stage only your own files.

One-pass prompt: "Build plan 06: copy the catalog without models into .seed, kit seed with the generated plan (re-run once for failed uploads), follow-ups for unique info sections and Sports nesting, delete preexisting samples by id+slug, deploy storefront with resolve.dedupe, swap Court 1 Retro off the hero's first slide."
