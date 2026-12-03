# 01 · Design system

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Buid the design system exactly as shown in the attached image." (attached: the design system sheet, same file as `kix-assets/prompt-assets/wix-design-system.png`, 1536×1024)

## Goal

Every later page (home, explore, product, cart, sign in, create account) can be built from one token set and one library of UI primitives that look like the sheet. A `/design-system` page shows each primitive, laid out like the sheet, at 1440px and 390px, so the team can check them in one place.

## Out of scope

- Real pages (home, explore, product, cart, auth). Each gets its own plan.
- Wix data: no catalog wiring, cart, or kit deploy. Product cards on the demo page read `src/data/mock.ts`.
- The kit's theme aliases (`bg-foreground`, `rounded-control`…). They are added in the plan that first mounts a kit component (see Risks).
- 3D, analytics, a real Kix logo.

## Decisions

- **Tailwind v4** (`tailwindcss` 4.3.x + `@tailwindcss/vite`), approved by the user. The kit's components are Tailwind v4, so one `@theme` token set can serve both.
- **Lucide icons** (`@lucide/astro` for Astro, `lucide-react` for islands, both 1.87.x), approved by the user. 24px, stroke 1.75 (the sheet's icons are thinner than Lucide's default of 2).
- **Archivo variable, self-hosted** (`@fontsource-variable/archivo`, `wdth.css` for the width axis 62–125), approved by the user. It replaces Helvetica Now, which needs a paid license. Headlines, labels, buttons, nav and prices use `font-stretch: 75%` (condensed; measured against the sheet's "Add to Cart" and panel titles) and body copy uses 100%. Google Fonts is not used.
- **Rating** primitive is built, approved by the user. On `/design-system` it shows only in a demo labeled "Sample". `ProductCard` renders stars only when it gets a `rating` prop, and no data source provides one yet.
- **Images:** the demo uses photos from the folder you provided, `kix-assets/kix-catalog/products/<slug>/photos/<color>.png`, matched by file name. Four card photos and one thumbnail photo are copied to `public/mock/products/`. They ship with the site until products are in Wix, and then we ask whether to delete them. AGENTS.md gets the line "Images: kix-assets/kix-catalog folder".
- **Demo cards use Kix products, not the sheet's products:** Court 1 Retro (Team Red / White, $229, rating sample), Summit High (Forest / Gum, $139), Sandlot Suede (Wheat, "NEW" ribbon, $119), Nightshift High (Black / Crimson, shown with a sample compare-at price for the discount badge). Sale and NEW states on the demo page are mock data marked as samples, never shown on live pages.
- **Discount badge** ("16% OFF") is computed from `price` and `compareAtPrice`, so it is never invented.
- **Thumbnails:** the catalog has one photo per colorway, with no Front/Back/Top/Bottom views. The demo strip shows Side (real photo), then Front/Back/Top/Bottom as marked placeholders, then 3D View (the photo with a 3D icon chip). `ThumbnailStrip` takes any list, so real views slot in later.
- **Wordmark:** a `Wordmark` component renders "KIX" in Archivo (heavy, condensed, italic) with `data-placeholder="wordmark"` until a real asset exists.
- **Shared variant classes:** `src/components/ui/variants.ts` exports class strings per primitive and variant. The Astro primitives and the React twins both import it, so they cannot drift.
- **React twins now:** only for the primitives a product customizer island will need: Button, IconButton, ColorSwatch, SizeSelector, QuantityStepper, Thumbnail. The rest stay Astro until an island needs them.
- **Interactivity without JS where possible:** swatches, sizes, filter chips and thumbnails are native radio inputs (keyboard and screen readers work for free). The password eye toggle, quantity stepper and phone nav use small inline `<script>` blocks.
- **Contrast:** Sale `#FF6B6B` on white is 2.8:1, so sale price text uses a darker sale red (sampled from the sheet's price, `#D30000`). Badge text on tints uses the darker sampled text colors below. White on the solid coral badges (`#E25C56`, `#FC7977`) stays as shown; it is bold uppercase at 12–14px and below 4.5:1 (see Risks).
- **`/design-system`** is a real route with `noindex`, kept as the living reference.
- **Phone layout (390px):** sheet panels stack in one column in the sheet's reading order (left to right, top to bottom). Product cards go 2-up. Size grid stays 5 columns (chips shrink to fit). The header collapses the category links into a menu button (Lucide `menu`) that opens a `<dialog>` with the links. Buttons go full width. Icon rows wrap.

## Context

- Design: the sheet in the request. Canvas 1536px wide; built at 1440 → **scale 0.9375**. Pixel sizes below are sheet px × 0.9375, rounded to a 2/4px grid, and are **estimates from the image**. Hex values come from Pillow pixel sampling and are exact for fills, approximate for anti-aliased text.
- Installed: astro 5.18.2, @astrojs/react 4.4.2, react 18.3.1, @wix/astro 2.75.5, vite 6 (Tailwind's vite plugin supports ^5–^8). Node 26.13.1 (Wix CLI requirement met).
- Read: AGENTS.md; `prompts/TEMPLATE.md`; `astro.config.mjs`; `src/layouts/Layout.astro`; kit `storefront/project/src/styles/global.css`, `package.json` and `astro.config.mjs` (Tailwind wiring); kit `storefront/app/wix/storefront/types.ts` (`ProductSummary`); `kix-assets/kix-catalog/README.md` and `product.json`.
- Skills: `wix-headless-templates` (storefront design and theme contract, read only). Docs to read during build: Tailwind v4 install for Astro, Astro 5 styling, Lucide Astro.
- No earlier plans.

## Approach

**Tokens** (`src/styles/global.css`, in Tailwind v4 `@theme` so each one is also a utility such as `bg-surface`):

| Token | Value | From |
|---|---|---|
| `--color-primary` | `#E10600` | sheet label |
| `--color-black` (`ink`) | `#111111` | sheet label |
| `--color-background` | `#F7F1E9` | sheet label |
| `--color-surface` | `#EDE3DB` | sheet label |
| `--color-text-secondary` | `#6B7280` | sheet label (also button hover) |
| `--color-success` / `warning` / `info` / `sale` | `#2F6B3A` / `#F6A21A` / `#2563EB` / `#FF6B6B` | sheet labels |
| `--color-border` | `#E5E7EB` | sheet label |
| **proposed** `--color-panel` | `#FBF8F3` | sampled panel fill |
| **proposed** `--color-card` | `#FFFFFF` | inputs, buttons, nav bar |
| **proposed** `--color-ink-pressed` | `#484C53` | sampled pressed state |
| **proposed** `--color-disabled` / `--color-disabled-fg` | `#D2D1D0` / `#F5F5F4` | sampled |
| **proposed** `--color-sale-strong` | `#D30000` | sampled sale price |
| **proposed** `--color-badge-new` | `#E25C56` | sampled NEW RELEASE fill |
| **proposed** tints (bg / fg) | sale `#FDD8D3`/`#C50000`, info `#DBE8F6`/`#1D4ED8`, neutral `#E9E9E9`/`#42464F`, success `#D5EBD5`/`#074915`, custom `#F5ECE4`/`#5A2E16` | sampled badges |
| **proposed** tile pastels | `--color-tile-sand #EBDFD2`, `--color-tile-mint #DEF0EE`, `--color-tile-peach #FDEBD0`, `--color-tile-rose #FEDBD8` | sampled card tiles |
| **proposed** `--color-star-empty` | `#DDDCDA` | sampled |
| `--font-sans` | `'Archivo Variable', system-ui, sans-serif` | decision |
| **proposed** `--font-stretch-condensed` | `75%` | decision |
| Type scale (size/line height) | display 56/64, h1 40/48, h2 32/40, h3 24/32, body 16/24, small 14/20, caption 12/16 | sheet labels |
| **proposed** `--text-title` | 20/28 condensed bold (panel titles) | estimated |
| **proposed** `--text-price` | 20/24 condensed bold | estimated |
| **proposed** radii | `--radius-control 4px` (buttons, inputs, chips, badges 2px → `--radius-badge 2px`), `--radius-card 8px` (tiles, thumbnails), `--radius-panel 12px`, pill `9999px` | estimated |
| **proposed** sizes | `--size-control 48px` (button, input, select, stepper), `--size-control-sm 30px` (state chips), `--size-chip 44px` (filter pill), `--size-size-chip 48×32` | estimated |
| **proposed** motion | `--duration-fast 120ms`, `--duration-base 200ms`, `--ease-standard cubic-bezier(.2,0,0,1)` | new |

**Primitives** (`src/components/ui/`, Astro; callers pass layout classes only):

1. `Button`: variants `primary` (ink fill, white text) and `secondary` (white fill, border), states hover (text-secondary fill) / pressed (ink-pressed) / disabled; optional `icon` (leading) and `chevron` (trailing `chevron-right`); renders `<a>` when `href` is set. Labels are 16px condensed medium. Full width on phone.
2. `IconButton`: `outline` (white, border, 56×48) and `solid` (ink); `sm` (30×30, used on cards); `aria-label` required.
3. `StateChip` (Default/Hover/Pressed/Disabled demo row): the Button `sm` size forced to each state. Used only on `/design-system`.
4. `Input`: text, email, search (leading `search` icon), password (trailing `eye`/`eye-off` toggle). 48px high, white, 1px border, 16px placeholder in text-secondary.
5. `Select`: native `<select>` with `chevron-down`, 48px.
6. `QuantityStepper`: `minus` | value | `plus` cells with dividers, min 1, inline script.
7. `SiteHeader`: white bar, 8px radius, `Wordmark` left, nav links (MEN, WOMEN, KIDS, CUSTOMIZE, MEMBERSHIP: 13px condensed uppercase, inactive text-secondary, active ink bold), `shopping-bag` and `user` icons right. Links are props. Phone: menu button and `<dialog>`.
8. `Breadcrumb`: white bar, 14px, `/` separators, last item text-secondary, `aria-current`.
9. `FilterChips`: pill radio group, active ink fill with white text, inactive panel fill with border.
10. `ProductCard`: pastel `tone` tile (aspect ≈ 6:5, 8px radius) with photo; optional ribbon badge top left (solid primary "NEW", or coral discount); `IconButton sm solid` with `shopping-bag` bottom right; name 14px condensed bold uppercase; price `--text-price`; sale price in sale-strong with struck compare-at price in text-secondary; optional `Rating`. Props: `product: ProductSummary`, `tone`, `rating?`.
11. `Rating`: 5 Lucide `star` icons, filled ink, half star by clip, empty star-empty, `aria-label="4.5 out of 5"`.
12. `Thumbnail` / `ThumbnailStrip`: radio group, surface fill, selected 1.5px ink border, label below (selected label ink, others text-secondary).
13. `ColorSwatch` group: 30px circles, light colors get a border, selected gets a 2px ink ring with a 2px gap; hex from the product option.
14. `SizeSelector`: 5-column grid of 48×32 chips, white, border, selected 2px ink border.
15. `Badge`: variants `new` (solid badge-new, white), `sale`, `info`, `neutral`, `success`, `custom` (tints); 26px, 14px condensed medium uppercase.
16. `Icon`: wraps `@lucide/astro` with size 24 and stroke 1.75 defaults. The sheet's icon set maps to Lucide: search, user, shopping-bag, heart, menu, layout-grid, chevron-left/right/up/down, plus, minus, x, square-pen, package-check, truck, shield-check, rotate-cw, gift, star; also share (`share`) and bookmark.
17. `Wordmark`: placeholder (see Decisions).

**React twins** (`src/components/ui/react/*.tsx`): Button, IconButton, ColorSwatch, SizeSelector, QuantityStepper, Thumbnail. Same markup, classes from `variants.ts`, icons from `lucide-react`.

**Mock data:** `src/data/storefront-types.ts` copies `ProductSummary` (and the types it uses) word for word from the kit's `storefront/app/wix/storefront/types.ts`, with a source note. `src/data/mock.ts` exports the four demo products in that shape.

**Page:** `src/pages/design-system.astro` uses `Layout` (now with `global.css`, the font import, `<title>` and an optional `noindex` prop). At 1440 it uses a 4-column panel grid matching the sheet's rows: (Colors, Typography, Buttons, Inputs), (Navigation 5/12, Product cards 7/12), (Thumbnails, Selectors, Badges, Icons). Panels have panel fill, 12px radius, and a title with subtitle. `src/styles/site.css` holds only this grid and page sizes.

No new events, secrets or services.

## Steps

- [x] 1. Install `tailwindcss`, `@tailwindcss/vite`, `@lucide/astro`, `lucide-react`, `@fontsource-variable/archivo`; add the vite plugin in `astro.config.mjs`. (check: `npm run check` and `npm run build` pass)
- [x] 2. Write `global.css` tokens, base styles (body background, font, antialiasing, the preflight fixes from Known gotchas) and `site.css`. Wire both into `Layout.astro` with the title and noindex prop. (check: dev page shows the off-white background in Archivo)
- [x] 3. Write `variants.ts`, `Icon`, `Wordmark`, `Button`, `IconButton`, `StateChip`, `Badge`. (check: rendered on `/design-system` inside a real `<button>` and an `<a>`; states toggle; `npm run check`)
- [x] 4. Write `Input`, `Select`, `QuantityStepper`. (check: password toggles, stepper stays ≥ 1, keyboard focus is visible)
- [x] 5. Write `SiteHeader`, `Breadcrumb`, `FilterChips`. (check: at 390px the menu dialog opens and closes with Esc)
- [x] 6. Convert the 5 demo photos to 800px WebP into `public/mock/products/<slug>/<color>.webp`; write `storefront-types.ts`, `mock.ts`, `Rating`, `ProductCard`. (check: types compile; discount computes to the expected %)
- [x] 7. Write `Thumbnail(Strip)`, `ColorSwatch`, `SizeSelector`. (check: radio keyboard arrows work)
- [x] 8. Write React twins and render them once as an island on `/design-system` next to the Astro versions. (check: identical computed styles; `client:visible` hydrates without console errors)
- [x] 9. Compose `/design-system` like the sheet. (check: screenshots at 1440 and 390, compared and fixed in a loop, every difference listed)
- [ ] 10. Record the images source and the token and primitive locations in AGENTS.md (proposed at close-out). (check: user approves the edit)

Each step is committed on its own. Only files this plan touches are committed. Your uncommitted `AGENTS.md` changes, `.agents/`, `kix-assets/` etc. stay as they are unless you say otherwise.

## Files

- Create: `src/styles/global.css`, `src/styles/site.css`, `src/components/ui/{variants.ts,Icon,Wordmark,Button,IconButton,StateChip,Badge,Input,Select,QuantityStepper,SiteHeader,Breadcrumb,FilterChips,Rating,ProductCard,Thumbnail,ThumbnailStrip,ColorSwatch,SizeSelector}.astro`, `src/components/ui/react/{Button,IconButton,ColorSwatch,SizeSelector,QuantityStepper,Thumbnail}.tsx`, `src/data/storefront-types.ts`, `src/data/mock.ts`, `src/pages/design-system.astro`, `public/mock/products/**` (5 photos)
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/layouts/Layout.astro`, `prompts/README.md`, later `AGENTS.md` (with approval)

## Acceptance criteria

- WHEN `/design-system` is opened at 1440px THE SITE SHALL show the twelve panels of the sheet in the sheet's layout, with the sheet's colors, type scale, radii, icons and copy (Kix wordmark and Kix products in place of the reference brand).
- WHEN opened at 390px THE SITE SHALL stack the panels in one column with no horizontal scroll.
- WHEN a color, font, radius or motion value is used in a component THE SITE SHALL take it from a token in `global.css` (a grep for hex values or `px` font sizes outside `global.css` finds none).
- WHEN a product has no rating THE ProductCard SHALL render no stars.
- WHEN a shopper uses the keyboard THE selectors, chips, stepper, password toggle and menu SHALL be operable with visible focus.

## Verification

- `npm run check` and `npm run build` output in the report.
- Screenshots of `/design-system` at 1440 and at 390 (device emulation), next to the sheet, with the list of differences fixed and any left. Taken with Playwright run via `npx` from the scratchpad (not a project dependency), since no browser MCP is connected.
- A grep for hardcoded colors, fonts and radii outside `global.css`.
- Browser console free of errors and hydration warnings for the React twin island.

## Risks and open questions

- **Kit theme collision:** the kit styles its main buttons with `bg-primary`. In Kix, `primary` is red and buttons are black. When the kit is mounted, its aliases must map `primary` to ink (`--color-primary` for the kit layer) or the kit's components need restyling. That is decided in the kit plan.
- **Kit version gap:** the current kit targets Astro 7 and @wix/astro 3. This project has Astro 5 and @wix/astro 2. The kit plan needs an upgrade step first. Not this plan.
- **Contrast:** white on the coral badges (`#E25C56` ≈ 3.6:1, `#FC7977` ≈ 2.6:1) is below WCAG AA for small text. They are kept to match the sheet. Darkening them later is one token edit each.
- **Archivo vs Helvetica Now:** glyph shapes and widths differ, so text lines run slightly wider or narrower than on the sheet. Sizes follow the sheet's labeled scale, not the image.
- **Estimated values:** every size, radius and proposed color above is estimated from a 1536px image. Labeled values (the 10 palette hexes, the type scale) are exact.
- Photos: the source PNGs are about 3 MB each, so step 6 converts the 5 demo photos to 800px WebP (about 60 KB each, using Pillow from the scratchpad, not a project dependency) before they go into `public/mock/products/`. That adds well under 1 MB to the deploy until products move to Wix.
- No cost: no Wix AI credits, no paid services.

## Result

Shipped: tokens in `src/styles/global.css` (Tailwind v4 `@theme static`, Tailwind's default palette, type, radii and fonts cleared), 20 Astro primitives in `src/components/ui/`, 6 React twins in `src/components/ui/react/`, mock data shaped like the kit's `ProductSummary`, and `/design-system` (noindex) laid out like the sheet at 1440px and stacked at 390px.

How it differed from the plan:
- **`@astrojs/check` added** (approved during the build): AGENTS.md's `npm run check` had no script behind it.
- **Primitive styles are CSS classes in `global.css`** (`.btn`, `.btn--primary`, …), as AGENTS.md › Styling requires, and `variants.ts` maps props to those class names. The Astro and React versions use the same classes, and their computed styles match on all 12 selectors checked.
- **No `StateChip` component:** `<Button size="sm" state="hover">` covers it.
- **Fourth demo card is Strap High LX** (berry/pink on rose), not Nightshift High: its photo matches the sheet's pink tile. The four demo photos (plus the Court 1 Retro photo, reused for the thumbnails) are 800px WebP, 21–28 KB each.
- **Condensed width stays 75%.** I tried 85% first, but measuring "Add to Cart" and the panel titles against the sheet confirmed 75%.
- **Extra files:** `icons.ts` (Lucide names mapped to Kix names), `swatch.ts` (adds a border to light swatches), `Thumbnail.astro` (split out of the strip), Brand Colors and Typography panels and `.type-*` text classes, ratio tokens (`--ratio-thumb`, `--ratio-product-tile`), `tsconfig` JSX settings for React, and `vite.optimizeDeps.include: ["lucide-react"]`.

Differences from the sheet that remain, on purpose:
- Archivo instead of Helvetica Now, so glyph shapes differ.
- At quantity 1 the stepper's minus is disabled (gray). The sheet shows it black.
- Thumbnail views other than Side are marked placeholders (the catalog has one photo per colorway). 3D View reuses the photo with a 3D icon.
- The Kix wordmark is a type placeholder.
- Ratings, the NEW ribbon and the sale price on the demo cards are sample data, and the panel says so.
- Sizes, radii and derived colors are estimated from the 1536px image (scale 0.9375). The ten palette hex values and the type scale are exact.

Lessons:
- Tailwind v4 generates a `size-*` utility from any `--size-*` token, and it overrides component classes with the same name (`.size-chip` became 44×44). Primitive class names must not equal a token name in a utility namespace.
- A `<fieldset>` defaults to `min-width: min-content`. A row of chips in one widened the phone layout viewport to 615px. Set `min-width: 0`.
- A visually hidden radio needs a positioned label (`position: relative`), or it escapes `overflow` scrollers and widens the page.
- Without `optimizeDeps.include`, a React island using `lucide-react` loaded two Reacts on first visit (`useState` of null, error #423).
- `astro dev --background` and `astro dev stop` do not work in Astro 5.18. Run `npx astro dev --port 4321` as a background task, and stop it by PID.
- Under plain `astro dev`, the Wix integration logs a Wix app-ID 404 and blocked `frog.wix.com` calls on every page. These are not app errors.

One-pass prompt: "Build plan 01's design system; primitive styles as classes in global.css; avoid class names matching --size-* tokens; fieldsets min-width 0; pre-bundle lucide-react."
