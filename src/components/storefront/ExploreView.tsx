/**
 * The explore page island (/shop and /category/<slug>, plan 07): sidebar (sport categories,
 * price and color filters), heading with the live count, search, sort, the product grid and its
 * states, and the phone filter sheet. A thin view over the kit's useShop, which owns filtering,
 * facets, paging and the address sync; this file only renders.
 *
 * The server renders the address's selection (src/data/explore.ts), so until hydration the
 * controls read the `initial*` props; afterwards the store, which adopted the same address on
 * start(), is the source.
 */
import { useEffect, useRef, useState } from 'react';
import { SORTS, useShop } from '../../hooks/storefront/useShop';
import { reportError, track, type EventCatalog } from '../../scripts/analytics';
import type { CatalogSort } from '../../wix/storefront/catalog';
import type { Category, Facet, PriceRange, ProductSummary } from '../../wix/storefront/types';
import { Alert } from '../ui/react/Alert';
import { Button } from '../ui/react/Button';
import { IconButton } from '../ui/react/IconButton';
import { ProductCard, ProductCardSkeleton } from '../ui/react/ProductCard';
import { RangeSlider } from '../ui/react/RangeSlider';
import { SearchField } from '../ui/react/SearchField';
import { Select } from '../ui/react/Select';
import { SwatchFilter } from '../ui/react/SwatchFilter';
import type { SwatchOption } from '../ui/react/ColorSwatch';
import { chipClass, cx } from '../ui/variants';

export interface ExploreInitialSelection {
	sort: CatalogSort;
	minPrice: number | null;
	maxPrice: number | null;
	search: string;
	choiceIds: string[];
}

export interface ExploreViewProps {
	/** The category this page shows; null on /shop. */
	category: Pick<Category, 'id' | 'slug' | 'name'> | null;
	/** Sidebar list (the Sports children). */
	sports: Category[];
	/** undefined when the server read failed: skeletons after hydration, an error before. */
	initialProducts?: ProductSummary[];
	initialTotal: number | null;
	initialCategories: Category[];
	initialFacets: Facet[];
	initialPriceRange: PriceRange | null;
	initialSelection: ExploreInitialSelection;
	serverFailed: boolean;
	pageSize: number;
}

// "4 Lifestyle sneakers", "5 Men's sneakers", "3 new sneakers".
const SCOPE_WORDS: Record<string, string> = { men: 'Men’s', women: 'Women’s', kids: 'Kids’', 'new-arrivals': 'New', popular: 'Popular', sports: '' };
const SKELETON_TILES = 6;
const amount = (v: number | string | undefined | null) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

export default function ExploreView(props: ExploreViewProps) {
	const { category, sports, initialSelection: init, serverFailed } = props;
	const shop = useShop({
		initialProducts: props.initialProducts,
		initialCategories: props.initialCategories,
		initialCategoryId: category?.id ?? null,
		pageSize: props.pageSize,
	});

	const [hydrated, setHydrated] = useState(false);
	useEffect(() => setHydrated(true), []);
	// The products on screen when the shopper last changed something (undefined: nothing yet).
	// Only the shopper's own changes dim the grid, not the store's first revalidation.
	const [actedOn, setActedOn] = useState<ProductSummary[] | null | undefined>(undefined);
	const acted = actedOn !== undefined;
	// A query is in flight. The kit's `loading` turns false as soon as a query starts; until its
	// answer lands `total` is null and the previous page is still the one on screen.
	const inFlight = acted && !shop.error && (shop.loading || (shop.total === null && shop.products === actedOn));
	const sheetRef = useRef<HTMLDialogElement>(null);

	// What the controls show: the server's reading of the address until the store is running.
	const sort = hydrated ? shop.sort : init.sort;
	const search = hydrated ? (shop.filters.search ?? '').trim() : init.search;
	const minPrice = hydrated ? amount(shop.filters.minPrice) : init.minPrice;
	const maxPrice = hydrated ? amount(shop.filters.maxPrice) : init.maxPrice;
	const selectedChoiceIds = hydrated ? shop.selectedChoiceIds : init.choiceIds;
	const facets = shop.facets.length ? shop.facets : props.initialFacets;
	const priceRange = shop.priceRange ?? props.initialPriceRange;
	const hasActiveFilters = hydrated
		? shop.hasActiveFilters
		: !!(init.search || init.minPrice != null || init.maxPrice != null || init.choiceIds.length);

	// The heading keeps the last known count while a new one loads. Wix's count ignores the search
	// term, so a selection that fits on one page counts its products instead.
	const totalRef = useRef(props.initialTotal);
	if (!shop.error && shop.products && !inFlight && shop.total !== null) totalRef.current = shop.hasMore ? shop.total : shop.products.length;
	const total = totalRef.current;

	const scope = category ? (SCOPE_WORDS[category.slug] ?? category.name) : '';
	const heading = [total ?? '', scope, total === 1 ? 'sneaker' : 'sneakers'].filter((p) => p !== '').join(' ');
	const showLabel = total == null ? 'Show sneakers' : `Show ${total} ${total === 1 ? 'sneaker' : 'sneakers'}`;

	const act =
		<A extends unknown[]>(fn: (...args: A) => void) =>
		(...args: A) => {
			setActedOn(shop.products);
			fn(...args);
		};

	const colorFacet = facets.find((f) => f.isColor) ?? facets.find((f) => /colou?r/i.test(f.name));
	const colors: SwatchOption[] = (colorFacet?.choices ?? [])
		.filter((c) => c.colorCode)
		.map((c) => ({ value: c.id, label: c.name, hex: c.colorCode! }));
	const activeFilterCount = selectedChoiceIds.length + (minPrice != null || maxPrice != null ? 1 : 0);

	const price: [number, number] | null = priceRange
		? [Math.min(Math.max(minPrice ?? priceRange.min, priceRange.min), priceRange.max), Math.max(Math.min(maxPrice ?? priceRange.max, priceRange.max), priceRange.min)]
		: null;
	// Analytics (plan 09): one event per shopper change, never the search term.
	const categoryKey = category?.slug ?? 'all';
	const trackFilter = (filter: EventCatalog['products_filtered']['filter'], next: Partial<Omit<EventCatalog['products_filtered'], 'filter' | 'category'>> = {}) =>
		track('products_filtered', {
			filter,
			category: categoryKey,
			colors_count: selectedChoiceIds.length,
			has_price_range: minPrice != null || maxPrice != null,
			sort,
			...next,
		});
	// The products on screen when a search was made; the event waits for the next set to land.
	const searchFrom = useRef<ProductSummary[] | null | undefined>(undefined);
	useEffect(() => {
		if (searchFrom.current === undefined || inFlight || !shop.products || shop.products === searchFrom.current || shop.error) return;
		searchFrom.current = undefined;
		const count = shop.hasMore && shop.total !== null ? shop.total : shop.products.length;
		track('products_searched', { category: categoryKey, result_count: count, has_results: count > 0 });
	}, [inFlight, shop.products, shop.error, shop.hasMore, shop.total, categoryKey]);
	useEffect(() => {
		if (acted && shop.error) reportError(new Error(shop.error), { area: 'explore' });
	}, [acted, shop.error]);

	const commitPrice = act(([lo, hi]: [number, number]) => {
		if (!priceRange) return;
		shop.setFilters({ ...shop.filters, minPrice: lo > priceRange.min ? lo : undefined, maxPrice: hi < priceRange.max ? hi : undefined });
		trackFilter('price', { has_price_range: lo > priceRange.min || hi < priceRange.max });
	});
	const applySearch = act((term: string) => {
		shop.setFilters({ ...shop.filters, search: term || undefined });
		searchFrom.current = term ? shop.products : undefined;
	});
	const toggleColor = act((id: string) => {
		shop.toggleChoice(id);
		trackFilter('color', { colors_count: selectedChoiceIds.length + (selectedChoiceIds.includes(id) ? -1 : 1) });
	});
	const changeSort = act((value: string) => {
		shop.setSort(value as CatalogSort);
		trackFilter('sort', { sort: value });
	});
	const clearFilters = act(() => {
		shop.clearFilters();
		trackFilter('clear', { colors_count: 0, has_price_range: false });
	});
	const retry = act(() => shop.retry());

	const filters = (prefix: string) => (
		<div className="explore__groups">
			{priceRange && price && (
				<div className="explore__group">
					<h3 className="side-label">Price</h3>
					<RangeSlider label="Price" min={Math.floor(priceRange.min)} max={Math.ceil(priceRange.max)} value={price} onCommit={commitPrice} className="explore__range" />
				</div>
			)}
			{colors.length > 0 && (
				<div className="explore__group">
					<h3 className="side-label">Color</h3>
					<SwatchFilter name={`${prefix}-color`} label="Color" options={colors} value={selectedChoiceIds} onToggle={toggleColor} />
				</div>
			)}
		</div>
	);

	const categoryLinks = [
		{ key: 'all', label: 'All sneakers', href: '/shop', current: !category },
		...sports.map((c) => ({
			key: c.id,
			label: c.productCount == null ? c.name : `${c.name} (${c.productCount})`,
			href: `/category/${c.slug}`,
			current: category?.id === c.id,
		})),
	];

	const products = shop.products;
	const dim = inFlight && products !== null;
	let results;
	if ((!hydrated && serverFailed) || shop.error) {
		results = (
			<div className="explore__state">
				<Alert>We couldn’t load sneakers right now.</Alert>
				<Button variant="secondary" size="sm" onClick={retry}>
					Try again
				</Button>
			</div>
		);
	} else if (products === null) {
		results = (
			<div className="explore__grid" role="status" aria-label="Loading sneakers">
				{Array.from({ length: SKELETON_TILES }, (_, i) => (
					<ProductCardSkeleton key={i} ratio="square" />
				))}
			</div>
		);
	} else if (products.length === 0) {
		results = hasActiveFilters ? (
			<div className="explore__state">
				<p className="type-h3">No sneakers match these filters</p>
				<p className="type-lede">Try a wider price range, fewer colors or another search.</p>
				<Button variant="secondary" size="sm" onClick={clearFilters}>
					Clear filters
				</Button>
			</div>
		) : (
			<div className="explore__state">
				<p className="type-h3">No sneakers here yet</p>
				<p className="type-lede">New drops land often. Browse all sneakers in the meantime.</p>
			</div>
		);
	} else {
		results = (
			<>
				<div className="explore__grid" data-track-list="explore">
					{products.map((p, i) => (
						<ProductCard key={p.id} product={p} layout="inline" ratio="square" stackOnPhone flat sizes="(min-width: 1024px) 24vw, 50vw" eager={i < 3} />
					))}
				</div>
				{shop.hasMore && (
					<div className="explore__more">
						<Button variant="secondary" disabled={shop.loadingMore} onClick={() => void shop.loadMore()}>
							{shop.loadingMore ? 'Loading…' : 'Load more'}
						</Button>
					</div>
				)}
			</>
		);
	}

	return (
		<div className="explore">
			<aside className="explore__side sidebar" aria-label="Sneaker categories and filters">
				<nav aria-labelledby="explore-cats">
					<h2 id="explore-cats" className="side-title">
						Sneakers
					</h2>
					<ul className="explore__cats">
						{categoryLinks.map((l) => (
							<li key={l.key}>
								<a href={l.href} className="side-nav__link" aria-current={l.current ? 'page' : undefined}>
									{l.label}
								</a>
							</li>
						))}
					</ul>
				</nav>
				<section aria-labelledby="explore-filter" className="explore__filter">
					<h2 id="explore-filter" className="side-title">
						Filter
					</h2>
					{filters('side')}
				</section>
			</aside>

			<div className="explore__main">
				<header className="explore__head">
					<h1 className="page-title">{heading}</h1>
					<div className="explore__tools">
						<Button variant="secondary" icon="filter" className="explore__filters-btn" onClick={() => sheetRef.current?.showModal()}>
							{activeFilterCount ? `Filters (${activeFilterCount})` : 'Filters'}
						</Button>
						<Select label="Sort by" value={sort} onChange={changeSort} options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} className="explore__sort" />
						<SearchField label="Search sneakers" placeholder="Search" value={search} onSearch={applySearch} className="explore__search" />
					</div>
				</header>

				<nav aria-label="Sneaker categories" className="chips explore__chips">
					{categoryLinks.map((l) => (
						<a key={l.key} href={l.href} className={chipClass} aria-current={l.current ? 'page' : undefined}>
							{l.label}
						</a>
					))}
				</nav>

				<div className={cx('explore__results', dim && 'explore-dim')} aria-busy={dim || undefined}>
					{results}
				</div>
				<p className="visually-hidden" aria-live="polite">
					{acted && !inFlight && total != null ? `${total} ${total === 1 ? 'sneaker' : 'sneakers'} found` : ''}
				</p>
			</div>

			<dialog ref={sheetRef} className="filter-sheet" aria-labelledby="filter-sheet-title">
				<div className="filter-sheet__head">
					<h2 id="filter-sheet-title" className="side-title">
						Filters
					</h2>
					<IconButton icon="close" label="Close filters" size="sm" onClick={() => sheetRef.current?.close()} />
				</div>
				{filters('sheet')}
				<div className="filter-sheet__actions">
					{hasActiveFilters && (
						<Button variant="secondary" onClick={clearFilters}>
							Clear
						</Button>
					)}
					<Button block onClick={() => sheetRef.current?.close()}>
						{showLabel}
					</Button>
				</div>
			</dialog>
		</div>
	);
}
