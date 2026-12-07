# 11 · 3D view on the product page

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Turn on the 3D view on the product page, using the attahced design. The 3D button and the 3D View thumbnail should open a React Three Fiber viewer that loads the shoe's model from Wix in the color the shopped picked, and show the photos if 3D can't load."

## Goal

On a product page, the shopper presses **3D** on the photo or the **3D View** thumbnail. The big photo turns into a 3D shoe they can turn and zoom, colored like the color they picked, and it recolors live when they pick another color. If the device can't show 3D, or the model fails to load, the photos stay and a short line says 3D isn't available.

## Out of scope

- **The customizer:** recoloring each part separately, and the Design code field. That's a later plan; this one only applies the two color presets.
- **The full-screen 3D view.** The Enlarge button stays photo-only, and is hidden while 3D is on.
- **New models or model edits** (plan 10 holds the data).
- **Home, Explore and card changes.**

## Decisions

### Your decisions

- **Packages:**
  - `three` 0.187.0;
  - `@react-three/fiber` 8.18.0, the React 18 line, since the site runs React 18.3.1;
  - `@types/three` 0.187.0 (dev).

  No drei. Rotation uses three's `OrbitControls`, and the decoder is three's `MeshoptDecoder`, both from the `three` package.
- **Placement:** the viewer replaces the photo inside the main gallery frame (same size, `tone-sand` background).
  - The 3D View thumbnail shows as selected.
  - The pill button changes from "3D" to "Photos", with the `image` icon, and switches back. Picking any photo thumbnail switches back too.
- **Controls:**
  - Drag or swipe to turn; scroll or pinch to zoom, between 0.7× and 1.6× of the framed distance; no panning.
  - The shoe turns slowly on its own until the first touch.
  - It never turns on its own under `prefers-reduced-motion`.
- **Model data:** read on the server with the page.
  - `getProductModel(productId)` is one `wixFetch` GET of `ProductModels/<productId>` (`/wix-data/v2/items/{id}?dataCollectionId=ProductModels`). No new Wix package is needed.
  - It runs in parallel with the page's other calls, bringing the total to about 9 of 20 sub-requests.
  - A 404 or any error means no model.
  - With no model, the 3D button and thumbnail stay disabled with "3D view isn't available for this shoe".

### Defaults I picked

- **About the design:** no image came with the request, so I used `prompts/designs/product.png`. It shows the "3D" pill (rotate icon, card background, pill radius) centered at the bottom of the photo, and a 3D View thumbnail at the end of the strip. Both are already built (plan 08, disabled). The design has no open-viewer state, so that state reuses the same frame and controls, with no new visuals beyond the label swap and the status line below.
- **Color:**
  - The viewer gets the selected color's `choiceId` and applies that preset: every mesh in `parts` gets its zone's hex.
  - It clones each mesh's material once and tints it with `material.color` (the models have neutral shading baked in, AGENTS.md).
  - With no preset for the choice, it falls back to `madeFromColor`'s preset.
  - Picking a color while 3D is on recolors in place, with no reload.
- **Framing:** the script frames the model itself (AGENTS.md: drei `Bounds` misframes it).
  - It applies `rotateYDegrees`, then centers the model on its bounding box and fits the camera to it.
  - The camera starts from a three-quarter front view, like the photos.
- **Lighting:** a hemisphere light plus one directional light, white. No environment map, nothing from a CDN.
- **Loading:**
  - The viewer code is a separate chunk, `React.lazy` imported only on the first open, behind an `import.meta.env.SSR` guard, so three.js never enters the server build or the first page load.
  - While the chunk and model load, the photo stays in the frame and a status line reads "Loading 3D…" in place of the pill.
  - The model is fetched once per page and cached for color changes.
- **Fallback to photos**, with the reason shown as a short status line under the frame:
  - **No WebGL** (checked before loading anything): the 3D controls turn disabled, "3D view isn't available on this device".
  - **The model fails to load or parse, or the chunk fails:** back to photos, "3D view couldn't load. Showing photos." The 3D button stays enabled to retry.
- **Analytics:**
  - New catalog event `product_3d_viewed` `{ product_id, color }`, sent when the model first renders.
  - Load failures go through `reportError(e, { area: '3d' })`; `'3d'` is added to `ErrorArea`.
  - The dashboard gets no change.
- **Accessibility:**
  - The pill is `aria-pressed` while 3D is on.
  - The canvas wrapper has `role="img"` and `aria-label="<name> in <color>, 3D view. Drag to turn."`.
  - Keyboard users get the arrow keys to turn while the canvas wrapper is focused (OrbitControls `listenToKeyEvents`).
- **Phone (390):** same frame, same controls. The canvas sets `touch-action: none` so a swipe turns the shoe; the page scrolls from outside the frame. That's acceptable since the frame isn't full-height.
- **Vite:** `three` and `@react-three/fiber` go into `vite.optimizeDeps.include` (AGENTS.md gotcha), and dev is restarted with `node_modules/.vite` cleared.
- **No new tokens.** The status line uses the existing `.pdp-status` styles; the canvas fills `.pdp-gallery__main`.

## Context

- **AGENTS.md:** 3D models (R3F island, lazy, SSR guard, R3F major matches React, no CDN decoders) and Known gotchas (3D, React islands, Vite).
- **Plan 08:**
  - `ProductDetailView.tsx` already renders the disabled pill and thumb (`THREE_D`, `COMING_SOON`).
  - `ThumbnailStrip` items support `is3d`, `disabled` and `note`.
  - The styles are `.pdp-3d` (`global.css`) and `.pdp-gallery__3d` (`site.css`).
- **Plan 10:** the `ProductModels` row (`modelUrl`, `parts[{node, zone}]`, `presets[{choiceId, zones}]`, `madeFromColor`, `rotateYDegrees`). Models need `MeshoptDecoder` and are served with CORS `*`. The browser check rendered Circuit Trainer with three's GLTFLoader.
- **Code read:**
  - `src/wix/sdk.ts` (`wixFetch`);
  - `src/data/product.ts`;
  - `src/pages/products/[slug].astro`;
  - `astro.config.mjs` (`optimizeDeps`, `dedupe`).
- **Versions:** react 18.3.1, astro 5.18.2, @astrojs/react 4.4.2. `npm view`: `@react-three/fiber@8.18.0` peers `react >=18 <19` and `three >=0.133`; `three` 0.187.0.

## Approach

- **`src/data/product.ts`:** `ProductModel` type and `getProductModel(productId)`. The fetch goes through `wixFetch` and returns `null` on 404 or error. It's called in `[slug].astro` alongside `getProductPageData`, and the result is passed to the island as `model`.
- **`src/components/storefront/ProductDetailView.tsx`:**
  - state `view: 'photos' | '3d'`, `status`, and `webgl` (checked on mount);
  - the pill and the thumb wired, enabled when `model && webgl`;
  - `<Suspense>` + `lazy(() => import('./ProductModelViewer'))` rendered in the frame when `view === '3d'`;
  - an error boundary around it that calls back to set the fallback.
- **`src/components/storefront/ProductModelViewer.tsx`** (new, browser-only chunk):
  - R3F `<Canvas>` (`dpr [1, 2]`, `frameloop="demand"` except while it turns on its own);
  - GLTFLoader with `setMeshoptDecoder(MeshoptDecoder)` via `useLoader`;
  - the model's scene cloned, materials cloned, tinted per preset when the `choiceId` changes;
  - framing as above;
  - `OrbitControls` from `three/examples/jsm/controls/OrbitControls.js`, attached to R3F's camera and canvas;
  - `onReady` and `onError` callbacks to the parent.
- **`src/scripts/analytics.ts`:** `product_3d_viewed`, and `'3d'` in `ErrorArea`.
- **`astro.config.mjs`:** `optimizeDeps.include` adds `three` and `@react-three/fiber`.
- **CSS:** `.pdp-gallery__canvas` (fills the frame, `touch-action: none`) in `global.css` beside `.pdp-gallery__img`. No new values.

## Steps

- [x] 1. Add the packages (`npm i three@0.187.0 @react-three/fiber@8.18.0`, `npm i -D @types/three@0.187.0`), update `optimizeDeps`, clear `node_modules/.vite`, restart dev. Check: `npm ls three @react-three/fiber react`, showing one React.
- [x] 2. `getProductModel` plus the page prop. Check: `npm run check`; the server log on `/products/kix-circuit-trainer` shows a model with 9 parts; a missing id returns `null`.
- [x] 3. `ProductModelViewer` plus the wiring in `ProductDetailView`. Check: in Edge at 1440, 3D opens from the pill and from the thumb; the shoe renders in the picked color; a color change recolors it; Photos switches back; no console errors from our code.
- [x] 4. Fallbacks. Check:
  - WebGL disabled (`--disable-webgl`) gives disabled controls and the message;
  - a blocked model URL (Playwright route abort) brings the photos back with the message;
  - a product with no row (a fake id via the prop in a test) gives disabled controls.
- [x] 5. Analytics: `product_3d_viewed` arrives in the capture with only `product_id` and `color`.
- [x] 6. Regression and build:
  - the first page load fetches no three.js (network list);
  - `dist/server` contains no `three`;
  - screenshots at 1440 and 390 in photos and in 3D, compared with the design;
  - the `/design-system` twins island still renders;
  - `npm run check`, `npm run build`.

## Files

- Create: `src/components/storefront/ProductModelViewer.tsx`.
- Change:
  - `ProductDetailView.tsx`;
  - `src/data/product.ts`, `src/pages/products/[slug].astro`;
  - `src/scripts/analytics.ts`;
  - `src/styles/global.css`;
  - `astro.config.mjs`, `package.json`, `package-lock.json`;
  - `prompts/README.md`.

## Acceptance criteria

- WHEN the shopper presses 3D or the 3D View thumbnail on a product with a model THE SITE SHALL show the shoe in 3D in the frame, in the selected color, and download three.js only then.
- WHEN the shopper picks another color while 3D is on THE VIEWER SHALL recolor the shoe without reloading it.
- WHEN the shopper presses Photos or a photo thumbnail THE SITE SHALL show the photos again.
- WHEN WebGL is unavailable, or the product has no model THE 3D controls SHALL be disabled with a reason.
- WHEN the model or the viewer code fails to load THE SITE SHALL show the photos and say 3D couldn't load.
- THE server build SHALL not include three.js, and the page SHALL make no more than one extra Wix call.

## Verification

- `npm ls` output; `npm run check` and `npm run build`; a grep of `dist/server` for `three`.
- Playwright (Edge): screenshots at 1440 and 390 in photos and 3D views and after a color change; the network log for the first load and the open; the fallback runs with their messages.
- The PostHog capture of `product_3d_viewed`.
- The `/design-system` twins check.

## Risks and open questions

- **New dependencies** (the approval asked for): three ≈ 160 KB gzip in the lazy chunk, R3F ≈ 40 KB. Neither is on the first page load.
- **Pacer 2 is 4.75 MB**, which is slow on phones. The photo stays visible while it loads.
- **Mixed zones:** Black / Crimson, Graphite / Volt and Grape / Teal show without their accent color (catalog README). This is expected.
- **Headless Edge:** WebGL in headless Edge uses SwiftShader. If it's unavailable, I'll run headed for the screenshots.
- No money and no Wix AI credits.

## Result

**Shipped:**

- The 3D pill and the 3D View thumbnail open a React Three Fiber viewer in the main photo frame, in the picked color.
- Picking another color recolors the shoe in place. Photos, or any photo thumbnail, switches back.
- Checked in Edge at 1440 and 390 on Circuit Trainer, Summit High (two-tone) and Nightshift High:
  - the first page load requests no three.js;
  - the first open loads the viewer chunk and the GLB, with "Loading 3D…" on the pill;
  - the photo, zoom and arrows hide while 3D is on;
  - no horizontal overflow.
- **Fallbacks, all checked:**
  - **No WebGL** (`--disable-webgl`): controls disabled, with "3D view isn't available on this device".
  - **Blocked GLB:** the photos come back with "3D view couldn't load. Showing photos.", and the next press retries and renders.
  - **No model:** controls disabled.
- `product_3d_viewed` arrived once per page, with only `product_id` and `color` (no repeat on reopen).
- `npm run check` (0 errors) and `npm run build` passed. The server bundle (`dist/_worker.js`) holds no three.js. The `/design-system` twins hydrate (2 of 2).

**Differed from the plan:**

- **Hydration:** React 18 doesn't fix a mismatched `disabled` attribute when it hydrates. Controls are enabled only after the client's WebGL check (`webgl === true`), so the server HTML and the first client render agree.
- **Retry:** `React.lazy` and R3F's `useLoader` both cache a failure. On error, the island makes a fresh lazy component and calls `forgetModel(url)` (`useLoader.clear`).
- **Server bundle:** a bare `() => import('./ProductModelViewer')` put the chunk in the server bundle even behind a guarded `lazy`. The import itself now sits inside the `import.meta.env.SSR` branch.
- **Size:** the lazy chunk is 263 KB gzipped (three, R3F, GLTFLoader, meshopt, OrbitControls), more than the 200 KB estimate. It still never loads on the first page load.
- **Framing:** tightened to 0.9× of the bounding-sphere fit, so the shoe fills the frame like the photos.
- **New `image` icon** for the Photos pill, in both icon sets.
- **The no-model message** was checked only as disabled controls. The test faked the prop on the client, so the server HTML didn't match. A real model-less product renders the note on the server too.
- **Dev mode** reports the boundary-caught load error as a page error (React dev behavior). Production doesn't.

**Lessons:**

- Guard the dynamic `import()` itself, not just the component that uses it.
- Gate browser-only enabled states on an effect, never on a value that differs between server and client.
- Clear the loader cache after a failed load, so a retry downloads again.

**One-pass prompt:** "Turn on the product page's 3D view in the photo frame with R3F 8 (lazy, SSR-guarded import), read the ProductModels row on the server, tint parts by the selected color's preset, and fall back to photos with a reason; retry after failures."
