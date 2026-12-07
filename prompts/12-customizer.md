# 12 · Customize each part, design circle, saved designs

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "When a shoe is shown in 3D on the product page, add a  Customize option there where shoppers change the color of each part the model has, starting from the color they picked. Whatever customiztion they picked, show it in corcle besides the color variants with circle showing different colors they choose in proportion. Signed in shoppers can save the design to their account and open it again later. Use our design system, since there is no design for this pannel."

## Goal

In the 3D view, a shopper presses **Customize** and recolors each part the shoe's model has (upper, sole, laces, accent: whichever it has), starting from the colorway they picked. Their design shows as a new circle beside the colorway swatches, split into the design's colors in proportion to how much of the shoe each covers. Add to Cart with that circle selected puts a short design code on the order. Signed-in shoppers save the design, find it again on the shoe's page and on their account page, and reopen it in the customizer.

## Out of scope

- **A free color picker.** You chose a curated palette.
- **Naming designs, sharing them with other people, or a public gallery.**
- **Pricing a custom design differently:** it costs the same as its base colorway.
- **Showing the design on cart and checkout pages** beyond Wix's own "Design code" line, since there's no cart page yet.
- **Recoloring photos:** the photos stay the base colorway's.

## Decisions

### Your decisions

- **Colors:** a curated shoe palette, shown with the design system's color swatches.
- **The circle's proportions:** how much of the shoe each part covers, measured from the 3D model's surface. Parts that share a color merge into one slice.
- **Cart:** yes. With the custom circle selected, Add to Cart fills the line's **Design code** field.
- **Reopening:** a "Saved designs" list on `/account`, and a "Your designs" row on the shoe's page.

### Defaults I picked

**Palette** (`src/data/palette.ts`; shoe color data, not UI styling, per AGENTS.md):

- An ordered, append-only list of `{ id, name, hex }`.
- It holds every hex in the 24 catalog colorway presets (37 values; near-duplicate whites are kept so each colorway starts exactly as designed) plus classics to reach about 48.
- Each entry's position is its design-code character. The 62-character alphabet is `0-9a-zA-Z`, so the list can grow to 62 without breaking old codes.
- The customizer shows the shoe's own colorway colors first, then the rest in hue order.
- Names are written by hand, for example "Cloud White", "Coral Glow", "Gum".

**The design code:** `KX-` plus one palette character per zone, in the fixed order upper, sole, laces, accent, with `-` for a zone the model doesn't have.

- Example: `KX-4F9-` is 7 characters, under the field's 20.
- The code is self-contained: anyone can read every part's color from the order with the palette list.
- The plan's Result will include a printed legend (character → name and hex) for the owner.

**The customizer panel** (design-system primitives only; no new visual language):

- **Opening:** in 3D view, a second pill, **Customize** (`edit` icon), sits next to Photos at the bottom of the frame. It opens the panel in the info column, directly under the Color row.
- **The panel's contents, top to bottom:**
  - **Part chips**, one per zone the model has, styled as SizeSelector options with a small color dot: "Upper", "Sole", "Laces", "Accent".
  - **The palette** for the selected part, as `ColorSwatch`.
  - A line with the part's color name, for example "Sole: Gum".
  - Buttons: **Save design** (`Button` secondary), **Reset to [colorway]** (text button) and **Done** (closes the panel).
- **Starting colors:** the preset of the colorway selected when Customize opens.
- **Live:** each pick recolors the 3D shoe immediately.
- **Leaving 3D:** switching to Photos or closing Customize keeps the design. Pressing Customize again reopens it.
- **Phone (390):** the same panel in the info column, which sits below the frame. The frame stays visible above it, and the part chips wrap.

**The design circle:**

- **A new swatch variant**, `segments`, in both twins (`ColorSwatch.astro`, `react/ColorSwatch.tsx`): a `conic-gradient` with one slice per distinct color, sized by surface share, with a hairline between slices from the existing swatch border token.
- **`/design-system`** gets a sample.
- **Placement:** last in the Color row. It appears once the shopper changes any part (or opens a saved design or code).
- **Selected state:** the Color label reads "Color: Custom design" and the Product Details "Colorway" row reads "Custom (based on Cloud White)".
- **Variant:** a custom design uses its base colorway's Wix variant (stock and price), which stays selected under the hood.
- **Switching back:** picking a colorway swatch switches back to that colorway, keeping the design in the circle.

**Surface shares:**

- Computed once in the viewer when the model loads: the sum of triangle areas per zone, in world space.
- Shares round to whole percent, and zones under 2% still get a 2% sliver so laces stay visible.
- Saved designs store their shares, so `/account` draws circles without loading 3D.

**Saving**, in a new CMS collection `SavedDesigns` (created by API, empty):

| Key | Type | Value |
| --- | --- | --- |
| `title` | TEXT | product name, snapshot |
| `productId` | TEXT | product ID |
| `productSlug` | TEXT | product slug, for the link |
| `imageUrl` | URL | the base colorway's photo, snapshot |
| `baseChoiceId` | TEXT | the colorway the design started from |
| `code` | TEXT | the design code |
| `zones` | OBJECT | zone → hex |
| `shares` | OBJECT | zone → percent |

- **Permissions (AGENTS.md member-owned rule):** insert `SITE_MEMBER`; read, update and remove `SITE_MEMBER_AUTHOR`.
- **Where it runs:** written and read from the browser as the member, through `wixFetch` (`/wix-data/v2/items`), filtered on `_owner` = the member's `id`. No new package and no server code.
- **Signed out:** the button reads **Sign in to save**. It goes to `/sign-in?returnTo=/products/<slug>?code=KX-…`, so the design survives the sign-in, and the shopper presses Save after returning.
- **Duplicates:** saving the same code for the same product again doesn't duplicate; it says "Already saved".
- **Feedback:** "Saved to your account" with a link, or an error line, through the existing `.pdp-status` styles.

**Reopening:**

- **A URL that rebuilds the design:** `/products/<slug>?code=KX-…`.
  - The island reads `code` after hydration and decodes it against the palette and the model's zones.
  - It opens 3D, applies the design and selects the circle.
  - An invalid code is ignored silently.
- **"Your designs" row** on the product page, for signed-in members with designs for this shoe:
  - up to 6 newest, as segment circles under the Color row;
  - picking one loads it into the circle and the customizer.
- **"Saved designs" on `/account`:**
  - a list of cards: base colorway photo, design circle, product name, saved date;
  - **Open** links to `?code=`;
  - **Delete** asks inline: "Delete this design?" with Delete and Cancel.
  - The page shows loading, empty ("No saved designs yet. Customize any shoe in 3D to start one.") and error states.
  - Built in `account-page.ts`'s script style. No new island.

**Analytics** (new catalog events; no typed text, no member data):

- `design_customize_opened { product_id }`
- `design_part_colored { product_id, zone, color }`, with `color` the palette name
- `design_saved { product_id }`
- `design_opened { product_id, from: 'link' | 'product_page' | 'account' }`
- `product_added_to_cart` gains `custom_design: boolean` and `design_code` (catalog data, not personal).

**Accessibility:**

- The part chips and the palette are radio groups (existing primitives).
- The circle's label reads "Custom design: Upper Navy, Sole Gum, Laces White".
- The panel is a labelled region, with focus moved to it when it opens.

## Context

- **AGENTS.md:** Who owns what (other data: member-owned CMS rules; 3D models; UI primitives and twins), Rules (ask before a new schema or dependency, which this plan asks for) and Known gotchas (React islands, 3D).
- **Plan 10:** `ProductModels` (`parts[{node, zone}]`, `presets[{choiceId, zones}]`). Zones per model: 3 models have laces; Nightshift High has only upper and sole.
- **Plan 11:**
  - `ProductModelViewer` (tints by `choiceId` via `presetFor`);
  - `ProductDetailView` (3D state, the pill, the lazy viewer, `ViewerBoundary`).
- **Code read:**
  - the kit's `product-detail-store.ts` (`setModifier(key, value)`, text modifiers into `customTextFields`) and `types.ts` (`ProductModifier.key`);
  - `ColorSwatch` (both twins), `swatchClass`;
  - `account-page.ts` (member state from `member-store`) and `account.astro`;
  - `wixFetch` (`src/wix/sdk.ts`).
- **Store contents:** every product has the optional "Design code" text modifier (max 20, seeded in plan 06).
- **Catalog colors:** 37 distinct preset hexes across `models/specs/*.json`.

## Approach

- **`src/data/palette.ts`:** the palette, `encodeDesign(zones)` and `decodeDesign(code, zones)`, each round-trip tested in a small script.
- **`src/data/designs.ts`** (browser): `listDesigns({ memberId, productId? })`, `saveDesign(...)`, `deleteDesign(id)` over `wixFetch`, plus types. Writes go through Bulk Save style insert, and `_owner` comes from the server.
- **`ProductModelViewer.tsx`:**
  - takes `zones: Record<zone, hex> | null` (the custom colors) in addition to `choiceId`; custom wins when set;
  - reports `onShares(shares)` once after load.
- **`ProductDetailView.tsx`:**
  - design state `{ base, zones, shares, active }`;
  - the Customize pill;
  - the panel component, `DesignPanel.tsx`, in `storefront/`, composed of `SizeSelector`, `ColorSwatch`, `Button` and `Icon`;
  - the circle in the Color row; the "Your designs" row;
  - the `?code` reader;
  - Add to Cart sets the "Design code" modifier (found by name on `product.modifiers`) when the circle is selected, and clears it otherwise.
- **The swatch `segments` variant:** `ColorSwatch.astro`, `react/ColorSwatch.tsx`, `variants.ts`, `global.css` (`.swatch__dot--mix`) and the `/design-system` sample.
- **Account:** `account.astro` gets a "Saved designs" section, and `account-page.ts` renders it.
- **`.seed/kix-designs.mjs`:** creates `SavedDesigns` (admin token, once, safe to re-run).
- **Server cost:** no change. All design data is read in the browser as the member.

## Steps

- [x] 1. The palette and codec. Check: a round-trip script over all 24 presets (encode → decode gives the same hexes), and an invalid code returns null.
- [x] 2. The swatch `segments` variant in both twins plus the `/design-system` sample. Check: the twins match at 1440, and `npm run check`.
- [x] 3. The viewer takes custom zones and reports shares; the Customize pill, the panel and the circle. Check in Edge:
  - recolor each part of Circuit Trainer (4 zones) and Nightshift High (2 zones);
  - the circle's slices match the shares;
  - switching colorway and back keeps the design;
  - screenshots at 1440 and 390.
- [x] 4. The cart: Add to Cart with the circle sends the "Design code". Check: the Wix cart line shows `Design code: KX-…` (read back through the kit's cart), and a colorway add has no code. Checked on the raw Wix cart: the kit's `toLine` reads only `descriptionLines`, while Cart V2 keeps free text in `modifierGroups` and `catalogReference.options.customTextFields` (see Result).
- [x] 5. `SavedDesigns` created by script. Check: the collection's permissions read back as planned. Also: a signed-out visitor gets 403 (WDE0027) on query and insert.
- [x] 6. Save, the "Your designs" row, `?code` reopen, and the `/account` list with Open and Delete. Check, with an existing test member signed in on localhost (no sign-up): save, reload, the row shows it, `/account` lists it, Open restores it, Delete removes it. Signed out, the button reads "Sign in to save" with the `?code` return. A second member can't read the first one's design: a query with another member's token returns 0 rows.
- [x] 7. Analytics, the regression checks and the build. Check:
  - the new events' payloads;
  - the first load still fetches no three.js;
  - the twins hydrate;
  - `npm run check`, `npm run build`;
  - `dist/_worker.js` has no three.js.

## Files

- Create:
  - `src/data/palette.ts`, `src/data/designs.ts`;
  - `src/components/storefront/DesignPanel.tsx`;
  - `.seed/kix-designs.mjs` (git-ignored).
- Change:
  - `ProductModelViewer.tsx`, `ProductDetailView.tsx`;
  - `ui/ColorSwatch.astro`, `ui/react/ColorSwatch.tsx`, `ui/variants.ts`;
  - `src/pages/design-system.astro`, `src/pages/account.astro`, `src/scripts/account-page.ts`;
  - `src/scripts/analytics.ts`;
  - `src/styles/global.css`, `src/styles/site.css`;
  - `prompts/README.md`.

## Acceptance criteria

- WHEN the shopper presses Customize in 3D THE SITE SHALL show one part chip per zone the shoe's model has, starting with the selected colorway's colors.
- WHEN the shopper picks a palette color for a part THE 3D SHOE SHALL recolor that part immediately, AND a design circle SHALL appear beside the colorway swatches with slices in proportion to each color's share of the shoe's surface.
- WHEN the design circle is selected and the shopper adds to cart THE CART LINE SHALL carry the design code in its Design code field.
- WHEN a signed-in shopper presses Save design THE SITE SHALL store the design in their account, AND it SHALL appear under Your designs on that shoe's page and in Saved designs on /account.
- WHEN a shopper opens a saved design or a `?code=` link THE SITE SHALL open 3D with that design applied and its circle selected.
- WHEN a signed-out shopper presses Sign in to save THE SITE SHALL bring them back to the same design after signing in.
- THE SITE SHALL never show one member's designs to another.

## Verification

- `npm run check` and `npm run build`; the codec round-trip output.
- Playwright (Edge) screenshots at 1440 and 390: the panel, the circle, Your designs, `/account` Saved designs (loading, empty, list).
- The cart line read back with the design code.
- The collection permissions read back; the cross-member read returning 0 rows.
- The PostHog capture of the new events.
- The `/design-system` twins check.

## Risks and open questions

- **The test member:** step 6 needs a signed-in member. I'll use an existing test member, or ask you to sign in on localhost as in plan 09. No sign-up, so no new real member.
- **Member writes from the browser:** these rely on `@wix/astro` sending the member token with `wixFetch`. If Wix rejects them, I'll stop and ask, rather than add a server endpoint.
- **Palette size:** about 48 swatches. If that's too much on a phone, the shoe's own colors stay first and the rest scroll horizontally; I'll show you the screenshot.
- **Fused parts:** models with fused parts recolor only the zones they have (catalog README), so the panel shows only those zones.
- **Cost:** no money, no Wix AI credits, no new dependency. One new empty CMS collection.

## Result

Built as planned in 7 steps (commits `0271334` … `ad15a05`).

**Verified**
- Customizer: Circuit Trainer (4 parts) and Nightshift High (2 parts) recolor per part; the circle's slices follow surface shares (Circuit Trainer: upper 54.9%, sole 38.9%, laces 6.2%); switching colorway and back keeps the design; no overflow at 390.
- Cart: a custom add carries `customTextFields {"Design code": "KX-0tB0"}` on the Wix line; a colorway add carries none.
- `SavedDesigns`: permissions read back as planned (insert SITE_MEMBER; read/update/remove SITE_MEMBER_AUTHOR). A visitor gets 403 (WDE0027) on query and insert. A design owned by someone else (inserted as admin) is refused to a signed-in member: GET 403, DELETE 403, and an unfiltered query 403.
- Stubbed member (Edge, 1440 and 390): Save, "Already saved", Your designs, `?code` reopen, invalid codes ignored, `/account` loading / list / confirm / cancel / delete-to-empty / error.
- Real member (the user, in Brave on localhost): save, reload → Your designs, `/account` lists it, Open restores it, Delete removes it.
- Analytics payloads: `design_customize_opened {product_id}`, `design_part_colored {product_id, zone, color}`, `design_saved {product_id}`, `design_opened {product_id, from}`, `product_added_to_cart` + `custom_design`, `design_code`. No personal data.
- First load fetches no three.js (only `DesignPanel.tsx`, primitives and palette); `/design-system` twins match; `npm run check` 0 errors; `npm run build` passes; three.js only in the lazy `ProductModelViewer` chunk, none in `dist/_worker.js`.

**Differed from the plan**
- The kit's cart reader (`cart-core.ts` `toLine`) shows only `descriptionLines`; Cart V2 keeps free text in `modifierGroups[].modifiers[]` (label, details) and `catalogReference.options.customTextFields`. Step 4 was checked on the raw cart. The cart page plan must read `modifierGroups` to show the code.
- Part chips have no color dot; the circle has a ring border instead of hairlines between slices.
- `/account` photos go through `imgSrc` at 128 px (the saved URL is the 1024 px photo).
- Fixed in passing: the kit's `subscribeMember` notifies only on later changes, so a subscriber that joins after the member loaded (a late island, a late script) stayed on "loading" forever. The product page and `/account` now read `getMemberState()` right after subscribing.

**Lessons**
- Google refuses sign-in in automation-controlled browsers (`signin/rejected`); real-member checks need email + password in the test browser, or the user's own browser. Persistent Playwright profiles also behaved unreliably after a Google sign-in (a jump back to `/sign-in` that never happens in a real browser).
- Wix Data with SITE_MEMBER_AUTHOR read answered an unfiltered member query with 403 in our run; always filter on `_owner` (as `listDesigns` does).

**Palette legend** (design code character → color; append-only):


`0` Cloud White #F4F4F1 · `1` Coral Glow #F08A7E · `2` Team Red #B3202A · `3` Court White #F4F4F2 · `4` Black #1F1F1F · `5` Sail #EDE6D6 · `6` Blaze #F2561D · `7` Carbon #1C1C1C · `8` Stone #A39A8B · `9` Dark Stone #8C8476 · `a` Sage #A9C2A4 · `b` Chalk #F5F5F2 · `c` Royal Purple #4330A0 · `d` Sky Blue #6DB3E3 · `e` Night #151515 · `f` Grape #5B2A86 · `g` Petal Pink #E9B8C2 · `h` Blush #EEC9D0 · `i` Graphite #4A4D52 · `j` Slate #3A3D42 · `k` Ocean Blue #4C8BA0 · `l` Wheat #C99242 · `m` Tan #B57A3F · `n` Mocha #7A5238 · `o` Chocolate #6E4B34 · `p` Berry #A3194F · `q` Pink Foam #EC5FA0 · `r` Burgundy #6B1F2E · `s` Forest #4F6B45 · `t` Gum #B5652E · `u` Navy #262D52 · `v` Sky #5AA9E0 · `w` Silver White #F2F3F5 · `x` Silver #C5CAD1 · `y` Lavender #B9A8DE · `z` Lavender Mist #CBBFE6 · `A` Lilac #C9BBE8 · `B` Volt #D7F205 · `C` Emerald #1E7F5C · `D` Teal #0F6E7A · `E` Gold #F2C230 · `F` Orange #F28C28 · `G` Cream #E8D9B5 · `H` Cornflower #7FA7D9 · `I` Cobalt #1E4FA0 · `J` Cool Grey #8A8D91 · `K` Light Grey #D9DADB · `L` Crimson #C2262E
