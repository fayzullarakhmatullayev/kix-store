/**
 * Cart page data (plan 13): the "You might also like" pool. One Wix call on the server; the page
 * hides products already in the cart in the browser (the cart is per visitor) and shows 4.
 */
import { searchCatalog } from '../wix/storefront/catalog';
import type { ProductSummary } from '../wix/storefront/types';

export async function getCartPageData(): Promise<{ pool: ProductSummary[] }> {
	try {
		const { products } = await searchCatalog({ limit: 8 });
		// Court 1 Retro's photos are placeholders: it never leads a page (AGENTS.md), so it goes last.
		const pool = [...products].sort((a, b) => Number(a.slug === 'kix-court-1-retro') - Number(b.slug === 'kix-court-1-retro'));
		return { pool };
	} catch {
		return { pool: [] };
	}
}
