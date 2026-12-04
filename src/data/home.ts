/**
 * Everything the home page shows, from one call. Today it reads mock data shaped like the
 * wix-headless-kit DTOs; wiring Wix is a swap inside getHomeData(), with no markup changes:
 *
 *   const [all, newArrivals, popular] = await Promise.all([
 *     fetchCategories(),                        // kit: src/wix/storefront/catalog.ts
 *     fetchCategoryBySlug('new-arrivals'),
 *     fetchCategoryBySlug('popular'),
 *   ]);
 *   const sports = all.find((c) => c.slug === 'sports');
 *   categories = all.filter((c) => c.parentId === sports?.id).sort((a, b) => a.index - b.index);
 *   [newArrivals, popular] = await Promise.all([
 *     newArrivals ? fetchProductsByCategory(newArrivals.id, { limit: 3 }) : [],
 *     popular ? fetchProductsByCategory(popular.id, { limit: 4 }) : [],
 *   ]);
 *
 * About 5 backend calls, well under the 20 sub-request limit. fetchCategories() never throws:
 * treat an empty list as a failure (AGENTS.md › Known gotchas).
 *
 * Hero and banner slides are page content, not store data: they stay here (or move to a CMS
 * collection later).
 */
import { mockCategories, mockCuratedLists, mockProductsBySlug } from './mock';
import type { Category, ProductSummary } from './storefront-types';

export interface HomeSlide {
	id: string;
	eyebrow: string;
	title: string;
	text: string;
	cta: { label: string; href: string };
	imageUrl: string;
	imageAlt: string;
}

export interface HomeData {
	hero: HomeSlide[];
	categories: Category[];
	newArrivals: ProductSummary[];
	banner: HomeSlide[];
	popular: ProductSummary[];
}

// Court 1 Retro's photos are placeholders flagged as close to a real brand's high-top (catalog
// README, plan 06): it is not the first slide until replacement photos exist.
const hero: HomeSlide[] = [
	{
		id: 'hero-summit-high',
		eyebrow: 'New Release',
		title: 'Kix Summit High',
		text: 'Built for the climb, made for the street.',
		cta: { label: 'Shop Now', href: '/products/kix-summit-high' },
		imageUrl: '/mock/hero/kix-summit-high-forest-gum.webp',
		imageAlt: 'Kix Summit High in Forest / Gum',
	},
	{
		id: 'hero-strap-high-lx',
		eyebrow: 'New Release',
		title: 'Kix Strap High LX',
		text: 'Locked in. Lifted up.',
		cta: { label: 'Shop Now', href: '/products/kix-strap-high-lx' },
		imageUrl: '/mock/hero/kix-strap-high-lx-berry-pink-foam.webp',
		imageAlt: 'Kix Strap High LX in Berry / Pink Foam',
	},
	{
		id: 'hero-court-1-retro',
		eyebrow: 'New Release',
		title: 'Kix Court 1 Retro',
		text: 'Court heritage, cut high.',
		cta: { label: 'Shop Now', href: '/products/kix-court-1-retro' },
		imageUrl: '/mock/hero/kix-court-1-retro-team-red-white.webp',
		imageAlt: 'Kix Court 1 Retro in Team Red / White',
	},
];

const banner: HomeSlide[] = [
	{
		id: 'banner-basketball',
		eyebrow: 'Basketball',
		title: "Built for what's next",
		text: 'Icons, reimagined.',
		cta: { label: 'Explore', href: '/category/basketball' },
		imageUrl: '/mock/hero/kix-nightshift-high-black-white.webp',
		imageAlt: 'Kix Nightshift High in Black / White',
	},
	{
		id: 'banner-skate',
		eyebrow: 'Skate',
		title: 'Made to roll',
		text: 'Suede that wears in, not out.',
		cta: { label: 'Explore', href: '/category/skate' },
		imageUrl: '/mock/hero/kix-sandlot-suede-mocha.webp',
		imageAlt: 'Kix Sandlot Suede in Mocha',
	},
];

const bySlugs = (slugs: readonly string[]) => slugs.map((s) => mockProductsBySlug[s]).filter((p): p is ProductSummary => Boolean(p));

export async function getHomeData(): Promise<HomeData> {
	return {
		hero,
		categories: mockCategories,
		newArrivals: bySlugs(mockCuratedLists['new-arrivals']),
		banner,
		popular: bySlugs(mockCuratedLists.popular),
	};
}
