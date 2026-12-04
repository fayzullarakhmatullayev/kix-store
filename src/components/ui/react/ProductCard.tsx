/** React twin of ProductCard.astro (same markup and classes; prices from ../productPrice). */
import type { ProductSummary } from '../../../wix/storefront/types';
import { imgAttrs } from '../../../wix/media';
import { cardHeightRatio, cardPrice } from '../productPrice';
import { cornerBadgeClass, cx, type ProductCardLayout, type ProductCardRatio, type ProductTone } from '../variants';
import { IconButton } from './IconButton';

export interface ProductCardProps {
	product: ProductSummary;
	tone?: ProductTone;
	href?: string;
	layout?: ProductCardLayout;
	/** With 'inline': stack name over price on phones. */
	stackOnPhone?: boolean;
	/** Square corners and a large bag button set into the tile's edge (explore grid). */
	flat?: boolean;
	ratio?: ProductCardRatio;
	sizes?: string;
	eager?: boolean;
	className?: string;
}

export function ProductCard({
	product,
	tone = 'sand',
	layout = 'stacked',
	stackOnPhone = false,
	flat = false,
	ratio = 'tile',
	sizes = '(min-width: 1024px) 25vw, 50vw',
	href = `/products/${product.slug}`,
	eager = false,
	className,
}: ProductCardProps) {
	const heightRatio = cardHeightRatio[ratio];
	const img = imgAttrs(product.imageUrl, sizes, heightRatio);
	const price = cardPrice(product);
	return (
		<article
			data-product-id={product.id}
			className={cx(
				'product-card',
				layout === 'inline' && 'product-card--inline',
				stackOnPhone && 'product-card--stack-sm',
				flat && 'product-card--flat',
				ratio !== 'tile' && `product-card--${ratio}`,
				className,
			)}
		>
			<div className={cx('product-card__media', `tone-${tone}`)}>
				<a href={href} tabIndex={-1} aria-hidden="true">
					{product.imageUrl ? (
						<img {...img} alt="" width={640} height={Math.round(640 * heightRatio)} loading={eager ? 'eager' : 'lazy'} className="product-card__img" />
					) : null}
				</a>
				{price.badge && <span className={cx(cornerBadgeClass(price.badge.variant), 'product-card__badge')}>{price.badge.text}</span>}
				<IconButton icon="bag" label={`Choose a size for ${product.name}`} variant="solid" size={flat ? 'md' : 'sm'} href={href} className="product-card__quick" />
			</div>
			<div className="product-card__info">
				<h3 className="product-card__name">
					<a href={href}>{product.name}</a>
				</h3>
				<p className="product-card__price">
					{price.from && 'From '}
					{price.was ? (
						<>
							<span className="product-card__sale">{price.now}</span>
							<s className="product-card__was">
								<span className="visually-hidden">was </span>
								{price.was}
							</s>
						</>
					) : price.max ? (
						`${price.now} – ${price.max}`
					) : (
						price.now
					)}
				</p>
			</div>
		</article>
	);
}

/** A card-shaped loading placeholder (image block plus two lines). */
export function ProductCardSkeleton({ ratio = 'tile', className }: { ratio?: ProductCardRatio; className?: string }) {
	return (
		<div className={cx('product-card', ratio !== 'tile' && `product-card--${ratio}`, className)} aria-hidden="true">
			<span className="product-card__media skeleton__block" />
			<span className="skeleton skeleton--card">
				<span className="skeleton__line" />
				<span className="skeleton__line skeleton__line--short" />
			</span>
		</div>
	);
}
