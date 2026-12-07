/**
 * The PostHog `order_paid` capture for an order that just became paid (plan 13). Pure, so it can be
 * checked locally with a sample payload. Sends no personal data: no email, name, address or typed
 * text, only ids, counts and money.
 */

/** The order fields this reads (the SDK's Order type, loosely, so a sample can be passed). */
export interface PaidOrder {
	_id?: string | null;
	number?: string | null;
	currency?: string | null;
	paymentStatus?: string | null;
	buyerInfo?: { memberId?: string | null } | null;
	priceSummary?: { total?: { amount?: string | null } | null } | null;
	lineItems?: Array<{
		quantity?: number | null;
		catalogReference?: { catalogItemId?: string | null; options?: Record<string, unknown> | null } | null;
		modifierGroups?: Array<{ modifiers?: Array<{ label?: { original?: string | null } | null }> | null }> | null;
	}> | null;
}

export interface PostHogCapture {
	api_key: string;
	event: 'order_paid';
	distinct_id: string;
	uuid: string;
	timestamp: string;
	properties: Record<string, unknown>;
}

const DESIGN_LABEL = 'Design code';

function isCustom(line: NonNullable<PaidOrder['lineItems']>[number]): boolean {
	const fields = line.catalogReference?.options?.customTextFields as Record<string, unknown> | undefined;
	if (fields && typeof fields[DESIGN_LABEL] === 'string' && fields[DESIGN_LABEL]) return true;
	return (line.modifierGroups ?? []).some((g) => (g.modifiers ?? []).some((m) => m.label?.original === DESIGN_LABEL));
}

/**
 * The capture to send, or null when the change isn't "just became paid" (any other status, or an
 * order that was already paid: Wix may deliver an event more than once, and PostHog also drops a
 * repeated `uuid`).
 */
export function buildPaidCapture(
	order: PaidOrder | null | undefined,
	previousPaymentStatus: string | null | undefined,
	apiKey: string,
	eventTime?: Date | string | null,
): PostHogCapture | null {
	if (!order?._id || !apiKey) return null;
	if (order.paymentStatus !== 'PAID' || previousPaymentStatus === 'PAID') return null;

	const lines = order.lineItems ?? [];
	const memberId = order.buyerInfo?.memberId || null;
	const revenue = Number(order.priceSummary?.total?.amount ?? 0);
	const productIds = [...new Set(lines.map((l) => l.catalogReference?.catalogItemId).filter((id): id is string => Boolean(id)))];
	const when = eventTime ? new Date(eventTime) : new Date();

	return {
		api_key: apiKey,
		event: 'order_paid',
		distinct_id: memberId ?? `order:${order._id}`,
		uuid: order._id,
		timestamp: (Number.isNaN(when.getTime()) ? new Date() : when).toISOString(),
		properties: {
			revenue: Number.isFinite(revenue) ? revenue : 0,
			currency: order.currency ?? null,
			order_id: order._id,
			order_number: order.number ?? null,
			item_count: lines.reduce((n, l) => n + (l.quantity ?? 0), 0),
			custom_items: lines.filter(isCustom).reduce((n, l) => n + (l.quantity ?? 0), 0),
			member: Boolean(memberId),
			product_ids: productIds,
			source: 'wix_backend_event',
			// Guests get no person profile: the id is per order, not per person.
			...(memberId ? {} : { $process_person_profile: false }),
		},
	};
}
