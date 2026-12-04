/**
 * Analytics (plan 05): the one door to PostHog. Pages and scripts call `track()` with an event from
 * the catalog below; nothing else imports posthog-js. Every call is wrapped so analytics never
 * blocks the UI, and with no PUBLIC_POSTHOG_KEY everything here is a silent no-op.
 *
 * Privacy: no personal data, no text the shopper typed. Members are identified by Wix member id
 * only; referrers and auth-page URLs lose their query string and hash in `before_send`.
 */
import posthog, { type CaptureResult } from 'posthog-js';
import { PUBLIC_POSTHOG_HOST, PUBLIC_POSTHOG_KEY } from 'astro:env/client';
import { getMemberState, subscribeMember } from '../wix/members/member-store';

type AuthMethod = 'email' | 'google';

/** The event catalog: every custom event and exactly the properties it may carry. */
export interface EventCatalog {
	signed_in: { method: AuthMethod };
	signed_up: { method: AuthMethod };
	email_verified: Record<string, never>;
	signed_out: { from: 'menu' | 'account' };
	password_reset_requested: Record<string, never>;
}
export type EventName = keyof EventCatalog;

/** Auth events that complete on another page (after the Wix redirect): fired once the member is known. */
type PendingAuth = { [E in 'signed_in' | 'signed_up' | 'email_verified']: { name: E; props: EventCatalog[E] } }[
	'signed_in' | 'signed_up' | 'email_verified'
];

const PENDING_KEY = 'kix.analytics.pendingAuth';
/** Pages whose URLs can carry returnTo values or codes: send them without query or hash. */
const AUTH_PATHS = ['/sign-in', '/create-account', '/forgot-password', '/login', '/account', '/api/auth'];
const URL_PROPS = ['$current_url', '$referrer', '$initial_referrer', '$prev_pageview_pathname'] as const;

let ready = false;

/** Strip query and hash (keep '$direct' and other non-URL values as they are). */
function stripUrl(value: unknown): unknown {
	if (typeof value !== 'string' || !/^https?:\/\//.test(value)) return value;
	try {
		const url = new URL(value);
		return url.origin + url.pathname;
	} catch {
		return value;
	}
}

function isAuthUrl(value: unknown): boolean {
	if (typeof value !== 'string') return false;
	try {
		const { pathname } = new URL(value, window.location.origin);
		return AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
	} catch {
		return false;
	}
}

function beforeSend(event: CaptureResult | null): CaptureResult | null {
	if (!event) return null;
	for (const target of [event.properties, event.$set, event.$set_once]) {
		if (!target) continue;
		for (const key of ['$referrer', '$initial_referrer'] as const) {
			if (key in target) target[key] = stripUrl(target[key]);
		}
		for (const key of URL_PROPS) {
			if (key in target && isAuthUrl(target[key])) target[key] = stripUrl(target[key]);
		}
	}
	return event;
}

function safely(fn: () => void): void {
	if (!ready) return;
	try {
		fn();
	} catch (e) {
		console.warn('analytics call failed', e);
	}
}

/** Send one catalog event. `beacon` for events fired right before the page navigates away. */
export function track<E extends EventName>(name: E, props: EventCatalog[E], options?: { beacon?: boolean }): void {
	safely(() => {
		posthog.capture(name, props, options?.beacon ? { transport: 'sendBeacon' } : undefined);
	});
}

/** Remember an auth event to send once the redirect lands and the member is known. */
export function trackAfterAuth(...events: PendingAuth[]): void {
	try {
		sessionStorage.setItem(PENDING_KEY, JSON.stringify(events));
	} catch {
		// storage blocked: the event is lost, the sign-in isn't
	}
}

/** Drop a remembered auth event (the attempt failed). */
export function clearPendingAuth(): void {
	try {
		sessionStorage.removeItem(PENDING_KEY);
	} catch {
		// storage blocked: nothing was stored
	}
}

/** Forget the identified member (call right before signing out). */
export function resetAnalytics(): void {
	safely(() => posthog.reset());
}

function flushPendingAuth(): void {
	let events: PendingAuth[] = [];
	try {
		events = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? '[]');
		sessionStorage.removeItem(PENDING_KEY);
	} catch {
		return;
	}
	for (const e of Array.isArray(events) ? events : []) {
		if (e?.name === 'signed_in' || e?.name === 'signed_up') {
			const method = e.props?.method === 'google' ? 'google' : 'email';
			track(e.name, { method });
		} else if (e?.name === 'email_verified') {
			track('email_verified', {});
		}
	}
}

/** Keep PostHog's identity in step with the Wix session: member id only, never person properties. */
function syncIdentity(): void {
	const { loading, loggedIn, member } = getMemberState();
	if (loading) return;
	safely(() => {
		if (loggedIn && member?.id) {
			if (posthog.get_distinct_id() !== member.id) posthog.identify(member.id);
			flushPendingAuth();
		} else if (!loggedIn && posthog.get_property('$user_state') === 'identified') {
			// Session ended elsewhere (expired, signed out in another tab): start a fresh anonymous id.
			posthog.reset();
		}
	});
}

/** Start PostHog once per page load. Called from Analytics.astro on every page. */
export function initAnalytics(): void {
	if (ready || typeof window === 'undefined' || !PUBLIC_POSTHOG_KEY) return;
	try {
		posthog.init(PUBLIC_POSTHOG_KEY, {
			api_host: PUBLIC_POSTHOG_HOST,
			ui_host: 'https://us.posthog.com',
			defaults: '2026-08-30',
			person_profiles: 'identified_only',
			disable_session_recording: true,
			mask_personal_data_properties: true,
			before_send: beforeSend,
		});
		ready = true;
	} catch (e) {
		console.warn('analytics init failed', e);
		return;
	}
	subscribeMember(syncIdentity);
}
