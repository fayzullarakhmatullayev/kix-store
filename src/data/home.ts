/**
 * Everything the home page shows, from one call (plans 02 and 07). Store data comes from Wix
 * through the wix-headless-kit storefront data layer (src/wix/storefront/catalog.ts):
 *   - categories: the children of "Sports", in the merchant's order, with their own images;
 *   - New Arrivals and Popular: the products in those curated categories.
 * About 7 backend calls in two parallel waves, well under the 20 sub-request limit.
 * fetchCategories() never throws, so an empty list counts as a failure (AGENTS.md › Known gotchas).
 *
 * Hero and banner slides are page content, not store data (data plan 06): they stay here, or move
 * to a CMS collection later.
 */
import { fetchCategories, fetchCategoryBySlug, fetchProductsByCategory } from '../wix/storefront/catalog';
import type { Category, ProductSummary } from '../wix/storefront/types';

export interface HomeSlide {
	id: string;
	eyebrow: string;
	title: string;
	text: string;
	cta: { label: string; href: string };
	imageUrl: string;
	imageAlt: string;
}

/** A section's store data, and whether reading it failed (so the page can say so). */
export interface HomeSection<T> {
	items: T[];
	failed: boolean;
}

export interface HomeData {
	hero: HomeSlide[];
	categories: HomeSection<Category>;
	newArrivals: HomeSection<ProductSummary>;
	banner: HomeSlide[];
	popular: HomeSection<ProductSummary>;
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

/** Products of a curated category (by slug), or a failed section; never throws. */
async function curated(slug: string, limit: number): Promise<HomeSection<ProductSummary>> {
	try {
		const category = await fetchCategoryBySlug(slug);
		if (!category) return { items: [], failed: true };
		return { items: await fetchProductsByCategory(category.id, { limit }), failed: false };
	} catch (err) {
		console.error(`home: ${slug} failed`, err);
		return { items: [], failed: true };
	}
}

export async function getHomeData(): Promise<HomeData> {
	const [all, newArrivals, popular] = await Promise.all([fetchCategories(), curated('new-arrivals', 3), curated('popular', 4)]);
	const sports = all.find((c) => c.slug === 'sports');
	const sportCategories = all.filter((c) => sports && c.parentId === sports.id).sort((a, b) => a.index - b.index);
	return {
		hero,
		// fetchCategories() never throws: an empty list (or no Sports) means the read failed.
		categories: { items: sportCategories, failed: all.length === 0 || !sports },
		newArrivals,
		banner,
		popular,
	};
}
