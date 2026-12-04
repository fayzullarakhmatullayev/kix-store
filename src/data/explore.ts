/**
 * Explore page data (/shop and /category/<slug>), read on the server through the kit's catalog
 * layer. The page address carries the shopper's selection in the kit's own keys (shop-store.ts
 * URL_KEYS: sort, min, max, stock, q, choice=<kind>:<facetId>:<choiceId>), so the first HTML of a
 * shared link is already filtered; the island's useShop then adopts the same address.
 */
import { CATALOG_SORTS, fetchCategories, fetchFacetData, searchCatalog, type CatalogSort, type FacetSelection } from '../wix/storefront/catalog';
import type { Category, Facet, PriceRange, ProductSummary } from '../wix/storefront/types';

/** Products per page, the island's useShop page size too. */
export const EXPLORE_PAGE_SIZE = 24;
/** The parent category whose children are the sidebar's sport list. */
export const SPORTS_SLUG = 'sports';

export interface ExploreSelection {
	sort: CatalogSort;
	minPrice: number | null;
	maxPrice: number | null;
	inStockOnly: boolean;
	search: string;
	/** Picked facet choices, grouped per facet like the kit's store does. */
	facetSelections: FacetSelection[];
}

export interface ExploreData {
	/** All visible categories (useShop's initialCategories, so it doesn't refetch). */
	categories: Category[];
	/** The sidebar list: the Sports children in the store's order. */
	sports: Category[];
	products: ProductSummary[];
	/** Matching products for the selection; null when unknown. */
	total: number | null;
	facets: Facet[];
	priceRange: PriceRange | null;
	selection: ExploreSelection;
	/** The product read failed: the island shows its error state until it loads on its own. */
	failed: boolean;
}

const PRICE = /^\d+(\.\d+)?$/;
const price = (v: string | null) => (v && PRICE.test(v.trim()) ? Number(v) : null);

/** The selection in an explore address. Values the store wouldn't accept are dropped, not errors. */
export function readSelection(params: URLSearchParams): ExploreSelection {
	const sort = params.get('sort');
	const search = (params.get('q') ?? '').trim();
	const groups = new Map<string, FacetSelection>();
	for (const token of params.getAll('choice')) {
		const [kind, facetId, choiceId, ...rest] = token.split(':');
		// A bare choice id (an older link) can't be grouped without the facets; the island still adopts it.
		if (rest.length || (kind !== 'option' && kind !== 'modifier') || !facetId || !choiceId) continue;
		const key = `${kind}:${facetId}`;
		const group = groups.get(key) ?? { id: facetId, kind, choiceIds: [] };
		if (!group.choiceIds.includes(choiceId)) group.choiceIds.push(choiceId);
		groups.set(key, group);
	}
	return {
		sort: sort && sort in CATALOG_SORTS ? (sort as CatalogSort) : 'featured',
		minPrice: price(params.get('min')),
		maxPrice: price(params.get('max')),
		inStockOnly: params.get('stock') === '1',
		search: search.length <= 100 ? search : '',
		facetSelections: [...groups.values()].map((g) => ({ ...g, choiceIds: [...g.choiceIds].sort() })),
	};
}

/** Sport categories for the sidebar: the Sports children, in the merchant's order. */
export function sportCategories(categories: Category[]): Category[] {
	const sports = categories.find((c) => c.slug === SPORTS_SLUG);
	if (!sports) return [];
	return categories.filter((c) => c.parentId === sports.id).sort((a, b) => a.index - b.index || a.name.localeCompare(b.name));
}

/**
 * Everything the explore island starts from, in parallel (5 Wix calls: search + count,
 * categories + the All Products id, facets; their customizations make 6).
 */
export async function getExploreData(params: URLSearchParams, category: Category | null): Promise<ExploreData> {
	const selection = readSelection(params);
	const categoryId = category?.id ?? null;
	const [result, categories, facetData] = await Promise.all([
		searchCatalog({
			limit: EXPLORE_PAGE_SIZE,
			categoryId,
			sort: selection.sort,
			minPrice: selection.minPrice ?? undefined,
			maxPrice: selection.maxPrice ?? undefined,
			inStockOnly: selection.inStockOnly,
			search: selection.search,
			facetSelections: selection.facetSelections,
		}).catch(() => null),
		fetchCategories(),
		fetchFacetData({ categoryId }),
	]);
	return {
		categories,
		sports: sportCategories(categories),
		products: result?.products ?? [],
		// Wix's count ignores the search term: a selection that fits on one page counts its products.
		total: result ? (result.hasMore ? result.total : result.products.length) : null,
		facets: facetData.facets,
		priceRange: facetData.priceRange,
		selection,
		failed: result === null,
	};
}
