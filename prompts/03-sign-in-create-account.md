# 03 · Sign in and create account (UI only)

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Build the sign in and create account pages from the two attached designs using our design system." Then: "Include field validation, loading and error states, the password visibility toggle and the Continue with Google button, and make both pages work in phones. Do not connect real sign in yet." (designs copied to `prompts/designs/sign-in.png` and `prompts/designs/create-account.png`, 1448×1086 each)

## Goal

A shopper can open `/sign-in` and `/create-account` and use forms that look like the designs at desktop and phone widths. They get inline validation, a loading state, an honest "not connected yet" error alert, a password show/hide toggle and a Continue with Google button. Nothing is sent to Wix. Wiring the forms to `@wix/astro`'s `/api/auth/*` routes is a later plan; the forms already post the field names those routes expect (`email`, `password`).

## Out of scope

- Real sign-in and sign-up, the Google OAuth redirect, the email-verification step, password reset, and saving names with `updateMember`.
- The `/account` page, the Terms, Privacy and forgot-password pages (their links return 404 until built), and a release (not requested).

## Decisions

- **Submit (user):** a valid submit shows the button's loading state (spinner, `aria-busy`, disabled) for about 900ms. Then an error alert above the form says "Sign-in isn't connected yet. Nothing was sent." ("Account creation isn't connected yet…" on create account). Continue with Google does the same with its own spinner. No request leaves the page.
- **Photos (user):** catalog photos on a backdrop that matches them, as in the home hero.
  - Sign in: *Kix Court 1 Retro*, Team Red / White.
  - Create account: *Kix Strap High LX*, Burgundy / Sail, and *Kix Court 1 Retro*, Black / Sail, overlapping like the design's two shoes.
  - Source PNGs are copied to `.seed/kix-catalog`, with WebP versions in `public/mock/auth/`.
- **Switch links (user):** under each card, "New to Kix? Create account" and "Already a member? Sign in" (14px, underlined link). The header's account icon goes to `/sign-in` on every page.
- **Copy:** the design text as written, all Kix-neutral.
  - Sign in headline "Sneakers move culture forward", subtext "Same passion. / A more personal experience."
  - Create account headline "Join a bigger sneaker culture", subtext "Create an account to track orders, save your favorites, and get early access to new releases."
- **Validation:** client-side, no library.
  - Errors show on blur once a field has been touched, and for every field on submit; the first invalid field gets focus.
  - Each error sits under its field with `aria-invalid` and `aria-describedby`.
  - Rules:
    - Email: required, valid format.
    - Sign-in password: required.
    - First and last name: required, up to 50 characters.
    - Create-account password: at least 8 characters with at least one letter and one number. A hint shows under the field until it's satisfied.
    - Confirm password: must match.
    - Terms checkbox: required.
- **Remember me:** checked by default, as in the design. It's UI only for now.
- **Forgot password?:** a link to `/forgot-password` (404 until a later plan; `@wix/astro` has no reset route, so that plan uses Send Recovery Email).
- **Terms of Service / Privacy Policy:** links to `/terms` and `/privacy` (404 until those pages exist).
- **Google button:** the official multicolor Google "G", which Google's sign-in branding guidelines require (AGENTS.md › Brand). It comes from Google's official sign-in assets (developers.google.com/identity/branding-guidelines) and is saved as `src/assets/brands/google-g.svg`; it isn't redrawn, and simple-icons' version is single color.
- **Header:** `SiteHeader variant="bar"`, the same as home. The sign-in design's thin dividers between nav items aren't in the create-account design, so I'm leaving them out.
- **No footer:** neither design shows one.
- **Scale:** the designs are 1448px wide, but their inputs are 58–62px tall and buttons 67–75px, so per AGENTS.md text and controls stay at design-system sizes (48px). Vertical spacing uses ×0.75 and widths fill 1440. Headlines are Display 56/64, card titles H1 40/48 condensed bold uppercase, field labels Body 16 medium.
- **Phone (390px):**
  - Header as on home.
  - A short visual band on top: headline at H1 40/48 and subtext over the photo backdrop, with the photo shown smaller at the right.
  - Below it, the form card at full width with no outer border and 16px side padding. The first and last name fields stack.
  - Buttons are full width; the switch link sits under the card.

## Context

- Designs: `prompts/designs/sign-in.png`, `prompts/designs/create-account.png`.
  - Measurements: left panel 788px (54%) and 776px wide. Sign-in card x 868–1376 (508 wide) and y 256–918. Create-account card x 853–1385 (532 wide) and y 174–966.
  - Colors: left panel about `#F0E8E0`, right side `#FDFCFB`, card white with a light border and soft shadow, links text-secondary and underlined.
- Read: AGENTS.md (Accounts: `@wix/astro` `/api/auth/*`, no custom callback pages, signup takes only email and password). `@wix/astro` 2.75.5 source:
  - `routes/login.mjs`: GET `?idp=google|facebook&returnToUrl=` redirects to OAuth; POST takes credentials.
  - `credentialsRoutes`: `email`, `password`, `returnToUrl`, optional reCAPTCHA tokens; JSON or form posts.
  - `session`: results are `SUCCESS` 200, `FAILURE` 422 with `errorCode` (`invalidCredentials` …), and `EMAIL_VERIFICATION_REQUIRED`, `OWNER_APPROVAL_REQUIRED` or `*_CAPTCHA_REQUIRED` 403.
  - These shape the later wiring plan; nothing calls them now.
- Builds on plans 01 and 02 (design system, header bar, `Input`, `Button`, `BrandIcon`, promo backdrop technique).

## Approach

**New tokens** (estimated): `--color-auth-side #FDFCFB`, `--color-error #C50000` (reuses the sale-tint text value for error text and borders), `--color-error-tint #FDECEA`, `--shadow-card 0 2px 16px rgb(17 17 17 / 0.04)`, `--duration-spin 800ms`, and `--size-checkbox 1.5rem`.

**Primitives** (`src/components/ui/`):

- `Input` changes:
  - `showLabel` renders the label above the field (Body 16 medium, 8px gap).
  - `error` and `hint` text show below it (14px; error in `--color-error` with the `circle-exclamation` icon).
  - Invalid fields get a `--color-error` border.
  - The password toggle still works.
- New:
  - `Checkbox`: 24px square with a 4px radius; checked is ink fill with a white `check` icon. It takes a label slot, so the label can hold links.
  - `TextLink`: underlined (preflight removes underlines, so this sets them explicitly), text-secondary, ink on hover; `size` small or body.
  - `Divider`: a line with a centered label ("OR", 14px condensed uppercase, text-secondary).
  - `Alert`: `error` and `info` variants, an icon, `role="alert"`, error tint.
  - `AuthLayout`: split page with a visual panel (left) and a form slot (right).
  - `AuthCard`: white, 8px radius, border and shadow, padding 40/40 (est.), title H1.
- `Button` changes:
  - `loading` (spinner via `loader-circle` that spins with `--duration-spin`, label kept for width, `aria-busy`, disabled).
  - An `icon` slot that can hold a brand image, for the Google G.
- `icons.ts` and `react/Icon.tsx`: add `check`, `loader` and `alert`.
- `GoogleButton`: secondary block button with the official G and "Continue with Google".

**Script** (`src/scripts/auth-form.ts`, about 120 lines, no dependencies):

- One controller for `form[data-auth-form]`. It reads the rules from data attributes (`data-rule="email|required|password-strength|match:password|checked"`).
- It handles blur and submit validation, focuses the first invalid field, and runs the fake ~900ms loading state before showing the "not connected" alert.
- It never calls `fetch` and never navigates.

**Pages:** `src/pages/sign-in.astro`, `src/pages/create-account.astro` (`noindex`, white surface). Each page has an `id` on its form and inputs; email and password fields carry the right `autocomplete` values (`email`, `current-password`, `new-password`, `given-name`, `family-name`).

**Layout** (`site.css`, ×0.75 vertical):

- Desktop: two columns, 54fr and 46fr. The panel fills the viewport height minus the header, with a minimum of 640px.
- Panel: headline block 80px from the top and 88px from the left; photo bottom-left and large (as wide as the panel).
- Form side: card centered vertically, width 508px (sign in) and 532px (create account), max 100%.
- Form spacing:
  - 24px between fields.
  - 16px for the remember/forgot row.
  - 24px before the main button, then 20px before the OR divider and 20px after it.
  - 32px from the card to the switch link.

## Steps

- [x] 1. Assets: copy the official Google G into `src/assets/brands/`; copy 3 photos to `.seed`, then convert to WebP in `public/mock/auth/`. (check: files exist; the G SVG matches Google's download byte for byte)
- [x] 2. Tokens and primitive changes: Input label, error and hint; Button loading; 3 icons. (check: `/design-system` pixel-identical; `npm run check`)
- [x] 3. New primitives: Checkbox, TextLink, Divider, Alert, AuthLayout, AuthCard, GoogleButton. (check: `npm run check`)
- [x] 4. `auth-form.ts` validation and fake submit. (check: a script that tests empty submit, bad email, a weak password, a mismatch, unchecked terms, then a valid submit: loading state, alert, 0 network requests, no navigation; and that the toggles work)
- [x] 5. Pages `/sign-in` and `/create-account`; header account icon → `/sign-in` (home included). (check: `npm run check`, `npm run build`)
- [x] 6. Compare at 1440 and 390 with both designs, list the differences, fix, repeat. (check: screenshots, 0 overflow, keyboard pass through each form)

## Files

- Create: `src/pages/{sign-in,create-account}.astro`; `src/components/ui/{Checkbox,TextLink,Divider,Alert,AuthLayout,AuthCard,GoogleButton}.astro`; `src/scripts/auth-form.ts`; `src/assets/brands/google-g.svg`; `public/mock/auth/*.webp`.
- Change: `src/components/ui/{Input,Button,SiteHeader,icons}.*`, `src/components/ui/react/Icon.tsx`, `src/styles/{global,site}.css`, `src/pages/index.astro` (account link), `prompts/README.md`.

## Acceptance criteria

- WHEN a shopper submits an empty form THE SITE SHALL show an error under every required field and focus the first one.
- WHEN a field is fixed THE SITE SHALL clear its error on input.
- WHEN a valid form is submitted THE SITE SHALL show the button's loading state, then the "not connected yet. Nothing was sent." alert, and SHALL send no network request.
- WHEN the eye button is pressed THE password field SHALL toggle between hidden and shown, with its label updated.
- WHEN Continue with Google is pressed THE SITE SHALL show its loading state and then the same alert, without redirecting.
- WHEN opened at 390px THE pages SHALL stack as described with no horizontal scroll.

## Verification

- Output of `npm run check` and `npm run build`.
- Validation script output for both pages at 1440 and 390, including a network-request count of 0.
- Screenshots next to both designs at 1440 and 390, with the difference list.
- A grep for hardcoded values in the new code.

## Risks and open questions

- The Google G must be the official file. If the download fails, I'll stop and ask rather than draw it.
- Validation rules are Kix's own choices. Wix's real password policy and error codes get mapped in the wiring plan.
- Estimated values: card sizes, spacing and the new colors come from the images.
- No cost, and no new dependencies.

## Result

Shipped (not released, as planned): `/sign-in` and `/create-account`, built from design-system components. Every check passed at 1440 and 390:
- inline validation, with focus on the first invalid field;
- the loading state, then the honest "not connected yet. Nothing was sent." alert;
- the password toggles;
- Continue with Google, using the official G;
- a logical keyboard order;
- no navigation and 0 form requests (only the Wix integration's page-load beacons to `frog.wix.com`, which carry no form data).

`/design-system` and `/` are pixel-identical to before.

How it differed from the plan:
- **Dev fix, committed separately:** the `/design-system` React twins island had stopped hydrating in dev (two Reacts) after Vite re-optimized React in separate passes. `vite.optimizeDeps.include` now lists React's entry points (`react`, `react-dom`, `react-dom/client`, `react/jsx-runtime`, `react/jsx-dev-runtime`) as well as `lucide-react`. Production was never affected.
- **Google G:** it comes from Google's official `signin-assets.zip` ("Light / no text / square"). The file is unaltered except that the button-frame paths were removed and the viewBox cropped to the G's own mask area. It's the current gradient G.
- `Input` only gets the new wrapper (label, hint, error) when a page asks for it, so bare fields keep their markup.
- Nav links moved to `src/data/navigation.ts`, and the header's account icon defaults to `/sign-in`.
- **Create-account panel:** the backdrop comes from the second photo (Black / Sail, sand), because the burgundy photo's pink background made the panel pink. The burgundy photo fades out sooner, and phones show only the Black / Sail shoe.
- The main buttons are uppercase and bold inside the auth card, as in the designs.

Remaining differences from the designs (on purpose):
- Catalog studio photos instead of shoes on a pedestal, with a faint halo around the burgundy shoe on desktop.
- No dividers between the header's nav items (only the sign-in design has them).
- Controls at design-system sizes (48px), not the designs' 58–75px.
- Added switch links under each card.

Values estimated from the images: card widths, spacing, photo placement, and the new colors and shadow.

Lessons:
- After any island regression, check `/design-system`'s twins island. Pre-bundle React's entry points, not just the island's packages.
- When a network check must ignore known Wix beacons, filter them by host so that real form requests still count.

One-pass prompt: "Build plan 03's auth pages UI-only; pre-bundle React entry points; Google G from Google's signin-assets.zip with the frame removed; backdrop from the photo whose background matches the design."
