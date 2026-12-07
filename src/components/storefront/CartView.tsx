/**
 * The cart page (plan 13): the shopper's Wix cart as the design shows it. Everything comes from the
 * kit's cart store through useCart (lines, coupon, totals from Wix's estimate) and checkout goes to
 * Wix's hosted checkout through the kit's checkout(); nothing is summed or priced here.
 * Recommendations are server-rendered by the page beside this island.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useCart } from '../../hooks/storefront/useCart';
import type { CartLine } from '../../wix/storefront/types';
import { ZONE_ORDER, decodeDesign, describeDesign, designSegments } from '../../data/palette';
import { reportError, track } from '../../scripts/analytics';
import { Alert } from '../ui/react/Alert';
import { Button } from '../ui/react/Button';
import { Icon } from '../ui/react/Icon';
import { QuantityStepper } from '../ui/react/QuantityStepper';
import { Skeleton } from '../ui/react/Skeleton';
import { swatchFill } from '../ui/swatch';
import { buttonClass, cx, type ProductTone } from '../ui/variants';

const TONES: ProductTone[] = ['sand', 'mint', 'peach', 'rose'];
const DESIGN_LABEL = 'Design code';

/** "Color: Cloud White" → { Color: "Cloud White" }; lines without a label are kept as extras. */
function readLines(line: CartLine) {
	const named: Record<string, string> = {};
	const extras: string[] = [];
	for (const d of line.descriptionLines) {
		const i = d.indexOf(': ');
		if (i > 0) named[d.slice(0, i)] = d.slice(i + 2);
		else extras.push(d);
	}
	const { Color: color, Size: size, [DESIGN_LABEL]: code, ...rest } = named;
	return { color, size, code, other: [...Object.entries(rest).map(([k, v]) => `${k}: ${v}`), ...extras] };
}

/** The product's slug from Wix's line URL (".../product-page/<slug>"), for our own links. */
export function slugOf(line: CartLine): string {
	const m = /\/product-page\/([^/?#]+)/.exec(line.productUrl);
	return m ? decodeURIComponent(m[1]) : '';
}

/** A design code's circle: its colors in equal slices (part shares are only measured in 3D). */
function DesignDot({ code }: { code: string }) {
	const zones = decodeDesign(code, ZONE_ORDER.filter((_, i) => code[3 + i] !== '-'));
	if (!zones) return null;
	return (
		<span
			className="swatch__dot swatch__dot--mix cart-line__design-dot"
			ref={(el) => {
				if (el) el.style.cssText = swatchFill('', designSegments(zones, {}));
			}}
			role="img"
			aria-label={`Custom design: ${describeDesign(zones)}`}
		/>
	);
}

const STATUS_NOTE: Record<string, (l: CartLine) => string> = {
	PARTIALLY_IN_STOCK: (l) => (l.availableQuantity !== null ? `Only ${l.availableQuantity} available — lower the quantity` : 'Only part of this quantity is available'),
	OUT_OF_STOCK: () => 'Out of stock',
	REMOVED_FROM_CATALOG: () => 'No longer sold',
};

function Line({ line, index, pending, onQuantity, onRemove }: { line: CartLine; index: number; pending: boolean; onQuantity: (q: number) => void; onRemove: () => void }) {
	const { color, size, code, other } = readLines(line);
	const slug = slugOf(line);
	const href = slug ? `/products/${slug}` : undefined;
	const note = STATUS_NOTE[line.status]?.(line);
	const Name = href ? 'a' : 'span';
	return (
		<li className={cx('cart-line', pending && 'is-busy')} aria-busy={pending || undefined}>
			<div className={cx('cart-line__media', `tone-${TONES[index % TONES.length]}`)}>
				{line.imageUrl && <img src={line.imageUrl} alt="" width={300} height={300} loading={index > 2 ? 'lazy' : 'eager'} decoding="async" />}
			</div>
			<div className="cart-line__body">
				<div className="cart-line__head">
					<h2 className="cart-line__name">
						<Name href={href}>{line.productName}</Name>
					</h2>
					<p className="cart-line__price">
						<span className="cart-line__total">{line.linePrice}</span>
						{line.compareAtLinePrice && <s className="cart-line__compare">{line.compareAtLinePrice}</s>}
					</p>
				</div>
				{color && <p className="cart-line__color">{color}</p>}
				{size && <p className="cart-line__size">Size: {size}</p>}
				{other.map((o) => (
					<p key={o} className="cart-line__meta">
						{o}
					</p>
				))}
				{code && (
					<p className="cart-line__design">
						<DesignDot code={code} />
						<span>
							Custom design · {code}
						</span>
						{slug && (
							<a className="text-link text-link--small" href={`/products/${slug}?code=${encodeURIComponent(code)}`}>
								Edit design
							</a>
						)}
					</p>
				)}
				{line.subscription && <p className="cart-line__meta">{line.subscription}</p>}
				{note && <p className="cart-line__note">{note}</p>}
				<div className="cart-line__actions">
					<QuantityStepper
						value={line.quantity}
						min={1}
						max={line.availableQuantity ?? 99}
						onChange={onQuantity}
						name={`qty-${line.lineItemId}`}
						label={`Quantity of ${line.productName}`}
					/>
					<button type="button" className="cart-line__remove" onClick={onRemove} disabled={pending} aria-label={`Remove ${line.productName}`}>
						<Icon name="trash" />
						<span>Remove</span>
					</button>
				</div>
			</div>
		</li>
	);
}

function Row({ label, value, tone, children }: { label: string; value: string; tone?: 'success'; children?: React.ReactNode }) {
	return (
		<div className="cart-summary__row">
			<dt>
				{label}
				{children}
			</dt>
			<dd className={cx(tone === 'success' && 'cart-summary__value--success')}>{value}</dd>
		</div>
	);
}

export default function CartView() {
	const { cart, busy, error, updateQuantity, removeLine, applyCoupon, removeCoupon, checkout } = useCart();
	const [pendingLine, setPendingLine] = useState<string | null>(null);
	const [code, setCode] = useState('');
	const [couponError, setCouponError] = useState<string | null>(null);
	const [couponBusy, setCouponBusy] = useState(false);
	const [leaving, setLeaving] = useState(false);
	const viewed = useRef(false);

	useEffect(() => {
		if (!cart || viewed.current) return;
		viewed.current = true;
		track('cart_viewed', { item_count: cart.itemCount });
	}, [cart]);

	const lineOp = async (line: CartLine, op: () => Promise<void>, after: () => void) => {
		setPendingLine(line.lineItemId);
		try {
			await op();
			after();
		} catch (e) {
			reportError(e, { area: 'cart' });
		} finally {
			setPendingLine(null);
		}
	};

	const onApply = async (e: FormEvent) => {
		e.preventDefault();
		if (!code.trim()) return;
		setCouponError(null);
		setCouponBusy(true);
		try {
			await applyCoupon(code.trim());
			setCode('');
			track('coupon_applied', { success: true });
		} catch (err) {
			setCouponError(err instanceof Error ? err.message : 'That code can’t be applied.');
			track('coupon_applied', { success: false });
		} finally {
			setCouponBusy(false);
		}
	};

	const onCheckout = async () => {
		if (!cart) return;
		setLeaving(true);
		track('checkout_started', { item_count: cart.itemCount, custom_items: cart.lines.filter((l) => readLines(l).code).length }, { beacon: true });
		try {
			await checkout();
		} catch (e) {
			setLeaving(false);
			reportError(e, { area: 'checkout' });
		}
	};

	// Loading: no cart yet and no failure.
	if (!cart && !error) {
		return (
			<div className="cart-layout">
				<div className="cart-lines">
					<Skeleton lines={4} label="Loading your cart" />
				</div>
				<div className="cart-side">
					<section className="cart-card">
						<Skeleton lines={5} label="Loading the order summary" />
					</section>
				</div>
			</div>
		);
	}

	if (!cart) {
		return <Alert>{error ?? 'We couldn’t load your cart. Reload the page to try again.'}</Alert>;
	}

	if (cart.lines.length === 0) {
		return (
			<div className="cart-empty">
				<p className="cart-empty__text">Your bag is empty.</p>
				<a className={buttonClass({ variant: 'primary' })} href="/shop">
					<span className="btn__label">Shop now</span>
				</a>
			</div>
		);
	}

	const blocked = cart.lines.some((l) => l.status !== 'IN_STOCK');
	const lineError = error && !couponError ? error : null;

	return (
		<div className="cart-layout">
			<div className="cart-lines">
				{lineError && <Alert className="cart-lines__error">{lineError}</Alert>}
				<ul className="cart-list" aria-label="Items in your cart">
					{cart.lines.map((line, i) => (
						<Line
							key={line.lineItemId}
							line={line}
							index={i}
							pending={pendingLine === line.lineItemId}
							onQuantity={(q) =>
								lineOp(line, () => updateQuantity(line.lineItemId, q), () => track('cart_quantity_changed', { product_slug: slugOf(line), quantity: q }))
							}
							onRemove={() => lineOp(line, () => removeLine(line.lineItemId), () => track('cart_line_removed', { product_slug: slugOf(line) }))}
						/>
					))}
				</ul>
			</div>

			<div className="cart-side">
				<section className="cart-card cart-summary" aria-labelledby="cart-summary-title">
					<h2 id="cart-summary-title" className="cart-card__title cart-card__title--lg">
						Order Summary
					</h2>
					<dl className="cart-summary__rows">
						<Row label={`Subtotal (${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'})`} value={cart.subtotal} />
						{/* Every Kix order ships free (both Wix shipping options are free, no conditions). */}
						<Row label="Shipping" value="FREE" tone="success">
							<span className="cart-summary__help" title="Every order ships free. Delivery options are chosen at checkout.">
								<Icon name="help" size="sm" label="About shipping" />
							</span>
						</Row>
						{cart.discount && <Row label="Discount" value={`- ${cart.discount}`} tone="success" />}
						{cart.fees.map((f) => (
							<Row key={f.name} label={f.name} value={f.amount} />
						))}
						{!cart.pricesIncludeTax && cart.taxes.map((t) => <Row key={t.name} label={t.name || 'Tax'} value={t.amount} />)}
					</dl>
					<div className="cart-summary__total">
						<span>Total</span>
						<span className="cart-summary__total-value">{cart.total}</span>
					</div>
					{cart.pricesIncludeTax && <p className="cart-summary__fine">Prices include tax.</p>}
					{!cart.pricesIncludeTax && cart.taxes.length === 0 && <p className="cart-summary__fine">Taxes are calculated at checkout.</p>}
					<Button variant="primary" block className="cart-summary__checkout" disabled={blocked || busy || leaving} onClick={onCheckout}>
						{leaving ? 'Opening checkout…' : 'Checkout'}
					</Button>
					{blocked && <p className="cart-summary__fine cart-summary__fine--error">Remove unavailable items to check out.</p>}
				</section>

				<section className="cart-card cart-promo" aria-labelledby="cart-promo-title">
					<h2 id="cart-promo-title" className="cart-card__title">
						Promo Code
					</h2>
					<form className="cart-promo__form" onSubmit={onApply} noValidate>
						<div className="field cart-promo__field">
							<label htmlFor="cart-promo-code" className="visually-hidden">
								Promo code
							</label>
							<input
								id="cart-promo-code"
								className="field__input ph-no-capture"
								name="promo"
								autoComplete="off"
								placeholder="Enter promo code"
								value={code}
								onChange={(e) => setCode(e.target.value)}
								aria-invalid={couponError ? 'true' : undefined}
								aria-describedby={couponError ? 'cart-promo-error' : undefined}
							/>
						</div>
						<Button type="submit" variant="primary" disabled={couponBusy || !code.trim()}>
							{couponBusy ? 'Applying…' : 'Apply'}
						</Button>
					</form>
					{couponError && (
						<p id="cart-promo-error" className="form-field__error cart-promo__error">
							<Icon name="alert" size="sm" />
							<span>{couponError}</span>
						</p>
					)}
					{cart.coupon && (
						<p className="cart-promo__applied">
							<Icon name="tag" />
							<span>{cart.coupon.code} applied!</span>
							<button
								type="button"
								className="cart-promo__remove"
								aria-label={`Remove promo code ${cart.coupon.code}`}
								disabled={couponBusy}
								onClick={async () => {
									setCouponBusy(true);
									try {
										await removeCoupon();
									} catch (e) {
										reportError(e, { area: 'cart' });
									} finally {
										setCouponBusy(false);
									}
								}}
							>
								<Icon name="close" size="sm" />
							</button>
						</p>
					)}
					<ul className="cart-perks">
						<li className="cart-perk">
							<Icon name="truck" />
							<div>
								<p className="cart-perk__title">Free Shipping</p>
								<p className="cart-perk__text">On every order</p>
							</div>
						</li>
						<li className="cart-perk">
							<Icon name="package" />
							<div>
								<p className="cart-perk__title">Easy Returns</p>
								<p className="cart-perk__text">30-day returns</p>
							</div>
						</li>
						<li className="cart-perk">
							<Icon name="shield" />
							<div>
								<p className="cart-perk__title">Secure Checkout</p>
								<p className="cart-perk__text">Hosted, encrypted checkout</p>
							</div>
						</li>
					</ul>
				</section>
			</div>
		</div>
	);
}
