/**
 * The signed-in member's past orders (plan 13), from our caller-checked /api/account/orders.
 * Order DTOs come from src/wix/storefront/orders.ts.
 */
import type { Order } from '../wix/storefront/orders';

export type { Order, OrderLine } from '../wix/storefront/orders';

export async function listMyOrders(): Promise<Order[]> {
	const res = await fetch('/api/account/orders', { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
	const body = (await res.json().catch(() => ({}))) as { orders?: Order[]; error?: string };
	if (!res.ok || !Array.isArray(body.orders)) throw new Error(body.error ?? `Orders request failed (${res.status})`);
	return body.orders;
}
