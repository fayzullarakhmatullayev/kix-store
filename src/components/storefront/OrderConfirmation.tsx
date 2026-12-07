/**
 * The thank-you page (plan 13): Wix's hosted checkout returns here with ?orderId=. The order is read
 * in the browser as the shopper who placed it (Get Order returns it only to them), so nothing is
 * elevated. Without an order id, or when the order can't be read, the page still thanks the
 * shopper, without details and without exposing the error.
 */
import { useEffect, useState } from 'react';
import { getOrder, type Order } from '../../wix/storefront/orders';
import { refreshCart } from '../../wix/storefront/cart-store';
import { getMemberState, subscribeMember } from '../../wix/members/member-store';
import { reportError, track } from '../../scripts/analytics';
import { Skeleton } from '../ui/react/Skeleton';
import { badgeClass, buttonClass, cx, type ProductTone } from '../ui/variants';

const TONES: ProductTone[] = ['sand', 'mint', 'peach', 'rose'];

type View = { state: 'loading' } | { state: 'none' } | { state: 'order'; order: Order };

function Row({ label, value, tone }: { label: string; value: string; tone?: 'success' }) {
	return (
		<div className="cart-summary__row">
			<dt>{label}</dt>
			<dd className={cx(tone === 'success' && 'cart-summary__value--success')}>{value}</dd>
		</div>
	);
}

export default function OrderConfirmation() {
	const [view, setView] = useState<View>({ state: 'loading' });
	const [member, setMember] = useState(false);

	useEffect(() => {
		const apply = ({ loggedIn }: ReturnType<typeof getMemberState>) => setMember(loggedIn);
		const off = subscribeMember(apply);
		apply(getMemberState());
		return off;
	}, []);

	useEffect(() => {
		// Wix turned the cart into the order: refresh the header bag count.
		refreshCart().catch(() => {});
		const id = new URLSearchParams(location.search).get('orderId');
		if (!id) {
			setView({ state: 'none' });
			return;
		}
		let live = true;
		getOrder(id)
			.then((order) => {
				if (!live) return;
				setView({ state: 'order', order });
				track('order_confirmation_viewed', { order_id: order.id });
			})
			.catch((e) => {
				if (!live) return;
				setView({ state: 'none' });
				reportError(e, { area: 'orders' });
			});
		return () => {
			live = false;
		};
	}, []);

	const links = (
		<div className="order-confirm__actions">
			<a className={buttonClass({ variant: 'primary' })} href="/shop">
				Continue shopping
			</a>
			{member && (
				<a className={buttonClass({ variant: 'secondary' })} href="/account#orders">
					View your orders
				</a>
			)}
		</div>
	);

	if (view.state === 'loading') {
		return (
			<div className="order-confirm">
				<Skeleton lines={5} label="Loading your order" />
			</div>
		);
	}

	if (view.state === 'none') {
		return (
			<div className="order-confirm">
				<h1 className="cart-page__title">Thank you</h1>
				<p className="cart-page__count">Thanks for your order.</p>
				{links}
			</div>
		);
	}

	const { order } = view;
	const date = order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
	return (
		<div className="order-confirm">
			<h1 className="cart-page__title">Thank you</h1>
			<p className="cart-page__count">
				Order #{order.number}
				{date && <> · {date}</>}
			</p>
			<p className="order-confirm__status">
				<span className={badgeClass(order.paymentStatus === 'PAID' ? 'success' : 'neutral')}>{order.paymentLabel}</span>
			</p>

			<div className="cart-layout order-confirm__layout">
				<ul className="cart-list" aria-label="Items in your order">
					{order.lines.map((line, i) => (
						<li key={line.id} className="cart-line order-line">
							<div className={cx('cart-line__media', `tone-${TONES[i % TONES.length]}`)}>
								{line.imageUrl && <img src={line.imageUrl} alt="" width={200} height={200} />}
							</div>
							<div className="cart-line__body">
								<div className="cart-line__head">
									<h2 className="cart-line__name">{line.name}</h2>
									<p className="cart-line__price">
										<span className="cart-line__total">{line.total}</span>
									</p>
								</div>
								{line.descriptionLines.map((d) => (
									<p key={d} className="cart-line__meta">
										{d}
									</p>
								))}
								<p className="cart-line__meta">
									{line.quantity} × {line.price}
								</p>
							</div>
						</li>
					))}
				</ul>
				<section className="cart-card cart-summary" aria-labelledby="order-summary-title">
					<h2 id="order-summary-title" className="cart-card__title cart-card__title--lg">
						Order Summary
					</h2>
					<dl className="cart-summary__rows">
						<Row label={`Subtotal (${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'})`} value={order.subtotal} />
						<Row label="Shipping" value={order.shippingFree ? 'FREE' : order.shipping} tone={order.shippingFree ? 'success' : undefined} />
						{order.discount && <Row label="Discount" value={`−${order.discount}`} />}
						{order.tax && <Row label="Tax" value={order.tax} />}
					</dl>
					<div className="cart-summary__total">
						<span>Total</span>
						<span className="cart-summary__total-value">{order.total}</span>
					</div>
				</section>
			</div>
			{links}
		</div>
	);
}
