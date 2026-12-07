/**
 * The product page island (/products/<slug>, plan 08): gallery, info, color and size pickers, add
 * to cart, and the detail sections. A view over the kit's useProductDetail, which owns option
 * selection, variant resolution, stock, canAdd / blockedReason and add(): this file never resolves
 * a variant or gates the button itself.
 *
 * The main photo's color starts selected (user decision); the server renders that same state, so
 * hydration doesn't change what's on screen.
 */
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useProductDetail } from '../../hooks/storefront/useProductDetail';
import { reportError, track } from '../../scripts/analytics';
import { formatPrice } from '../../data/store';
import type { ProductModel, ProductSections } from '../../data/product';
import { ZONE_ORDER, decodeDesign, describeDesign, designSegments, encodeDesign, paletteFor, type DesignZones } from '../../data/palette';
import { listDesigns, saveDesign, type SavedDesign } from '../../data/designs';
import { getMemberState, subscribeMember } from '../../wix/members/member-store';
import DesignPanel, { type SaveState } from './DesignPanel';
import { imgAttrs, imgSrc, mediaKey } from '../../wix/media';
import type { ProductDetail } from '../../wix/storefront/types';
import { cardPrice } from '../ui/productPrice';
import { cornerBadgeClass, cx } from '../ui/variants';
import { Button } from '../ui/react/Button';
import { ColorSwatch } from '../ui/react/ColorSwatch';
import { DetailTable } from '../ui/react/DetailTable';
import { Icon } from '../ui/react/Icon';
import { IconButton } from '../ui/react/IconButton';
import { SectionHeader } from '../ui/react/SectionHeader';
import { SizeSelector } from '../ui/react/SizeSelector';
import { ThumbnailStrip, type ThumbnailItem } from '../ui/react/Thumbnail';
import type { IconName } from '../ui/icons';

export interface ProductDetailViewProps {
	initial: ProductDetail;
	/** "Men's Shoe" (src/data/product.ts). */
	label: string;
	sections: ProductSections;
	/** The product's 3D model (plan 10's ProductModels row); null when it has none. */
	model?: ProductModel | null;
}

// Kix's confirmed policies (AGENTS.md); Secure Checkout states only what Wix's hosted checkout is.
const PERKS: Array<{ icon: IconName; title: string; text: string }> = [
	{ icon: 'truck', title: 'Free Shipping', text: 'On orders over $100' },
	{ icon: 'returns', title: 'Easy Returns', text: '30-day return policy' },
	{ icon: 'lock', title: 'Secure Checkout', text: 'Hosted, encrypted checkout' },
];
const THREE_D = '3d';
const NOTE_NO_MODEL = '3D view isn’t available for this shoe';
const NOTE_NO_WEBGL = '3D view isn’t available on this device';
const NOTE_FAILED = '3D view couldn’t load. Showing photos.';
/** The design circle's value in the Color row (plan 12). */
const CUSTOM = '__custom';
const DESIGN_CODE = 'Design code';

/** A design in progress: the colorway it started from and each zone's color. */
interface Design {
	base: string;
	zones: DesignZones;
	/** True once it differs from a plain colorway (a pick, a saved design or a code link). */
	touched: boolean;
}

// The 3D viewer is its own chunk, fetched on the first open; never on the server (AGENTS.md).
// React.lazy keeps a failed import for good, so a retry after a failure gets a fresh lazy component.
// The SSR branch is dropped at build time, so the server bundle never holds the chunk.
const loadViewer = (): Promise<typeof import('./ProductModelViewer')> =>
	import.meta.env.SSR ? Promise.reject(new Error('3D viewer is browser-only')) : import('./ProductModelViewer');
const makeViewer = () => (import.meta.env.SSR ? null : lazy(loadViewer));

function hasWebGL(): boolean {
	try {
		const c = document.createElement('canvas');
		return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
	} catch {
		return false;
	}
}

/** Catches a failed viewer chunk, model download or WebGL context, and hands back to the photos. */
class ViewerBoundary extends Component<{ onError: (e: unknown) => void; children: ReactNode }, { failed: boolean }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch(error: unknown) {
		this.props.onError(error);
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
}

export default function ProductDetailView({ initial, label, sections, model = null }: ProductDetailViewProps) {
	const d = useProductDetail({ initial });
	const product = d.product ?? initial;
	const [hydrated, setHydrated] = useState(false);
	const zoomRef = useRef<HTMLDialogElement>(null);

	const colorGroup = d.optionGroups.find((g) => g.isColor) ?? null;
	const sizeGroup = d.optionGroups.find((g) => !g.isColor) ?? null;
	const gallery = product.gallery.length ? product.gallery : product.imageUrl ? [product.imageUrl] : [];

	// The color whose photo leads the gallery starts selected.
	const leadKey = mediaKey(gallery[0] ?? '');
	const preColor = colorGroup?.choices.find((c) => c.imageUrl && mediaKey(c.imageUrl) === leadKey) ?? colorGroup?.choices[0] ?? null;
	useEffect(() => {
		if (colorGroup && preColor && !colorGroup.choices.some((c) => c.selected)) d.selectOption(colorGroup.id, preColor.choiceId);
		setHydrated(true);
		track('product_viewed', { product_id: initial.id, product_slug: initial.slug, price: initial.priceAmount ?? null, currency: 'USD', color: preColor?.name ?? null });
		// once, on mount
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
	const color = hydrated ? colorGroup?.choices.find((c) => c.selected) ?? null : preColor;
	const size = sizeGroup?.choices.find((c) => c.selected) ?? null;

	// The photo on show: the picked color's own photo, until the shopper steps through the gallery.
	const [shown, setShown] = useState(preColor?.imageUrl ?? gallery[0] ?? '');
	useEffect(() => {
		if (d.imageUrl) setShown(d.imageUrl);
	}, [d.imageUrl]);
	const shownIndex = Math.max(0, gallery.findIndex((g) => mediaKey(g) === mediaKey(shown)));
	const step = (by: number) => setShown(gallery[(shownIndex + by + gallery.length) % gallery.length]);
	// 3D (plan 11): opened from the pill or the 3D View thumb, in the main frame.
	const [webgl, setWebgl] = useState<boolean | null>(null);
	useEffect(() => setWebgl(hasWebGL()), []);
	const [view, setView] = useState<'photos' | '3d'>('photos');
	const [phase, setPhase] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');
	// webgl is null until checked after hydration, so the server HTML and the first client render agree.
	const [ProductModelViewer, setProductModelViewer] = useState(makeViewer);
	const can3d = !!model && webgl === true && !!ProductModelViewer;
	const note3d = !model ? NOTE_NO_MODEL : webgl === false ? NOTE_NO_WEBGL : null;
	const open3d = () => {
		if (!can3d) return;
		setView('3d');
		if (phase !== 'ready') setPhase('loading');
	};
	const showPhotos = () => setView('photos');
	const viewed3d = useRef(false);
	const on3dReady = () => {
		setPhase('ready');
		if (viewed3d.current) return;
		viewed3d.current = true;
		track('product_3d_viewed', { product_id: product.id, color: color?.name ?? null });
	};
	const on3dError = (e: unknown) => {
		setPhase('failed');
		setView('photos');
		reportError(e, { area: '3d' });
		// Let the next press retry: a fresh chunk import, and the model out of the loader's cache.
		setProductModelViewer(makeViewer);
		if (model) loadViewer().then((m) => m.forgetModel(model.modelUrl), () => {});
	};
	const in3d = view === '3d';

	// Customizer (plan 12): a design per page, shown as a circle in the Color row once touched.
	const modelZones = useMemo(() => (model ? ZONE_ORDER.filter((z) => model.parts.some((p) => p.zone === z)) : []), [model]);
	const presetZones = (choiceId: string | null): DesignZones => {
		const p = model?.presets.find((x) => x.choiceId === choiceId) ?? model?.presets.find((x) => x.choiceId === model.madeFromColor) ?? model?.presets[0];
		return Object.fromEntries(modelZones.filter((z) => p?.zones[z]).map((z) => [z, p!.zones[z].toUpperCase()]));
	};
	const palette = useMemo(() => paletteFor((model?.presets ?? []).flatMap((p) => Object.values(p.zones))), [model]);
	const [design, setDesign] = useState<Design | null>(null);
	const [customOn, setCustomOn] = useState(false);
	const [customizing, setCustomizing] = useState(false);
	const [shares, setShares] = useState<Record<string, number> | null>(null);
	const equalShares = Object.fromEntries(modelZones.map((z) => [z, 100 / (modelZones.length || 1)]));
	const designCode = design ? encodeDesign(design.zones, modelZones) : null;
	const customZones = useMemo(() => (customOn && design ? design.zones : null), [customOn, design]);
	const baseChoice = colorGroup?.choices.find((c) => c.choiceId === design?.base) ?? null;
	const startDesign = (next: Design, from?: 'link' | 'product_page' | 'account' | 'customize') => {
		setDesign(next);
		setCustomOn(true);
		if (colorGroup && colorGroup.choices.some((c) => c.choiceId === next.base)) d.selectOption(colorGroup.id, next.base);
		if (from) track('design_opened', { product_id: product.id, from });
	};
	const openCustomize = (from: 'product_page' | 'customize_page' = 'product_page') => {
		if (!design || !customOn) {
			const base = color?.choiceId ?? preColor?.choiceId ?? '';
			if (!design || design.base !== base || !design.touched) startDesign({ base, zones: presetZones(base), touched: false });
			else startDesign(design);
		}
		setCustomizing(true);
		track('design_customize_opened', { product_id: product.id, from });
	};
	const pickPart = (zone: string, hex: string) => {
		if (!design) return;
		setDesign({ ...design, zones: { ...design.zones, [zone]: hex }, touched: true });
		setCustomOn(true);
		track('design_part_colored', { product_id: product.id, zone, color: palette.find((c) => c.hex === hex)?.name ?? hex });
	};
	const pickColorway = (id: string) => {
		setCustomOn(false);
		setCustomizing(false);
		d.selectOption(colorGroup!.id, id);
	};

	// Signed-in shoppers: their saved designs for this shoe, and saving.
	const [memberId, setMemberId] = useState<string | null | undefined>(undefined);
	useEffect(() => {
		const apply = ({ loading, loggedIn, member }: ReturnType<typeof getMemberState>) => {
			if (!loading) setMemberId(loggedIn && member?.id ? member.id : null);
		};
		const off = subscribeMember(apply);
		// The store only notifies on changes: an island hydrating after the header loaded the member reads it here.
		apply(getMemberState());
		return off;
	}, []);
	const [mine, setMine] = useState<SavedDesign[]>([]);
	useEffect(() => {
		if (!memberId) return setMine([]);
		let live = true;
		listDesigns({ memberId, productId: product.id, limit: 6 }).then(
			(list) => live && setMine(list),
			(e) => reportError(e, { area: 'designs' }),
		);
		return () => {
			live = false;
		};
	}, [memberId, product.id]);
	const [saveState, setSaveState] = useState<SaveState>('idle');
	useEffect(() => setSaveState('idle'), [designCode]);
	const onSave = async () => {
		if (!design || !designCode || !memberId) return;
		if (mine.some((m) => m.code === designCode)) return setSaveState('exists');
		setSaveState('saving');
		try {
			const saved = await saveDesign({
				productId: product.id,
				productSlug: product.slug,
				productName: product.name,
				imageUrl: baseChoice?.imageUrl ?? gallery[0] ?? null,
				baseChoiceId: design.base,
				code: designCode,
				zones: design.zones,
				shares: shares ?? equalShares,
			});
			setMine((list) => [saved, ...list].slice(0, 6));
			setSaveState('saved');
			track('design_saved', { product_id: product.id });
		} catch (e) {
			setSaveState('error');
			reportError(e, { area: 'designs' });
		}
	};
	const signInHref = `/sign-in?returnTo=${encodeURIComponent(`/products/${product.slug}${designCode ? `?code=${designCode}` : ''}`)}`;

	// A design link (/products/<slug>?code=KX-…): rebuild it once the 3D check is done.
	const codeRead = useRef(false);
	useEffect(() => {
		if (codeRead.current || webgl === null || !model || !hydrated) return;
		codeRead.current = true;
		const params = new URLSearchParams(window.location.search);
		const zones = decodeDesign(params.get('code') ?? '', modelZones);
		if (!zones) {
			// /customize links here with ?customize=1: open 3D with the customizer, when 3D can run.
			if (params.get('customize') === '1' && webgl) {
				open3d();
				openCustomize('customize_page');
			}
			return;
		}
		const from = params.get('from');
		startDesign({ base: color?.choiceId ?? preColor?.choiceId ?? '', zones, touched: true }, from === 'account' ? 'account' : from === 'customize' ? 'customize' : 'link');
		if (webgl) {
			open3d();
			setCustomizing(true);
		}
		// once, when ready
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [webgl, model, hydrated]);
	const openSaved = (s: SavedDesign) => {
		const zones = decodeDesign(s.code, modelZones);
		if (!zones) return;
		startDesign({ base: s.baseChoiceId, zones, touched: true }, 'product_page');
		if (!shares) setShares(s.shares);
		open3d();
		setCustomizing(true);
	};
	const circle = design?.touched
		? {
				value: CUSTOM,
				label: `Custom design: ${describeDesign(design.zones)}`,
				hex: Object.values(design.zones)[0] ?? '#d2d1d0',
				segments: designSegments(design.zones, shares ?? equalShares),
			}
		: null;

	const thumbs: ThumbnailItem[] = [
		...gallery.map((g, i) => ({ value: mediaKey(g), label: `Photo ${i + 1} of ${gallery.length}`, src: imgSrc(g, 160, 176) })),
		{ value: THREE_D, label: '3D View', src: gallery[0] ? imgSrc(gallery[0], 160, 176) : undefined, is3d: true, disabled: !can3d, note: note3d ?? undefined },
	];

	// Add to cart: the confirmation stays until the selection changes.
	const [added, setAdded] = useState<string | null>(null);
	const selectionKey = `${color?.choiceId}|${size?.choiceId}`;
	useEffect(() => setAdded(null), [selectionKey]);
	const addToCart = async () => {
		const codeField = product.modifiers.find((m) => m.type === 'text' && m.name.trim().toLowerCase() === DESIGN_CODE.toLowerCase());
		const sendCode = customOn && design?.touched ? designCode : null;
		if (codeField) d.setModifier(codeField.key, sendCode ?? '');
		try {
			await d.add();
			track('product_added_to_cart', {
				product_id: product.id,
				product_slug: product.slug,
				variant_id: d.variant?.variantId ?? null,
				color: color?.name ?? null,
				size: size?.name ?? null,
				price: d.variant?.priceAmount ?? product.priceAmount ?? null,
				currency: 'USD',
				quantity: 1,
				custom_design: !!sendCode,
				design_code: sendCode,
			});
			setAdded(`Added to cart · ${[size && `Size ${size.name}`, sendCode ? `Custom design ${sendCode}` : color?.name].filter(Boolean).join(', ')}`);
		} catch (e) {
			// the hook records the message in d.error
			track('add_to_cart_failed', { product_id: product.id });
			reportError(e, { area: 'add_to_cart' });
		}
	};

	// Prices: the product's, formatted like the cards; a variant priced apart from it shows its own.
	const price = cardPrice(product);
	const variantAmount = d.variant?.priceAmount;
	const now = variantAmount != null && variantAmount !== product.priceAmount ? formatPrice(variantAmount) : price.max ? `${price.now} – ${price.max}` : price.now;
	const was = variantAmount != null && variantAmount !== product.priceAmount ? null : price.was;

	const status = d.error
		? { tone: 'error', text: d.error }
		: added
			? { tone: 'done', text: added }
			: d.blockedReason && hydrated
				? { tone: 'info', text: d.blockedReason }
				: !hydrated && sizeGroup
					? { tone: 'info', text: `Choose ${sizeGroup.name}` }
					: null;

	const details = [
		color && { label: 'Colorway', value: customOn && design?.touched ? `Custom (based on ${baseChoice?.name ?? color.name})` : color.name },
		sections.materials && { label: 'Material', value: sections.materials },
		sections.care && { label: 'Product Care', value: sections.care },
	].filter((r): r is { label: string; value: string } => !!r);

	const main = imgAttrs(shown, '(min-width: 1024px) 46vw, 100vw');

	return (
		<>
			<section className="pdp-top" aria-label={product.name}>
				<div className="pdp-gallery">
					<ThumbnailStrip
						name="pdp-photo"
						label="Product photos"
						items={thumbs}
						value={in3d ? THREE_D : mediaKey(gallery[shownIndex] ?? '')}
						onChange={(v) => {
							if (v === THREE_D) return open3d();
							showPhotos();
							const g = gallery.find((x) => mediaKey(x) === v);
							if (g) setShown(g);
						}}
						className="pdp-gallery__thumbs thumb-strip--bare"
					/>
					<div className="pdp-gallery__main tone-sand">
						{shown && <img {...main} loading="eager" alt={color ? `${product.name} in ${color.name}` : product.name} width={640} height={640} className="pdp-gallery__img" />}
						{in3d && ProductModelViewer && model && (
							<div
								className={cx('pdp-gallery__stage', phase !== 'ready' && 'is-loading')}
								data-3d-stage
								tabIndex={0}
								role="img"
								aria-label={`${product.name}${color ? ` in ${color.name}` : ''}, 3D view. Drag or use the arrow keys to turn.`}
							>
								<ViewerBoundary onError={on3dError}>
									<Suspense fallback={null}>
										<ProductModelViewer model={model} choiceId={color?.choiceId ?? null} custom={customZones} onReady={on3dReady} onShares={setShares} />
									</Suspense>
								</ViewerBoundary>
							</div>
						)}
						{phase === 'failed' && !in3d && (
							<p className="pdp-gallery__note" role="status">
								{NOTE_FAILED}
							</p>
						)}
						{!in3d && <IconButton icon="expand" label="Enlarge photo" variant="round" className="pdp-gallery__zoom" onClick={() => {
								zoomRef.current?.showModal();
								track('product_photo_zoomed', { product_id: product.id });
							}}
						/>}
						{!in3d && gallery.length > 1 && (
							<>
								<IconButton icon="chevron-left" label="Previous photo" variant="round" className="pdp-gallery__prev" onClick={() => step(-1)} />
								<IconButton icon="chevron-right" label="Next photo" variant="round" className="pdp-gallery__next" onClick={() => step(1)} />
							</>
						)}
						<div className="pdp-gallery__pills">
						<button
							type="button"
							className="pdp-3d pdp-gallery__3d"
							disabled={!can3d || (in3d && phase === 'loading')}
							aria-pressed={can3d ? in3d : undefined}
							aria-describedby={note3d ? 'pdp-3d-note' : undefined}
							onClick={() => (in3d ? showPhotos() : open3d())}
						>
							{in3d && phase === 'loading' ? (
								<>
									<Icon name="loader" size="sm" className="pdp-3d__spinner" />
									Loading 3D…
								</>
							) : in3d ? (
								<>
									<Icon name="image" size="sm" />
									Photos
								</>
							) : (
								<>
									<Icon name="rotate-3d" size="sm" />
									3D
								</>
							)}
						</button>
						{in3d && phase === 'ready' && modelZones.length > 0 && (
							<button type="button" className="pdp-3d" aria-pressed={customizing} aria-controls="pdp-design" onClick={() => (customizing ? setCustomizing(false) : openCustomize())}>
								<Icon name="edit" size="sm" />
								Customize
							</button>
						)}
						</div>
						{note3d && (
							<span id="pdp-3d-note" className="visually-hidden">
								{note3d}
							</span>
						)}
					</div>
				</div>

				<div className="pdp-info">
					<p className="pdp-caption">{label}</p>
					<h1 className="pdp-title">{product.name}</h1>
					<div className="pdp-price">
						<span className={cx('pdp-price__now', was && 'product-card__sale')}>
							{price.from && !d.variant && 'From '}
							{now}
						</span>
						{was && (
							<s className="pdp-price__was">
								<span className="visually-hidden">was </span>
								{was}
							</s>
						)}
						{was && price.badge?.variant === 'discount' && <span className={cornerBadgeClass('discount')}>{price.badge.text}</span>}
					</div>
					{sections.lede && <p className="pdp-lede">{sections.lede}</p>}

					{colorGroup && (
						<div className="pdp-pick">
							<p className="pdp-label" id="pdp-color-label">
								{colorGroup.name}: <span className="pdp-label__value">{customOn && circle ? 'Custom design' : color?.name ?? 'Choose one'}</span>
							</p>
							<ColorSwatch
								name="pdp-color"
								label={colorGroup.name}
								value={customOn && circle ? CUSTOM : color?.choiceId ?? null}
								onChange={(id) => {
									if (id === CUSTOM) {
										if (design) startDesign(design);
										return;
									}
									pickColorway(id);
									const name = colorGroup.choices.find((c) => c.choiceId === id)?.name;
									if (name) track('product_color_selected', { product_id: product.id, color: name });
								}}
								options={[
									...colorGroup.choices.map((c) => ({ value: c.choiceId, label: c.name, hex: c.colorCode ?? '#d2d1d0', available: c.exists && c.inStock })),
									...(circle ? [circle] : []),
								]}
							/>
						</div>
					)}

					{customizing && in3d && phase === 'ready' && design && (
						<div id="pdp-design">
							<DesignPanel
								productName={product.name}
								zones={modelZones}
								design={design.zones}
								palette={palette}
								baseName={baseChoice?.name ?? color?.name ?? 'colorway'}
								onPick={pickPart}
								onReset={() => setDesign({ base: design.base, zones: presetZones(design.base), touched: false })}
								onDone={() => setCustomizing(false)}
								save={{ state: memberId === undefined ? 'unknown' : memberId === null ? 'signed-out' : saveState, onSave, signInHref }}
							/>
						</div>
					)}

					{mine.length > 0 && (
						<div className="pdp-pick">
							<p className="pdp-label" id="pdp-mine-label">
								Your designs
							</p>
							<ColorSwatch
								name="pdp-mine"
								label="Your designs"
								value={customOn && design?.touched ? mine.find((m) => m.code === designCode)?.id ?? null : null}
								onChange={(id) => {
									const s = mine.find((m) => m.id === id);
									if (s) openSaved(s);
								}}
								options={mine.map((m) => ({ value: m.id, label: `Saved design: ${describeDesign(m.zones)}`, hex: Object.values(m.zones)[0] ?? '#d2d1d0', segments: designSegments(m.zones, m.shares) }))}
							/>
						</div>
					)}

					{sizeGroup && (
						<SizeSelector
							name="pdp-size"
							label={sizeGroup.name}
							value={size?.choiceId ?? null}
							onChange={(id) => {
								d.selectOption(sizeGroup.id, id);
								const name = sizeGroup.choices.find((c) => c.choiceId === id)?.name;
								if (name) track('product_size_selected', { product_id: product.id, size: name });
							}}
							options={sizeGroup.choices.map((c) => ({ value: c.choiceId, label: c.name, available: c.exists && c.inStock }))}
							className="pdp-pick"
						/>
					)}

					<div className="pdp-buy">
						<Button icon="bag" block disabled={!hydrated || !d.canAdd || d.adding} aria-describedby="pdp-status" onClick={addToCart}>
							{d.adding ? 'Adding…' : d.isPreorder ? 'Pre-order' : 'Add to Cart'}
						</Button>
						<p id="pdp-status" className={cx('pdp-status', status?.tone === 'done' && 'pdp-status--done', status?.tone === 'error' && 'pdp-status--error')} aria-live="polite">
							{status?.text}
							{d.remaining != null && d.remaining > 0 && d.remaining <= 5 && !added ? ` · Only ${d.remaining} left` : ''}
							{status?.tone === 'done' && (
								<>
									{' · '}
									<a className="text-link text-link--small" href="/cart">
										View cart
									</a>
								</>
							)}
						</p>
					</div>
				</div>
			</section>

			<ul className="pdp-perks">
				{PERKS.map((p) => (
					<li key={p.title} className="feature-tile">
						<Icon name={p.icon} className="feature-tile__icon" />
						<div>
							<p className="feature-tile__title">{p.title}</p>
							<p className="feature-tile__text">{p.text}</p>
						</div>
					</li>
				))}
			</ul>

			<div className="pdp-rule pdp-split pdp-row">
				<section aria-labelledby="pdp-about" className="pdp-col">
					<SectionHeader id="pdp-about" title="About This Product" level="h3" />
					<div className="pdp-prose pdp-col__body" dangerouslySetInnerHTML={{ __html: sections.aboutHtml }} />
				</section>
				{sections.features.length > 0 && (
					<section aria-label="Features" className="pdp-col">
						<ul className="pdp-bullets">
							{sections.features.map((f) => (
								<li key={f} className="pdp-bullet">
									<Icon name="check" />
									{f}
								</li>
							))}
						</ul>
					</section>
				)}
			</div>

			<div className="pdp-rule pdp-split pdp-row">
				<section aria-labelledby="pdp-details" className="pdp-col">
					<SectionHeader id="pdp-details" title="Product Details" level="h3" />
					<DetailTable rows={details} className="pdp-col__body" />
				</section>
				<section aria-labelledby="pdp-shipping" className="pdp-col">
					<div className="pdp-bullet pdp-shipping">
						<Icon name="truck" className="feature-tile__icon" />
						<div>
							<h3 id="pdp-shipping" className="pdp-info-title">
								Shipping &amp; Returns
							</h3>
							<p className="pdp-prose">Free standard shipping on orders over $100. 30-day return policy.</p>
						</div>
					</div>
				</section>
			</div>

			<dialog ref={zoomRef} className="zoom-sheet" aria-label={`${product.name} photo`} onClick={(e) => e.target === zoomRef.current && zoomRef.current?.close()}>
				<IconButton icon="close" label="Close photo" variant="round" className="zoom-sheet__close" onClick={() => zoomRef.current?.close()} />
				{shown && <img src={imgSrc(shown, 1200, 1200)} alt={color ? `${product.name} in ${color.name}` : product.name} width={1200} height={1200} className="zoom-sheet__img" loading="lazy" />}
			</dialog>
		</>
	);
}
