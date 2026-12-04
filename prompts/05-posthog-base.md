# 05 · PostHog base setup

Status: approved

**Request:** "Read .posthog/wizard-spellbook-F5TZox/README.md and complete the task described in the Wizard's spell books. Inspect what has already been done before making changes." (The spell book's task: "Set up PostHog SDK integration", framework Astro, docs https://posthog.com/docs/libraries/astro.)

## Goal

Every Kix page loads PostHog once, records pageviews, and sends a small typed set of account events through one `track()` wrapper. A signed-in member is identified by their Wix member id (never email or name) and the identity is reset on sign out, so the owner can see visitors, funnels and members in PostHog. Nothing the shopper typed and no personal data leaves the browser.

## Out of scope

- Session replay, feature flags, experiments (server-picked variants + bootstrap), surveys, error tracking: later plans.
- Reverse proxy (PostHog's managed proxy or a Wix route): later, once ad-blocker loss is measured.
- PostHog server-side SDK (`posthog-node`) and the PostHog personal/server key: not needed yet.
- Dashboards and insights.

## Decisions

- Region **US Cloud** (user): `api_host` `https://us.i.posthog.com`, `ui_host` `https://us.posthog.com`.
- Loader **npm `posthog-js`**, pinned `1.457.6` (user; current latest): typed API for `track()`, bundled by Vite, no CDN loader snippet.
- Scope **base setup** (user): init, pageviews, typed event catalog, identify/reset.
- Token from the **PostHog MCP** (user authorizes it). The project token (`phc_…`) is public by design; it is still kept out of source: declared with `envField` as `PUBLIC_POSTHOG_KEY` (client, public) and set with `wix env set`, plus `.env.local` for dev. `PUBLIC_POSTHOG_HOST` optional, default `https://us.i.posthog.com`.
- `defaults: '2026-08-30'` (newest snapshot in the docs today); confirm it exists in the installed package's types before pinning. It already makes `capture_pageview` `'history_change'`.
- `person_profiles: 'identified_only'`: anonymous visitors cost no person profiles.
- `disable_session_recording: true` until the replay plan, so a project-level toggle can't start recording early.
- Autocapture stays on (clicks and pageleave; it never records input values). Elements that show member data (`[data-member-name]`, `[data-member-email]`, avatar initials) get `ph-no-capture`, so their text never rides along on an autocaptured click.
- Privacy in `before_send`: drop query string and hash from `$referrer` and `$initial_referrer` (personal-data masking skips them, per AGENTS.md), and from `$current_url` / `$pathname`-bearing props on auth pages so `returnTo` values and codes never ship. Also set `mask_personal_data_properties: true` if the installed source has it (the docs page doesn't list it; trust the source).
- Identify with `member.id` only, no person properties. Subscribe to the kit's member store (`subscribeMember`); the header menu already subscribes on every page, so this adds no extra member fetch. On a loaded logged-out state where PostHog still holds an identified user (`$user_state === 'identified'`, checked in source), call `reset()`. Sign-out buttons call `resetAnalytics()` before `logout()`.
- Missing key → `track()` and identify are silent no-ops; every PostHog call is wrapped in try/catch, so analytics never blocks the UI.
- Dev also sends events (needed for verification; `$host` tells them apart). Optional later: a separate dev project.

## Context

- Repo had no PostHog code, package, env var or `analytics.ts`; only `.posthog/wizard-spellbook-F5TZox/README.md` (wizard hand-off, no skills downloaded).
- Versions: astro 5.18.2, @wix/astro 2.75.5, posthog-js latest 1.457.6, Node 26.13.1.
- Docs read: https://posthog.com/docs/libraries/astro, https://posthog.com/docs/libraries/js, https://posthog.com/docs/libraries/js/config, https://posthog.com/docs/libraries/js/usage (`before_send`, `identify`/`reset`, `defaults` snapshots, US/EU hosts, view-transition double-init guard — we use no `<ClientRouter>`, but `init` is still guarded).
- Code read: `src/layouts/Layout.astro` (used by every page), `src/wix/members/member-store.ts`, `src/scripts/auth-form.ts`, `account-menu.ts`, `account-page.ts`, `forgot-form.ts`, `astro.config.mjs`.
- PostHog plugin skills aren't installed locally; PostHog MCP used to read the project token and verify events.

## Approach

- `src/scripts/analytics.ts`: `initAnalytics()` (once, browser only), `track<E extends EventName>(name, props: EventProps[E])`, `resetAnalytics()`, and the member-store identify listener. Reads `PUBLIC_POSTHOG_KEY` / `PUBLIC_POSTHOG_HOST` from `astro:env/client`.
- Event catalog (typed map in the same file):
  - `signed_in` `{ method: 'email' | 'google' }`
  - `signed_up` `{ method: 'email' | 'google' }`
  - `email_verified` `{}`
  - `signed_out` `{ from: 'menu' | 'account' }`
  - `password_reset_requested` `{}`
  Events fired right before a navigation use `transport: 'sendBeacon'` (check the option in source) so they survive the unload.
- `src/components/Analytics.astro`: a bundled `<script>` that imports and calls `initAnalytics()`; placed in `Layout.astro`'s `<head>` (and the kit's `SiteLayout.astro` if any page uses it).
- `astro.config.mjs`: `env.schema` with the two `envField`s; add `posthog-js` to `vite.optimizeDeps.include`.
- No new tokens, no new UI, no server code, no backend sub-requests.

## Steps

- [ ] 1. Authorize PostHog MCP; read the US project's token; put it in `.env.local` and `wix env set` (check: `npm run wix env pull` shows the key).
- [x] 2. `npm install posthog-js@1.457.6 --save-exact`; confirm `defaults` value, `mask_personal_data_properties`, `before_send`, `transport` and `$user_state` in the installed source (check: `npm ls posthog-js`).
- [x] 3. `envField`s + optimizeDeps in `astro.config.mjs` (check: `npm run check`).
- [ ] 4. `analytics.ts` + `Analytics.astro` in `Layout.astro` (check: dev page sends `$pageview` to `us.i.posthog.com`, one init only).
- [ ] 5. Wire catalog events in `auth-form.ts`, `forgot-form.ts`, `account-menu.ts`, `account-page.ts`; identify/reset listener; `ph-no-capture` on member-data elements (check: sign in → `signed_in` + identified person with member id only; sign out → `signed_out` then new anonymous id).
- [ ] 6. `npm run check`, `npm run build`; grep `dist/` for the Wix client secret (must be absent).

## Files

- Create: `src/scripts/analytics.ts`, `src/components/Analytics.astro`.
- Change: `package.json`, `package-lock.json`, `astro.config.mjs`, `src/layouts/Layout.astro`, `src/scripts/auth-form.ts`, `src/scripts/forgot-form.ts`, `src/scripts/account-menu.ts`, `src/scripts/account-page.ts`, member-data markup in the account page/menu components, `.env.local` (git-ignored).

## Acceptance criteria

- WHEN any page loads THE SITE SHALL initialize PostHog once and send one `$pageview`.
- WHEN a member signs in, signs up, verifies email, signs out or requests a reset THE SITE SHALL send the matching catalog event with only the catalog's properties.
- WHEN a member is signed in THE SITE SHALL identify them by Wix member id with no email, name or other person properties.
- WHEN a member signs out THE SITE SHALL reset the PostHog identity.
- WHEN `PUBLIC_POSTHOG_KEY` is missing or PostHog is blocked THE SITE SHALL work exactly as before, with no console errors from our code.
- THE SITE SHALL never send query strings or hashes in `$referrer` / `$initial_referrer`, nor typed text.

## Verification

- `npm run check`, `npm run build` output.
- Dev on port 4321: network requests to `us.i.posthog.com` on `/` and `/sign-in`; payload inspected for `$referrer` without query and no email.
- PostHog MCP query: last events (`$pageview`, `signed_in`, `signed_out`) and the identified person's properties (member id, no email).
- Block `us.i.posthog.com` in devtools: pages still work.
- `grep` of `dist/` for the Wix client secret: no match.

## Risks and open questions

- Ad blockers drop some events until a reverse proxy exists.
- `$user_state` and `transport` are read from posthog-js source, not documented APIs; if missing, fall back to always `reset()` on a logged-out load only after a prior identify stored in `localStorage`.
- The live site gets analytics only after a release (asks first). No money or Wix AI credits spent; PostHog free tier.

## Result

Filled at close-out.
