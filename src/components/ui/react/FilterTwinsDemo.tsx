/**
 * The explore page's twins with live state, for /design-system only (see TwinsDemo): search,
 * link chips, price range, color filter, product card, skeleton and alert.
 */
import { useState } from 'react';
import type { ProductSummary } from '../../../wix/storefront/types';
import { chipClass } from '../variants';
import { Alert } from './Alert';
import { DetailTable } from './DetailTable';
import type { SwatchOption } from './ColorSwatch';
import { ProductCard } from './ProductCard';
import { RangeSlider } from './RangeSlider';
import { SearchField } from './SearchField';
import { Select } from './Select';
import { Skeleton } from './Skeleton';
import { SwatchFilter } from './SwatchFilter';

interface Props {
	swatches: SwatchOption[];
	product: ProductSummary;
	links: Array<{ label: string; href: string; current?: boolean }>;
	detailRows: Array<{ label: string; value: string }>;
}

export default function FilterTwinsDemo({ swatches, product, links, detailRows }: Props) {
	const [term, setTerm] = useState('');
	const [price, setPrice] = useState<[number, number]>([95, 229]);
	const [colors, setColors] = useState<string[]>(['team-red']);
	const [sort, setSort] = useState('featured');
	const toggle = (v: string) => setColors((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v]));

	return (
		<div className="ds-stack" data-twins>
			<SearchField label="Search sneakers" value={term} onSearch={setTerm} />
			<nav aria-label="Sneaker categories" className="chips">
				{links.map((l) => (
					<a key={l.label} href={l.href} className={chipClass} aria-current={l.current ? 'page' : undefined}>
						{l.label}
					</a>
				))}
			</nav>
			<RangeSlider label="Price" min={95} max={229} value={price} onCommit={setPrice} />
			<SwatchFilter name="twin-filter" options={swatches} value={colors} onToggle={toggle} />
			<ProductCard product={product} layout="inline" ratio="square" stackOnPhone flat eager className="ds-card-demo" />
			<Skeleton lines={2} />
			<Alert>We couldn’t load sneakers right now.</Alert>
			<Select
				label="Sort by"
				value={sort}
				onChange={setSort}
				options={[
					{ value: 'featured', label: 'Default order' },
					{ value: 'priceAsc', label: 'Price: low to high' },
				]}
			/>
			<DetailTable rows={detailRows} />
			<p className="panel__subtitle" aria-live="polite">
				Search “{term || 'none'}” · ${price[0]}–${price[1]} · {colors.length} {colors.length === 1 ? 'color' : 'colors'} · {sort}
			</p>
		</div>
	);
}
