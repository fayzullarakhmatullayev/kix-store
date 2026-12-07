/**
 * The signed-in member's own past orders (plan 13).
 *
 * Search Orders needs the Read Orders scope (wix-docs › eCommerce › Orders › Search Orders), so it
 * runs elevated here, following /api/account/name:
 *   1. the caller is read server-side with members.getCurrentMember() — not a member → 401, before
 *      anything is elevated;
 *   2. one elevated search, always filtered on the caller's own member id (`buyerInfo.memberId`).
 *      The browser passes nothing, so it can't choose whose orders it reads.
 * Two Wix calls per request. Newest first is Search Orders' default; unfinished checkouts
 * (INITIALIZED) are never returned.
 */
import type { APIRoute } from 'astro';
import { auth } from '@wix/essentials';
import { members } from '@wix/members';
import { orders } from '@wix/ecom';
import { toOrder } from '../../../wix/storefront/orders';
import type { Raw } from '../../../wix/storefront/catalog-core';

export const prerender = false;

const LIMIT = 20;
const elevatedSearchOrders = auth.elevate(orders.searchOrders);

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });

export const GET: APIRoute = async () => {
	let memberId: string | undefined;
	try {
		const { member } = await members.getCurrentMember();
		memberId = member?._id ?? undefined;
	} catch {
		memberId = undefined;
	}
	if (!memberId) return json({ error: 'Sign in to see your orders.' }, 401);

	try {
		const res = await elevatedSearchOrders({
			filter: { 'buyerInfo.memberId': { $eq: memberId } },
			cursorPaging: { limit: LIMIT },
		});
		// Belt and braces: keep only the caller's own orders even if the filter were ignored.
		const own = ((res.orders ?? []) as Raw[]).filter((o) => o.buyerInfo?.memberId === memberId);
		return json({ orders: own.map(toOrder), hasMore: Boolean(res.metadata?.hasNext) });
	} catch (err) {
		console.error('searchOrders failed', err);
		return json({ error: 'We couldn’t load your orders right now. Try again.' }, 502);
	}
};
