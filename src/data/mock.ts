/**
 * Mock storefront data, shaped exactly like the kit's DTOs (storefront-types.ts) so wiring a
 * page to Wix is a swap. Names, prices, slugs and swatches come from the Kix catalog export (.seed/kix-catalog).
 * Values marked SAMPLE are not real (no ribbon, sale or review data exists yet) and may only
 * be shown on /design-system to demonstrate a state.
 */
import type { ProductSummary } from './storefront-types';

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
