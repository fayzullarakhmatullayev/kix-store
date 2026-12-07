/**
 * Analytics (plan 05): the one door to PostHog. Pages and scripts call `track()` with an event from
 * the catalog below; nothing else imports posthog-js. Every call is wrapped so analytics never
 * blocks the UI, and with no PUBLIC_POSTHOG_KEY everything here is a silent no-op.
 *
 * Privacy: no personal data, no text the shopper typed. Members are identified by Wix member id
 * only; referrers and auth-page URLs lose their query string and hash in `before_send`, and every
 * URL loses Explore's search term (`q`). Error tracking (plan 09): uncaught errors and rejections,
 * plus `reportError()` from catch blocks that swallow a failure the shopper feels.
 */
import posthog, { type CaptureResult } from 'posthog-js';
import { PUBLIC_POSTHOG_HOST, PUBLIC_POSTHOG_KEY } from 'astro:env/client';
import { getMemberState, subscribeMember } from '../wix/members/member-store';

type AuthMethod = 'email' | 'google';
type Currency = 'USD';
/** Product lists a card can be clicked in (`data-track-list` on the grid). */
export type ProductList = 'home_new' | 'home_popular' | 'explore' | 'recommendations' | 'cart' | 'customize';
/** Where a reported error came from. */
export type ErrorArea = 'add_to_cart' | 'explore' | 'auth' | '3d' | 'designs' | 'cart' | 'checkout' | 'orders';

/** The event catalog: every custom event and exactly the properties it may carry. */
export interface EventCatalog {
	signed_in: { method: AuthMethod };
	signed_up: { method: AuthMethod };
	email_verified: Record<string, never>;
	signed_out: { from: 'menu' | 'account' };
	password_reset_requested: Record<string, never>;
	// Store (plan 09). Catalog data only: ids, slugs, prices, color and size names.
	product_viewed: { product_id: string; product_slug: string; price: number | null; currency: Currency; color: string | null };
	product_color_selected: { product_id: string; color: string };
	product_size_selected: { product_id: string; size: string };
	product_photo_zoomed: { product_id: string };
	product_added_to_cart: {
		product_id: string;
		product_slug: string;
		variant_id: string | null;
		color: string | null;
		size: string | null;
		price: number | null;
		currency: Currency;
		quantity: number;
		/** Plan 12: the line carries a custom design, and its code (palette data, not personal). */
		custom_design?: boolean;
		design_code?: string | null;
	};
	add_to_cart_failed: { product_id: string };
	/** The 3D shoe rendered for the first time on this page (plan 11). */
	product_3d_viewed: { product_id: string; color: string | null };
	// Customizer (plan 12): palette names and zones only.
	design_customize_opened: { product_id: string; from?: 'product_page' | 'customize_page' };
	design_part_colored: { product_id: string; zone: string; color: string };
	design_saved: { product_id: string };
	design_opened: { product_id: string; from: 'link' | 'product_page' | 'account' | 'customize' };
	membership_cta_clicked: { cta: 'join' | 'sign_in' | 'account' };
	// Cart, checkout, orders (plan 13). Never a coupon code or other typed text; paid orders and
	// their revenue are sent by the Wix backend event (order_paid), not from the browser.
	cart_viewed: { item_count: number };
	cart_quantity_changed: { product_slug: string; quantity: number };
	cart_line_removed: { product_slug: string };
	coupon_applied: { success: boolean };
	checkout_started: { item_count: number; custom_items: number };
	order_confirmation_viewed: { order_id: string };
	product_card_clicked: { product_id: string; list: ProductList; position: number };
	products_filtered: {
		filter: 'price' | 'color' | 'sort' | 'clear';
		category: string;
		colors_count: number;
		has_price_range: boolean;
		sort: string;
	};
	/** Never the search term (AGENTS.md). */
	products_searched: { category: string; result_count: number; has_results: boolean };
	newsletter_submitted: Record<string, never>;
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
/** URL keys that carry text the shopper typed (Explore's search). */
const TYPED_KEYS = ['q'];
const LISTS: ProductList[] = ['home_new', 'home_popular', 'explore', 'recommendations', 'cart', 'customize'];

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

/** Drop typed-text keys from a URL's query (anything else stays, so filter views remain readable). */
function stripTyped(value: unknown): unknown {
	if (typeof value !== 'string' || !/^https?:\/\//.test(value) || !TYPED_KEYS.some((k) => value.includes(`${k}=`))) return value;
	try {
		const url = new URL(value);
		for (const k of TYPED_KEYS) url.searchParams.delete(k);
		return url.href;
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

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;

type Props = Record<string, unknown>;

const isPlainObject = (v: unknown): v is Props => {
	if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
	const proto = Object.getPrototypeOf(v);
	return proto === Object.prototype || proto === null;
};

/**
 * Clean URLs anywhere in a value (web vitals and other SDK payloads nest `$current_url` in objects).
 * Builds copies and never writes into the SDK's own objects: posthog-js drops an event silently when
 * before_send throws, and a frozen or shared object would make an in-place write throw.
 */
function cleanDeep(value: unknown, depth: number): unknown {
	if (typeof value === 'string') return /^https?:\/\//.test(value) && isAuthUrl(value) ? stripUrl(value) : stripTyped(value);
	if (depth >= 4) return value;
	if (Array.isArray(value)) return value.map((v) => cleanDeep(v, depth + 1));
	if (!isPlainObject(value)) return value;
	const out: Props = {};
	for (const key of Object.keys(value)) out[key] = cleanDeep(value[key], depth + 1);
	return out;
}

/** One property bag: referrers always lose query and hash, auth-page URLs too, and typed text goes everywhere. */
function cleanProps(target: Props | undefined): Props | undefined {
	if (!target) return target;
	const out = cleanDeep(target, 0) as Props;
	for (const key of ['$referrer', '$initial_referrer']) {
		if (key in out) out[key] = stripUrl(out[key]);
	}
	for (const key of URL_PROPS) {
		if (key in out && isAuthUrl(out[key])) out[key] = stripUrl(out[key]);
	}
	return out;
}

/** Error messages can quote what failed (an email in a Wix SDK error): redact before sending. */
function redactException(props: Props): void {
	const list = props.$exception_list;
	if (!Array.isArray(list)) return;
	props.$exception_list = list.map((item) =>
		isPlainObject(item) && typeof item.value === 'string' ? { ...item, value: item.value.replace(EMAIL, '[email]') } : item,
	);
}

/** Heatmap data is keyed by page URL: clean the keys like any other URL (merging any that collide). */
function cleanHeatmap(props: Props): void {
	const data = props.$heatmap_data;
	if (!isPlainObject(data)) return;
	const clean: Record<string, unknown[]> = {};
	for (const [url, points] of Object.entries(data)) {
		const key = String(isAuthUrl(url) ? stripUrl(url) : stripTyped(url));
		clean[key] = [...(clean[key] ?? []), ...(Array.isArray(points) ? points : [])];
	}
	props.$heatmap_data = clean;
}

function beforeSend(event: CaptureResult | null): CaptureResult | null {
	if (!event) return null;
	try {
		const properties = cleanProps(event.properties) ?? {};
		if (event.event === '$exception') redactException(properties);
		if (event.event === '$$heatmap') cleanHeatmap(properties);
		return { ...event, properties, $set: cleanProps(event.$set), $set_once: cleanProps(event.$set_once) } as CaptureResult;
	} catch (e) {
		// Never send an event we couldn't clean; say so, so a gap in the data can be traced.
		console.warn('analytics: event dropped, cleaning failed', event.event, e);
		return null;
	}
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

/** Send a caught error to PostHog error tracking, tagged with where it happened. */
export function reportError(error: unknown, context: { area: ErrorArea }): void {
	safely(() => {
		posthog.captureException(error, { area: context.area });
	});
}

/** One listener for every product card: `[data-product-id]` inside a `[data-track-list]` grid. */
function trackCardClicks(): void {
	document.addEventListener(
		'click',
		(e) => {
			const target = e.target instanceof Element ? e.target : null;
			const card = target?.closest<HTMLElement>('[data-product-id]');
			const grid = card?.closest<HTMLElement>('[data-track-list]');
			if (!card || !grid || !target?.closest('a[href]')) return;
			const list = grid.dataset.trackList as ProductList;
			if (!LISTS.includes(list)) return;
			const cards = [...grid.querySelectorAll<HTMLElement>('[data-product-id]')];
			track('product_card_clicked', { product_id: card.dataset.productId!, list, position: cards.indexOf(card) + 1 }, { beacon: true });
		},
		{ capture: true },
	);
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
			// Wix's own console noise would flood console capture, so only real crashes are sent.
			capture_exceptions: { capture_unhandled_errors: true, capture_unhandled_rejections: true, capture_console_errors: false },
			before_send: beforeSend,
		});
		ready = true;
	} catch (e) {
		console.warn('analytics init failed', e);
		return;
	}
	subscribeMember(syncIdentity);
	trackCardClicks();
}
