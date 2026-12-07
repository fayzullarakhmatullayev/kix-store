/**
 * /customize data (plan 14): the products that can be customized, meaning they have a
 * `ProductModels` row (plan 10). Two Wix calls in parallel: one catalog search and one query of
 * `ProductModels` (anyone can read it). Court 1 Retro's photos are placeholders: it never leads a
 * page, so it goes last and is never the hero.
 */
import { wixFetch } from '../wix/sdk';
import { searchCatalog } from '../wix/storefront/catalog';
import type { ProductSummary } from '../wix/storefront/types';

const NEVER_FIRST = 'kix-court-1-retro';

export interface CustomizeData {
	products: ProductSummary[];
	/** The hero's product: the first one that isn't Court 1 Retro. */
	lead: ProductSummary | null;
	/** The catalog read failed: show the "couldn't load" alert instead of the grid. */
	failed: boolean;
}

async function modelProductIds(): Promise<Set<string> | null> {
	try {
		const res = await wixFetch('/wix-data/v2/items/query', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ dataCollectionId: 'ProductModels', query: { paging: { limit: 100 } } }),
		});
		if (!res.ok) return null;
		const json = (await res.json()) as { dataItems?: Array<{ id?: string; data?: Record<string, unknown> }> };
		return new Set((json.dataItems ?? []).map((i) => String(i.data?.productId ?? i.id ?? '')).filter(Boolean));
	} catch {
		return null;
	}
}

export async function getCustomizeData(): Promise<CustomizeData> {
	const [catalog, models] = await Promise.all([searchCatalog({ limit: 50 }).catch(() => null), modelProductIds()]);
	if (!catalog) return { products: [], lead: null, failed: true };
	// When the model list can't be read, show every product: each product page still falls back to photos.
	const products = catalog.products
		.filter((p) => !models || models.has(p.id))
		.sort((a, b) => Number(a.slug === NEVER_FIRST) - Number(b.slug === NEVER_FIRST));
	return { products, lead: products.find((p) => p.slug !== NEVER_FIRST) ?? null, failed: false };
}
