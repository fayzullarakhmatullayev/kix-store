# 04 · Wix Members: real sign in, create account, verification, forgot password, account

Status: done

<!-- review → approved → done, or dropped. Only the user approves. -->

**Request:** "Help me build a Wix Headless site. If you don't have the Wix plugin, install it first. The fetch and follow the instructions exactly: https://wix.com/headless/skill.md. Start with Wix Members for the sign in and create account pages we built, with email and password, Google, email verification and forgot password, plus an account menu in the header and simple account page using our UI system components."

## Goal

A shopper can create a Kix account and sign in with email and password or Google on our existing `/sign-in` and `/create-account` pages. They can verify their email with a code, reset a forgotten password through Wix's emailed link, see an account menu in the header (sign in for visitors; name, Account and Sign out for members), and open `/account` to see and edit their profile. It runs on Wix Members through the `wix-headless-kit` members vertical and is released to the live site.

## Out of scope

- reCAPTCHA. Your choice: you turn it off in the dashboard. Until then, signup shows Wix's message "This site requires a CAPTCHA to sign up."
- Facebook login, member-only content beyond `/account`, orders on the account page, profile photo upload, and changing the email.
- Any content seeding. The only site change is installing the Members Area app (approved).

## Decisions

- **Plugin:** the Wix plugin's skills are installed. Its MCP needs authorization this session can't give, so the route is **cli**: the kit's `context.mjs` reports `publisher: cli` and the folder shape `wix-project`.
- **Kit path for this shape:** iterate, never scaffold, `init` or reseed. That's `deploy.mjs members --stack astro`, then one `install.mjs`, then edits and a release.
  - Deploy is fill-only: it writes only missing files and adds missing dependencies. `@wix/astro` stays 2.75.5 and Astro stays 5.
  - The members code needs only `@wix/members`, `@wix/sdk` and React, and posts to the `/api/auth/*` routes 2.75.5 already serves (`login`, `signup`, `verify-email`, `logout`, `callback`). So no Astro 7 upgrade.
- **Our pages stay the UI.** The kit's `LoginForm`, `MemberMenu` and `AccountView` React components use theme tokens we don't define. We drive the kit's framework-free **`member-store.ts`** (session state, `login`, `register`, `verifyEmail`, `logout`, `refreshMember`) from our existing form script and new Astro components.
  - Unused kit components stay on disk, so a re-deploy doesn't re-add them.
  - The kit's `/login` page becomes a redirect to `/sign-in` that keeps `returnTo`, so kit links keep working.
  - The kit's `/account` is replaced by ours.
  - `SiteLayout.astro` stays unused.
- **Sign in:** `login(email, password, { returnTo })`. `returnTo` comes from `?returnTo=`, same-site paths only, defaulting to `/account`. The results map to UI as follows:
  - `SUCCESS`: the store navigates through Wix and `/api/auth/callback`; the button keeps loading.
  - `FAILURE`: an error alert with the kit's message for the code (for example `invalidCredentials`, `resetPassword` → a link to reset).
  - `EMAIL_VERIFICATION_REQUIRED`: the verification step.
  - `OWNER_APPROVAL_REQUIRED`: an info alert ("Your account is waiting for approval").
- **Create account:** Wix signup takes only email and password (`PROFILE_ON_SIGNUP` is false on managed Astro). First and last name go to `sessionStorage` (`kix.pendingName`) before `register(email, password, undefined, { returnTo: '/account' })`. The account page saves them once, through the name endpoint, then clears them.
- **Email verification:** whether a signup asks for a code is the site's dashboard policy (you turn on email verification). When Wix returns `EMAIL_VERIFICATION_REQUIRED`, the card swaps to a code step: "We sent a code to {email}", a 6-digit code `Input` with one-time-code autocomplete, a Verify button, and "Use a different email". It calls `verifyEmail(code)`.
- **Google:** "Continue with Google" becomes a link to `/api/auth/login?idp=google&returnToUrl=<returnTo>`, the kit's documented social path, showing its loading state on click. The provider must be enabled in the dashboard (your step).
- **Forgot password:** neither `@wix/astro` 2.75.5 nor 3.1.3 ships the playbook's `/api/auth/reset-password` route; I checked both packages. So, per AGENTS.md:
  - New page `/forgot-password`: same AuthLayout, card "Reset password", email field, "Send reset link".
  - New data-layer function `src/wix/members/recovery.ts` → `sendPasswordReset(email)`. It calls `recovery.sendRecoveryEmail(email, { redirect: { url: <origin>/sign-in, clientId: WIX_CLIENT_ID } })` from `@wix/identity`, as documented in wix-docs (Recovery › Send Recovery Email, `POST /_api/iam/recovery/v1/send-email`).
  - The confirmation never reveals whether an account exists: "If an account exists for that email, we've sent a reset link."
  - The docs don't state whether a visitor may call it. If the visitor call is refused, the fallback is a narrow endpoint `src/pages/api/account/recover.ts`. It validates the email format, fixes the redirect server-side, and elevates only `sendRecoveryEmail`. I'll report which one ran.
  - Wix shows its reset page on the **published** site (dashboard › Design Site › Publish: your step).
- **Saving names:** Update Member needs the *Manage Members* scope (wix-docs › Members › Update Member, SDK `members.updateMember(_id, member)`), so it gets a narrow endpoint, `src/pages/api/account/name.ts`, following the kit's shipped media-upload endpoint:
  1. Read the caller with `members.getCurrentMember()`; anyone who isn't a member gets 401 before anything is elevated.
  2. Validate `firstName` and `lastName` (strings, trimmed, 1–50 characters).
  3. Elevate only `members.updateMember(<caller's own _id>, { contact: { firstName, lastName } })`.

  The browser can't choose whose record changes.
- **Account menu (header):** the `SiteHeader` account icon becomes an `AccountMenu` component driven by `member-store`.
  - Visitor: the person icon, linking to `/sign-in`.
  - While the first session read settles: the same icon with no flash. The kit's `loggedInHint()` cookie hint picks the likely state.
  - Member: a round initial avatar (or photo), as a button that opens a menu card: name and email, then "Account" → `/account` and "Sign out". It closes on Esc and on clicks outside, and the keyboard moves through it. Phones get the same, plus the links in the menu dialog.
- **Account page `/account`:** header bar plus a narrow column (max 40rem), "Account" (H1).
  - While loading: a skeleton card.
  - Visitor: an info card, "Sign in to see your account", with a Sign in button → `/sign-in?returnTo=/account`.
  - Member:
    - A profile card: initial or photo, display name, email, "Member since {Month YYYY}".
    - A "Your name" form (first and last name, Save, with loading, success and error states).
    - A Sign out button (secondary) that returns to `/`.
  - A member whose profile can't be read (`member === null`): the kit's honest line, "Profile details unavailable."
- **New dependencies (approved):** `@wix/members` ^1.0.511 (added by the kit's deploy) and `@wix/identity` ^1.0.281.
- **Members Area app (approved):** the kit's `seed-members.mjs`, which installs only that app.
- **Release (approved):** `wix release --version-type minor` after the checks.
- Pages with per-member content render it in the browser, so the HTML is the same for everyone and no `Cache-Control` change is needed.

## Context

- Skills loaded: `wix-headless-kit` (SKILL.md: the run, the shape table, step 5 release), `wix-headless-templates/members/INSTRUCTIONS.md` and `seed/SEED.md`, `shared/CUSTOM_OPERATIONS.md`, `wix-docs`.
- `context.mjs`: shape `wix-project`, publisher `cli`, deploy and content site `a18933c8-…`, app `b519a291-…`.
- Docs read: Send Recovery Email (`/_api/iam/recovery/v1/send-email`; `email`, `redirect.url`, `redirect.clientId`; requires the published site), Update Member (`PATCH /members/v1/members/{id}`, scope Manage Members, SDK `members.updateMember(_id, member)` with `contact.firstName` and `contact.lastName`).
- Source read: `@wix/astro` 2.75.5 auth routes and their JSON negotiation (`Accept: application/json` → JSON results), and the kit's `auth-core.ts` error mapping.
- **Signup probe** (AGENTS.md): JSON POST to local `/api/auth/signup` → `422 {"errorCode":"missingCaptchaToken"}`. The site requires reCAPTCHA. No member was created.
- Builds on plan 03 (the auth UI: `auth-form.ts`, AuthLayout, AuthCard, Input, Alert, GoogleButton).

## Approach

```
browser (our Astro pages + vanilla scripts)
  └─ src/wix/members/member-store.ts  (kit, framework-free session store)
       └─ src/wix/members/auth.ts → POST /api/auth/{login,signup,verify-email,logout}  (@wix/astro)
  └─ src/wix/members/recovery.ts → @wix/identity recovery.sendRecoveryEmail          (new, visitor call)
  └─ fetch /api/account/name → getCurrentMember() check → auth.elevate(updateMember)  (new endpoint)
```

- New primitives (our UI system): `AccountMenu.astro` (+ `src/scripts/account-menu.ts`), `Avatar.astro` (photo or initial, 32px and 64px), `Skeleton.astro`.
- New pages: `/forgot-password`, `/account`, `/login` (redirect).
- `auth-form.ts`: `pretendSubmit` becomes the real store calls; it gains the verification step and the honest result states.
- New tokens: none expected. The avatar and skeleton use `--color-surface`, `--color-ink`, `--radius-pill`. Anything missing gets listed and asked about.

## Steps

- [x] 1. `deploy.mjs members --stack astro`, add `@wix/identity`, run one `install.mjs`. (check: list of written files; `package.json` diff shows only the 2 deps; `npm run check`)
- [x] 2. Install the Members Area app: `seed-members.mjs`. (check: its result JSON)
- [x] 3. Reconcile kit files: `/login` redirects to `/sign-in?returnTo=`; replace the kit's `/account`. (check: `npm run check`, `npm run build`; `/design-system` and `/` pixel-identical)
- [x] 4. Real sign in and create account: wire the store, add the verification step, the Google link and `returnTo`. (check, on localhost: wrong credentials → FAILURE message; signup → the CAPTCHA message while reCAPTCHA is on; Google link → 302 to Wix; no console errors)
- [x] 5. Forgot password: page and `recovery.ts`, with the endpoint as fallback only if needed. (check: a reset request for a throwaway address → 200 or a documented error; confirmation text shown)
- [x] 6. `AccountMenu`, `/account`, `/api/account/name`. (check: visitor states at 1440 and 390; the endpoint answers 401 to a visitor and 400 to bad input)
- [x] 7. Screenshots at 1440/390, `npm run check`, `npm run build`, then release and check the live URL. (check: live `/sign-in`, `/account` and the header menu return 200 and render)

## Files

- Create:
  - via the kit's deploy: `src/wix/**`, `src/hooks/members/**`, `src/components/members/**`, `src/layouts/SiteLayout.astro`, `src/pages/{login,account}.astro` (then reconciled).
  - ours: `src/wix/members/recovery.ts`, `src/pages/api/account/name.ts`, `src/pages/forgot-password.astro`, `src/components/ui/{AccountMenu,Avatar,Skeleton}.astro`, `src/scripts/account-menu.ts`, `src/scripts/account-page.ts`.
- Change: `package.json`, `package-lock.json`, `src/scripts/auth-form.ts`, `src/pages/{sign-in,create-account,account,login}.astro`, `src/components/ui/{SiteHeader,GoogleButton}.astro`, `src/styles/global.css`, `prompts/README.md`.

## Acceptance criteria

- WHEN a visitor signs in with a wrong password THE SITE SHALL show Wix's failure message in the card and keep the email.
- WHEN sign in succeeds THE SITE SHALL return the member to `returnTo` (default `/account`), signed in, with their initial in the header.
- WHEN Wix asks for email verification THE card SHALL show the code step, and a correct code SHALL sign the member in.
- WHEN a member signs up with a first and last name THE account page SHALL show that name after the first sign-in.
- WHEN a visitor requests a password reset THE SITE SHALL send Wix's recovery email and show the same confirmation whether or not the account exists.
- WHEN a visitor opens `/account` THE SITE SHALL show the sign-in prompt, never a flash of member data. A member SHALL see their profile and be able to edit their name and sign out.
- WHEN anyone who isn't a member calls `/api/account/name` THE SITE SHALL answer 401 without any elevated call.

## Verification

- Kit script outputs (deploy, install, seed).
- `npm run check` and `npm run build` output.
- Localhost flow script (failure, CAPTCHA message, Google redirect, recovery, visitor account states, endpoint 401/400) at 1440 and 390, with screenshots.
- `wix release` output, plus the live URL's checks.
- A member's full round trip (signup, verification email, Google, reset email) needs a real inbox and the dashboard settings, so it's listed under **You need to**, with exact steps.

## Risks and open questions

- **reCAPTCHA is on:** account creation fails until you turn it off.
- **Google:** the provider must be enabled in the dashboard, or Wix shows an error page.
- **Password reset:** the reset page appears only once the site is published from the dashboard.
- Whether a visitor may call Send Recovery Email isn't documented; the fallback endpoint is defined above.
- The kit's playbook names a reset route that doesn't exist in any `@wix/astro` release. I'll offer to report this to Wix as feedback (the kit asks for that).
- No cost beyond the free Members Area app.

## Result

Released (minor, "Wix Members: sign in, create account, Google, verification, reset, account (plan 04)") to https://headless-wcvksftfojm-fayzullarakhmatull-1412.wix-site-host.com.

Live checks:
- `/`, `/sign-in`, `/create-account`, `/forgot-password` and `/account` return 200; `/login?returnTo=/account` redirects (302) to `/sign-in?returnTo=%2Faccount`.
- A wrong password shows Wix's "Wrong email or password." and keeps the email.
- Signup shows "This site requires a CAPTCHA to sign up." while reCAPTCHA is on.
- Google redirects (302) to Wix's OAuth authorize page on the site.
- Forgot password shows the same confirmation for an unknown email.
- `/account` shows the visitor prompt at 1440 and 390 with no member flash.
- `/api/account/name` answers 401 to a visitor.

Member rendering (profile card, pending-name save, the header menu's keyboard, name edit) was tested on localhost with stubbed browser responses only. A real member round trip needs the dashboard settings below and a real inbox.

How it differed from the plan:
- **No-JS form posts:** the forms no longer fall back to Wix's routes. `@wix/astro` 2.75.5 answers 400 `INVALID_REQUEST` to a form-encoded post that carries `failureUrl` (JSON with `failureUrl` → 303, form without it → 422), so without JavaScript the forms post to their own page, which ignores the fields and asks for JavaScript. Before this fix, a script that failed to load let the browser fall back to a GET with the password in the URL (it happened once in dev, when Vite answered `504 Outdated Optimize Dep` for `@wix/members`).
- **`optimizeDeps.include`** now also lists `@wix/sdk`, `@wix/members` and `@wix/identity`. The `/design-system` twins island broke again on the long-running dev server, from a stale pre-bundle cache after several config edits. It works after a clean restart (`node_modules/.vite` cleared): cold, and after the auth pages load the Wix packages.
- **Forgot password** needed no endpoint. Send Recovery Email accepts the visitor call. Wix answers 404 "Identity not found" (`-19999`) for an unknown email, which `recovery.ts` treats as sent so the page never reveals which emails have accounts.
- **New primitives:** `Card`, `Avatar`, `Skeleton`, `AccountMenu`, `VerifyCodeForm`. New tokens: `--size-avatar-sm/lg`, `--size-menu`, `--duration-pulse`.
- **`/api/account/name`** also rejects cross-site and non-JSON requests, because the project sets `checkOrigin: false` and the Wix session cookie is `SameSite=None`.
- **"Remember me"** stays UI only: Wix's session cookie decides how long a member stays signed in.

Kit issues found (offered as feedback to Wix):
1. The members playbook names `/api/auth/reset-password`, which no `@wix/astro` release ships (2.75.5 and 3.1.3 checked).
2. `install/templates.mjs` exits 0 and prints nothing when the sibling templates folder exists.
3. `@wix/astro` 2.75.5's auth routes reject form posts with `failureUrl`.
4. The shipped members code has no reCAPTCHA path, and new sites have reCAPTCHA on.

Lessons:
- Probe signup with `Accept: application/json` (without it the route treats curl as a form post).
- Restart the dev server with `node_modules/.vite` cleared after adding packages that islands or page scripts import.
- Give every auth form `method="post"` and an action that can't leak credentials.
- Never show recovery errors that reveal whether an account exists.

One-pass prompt: "Build plan 04: kit members deploy + Members Area app; drive member-store from our pages; recovery via @wix/identity treating identity-not-found as sent; name via a same-origin, caller-checked elevated endpoint; forms POST to themselves without JS."
