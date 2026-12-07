# 14 · Customize studio page, membership page, branded 404

Status: done

**Request:** "google sign in works now, whar we can do with customize and membership pages. Can it be developed and can you come up with a something with our UI design?" and, mid-turn: "also create a 404 page using our UI system, now it is backing to astro default 404 page"

## Goal

The nav's two dead links become real pages, built from the Kix design system:
- **`/customize`** is a studio landing page. A shopper sees how customizing works, picks any of the 12 shoes, and lands on its product page with the 3D customizer already open. Signed-in members also see their latest saved designs and can reopen them.
- **`/membership`** explains membership with only true statements: the confirmed perks, plus what members get today (saved designs, order history). It offers Join / Sign in, and a "You're a member" state for signed-in members.
- Every missing page, including unknown products and categories, shows a branded **404** page instead of Astro's default, with a real 404 status.

## Out of scope

- A standalone customizer on `/customize` (3D view and parts panel on that page); it can be a later plan. The customizer stays on the product page.
- Members-only products or early-drop mechanics. There's no data for them, so the page states the confirmed perk and nothing more.
- Footer pages that don't exist (Help Center, Careers, News…): they get the branded 404, nothing new.
- A 500 page.

## Decisions

- **`/customize` is a studio landing page** (user's answer): it reuses the working product-page customizer through a `?customize=1` link, rather than a second copy of the customizer.
- **`/membership` is a benefits page** (user's answer): confirmed perks, what members get today, a short factual FAQ, and member and visitor states. No members-only products.
- **Design from our system** (user's answer): there are no design images for these pages. The layouts below use existing tokens and primitives and the home page's patterns. They're compared with this plan's descriptions at 1440 and 390, not with an image.
- **One plan for both pages, plus the 404** (user's answer plus the follow-up request).
- **Shipping copy:** the home perk still says "On orders over $100". AGENTS.md now says free shipping on every order (plan 13), so the home perk changes to "On every order", the same text as the cart and membership pages.
- **The 404 page makes no data calls:** bots hit it, and the 1000 CPU-ms / 20 sub-request budget is better spent elsewhere. Its links are static.
- **Missing product or category → `Astro.rewrite('/404')`** (Astro docs: routing › rewrites, "to indicate that a product in your e-commerce shop is no longer available"). This replaces today's empty `new Response(null, { status: 404 })`. The status must stay 404; step 1 checks it.
- **No 3D on `/customize` on load:** AGENTS.md says 3D loads lazily, on demand. The hero uses a product photo and real palette swatches; 3D opens on the product page.
- **Products on `/customize`:** the 12 catalog products that have a `ProductModels` row (today all 12), Court 1 Retro last and never first. That's 2 server calls: the catalog search, plus one query of `ProductModels` (anyone can read it).
- **Saved designs on `/customize`:** members only, the 4 most recent, read in the browser as the member (`listDesigns`, filtered on `_owner`, as on `/account`).
- **Member state on `/membership`:** read in the browser from the kit's member store, as `/account` does. The page HTML is the same for everyone, so no `no-store` header is needed. A neutral placeholder holds the CTA area until the member state settles, so members don't see a flash of Join buttons.
- **FAQ copy states only facts:** joining is free, how to join, where saved designs and orders live, deleting a design, 30-day returns, free shipping. Nothing about how early drops work.

## Context

- Read:
  - AGENTS.md;
  - `src/data/navigation.ts` (both links exist; both pages currently 404);
  - `src/pages/index.astro` (sections, `SectionHeader`, `FeatureTile` perks, `ProductCard` grids, the `Alert` failure copy);
  - `ProductDetailView.tsx` (`openCustomize`, `startDesign`, the `?code=` effect that opens 3D and the customizer once WebGL and the model are ready);
  - `src/data/designs.ts` (`listDesigns`);
  - `src/data/product.ts` (`getProductModel`, `ProductModels`);
  - `account-page.ts` (the member-state rendering pattern);
  - `src/data/palette.ts` (`PALETTE`, `ZONE_LABELS`);
  - `ProductCard.astro` (has `href`);
  - `FeatureTile.astro`;
  - `icons.ts`;
  - `products/[slug].astro` and `category/[slug].astro` (empty 404 responses);
  - `analytics.ts`.
- Docs: Astro 5 pages › Custom 404 Error Page, and routing › rewrites (`Astro.rewrite("/404")` for a missing product): https://docs.astro.build/en/basics/astro-pages/ and https://docs.astro.build/en/guides/routing/.
- Builds on:
  - plan 12 (customizer, saved designs, `?code=` links);
  - plan 04 (members);
  - plan 10 (`ProductModels`);
  - plan 13 (shipping policy).

## Approach

All three are Astro pages using `Layout`, `SiteHeader` (`bar`), `SiteFooter`, and our primitives. Browser scripts handle member-only parts, as `/account` does. No new dependencies, services, secrets or schema changes.

### `/customize` (`src/pages/customize.astro`, data `src/data/customize.ts`, script `src/scripts/customize-page.ts`)

1. **Hero**, two columns at desktop, stacked on phones:
   - left column:
     - eyebrow "Kix Studio" (small, condensed, uppercase, secondary text);
     - display headline "Design Your Pair" (display type, black, condensed, uppercase, like the page titles);
     - lead "Pick a shoe, spin it in 3D and color every part. Your design goes to checkout as a code.";
     - buttons: primary "Start Designing" (to `#studio-pick`) and secondary "How It Works" (to `#studio-how`);
   - right column: a pastel tile (`tone-mint`, card radius), containing:
     - the lead product's photo, the first product that isn't Court 1 Retro;
     - a row of four zone chips (Upper, Sole, Laces, Accent), each with a real palette swatch dot, captioned "Every part, your color."
2. **How it works** (`id="studio-how"`, `SectionHeader` "How It Works"): three step tiles in a row (stacked on phones). Each has a Lucide icon, a step number, a title and one line:
   - `bag`: "Pick a shoe" / "All 12 Kix models open in 3D.";
   - `palette`: "Color every part" / "Upper, sole, laces and accent, from the Kix palette.";
   - `rotate-3d`: "Save it, wear it" / "Members save designs. Your code rides along to checkout."
3. **Pick a shoe** (`id="studio-pick"`, `SectionHeader` "Pick a Shoe", with "N models" as a secondary count): a `ProductCard` grid, 4 columns at desktop and 2 on phones (square ratio, like Popular). Each card links to `/products/<slug>?customize=1` and is tracked with `data-track-list="customize"`.
   - If the catalog read fails, it shows the home page's info `Alert` copy.
   - If no product has a model, the section is left out.
4. **Your saved designs** (`id="studio-saved"`): rendered by the script from the member store.
   - **Member:** `SectionHeader` "Your Saved Designs" with a "See all" link to `/account#saved-designs`. Up to 4 saved-design cards:
     - image tile, name, code, and a design circle (`swatchFill` + `designSegments`, as on `/account`);
     - each opens `/products/<slug>?code=…&from=customize`;
     - states: loading skeleton; empty "No saved designs yet. Pick a shoe above to start one."; error `Alert`.
   - **Visitor:** a `Card` "Save your designs" with one line and a "Sign In" link to `/sign-in?returnTo=/customize`, plus "Join Kix" (`/create-account`).
   - **While loading:** the section shows a skeleton.

### `/membership` (`src/pages/membership.astro`, script `src/scripts/membership-page.ts`)

1. **Hero:** a full-width ink panel (`--color-ink` background, white type, card radius, inside the page gutter):
   - eyebrow "Kix Membership";
   - display headline "Members Get More";
   - lead "Free to join. Sign in with Google or email.";
   - CTA area (`data-member-state`):
     - loading: a placeholder of fixed button height;
     - visitor: primary "Join Kix" (`/create-account`) and secondary-on-dark "Sign In" (`/sign-in?returnTo=/membership`);
     - member: "You're a member{, First name}." and a button "Go to Your Account" (`/account`).
2. **Perks** (`SectionHeader` "Member Perks"): three `FeatureTile`s, the confirmed policies:
   - `truck`: "Free Shipping" / "On every order";
   - `returns`: "Easy Returns" / "30-day returns";
   - `lock`: "Exclusive Access" / "Early drops & member-only releases".
3. **What you get today** (`SectionHeader` "Your Kix Account"): three `Card`s, each with an icon, a title, one line and a text link:
   - `palette`, "Saved designs": "Keep every pair you design and reopen it anytime.", linking "Start designing" to `/customize`;
   - `package`, "Order history": "See your past orders and their design codes.", linking "View orders" to `/account#orders`;
   - `user`, "One account": "Sign in with Google or your email.", linking "Sign in" to `/sign-in?returnTo=/membership` (members see "Your account" → `/account`).
4. **FAQ** (`SectionHeader` "Questions"): a `<details>` list, closed by default.
   - Is membership free? "Yes. Joining Kix costs nothing."
   - How do I join? "Create an account with your email, or sign in with Google."
   - Where are my saved designs and orders? "On your account page, under Saved designs and Orders."
   - Can I delete a saved design? "Yes. Open your account and choose Delete on the design."
   - What's the return policy? "You can return any order within 30 days."
   - How much is shipping? "Shipping is free on every order."
5. **Closing band**, visitors only: a sand tile with "Ready to make it yours?" and a "Join Kix" button. Hidden for members and while loading.

### 404 (`src/pages/404.astro`)

- `Layout` with `noindex`, title "Page Not Found · Kix", the header and the footer.
- A centered block:
  - a large muted "404" (display type, secondary color);
  - headline "Off Track" (h1 size, condensed, uppercase);
  - the line "This page doesn't exist or has moved.";
  - buttons: primary "Back to Home" (`/`) and secondary "Shop All" (`/shop`);
  - a text link "Or design your own pair →" (`/customize`).
- No data calls.
- `products/[slug].astro` and `category/[slug].astro` return `Astro.rewrite('/404')` for a missing slug.

### Product page

`ProductDetailView`'s load effect gains `?customize=1`: when there's no `code` and the model and WebGL are ready, it opens 3D and the customizer. Without WebGL or a model, the page stays on photos, as today.

### Analytics (typed catalog)

- `design_customize_opened` gains an optional `from: 'product_page' | 'customize_page'`.
- `ProductList` gains `'customize'`, so picks on `/customize` are tracked by the existing product click tracking.
- New event `membership_cta_clicked { cta: 'join' | 'sign_in' | 'account' }`.
- No personal data in any event.

### Tokens

All three pages use existing tokens: `--color-ink`, `--color-white`, the tile tones, the type scale and the radii. Proposed new tokens:
- `--size-studio-hero: 30rem`: the minimum height of the `/customize` and `/membership` heroes at desktop (estimated, since there's no design image);
- `--size-notfound-code: 10rem`: the font size of the 404 numeral (estimated).

### Phone layouts

- Heroes stack: text first, then the tile.
- Step tiles, perks and account cards go to one column.
- The product grid goes to 2 columns.
- FAQ rows stay full width.
- The 404 block stays centered and its buttons stack.

## Steps

- [x] 1. 404 page plus rewrites for missing products and categories; home perk copy. Check: an unknown URL, `/products/nope` and `/category/nope` show the branded page with status 404 (curl), locally and in `npm run build` output; screenshots at 1440 and 390.
- [x] 2. Icons (`palette`, `rotate-3d`) and analytics catalog changes. Check: `npm run check`; `/design-system` twins still hydrate.
- [x] 3. Product page `?customize=1`. Check: `/products/kix-tempo-run?customize=1` opens 3D with the customizer panel; without the parameter nothing changes; `?code=` still works.
- [x] 4. `/customize`: `getCustomizeData` (2 calls), page, script, styles. Check at 1440 and 390:
  - the grid shows the 12 models, Court 1 Retro last;
  - a card opens its customizer;
  - visitor, member (stubbed) list, empty and error states;
  - a catalog failure (stubbed) shows the alert;
  - no three.js loads on `/customize`.
- [x] 5. `/membership`: page, script, styles. Check at 1440 and 390: loading, visitor and member (stubbed) states; FAQ opens; CTA events fire (PostHog debug or a captured request); no Join flash for a stubbed member.
- [x] 6. Regression and build: home, shop, product, cart, account and design system with no page errors; `npm run check` and `npm run build`; `dist/_worker.js` has no three.js.

## Files

- **Create:**
  - `src/pages/customize.astro`, `src/pages/membership.astro`, `src/pages/404.astro`;
  - `src/data/customize.ts`;
  - `src/scripts/customize-page.ts`, `src/scripts/membership-page.ts`.
- **Change:**
  - `src/pages/products/[slug].astro`, `src/pages/category/[slug].astro` (rewrite to `/404`);
  - `src/pages/index.astro` (perk copy);
  - `src/components/storefront/ProductDetailView.tsx` (`?customize=1`);
  - `src/components/ui/icons.ts`, `src/components/ui/react/Icon.tsx` (two icons);
  - `src/scripts/analytics.ts`;
  - `src/styles/global.css` (tokens, studio, membership and 404 type and color classes);
  - `src/styles/site.css` (layout).

## Acceptance criteria

- WHEN a shopper opens a URL that doesn't exist, or a missing product or category, THE SITE SHALL show the Kix 404 page with HTTP status 404.
- WHEN a shopper opens `/customize` THE SITE SHALL show how customizing works and every shoe with a 3D model, and picking one SHALL open its product page with the customizer open.
- WHEN a signed-in member opens `/customize` THE SITE SHALL show up to 4 of their latest saved designs, each reopening on its product page.
- WHEN a visitor opens `/membership` THE SITE SHALL show the confirmed perks with Join and Sign In; WHEN a member opens it THE SITE SHALL show the member state, not the Join buttons.
- THE SITE SHALL state only confirmed policies and existing features on both pages.

## Verification

- `npm run check` and `npm run build` output.
- `curl -I` for status codes on missing URLs, products and categories.
- Edge screenshots at 1440 and 390:
  - `/customize`: visitor, member list, member empty;
  - `/membership`: visitor, member;
  - `/404`.

  Each is compared with this plan's section list, and differences are reported.
- Network log showing no three.js on `/customize`.
- PostHog: `membership_cta_clicked` and `design_customize_opened` with `from: customize_page` from a local session.

## Risks and open questions

- No design images, so sizes and spacing are estimated from the design system. Expect a round of visual tweaks once you see the pages.
- `Astro.rewrite('/404')` on the Wix hosting adapter: the 404 status is checked on the build in step 1, and live after release.
- Release: these are site pages only (no app extensions), so publishing needs `npm run release -- --version-type minor`. It's not part of this plan; ask before releasing.
- No credits or money spent.

## Result

Built in 6 steps (`50f6274`, `c872934`, `5786f36`, `63767b2`, `8fb9223`, then the close-out). `/customize`, `/membership` and the branded 404 work locally; not released.

**Differs from the plan**
- **The membership hero is a peach tile, not an ink panel.** On ink, `btn--primary` (ink) disappears, and there is no on-dark button variant; adding one meant a new variant plus its React twin. The tile keeps the standard primary and secondary buttons and matches the studio's art panel.
- **Studio hero:** the caption under the photo was dropped; the photo covers the whole tile, with the zone chips over its bottom edge (below it on phones).
- **Icons:** `rotate-3d` already existed; only `palette` was added.
- **Vite:** `?customize=1` and `?code=` crashed in dev ("useMemo of null"): late-discovered deps re-optimized mid-session and loaded two Reacts. Fixed by listing them in `optimizeDeps.include` (`@wix/sdk-runtime/context`, `@wix/sdk/auth/site-session`, `@wix/headless-site`, `@wix/site`, `@wix/dashboard/internal`, `@astrojs/react/client.js`, `astro > cssesc`, `astro > aria-query`, `astro > axobject-query`).
- **Not browser-testable:** the `/customize` catalog-failure alert, because the read is server-side. Checked by reading the code only.

**Verified**
- 404: `/nope`, `/products/nope` and `/category/nope` return 404 with the branded page (dev and build).
- `/customize` at 1440 and 390: 12 models, Court 1 Retro last, links carry `?customize=1`. Saved designs show list, empty and error states for a stubbed member (`_owner` filter, limit 4, links carry `&from=customize`). No three.js requests.
- `/membership` at 1440 and 390, as a visitor and as a stubbed member: a member only ever sees loading, then the member state (no Join flash). The FAQ opens. `membership_cta_clicked` is sent with only `{ cta }`.
- `design_customize_opened` is sent with `from: customize_page` from `?customize=1`.
- Regression: home, shop, product, cart, thank-you, account and design system have no page errors, and the twins hydrate. `npm run check`: 0 errors. `npm run build` passes, with no three.js in `dist/_worker.js`.

**Lessons**
- Vite's late dependency discovery can load two Reacts in one page: list late SDK deps in `optimizeDeps.include`.
- A dark panel needs an on-dark button variant before it can hold CTAs.
- Playwright: a `fullPage` screenshot's `clip` is in page coordinates; for one section, use that element's own `screenshot()`.
- Never pass Markdown with backticks inside a double-quoted shell string: Bash runs them as commands. Write text through a file.
