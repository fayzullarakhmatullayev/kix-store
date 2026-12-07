/**
 * Product page data (/products/<slug>, plan 08), read on the server through the kit's catalog
 * layer: the product, its "Men's Shoe" label, the description split for the design, the info
 * sections as text, and up to 4 recommendations from the product's sport category.
 */
import { wixFetch } from '../wix/sdk';
import { fetchCategories, searchCatalog } from '../wix/storefront/catalog';
import type { Category, ProductDetail, ProductSummary } from '../wix/storefront/types';
import { sportCategories } from './explore';

/** Never lead a page with this placeholder photo (AGENTS.md: Store contents). */
const NEVER_FIRST = 'kix-court-1-retro';
const AUDIENCE: Record<string, string> = { men: 'Men’s Shoe', women: 'Women’s Shoe', kids: 'Kids’ Shoe' };

export interface ProductSections {
	/** The first description paragraph, as text (under the price). */
	lede: string;
	/** The rest of the description as Wix's HTML (About This Product); the whole one when it has one paragraph. */
	aboutHtml: string;
	/** One bullet per paragraph of the Features section, as text. */
	features: string[];
	materials: string | null;
	care: string | null;
}

export interface ProductPageData {
	/** "Men's Shoe", "Women's Shoe", "Kids' Shoe", or "Shoe". */
	label: string;
	sections: ProductSections;
	/** The product's sport category (Recommendations' "View All"); null when none. */
	sport: Pick<Category, 'slug' | 'name'> | null;
	recommendations: ProductSummary[];
}

const paragraphs = (html: string) => [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => m[1]);
const text = (html: string) =>
	html
		.replace(/<br\s*\/?>/gi, ' ')
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&#39;|&apos;/g, '’')
		.replace(/&quot;/g, '"')
		.replace(/\s+/g, ' ')
		.trim();

export function productSections(product: ProductDetail): ProductSections {
	const paras = paragraphs(product.descriptionHtml);
	const section = (title: string) => product.infoSections.find((s) => s.title.trim().toLowerCase() === title)?.html ?? '';
	const features = paragraphs(section('features')).map(text).filter(Boolean);
	const materials = text(section('materials'));
	const care = text(section('care'));
	return {
		lede: text(paras[0] ?? product.descriptionHtml),
		aboutHtml: paras.length > 1 ? paras.slice(1).map((p) => `<p>${p}</p>`).join('') : product.descriptionHtml,
		features,
		materials: materials || null,
		care: care || null,
	};
}

export function audienceLabel(product: ProductDetail, categories: Category[]): string {
	const mine = categories.filter((c) => product.categoryIds.includes(c.id) && c.slug in AUDIENCE);
	return mine.length === 1 ? AUDIENCE[mine[0].slug] : 'Shoe';
}

/**
 * Up to `limit` other products: the sport category first, topped up from the whole catalog when
 * the sport has fewer (2 Wix calls, 4 with the top-up). The placeholder photo is never first.
 */
async function recommendations(product: ProductDetail, sport: Category | null, limit = 4): Promise<ProductSummary[]> {
	try {
		const same = sport ? (await searchCatalog({ categoryId: sport.id, limit: limit + 1 })).products : [];
		let picks = same.filter((p) => p.id !== product.id).slice(0, limit);
		if (picks.length < limit) {
			const seen = new Set([product.id, ...picks.map((p) => p.id)]);
			const more = (await searchCatalog({ limit: limit * 2 + 1 })).products.filter((p) => !seen.has(p.id));
			picks = [...picks, ...more].slice(0, limit);
		}
		if (picks[0]?.slug === NEVER_FIRST && picks.length > 1) picks.push(picks.shift()!);
		return picks;
	} catch {
		return [];
	}
}

/** A product's 3D model (plan 10's `ProductModels` row, keyed by product ID). */
export interface ProductModel {
	modelUrl: string;
	rotateYDegrees: number;
	/** The color choice the model was made from: the fallback preset. */
	madeFromColor: string;
	/** Mesh name → color zone. */
	parts: Array<{ node: string; zone: string }>;
	/** One per color choice: zone → hex. */
	presets: Array<{ choiceId: string; zones: Record<string, string> }>;
}

const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/** Keep only well-formed data: the CMS row is edited in the dashboard, so nothing is assumed. */
function toModel(data: Record<string, unknown> | undefined): ProductModel | null {
	if (!data || typeof data.modelUrl !== 'string' || !/^https:\/\/static\.wixstatic\.com\//.test(data.modelUrl)) return null;
	const parts = (Array.isArray(data.parts) ? data.parts : []).filter(
		(p): p is { node: string; zone: string } => typeof p?.node === 'string' && typeof p?.zone === 'string',
	);
	const presets = (Array.isArray(data.presets) ? data.presets : [])
		.filter((p) => typeof p?.choiceId === 'string' && p.zones && typeof p.zones === 'object')
		.map((p) => ({ choiceId: p.choiceId as string, zones: Object.fromEntries(Object.entries(p.zones as object).filter(([, v]) => isHex(v))) }));
	if (!parts.length || !presets.length) return null;
	return {
		modelUrl: data.modelUrl,
		rotateYDegrees: typeof data.rotateYDegrees === 'number' ? data.rotateYDegrees : 0,
		madeFromColor: typeof data.madeFromColor === 'string' ? data.madeFromColor : presets[0].choiceId,
		parts: parts.map(({ node, zone }) => ({ node, zone })),
		presets,
	};
}

/** The product's 3D model, or null when it has none or the read fails (1 Wix call). */
export async function getProductModel(productId: string): Promise<ProductModel | null> {
	try {
		const res = await wixFetch(`/wix-data/v2/items/${encodeURIComponent(productId)}?dataCollectionId=ProductModels`);
		if (!res.ok) return null;
		const json = (await res.json()) as { dataItem?: { data?: Record<string, unknown> } };
		return toModel(json.dataItem?.data);
	} catch {
		return null;
	}
}

/** Everything around the product (categories: 2 Wix calls; recommendations: 2 to 4). */
export async function getProductPageData(product: ProductDetail): Promise<ProductPageData> {
	const categories = await fetchCategories();
	const sport = sportCategories(categories).find((c) => product.categoryIds.includes(c.id)) ?? null;
	return {
		label: audienceLabel(product, categories),
		sections: productSections(product),
		sport: sport && { slug: sport.slug, name: sport.name },
		recommendations: await recommendations(product, sport),
	};
}
