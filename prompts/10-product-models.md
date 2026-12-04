# 10 · 3D models in Wix Media and the ProductModels collection

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "The Kix catalog in the .seed folder has an optimized 3D model and color data for every product. Upload each model to Wix Media and save it in a ProductModel CMS collection with its product, its parts and its color presetsm following the catalog's README and using the wix manage skill. Load the first model from its Wix link in a browser before doing the rest."

## Goal

Each of the 12 Kix products has its 3D model in Wix Media and one row in a `ProductModels` CMS collection. The row holds:

- the product;
- the model's Wix URL;
- which mesh belongs to which color zone;
- one color preset per product color, keyed by the live color `choiceId`.

A later viewer plan can then load any product's model and color it from one CMS read. No page changes in this plan.

## Out of scope

- **The 3D viewer:** the React Three Fiber island, the lazy loading and the photo fallback. That gets its own plan, which adds `three` and R3F as dependencies.
- **Model processing:** the catalog's models are already optimized (all under 5 MB, neutral shading baked in, no Draco). The shrink-and-bake script AGENTS.md describes is for new raw models, and stays a later plan.
- **Saved designs** (member-owned CMS data).
- **Deleting local copies:** nothing in `public/` changes.

## Decisions

### Your decisions

- **Where the GLBs come from:** I copy the 12 `model.glb` files once from `kix-assets/kix-catalog/products/<slug>/` into `.seed/kix-catalog/products/<slug>/`, as was done for the photos. Nothing else ever reads `kix-assets`.
- **Collection ID:** `ProductModels`, the README's name.
- **Row key:** both. The row `_id` is the Wix product ID, so the viewer fetches a row with one get. A `productId` text field holds the same ID, so the dashboard shows it and queries can filter on it.

### Defaults I picked

- **The first model** is Circuit Trainer (`kix-circuit-trainer`, 1.77 MB, the first slug alphabetically).
- **Upload method:** the two-step upload from the wix-manage Media recipe, since the files aren't at a URL:
  - `POST /site-media/v1/files/generate-upload-url` with `mimeType: model/gltf-binary`;
  - `PUT` of the raw bytes.

  Each file is 1.8 to 4.8 MB, under the recipe's 10 MB limit for a single upload.
- **Media names:** `<slug>.glb` in a new Media folder, "Kix 3D models", so the owner finds them together.
- **Re-runs are safe:**
  - The script keeps `.seed/models-result.json` (slug → media id and URL) and skips slugs already uploaded.
  - Rows are written with Bulk Save (upsert) on `_id`, so a re-run updates rather than duplicates.
- **Collection fields:**

  | Key | Type | Value |
  | --- | --- | --- |
  | `title` | TEXT | the product slug (the dashboard's display field) |
  | `productId` | TEXT, required | the Wix product ID (also the row `_id`) |
  | `modelUrl` | URL | the Wix Media URL |
  | `madeFromColor` | TEXT | the colorway's `choiceId` the model was made from (AGENTS.md: record it) |
  | `rotateYDegrees` | NUMBER | the turn the viewer applies so the shoe faces forward |
  | `parts` | ARRAY | `[{ node, zone }]`, `node` = the mesh name (`tripo_part_N`), as in the README |
  | `presets` | ARRAY | `[{ choiceId, zones: { upper: "#…", … } }]`, one per color, as in the README |

  The mesh `label` and the color name are left out. They're readable in the specs file, and a name in Wix could drift from Stores.
- **Permissions:** read `ANYONE` (the shopper's browser reads it); insert, update and remove `ADMIN`.
- **The committed spec:** AGENTS.md says per-product zones and presets are committed. The script writes `models/specs/<slug>.json` (parts with labels, zones, presets by color name, `madeFromColor`, `rotateYDegrees`) from each `product.json`, and those 12 small files are committed. The GLBs never are.
- **The browser check:** a scratch page, not part of the site, served from `http://localhost:4321`'s sibling port. It:
  - fetches the Wix URL from the browser;
  - reads the GLB header and the mesh names;
  - renders the model with three.js from a CDN, in the scratch page only (the site still loads nothing from CDNs), and takes a screenshot.

  It runs before any other upload. I also check the `Access-Control-Allow-Origin` header for the live site's origin, since the viewer will fetch cross-origin.

## Context

- Skills loaded: wix-manage. Recipes read:
  - `media/upload-media-to-wix.md`;
  - `cms/cms-schema-management.md` (create collection, field types, permissions);
  - `cms/cms-data-items-crud.md` (Bulk Save).
- `.seed/kix-catalog/README.md`: setup step 5 (the `ProductModels` row shape) and Known limits:
  - Only Circuit Trainer, Court 1 Retro and Meridian Premium have laces.
  - Nightshift High has upper and sole only.
  - Black / Crimson, Graphite / Volt and Grape / Teal show without their accent in 3D.
- All 12 `product.json` files hold `model` (`parts`, `zones`, `colorPresets` for both colors, `madeFromColor`, `rotateYDegrees`, `matchesLocal: true`).
- Probed read-only:
  - The site has no native CMS collections (no `ProductModels` yet).
  - The 12 live products, with IDs and color `choiceId`s, match the catalog's color names one to one.
- Auth: `makeCtx()` from the kit's seed (`.claude/skills/wix-headless-templates/storefront/seed/seed-storefront.mjs`), as `.seed/kix-followups.mjs` uses it.

## Approach

- **`.seed/kix-models.mjs`**, run from the project root:
  - `node .seed/kix-models.mjs specs` writes `models/specs/<slug>.json`.
  - `node .seed/kix-models.mjs upload <slug…>` uploads the named models, or all of them when no slug is given.
  - `node .seed/kix-models.mjs rows` creates the collection if it's missing and bulk-saves the 12 rows.

  It maps color names to live `choiceId`s by querying Stores products. Any name that doesn't match stops the run, with the name.
- Everything runs on this machine with the owner's CLI token, in a seed script. Nothing runs on the site's server, and the site's code doesn't change.

## Steps

- [x] 1. Copy the 12 GLBs into `.seed/kix-catalog/products/<slug>/model.glb`. Check: each file's byte count equals `product.json`'s `model.bytes`.
- [x] 2. `specs`: write `models/specs/*.json`. Check: 12 files; each preset's color exists in the product's options.
- [x] 3. Upload Circuit Trainer only. Check: the response has a Media id and URL, and `get-file-by-id` reaches `READY`.
- [x] 4. **The browser check** on Circuit Trainer's Wix URL:
  - status 200;
  - the GLB magic `glTF`;
  - the 9 `tripo_part_*` meshes;
  - a rendered screenshot;
  - the CORS header.

  Check: the screenshot and the console output. If Wix rejects or rewrites the GLB, or blocks it cross-origin, I stop and ask.
- [x] 5. Upload the other 11. Check: 12 READY files, and each Wix file's size equals its local size.
- [x] 6. `rows`: create `ProductModels` and save the 12 rows. Check: a query returns 12 rows, each with 2 presets whose `choiceId`s are the product's, and parts matching the specs.
- [x] 7. `npm run check` and `npm run build` (unchanged code, as a guard). Commit the plan and `models/specs/`. Check: the outputs.

## Files

- Create:
  - `.seed/kix-models.mjs` (git-ignored);
  - `models/specs/<slug>.json` ×12 (committed);
  - `.seed/models-result.json` (git-ignored).
- Copy: the 12 `model.glb` into `.seed/kix-catalog/products/<slug>/` (git-ignored).
- Change: `prompts/README.md`.

## Acceptance criteria

- WHEN the script finishes, THE SITE SHALL have 12 `.glb` files in Wix Media, each the same size as its local copy.
- WHEN anyone reads `ProductModels` without signing in, THE COLLECTION SHALL return one row per product, keyed by product ID, with `modelUrl`, `parts`, `presets`, `madeFromColor` and `rotateYDegrees`.
- WHEN a browser fetches a row's `modelUrl` from another origin, THE FILE SHALL load as a valid GLB with its named parts.
- THE SCRIPT SHALL NOT duplicate files or rows when it's run again.

## Verification

- The upload output: 12 Media ids and URLs, with sizes.
- The browser check: the screenshot of Circuit Trainer rendered from its Wix URL, the mesh list and the response headers.
- A `ProductModels` query, summarized per row: slug, part count, zones and preset `choiceId`s.
- The dashboard link to the collection (from the wix-manage CMS navigation recipe).
- `npm run check` and `npm run build` output.

## Risks and open questions

- **Wix Media and GLB:** the recipe covers images and documents. If Wix refuses `model/gltf-binary`, or serves it with a different type or without CORS, step 4 catches it, and I'll ask before trying another way (for example `application/octet-stream`).
- **No Wix AI credits, no money, no new project dependency.** Three.js from a CDN is used only in the scratch check page.
- **Schema:** the collection is new and empty. Changing it later, once it holds rows, means asking first (AGENTS.md).

## Result

**Shipped:**

- 12 GLBs are in Wix Media, folder "Kix 3D models".
  - Wix stores them as `mediaType: MODEL3D` at `https://static.wixstatic.com/3d/<id>.glb`.
  - They're served as `model/gltf-binary` with `Access-Control-Allow-Origin: *` and a 180-day immutable cache.
  - Each Wix file is the same size as its local copy.
- `ProductModels` has 12 rows, keyed by product ID, with anyone allowed to read. A visitor-token query returns all 12, and each row matches its spec and live `choiceId`s.
- The committed specs are in `models/specs/`.
- Re-running `upload` and `rows` creates no duplicates (still 12 files and 12 rows).
- Dashboard: https://manage.wix.com/dashboard/a18933c8-cf53-4681-8c5c-181e1f394116/wix-cms/data/ProductModels

**Differed from the plan:**

- The models need three's **meshopt decoder**. They declare `EXT_meshopt_compression`, `EXT_texture_webp` and `KHR_mesh_quantization` as required. The README's "no Draco" is true, but GLTFLoader still fails without `setMeshoptDecoder`.
  - `MeshoptDecoder` ships inside the `three` package (`three/examples/jsm/libs/meshopt_decoder.module.js`), so the viewer loads nothing from a CDN.
  - The browser check rendered Circuit Trainer once the decoder was set, from both a localhost origin and the live origin.
- No folder call was needed: `generate-upload-url`'s `filePath` creates the folder.

**Lessons:**

- Wix Media accepts GLB directly as a 3D model type, so no workaround is needed.
- Check a model's `extensionsRequired` before choosing loaders.

**One-pass prompt:** "Copy the catalog's 12 model.glb files from kix-assets into .seed, upload them to Wix Media, and save them in a public-read ProductModels collection keyed by product ID (also as a productId field), with parts and presets by choiceId; browser-check the first one before the rest."
