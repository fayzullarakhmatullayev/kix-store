/**
 * Saved designs (plan 12): the member's own rows in the `SavedDesigns` CMS collection, read and
 * written from the browser as the member (AGENTS.md: member-owned data, SITE_MEMBER insert,
 * SITE_MEMBER_AUTHOR read/update/remove, filtered on `_owner` = the member's id). Wix sets
 * `_owner` itself from the caller's token; the filter only narrows what the member may already read.
 * Docs: wix-manage cms/cms-data-items-crud.md (Insert, Query, Delete Data Item).
 */
import { wixFetch } from '../wix/sdk';
import type { DesignZones } from './palette';

const COLLECTION = 'SavedDesigns';

export interface SavedDesign {
	id: string;
	productId: string;
	productSlug: string;
	productName: string;
	imageUrl: string | null;
	baseChoiceId: string;
	code: string;
	zones: DesignZones;
	shares: Record<string, number>;
	createdAt: string;
}

export type NewDesign = Omit<SavedDesign, 'id' | 'createdAt'>;

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function toDesign(item: { id?: string; data?: Record<string, unknown> }): SavedDesign | null {
	const d = item.data ?? {};
	const code = str(d.code);
	if (!item.id || !/^KX-[0-9a-zA-Z-]{4}$/.test(code)) return null;
	const created = d._createdDate as unknown;
	return {
		id: item.id,
		productId: str(d.productId),
		productSlug: str(d.productSlug),
		productName: str(d.title),
		imageUrl: str(d.imageUrl) || null,
		baseChoiceId: str(d.baseChoiceId),
		code,
		zones: Object.fromEntries(Object.entries(record(d.zones)).filter(([, v]) => typeof v === 'string')) as DesignZones,
		shares: Object.fromEntries(Object.entries(record(d.shares)).filter(([, v]) => typeof v === 'number')) as Record<string, number>,
		createdAt: typeof created === 'string' ? created : str(record(created).$date),
	};
}

async function call(path: string, init: RequestInit): Promise<Record<string, unknown>> {
	const res = await wixFetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) } });
	const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
	if (!res.ok) throw new Error(`saved designs: ${res.status}`);
	return json;
}

/** The member's designs, newest first; for one product when `productId` is given. */
export async function listDesigns({ memberId, productId, limit = 50 }: { memberId: string; productId?: string; limit?: number }): Promise<SavedDesign[]> {
	const filter: Record<string, unknown> = { _owner: memberId };
	if (productId) filter.productId = productId;
	const json = await call('/wix-data/v2/items/query', {
		method: 'POST',
		body: JSON.stringify({ dataCollectionId: COLLECTION, query: { filter, sort: [{ fieldName: '_createdDate', order: 'DESC' }], paging: { limit } } }),
	});
	const items = Array.isArray(json.dataItems) ? (json.dataItems as Array<{ id?: string; data?: Record<string, unknown> }>) : [];
	return items.map(toDesign).filter((d): d is SavedDesign => !!d);
}

export async function saveDesign(design: NewDesign): Promise<SavedDesign> {
	const { productName, ...rest } = design;
	const json = await call('/wix-data/v2/items', {
		method: 'POST',
		body: JSON.stringify({ dataCollectionId: COLLECTION, dataItem: { data: { title: productName, ...rest } } }),
	});
	const saved = toDesign(record(json.dataItem) as { id?: string; data?: Record<string, unknown> });
	if (!saved) throw new Error('saved designs: unexpected response');
	return saved;
}

export async function deleteDesign(id: string): Promise<void> {
	await call(`/wix-data/v2/items/${encodeURIComponent(id)}?dataCollectionId=${COLLECTION}`, { method: 'DELETE' });
}
