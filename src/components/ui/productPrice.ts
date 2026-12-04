/**
 * What a product card shows for price and badge, shared by ProductCard.astro and its React twin
 * so the two can't drift. Prices: Wix's numeric amounts formatted like the design ("$229"); the
 * preformatted strings only when a DTO has no amounts (mock data).
 */
import { formatPrice } from '../../data/store';
import type { ProductSummary } from '../../wix/storefront/types';

export interface CardPrice {
	/** "From" prefix (cheapest variant discounted, range unknown). */
	from: boolean;
	now: string;
	/** Struck "was" price; null when not on sale. */
	was: string | null;
	/** Upper end of a price range; null when there is one price. */
	max: string | null;
	/** Corner badge: a discount ("16% off") or the first ribbon; null when neither. */
	badge: { variant: 'discount' | 'new'; text: string } | null;
}

const legacyAmount = (s: string | null) => (s && /^\$?\d+(\.\d+)?$/.test(s.trim()) ? Number(s.replace('$', '')) : Number.NaN);

export function cardPrice(product: ProductSummary): CardPrice {
	const nowAmount = product.priceAmount ?? legacyAmount(product.price);
	const wasAmount = product.compareAtAmount ?? legacyAmount(product.compareAtPrice);
	const discount = Number.isFinite(wasAmount) && Number.isFinite(nowAmount) && wasAmount > nowAmount ? Math.round((1 - nowAmount / wasAmount) * 100) : 0;
	const now = product.priceAmount != null ? formatPrice(product.priceAmount) : product.price;
	const max = product.maxPriceAmount != null ? formatPrice(product.maxPriceAmount) : product.maxPrice;
	const was = product.compareAtAmount != null ? formatPrice(product.compareAtAmount) : product.compareAtPrice;
	const range = product.priceAmount != null && product.maxPriceAmount != null ? product.priceAmount !== product.maxPriceAmount : product.price !== product.maxPrice;
	const ribbon = product.ribbons[0] ?? product.ribbon;
	return {
		from: product.fromPrice,
		now,
		was: was || null,
		max: !was && range ? max : null,
		badge: discount > 0 ? { variant: 'discount', text: `${discount}% off` } : ribbon ? { variant: 'new', text: ribbon } : null,
	};
}

/** Tile height/width per card ratio (tokens --ratio-product-tile, --ratio-tile-wide, --ratio-square, --ratio-tile-landscape). */
export const cardHeightRatio = { tile: 156 / 192, wide: 190 / 214, square: 1, landscape: 128 / 182 } as const;
