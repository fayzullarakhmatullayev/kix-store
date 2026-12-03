/**
 * Mock storefront data, shaped exactly like the kit's DTOs (storefront-types.ts) so wiring a
 * page to Wix is a swap. Names, prices, slugs and swatches come from the Kix catalog export (.seed/kix-catalog).
 * Values marked SAMPLE are not real (no ribbon, sale or review data exists yet) and may only
 * be shown on /design-system to demonstrate a state.
 */
import type { Category, ProductSummary } from './storefront-types';

function product(p: Partial<ProductSummary> & Pick<ProductSummary, 'id' | 'slug' | 'name' | 'price' | 'imageUrl'>): ProductSummary {
	return {
		maxPrice: p.price,
		fromPrice: false,
		compareAtPrice: null,
		discountNames: [],
		pricePerUnit: null,
		ribbon: null,
		ribbons: [],
		minPriceVariantId: null,
		availability: 'IN_STOCK',
		preorder: false,
		hasSubscriptions: false,
		hoverImageUrl: '',
		optionsSummary: '2 colors · 10 sizes',
		swatches: [],
		quickAddable: false,
		...p,
	};
}

export const mockProducts: ProductSummary[] = [
	product({
		id: 'mock-kix-court-1-retro',
		slug: 'kix-court-1-retro',
		name: 'Kix Court 1 Retro',
		price: '$229',
		imageUrl: '/mock/products/kix-court-1-retro/team-red-white.webp',
		swatches: ['#B3202A', '#1F1F1F'],
	}),
	product({
		id: 'mock-kix-summit-high',
		slug: 'kix-summit-high',
		name: 'Kix Summit High',
		price: '$139',
		imageUrl: '/mock/products/kix-summit-high/forest-gum.webp',
		swatches: ['#2F4A3A', '#1F2A44'],
	}),
	product({
		id: 'mock-kix-sandlot-suede',
		slug: 'kix-sandlot-suede',
		name: 'Kix Sandlot Suede',
		price: '$119',
		imageUrl: '/mock/products/kix-sandlot-suede/wheat.webp',
		swatches: ['#C8955A', '#6E4B34'],
		ribbon: 'New', // SAMPLE
		ribbons: ['New'], // SAMPLE
	}),
	product({
		id: 'mock-kix-strap-high-lx',
		slug: 'kix-strap-high-lx',
		name: 'Kix Strap High LX',
		price: '$179',
		maxPrice: '$179',
		compareAtPrice: '$213', // SAMPLE: shows the sale state (16% off)
		imageUrl: '/mock/products/kix-strap-high-lx/berry-pink-foam.webp',
		swatches: ['#A3194F', '#6B1F2E'],
	}),
];

/** SAMPLE ratings for the design system demo only. No review source exists. */
export const sampleRatings: Record<string, number> = {
	'mock-kix-court-1-retro': 4.5,
	'mock-kix-summit-high': 4.5,
	'mock-kix-sandlot-suede': 3.5,
	'mock-kix-strap-high-lx': 4.5,
};

/* ─── Catalog mock for live pages (no SAMPLE values) ───────────────────────────────────── */

const catalogProduct = (slug: string, name: string, price: string, photo: string, swatches: string[]) =>
	product({ id: `mock-${slug}`, slug, name, price, imageUrl: `/mock/products/${slug}/${photo}.webp`, swatches });

/** Real Kix catalog products (.seed/kix-catalog), keyed by slug. */
export const mockProductsBySlug: Record<string, ProductSummary> = Object.fromEntries(
	[
		catalogProduct('kix-court-1-retro', 'Kix Court 1 Retro', '$229', 'team-red-white', ['#B3202A', '#1F1F1F']),
		catalogProduct('kix-summit-high', 'Kix Summit High', '$139', 'forest-gum', ['#2F4A3A', '#1F2A44']),
		catalogProduct('kix-strap-high-lx', 'Kix Strap High LX', '$179', 'berry-pink-foam', ['#A3194F', '#6B1F2E']),
		catalogProduct('kix-nightshift-high', 'Kix Nightshift High', '$189', 'black-white', ['#151515', '#8E1B24']),
		catalogProduct('kix-sandlot-suede', 'Kix Sandlot Suede', '$119', 'wheat', ['#C8955A', '#6E4B34']),
		catalogProduct('kix-meridian-premium', 'Kix Meridian Premium', '$159', 'sail-black', ['#EDE6D6', '#A9C2A4']),
		catalogProduct('kix-orbit-high', 'Kix Orbit High', '$119', 'grape-teal', ['#5B2A86', '#F2B5C4']),
	].map((p) => [p.slug, p]),
);

const sportCategory = (slug: string, name: string, index: number, productCount: number): Category => ({
	id: `mock-${slug}`,
	slug,
	name,
	description: '',
	imageUrl: `/mock/categories/${slug}.webp`,
	parentId: 'mock-sports',
	index,
	productCount,
	breadcrumbs: [],
});

/** The catalog's sport subcategories (parent: Sports), in the home design's order. */
export const mockCategories: Category[] = [
	sportCategory('lifestyle', 'Lifestyle', 0, 4),
	sportCategory('running', 'Running', 1, 2),
	sportCategory('basketball', 'Basketball', 2, 2),
	sportCategory('skate', 'Skate', 3, 2),
	sportCategory('training', 'Training', 4, 2),
];

/** The catalog's curated lists, by product slug. */
export const mockCuratedLists = {
	'new-arrivals': ['kix-court-1-retro', 'kix-summit-high', 'kix-strap-high-lx'],
	popular: ['kix-nightshift-high', 'kix-sandlot-suede', 'kix-meridian-premium', 'kix-orbit-high'],
} as const;
