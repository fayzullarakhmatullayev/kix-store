/**
 * Order paid → PostHog (plan 13). Wix calls this when an order's payment status changes; when it
 * has just become PAID, one `order_paid` event with the order's revenue goes to PostHog's capture
 * endpoint. The distinct id is the buyer's member id (the browser identifies members by the same
 * id), else `order:<id>` with no person profile. The project key is PostHog's public capture key,
 * the one the browser already ships, read from the site's env (`wix env set`) through `process.env`:
 * backend extensions are built apart from the Astro app, without `astro:env`. Failures are
 * logged, never thrown, so Wix's order flow is never affected.
 */
import { orders } from '@wix/ecom';
import { buildPaidCapture } from './paid-event';

// The backend runtime provides process.env (the built bundle sets `process.env ??= {}`); this
// project has no Node types, so declare just what's read here.
declare const process: { env: Record<string, string | undefined> };

export default orders.onOrderPaymentStatusUpdated(async (event) => {
	try {
		const key = process.env.PUBLIC_POSTHOG_KEY ?? '';
		if (!key) {
			console.error('order_paid capture skipped: PUBLIC_POSTHOG_KEY is not set');
			return;
		}
		const capture = buildPaidCapture(event.data?.order, event.data?.previousPaymentStatus, key, event.metadata?.eventTime);
		if (!capture) return;
		const host = (process.env.PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').replace(/\/+$/, '');
		const res = await fetch(`${host}/i/v0/e/`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(capture),
		});
		if (!res.ok) console.error('order_paid capture failed', res.status, capture.uuid);
	} catch (err) {
		console.error('order_paid capture error', err);
	}
});
